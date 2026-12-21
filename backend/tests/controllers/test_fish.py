"""GET /api/fish: fixed list of fish species for the location form and map filters.

Contract (spec: a location has one or more target fish; the client talks to the Engine over REST):
- public, no login needed
- response {"data": [...]}, each item has id and name
- sorted by the Serbian alphabet (C < Č < Ć, D < Dž < Đ, L < Lj, N < Nj, S < Š, Z < Ž)
"""
import random

from models import Fish
from persistence import db


def add_fish(*names):
    db.session.add_all(Fish(name=name) for name in names)
    db.session.commit()


def test_fish_list_is_public(client):
    add_fish("Šaran")

    response = client.get("/api/fish")

    assert response.status_code == 200


def test_fish_list_returns_every_species_with_id_and_name(client):
    add_fish("Šaran", "Som", "Smuđ")

    data = client.get("/api/fish").get_json()["data"]

    assert len(data) == 3
    assert {item["name"] for item in data} == {"Šaran", "Som", "Smuđ"}
    for item in data:
        assert set(item) == {"id", "name"}
        assert isinstance(item["id"], int)


def test_fish_list_is_sorted_by_serbian_alphabet(client):
    serbian_order = ["Amur", "Crvenperka", "Čikov", "Ćubica", "Dunavac", "Džeparac", "Đuro",
                     "Linjak", "Lubin", "Ljubičasta", "Nos", "Njuška", "Som", "Šaran", "Zubatac", "Žutoperka"]
    shuffled = serbian_order[:]
    random.Random(1).shuffle(shuffled)
    add_fish(*shuffled)

    data = client.get("/api/fish").get_json()["data"]

    assert [item["name"] for item in data] == serbian_order


def test_fish_list_is_empty_when_there_are_no_species(client):
    response = client.get("/api/fish")

    assert response.status_code == 200
    assert response.get_json() == {"data": []}
