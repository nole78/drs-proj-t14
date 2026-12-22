"""/api/verification-requests: a fisherman asks for the author role, an admin approves or denies it.

Contract (issue #16):
- only a fisherman can send a request; at most one pending request per user -> 409
- an admin approves (the requester becomes an author) or denies (a reason is required -> 400 without one)
- /me returns the user's latest request or null, /me/all all of their requests, newest first
  (fisherman and author only)
- after approval POST /api/auth/token swaps the token for one with the author role; the old one is revoked
- only an admin lists requests; ?status=pending|accepted|denied filters them, no status returns all,
  an unknown status -> 400
"""
from flask_jwt_extended import decode_token

from models import User, UserRole, VerificationRequest
from models.verification_request import VerificationStatus
from persistence import db
from tests.helpers.factories import auth_header, make_user

URL = "/api/verification-requests"


def send_request(client, user):
    return client.post(URL, headers=auth_header(user))


def test_second_pending_request_returns_409(client):
    fisherman = make_user(UserRole.FISHERMAN)
    assert send_request(client, fisherman).status_code == 201

    response = send_request(client, fisherman)

    assert response.status_code == 409
    assert "error" in response.get_json()
    assert db.session.scalar(db.select(db.func.count()).select_from(VerificationRequest)) == 1


def test_deny_without_reason_returns_400(client):
    fisherman = make_user(UserRole.FISHERMAN)
    admin = make_user(UserRole.ADMIN)
    request_id = send_request(client, fisherman).get_json()["data"]["id"]

    for body in (None, {}, {"reason": ""}, {"reason": "   "}, {"reason": 5}):
        response = client.post(f"{URL}/{request_id}/deny", headers=auth_header(admin), json=body)
        assert response.status_code == 400, body
        assert "error" in response.get_json()

    # Nothing was saved: the request is still pending
    assert db.session.get(VerificationRequest, request_id).status == VerificationStatus.PENDING


def test_approve_changes_role_to_author(client):
    fisherman = make_user(UserRole.FISHERMAN)
    admin = make_user(UserRole.ADMIN)
    request_id = send_request(client, fisherman).get_json()["data"]["id"]

    response = client.post(f"{URL}/{request_id}/approve", headers=auth_header(admin))

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert data["status"] == "accepted"
    assert data["reviewer_id"] == admin.id
    assert data["reviewed_at"] is not None
    db.session.expire_all()  # read what the request committed, not the copy cached in this session
    assert db.session.get(User, fisherman.id).role == UserRole.AUTHOR


def make_one_request_per_status(client, admin) -> dict[str, int]:
    """Three requests from three fishermen: one stays pending, one is approved, one is denied."""
    ids = {}
    for status in ("pending", "accepted", "denied"):
        fisherman = make_user(UserRole.FISHERMAN)
        ids[status] = send_request(client, fisherman).get_json()["data"]["id"]
    client.post(f"{URL}/{ids['accepted']}/approve", headers=auth_header(admin))
    client.post(f"{URL}/{ids['denied']}/deny", headers=auth_header(admin), json={"reason": "Nedovoljno podataka"})
    return ids


def test_list_without_filter_returns_all_requests(client):
    admin = make_user(UserRole.ADMIN)
    ids = make_one_request_per_status(client, admin)

    response = client.get(URL, headers=auth_header(admin))

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert {item["id"]: item["status"] for item in data} == {request_id: status for status, request_id in ids.items()}


def test_list_filters_by_status(client):
    admin = make_user(UserRole.ADMIN)
    ids = make_one_request_per_status(client, admin)

    for status, request_id in ids.items():
        response = client.get(URL, headers=auth_header(admin), query_string={"status": status})
        assert response.status_code == 200, status
        assert [(item["id"], item["status"]) for item in response.get_json()["data"]] == [(request_id, status)]


