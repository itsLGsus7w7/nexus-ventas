from fastapi import APIRouter
from app.api import auth, products, sales, tenant, perishables, inventory, expenses

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(products.router)
api_router.include_router(sales.router)
api_router.include_router(tenant.router)
api_router.include_router(perishables.router)
api_router.include_router(inventory.router)
api_router.include_router(expenses.router)
