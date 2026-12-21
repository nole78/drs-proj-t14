from datetime import datetime
from sqlalchemy import ForeignKey, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from persistence import db


class LocationFavorite(db.Model):
    # Mapped class instead of a secondary relationship (User.favorite_locations), so every
    # read is an explicit query that can hide soft-deleted locations
    __tablename__ = "location_favorites"

    # Columns
    # user_id first: the hot query is "my favorites" (leftmost index column)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    # Separate index: "favorite count of a location"
    location_id: Mapped[int] = mapped_column(ForeignKey("fishing_locations.id", ondelete="CASCADE"), primary_key=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    # Relationships (many-to-one only)
    user: Mapped["User"] = relationship()
    location: Mapped["FishingLocation"] = relationship()
