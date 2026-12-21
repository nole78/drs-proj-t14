"""PUT/DELETE /api/locations/<id>/rating and the viewer's own rating in the detail.

Contract (spec "Upravljanje ribolovnim lokacijama": "Ostali korisnici mogu da ocene lokaciju ocenom
na skali od jedan do pet"; team decisions in docs/decisions.md):
- any logged-in user except the location's author rates it, with a whole number from 1 to 5
- one rating per user per location: rating again changes it, it never adds a second one
- a user can remove their own rating; removing when there is none is fine
- the detail shows the average, the count and, for a logged-in viewer, their own rating
- a deleted location can't be rated (404)
- order of checks: 404, then 403, then 400
"""
from datetime import timedelta

import pytest
from flask_jwt_extended import create_access_token
from sqlalchemy import func

from models import LocationRating, UserRole
from persistence import db
from tests.helpers.factories import auth_header, make_image, make_location, make_user, rate, upload


def put_rating(client, location_id, user, body):
    return client.put(f"/api/locations/{location_id}/rating", headers=auth_header(user), json=body)


def detail(client, location_id, user=None) -> dict:
    headers = auth_header(user) if user else {}
    response = client.get(f"/api/locations/{location_id}", headers=headers)
    assert response.status_code == 200, response.get_json()
    return response.get_json()["data"]


def soft_delete(location) -> None:
    location.deleted_at = func.now()
    db.session.commit()


def stored_ratings() -> list[tuple[int, int, int]]:
    db.session.expire_all()
    return [(row.location_id, row.user_id, row.value) for row in db.session.scalars(db.select(LocationRating))]


# --- rating ---------------------------------------------------------------------------

@pytest.mark.parametrize("role", [UserRole.FISHERMAN, UserRole.AUTHOR, UserRole.ADMIN])
def test_any_logged_in_user_except_the_author_can_rate(client, role):
    location = make_location(make_user(UserRole.AUTHOR))
    user = make_user(role)

    response = put_rating(client, location.id, user, {"value": 4})

    assert response.status_code == 204
    data = detail(client, location.id, user)
    assert (data["avg_rating"], data["rating_count"], data["my_rating"]) == (4.0, 1, 4)


def test_rating_again_changes_the_rating_instead_of_adding_one(client):
    location = make_location(make_user(UserRole.AUTHOR))
    user = make_user()

    put_rating(client, location.id, user, {"value": 2})
    assert put_rating(client, location.id, user, {"value": 5}).status_code == 204

    assert stored_ratings() == [(location.id, user.id, 5)]
    data = detail(client, location.id, user)
    assert (data["avg_rating"], data["rating_count"], data["my_rating"]) == (5.0, 1, 5)


def test_changed_rating_records_when_it_was_changed(client):
    location = make_location(make_user(UserRole.AUTHOR))
    user = make_user()
    put_rating(client, location.id, user, {"value": 2})

    put_rating(client, location.id, user, {"value": 3})

    db.session.expire_all()
    rating = db.session.scalar(db.select(LocationRating))
    assert rating.updated_at > rating.created_at


def test_average_is_over_all_users(client):
    location = make_location(make_user(UserRole.AUTHOR))
    for value in (5, 4, 4):
        put_rating(client, location.id, make_user(), {"value": value})

    data = detail(client, location.id)

    assert (data["avg_rating"], data["rating_count"]) == (4.33, 3)


def test_author_cannot_rate_their_own_location(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)

    response = put_rating(client, location.id, author, {"value": 5})

    assert response.status_code == 403
    assert stored_ratings() == []


