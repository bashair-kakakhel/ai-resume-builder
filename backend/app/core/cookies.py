from fastapi import Response

from app.core.config import settings
from app.core.security import session_expiry


def _max_age(remember_me: bool) -> int:
    delta = session_expiry(remember_me) - session_expiry(False)
    if remember_me:
        return settings.remember_me_days * 24 * 3600
    return settings.session_ttl_hours * 3600


def set_csrf_cookie(response: Response, csrf_token: str) -> None:
    response.set_cookie(
        key="rf_csrf",
        value=csrf_token,
        httponly=False,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,  # type: ignore[arg-type]
        max_age=settings.remember_me_days * 24 * 3600,
        path="/",
    )


def set_session_cookies(response: Response, raw_token: str, csrf_token: str, remember_me: bool) -> None:
    response.set_cookie(
        key=settings.session_cookie_name,
        value=raw_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,  # type: ignore[arg-type]
        max_age=_max_age(remember_me),
        path="/",
    )
    set_csrf_cookie(response, csrf_token)


def clear_session_cookies(response: Response) -> None:
    response.delete_cookie(settings.session_cookie_name, path="/")
    response.delete_cookie("rf_csrf", path="/")
