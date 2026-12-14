from sqlalchemy import String, Text, Index, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from persistence import db


class Badge(db.Model):
    __tablename__ = "badges"
    # Constraints
    __table_args__ = (
        Index("uq_badge_name_lower", func.lower(text("name")), unique = True),
    )

    # Columns
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str | None] = mapped_column(Text)

    # Relationships
    locations: Mapped[list["FishingLocation"]] = relationship(secondary="location_badges", back_populates="badges", passive_deletes=True)