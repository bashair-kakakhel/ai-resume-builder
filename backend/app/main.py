from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.api.router import api_router
from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.database.seed import run_seed
from app.database.session import SessionLocal, engine, ensure_schema
from app import models  # noqa: F401

INSECURE_SECRETS = {"dev-only-change-me", "change-this-to-a-long-random-secret"}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if settings.is_production and settings.secret_key in INSECURE_SECRETS:
        raise RuntimeError("Set a strong SECRET_KEY before running ResumeForge AI in production.")
    try:
        Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    except OSError:
        pass
    ensure_schema()
    db = SessionLocal()
    try:
        run_seed(db)
    finally:
        db.close()
    yield


app = FastAPI(title=settings.app_name, version="1.0.0", docs_url="/docs", redoc_url="/redoc", lifespan=lifespan)
register_exception_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/health")
def health():
    database = "ok"
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception:
        database = "error"
    return {
        "status": "ok" if database == "ok" else "degraded",
        "app": settings.app_name,
        "database": database,
        "ai_provider_configured": settings.generative_ai_configured,
    }


@app.get("/")
def root():
    return {"name": settings.app_name, "docs": "/docs", "health": "/health"}
