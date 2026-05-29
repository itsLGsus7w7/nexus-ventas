from datetime import datetime
from enum import Enum
from typing import List, Optional, TYPE_CHECKING
from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.tenant import Tenant
    from app.models.user import User
    from app.models.product import Product


class PaymentMethod(str, Enum):
    cash = "efectivo"
    card = "tarjeta"


class Sale(SQLModel, table=True):
    __tablename__ = "sales"

    id: int | None = Field(default=None, primary_key=True)
    tenant_id: int = Field(foreign_key="tenants.id", index=True)
    user_id: int = Field(foreign_key="users.id")
    folio: str = Field(max_length=20, index=True)
    total: float = Field(ge=0)
    paid_amount: float = Field(ge=0)
    change_amount: float = Field(ge=0, default=0.0)
    payment_method: PaymentMethod = Field(default=PaymentMethod.cash)
    is_cancelled: bool = Field(default=False)
    cancelled_at: datetime | None = Field(default=None)
    cancelled_by_user_id: int | None = Field(default=None, foreign_key="users.id")
    created_at: datetime = Field(default_factory=datetime.utcnow)

    tenant: Optional["Tenant"] = Relationship(back_populates="sales")
    user: Optional["User"] = Relationship(
        back_populates="sales",
        sa_relationship_kwargs={"foreign_keys": "[Sale.user_id]"},
    )
    items: List["SaleItem"] = Relationship(back_populates="sale")


class SaleItem(SQLModel, table=True):
    __tablename__ = "sale_items"

    id: int | None = Field(default=None, primary_key=True)
    sale_id: int = Field(foreign_key="sales.id", index=True)
    product_id: int = Field(foreign_key="products.id")
    product_name: str = Field(max_length=120)
    qty: float | None = Field(default=None)
    weight: float | None = Field(default=None)
    unit_price: float
    subtotal: float

    sale: Optional["Sale"] = Relationship(back_populates="items")
    product: Optional["Product"] = Relationship()
