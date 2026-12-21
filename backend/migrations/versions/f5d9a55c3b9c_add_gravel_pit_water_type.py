"""Add gravel pit water type

Revision ID: f5d9a55c3b9c
Revises: f3519c4724e0
Create Date: 2026-12-21 01:05:17.709077

Hand-written: autogenerate does not detect new enum members.
"""
from alembic import op


# revision identifiers, used by Alembic.
revision = 'f5d9a55c3b9c'
down_revision = 'f3519c4724e0'
branch_labels = None
depends_on = None


def upgrade():
    # Postgres stores enum member NAMES ('GRAVEL_PIT'), not values ('gravel_pit').
    # A new value can't be used in the same transaction that adds it, so this runs
    # outside the migration transaction (autocommit) to keep later migrations safe.
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE watertype ADD VALUE IF NOT EXISTS 'GRAVEL_PIT'")


def downgrade():
    # Postgres can't remove a value from an enum, so the type is rebuilt without it.
    # Fails on purpose if any location still uses GRAVEL_PIT (no silent data change).
    op.execute("ALTER TYPE watertype RENAME TO watertype_old")
    op.execute("CREATE TYPE watertype AS ENUM ('RIVER', 'LAKE', 'CANAL', 'SEA')")
    op.execute("ALTER TABLE fishing_locations "
               "ALTER COLUMN water_type TYPE watertype USING water_type::text::watertype")
    op.execute("DROP TYPE watertype_old")
