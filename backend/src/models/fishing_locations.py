from enum import Enum
from sqlalchemy import String, Float, ForeignKey, CheckConstraint, TEXT
from sqlalchemy.orm import Mapped, mapped_column, relationship
from persistence import db

class WaterType(Enum):
    RIVER = "river"
    LAKE = "lake"
    CANAL = "canal"
    SEA = "sea"

class Season(Enum):
    SUMMER = "summer"
    WINTER = "winter"
    SPRING = "spring"
    AUTUMN = "autumn"

class TimeOfDay(Enum):
    MORNING = "morning"
    EVENING = "evening"
    NIGHT = "night"
    AFTERNOON = "afternoon"

class Difficulty(Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"

class FishingLocation(db.Model):
    __tablename__ = 'fishing_locations'

    # Constraints
    __table_args__ = (
        CheckConstraint("latitude BETWEEN -90 AND 90",
                        name="ck_location_lat"),
        CheckConstraint("longitude BETWEEN -180 AND 180",
                        name="ck_location_lon"),
        CheckConstraint("recommended_fisherman_count >= 1",
                        name="ck_positive_fisherman_count"),
        CheckConstraint("recommended_trip_length_hours >= 1",
                        name="ck_positive_trip_len"),
    )

    # Columns
    id: Mapped[int] = mapped_column(primary_key=True)
    author_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    latitude: Mapped[float] = mapped_column(Float) # -90 to 90
    longitude: Mapped[float] = mapped_column(Float) # -180 to 180
    water_type: Mapped[WaterType]
    recommended_season: Mapped[Season]
    recommended_time_of_day: Mapped[TimeOfDay]
    recommended_trip_length_hours: Mapped[int]
    difficulty: Mapped[Difficulty]
    recommended_fisherman_count: Mapped[int]
    gear_and_baits: Mapped[str] = mapped_column(TEXT)
    technique: Mapped[str] = mapped_column(TEXT)
    image_path: Mapped[str | None] = mapped_column(String(255))

    # Relationships
    target_fish: Mapped[list["Fish"]] = relationship(secondary="location_target_fish", back_populates="locations", passive_deletes=True)
    author: Mapped["User | None"] = relationship(back_populates="locations")
    badges: Mapped[list["Badge"]] = relationship(secondary="location_badges", back_populates="locations", passive_deletes=True)