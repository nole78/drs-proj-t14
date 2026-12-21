"""Location created_at, soft delete, season arrays, badge code

Revision ID: f3519c4724e0
Revises: 9d213eb53055
Create Date: 2026-12-21 01:05:00.980042

Hand-edited after autogenerate:
- autogenerate saw recommended_season -> recommended_seasons as "drop column + add column",
  which would delete existing data; replaced with ALTER TYPE ... USING + RENAME
- CHECK constraints are not detected by autogenerate; added by hand
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'f3519c4724e0'
down_revision = '9d213eb53055'
branch_labels = None
depends_on = None


def upgrade():
    # badges.code: NOT NULL without a default only works because badges is empty
    # on every database at this point (nothing seeds badges yet)
    with op.batch_alter_table('badges', schema=None) as batch_op:
        batch_op.add_column(sa.Column('code', sa.String(length=50), nullable=False))
        batch_op.create_unique_constraint('uq_badge_code', ['code'])
        batch_op.create_check_constraint('ck_badge_code_format', "code ~ '^[a-z][a-z0-9_]*$'")

    # Single enum -> array of the same enum type; existing values become one-element arrays
    op.execute("ALTER TABLE fishing_locations "
               "ALTER COLUMN recommended_season TYPE season[] USING ARRAY[recommended_season]")
    op.execute("ALTER TABLE fishing_locations "
               "ALTER COLUMN recommended_time_of_day TYPE timeofday[] USING ARRAY[recommended_time_of_day]")

    with op.batch_alter_table('fishing_locations', schema=None) as batch_op:
        batch_op.alter_column('recommended_season', new_column_name='recommended_seasons')
        batch_op.alter_column('recommended_time_of_day', new_column_name='recommended_times_of_day')
        batch_op.create_check_constraint('ck_location_has_season', 'cardinality(recommended_seasons) >= 1')
        batch_op.create_check_constraint('ck_location_has_time_of_day', 'cardinality(recommended_times_of_day) >= 1')
        batch_op.add_column(sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False))
        batch_op.add_column(sa.Column('deleted_at', sa.DateTime(timezone=True), nullable=True))
        batch_op.create_index('ix_fishing_locations_lat_lon', ['latitude', 'longitude'], unique=False)


def downgrade():
    with op.batch_alter_table('fishing_locations', schema=None) as batch_op:
        batch_op.drop_index('ix_fishing_locations_lat_lon')
        batch_op.drop_column('deleted_at')
        batch_op.drop_column('created_at')
        batch_op.drop_constraint('ck_location_has_time_of_day', type_='check')
        batch_op.drop_constraint('ck_location_has_season', type_='check')
        batch_op.alter_column('recommended_times_of_day', new_column_name='recommended_time_of_day')
        batch_op.alter_column('recommended_seasons', new_column_name='recommended_season')

    # Array -> single value: keeps only the first element (extra values are lost)
    op.execute("ALTER TABLE fishing_locations "
               "ALTER COLUMN recommended_season TYPE season USING recommended_season[1]")
    op.execute("ALTER TABLE fishing_locations "
               "ALTER COLUMN recommended_time_of_day TYPE timeofday USING recommended_time_of_day[1]")

    with op.batch_alter_table('badges', schema=None) as batch_op:
        batch_op.drop_constraint('ck_badge_code_format', type_='check')
        batch_op.drop_constraint('uq_badge_code', type_='unique')
        batch_op.drop_column('code')
