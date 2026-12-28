from datetime import timedelta

from sqlalchemy.orm import Session as DbSession

from app.core.config import settings
from app.core.exceptions import AuthError, ConflictError, NotFoundError
from app.core.security import generate_token, hash_password, hash_token, session_expiry, utcnow, verify_password
from app.models.entities import PasswordResetToken, Session, User, UserProfile
from app.schemas.auth import LoginRequest, ProfilePublic, SignupRequest
from app.services.email_service import send_password_reset_email


def avatar_url(profile: UserProfile | None) -> str:
    if not profile:
        return ""
    if profile.avatar_data:
        return profile.avatar_data
    if profile.avatar_path:
        return f"/api/v1/profile/avatar-file/{profile.avatar_path}"
    return ""


def profile_payload(user: User) -> ProfilePublic:
    profile = user.profile
    return ProfilePublic(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        headline=profile.headline if profile else "",
        phone=profile.phone if profile else "",
        city=profile.city if profile else "",
        country=profile.country if profile else "",
        linkedin_url=profile.linkedin_url if profile else "",
        github_url=profile.github_url if profile else "",
        portfolio_url=profile.portfolio_url if profile else "",
        website_url=profile.website_url if profile else "",
        avatar_url=avatar_url(profile),
        theme=profile.theme if profile else "system",
        default_template_id=profile.default_template_id if profile else "professional-classic",
        default_font=profile.default_font if profile else "Inter",
        default_page_size=profile.default_page_size if profile else "A4",
        default_accent_color=profile.default_accent_color if profile else "#1D4E89",
        external_ai_consent=bool(profile.external_ai_consent) if profile else False,
    )


def create_user(db: DbSession, payload: SignupRequest) -> User:
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise ConflictError("An account with this email already exists")
    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        terms_accepted_at=utcnow(),
    )
    db.add(user)
    db.flush()
    db.add(UserProfile(user_id=user.id))
    db.commit()
    db.refresh(user)
    return user


def authenticate(db: DbSession, payload: LoginRequest) -> User:
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise AuthError("Invalid email or password")
    if not user.is_active:
        raise AuthError("This account is disabled")
    return user


def create_session(db: DbSession, user: User, remember_me: bool, user_agent: str, ip_address: str) -> tuple[Session, str]:
    raw_token = generate_token()
    csrf = generate_token(24)
    session = Session(
        user_id=user.id,
        token_hash=hash_token(raw_token),
        csrf_token=csrf,
        user_agent=user_agent[:400],
        ip_address=ip_address[:80],
        remember_me=remember_me,
        expires_at=session_expiry(remember_me),
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session, raw_token


def destroy_session(db: DbSession, session: Session) -> None:
    db.delete(session)
    db.commit()


def destroy_all_sessions(db: DbSession, user_id: str) -> None:
    db.query(Session).filter(Session.user_id == user_id).delete()
    db.commit()


def request_password_reset(db: DbSession, email: str) -> None:
    user = db.query(User).filter(User.email == email.lower().strip()).first()
    if not user:
        return
    raw = generate_token()
    token = PasswordResetToken(
        user_id=user.id,
        token_hash=hash_token(raw),
        expires_at=utcnow() + timedelta(minutes=settings.password_reset_ttl_minutes),
    )
    db.add(token)
    db.commit()
    reset_url = f"{settings.frontend_url}/reset-password?token={raw}"
    send_password_reset_email(user.email, reset_url)


def reset_password(db: DbSession, raw_token: str, new_password: str) -> None:
    record = db.query(PasswordResetToken).filter(PasswordResetToken.token_hash == hash_token(raw_token)).first()
    if not record or record.used_at or record.expires_at.replace(tzinfo=record.expires_at.tzinfo) < utcnow():
        raise AuthError("This reset link is invalid or has expired")
    user = db.get(User, record.user_id)
    if not user:
        raise NotFoundError("Account not found")
    user.password_hash = hash_password(new_password)
    record.used_at = utcnow()
    db.query(Session).filter(Session.user_id == user.id).delete()
    db.commit()
