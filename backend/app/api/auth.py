from fastapi import APIRouter, Cookie, Depends, Header, Request, Response
from sqlalchemy.orm import Session as DbSession

from app.core.config import settings
from app.core.cookies import clear_session_cookies, set_csrf_cookie, set_session_cookies
from app.core.deps import _as_aware, get_current_session, get_current_user
from app.core.exceptions import ForbiddenError
from app.core.rate_limit import enforce_rate_limit
from app.core.security import generate_token, hash_token, utcnow
from app.database.session import get_db
from app.models.entities import Session, User
from app.schemas.auth import ForgotPasswordRequest, LoginRequest, ResetPasswordRequest, SignupRequest
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


def require_csrf(csrf_cookie: str | None, csrf_header: str | None) -> None:
    if not csrf_cookie or not csrf_header or csrf_cookie != csrf_header:
        raise ForbiddenError("Invalid CSRF token")


@router.get("/csrf")
def issue_csrf(
    response: Response,
    db: DbSession = Depends(get_db),
    csrf_cookie: str | None = Cookie(default=None, alias="rf_csrf"),
    session_cookie: str | None = Cookie(default=None, alias=settings.session_cookie_name),
):
    token = csrf_cookie or generate_token(24)
    if session_cookie:
        session = db.query(Session).filter(Session.token_hash == hash_token(session_cookie)).first()
        if session and _as_aware(session.expires_at) >= utcnow():
            token = session.csrf_token
    set_csrf_cookie(response, token)
    return {"csrf_token": token}


@router.post("/signup")
def signup(
    payload: SignupRequest,
    request: Request,
    response: Response,
    db: DbSession = Depends(get_db),
    csrf_cookie: str | None = Cookie(default=None, alias="rf_csrf"),
    csrf_header: str | None = Header(default=None, alias="X-CSRF-Token"),
):
    enforce_rate_limit(f"signup:{request.client.host if request.client else 'unknown'}", 8, 300)
    require_csrf(csrf_cookie, csrf_header)
    user = auth_service.create_user(db, payload)
    session, raw = auth_service.create_session(
        db, user, False, request.headers.get("user-agent", ""), request.client.host if request.client else ""
    )
    set_session_cookies(response, raw, session.csrf_token, False)
    return {"user": auth_service.profile_payload(user), "csrf_token": session.csrf_token}


@router.post("/login")
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: DbSession = Depends(get_db),
    csrf_cookie: str | None = Cookie(default=None, alias="rf_csrf"),
    csrf_header: str | None = Header(default=None, alias="X-CSRF-Token"),
):
    enforce_rate_limit(f"login:{request.client.host if request.client else 'unknown'}:{payload.email.lower()}", 8, 300)
    require_csrf(csrf_cookie, csrf_header)
    user = auth_service.authenticate(db, payload)
    session, raw = auth_service.create_session(
        db,
        user,
        payload.remember_me,
        request.headers.get("user-agent", ""),
        request.client.host if request.client else "",
    )
    set_session_cookies(response, raw, session.csrf_token, payload.remember_me)
    return {"user": auth_service.profile_payload(user), "csrf_token": session.csrf_token}


@router.post("/logout")
def logout(
    response: Response,
    db: DbSession = Depends(get_db),
    session: Session = Depends(get_current_session),
):
    auth_service.destroy_session(db, session)
    clear_session_cookies(response)
    return {"ok": True}


@router.get("/me")
def me(user: User = Depends(get_current_user), session: Session = Depends(get_current_session)):
    return {"user": auth_service.profile_payload(user), "csrf_token": session.csrf_token}


@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: DbSession = Depends(get_db),
    csrf_cookie: str | None = Cookie(default=None, alias="rf_csrf"),
    csrf_header: str | None = Header(default=None, alias="X-CSRF-Token"),
):
    enforce_rate_limit(f"forgot:{request.client.host if request.client else 'unknown'}", 5, 300)
    require_csrf(csrf_cookie, csrf_header)
    auth_service.request_password_reset(db, payload.email)
    return {"ok": True, "message": "If the account exists, a reset link has been issued."}


@router.post("/reset-password")
def reset_password(
    payload: ResetPasswordRequest,
    db: DbSession = Depends(get_db),
    csrf_cookie: str | None = Cookie(default=None, alias="rf_csrf"),
    csrf_header: str | None = Header(default=None, alias="X-CSRF-Token"),
):
    require_csrf(csrf_cookie, csrf_header)
    auth_service.reset_password(db, payload.token, payload.password)
    return {"ok": True}
