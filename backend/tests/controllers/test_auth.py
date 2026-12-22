"""Registration, login, logout and protected routes"""
import json

from flask_jwt_extended import decode_token

REGISTER, LOGIN, LOGOUT, ME = "/api/auth/register", "/api/auth/login", "/api/auth/logout", "/api/auth/me"
TEXT_FIELDS = ["name", "surname", "email", "password", "state", "street", "street_number"]

def register(client, user_data):
    return client.post(REGISTER, json=user_data)


def login(client, email="pera@example.com", password="lozinka123"):
    return client.post(LOGIN, json={"email": email, "password": password})


def bearer(client) -> dict:
    token = login(client).get_json()["data"]["access_token"]
    return { "Authorization": f"Bearer {token}" }


def raw_json(client, url, data, field, value):
    text = json.dumps({**data, field: "X"}).replace('"X"', '"' + value + '"', 1)
    return client.post(url, data=text, content_type="application/json")


# Registration

def test_register_gives_fisherman_role_even_if_client_sends_admin(client, user_data):
    response = register(client, {**user_data, "role":"admin"})
    assert response.status_code == 201
    user = response.get_json()["data"]["user"]
    assert user["role"] == "fisherman"
    assert "password" not in user and "password_hash" not in user


def test_register_returns_a_working_token_with_the_role(client, user_data):
    token = register(client, user_data).get_json()["data"]["access_token"]
    assert decode_token(token)["role"] == "fisherman"
    response = client.get(ME, headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.get_json()["data"]["email"] == "pera@example.com"


def test_register_taken_email_returns_409_even_in_another_letter_case(client, user_data):
    register(client, user_data)
    response = register(client, {**user_data, "email": "PERA@example.com"})
    assert response.status_code == 409
    assert "email" in response.get_json()["fields"]


def test_register_invalid_data_returns_400_with_fields(client, user_data):
    user_data.update(email="pera", password="123", date_of_birth="2999-01-01", gender="x", name=" ")
    del user_data["street"]
    response = register(client, user_data)
    assert response.status_code == 400
    body = response.get_json()
    assert body["error"]
    assert set(body["fields"]) == {"name", "email", "password", "date_of_birth", "gender", "street"}


def test_register_body_that_is_not_a_json_object_returns_400(client):
    assert client.post(REGISTER, data="not json").status_code == 400
    assert client.post(REGISTER, json=[1, 2]).status_code == 400
    assert client.post(REGISTER, json={}).status_code == 400


def test_register_nul_character_in_any_text_field_returns_400_on_that_field(client, user_data):
    for field in TEXT_FIELDS:
        response = register(client, {**user_data, field: user_data[field] + "\x00"})
        assert response.status_code == 400, field
        assert field in response.get_json()["fields"], field


def test_register_lone_surrogate_in_any_text_field_returns_400_on_that_field(client, user_data):
    for field in TEXT_FIELDS:
        response = raw_json(client, REGISTER, user_data, field, user_data[field] + "\\ud800")
        assert response.status_code == 400, field
        assert field in response.get_json()["fields"], field

