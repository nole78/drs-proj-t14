"""Add catches and location comments

Revision ID: a84f0d26c319
Revises: 7c41e2a9b6d3
Create Date: 2026-12-22 14:31:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "a84f0d26c319"
down_revision = "7c41e2a9b6d3"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "catch",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("location_id", sa.Integer(), nullable=True),
        sa.Column("fish_id", sa.Integer(), nullable=True),
        sa.Column("weight_kg", sa.Float(), nullable=False),
        sa.Column("length_cm", sa.Float(), nullable=False),
        sa.Column("caught_at", sa.Date(), nullable=False),
        sa.Column("image_path", sa.String(length=255), nullable=True),
        sa.CheckConstraint("length_cm > 0", name="ck_catch_length"),
        sa.CheckConstraint("weight_kg > 0", name="ck_catch_weight"),
        sa.ForeignKeyConstraint(["fish_id"], ["fish.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["location_id"], ["fishing_locations.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_catch_location_id", "catch", ["location_id"], unique=False)
    op.create_index("ix_catch_user_id", "catch", ["user_id"], unique=False)

    op.create_table(
        "location_comments",
        sa.Column("location_id", sa.Integer(), nullable=False),
        sa.Column("author_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("image_path", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("edited_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["location_id"], ["fishing_locations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("location_id", "author_id"),
    )


def downgrade():
    op.drop_table("location_comments")
    op.drop_index("ix_catch_user_id", table_name="catch")
    op.drop_index("ix_catch_location_id", table_name="catch")
    op.drop_table("catch")
