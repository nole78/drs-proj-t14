from sqlalchemy import String, Text, Index, func, text, UniqueConstraint, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from persistence import db


class Badge(db.Model):
    __tablename__ = "badges"
    # Constraints
    __table_args__ = (
        Index("uq_badge_name_lower", func.lower(text("name")), unique = True),
        UniqueConstraint("code", name="uq_badge_code"),
        # code is a stable identifier for the client (icons, filters), never shown to users
        CheckConstraint("code ~ '^[a-z][a-z0-9_]*$'", name="ck_badge_code_format"),
    )

    # Columns
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(50))  # e.g. night_fishing, free, kid_friendly
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str | None] = mapped_column(Text)

    # Relationships
    locations: Mapped[list["FishingLocation"]] = relationship(secondary="location_badges", back_populates="badges", passive_deletes=True)