"""Add deleted_at to users

Revision ID: 3be89e82d7af
Revises: a84f0d26c319
Create Date: 2026-12-22 14:52:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "3be89e82d7af"
down_revision = "a84f0d26c319"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "users",
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade():
    op.drop_column("users", "deleted_at")
