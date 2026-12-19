from flask import Blueprint, request

from dtos import UserDTO
from services import AuthError, register_user

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

@auth_bp.errorhandler(AuthError)
def _auth_error(error: AuthError):
    body = {"error": error.message}
    if error.fields:
        body["fields"] = error.fields
    headers = {"Retry-After": str(error.retry_after)} if error.retry_after else {}
    return body, error.status, headers

@auth_bp.post("/register")
def register():
    user = register_user(request.get_json(silent=True))
    return {"data": UserDTO.from_user(user)}, 201
