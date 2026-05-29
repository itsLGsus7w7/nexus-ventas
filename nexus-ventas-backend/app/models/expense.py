from datetime import datetime
from enum import Enum
from typing import Optional
from sqlmodel import Field, SQLModel


class ExpenseCategory(str, Enum):
    reposicion = "reposicion"   # reposición de mercancía
    servicios  = "servicios"    # luz, agua, etc.
    otros      = "otros"


class Expense(SQLModel, table=True):
    __tablename__ = "expenses"

    id: int | None = Field(default=None, primary_key=True)
    tenant_id: int = Field(foreign_key="tenants.id", index=True)
    user_id: int   = Field(foreign_key="users.id")

    amount: float = Field(gt=0)
    category: ExpenseCategory = Field(default=ExpenseCategory.otros)
    description: str | None = Field(default=None, max_length=200)
    created_at: datetime = Field(default_factory=datetime.now)
