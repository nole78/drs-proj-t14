from datetime import datetime
from sqlalchemy import ForeignKey, SmallInteger, DateTime, CheckConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from persistence import db


class LocationRating(db.Model):
    # Mapped class (not a plain db.Table) because the link has its own data: value and timestamps
    __tablename__ = "location_ratings"
    # Constraints
    __table_args__ = (
        CheckConstraint("value BETWEEN 1 AND 5", name="ck_rating_value"),
    )

    # Columns
    # Composite primary key = one rating per user per location (upsert target: ON CONFLICT)
    # location_id first: the hot query is "average rating of a location" (leftmost index column)
    location_id: Mapped[int] = mapped_column(ForeignKey("fishing_locations.id", ondelete="CASCADE"), primary_key=True)
    # Separate index: deleting a user cascades by user_id, "my ratings" filters by it
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True, index=True)
    value: Mapped[int] = mapped_column(SmallInteger)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # onupdate only fires for ORM updates; a Core upsert (ON CONFLICT DO UPDATE) must set it explicitly
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships (many-to-one only; averages are computed with queries, not through lists)
    location: Mapped["FishingLocation"] = relationship()
    user: Mapped["User"] = relationship()
