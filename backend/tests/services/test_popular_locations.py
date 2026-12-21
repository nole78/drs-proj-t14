"""Popular locations and their Redis cache (services/popular_locations.py).

Contract (spec "Upotreba Redis-a": cache the list of the most popular locations, e.g. by rating or
number of favorites, and invalidate it when a location is added, edited or deleted, on a new rating
and when the number of favorites changes; TTL and invalidation strategy must be defined. Team
decisions in docs/decisions.md):
- ranked by Bayesian average: every location starts with CONFIDENCE (5) imaginary ratings equal to
  the site average, so a few top ratings don't beat many high ones; ties go to more favorites
- locations without ratings and deleted locations are left out, and ratings of deleted locations
  don't count in the site average
- at most POPULAR_LIMIT (10) locations
- the list is cached for POPULAR_TTL_SECONDS (10 minutes); every change that can move the ranking
  clears it, so the next read is fresh
- Redis is only a cache: when it is down the list comes from the database and changes still succeed
"""
import json
import logging
from io import BytesIO

import fakeredis
import pytest
from sqlalchemy import func
from werkzeug.datastructures import FileStorage

from models import FishingLocation, LocationRating, UserRole
from persistence import db
from services import (add_favorite, create_location, delete_location, list_popular_locations, rate_location,
                      remove_favorite, remove_location_image, remove_rating, set_location_image, update_location)
from services.locations import POPULAR_LOCATIONS_KEY
from services.popular_locations import POPULAR_LIMIT, POPULAR_TTL_SECONDS
from tests.helpers.factories import favorite, location_payload, make_fish, make_image, make_location, make_user, rate


@pytest.fixture
def author():
    return make_user(UserRole.AUTHOR)


def rated(author, name: str, *values: int) -> FishingLocation:
    """A location rated once by a new user for each value."""
    location = make_location(author, name=name)
    for value in values:
        rate(location, make_user(), value)
    return location


def popular_names() -> list[str]:
    return [item["name"] for item in list_popular_locations()]


def soft_delete(location) -> None:
    location.deleted_at = func.now()
    db.session.commit()


@pytest.fixture
def redis_down(monkeypatch):
    """A Redis that refuses every command, as when the server is not running."""
    server = fakeredis.FakeServer()
    server.connected = False
    monkeypatch.setattr("persistence.cache.redis_client", fakeredis.FakeRedis(server=server))


# --- ranking ---------------------------------------------------------------------------

def test_one_top_rating_does_not_beat_many_high_ratings(author):
    # Site average 45/11 = 4.09. Plain averages would rank Jedna petica (5.0) first; Bayesian:
    # Mnogo visokih (20.45 + 38) / 13 = 4.50, Jedna petica (20.45 + 5) / 6 = 4.24, Lose (20.45 + 2) / 7 = 3.21
    rated(author, "Jedna petica", 5)
    rated(author, "Mnogo visokih", 5, 5, 5, 4, 5, 5, 5, 4)
    rated(author, "Lose", 1, 1)

    assert popular_names() == ["Mnogo visokih", "Jedna petica", "Lose"]


def test_few_ratings_are_pulled_toward_the_site_average(author):
    # Site average 60/22 = 2.73 (pulled down by Lose). With 5 imaginary ratings at 2.73:
    # Deset cetvorki (13.64 + 40) / 15 = 3.58 beats Dve petice (13.64 + 10) / 7 = 3.38.
    # A plain average, or too few imaginary ratings (1), would put Dve petice first.
    rated(author, "Dve petice", 5, 5)
    rated(author, "Deset cetvorki", *[4] * 10)
    rated(author, "Lose", *[1] * 10)

    assert popular_names() == ["Deset cetvorki", "Dve petice", "Lose"]


def test_ratings_of_deleted_locations_do_not_count_in_the_site_average(author):
    # Active site average 50/12 = 4.17: Dve petice (20.83 + 10) / 7 = 4.40, Deset cetvorki 4.06.
    # Counting the deleted location's twenty 1s (average 2.19) would flip the order.
    rated(author, "Dve petice", 5, 5)
    rated(author, "Deset cetvorki", *[4] * 10)
    soft_delete(rated(author, "Obrisana", *[1] * 20))

    assert popular_names() == ["Dve petice", "Deset cetvorki"]


def test_tie_goes_to_the_location_with_more_favorites(author):
    fewer = rated(author, "Bez omiljenih", 4)       # created first: a lower id would win a plain tie
    more = rated(author, "Dve omiljene", 4)
    favorite(more, make_user())
    favorite(more, make_user())

    assert popular_names() == ["Dve omiljene", "Bez omiljenih"]
    assert fewer.id < more.id


def test_locations_without_ratings_are_left_out(author):
    unrated = make_location(author, name="Neocenjena")
    favorite(unrated, make_user())
    rated(author, "Ocenjena", 2)

    assert popular_names() == ["Ocenjena"]


