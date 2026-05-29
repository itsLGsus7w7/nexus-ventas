from datetime import datetime
from typing import Any, Optional, List, TYPE_CHECKING
from sqlmodel import Field, Relationship, SQLModel, Column
from sqlalchemy import JSON

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.product import Product
    from app.models.sale import Sale

VALID_MODULES = {"core", "perecederos", "inventario", "gastos_caja", "usuarios", "cfdi"}


class Tenant(SQLModel, table=True):
    __tablename__ = "tenants"

    # Fix Python 3.14: usar int | None en lugar de Optional[int]
    id: int | None = Field(default=None, primary_key=True)
    slug: str = Field(unique=True, index=True, max_length=60)
    name: str = Field(max_length=120)

    # Fix: usar Any para columnas JSON — evita conflicto Pydantic v2 + SQLModel
    active_modules: Any = Field(default=["core"], sa_column=Column(JSON))

    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)

    users: List["User"] = Relationship(back_populates="tenant")
    products: List["Product"] = Relationship(back_populates="tenant")
    sales: List["Sale"] = Relationship(back_populates="tenant")

    def has_module(self, module: str) -> bool:
        return module in (self.active_modules or [])

    def activate_module(self, module: str) -> None:
        if module not in VALID_MODULES:
            raise ValueError(f"Módulo '{module}' no existe.")
        current = list(self.active_modules or [])
        if module not in current:
            self.active_modules = current + [module]

    def deactivate_module(self, module: str) -> None:
        if module == "core":
            raise ValueError("El módulo 'core' no se puede desactivar.")
        self.active_modules = [m for m in (self.active_modules or []) if m != module]
