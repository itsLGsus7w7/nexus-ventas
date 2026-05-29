from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.security import require_admin, get_current_tenant, hash_password
from app.models.user import User, ADMIN_ROLE
from app.models.tenant import Tenant, VALID_MODULES
from app.schemas.tenant import UserCreate, UserRead, TenantRead, ModuleToggle

router = APIRouter(prefix="/tenant", tags=["negocio"])

# Módulos que el admin del negocio NO puede desactivar (son parte del core)
CORE_MODULES = {"core"}

# Módulos opcionales que el admin del negocio SÍ puede desactivar
OPTIONAL_MODULES = VALID_MODULES - CORE_MODULES - {"cfdi"}


@router.get("", response_model=TenantRead)
def get_tenant(tenant: Tenant = Depends(get_current_tenant)):
    return _tenant_read(tenant)


@router.get("/users", response_model=list[UserRead])
def list_users(
    current_user: User = Depends(require_admin),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    users = session.exec(select(User).where(User.tenant_id == tenant.id)).all()
    result = []
    for u in users:
        u.tenant = tenant
        result.append(_user_read(u))
    return result


@router.post("/users", response_model=UserRead, status_code=201)
def create_user(
    body: UserCreate,
    current_user: User = Depends(require_admin),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    # Verificar que el módulo de usuarios esté activo
    if not tenant.has_module("usuarios"):
        raise HTTPException(status_code=403,
                            detail="Activa el módulo 'usuarios' para crear sub-usuarios")

    # Verificar username único dentro del tenant
    existing = session.exec(
        select(User).where(User.tenant_id == tenant.id, User.username == body.username)
    ).first()
    if existing:
        raise HTTPException(status_code=400,
                            detail=f"El usuario '{body.username}' ya existe en este negocio")

    # Validar que los allowed_pages sean módulos activos del tenant
    active = set(tenant.active_modules or [])
    invalid = [p for p in body.allowed_pages if p not in active]
    if invalid:
        raise HTTPException(status_code=400,
                            detail=f"Módulos no activos para este negocio: {invalid}")

    # 'core' siempre incluido
    pages = list(set(body.allowed_pages) | {"core"})

    user = User(
        tenant_id=tenant.id,
        username=body.username,
        password_hash=hash_password(body.password),
        role=body.role,
        allowed_pages=pages,
    )
    session.add(user); session.commit(); session.refresh(user)
    user.tenant = tenant
    return _user_read(user)


@router.patch("/users/{user_id}", response_model=UserRead)
def update_user_permissions(
    user_id: int,
    body: UserCreate,
    current_user: User = Depends(require_admin),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    """Actualiza el rol/etiqueta y permisos de un sub-usuario."""
    user = session.exec(
        select(User).where(User.id == user_id, User.tenant_id == tenant.id)
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    if user.is_admin:
        raise HTTPException(status_code=400, detail="No se puede modificar al admin")

    active = set(tenant.active_modules or [])
    pages = list(set(body.allowed_pages) | {"core"})
    invalid = [p for p in pages if p not in active]
    if invalid:
        raise HTTPException(status_code=400, detail=f"Módulos no activos: {invalid}")

    user.role = body.role
    user.allowed_pages = pages
    if body.password and len(body.password) >= 4:
        user.password_hash = hash_password(body.password)

    session.add(user); session.commit(); session.refresh(user)
    user.tenant = tenant
    return _user_read(user)


@router.delete("/users/{user_id}", status_code=204)
def deactivate_user(
    user_id: int,
    current_user: User = Depends(require_admin),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    user = session.exec(
        select(User).where(User.id == user_id, User.tenant_id == tenant.id)
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    if user.is_admin:
        raise HTTPException(status_code=400, detail="No se puede desactivar al admin")
    user.is_active = False
    session.add(user); session.commit()


# ── Helpers ────────────────────────────────────────────────────────────

def _user_read(u: User) -> UserRead:
    return UserRead(
        id=u.id,
        username=u.username,
        full_username=u.full_username,
        role=u.role,
        allowed_pages=None if u.is_admin else list(u.allowed_pages or []),
        is_active=u.is_active,
        created_at=u.created_at,
        last_login=u.last_login,
    )


def _tenant_read(t: Tenant) -> TenantRead:
    return TenantRead(
        id=t.id, slug=t.slug, name=t.name,
        active_modules=list(t.active_modules or []),
        is_active=t.is_active, created_at=t.created_at,
    )

@router.patch("/users/{user_id}/reactivate", response_model=UserRead)
def reactivate_user(
    user_id: int,
    current_user: User = Depends(require_admin),
    tenant: Tenant = Depends(get_current_tenant),
    session: Session = Depends(get_session),
):
    user = session.exec(
        select(User).where(User.id == user_id, User.tenant_id == tenant.id)
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    user.is_active = True
    session.add(user); session.commit(); session.refresh(user)
    user.tenant = tenant
    return _user_read(user)