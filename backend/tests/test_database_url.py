from app.database.session import resolve_database_url


def test_postgres_urls_use_psycopg_and_ssl():
    neon = "postgresql://user:pass@ep-demo-pooler.us-east-1.aws.neon.tech/neondb"
    resolved = resolve_database_url(neon)
    assert resolved.startswith("postgresql+psycopg://")
    assert "sslmode=require" in resolved


def test_legacy_postgres_scheme_is_normalized():
    resolved = resolve_database_url("postgres://user:pass@localhost:5432/resumeforge")
    assert resolved.startswith("postgresql+psycopg://")
