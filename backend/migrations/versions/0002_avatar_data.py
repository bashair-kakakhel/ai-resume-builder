"""Store avatars in the database for serverless hosts.

Revision ID: 0002_avatar_data
Revises: 0001_initial
Create Date: 2026-12-28
"""

from alembic import op
from sqlalchemy import inspect, text

revision = "0002_avatar_data"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = inspect(bind)
    if "user_profiles" not in inspector.get_table_names():
        return
    columns = {column["name"] for column in inspector.get_columns("user_profiles")}
    if "avatar_data" in columns:
        return
    dialect = bind.dialect.name
    statement = (
        "ALTER TABLE user_profiles ADD COLUMN avatar_data TEXT DEFAULT ''"
        if dialect == "sqlite"
        else "ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS avatar_data TEXT DEFAULT ''"
    )
    bind.execute(text(statement))


def downgrade() -> None:
    bind = op.get_bind()
    if bind.dialect.name == "sqlite":
        return
    bind.execute(text("ALTER TABLE user_profiles DROP COLUMN IF EXISTS avatar_data"))
