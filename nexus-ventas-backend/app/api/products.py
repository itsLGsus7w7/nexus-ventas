from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.security import get_current_user, get_current_tenant, require_admin
from app.models.product import Product
from app.models.tenant import Tenant
from app.models.user import User
from app.schemas.product import ProductCreate, ProductUpdate, ProductRead, SubtotalRequest

router = APIRouter(prefix="/products", tags=["productos"])

@router.get("", response_model=List[ProductRead])
def list_products(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    active_only: bool = Query(True),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    query = select(Product).where(Product.tenant_id == tenant.id)
    if active_only:
        query = query.where(Product.is_active == True)
    if category:
        query = query.where(Product.category == category)
    if search:
        query = query.where(
            (Product.name.ilike(f"%{search}%")) | (Product.code.ilike(f"%{search}%"))
        )
    products = session.exec(query.order_by(Product.name)).all()
    return [ProductRead(**p.model_dump(), price_label=p.price_label) for p in products]

@router.post("", response_model=ProductRead, status_code=201)
def create_product(
    body: ProductCreate,
    current_user: User = Depends(require_admin),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    existing = session.exec(
        select(Product).where(Product.tenant_id == tenant.id, Product.code == body.code)
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Ya existe un producto con el código '{body.code}'")
    product = Product(tenant_id=tenant.id, **body.model_dump())
    session.add(product)
    session.commit()
    session.refresh(product)
    return ProductRead(**product.model_dump(), price_label=product.price_label)

@router.get("/{product_id}", response_model=ProductRead)
def get_product(product_id: int, tenant: Tenant = Depends(get_current_tenant),
                session: Session = Depends(get_session)):
    product = _get_or_404(product_id, tenant.id, session)
    return ProductRead(**product.model_dump(), price_label=product.price_label)

@router.patch("/{product_id}", response_model=ProductRead)
def update_product(
    product_id: int, body: ProductUpdate,
    current_user: User = Depends(require_admin),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    product = _get_or_404(product_id, tenant.id, session)
    if body.code and body.code != product.code:
        existing = session.exec(
            select(Product).where(Product.tenant_id == tenant.id, Product.code == body.code)
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Código '{body.code}' ya existe")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(product, field, value)
    product.updated_at = datetime.utcnow()
    session.add(product)
    session.commit()
    session.refresh(product)
    return ProductRead(**product.model_dump(), price_label=product.price_label)

@router.delete("/{product_id}", status_code=204)
def delete_product(product_id: int, current_user: User = Depends(require_admin),
                   tenant: Tenant = Depends(get_current_tenant),
                   session: Session = Depends(get_session)):
    product = _get_or_404(product_id, tenant.id, session)
    product.is_active = False
    product.updated_at = datetime.utcnow()
    session.add(product)
    session.commit()

@router.post("/calculate-subtotal")
def calculate_subtotal(body: SubtotalRequest, tenant: Tenant = Depends(get_current_tenant),
                       session: Session = Depends(get_session)):
    product = _get_or_404(body.product_id, tenant.id, session)
    result = product.calculate_subtotal(body.input_value, body.input_mode)
    return {"product_id": product.id, "product_name": product.name,
            "unit_type": product.unit_type, "unit_price": product.price, **result}

def _get_or_404(product_id: int, tenant_id: int, session: Session) -> Product:
    product = session.exec(
        select(Product).where(Product.id == product_id, Product.tenant_id == tenant_id)
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return product
