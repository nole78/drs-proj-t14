"""Rename catch table to catches

Revision ID: 3c6a9f42b817
Revises: a84f0d26c319
Create Date: 2026-12-22 19:50:52.064000

"""
from alembic import op


# revision identifiers, used by Alembic.
revision = "3c6a9f42b817"
down_revision = "a84f0d26c319"
branch_labels = None
depends_on = None


def upgrade():
    op.rename_table("catch", "catches")
    op.execute("ALTER INDEX ix_catch_location_id RENAME TO ix_catches_location_id")
    op.execute("ALTER INDEX ix_catch_user_id RENAME TO ix_catches_user_id")


def downgrade():
    op.execute("ALTER INDEX ix_catches_user_id RENAME TO ix_catch_user_id")
    op.execute("ALTER INDEX ix_catches_location_id RENAME TO ix_catch_location_id")
    op.rename_table("catches", "catch")
