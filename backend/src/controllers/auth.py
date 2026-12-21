from flask import Blueprint, request
from flask_jwt_extended import current_user, get_jwt, jwt_required

from dtos import UserDTO
from services import AuthError, login_user, logout_token, register_user, reissue_token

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
    token,user = register_user(request.get_json(silent=True))
    return {"data": {"access_token": token, "user": UserDTO.from_user(user)}}, 201

@auth_bp.post("/login")
def login():
    token, user = login_user(request.get_json(silent=True))
    return {"data": {"access_token": token, "user": UserDTO.from_user(user)}}

@auth_bp.post("/logout")
@jwt_required()
def logout():
    logout_token(get_jwt())
    return "", 204

@auth_bp.post("/token")
@jwt_required()
def token():
    new_token = reissue_token(current_user, get_jwt())
    return {"data": {"access_token": new_token, "user": UserDTO.from_user(current_user)}}

@auth_bp.get("/me")
@jwt_required()
def me():
    return {"data": UserDTO.from_user(current_user)}