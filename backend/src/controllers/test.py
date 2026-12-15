from flask import Blueprint, abort
from dtos import UserDTO
from persistence import db
from models import User

# TEMPORARY: only checks the client -> Flask -> database path.
# Delete once the real controllers exist (see docs/decisions.md).
test_bp = Blueprint("test", __name__, url_prefix="/api/test")

@test_bp.get("")
def test():
    users = (db.session.scalars(db.select(User))).all()
    if not users:
        abort(404)
    return {"data": [UserDTO.from_user(u) for u in users]}
