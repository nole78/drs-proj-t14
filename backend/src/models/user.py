from persistence import db
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import String, DateTime
from enum import Enum
from datetime import datetime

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

class User(db.Model):
    # No need for __init__ SQLAlchemy adds init with named arguments by default
    # Example: user = User(email="example@example.com")
    # Table name is necessary
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    surname: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True)
    date_of_birth: Mapped[datetime] = mapped_column(DateTime)
    gender: Mapped[Gender] = mapped_column(default=Gender.OTHER)
    state: Mapped[str | None] = mapped_column(String(100))
    street: Mapped[str | None] = mapped_column(String(255))
    street_number: Mapped[str | None] = mapped_column(String(30))
    password_hash: Mapped[str]
    role: Mapped[UserRole] = mapped_column(default=UserRole.FISHERMAN)