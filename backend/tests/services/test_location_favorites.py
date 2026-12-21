"""Favorite service under concurrent requests, and the cache hook (services/location_favorites.py).

Contract:
- two favorites for the same user and location at once never fail on the primary key:
  the favorite exists once
- every favorite change runs the hook that phase 6 uses to clear the popular-locations cache
  (spec: invalidate on a change in favorite count)
"""
import pytest
from sqlalchemy import text

import services.location_favorites as favorites_service
from models import UserRole
from persistence import db
from services import add_favorite, remove_favorite
from tests.helpers.concurrency import TIMEOUT, run_in_thread, wait_until_a_query_is_blocked_on_a_lock
from tests.helpers.factories import make_location, make_user


def test_same_favorite_twice_at_once_never_fails_on_the_key(app):
    """Request A has inserted the same (location, user) row but not committed yet when request B
    adds the favorite. B must wait for A, then leave the row as it is. A find-then-insert would
    see no row, insert, and fail on the primary key with a 500."""
    location = make_location(make_user(UserRole.AUTHOR))
    user = make_user()
    user_id, location_id = user.id, location.id
    db.session.commit()

    with db.engine.connect() as connection:
        transaction = connection.begin()
        connection.execute(text("INSERT INTO location_favorites (location_id, user_id) "
                                "VALUES (:location, :user)"), {"location": location_id, "user": user_id})
        thread, errors = run_in_thread(app, add_favorite, user_id, location_id)

        wait_until_a_query_is_blocked_on_a_lock()
        transaction.commit()

    thread.join(TIMEOUT)
    assert not thread.is_alive() and errors == []
    assert db.session.execute(text("SELECT count(*) FROM location_favorites")).scalar() == 1


@pytest.mark.parametrize("change", [
    lambda user, location_id: add_favorite(user, location_id),
    lambda user, location_id: remove_favorite(user, location_id),
], ids=["add favorite", "remove favorite"])
def test_favorite_changes_run_the_cache_hook(monkeypatch, change):
    calls = []
    # Patched where it is used: location_favorites imported the function under its own name
    monkeypatch.setattr(favorites_service, "on_locations_changed", lambda: calls.append(True))
    location = make_location(make_user(UserRole.AUTHOR))

    change(make_user(), location.id)

    assert calls == [True]
