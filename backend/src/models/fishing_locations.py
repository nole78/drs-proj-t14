from datetime import datetime
from enum import Enum
from sqlalchemy import String, Float, ForeignKey, CheckConstraint, TEXT, DateTime, Index, func
from sqlalchemy import Enum as SqlEnum
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship
from persistence import db

class WaterType(Enum):
    RIVER = "river"
    LAKE = "lake"
    CANAL = "canal"
    SEA = "sea"
    # Added after the enum type existed in the db: needs a hand-written migration
    # (ALTER TYPE ... ADD VALUE), autogenerate does not detect new enum members
    GRAVEL_PIT = "gravel_pit"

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
        # Seasons / times of day are arrays: at least one value is required
        CheckConstraint("cardinality(recommended_seasons) >= 1",
                        name="ck_location_has_season"),
        CheckConstraint("cardinality(recommended_times_of_day) >= 1",
                        name="ck_location_has_time_of_day"),
        # Map queries filter by visible area (latitude and longitude ranges)
        Index("ix_fishing_locations_lat_lon", "latitude", "longitude"),
    )

    # Columns
    id: Mapped[int] = mapped_column(primary_key=True)
    author_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    latitude: Mapped[float] = mapped_column(Float) # -90 to 90
    longitude: Mapped[float] = mapped_column(Float) # -180 to 180
    water_type: Mapped[WaterType]
    # One or more values, stored as Postgres arrays of the existing enum types
    recommended_seasons: Mapped[list[Season]] = mapped_column(ARRAY(SqlEnum(Season, name="season")))
    recommended_times_of_day: Mapped[list[TimeOfDay]] = mapped_column(ARRAY(SqlEnum(TimeOfDay, name="timeofday")))
    recommended_trip_length_hours: Mapped[int]
    difficulty: Mapped[Difficulty]
    recommended_fisherman_count: Mapped[int]
    gear_and_baits: Mapped[str] = mapped_column(TEXT)
    technique: Mapped[str] = mapped_column(TEXT)
    image_path: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    # Soft delete: NULL = active, timestamp = deleted (row stays, so data of other users tied to it survives)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    # Relationships
    target_fish: Mapped[list["Fish"]] = relationship(secondary="location_target_fish", back_populates="locations", passive_deletes=True)
    author: Mapped["User | None"] = relationship(back_populates="locations")
    badges: Mapped[list["Badge"]] = relationship(secondary="location_badges", back_populates="locations", passive_deletes=True)
    comments: Mapped[list["LocationComment"]] = relationship(back_populates="location", passive_deletes=True)