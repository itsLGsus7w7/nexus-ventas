from datetime import datetime, date
from typing import Optional, TYPE_CHECKING
from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.product import Product
    from app.models.tenant import Tenant


class ProductBatch(SQLModel, table=True):
    """Un lote de un producto perecedero con fecha de caducidad."""
    __tablename__ = "product_batches"

    id: int | None = Field(default=None, primary_key=True)
    tenant_id: int = Field(foreign_key="tenants.id", index=True)
    product_id: int = Field(foreign_key="products.id", index=True)

    batch_name: str = Field(max_length=80, default="Lote")   # ej. "Lote 2024-05-26"
    expiry_date: date                                          # fecha de caducidad
    quantity: float = Field(default=0)                        # unidades o kg en este lote

    # Si está en liquidación, se aplica este % de descuento en el POS
    is_liquidation: bool = Field(default=False)
    discount_pct: float = Field(default=0, ge=0, le=100)     # 0–100

    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.now)

    product: Optional["Product"] = Relationship()
