"""Rating service under concurrent requests, and the cache hook (services/location_ratings.py).

Contract:
- two ratings for the same user and location at once never fail on the primary key:
  the rating ends with the last value
- every rating change runs the hook that phase 6 uses to clear the popular-locations cache
  (spec: invalidate on a new rating)
"""
import pytest
from sqlalchemy import text

import services.location_ratings as ratings_service
from models import UserRole
from persistence import db
from services import rate_location, remove_rating
from tests.helpers.concurrency import TIMEOUT, run_in_thread, wait_until_a_query_is_blocked_on_a_lock
from tests.helpers.factories import make_location, make_user


def test_same_rating_twice_at_once_never_fails_on_the_key(app):
    """Request A has inserted the same (location, user) row but not committed yet when request B
    rates. B must wait for A, then change the value. A find-then-insert would see no row,
    insert, and fail on the primary key with a 500."""
    location = make_location(make_user(UserRole.AUTHOR))
    user = make_user()
    user_id, location_id = user.id, location.id
    db.session.commit()

    with db.engine.connect() as connection:
        transaction = connection.begin()
        connection.execute(text("INSERT INTO location_ratings (location_id, user_id, value) "
                                "VALUES (:location, :user, 2)"), {"location": location_id, "user": user_id})
        thread, errors = run_in_thread(app, rate_location, user_id, location_id, {"value": 5})

        wait_until_a_query_is_blocked_on_a_lock()
        transaction.commit()

    thread.join(TIMEOUT)
    assert not thread.is_alive() and errors == []
    assert db.session.execute(text("SELECT value FROM location_ratings")).scalars().all() == [5]


@pytest.mark.parametrize("change", [
    lambda user, location_id: rate_location(user, location_id, {"value": 4}),
    lambda user, location_id: remove_rating(user, location_id),
], ids=["rate", "remove rating"])
def test_rating_changes_run_the_cache_hook(monkeypatch, change):
    calls = []
    # Patched where it is used: location_ratings imported the function under its own name
    monkeypatch.setattr(ratings_service, "on_locations_changed", lambda: calls.append(True))
    location = make_location(make_user(UserRole.AUTHOR))

    change(make_user(), location.id)

    assert calls == [True]
