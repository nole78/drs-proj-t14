"""GET /api/badges: location tags (spec: night fishing, free, kid friendly, permit required, ...).

Contract:
- public, no login needed
- response {"data": [...]}, each item has id, code, name and description (description may be null)
- code is the stable identifier for the client, name is the display text
- sorted by the Serbian alphabet of the name
"""
from models import Badge
from persistence import db


def add_badge(code, name, description=None):
    db.session.add(Badge(code=code, name=name, description=description))
    db.session.commit()


def test_badge_list_is_public(client):
    add_badge("free", "Besplatno")

    response = client.get("/api/badges")

    assert response.status_code == 200


def test_badge_list_returns_code_name_and_description(client):
    add_badge("night_fishing", "Noćni ribolov", "Ribolov je moguć i noću.")
    add_badge("free", "Besplatno")

    data = client.get("/api/badges").get_json()["data"]

    by_code = {item["code"]: item for item in data}
    assert set(by_code) == {"night_fishing", "free"}
    assert by_code["night_fishing"]["name"] == "Noćni ribolov"
    assert by_code["night_fishing"]["description"] == "Ribolov je moguć i noću."
    assert by_code["free"]["description"] is None
    for item in data:
        assert set(item) == {"id", "code", "name", "description"}
        assert isinstance(item["id"], int)


def test_badge_list_is_sorted_by_serbian_alphabet_of_name(client):
    add_badge("permit_required", "Potrebna dozvola")
    add_badge("parking", "Parking")
    add_badge("kid_friendly", "Pogodno za decu")
    add_badge("night_fishing", "Noćni ribolov")
    add_badge("lake_view", "Čamac dozvoljen")
    add_badge("free", "Besplatno")

    data = client.get("/api/badges").get_json()["data"]

    assert [item["name"] for item in data] == [
        "Besplatno", "Čamac dozvoljen", "Noćni ribolov", "Parking", "Pogodno za decu", "Potrebna dozvola"]


def test_badge_list_is_empty_when_there_are_no_badges(client):
    response = client.get("/api/badges")

    assert response.status_code == 200
    assert response.get_json() == {"data": []}
