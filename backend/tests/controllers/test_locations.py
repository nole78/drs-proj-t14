"""/api/locations: the location CRUD.

Contract (spec "Upravljanje ribolovnim lokacijama", plus the team decisions in docs/decisions.md):
- only a user with the AUTHOR role can create a location
- only the user who posted a location can edit or delete it
- others can read it, rate it and add it to favorites (reading is public)
- a deleted location disappears everywhere (soft delete: the row stays)
- the map asks for the visible rectangle (bbox), capped at LIST_LIMIT results
- every marker carries its badge codes, so the hover card shows them without another request
- search by name ignores case and Serbian diacritics
- the popular list is public (ranking and cache: tests/services/test_popular_locations.py)
"""
import pytest
from sqlalchemy import event

from models import Difficulty, FishingLocation, User, UserRole, WaterType
from persistence import db
from services import LIST_LIMIT
from tests.helpers.factories import (auth_header, favorite, location_payload, make_badge, make_fish,
                                     make_location, make_user, rate)

SUMMARY_FIELDS = {"id", "name", "latitude", "longitude", "water_type", "difficulty", "avg_rating", "rating_count",
                  "badges"}
DETAIL_FIELDS = {"id", "name", "latitude", "longitude", "water_type", "recommended_seasons",
                 "recommended_times_of_day", "recommended_trip_length_hours", "difficulty",
                 "recommended_fisherman_count", "gear_and_baits", "technique", "image_url", "target_fish",
                 "badges", "author", "avg_rating", "rating_count", "favorite_count", "my_rating", "is_favorite",
                 "created_at"}

POPULAR_FIELDS = {"id", "name", "latitude", "longitude", "water_type", "difficulty", "avg_rating", "rating_count",
                  "favorite_count"}


def list_names(client, query: str = "") -> list[str]:
    response = client.get(f"/api/locations{query}")
    assert response.status_code == 200, response.get_json()
    return [item["name"] for item in response.get_json()["data"]["items"]]


# --- GET /api/locations ----------------------------------------------------------------

def test_list_is_public_and_returns_marker_fields(client):
    make_location(make_user(UserRole.AUTHOR), name="Savsko jezero")

    response = client.get("/api/locations")

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert data["truncated"] is False
    assert len(data["items"]) == 1
    assert set(data["items"][0]) == SUMMARY_FIELDS
    assert data["items"][0]["water_type"] == "river"
    assert data["items"][0]["difficulty"] == "beginner"


def test_markers_carry_their_badge_codes(client):
    author = make_user(UserRole.AUTHOR)
    night, free = make_badge("night_fishing"), make_badge("free")
    make_location(author, name="Sa oznakama", badges=[night, free])
    make_location(author, name="Bez oznaka")

    items = client.get("/api/locations").get_json()["data"]["items"]

    # Codes only, sorted, so the same badges always come in the same order
    assert {item["name"]: item["badges"] for item in items} == {"Sa oznakama": ["free", "night_fishing"],
                                                                "Bez oznaka": []}


def count_queries(client, url: str) -> int:
    statements = []

    def remember(*_args):
        statements.append(1)

    engine = db.engine
    event.listen(engine, "before_cursor_execute", remember)
    try:
        assert client.get(url).status_code == 200
    finally:
        event.remove(engine, "before_cursor_execute", remember)
    return len(statements)


def test_badges_do_not_add_a_query_per_marker(client):
    author = make_user(UserRole.AUTHOR)
    badges = [make_badge("night_fishing"), make_badge("free")]
    make_location(author, name="Prva", badges=badges)
    one_marker = count_queries(client, "/api/locations")

    for number in range(10):
        make_location(author, name=f"Lokacija {number}", badges=badges)

    assert count_queries(client, "/api/locations") == one_marker


def test_list_is_empty_when_there_are_no_locations(client):
    assert client.get("/api/locations").get_json() == {"data": {"items": [], "truncated": False}}


