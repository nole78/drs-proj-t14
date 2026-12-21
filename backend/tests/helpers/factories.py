"""Builders for test data: each test sets up exactly what it needs in one line.

All of them write through db.session and commit, so they need the app context that
conftest.clean_database opens for every test.
"""
from datetime import date
from io import BytesIO
from itertools import count

from flask_jwt_extended import create_access_token
from PIL import Image

from models import (Badge, Difficulty, Fish, FishingLocation, LocationFavorite, LocationRating, Season,
                    TimeOfDay, User, UserRole, WaterType)
from persistence import db

_numbers = count(1)


def make_user(role: UserRole = UserRole.FISHERMAN, **fields) -> User:
    number = next(_numbers)
    values = dict(name="Test", surname=f"Korisnik{number}", email=f"user{number}@example.com",
                  date_of_birth=date(1990, 1, 1), password_hash="not-used", role=role)
    user = User(**(values | fields))
    db.session.add(user)
    db.session.commit()
    return user


def auth_header(user: User) -> dict:
    # Same claims as services/auth._issue_token, without going through login
    token = create_access_token(identity=str(user.id), additional_claims={"role": user.role.value})
    return {"Authorization": f"Bearer {token}"}


def make_fish(*names: str) -> list[Fish]:
    fish = [Fish(name=name) for name in names]
    db.session.add_all(fish)
    db.session.commit()
    return fish


def make_badge(code: str, name: str | None = None) -> Badge:
    badge = Badge(code=code, name=name or code.replace("_", " ").capitalize())
    db.session.add(badge)
    db.session.commit()
    return badge


def make_location(author: User | None = None, *, commit: bool = True, **fields) -> FishingLocation:
    values = dict(name="Dunav kod Banatske Palanke", latitude=44.82, longitude=21.33,
                  water_type=WaterType.RIVER, recommended_seasons=[Season.SUMMER],
                  recommended_times_of_day=[TimeOfDay.MORNING], recommended_trip_length_hours=4,
                  difficulty=Difficulty.BEGINNER, recommended_fisherman_count=2,
                  gear_and_baits="Feeder, kukuruz", technique="Zabaciti uz obalu")
    location = FishingLocation(**(values | fields), author=author)
    db.session.add(location)
    if commit:
        db.session.commit()
    return location


def rate(location: FishingLocation, user: User, value: int) -> None:
    db.session.add(LocationRating(location_id=location.id, user_id=user.id, value=value))
    db.session.commit()


def favorite(location: FishingLocation, user: User) -> None:
    db.session.add(LocationFavorite(location_id=location.id, user_id=user.id))
    db.session.commit()


def location_payload(fish_ids: list[int], **overrides) -> dict:
    """A valid JSON body for POST/PUT /api/locations, as the frontend form sends it."""
    payload = {
        "name": "Savsko jezero",
        "latitude": 44.7866,
        "longitude": 20.4489,
        "water_type": "lake",
        "recommended_seasons": ["spring", "summer"],
        "recommended_times_of_day": ["morning", "evening"],
        "recommended_trip_length_hours": 5,
        "difficulty": "intermediate",
        "recommended_fisherman_count": 3,
        "gear_and_baits": "Plovak, crvi",
        "technique": "Lov sa obale uz trsku",
        "fish_ids": fish_ids,
        "badge_ids": [],
    }
    return payload | overrides


def make_image(format: str = "JPEG", size: tuple[int, int] = (800, 600), mode: str = "RGB",
               color="steelblue", **save_options) -> bytes:
    """Image file bytes made in memory, as a browser would upload them."""
    output = BytesIO()
    Image.new(mode, size, color).save(output, format, **save_options)
    return output.getvalue()


def upload(data: bytes, filename: str = "photo.jpg") -> dict:
    """Multipart body for the test client: client.put(url, data=upload(...))."""
    return {"image": (BytesIO(data), filename)}
