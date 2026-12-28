from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[3]
BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "ResumeForge AI"
    app_env: str = "development"
    app_debug: bool = True
    secret_key: str = "dev-only-change-me"
    frontend_url: str = "http://localhost:5173"
    backend_url: str = "http://localhost:8000"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    database_url: str = f"sqlite:///{(BACKEND_DIR / 'data' / 'resumeforge.db').as_posix()}"

    session_cookie_name: str = "rf_session"
    session_ttl_hours: int = 12
    remember_me_days: int = 30
    cookie_secure: bool = False
    cookie_samesite: str = "lax"

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "ResumeForge AI <noreply@localhost>"
    password_reset_ttl_minutes: int = 60

    demo_email: str = "demo@resumeforge.local"
    demo_password: str = "ChangeMeDemo123!"

    ai_enabled: bool = True
    ai_provider: str = "openai"
    ai_api_key: str = ""
    ai_model: str = "gpt-4o-mini"
    ai_base_url: str = "https://api.openai.com/v1"
    ai_timeout_seconds: int = 20

    max_upload_mb: int = 2
    upload_dir: str = str(BACKEND_DIR / "uploads")

    @property
    def cors_origin_list(self) -> list[str]:
        return [item.strip() for item in self.cors_origins.split(",") if item.strip()]

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def generative_ai_configured(self) -> bool:
        return bool(self.ai_enabled and self.ai_api_key.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
