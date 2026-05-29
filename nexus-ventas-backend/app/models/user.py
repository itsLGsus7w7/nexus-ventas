from datetime import datetime
from typing import Any, Optional, List, TYPE_CHECKING
from sqlmodel import Field, Relationship, SQLModel, Column
from sqlalchemy import JSON

if TYPE_CHECKING:
    from app.models.tenant import Tenant
    from app.models.sale import Sale


class UserRole(str):
    """
    Solo usamos 'admin' como flag especial.
    Cualquier otro valor es simplemente la etiqueta del sub-usuario.
    No es un Enum — es texto libre. Se mantiene 'admin' como valor reservado.
    """
    pass


ADMIN_ROLE = "admin"


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: int | None = Field(default=None, primary_key=True)
    tenant_id: int = Field(foreign_key="tenants.id", index=True)

    # El username local (sin el slug del tenant)
    username: str = Field(max_length=80, index=True)
    password_hash: str

    # 'admin' es el único valor reservado. Para sub-usuarios es la etiqueta visible
    # del rol que ocupa en el negocio: 'Cajero', 'Encargado', 'Familiar', etc.
    role: str = Field(default="Cajero", max_length=80)

    # Páginas/módulos a los que tiene acceso (null = acceso total, solo para admin)
    # Ejemplo: ["core", "perecederos", "gastos_caja"]
    allowed_pages: Any = Field(default=None, sa_column=Column(JSON, nullable=True))

    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.now)
    last_login: datetime | None = Field(default=None)

    tenant: Optional["Tenant"] = Relationship(back_populates="users")
    sales: List["Sale"] = Relationship(
        back_populates="user",
        sa_relationship_kwargs={"foreign_keys": "[Sale.user_id]"},
    )

    @property
    def is_admin(self) -> bool:
        return self.role == ADMIN_ROLE

    @property
    def full_username(self) -> str:
        if self.is_admin:
            return self.tenant.slug if self.tenant else self.username
        return f"{self.tenant.slug}@{self.username}" if self.tenant else self.username

    def can_access(self, module: str) -> bool:
        """Admin siempre puede. Sub-usuarios solo si está en su lista."""
        if self.is_admin:
            return True
        pages = self.allowed_pages or []
        return module in pages