def test_location_whose_author_was_deleted_can_be_rated(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    db.session.delete(author)
    db.session.commit()

    assert put_rating(client, location.id, make_user(), {"value": 3}).status_code == 204


@pytest.mark.parametrize("body", [
    {"value": 0},
    {"value": 6},
    {"value": -1},
    {"value": 4.5},            # no half stars
    {"value": 4.0},            # a float, even a whole one
    {"value": "5"},            # a string
    {"value": True},           # Python counts True as 1
    {"value": None},
    {"value": 2**40},
    {},
    [5],
    None,                      # no JSON body at all
])
def test_rating_must_be_a_whole_number_from_1_to_5(client, body):
    location = make_location(make_user(UserRole.AUTHOR))

    response = put_rating(client, location.id, make_user(), body)

    assert response.status_code == 400
    assert "value" in response.get_json()["fields"]
    assert stored_ratings() == []


def test_author_with_an_invalid_rating_gets_403_not_validation_details(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)

    assert put_rating(client, location.id, author, {"value": 99}).status_code == 403


def test_rating_requires_login(client):
    location = make_location(make_user(UserRole.AUTHOR))

    assert client.put(f"/api/locations/{location.id}/rating", json={"value": 4}).status_code == 401
    assert client.delete(f"/api/locations/{location.id}/rating").status_code == 401


def test_missing_or_deleted_location_cannot_be_rated(client):
    location = make_location(make_user(UserRole.AUTHOR))
    soft_delete(location)
    user = make_user()

    for location_id in (location.id, 999999, 2**40):
        assert put_rating(client, location_id, user, {"value": 9}).status_code == 404
        assert client.delete(f"/api/locations/{location_id}/rating",
                             headers=auth_header(user)).status_code == 404


# --- removing a rating ----------------------------------------------------------------

def test_user_removes_their_rating(client):
    location = make_location(make_user(UserRole.AUTHOR))
    user, other = make_user(), make_user()
    rate(location, user, 2)
    rate(location, other, 4)

    response = client.delete(f"/api/locations/{location.id}/rating", headers=auth_header(user))

    assert response.status_code == 204
    data = detail(client, location.id, user)
    assert (data["avg_rating"], data["rating_count"], data["my_rating"]) == (4.0, 1, None)


def test_removing_when_there_is_no_rating_is_fine(client):
    location = make_location(make_user(UserRole.AUTHOR))

    assert client.delete(f"/api/locations/{location.id}/rating",
                         headers=auth_header(make_user())).status_code == 204


# --- the viewer's own rating in the detail --------------------------------------------

def test_anonymous_detail_has_no_own_rating_or_favorite(client):
    location = make_location(make_user(UserRole.AUTHOR))
    rate(location, make_user(), 5)

    data = detail(client, location.id)

    assert data["my_rating"] is None
    assert data["is_favorite"] is False


def test_detail_shows_only_the_viewers_own_rating(client):
    location = make_location(make_user(UserRole.AUTHOR))
    rater, viewer = make_user(), make_user()
    rate(location, rater, 5)

    assert detail(client, location.id, rater)["my_rating"] == 5
    assert detail(client, location.id, viewer)["my_rating"] is None


def test_anonymous_request_after_a_logged_in_one_shows_nothing_personal(client):
    # Requests in one test share an app context (see conftest): the login must not carry over
    location = make_location(make_user(UserRole.AUTHOR))
    user = make_user()
    rate(location, user, 3)

    assert detail(client, location.id, user)["my_rating"] == 3
    assert detail(client, location.id)["my_rating"] is None


def test_detail_with_an_expired_token_is_401(client):
    # Team decision: optional login forgives only a missing token; the frontend logs out and retries
    user = make_user()
    token = create_access_token(identity=str(user.id), additional_claims={"role": user.role.value},
                                expires_delta=timedelta(seconds=-1))
    location = make_location(make_user(UserRole.AUTHOR))

    response = client.get(f"/api/locations/{location.id}", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 401


def test_responses_from_edit_and_image_upload_include_the_owners_view(client):
    # The detail returned by PUT is the same shape as GET for the same user
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    client.put(f"/api/locations/{location.id}/favorite", headers=auth_header(author))

    data = client.put(f"/api/locations/{location.id}/image", headers=auth_header(author),
                      data=upload(make_image())).get_json()["data"]

    assert data["is_favorite"] is True
    assert data["my_rating"] is None
