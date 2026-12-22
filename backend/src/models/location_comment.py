from datetime import datetime
from sqlalchemy import ForeignKey, String, TEXT, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from persistence import db


class LocationComment(db.Model):
    __tablename__ = "location_comments"

    # Columns
    location_id: Mapped[int] = mapped_column(ForeignKey("fishing_locations.id", ondelete="CASCADE"), primary_key=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(TEXT)
    image_path: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    edited_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    # Relationships
    author: Mapped["User"] = relationship()
    location: Mapped["FishingLocation"] = relationship(back_populates="comments")