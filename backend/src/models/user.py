from persistence import db
from models.soft_delete import SoftDeleteMixin
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, DateTime, func, Date, Index, text
from enum import Enum
from datetime import datetime, date


class UserRole(Enum):
    # Adding enum types later does not change db enum through migrations
    # (manual migration creation needed)
    FISHERMAN = "fisherman"
    AUTHOR = "author"
    ADMIN = "admin"

class Gender(Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"

class User(SoftDeleteMixin, db.Model):
    # No need for __init__ SQLAlchemy adds init with named arguments by default
    # Example: user = User(email="example@example.com")
    # Table name is necessary
    __tablename__ = "users"
    # Constraints
    # Constraints
    __table_args__ = (
        Index("uq_email_lower", func.lower(text("email")), unique = True),
    )

    # Columns
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    surname: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255))
    date_of_birth: Mapped[date] = mapped_column(Date)
    gender: Mapped[Gender] = mapped_column(default=Gender.OTHER)
    state: Mapped[str | None] = mapped_column(String(100))
    street: Mapped[str | None] = mapped_column(String(255))
    street_number: Mapped[str | None] = mapped_column(String(30))
    password_hash: Mapped[str]
    role: Mapped[UserRole] = mapped_column(default=UserRole.FISHERMAN)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True),server_default=func.now())
    image_path: Mapped[str | None] = mapped_column(String(255))

    # Relationships
    locations: Mapped[list["FishingLocation"]] = relationship(back_populates="author", passive_deletes=True)
    verification_requests: Mapped[list["VerificationRequest"]] = relationship(back_populates="requester",
                                                                              foreign_keys="VerificationRequest.requester_id",
                                                                              passive_deletes=True)
    verification_reviews: Mapped[list["VerificationRequest"]] = relationship(back_populates="reviewer",
                                                                             foreign_keys="VerificationRequest.reviewer_id")
    catches: Mapped[list["Catch"]] = relationship(back_populates="fisherman", passive_deletes=True)