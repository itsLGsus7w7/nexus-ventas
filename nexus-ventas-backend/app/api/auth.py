from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from app.core.database import get_session
from app.core.security import verify_password, create_access_token, get_current_user, get_current_tenant
from app.models.user import User, ADMIN_ROLE
from app.models.tenant import Tenant
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter(prefix="/auth", tags=["autenticación"])


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    username: str
    role: str
    is_admin: bool
    tenant_slug: str
    tenant_name: str
    active_modules: List[str]
    allowed_pages: Optional[List[str]]   # null = acceso total (admin)


class MeResponse(BaseModel):
    user_id: int
    username: str
    role: str
    is_admin: bool
    tenant_slug: str
    tenant_name: str
    active_modules: List[str]
    allowed_pages: Optional[List[str]]


def _parse_username(raw: str):
    if "@" in raw:
        parts = raw.split("@", 1)
        return parts[0].strip().lower(), parts[1].strip().lower()
    clean = raw.strip().lower()
    return clean, clean


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, session: Session = Depends(get_session)):
    tenant_slug, local_username = _parse_username(body.username)

    tenant = session.exec(
        select(Tenant).where(Tenant.slug == tenant_slug, Tenant.is_active == True)
    ).first()
    if not tenant:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="Negocio no encontrado o inactivo")

    user = session.exec(
        select(User).where(User.tenant_id == tenant.id,
                           User.username == local_username,
                           User.is_active == True)
    ).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="Usuario o contraseña incorrectos")

    user.last_login = datetime.now()
    session.add(user); session.commit()

    display_username = tenant.slug if user.is_admin else f"{tenant.slug}@{user.username}"
    token = create_access_token({
        "user_id": user.id,
        "tenant_id": tenant.id,
        "role": user.role,
        "is_admin": user.is_admin,
    })

    return TokenResponse(
        access_token=token,
        user_id=user.id,
        username=display_username,
        role=user.role,
        is_admin=user.is_admin,
        tenant_slug=tenant.slug,
        tenant_name=tenant.name,
        active_modules=list(tenant.active_modules or []),
        allowed_pages=None if user.is_admin else list(user.allowed_pages or []),
    )


@router.get("/me", response_model=MeResponse)
def me(current_user: User = Depends(get_current_user),
       tenant: Tenant = Depends(get_current_tenant)):
    display_username = tenant.slug if current_user.is_admin else f"{tenant.slug}@{current_user.username}"
    return MeResponse(
        user_id=current_user.id,
        username=display_username,
        role=current_user.role,
        is_admin=current_user.is_admin,
        tenant_slug=tenant.slug,
        tenant_name=tenant.name,
        active_modules=list(tenant.active_modules or []),
        allowed_pages=None if current_user.is_admin else list(current_user.allowed_pages or []),
    )
