"""PUT/DELETE /api/locations/<id>/favorite and GET /api/locations/favorites.

Contract (spec "Omiljene lokacije i praćenje": "Korisniku treba omogućiti dodavanje lokacija u listu
omiljenih"; team decisions in docs/decisions.md):
- any logged-in user can add a location to their favorites, the author included
- adding twice or removing something that is not a favorite is fine (the result is the same)
- the detail shows the favorite count and, for a logged-in viewer, whether it is their favorite
- "my favorites" lists only the user's own, most recently added first, without deleted locations
- a deleted location can't be added or removed (404)
"""
import pytest
from sqlalchemy import func

from models import LocationFavorite, UserRole
from persistence import db
from tests.helpers.factories import auth_header, favorite, make_location, make_user, rate

SUMMARY_FIELDS = {"id", "name", "latitude", "longitude", "water_type", "difficulty", "avg_rating", "rating_count",
                  "badges"}


def put_favorite(client, location_id, user):
    return client.put(f"/api/locations/{location_id}/favorite", headers=auth_header(user))


def delete_favorite(client, location_id, user):
    return client.delete(f"/api/locations/{location_id}/favorite", headers=auth_header(user))


def detail(client, location_id, user=None) -> dict:
    headers = auth_header(user) if user else {}
    return client.get(f"/api/locations/{location_id}", headers=headers).get_json()["data"]


def my_favorites(client, user) -> list[dict]:
    response = client.get("/api/locations/favorites", headers=auth_header(user))
    assert response.status_code == 200, response.get_json()
    return response.get_json()["data"]


def soft_delete(location) -> None:
    location.deleted_at = func.now()
    db.session.commit()


def favorite_rows() -> int:
    return db.session.scalar(db.select(func.count()).select_from(LocationFavorite))


# --- adding and removing --------------------------------------------------------------

@pytest.mark.parametrize("role", [UserRole.FISHERMAN, UserRole.AUTHOR, UserRole.ADMIN])
def test_any_logged_in_user_can_add_a_favorite(client, role):
    location = make_location(make_user(UserRole.AUTHOR))
    user = make_user(role)

    assert put_favorite(client, location.id, user).status_code == 204

    data = detail(client, location.id, user)
    assert (data["favorite_count"], data["is_favorite"]) == (1, True)


def test_author_can_add_their_own_location(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)

    assert put_favorite(client, location.id, author).status_code == 204
    assert detail(client, location.id, author)["is_favorite"] is True


def test_adding_twice_keeps_one_favorite(client):
    location = make_location(make_user(UserRole.AUTHOR))
    user = make_user()

    put_favorite(client, location.id, user)
    assert put_favorite(client, location.id, user).status_code == 204

    assert favorite_rows() == 1
    assert detail(client, location.id)["favorite_count"] == 1


def test_user_removes_a_favorite(client):
    location = make_location(make_user(UserRole.AUTHOR))
    user, other = make_user(), make_user()
    favorite(location, user)
    favorite(location, other)

    assert delete_favorite(client, location.id, user).status_code == 204

    data = detail(client, location.id, user)
    assert (data["favorite_count"], data["is_favorite"]) == (1, False)


def test_removing_something_that_is_not_a_favorite_is_fine(client):
    location = make_location(make_user(UserRole.AUTHOR))

    assert delete_favorite(client, location.id, make_user()).status_code == 204


def test_detail_shows_whether_it_is_the_viewers_favorite(client):
    location = make_location(make_user(UserRole.AUTHOR))
    fan, viewer = make_user(), make_user()
    favorite(location, fan)

    assert detail(client, location.id, fan)["is_favorite"] is True
    assert detail(client, location.id, viewer)["is_favorite"] is False
    assert detail(client, location.id)["is_favorite"] is False


def test_favorites_require_login(client):
    location = make_location(make_user(UserRole.AUTHOR))

    assert client.put(f"/api/locations/{location.id}/favorite").status_code == 401
    assert client.delete(f"/api/locations/{location.id}/favorite").status_code == 401
    assert client.get("/api/locations/favorites").status_code == 401


def test_missing_or_deleted_location_cannot_be_added_or_removed(client):
    location = make_location(make_user(UserRole.AUTHOR))
    soft_delete(location)
    user = make_user()

    for location_id in (location.id, 999999, 2**40):
        assert put_favorite(client, location_id, user).status_code == 404
        assert delete_favorite(client, location_id, user).status_code == 404


# --- my favorites ---------------------------------------------------------------------

def test_my_favorites_lists_only_mine_newest_first(client):
    author = make_user(UserRole.AUTHOR)
    first, second, not_mine = (make_location(author, name=name) for name in ("Ada", "Bela Crkva", "Ćuprija"))
    user, other = make_user(), make_user()
    put_favorite(client, first.id, user)
    put_favorite(client, second.id, user)
    put_favorite(client, not_mine.id, other)

    assert [item["name"] for item in my_favorites(client, user)] == ["Bela Crkva", "Ada"]


def test_my_favorites_are_summary_cards_with_ratings(client):
    location = make_location(make_user(UserRole.AUTHOR))
    user = make_user()
    favorite(location, user)
    rate(location, make_user(), 4)

    [item] = my_favorites(client, user)

    assert set(item) == SUMMARY_FIELDS
    assert (item["id"], item["avg_rating"], item["rating_count"]) == (location.id, 4.0, 1)


def test_my_favorites_is_empty_without_favorites(client):
    assert my_favorites(client, make_user()) == []


def test_deleted_location_disappears_from_favorites_but_the_favorite_is_kept(client):
    # Kept so that a restored location comes back in the list
    location = make_location(make_user(UserRole.AUTHOR))
    user = make_user()
    favorite(location, user)

    soft_delete(location)

    assert my_favorites(client, user) == []
    assert favorite_rows() == 1