def test_list_shows_average_rating_and_number_of_ratings(client):
    author = make_user(UserRole.AUTHOR)
    rated = make_location(author, name="Ocenjena")
    make_location(author, name="Neocenjena")
    rate(rated, make_user(), 4)
    rate(rated, make_user(), 5)

    items = {item["name"]: item for item in client.get("/api/locations").get_json()["data"]["items"]}

    assert items["Ocenjena"]["avg_rating"] == 4.5
    assert items["Ocenjena"]["rating_count"] == 2
    assert items["Neocenjena"]["avg_rating"] is None
    assert items["Neocenjena"]["rating_count"] == 0


def test_deleted_location_is_not_listed(client):
    author = make_user(UserRole.AUTHOR)
    make_location(author, name="Aktivna")
    deleted = make_location(author, name="Obrisana")
    client.delete(f"/api/locations/{deleted.id}", headers=auth_header(author))

    assert list_names(client) == ["Aktivna"]


def test_bbox_returns_only_locations_inside_the_rectangle(client):
    make_location(name="Beograd", latitude=44.8, longitude=20.45)
    make_location(name="Novi Sad", latitude=45.25, longitude=19.85)
    make_location(name="Niš", latitude=43.32, longitude=21.9)
    make_location(name="Na ivici", latitude=44.0, longitude=20.0)

    # Rectangle around Belgrade; the edge (20.0, 44.0) counts as inside
    assert list_names(client, "?bbox=20.0,44.0,21.0,45.0") == ["Beograd", "Na ivici"]


def test_invalid_bbox_is_rejected_with_a_field_error(client):
    response = client.get("/api/locations?bbox=21,44,19,45")

    assert response.status_code == 400
    assert "bbox" in response.get_json()["fields"]


def test_search_ignores_case_and_serbian_diacritics(client):
    make_location(name="Šaranski ribnjak Ečka")
    make_location(name="Đurđevo kanal")
    make_location(name="Savsko jezero")

    assert list_names(client, "?search=saran") == ["Šaranski ribnjak Ečka"]
    assert list_names(client, "?search=ŠARAN") == ["Šaranski ribnjak Ečka"]
    assert list_names(client, "?search=ecka") == ["Šaranski ribnjak Ečka"]
    assert list_names(client, "?search=durdevo") == ["Đurđevo kanal"]
    assert list_names(client, "?search=jezer") == ["Savsko jezero"]


def test_search_treats_like_wildcards_as_plain_characters(client):
    make_location(name="Savsko jezero")
    make_location(name="Jezero 100% čisto")

    assert list_names(client, "?search=%25") == ["Jezero 100% čisto"]   # %25 is "%" in a URL
    assert list_names(client, "?search=_") == []


def test_search_and_bbox_combine(client):
    make_location(name="Dunav Beograd", latitude=44.8, longitude=20.45)
    make_location(name="Dunav Novi Sad", latitude=45.25, longitude=19.85)

    assert list_names(client, "?search=dunav&bbox=20,44,21,45") == ["Dunav Beograd"]


def test_filter_by_water_type_and_difficulty_matches_any_of_the_values(client):
    make_location(name="Reka", water_type=WaterType.RIVER, difficulty=Difficulty.BEGINNER)
    make_location(name="Jezero", water_type=WaterType.LAKE, difficulty=Difficulty.ADVANCED)
    make_location(name="More", water_type=WaterType.SEA, difficulty=Difficulty.BEGINNER)

    assert list_names(client, "?water_type=lake&water_type=sea") == ["Jezero", "More"]
    assert list_names(client, "?difficulty=beginner") == ["More", "Reka"]
    assert list_names(client, "?water_type=river&difficulty=advanced") == []


def test_filter_by_fish_matches_locations_with_any_of_the_fish(client):
    saran, som, stuka = make_fish("Šaran", "Som", "Štuka")
    make_location(name="Samo šaran", target_fish=[saran])
    make_location(name="Som i štuka", target_fish=[som, stuka])
    make_location(name="Samo štuka", target_fish=[stuka])

    assert list_names(client, f"?fish={saran.id}&fish={som.id}") == ["Samo šaran", "Som i štuka"]


