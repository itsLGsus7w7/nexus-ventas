from datetime import datetime
from typing import Optional
from pydantic import BaseModel, field_validator
from app.models.product import UnitType

class ProductCreate(BaseModel):
    name: str
    code: str
    price: float
    unit_type: UnitType = UnitType.unit
    category: str = "General"
    image_url: Optional[str] = None
    is_perishable: bool = False

    @field_validator("price")
    @classmethod
    def price_positive(cls, v):
        if v <= 0:
            raise ValueError("El precio debe ser mayor a 0")
        return round(v, 2)

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    price: Optional[float] = None
    unit_type: Optional[UnitType] = None
    category: Optional[str] = None
    image_url: Optional[str] = None
    is_perishable: Optional[bool] = None
    is_active: Optional[bool] = None

class ProductRead(BaseModel):
    id: int
    name: str
    code: str
    price: float
    unit_type: UnitType
    category: str
    image_url: Optional[str]
    is_perishable: bool
    is_active: bool
    created_at: datetime
    price_label: str
    model_config = {"from_attributes": True}

class SubtotalRequest(BaseModel):
    product_id: int
    input_value: float
    input_mode: str  # "qty" | "weight" | "price"
