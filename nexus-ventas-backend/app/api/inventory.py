from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select, func
from pydantic import BaseModel
from app.core.database import get_session
from app.core.security import get_current_tenant, require_module
from app.models.inventory import InventoryEntry, EntryType
from app.models.product import Product
from app.models.tenant import Tenant

router = APIRouter(prefix="/inventory", tags=["inventario"],
                   dependencies=[Depends(require_module("inventario"))])


# ── Schemas ────────────────────────────────────────────────────────────

class EntryCreate(BaseModel):
    product_id: int
    quantity: float
    entry_type: EntryType = EntryType.restock
    note: Optional[str] = None

class StockItem(BaseModel):
    product_id: int
    product_name: str
    product_code: str
    unit_type: str
    current_stock: float
    min_stock: float = 5     # umbral de alerta (simple)
    is_low: bool

class EntryRead(BaseModel):
    id: int
    product_id: int
    product_name: str
    quantity: float
    entry_type: EntryType
    note: Optional[str]
    created_at: datetime
    model_config = {"from_attributes": True}


# ── Endpoints ──────────────────────────────────────────────────────────

@router.get("/stock", response_model=List[StockItem])
def get_stock(
    low_only: bool = Query(default=False),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    """Stock actual de todos los productos (suma de entradas/salidas)."""
    products = session.exec(
        select(Product).where(Product.tenant_id == tenant.id, Product.is_active == True)
    ).all()

    # Calcular stock acumulado por producto con una sola query
    rows = session.exec(
        select(InventoryEntry.product_id,
               func.sum(InventoryEntry.quantity).label("total"))
        .where(InventoryEntry.tenant_id == tenant.id)
        .group_by(InventoryEntry.product_id)
    ).all()
    stock_map = {r.product_id: r.total for r in rows}

    result = []
    for p in products:
        stock = round(stock_map.get(p.id, 0), 3)
        low   = stock <= 5
        if low_only and not low:
            continue
        result.append(StockItem(
            product_id=p.id, product_name=p.name, product_code=p.code,
            unit_type=p.unit_type, current_stock=stock, is_low=low,
        ))

    result.sort(key=lambda x: x.current_stock)
    return result


@router.get("/entries", response_model=List[EntryRead])
def list_entries(
    product_id: Optional[int] = Query(default=None),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    query = select(InventoryEntry).where(InventoryEntry.tenant_id == tenant.id)
    if product_id:
        query = query.where(InventoryEntry.product_id == product_id)
    entries = session.exec(query.order_by(InventoryEntry.created_at.desc()).limit(100)).all()

    products = {p.id: p.name for p in session.exec(
        select(Product).where(Product.tenant_id == tenant.id)
    ).all()}

    return [EntryRead(
        id=e.id, product_id=e.product_id,
        product_name=products.get(e.product_id, "?"),
        quantity=e.quantity, entry_type=e.entry_type,
        note=e.note, created_at=e.created_at,
    ) for e in entries]


@router.post("/entries", response_model=EntryRead, status_code=201)
def create_entry(
    body: EntryCreate,
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    product = session.exec(
        select(Product).where(Product.id == body.product_id, Product.tenant_id == tenant.id)
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    entry = InventoryEntry(tenant_id=tenant.id, **body.model_dump())
    session.add(entry); session.commit(); session.refresh(entry)
    return EntryRead(id=entry.id, product_id=entry.product_id, product_name=product.name,
                     quantity=entry.quantity, entry_type=entry.entry_type,
                     note=entry.note, created_at=entry.created_at)
