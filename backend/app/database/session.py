from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from sqlalchemy import create_engine, event, inspect, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from sqlalchemy.pool import NullPool

from app.core.config import BACKEND_DIR, settings


class Base(DeclarativeBase):
    pass


def _with_query(url: str, **updates: str) -> str:
    parsed = urlparse(url)
    query = dict(parse_qsl(parsed.query, keep_blank_values=True))
    for key, value in updates.items():
        query.setdefault(key, value)
    return urlunparse(parsed._replace(query=urlencode(query)))


def resolve_database_url(url: str) -> str:
    raw = (url or "").strip()
    if raw.startswith("postgres://"):
        raw = "postgresql://" + raw[len("postgres://") :]
    if raw.startswith("postgresql://"):
        raw = "postgresql+psycopg://" + raw[len("postgresql://") :]
    if raw.startswith("sqlite:///"):
        path_part = raw.replace("sqlite:///", "", 1)
        db_path = Path(path_part)
        if not db_path.is_absolute():
            db_path = (BACKEND_DIR / db_path).resolve()
        db_path.parent.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{db_path.as_posix()}"
    if raw.startswith("postgresql"):
        host = urlparse(raw.replace("postgresql+psycopg://", "postgresql://", 1)).hostname or ""
        if "neon.tech" in host or settings.on_vercel:
            raw = _with_query(raw, sslmode="require")
    return raw


DATABASE_URL = resolve_database_url(settings.resolved_database_url())
MIGRATION_DATABASE_URL = resolve_database_url(settings.resolved_migration_url())
IS_SQLITE = DATABASE_URL.startswith("sqlite")
IS_POOLED = "-pooler" in DATABASE_URL


def _engine_kwargs(url: str, pooled: bool) -> dict:
    if url.startswith("sqlite"):
        return {"connect_args": {"check_same_thread": False}, "future": True}
    connect_args: dict = {}
    if pooled:
        connect_args["prepare_threshold"] = None
    kwargs: dict = {
        "connect_args": connect_args,
        "pool_pre_ping": True,
        "future": True,
    }
    if settings.on_vercel:
        kwargs.update({"pool_size": 3, "max_overflow": 2, "pool_recycle": 280})
    else:
        kwargs.update({"pool_size": 5, "max_overflow": 5, "pool_recycle": 280})
    return kwargs


engine = create_engine(DATABASE_URL, **_engine_kwargs(DATABASE_URL, IS_POOLED))

if IS_SQLITE:

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record):  # type: ignore[no-untyped-def]
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def ensure_schema() -> None:
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if "user_profiles" not in inspector.get_table_names():
        return
    columns = {column["name"] for column in inspector.get_columns("user_profiles")}
    if "avatar_data" in columns:
        return
    statement = (
        "ALTER TABLE user_profiles ADD COLUMN avatar_data TEXT DEFAULT ''"
        if IS_SQLITE
        else "ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS avatar_data TEXT DEFAULT ''"
    )
    with engine.begin() as connection:
        connection.execute(text(statement))


def migration_engine():
    url = MIGRATION_DATABASE_URL
    pooled = "-pooler" in url
    return create_engine(url, poolclass=NullPool, **_engine_kwargs(url, pooled))


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
