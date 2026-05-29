from pydantic import BaseModel
from typing import List

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    username: str
    role: str
    tenant_slug: str
    tenant_name: str
    active_modules: List[str]

class MeResponse(BaseModel):
    user_id: int
    username: str
    role: str
    tenant_slug: str
    tenant_name: str
    active_modules: List[str]
