from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


class SignupRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=200)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    confirm_password: str
    accept_terms: bool

    @field_validator("full_name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = " ".join(value.split())
        if len(cleaned) < 2:
            raise ValueError("Full name is required")
        return cleaned

    @field_validator("password")
    @classmethod
    def password_strength(cls, value: str) -> str:
        if not any(ch.isalpha() for ch in value) or not any(ch.isdigit() for ch in value):
            raise ValueError("Password must include at least one letter and one number")
        return value

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, value: str, info):  # type: ignore[no-untyped-def]
        password = info.data.get("password")
        if password and value != password:
            raise ValueError("Passwords do not match")
        return value

    @field_validator("accept_terms")
    @classmethod
    def terms_required(cls, value: bool) -> bool:
        if not value:
            raise ValueError("You must accept the Terms and Privacy Policy")
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    remember_me: bool = False


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    password: str = Field(min_length=8, max_length=128)
    confirm_password: str

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, value: str, info):  # type: ignore[no-untyped-def]
        password = info.data.get("password")
        if password and value != password:
            raise ValueError("Passwords do not match")
        return value


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)
    confirm_password: str

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, value: str, info):  # type: ignore[no-untyped-def]
        password = info.data.get("new_password")
        if password and value != password:
            raise ValueError("Passwords do not match")
        return value


class UserPublic(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    email: Optional[EmailStr] = None
    headline: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    website_url: Optional[str] = None
    theme: Optional[str] = None
    default_template_id: Optional[str] = None
    default_font: Optional[str] = None
    default_page_size: Optional[str] = None
    default_accent_color: Optional[str] = None
    external_ai_consent: Optional[bool] = None


class ProfilePublic(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    headline: str
    phone: str
    city: str
    country: str
    linkedin_url: str
    github_url: str
    portfolio_url: str
    website_url: str
    avatar_url: str
    theme: str
    default_template_id: str
    default_font: str
    default_page_size: str
    default_accent_color: str
    external_ai_consent: bool


class SessionPublic(BaseModel):
    id: str
    user_agent: str
    ip_address: str
    created_at: datetime
    last_seen_at: datetime
    expires_at: datetime
    current: bool = False
