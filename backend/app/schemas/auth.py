from pydantic import BaseModel, EmailStr


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    target_role: str = "Software Engineer"


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    target_role: str

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"