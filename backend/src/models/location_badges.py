from sqlalchemy import Column, ForeignKey
from persistence import db

location_badges = db.Table(
    "location_badges",
    Column("location_id", ForeignKey("fishing_locations.id", ondelete="CASCADE"), primary_key=True),
    Column("badge_id", ForeignKey("badges.id", ondelete="CASCADE"), primary_key=True, index=True),
)