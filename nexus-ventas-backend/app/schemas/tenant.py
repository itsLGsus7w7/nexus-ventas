from datetime import datetime
from typing import List, Optional, Any
from pydantic import BaseModel, field_validator


class UserCreate(BaseModel):
    username: str
    password: str
    # Etiqueta libre del cargo ("Cajero", "Encargado de bodega", etc.)
    role: str = "Cajero"
    # Páginas/módulos que puede acceder — debe ser subconjunto de módulos activos del tenant
    allowed_pages: List[str] = ["core"]

    @field_validator("username")
    @classmethod
    def no_at_sign(cls, v):
        if "@" in v:
            raise ValueError("El username no debe contener @")
        return v.strip().lower()

    @field_validator("role")
    @classmethod
    def not_reserved(cls, v):
        if v.lower() == "admin":
            raise ValueError("El rol 'admin' está reservado")
        return v.strip()


class UserRead(BaseModel):
    id: int
    username: str
    full_username: str
    role: str
    allowed_pages: Optional[List[str]]
    is_active: bool
    created_at: datetime
    last_login: Optional[datetime]
    model_config = {"from_attributes": True}


class TenantRead(BaseModel):
    id: int
    slug: str
    name: str
    active_modules: List[str]
    is_active: bool
    created_at: datetime
    model_config = {"from_attributes": True}


class ModuleToggle(BaseModel):
    module: str
    active: bool
