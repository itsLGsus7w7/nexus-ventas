from datetime import datetime, date
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlmodel import Session, select
from pydantic import BaseModel
from app.core.database import get_session
from app.core.security import get_current_user, get_current_tenant, require_module
from app.models.expense import Expense, ExpenseCategory
from app.models.sale import Sale, PaymentMethod
from app.models.tenant import Tenant
from app.models.user import User

router = APIRouter(prefix="/expenses", tags=["gastos y caja"],
                   dependencies=[Depends(require_module("gastos_caja"))])


# ── Schemas ────────────────────────────────────────────────────────────

class ExpenseCreate(BaseModel):
    amount: float
    category: ExpenseCategory = ExpenseCategory.otros
    description: Optional[str] = None

class ExpenseRead(BaseModel):
    id: int
    amount: float
    category: ExpenseCategory
    description: Optional[str]
    created_at: datetime
    model_config = {"from_attributes": True}

class CashCut(BaseModel):
    date: str
    sales_total: float
    expenses_total: float
    net: float
    cash_sales: float
    card_sales: float
    expense_breakdown: dict
    sales_count: int
    expenses_count: int


# ── Endpoints ──────────────────────────────────────────────────────────

@router.get("", response_model=List[ExpenseRead])
def list_expenses(
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    today = date.today()
    day_start = datetime(today.year, today.month, today.day)
    expenses = session.exec(
        select(Expense).where(Expense.tenant_id == tenant.id,
                              Expense.created_at >= day_start)
        .order_by(Expense.created_at.desc())
    ).all()
    return expenses


@router.post("", response_model=ExpenseRead, status_code=201)
def create_expense(
    body: ExpenseCreate,
    current_user: User = Depends(get_current_user),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    expense = Expense(tenant_id=tenant.id, user_id=current_user.id, **body.model_dump())
    session.add(expense); session.commit(); session.refresh(expense)
    return expense


@router.delete("/{expense_id}", status_code=204)
def delete_expense(
    expense_id: int,
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    expense = session.exec(
        select(Expense).where(Expense.id == expense_id, Expense.tenant_id == tenant.id)
    ).first()
    if expense:
        session.delete(expense); session.commit()


@router.get("/cut", response_model=CashCut)
def daily_cut(
    target_date: Optional[str] = Query(default=None, description="YYYY-MM-DD, default hoy"),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    """Corte de caja: ventas vs egresos del día."""
    if target_date:
        d = date.fromisoformat(target_date)
    else:
        d = date.today()

    day_start = datetime(d.year, d.month, d.day)
    day_end   = datetime(d.year, d.month, d.day, 23, 59, 59)

    sales = session.exec(
        select(Sale).where(Sale.tenant_id == tenant.id,
                           Sale.created_at >= day_start,
                           Sale.created_at <= day_end,
                           Sale.is_cancelled == False)
    ).all()

    expenses = session.exec(
        select(Expense).where(Expense.tenant_id == tenant.id,
                              Expense.created_at >= day_start,
                              Expense.created_at <= day_end)
    ).all()

    sales_total    = round(sum(s.total for s in sales), 2)
    expenses_total = round(sum(e.amount for e in expenses), 2)
    cash_sales     = round(sum(s.total for s in sales if s.payment_method == PaymentMethod.cash), 2)
    card_sales     = round(sum(s.total for s in sales if s.payment_method == PaymentMethod.card), 2)

    breakdown: dict[str, float] = {}
    for e in expenses:
        breakdown[e.category] = round(breakdown.get(e.category, 0) + e.amount, 2)

    return CashCut(
        date=d.isoformat(),
        sales_total=sales_total,
        expenses_total=expenses_total,
        net=round(sales_total - expenses_total, 2),
        cash_sales=cash_sales,
        card_sales=card_sales,
        expense_breakdown=breakdown,
        sales_count=len(sales),
        expenses_count=len(expenses),
    )
