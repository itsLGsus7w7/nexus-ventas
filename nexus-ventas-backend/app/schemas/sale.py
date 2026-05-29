from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, model_validator
from app.models.sale import PaymentMethod

class SaleItemCreate(BaseModel):
    product_id: int
    input_value: float
    input_mode: str  # "qty" | "weight" | "price"

class SaleCreate(BaseModel):
    items: List[SaleItemCreate]
    payment_method: PaymentMethod = PaymentMethod.cash
    paid_amount: float

    @model_validator(mode="after")
    def at_least_one_item(self):
        if not self.items:
            raise ValueError("La venta debe tener al menos un producto")
        return self

class SaleItemRead(BaseModel):
    id: int
    product_id: int
    product_name: str
    qty: Optional[float]
    weight: Optional[float]
    unit_price: float
    subtotal: float
    model_config = {"from_attributes": True}

class SaleRead(BaseModel):
    id: int
    folio: str
    total: float
    paid_amount: float
    change_amount: float
    payment_method: PaymentMethod
    is_cancelled: bool
    created_at: datetime
    user_id: int
    items: List[SaleItemRead]
    model_config = {"from_attributes": True}

class SaleSummary(BaseModel):
    id: int
    folio: str
    total: float
    payment_method: PaymentMethod
    is_cancelled: bool
    created_at: datetime
    item_count: int
    cashier_username: str

class DailySummary(BaseModel):
    date: str
    total_sales: float
    total_transactions: int
    cancelled_count: int
    cash_total: float
    card_total: float
    sales: List[SaleSummary]