def test_filter_by_badge_code_requires_all_of_the_badges(client):
    free, kids = make_badge("free"), make_badge("kid_friendly")
    make_location(name="Besplatno", badges=[free])
    make_location(name="Besplatno i za decu", badges=[free, kids])

    assert list_names(client, "?badge=free") == ["Besplatno", "Besplatno i za decu"]
    assert list_names(client, "?badge=free&badge=kid_friendly") == ["Besplatno i za decu"]
    assert list_names(client, "?badge=no_such_badge") == []


def test_unknown_filter_value_is_rejected(client):
    response = client.get("/api/locations?water_type=ocean")

    assert response.status_code == 400
    assert "water_type" in response.get_json()["fields"]


def test_list_is_capped_and_says_when_it_was_cut_off(client):
    for number in range(LIST_LIMIT + 1):
        make_location(name=f"Lokacija {number:04d}", commit=False)
    db.session.commit()

    data = client.get("/api/locations").get_json()["data"]

    assert len(data["items"]) == LIST_LIMIT
    assert data["truncated"] is True


def test_list_at_exactly_the_cap_is_not_cut_off(client):
    for number in range(LIST_LIMIT):
        make_location(name=f"Lokacija {number:04d}", commit=False)
    db.session.commit()

    data = client.get("/api/locations").get_json()["data"]

    assert len(data["items"]) == LIST_LIMIT
    assert data["truncated"] is False


# --- GET /api/locations/<id> ---------------------------------------------------------

def test_detail_is_public_and_returns_every_field(client):
    author = make_user(UserRole.AUTHOR, name="Marko", surname="Petrović")
    location = make_location(author, name="Savsko jezero")

    response = client.get(f"/api/locations/{location.id}")

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert set(data) == DETAIL_FIELDS
    assert data["name"] == "Savsko jezero"
    assert data["author"] == {"id": author.id, "name": "Marko", "surname": "Petrović"}
    assert data["recommended_seasons"] == ["summer"]
    assert data["image_url"] is None


def test_detail_lists_fish_and_badges_in_serbian_alphabetical_order(client):
    zutoperka, saran, som = make_fish("Žutoperka", "Šaran", "Som")
    parking, night = make_badge("parking", "Parking"), make_badge("night_fishing", "Noćni ribolov")
    location = make_location(target_fish=[zutoperka, saran, som], badges=[parking, night])

    data = client.get(f"/api/locations/{location.id}").get_json()["data"]

    assert [fish["name"] for fish in data["target_fish"]] == ["Som", "Šaran", "Žutoperka"]
    assert [badge["code"] for badge in data["badges"]] == ["night_fishing", "parking"]
    assert set(data["target_fish"][0]) == {"id", "name"}
    assert set(data["badges"][0]) == {"id", "code", "name", "description"}


def test_detail_shows_rating_and_favorite_counts(client):
    location = make_location(make_user(UserRole.AUTHOR))
    first, second, third = make_user(), make_user(), make_user()
    rate(location, first, 5)
    rate(location, second, 4)
    rate(location, third, 4)
    favorite(location, first)

    data = client.get(f"/api/locations/{location.id}").get_json()["data"]

    assert data["avg_rating"] == 4.33
    assert data["rating_count"] == 3
    assert data["favorite_count"] == 1


def test_detail_without_ratings_has_no_average(client):
    data = client.get(f"/api/locations/{make_location().id}").get_json()["data"]

    assert data["avg_rating"] is None
    assert data["rating_count"] == 0
    assert data["favorite_count"] == 0


