from datetime import timezone

from fastapi import Cookie, Depends, Header, Request
from sqlalchemy.orm import Session as DbSession

from app.core.config import settings
from app.core.exceptions import AuthError, ForbiddenError
from app.core.security import hash_token, utcnow
from app.database.session import get_db
from app.models.entities import Session, User


SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


def _as_aware(value):
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def get_current_session(
    request: Request,
    db: DbSession = Depends(get_db),
    session_cookie: str | None = Cookie(default=None, alias=settings.session_cookie_name),
    csrf_header: str | None = Header(default=None, alias="X-CSRF-Token"),
) -> Session:
    if not session_cookie:
        raise AuthError()
    token_hash = hash_token(session_cookie)
    session = db.query(Session).filter(Session.token_hash == token_hash).first()
    if not session or _as_aware(session.expires_at) < utcnow():
        raise AuthError("Session expired. Please sign in again.")
    if request.method not in SAFE_METHODS:
        if not csrf_header or csrf_header != session.csrf_token:
            raise ForbiddenError("Invalid CSRF token")
    session.last_seen_at = utcnow()
    db.add(session)
    db.commit()
    return session


def get_current_user(
    db: DbSession = Depends(get_db),
    session: Session = Depends(get_current_session),
) -> User:
    user = db.get(User, session.user_id)
    if not user or not user.is_active:
        raise AuthError()
    return user
