from datetime import date
from sqlalchemy import ForeignKey, Date, String, CheckConstraint, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship

from persistence import db


class Catch(db.Model):
    __tablename__ = "catches"

    # Constraints
    __table_args__ = (
        CheckConstraint("length_cm > 0", name="ck_catch_length"),
        CheckConstraint("weight_kg > 0", name="ck_catch_weight"),
    )

    # Columns
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    location_id: Mapped[int | None] = mapped_column(ForeignKey("fishing_locations.id", ondelete="SET NULL"), index=True)
    fish_id: Mapped[int | None] = mapped_column(ForeignKey("fish.id", ondelete="SET NULL"))
    weight_kg: Mapped[float] = mapped_column(Float)
    length_cm: Mapped[float] = mapped_column(Float)
    caught_at: Mapped[date] = mapped_column(Date)
    image_path: Mapped[str | None] = mapped_column(String(255))

    # Relationships
    fisherman: Mapped["User"] = relationship(back_populates="catches")