"""Enable unaccent for location search

Revision ID: 7c41e2a9b6d3
Revises: 2bc799b17651
Create Date: 2026-12-21 18:00:00.000000

Hand-written: autogenerate does not track Postgres extensions.
unaccent ships with the official Postgres image; CREATE EXTENSION needs a superuser
or the database owner (the docker-compose user is both).
"""
from alembic import op


# revision identifiers, used by Alembic.
revision = '7c41e2a9b6d3'
down_revision = '2bc799b17651'
branch_labels = None
depends_on = None


def upgrade():
    # unaccent('Šaran') = 'Saran': lets search ignore Serbian diacritics (š, č, ć, ž, đ)
    op.execute("CREATE EXTENSION IF NOT EXISTS unaccent")


def downgrade():
    op.execute("DROP EXTENSION IF EXISTS unaccent")
