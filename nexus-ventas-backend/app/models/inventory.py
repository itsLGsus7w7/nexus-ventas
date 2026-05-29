from datetime import datetime
from enum import Enum
from typing import Optional, TYPE_CHECKING
from sqlmodel import Field, SQLModel

if TYPE_CHECKING:
    from app.models.product import Product
    from app.models.tenant import Tenant


class EntryType(str, Enum):
    restock    = "restock"      # entrada de mercancía del proveedor
    adjustment = "adjustment"   # ajuste manual
    sale       = "sale"         # descuento automático por venta


class InventoryEntry(SQLModel, table=True):
    __tablename__ = "inventory_entries"

    id: int | None = Field(default=None, primary_key=True)
    tenant_id: int = Field(foreign_key="tenants.id", index=True)
    product_id: int = Field(foreign_key="products.id", index=True)

    # Positivo = entrada, negativo = salida
    quantity: float
    entry_type: EntryType = Field(default=EntryType.restock)
    note: str | None = Field(default=None, max_length=200)
    created_at: datetime = Field(default_factory=datetime.now)