def test_deleted_locations_are_left_out(author):
    rated(author, "Vidljiva", 3)
    soft_delete(rated(author, "Obrisana", 5, 5, 5))

    assert popular_names() == ["Vidljiva"]


def test_list_has_at_most_the_limit(author):
    for number in range(POPULAR_LIMIT):
        rated(author, f"Dobra {number}", 5)
    rated(author, "Losa 1", 1)
    rated(author, "Losa 2", 1)

    names = popular_names()

    assert len(names) == POPULAR_LIMIT == 10
    assert "Losa 1" not in names and "Losa 2" not in names


def test_entry_is_a_summary_card_with_rating_and_favorite_counts(author):
    location = rated(author, "Savsko jezero", 4, 5, 5)
    favorite(location, make_user())

    assert list_popular_locations() == [{
        "id": location.id, "name": "Savsko jezero", "latitude": 44.82, "longitude": 21.33,
        "water_type": "river", "difficulty": "beginner",
        "avg_rating": 4.67, "rating_count": 3, "favorite_count": 1,
    }]


def test_list_is_empty_without_ratings(author):
    make_location(author)

    assert list_popular_locations() == []


# --- cache -----------------------------------------------------------------------------

def test_list_is_cached_for_ten_minutes(author, fake_redis):
    rated(author, "Savsko jezero", 4)

    result = list_popular_locations()

    assert json.loads(fake_redis.get(POPULAR_LOCATIONS_KEY)) == result
    assert POPULAR_TTL_SECONDS == 600
    assert 590 < fake_redis.ttl(POPULAR_LOCATIONS_KEY) <= 600


def test_cached_list_is_served_without_asking_the_database(author):
    location = rated(author, "Savsko jezero", 4)
    list_popular_locations()
    # Written straight to the database, past the services, so nothing clears the cache
    rate(location, make_user(), 1)

    assert list_popular_locations()[0]["rating_count"] == 1


def test_empty_list_is_cached_too(author, fake_redis):
    list_popular_locations()
    rated(author, "Savsko jezero", 4)       # past the services: the cache is not cleared

    assert list_popular_locations() == []
    assert fake_redis.get(POPULAR_LOCATIONS_KEY) == "[]"


def as_upload() -> FileStorage:
    return FileStorage(stream=BytesIO(make_image()), filename="photo.jpg")


# Every change the spec lists: a location added, edited or deleted, a rating, a favorite.
# The image is included because it is a location change too.
CHANGES = {
    "create location": lambda author, other, location: create_location(author, location_payload(
        [make_fish("Šaran")[0].id])),
    "update location": lambda author, other, location: update_location(author, location.id, location_payload(
        [make_fish("Šaran")[0].id], name="Novo ime")),
    "delete location": lambda author, other, location: delete_location(author, location.id),
    "set image": lambda author, other, location: set_location_image(author, location.id, as_upload()),
    "remove image": lambda author, other, location: remove_location_image(author, location.id),
    "rate": lambda author, other, location: rate_location(other, location.id, {"value": 1}),
    "remove rating": lambda author, other, location: remove_rating(other, location.id),
    "add favorite": lambda author, other, location: add_favorite(other, location.id),
    "remove favorite": lambda author, other, location: remove_favorite(other, location.id),
}


@pytest.mark.parametrize("change", CHANGES.values(), ids=CHANGES.keys())
def test_every_change_clears_the_cache(author, fake_redis, upload_dir, change):
    location = rated(author, "Savsko jezero", 4)
    other = make_user()
    list_popular_locations()
    assert fake_redis.exists(POPULAR_LOCATIONS_KEY)

    change(author, other, location)

    assert not fake_redis.exists(POPULAR_LOCATIONS_KEY)


def test_new_rating_is_in_the_list_at_once(author):
    location = rated(author, "Savsko jezero", 4)
    assert list_popular_locations()[0]["rating_count"] == 1

    rate_location(make_user(), location.id, {"value": 2})

    assert list_popular_locations()[0]["rating_count"] == 2


# --- Redis down ------------------------------------------------------------------------

def test_list_comes_from_the_database_when_redis_is_down(author, redis_down, caplog):
    rated(author, "Savsko jezero", 4)

    with caplog.at_level(logging.WARNING):
        assert popular_names() == ["Savsko jezero"]

    assert "Redis read failed" in caplog.text


def test_changes_succeed_when_redis_is_down(author, redis_down, caplog):
    location = rated(author, "Savsko jezero", 4)
    user = make_user()

    with caplog.at_level(logging.WARNING):
        rate_location(user, location.id, {"value": 2})

    assert db.session.scalar(db.select(LocationRating.value).where(LocationRating.user_id == user.id)) == 2
    assert "Redis delete failed" in caplog.text
