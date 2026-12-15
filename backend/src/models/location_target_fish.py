from sqlalchemy import Column, ForeignKey
from persistence import db

location_target_fish = db.Table(
    "location_target_fish",
    Column("location_id", ForeignKey("fishing_locations.id", ondelete="CASCADE"), primary_key=True),
    Column("fish_id", ForeignKey("fish.id", ondelete="CASCADE"), primary_key=True, index=True),
)