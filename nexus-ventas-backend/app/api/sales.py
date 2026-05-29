from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.security import get_current_user, get_current_tenant, require_admin
from app.models.product import Product
from app.models.sale import Sale, SaleItem, PaymentMethod
from app.models.tenant import Tenant
from app.models.user import User
from app.schemas.sale import SaleCreate, SaleRead, SaleSummary, DailySummary

router = APIRouter(prefix="/sales", tags=["ventas"])

def _generate_folio(session: Session, tenant_id: int) -> str:
    count = len(session.exec(select(Sale).where(Sale.tenant_id == tenant_id)).all())
    return f"V-{str(count + 1).zfill(6)}"

@router.post("", response_model=SaleRead, status_code=201)
def create_sale(body: SaleCreate, current_user: User = Depends(get_current_user),
                tenant: Tenant = Depends(get_current_tenant),
                session: Session = Depends(get_session)):
    items_resolved = []
    total = 0.0
    for item_in in body.items:
        product = session.exec(
            select(Product).where(Product.id == item_in.product_id,
                                  Product.tenant_id == tenant.id,
                                  Product.is_active == True)
        ).first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Producto ID {item_in.product_id} no encontrado")
        calc = product.calculate_subtotal(item_in.input_value, item_in.input_mode)
        items_resolved.append({"product": product, **calc})
        total += calc["subtotal"]

    total = round(total, 2)
    if body.payment_method == PaymentMethod.cash and body.paid_amount < total:
        raise HTTPException(status_code=400, detail=f"Monto pagado (${body.paid_amount:.2f}) < total (${total:.2f})")

    change = round(body.paid_amount - total, 2) if body.payment_method == PaymentMethod.cash else 0.0
    now = datetime.now()  # hora LOCAL — evita problema de timezone con UTC

    sale = Sale(tenant_id=tenant.id, user_id=current_user.id,
                folio=_generate_folio(session, tenant.id), total=total,
                paid_amount=body.paid_amount, change_amount=max(0, change),
                payment_method=body.payment_method, created_at=now)
    session.add(sale)
    session.flush()

    for r in items_resolved:
        p = r["product"]
        session.add(SaleItem(sale_id=sale.id, product_id=p.id, product_name=p.name,
                             qty=r["qty"], weight=r["weight"],
                             unit_price=p.price, subtotal=r["subtotal"]))

        # Auto-descuento de inventario si el módulo está activo
        if tenant.has_module("inventario"):
            from app.models.inventory import InventoryEntry
            qty_used = r["qty"] if r["qty"] else r["weight"]
            session.add(InventoryEntry(
                tenant_id=tenant.id, product_id=p.id,
                quantity=-qty_used,
                entry_type="sale", note=f"Venta {sale.folio}",
                created_at=now,
            ))

    session.commit()
    session.refresh(sale)
    sale.items = session.exec(select(SaleItem).where(SaleItem.sale_id == sale.id)).all()
    return sale

@router.get("/today", response_model=DailySummary)
def today_sales(current_user: User = Depends(get_current_user),
                tenant: Tenant = Depends(get_current_tenant),
                session: Session = Depends(get_session)):
    today = date.today()
    day_start = datetime(today.year, today.month, today.day, 0, 0, 0)
    day_end   = datetime(today.year, today.month, today.day, 23, 59, 59)

    sales = session.exec(
        select(Sale).where(Sale.tenant_id == tenant.id,
                           Sale.created_at >= day_start,
                           Sale.created_at <= day_end)
        .order_by(Sale.created_at.desc())
    ).all()

    user_ids = {s.user_id for s in sales}
    users = {u.id: u for u in session.exec(select(User).where(User.id.in_(user_ids))).all()} if user_ids else {}
    active = [s for s in sales if not s.is_cancelled]

    summaries = []
    for sale in sales:
        items = session.exec(select(SaleItem).where(SaleItem.sale_id == sale.id)).all()
        cashier = users.get(sale.user_id)
        summaries.append(SaleSummary(
            id=sale.id, folio=sale.folio, total=sale.total,
            payment_method=sale.payment_method, is_cancelled=sale.is_cancelled,
            created_at=sale.created_at, item_count=len(items),
            cashier_username=cashier.username if cashier else "?",
        ))

    return DailySummary(
        date=today.isoformat(),
        total_sales=round(sum(s.total for s in active), 2),
        total_transactions=len(active),
        cancelled_count=len(sales) - len(active),
        cash_total=round(sum(s.total for s in active if s.payment_method == PaymentMethod.cash), 2),
        card_total=round(sum(s.total for s in active if s.payment_method == PaymentMethod.card), 2),
        sales=summaries,
    )

@router.get("/{sale_id}", response_model=SaleRead)
def get_sale(sale_id: int, tenant: Tenant = Depends(get_current_tenant),
             session: Session = Depends(get_session)):
    sale = _get_or_404(sale_id, tenant.id, session)
    sale.items = session.exec(select(SaleItem).where(SaleItem.sale_id == sale.id)).all()
    return sale

@router.patch("/{sale_id}/cancel", response_model=SaleRead)
def cancel_sale(sale_id: int, current_user: User = Depends(require_admin),
                tenant: Tenant = Depends(get_current_tenant),
                session: Session = Depends(get_session)):
    sale = _get_or_404(sale_id, tenant.id, session)
    if sale.is_cancelled:
        raise HTTPException(status_code=400, detail="Ya está cancelada")
    sale.is_cancelled = True
    sale.cancelled_at = datetime.now()
    sale.cancelled_by_user_id = current_user.id
    session.add(sale); session.commit(); session.refresh(sale)
    sale.items = session.exec(select(SaleItem).where(SaleItem.sale_id == sale.id)).all()
    return sale

def _get_or_404(sale_id, tenant_id, session):
    sale = session.exec(select(Sale).where(Sale.id == sale_id, Sale.tenant_id == tenant_id)).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Venta no encontrada")
    return sale