def test_detail_of_location_whose_author_was_deleted_has_no_author(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    db.session.delete(author)
    db.session.commit()

    response = client.get(f"/api/locations/{location.id}")

    assert response.status_code == 200
    assert response.get_json()["data"]["author"] is None


def test_detail_of_missing_location_is_404(client):
    assert client.get("/api/locations/999999").status_code == 404


def test_detail_of_deleted_location_is_404(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    client.delete(f"/api/locations/{location.id}", headers=auth_header(author))

    assert client.get(f"/api/locations/{location.id}").status_code == 404


# --- POST /api/locations -------------------------------------------------------------

def test_create_requires_login(client):
    fish = make_fish("Šaran")[0]

    assert client.post("/api/locations", json=location_payload([fish.id])).status_code == 401


@pytest.mark.parametrize("role", [UserRole.FISHERMAN, UserRole.ADMIN])
def test_only_authors_can_create(client, role):
    fish = make_fish("Šaran")[0]

    response = client.post("/api/locations", json=location_payload([fish.id]), headers=auth_header(make_user(role)))

    assert response.status_code == 403
    assert db.session.scalar(db.select(db.func.count()).select_from(FishingLocation)) == 0


def test_author_creates_location_and_gets_it_back(client):
    author = make_user(UserRole.AUTHOR, name="Ana", surname="Jovanović")
    saran, som = make_fish("Šaran", "Som")
    free = make_badge("free", "Besplatno")

    response = client.post("/api/locations", headers=auth_header(author),
                           json=location_payload([som.id, saran.id], badge_ids=[free.id]))

    assert response.status_code == 201
    data = response.get_json()["data"]
    assert set(data) == DETAIL_FIELDS
    assert data["name"] == "Savsko jezero"
    assert data["latitude"] == 44.7866
    assert data["water_type"] == "lake"
    assert data["recommended_seasons"] == ["spring", "summer"]
    assert data["recommended_times_of_day"] == ["morning", "evening"]
    assert data["difficulty"] == "intermediate"
    assert [fish["name"] for fish in data["target_fish"]] == ["Som", "Šaran"]
    assert [badge["code"] for badge in data["badges"]] == ["free"]
    assert data["author"] == {"id": author.id, "name": "Ana", "surname": "Jovanović"}
    assert data["avg_rating"] is None and data["rating_count"] == 0 and data["favorite_count"] == 0

    # and it is really stored: the detail endpoint returns the same location
    assert client.get(f"/api/locations/{data['id']}").get_json()["data"] == data


def test_author_cannot_post_in_someone_elses_name(client):
    author, other = make_user(UserRole.AUTHOR), make_user(UserRole.AUTHOR)
    fish = make_fish("Šaran")[0]

    response = client.post("/api/locations", headers=auth_header(author),
                           json=location_payload([fish.id], author_id=other.id))

    assert response.get_json()["data"]["author"]["id"] == author.id


def test_create_with_invalid_body_returns_field_errors(client):
    response = client.post("/api/locations", headers=auth_header(make_user(UserRole.AUTHOR)),
                           json=location_payload([], latitude=95, name=""))

    assert response.status_code == 400
    assert {"fish_ids", "latitude", "name"} <= set(response.get_json()["fields"])


def test_create_without_json_body_returns_field_errors(client):
    response = client.post("/api/locations", headers=auth_header(make_user(UserRole.AUTHOR)),
                           data="not json", content_type="text/plain")

    assert response.status_code == 400
    assert "name" in response.get_json()["fields"]


def test_create_with_unknown_fish_or_badge_is_rejected(client):
    fish = make_fish("Šaran")[0]

    response = client.post("/api/locations", headers=auth_header(make_user(UserRole.AUTHOR)),
                           json=location_payload([fish.id, 999999], badge_ids=[888888]))

    assert response.status_code == 400
    fields = response.get_json()["fields"]
    assert "999999" in fields["fish_ids"]
    assert "888888" in fields["badge_ids"]
    assert db.session.scalar(db.select(db.func.count()).select_from(FishingLocation)) == 0


# --- PUT /api/locations/<id> ---------------------------------------------------------

def test_owner_replaces_every_field_and_the_fish_and_badge_lists(client):
    author = make_user(UserRole.AUTHOR)
    saran, som = make_fish("Šaran", "Som")
    free, parking = make_badge("free"), make_badge("parking")
    location = make_location(author, target_fish=[saran], badges=[free])

    response = client.put(f"/api/locations/{location.id}", headers=auth_header(author),
                          json=location_payload([som.id], badge_ids=[parking.id], name="Novo ime",
                                                water_type="canal", recommended_seasons=["winter"]))

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert data["id"] == location.id
    assert data["name"] == "Novo ime"
    assert data["water_type"] == "canal"
    assert data["recommended_seasons"] == ["winter"]
    assert [fish["name"] for fish in data["target_fish"]] == ["Som"]
    assert [badge["code"] for badge in data["badges"]] == ["parking"]
    assert client.get(f"/api/locations/{location.id}").get_json()["data"] == data


def test_update_can_remove_all_badges(client):
    author = make_user(UserRole.AUTHOR)
    fish = make_fish("Šaran")[0]
    location = make_location(author, target_fish=[fish], badges=[make_badge("free")])

    response = client.put(f"/api/locations/{location.id}", headers=auth_header(author),
                          json=location_payload([fish.id], badge_ids=[]))

    assert response.get_json()["data"]["badges"] == []


def test_update_requires_login(client):
    location = make_location(make_user(UserRole.AUTHOR))
    fish = make_fish("Šaran")[0]

    assert client.put(f"/api/locations/{location.id}", json=location_payload([fish.id])).status_code == 401


@pytest.mark.parametrize("role", [UserRole.AUTHOR, UserRole.FISHERMAN, UserRole.ADMIN])
def test_only_the_owner_can_update(client, role):
    location = make_location(make_user(UserRole.AUTHOR), name="Original")
    fish = make_fish("Šaran")[0]

    response = client.put(f"/api/locations/{location.id}", headers=auth_header(make_user(role)),
                          json=location_payload([fish.id], name="Tuđa izmena"))

    assert response.status_code == 403
    assert client.get(f"/api/locations/{location.id}").get_json()["data"]["name"] == "Original"


def test_stranger_with_invalid_body_gets_403_not_validation_details(client):
    location = make_location(make_user(UserRole.AUTHOR))

    response = client.put(f"/api/locations/{location.id}", headers=auth_header(make_user(UserRole.AUTHOR)),
                          json={})

    assert response.status_code == 403
    assert "fields" not in response.get_json()


def test_owner_who_lost_the_author_role_can_still_update(client):
    owner = make_user(UserRole.AUTHOR)
    location = make_location(owner)
    owner.role = UserRole.FISHERMAN
    db.session.commit()
    fish = make_fish("Šaran")[0]

    response = client.put(f"/api/locations/{location.id}", headers=auth_header(owner),
                          json=location_payload([fish.id], name="Ispravljeno"))

    assert response.status_code == 200
    assert response.get_json()["data"]["name"] == "Ispravljeno"


def test_invalid_update_changes_nothing(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author, name="Original")

    response = client.put(f"/api/locations/{location.id}", headers=auth_header(author),
                          json=location_payload([999999], name="Novo"))

    assert response.status_code == 400
    assert client.get(f"/api/locations/{location.id}").get_json()["data"]["name"] == "Original"


def test_update_of_missing_or_deleted_location_is_404(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    fish = make_fish("Šaran")[0]
    client.delete(f"/api/locations/{location.id}", headers=auth_header(author))

    for location_id in (location.id, 999999):
        response = client.put(f"/api/locations/{location_id}", headers=auth_header(author),
                              json=location_payload([fish.id]))
        assert response.status_code == 404


# --- DELETE /api/locations/<id> ------------------------------------------------------

def test_owner_deletes_location_and_it_disappears_but_the_row_stays(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    rate(location, make_user(), 5)

    response = client.delete(f"/api/locations/{location.id}", headers=auth_header(author))

    assert response.status_code == 204
    assert client.get(f"/api/locations/{location.id}").status_code == 404
    assert list_names(client) == []
    # soft delete: still in the table, marked with deleted_at, its ratings untouched
    db.session.expire_all()
    stored = db.session.get(FishingLocation, location.id)
    assert stored is not None and stored.deleted_at is not None
    assert db.session.scalar(db.text("SELECT count(*) FROM location_ratings WHERE location_id = :id"),
                             {"id": location.id}) == 1


def test_delete_requires_login(client):
    location = make_location(make_user(UserRole.AUTHOR))

    assert client.delete(f"/api/locations/{location.id}").status_code == 401


@pytest.mark.parametrize("role", [UserRole.AUTHOR, UserRole.FISHERMAN, UserRole.ADMIN])
def test_only_the_owner_can_delete(client, role):
    location = make_location(make_user(UserRole.AUTHOR))

    response = client.delete(f"/api/locations/{location.id}", headers=auth_header(make_user(role)))

    assert response.status_code == 403
    assert client.get(f"/api/locations/{location.id}").status_code == 200


def test_deleting_twice_is_404(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)

    assert client.delete(f"/api/locations/{location.id}", headers=auth_header(author)).status_code == 204
    assert client.delete(f"/api/locations/{location.id}", headers=auth_header(author)).status_code == 404


def test_delete_of_missing_location_is_404(client):
    assert client.delete("/api/locations/999999", headers=auth_header(make_user(UserRole.AUTHOR))).status_code == 404


# --- GET /api/locations/popular -------------------------------------------------------

def test_popular_is_public_and_returns_cards_with_favorite_count(client):
    location = make_location(make_user(UserRole.AUTHOR), name="Savsko jezero")
    rate(location, make_user(), 5)
    favorite(location, make_user())

    response = client.get("/api/locations/popular")

    assert response.status_code == 200
    items = response.get_json()["data"]
    assert [item["name"] for item in items] == ["Savsko jezero"]
    assert set(items[0]) == POPULAR_FIELDS
    assert items[0]["favorite_count"] == 1


def test_popular_is_empty_without_rated_locations(client):
    make_location(make_user(UserRole.AUTHOR))

    assert client.get("/api/locations/popular").get_json() == {"data": []}


def test_rating_through_the_api_shows_in_the_popular_list_at_once(client):
    location = make_location(make_user(UserRole.AUTHOR))
    rate(location, make_user(), 5)
    assert client.get("/api/locations/popular").get_json()["data"][0]["rating_count"] == 1   # now cached

    response = client.put(f"/api/locations/{location.id}/rating", headers=auth_header(make_user()),
                          json={"value": 3})

    assert response.status_code == 204
    assert client.get("/api/locations/popular").get_json()["data"][0]["rating_count"] == 2


# --- input the database can't store: 400/404, never a 500 ----------------------------

HUGE_ID = 99999999999999999999999   # Flask's <int:> accepts it; Postgres INTEGER can't hold it


def test_location_id_too_large_for_the_database_is_404(client):
    author = make_user(UserRole.AUTHOR)
    fish = make_fish("Šaran")[0]

    assert client.get(f"/api/locations/{HUGE_ID}").status_code == 404
    assert client.put(f"/api/locations/{HUGE_ID}", headers=auth_header(author),
                      json=location_payload([fish.id])).status_code == 404
    assert client.delete(f"/api/locations/{HUGE_ID}", headers=auth_header(author)).status_code == 404


def test_search_with_nul_character_is_rejected(client):
    response = client.get("/api/locations?search=a%00b")

    assert response.status_code == 400
    assert "search" in response.get_json()["fields"]


def test_fish_filter_id_too_large_is_rejected(client):
    response = client.get(f"/api/locations?fish={HUGE_ID}")

    assert response.status_code == 400
    assert "fish" in response.get_json()["fields"]


def test_create_with_nul_character_or_huge_id_is_rejected(client):
    fish = make_fish("Šaran")[0]

    response = client.post("/api/locations", headers=auth_header(make_user(UserRole.AUTHOR)),
                           json=location_payload([fish.id, 10**30], name="a\x00b"))

    assert response.status_code == 400
    assert {"name", "fish_ids"} <= set(response.get_json()["fields"])


# --- PUT/DELETE /api/locations/<id>/image --------------------------------------------
# The image is optional (like a map place without a photo) and sent as a separate multipart
# request after the JSON create; only the owner can set or remove it.

from persistence import LocalImageStorage  # noqa: E402
from tests.helpers.factories import make_image, upload  # noqa: E402


def stored_files(upload_dir) -> list:
    return sorted(upload_dir.rglob("*.webp")) if upload_dir.exists() else []


def test_location_without_image_has_no_image_url(client):
    assert client.get(f"/api/locations/{make_location().id}").get_json()["data"]["image_url"] is None


def test_owner_uploads_image_and_detail_shows_a_working_url(client, upload_dir):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)

    response = client.put(f"/api/locations/{location.id}/image", headers=auth_header(author),
                          data=upload(make_image()))

    assert response.status_code == 200
    url = response.get_json()["data"]["image_url"]
    assert url.startswith("http://localhost:5000/api/images/locations/") and url.endswith(".webp")
    assert client.get(f"/api/locations/{location.id}").get_json()["data"]["image_url"] == url
    assert client.get(url.removeprefix("http://localhost:5000")).status_code == 200
    assert len(stored_files(upload_dir)) == 1


def test_replacing_the_image_deletes_the_old_file(client, upload_dir):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    first = client.put(f"/api/locations/{location.id}/image", headers=auth_header(author),
                       data=upload(make_image())).get_json()["data"]["image_url"]

    second = client.put(f"/api/locations/{location.id}/image", headers=auth_header(author),
                        data=upload(make_image("PNG"), "new.png")).get_json()["data"]["image_url"]

    assert second != first
    assert [path.name for path in stored_files(upload_dir)] == [second.rsplit("/", 1)[1]]


def test_owner_removes_the_image(client, upload_dir):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    client.put(f"/api/locations/{location.id}/image", headers=auth_header(author), data=upload(make_image()))

    response = client.delete(f"/api/locations/{location.id}/image", headers=auth_header(author))

    assert response.status_code == 204
    assert client.get(f"/api/locations/{location.id}").get_json()["data"]["image_url"] is None
    assert stored_files(upload_dir) == []


def test_removing_when_there_is_no_image_is_fine(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)

    assert client.delete(f"/api/locations/{location.id}/image", headers=auth_header(author)).status_code == 204


def test_editing_the_location_keeps_its_image(client):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    fish = make_fish("Šaran")[0]
    url = client.put(f"/api/locations/{location.id}/image", headers=auth_header(author),
                     data=upload(make_image())).get_json()["data"]["image_url"]

    response = client.put(f"/api/locations/{location.id}", headers=auth_header(author),
                          json=location_payload([fish.id], name="Novo ime"))

    assert response.get_json()["data"]["image_url"] == url


def test_deleting_the_location_keeps_the_image_file(client, upload_dir):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    client.put(f"/api/locations/{location.id}/image", headers=auth_header(author), data=upload(make_image()))

    client.delete(f"/api/locations/{location.id}", headers=auth_header(author))

    assert len(stored_files(upload_dir)) == 1


def test_image_upload_requires_login(client):
    location = make_location(make_user(UserRole.AUTHOR))

    assert client.put(f"/api/locations/{location.id}/image", data=upload(make_image())).status_code == 401
    assert client.delete(f"/api/locations/{location.id}/image").status_code == 401


@pytest.mark.parametrize("role", [UserRole.AUTHOR, UserRole.FISHERMAN, UserRole.ADMIN])
def test_only_the_owner_can_set_or_remove_the_image(client, upload_dir, role):
    owner = make_user(UserRole.AUTHOR)
    location = make_location(owner)
    client.put(f"/api/locations/{location.id}/image", headers=auth_header(owner), data=upload(make_image()))
    stranger = auth_header(make_user(role))

    assert client.put(f"/api/locations/{location.id}/image", headers=stranger,
                      data=upload(make_image())).status_code == 403
    assert client.delete(f"/api/locations/{location.id}/image", headers=stranger).status_code == 403
    assert len(stored_files(upload_dir)) == 1


def test_image_of_missing_or_deleted_location_is_404(client, upload_dir):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    client.delete(f"/api/locations/{location.id}", headers=auth_header(author))

    for location_id in (location.id, 999999):
        assert client.put(f"/api/locations/{location_id}/image", headers=auth_header(author),
                          data=upload(make_image())).status_code == 404
    assert stored_files(upload_dir) == []


@pytest.mark.parametrize("data", [
    {},                                              # no file field
    upload(b"just text", "photo.jpg"),               # not an image
    upload(make_image("GIF"), "photo.gif"),          # format not allowed
])
def test_bad_upload_is_rejected_with_an_image_field_error(client, upload_dir, data):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)

    response = client.put(f"/api/locations/{location.id}/image", headers=auth_header(author), data=data)

    assert response.status_code == 400
    assert "image" in response.get_json()["fields"]
    assert stored_files(upload_dir) == []


def test_too_large_upload_is_rejected_with_413(client, app, monkeypatch):
    monkeypatch.setitem(app.config, "MAX_CONTENT_LENGTH", 10_000)
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)

    response = client.put(f"/api/locations/{location.id}/image", headers=auth_header(author),
                          data=upload(b"x" * 20_000))

    assert response.status_code == 413
    assert "image" in response.get_json()["fields"]


def test_too_large_json_body_is_not_reported_as_an_image_error(client, app, monkeypatch):
    # The 413 handler is app-wide; only a file upload should mention the image field
    monkeypatch.setitem(app.config, "MAX_CONTENT_LENGTH", 10_000)
    author = make_user(UserRole.AUTHOR)

    response = client.post("/api/locations", headers=auth_header(author),
                           json=location_payload([1], gear_and_baits="x" * 20_000))

    assert response.status_code == 413
    assert "fields" not in response.get_json()


def test_replacing_the_image_succeeds_even_if_the_old_file_cannot_be_deleted(client, upload_dir, monkeypatch):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    client.put(f"/api/locations/{location.id}/image", headers=auth_header(author), data=upload(make_image()))

    def failing_delete(self, key):
        raise PermissionError("read-only disk")
    monkeypatch.setattr(LocalImageStorage, "delete", failing_delete)

    replaced = client.put(f"/api/locations/{location.id}/image", headers=auth_header(author),
                          data=upload(make_image()))
    removed = client.delete(f"/api/locations/{location.id}/image", headers=auth_header(author))

    assert replaced.status_code == 200 and removed.status_code == 204
    assert client.get(f"/api/locations/{location.id}").get_json()["data"]["image_url"] is None


def test_failed_save_keeps_the_old_image_and_leaves_no_new_file(client, upload_dir, monkeypatch):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    url = client.put(f"/api/locations/{location.id}/image", headers=auth_header(author),
                     data=upload(make_image())).get_json()["data"]["image_url"]

    def failing_commit():
        raise RuntimeError("database went away")
    # context(): undoes only this patch on exit (monkeypatch.undo() would also undo upload_dir)
    with monkeypatch.context() as patch, pytest.raises(RuntimeError):
        patch.setattr(db.session, "commit", failing_commit)
        client.put(f"/api/locations/{location.id}/image", headers=auth_header(author), data=upload(make_image()))

    assert [path.name for path in stored_files(upload_dir)] == [url.rsplit("/", 1)[1]]
    db.session.expire_all()
    assert client.get(f"/api/locations/{location.id}").get_json()["data"]["image_url"] == url