def test_list_with_unknown_status_returns_400(client):
    admin = make_user(UserRole.ADMIN)
    make_one_request_per_status(client, admin)

    # The filter takes enum values as the DTO returns them ("pending"), not the names stored in the database
    for status in ("xyz", "PENDING", ""):
        response = client.get(URL, headers=auth_header(admin), query_string={"status": status})
        assert response.status_code == 400, status
        assert "error" in response.get_json()


def test_list_is_only_for_admins(client):
    fisherman = make_user(UserRole.FISHERMAN)
    send_request(client, fisherman)

    response = client.get(URL, headers=auth_header(fisherman))

    assert response.status_code == 403


def test_only_a_fisherman_can_send_a_request(client):
    for role in (UserRole.AUTHOR, UserRole.ADMIN):
        response = send_request(client, make_user(role))
        assert response.status_code == 403, role

    assert db.session.scalar(db.select(db.func.count()).select_from(VerificationRequest)) == 0


def test_new_request_is_allowed_after_a_denied_one(client):
    fisherman = make_user(UserRole.FISHERMAN)
    admin = make_user(UserRole.ADMIN)
    request_id = send_request(client, fisherman).get_json()["data"]["id"]
    client.post(f"{URL}/{request_id}/deny", headers=auth_header(admin), json={"reason": "Nedovoljno podataka"})

    assert send_request(client, fisherman).status_code == 201


def test_only_an_admin_can_approve_or_deny(client):
    fisherman = make_user(UserRole.FISHERMAN)
    request_id = send_request(client, fisherman).get_json()["data"]["id"]

    for role in (UserRole.FISHERMAN, UserRole.AUTHOR):
        headers = auth_header(make_user(role))
        assert client.post(f"{URL}/{request_id}/approve", headers=headers).status_code == 403, role
        assert client.post(f"{URL}/{request_id}/deny", headers=headers,
                           json={"reason": "Nedovoljno podataka"}).status_code == 403, role

    db.session.expire_all()
    assert db.session.get(VerificationRequest, request_id).status == VerificationStatus.PENDING
    assert db.session.get(User, fisherman.id).role == UserRole.FISHERMAN


def test_missing_request_returns_404(client):
    admin = make_user(UserRole.ADMIN)

    assert client.post(f"{URL}/999999/approve", headers=auth_header(admin)).status_code == 404
    assert client.post(f"{URL}/999999/deny", headers=auth_header(admin),
                       json={"reason": "Nedovoljno podataka"}).status_code == 404


def test_reviewed_request_cannot_be_reviewed_again(client):
    admin = make_user(UserRole.ADMIN)
    ids = make_one_request_per_status(client, admin)

    for status in ("accepted", "denied"):
        request_id = ids[status]
        approve = client.post(f"{URL}/{request_id}/approve", headers=auth_header(admin))
        deny = client.post(f"{URL}/{request_id}/deny", headers=auth_header(admin), json={"reason": "Drugi razlog"})
        assert approve.status_code == 409, status
        assert deny.status_code == 409, status

    # The first decision stays: the denied request keeps its reason, its requester is still a fisherman
    db.session.expire_all()
    denied = db.session.get(VerificationRequest, ids["denied"])
    assert denied.status == VerificationStatus.DENIED
    assert denied.reason == "Nedovoljno podataka"
    assert denied.requester.role == UserRole.FISHERMAN


def test_my_request_is_null_without_one(client):
    response = client.get(f"{URL}/me", headers=auth_header(make_user(UserRole.FISHERMAN)))

    assert response.status_code == 200
    assert response.get_json()["data"] is None


def test_my_request_is_the_latest_one(client):
    fisherman = make_user(UserRole.FISHERMAN)
    admin = make_user(UserRole.ADMIN)
    first_id = send_request(client, fisherman).get_json()["data"]["id"]
    client.post(f"{URL}/{first_id}/deny", headers=auth_header(admin), json={"reason": "Nedovoljno podataka"})
    second_id = send_request(client, fisherman).get_json()["data"]["id"]
    send_request(client, make_user(UserRole.FISHERMAN))  # newer, but someone else's

    data = client.get(f"{URL}/me", headers=auth_header(fisherman)).get_json()["data"]

    assert (data["id"], data["status"]) == (second_id, "pending")


