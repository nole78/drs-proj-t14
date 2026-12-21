"""Socket.IO connection (controllers/socket_events.py) and verification request events.

Contract (issue #16):
- on connect the JWT from auth.token is checked; a missing, invalid, expired or revoked token
  rejects the connection
- every user joins the room user:<id>, an admin also joins admins
- verification_request:created goes to admins; verification_request:reviewed goes to admins
  and to the requester; the payload is the request DTO
"""
from datetime import timedelta

from flask_jwt_extended import create_access_token

from models import UserRole
from tests.helpers.factories import auth_header, make_user

URL = "/api/verification-requests"


def token_of(user):
    return auth_header(user)["Authorization"].removeprefix("Bearer ")


def events(socket, name):
    return [event["args"][0] for event in socket.get_received() if event["name"] == name]


def test_connection_without_token_is_rejected(socket_client):
    assert not socket_client(auth={}).is_connected()


def test_connection_with_invalid_token_is_rejected(socket_client):
    assert not socket_client("not-a-jwt").is_connected()


def test_connection_with_expired_token_is_rejected(socket_client):
    user = make_user(UserRole.FISHERMAN)
    token = create_access_token(identity=str(user.id), additional_claims={"role": user.role.value},
                                expires_delta=timedelta(seconds=-1))

    assert not socket_client(token).is_connected()


def test_connection_with_token_revoked_by_logout_is_rejected(client, socket_client):
    user = make_user(UserRole.FISHERMAN)
    token = token_of(user)
    assert client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"}).status_code == 204

    assert not socket_client(token).is_connected()


def test_connection_with_valid_token_is_accepted(socket_client):
    assert socket_client(token_of(make_user(UserRole.FISHERMAN))).is_connected()


def test_admin_gets_created_event_and_fisherman_does_not(client, socket_client):
    admin = make_user(UserRole.ADMIN)
    fisherman = make_user(UserRole.FISHERMAN)
    other_fisherman = make_user(UserRole.FISHERMAN)
    admin_socket = socket_client(token_of(admin))
    fisherman_socket = socket_client(token_of(fisherman))
    other_socket = socket_client(token_of(other_fisherman))

    response = client.post(URL, headers=auth_header(fisherman))

    assert response.status_code == 201
    created = events(admin_socket, "verification_request:created")
    assert created == [response.get_json()["data"]]
    assert events(fisherman_socket, "verification_request:created") == []
    assert events(other_socket, "verification_request:created") == []


def test_requester_gets_reviewed_event(client, socket_client):
    admin = make_user(UserRole.ADMIN)
    fisherman = make_user(UserRole.FISHERMAN)
    other_fisherman = make_user(UserRole.FISHERMAN)
    request_id = client.post(URL, headers=auth_header(fisherman)).get_json()["data"]["id"]
    admin_socket = socket_client(token_of(admin))
    fisherman_socket = socket_client(token_of(fisherman))
    other_socket = socket_client(token_of(other_fisherman))

    response = client.post(f"{URL}/{request_id}/deny", headers=auth_header(admin),
                           json={"reason": "Nedovoljno podataka"})

    assert response.status_code == 200
    reviewed = events(fisherman_socket, "verification_request:reviewed")
    assert reviewed == [response.get_json()["data"]]
    assert reviewed[0]["status"] == "denied"
    assert reviewed[0]["reason"] == "Nedovoljno podataka"
    assert len(events(admin_socket, "verification_request:reviewed")) == 1
    assert events(other_socket, "verification_request:reviewed") == []
