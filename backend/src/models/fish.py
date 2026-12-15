from sqlalchemy import String, text, Index, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from persistence import db


class Fish(db.Model):
    __tablename__ = 'fish'
    # Constraints
    __table_args__ = (
        Index("uq_fish_name_lower", func.lower(text("name")), unique = True),
    )

    # Columns
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(255))

    # Relationships
    locations: Mapped[list["FishingLocation"]] = relationship(secondary="location_target_fish", back_populates="target_fish", passive_deletes=True)