from collections import defaultdict, deque
from time import time

from app.core.exceptions import RateLimitError

_buckets: dict[str, deque[float]] = defaultdict(deque)


def enforce_rate_limit(key: str, limit: int, window_seconds: int) -> None:
    now = time()
    bucket = _buckets[key]
    while bucket and now - bucket[0] > window_seconds:
        bucket.popleft()
    if len(bucket) >= limit:
        raise RateLimitError()
    bucket.append(now)
