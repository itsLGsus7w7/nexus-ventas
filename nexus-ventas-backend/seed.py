import sys
sys.path.append(".")
from passlib.context import CryptContext
from sqlmodel import Session, select
from app.core.database import engine, create_db_and_tables
from app.models import Tenant, User, UserRole

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

TENANT_SLUG = "miscelaneajuan"
TENANT_NAME = "Miscelánea Juan"
ADMIN_PASSWORD = "admin123"

def seed():
    create_db_and_tables()
    with Session(engine) as session:
        existing = session.exec(select(Tenant).where(Tenant.slug == TENANT_SLUG)).first()
        if existing:
            print(f"⚠️  El tenant '{TENANT_SLUG}' ya existe. Omitiendo seed.")
            return
        tenant = Tenant(slug=TENANT_SLUG, name=TENANT_NAME, active_modules=["core"])
        session.add(tenant)
        session.flush()
        admin = User(tenant_id=tenant.id, username=TENANT_SLUG,
                     password_hash=pwd_context.hash(ADMIN_PASSWORD), role=UserRole.admin)
        session.add(admin)
        session.commit()
        print(f"✅ Tenant: '{TENANT_NAME}' (slug: {TENANT_SLUG})")
        print(f"✅ Admin:  '{TENANT_SLUG}' / password: '{ADMIN_PASSWORD}'")
        print(f"   Módulos activos: {tenant.active_modules}")

if __name__ == "__main__":
    seed()