def test_author_sees_the_accepted_request_and_admin_has_no_own_request(client):
    fisherman = make_user(UserRole.FISHERMAN)
    admin = make_user(UserRole.ADMIN)
    request_id = send_request(client, fisherman).get_json()["data"]["id"]
    client.post(f"{URL}/{request_id}/approve", headers=auth_header(admin))
    db.session.expire_all()

    data = client.get(f"{URL}/me", headers=auth_header(db.session.get(User, fisherman.id))).get_json()["data"]

    assert (data["id"], data["status"]) == (request_id, "accepted")
    assert client.get(f"{URL}/me", headers=auth_header(admin)).status_code == 403


def test_my_requests_are_empty_without_any(client):
    response = client.get(f"{URL}/me/all", headers=auth_header(make_user(UserRole.FISHERMAN)))

    assert response.status_code == 200
    assert response.get_json()["data"] == []


def test_my_requests_are_all_mine_newest_first(client):
    fisherman = make_user(UserRole.FISHERMAN)
    admin = make_user(UserRole.ADMIN)
    first_id = send_request(client, fisherman).get_json()["data"]["id"]
    client.post(f"{URL}/{first_id}/deny", headers=auth_header(admin), json={"reason": "Nedovoljno podataka"})
    second_id = send_request(client, fisherman).get_json()["data"]["id"]
    send_request(client, make_user(UserRole.FISHERMAN))  # someone else's

    data = client.get(f"{URL}/me/all", headers=auth_header(fisherman)).get_json()["data"]

    assert [(r["id"], r["status"]) for r in data] == [(second_id, "pending"), (first_id, "denied")]
    assert data[1]["reason"] == "Nedovoljno podataka"


def test_author_still_sees_their_requests_and_admin_has_none(client):
    fisherman = make_user(UserRole.FISHERMAN)
    admin = make_user(UserRole.ADMIN)
    request_id = send_request(client, fisherman).get_json()["data"]["id"]
    client.post(f"{URL}/{request_id}/approve", headers=auth_header(admin))
    db.session.expire_all()

    data = client.get(f"{URL}/me/all", headers=auth_header(db.session.get(User, fisherman.id))).get_json()["data"]

    assert [(r["id"], r["status"]) for r in data] == [(request_id, "accepted")]
    assert client.get(f"{URL}/me/all", headers=auth_header(admin)).status_code == 403


# After approval the old token still says "fisherman": the frontend reads the role from the token,
# so it swaps the token through POST /api/auth/token instead of making the user log in again


def test_approved_user_gets_a_token_with_the_author_role(client):
    fisherman = make_user(UserRole.FISHERMAN)
    admin = make_user(UserRole.ADMIN)
    old_headers = auth_header(fisherman)
    request_id = client.post(URL, headers=old_headers).get_json()["data"]["id"]
    client.post(f"{URL}/{request_id}/approve", headers=auth_header(admin))

    response = client.post("/api/auth/token", headers=old_headers)

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert data["user"]["role"] == "author"
    assert decode_token(data["access_token"])["role"] == "author"
    assert decode_token(data["access_token"])["sub"] == str(fisherman.id)


def test_swapped_token_is_revoked(client):
    old_headers = auth_header(make_user(UserRole.FISHERMAN))

    assert client.post("/api/auth/token", headers=old_headers).status_code == 200

    assert client.get("/api/auth/me", headers=old_headers).status_code == 401
    assert client.post("/api/auth/token", headers=old_headers).status_code == 401


def test_token_swap_needs_a_token(client):
    assert client.post("/api/auth/token").status_code == 401
