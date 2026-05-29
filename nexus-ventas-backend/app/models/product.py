from datetime import datetime
from enum import Enum
from typing import Optional, TYPE_CHECKING
from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.tenant import Tenant


class UnitType(str, Enum):
    unit   = "unit"    # por pieza
    weight = "weight"  # por kg


class Product(SQLModel, table=True):
    __tablename__ = "products"

    id: int | None = Field(default=None, primary_key=True)
    tenant_id: int = Field(foreign_key="tenants.id", index=True)
    name: str = Field(max_length=120, index=True)
    code: str = Field(max_length=60, index=True)
    price: float = Field(gt=0)
    unit_type: UnitType = Field(default=UnitType.unit)
    category: str = Field(max_length=60, default="General")
    image_url: str | None = Field(default=None, max_length=500)
    is_perishable: bool = Field(default=False)
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    tenant: Optional["Tenant"] = Relationship(back_populates="products")

    @property
    def price_label(self) -> str:
        if self.unit_type == UnitType.weight:
            return f"${self.price:.2f}/kg"
        return f"${self.price:.2f}/pza"

    def calculate_subtotal(self, input_value: float, input_mode: str) -> dict:
        """
        input_mode:
          'qty'    → unidades (siempre para unit, también para weight si ingresa kg)
          'weight' → kg explícitos (alias de qty para weight)
          'price'  → monto en pesos → calcula cuántos kg son
        """
        if self.unit_type == UnitType.unit:
            return {"qty": input_value, "weight": None,
                    "subtotal": round(input_value * self.price, 2)}

        # unit_type == weight
        if input_mode == "price":
            subtotal = input_value
            kg = round(input_value / self.price, 4)
        else:  # qty o weight → son kg
            kg = input_value
            subtotal = round(kg * self.price, 2)

        return {"qty": None, "weight": kg, "subtotal": subtotal}
