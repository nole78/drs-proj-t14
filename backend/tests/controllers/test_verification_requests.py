"""/api/verification-requests: a fisherman asks for the author role, an admin approves or denies it.

Contract (issue #16):
- only a fisherman can send a request; at most one pending request per user -> 409
- an admin approves (the requester becomes an author) or denies (a reason is required -> 400 without one)
- only an admin lists requests; ?status=pending|accepted|denied filters them, no status returns all,
  an unknown status -> 400
"""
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
