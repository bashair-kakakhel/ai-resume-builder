import re
from urllib.parse import urlparse

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_RE = re.compile(r"^[+\d][\d\s().-]{6,20}$")
DATE_RE = re.compile(r"^(\d{4}(-\d{2})?(-\d{2})?|present|current)$", re.IGNORECASE)


def is_valid_email(value: str) -> bool:
    return bool(value and EMAIL_RE.match(value.strip()))


def is_valid_phone(value: str) -> bool:
    return not value or bool(PHONE_RE.match(value.strip()))


def is_valid_url(value: str) -> bool:
    if not value:
        return True
    parsed = urlparse(value.strip())
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


def is_valid_date(value: str) -> bool:
    if not value:
        return True
    return bool(DATE_RE.match(value.strip()))


def dates_in_order(start: str, end: str, current: bool = False) -> bool:
    if current or not start or not end:
        return True
    return start <= end or end.lower() in {"present", "current"}
