from datetime import date, datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select
from pydantic import BaseModel
from app.core.database import get_session
from app.core.security import get_current_user, get_current_tenant, require_module
from app.models.perishable import ProductBatch
from app.models.product import Product
from app.models.tenant import Tenant
from app.models.user import User

router = APIRouter(prefix="/perishables", tags=["perecederos"],
                   dependencies=[Depends(require_module("perecederos"))])


# ── Schemas ────────────────────────────────────────────────────────────

class BatchCreate(BaseModel):
    product_id: int
    batch_name: str = "Lote"
    expiry_date: date
    quantity: float = 0

class BatchUpdate(BaseModel):
    batch_name: Optional[str] = None
    expiry_date: Optional[date] = None
    quantity: Optional[float] = None
    is_liquidation: Optional[bool] = None
    discount_pct: Optional[float] = None

class BatchRead(BaseModel):
    id: int
    product_id: int
    product_name: str
    batch_name: str
    expiry_date: date
    quantity: float
    is_liquidation: bool
    discount_pct: float
    days_until_expiry: int
    status: str          # "ok" | "pronto" | "urgente" | "critico" | "vencido"
    is_active: bool
    model_config = {"from_attributes": True}


def _status(days: int) -> str:
    if days < 0:  return "vencido"
    if days == 0: return "critico"
    if days <= 2: return "urgente"
    if days <= 5: return "pronto"
    return "ok"


def _enrich(batch: ProductBatch, product_name: str) -> BatchRead:
    days = (batch.expiry_date - date.today()).days
    return BatchRead(
        id=batch.id, product_id=batch.product_id, product_name=product_name,
        batch_name=batch.batch_name, expiry_date=batch.expiry_date,
        quantity=batch.quantity, is_liquidation=batch.is_liquidation,
        discount_pct=batch.discount_pct,
        days_until_expiry=days, status=_status(days),
        is_active=batch.is_active,
    )


# ── Endpoints ──────────────────────────────────────────────────────────

@router.get("", response_model=List[BatchRead])
def list_batches(
    days_ahead: int = Query(default=30, description="Mostrar lotes que vencen en N días"),
    include_expired: bool = Query(default=False),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    """Lista todos los lotes activos con su estatus de vencimiento."""
    batches = session.exec(
        select(ProductBatch).where(
            ProductBatch.tenant_id == tenant.id,
            ProductBatch.is_active == True,
        )
    ).all()

    products = {p.id: p.name for p in session.exec(
        select(Product).where(Product.tenant_id == tenant.id)
    ).all()}

    result = [_enrich(b, products.get(b.product_id, "?")) for b in batches]

    cutoff = date.today() + timedelta(days=days_ahead)
    result = [r for r in result if r.expiry_date <= cutoff]
    if not include_expired:
        result = [r for r in result if r.days_until_expiry >= 0]

    result.sort(key=lambda r: r.days_until_expiry)
    return result


@router.get("/alerts", response_model=List[BatchRead])
def get_alerts(
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    """Lotes en estado urgente o crítico (≤ 2 días para vencer)."""
    batches = session.exec(
        select(ProductBatch).where(
            ProductBatch.tenant_id == tenant.id,
            ProductBatch.is_active == True,
        )
    ).all()
    products = {p.id: p.name for p in session.exec(
        select(Product).where(Product.tenant_id == tenant.id)
    ).all()}
    result = [_enrich(b, products.get(b.product_id, "?")) for b in batches]
    return [r for r in result if r.status in ("critico", "urgente", "vencido")]


@router.post("", response_model=BatchRead, status_code=201)
def create_batch(
    body: BatchCreate,
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    # Verificar que el producto pertenece al tenant
    product = session.exec(
        select(Product).where(Product.id == body.product_id, Product.tenant_id == tenant.id)
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    batch = ProductBatch(tenant_id=tenant.id, **body.model_dump())
    session.add(batch); session.commit(); session.refresh(batch)
    return _enrich(batch, product.name)


@router.patch("/{batch_id}", response_model=BatchRead)
def update_batch(
    batch_id: int, body: BatchUpdate,
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    batch = _get_or_404(batch_id, tenant.id, session)
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(batch, k, v)
    session.add(batch); session.commit(); session.refresh(batch)
    product = session.get(Product, batch.product_id)
    return _enrich(batch, product.name if product else "?")


@router.delete("/{batch_id}", status_code=204)
def delete_batch(batch_id: int, tenant: Tenant = Depends(get_current_tenant),
                 session: Session = Depends(get_session)):
    batch = _get_or_404(batch_id, tenant.id, session)
    batch.is_active = False
    session.add(batch); session.commit()


def _get_or_404(batch_id, tenant_id, session):
    b = session.exec(select(ProductBatch).where(
        ProductBatch.id == batch_id, ProductBatch.tenant_id == tenant_id
    )).first()
    if not b:
        raise HTTPException(status_code=404, detail="Lote no encontrado")
    return b
