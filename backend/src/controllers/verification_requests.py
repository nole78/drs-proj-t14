from flask import Blueprint, request
from flask_jwt_extended import current_user

from dtos import VerificationRequestDTO
from middlewares import role_required
from models.user import UserRole
from services import VerificationError, create_request, list_requests, approve_request, deny_request, me_request, my_requests

verification_request_bp= Blueprint("verification_request", __name__, url_prefix="/api/verification-requests")

@verification_request_bp.errorhandler(VerificationError)
def _verification_error(error: VerificationError):
    return {"error": error.message}, error.status

#Requestovi

@verification_request_bp.post("")
@role_required(UserRole.FISHERMAN)
def create():
    user_id = current_user.id
    verification_request = create_request(user_id)
    return {"data": VerificationRequestDTO.from_verification_request(verification_request)}, 201

@verification_request_bp.get("")
@role_required(UserRole.ADMIN)
def list_out():
    status = request.args.get("status")
    verification_requests = list_requests(status)
    return {"data": [VerificationRequestDTO.from_verification_request(r) for r in verification_requests]}

@verification_request_bp.post("/<int:request_id>/approve")
@role_required(UserRole.ADMIN)
def approve(request_id):
    verification_request = approve_request(request_id, current_user.id)
    return {"data": VerificationRequestDTO.from_verification_request(verification_request)}

@verification_request_bp.post("/<int:request_id>/deny")
@role_required(UserRole.ADMIN)
def deny(request_id):
    data = request.get_json(silent=True)
    reason = data.get("reason") if isinstance(data, dict) else None
    verification_request = deny_request(request_id, current_user.id, reason)
    return {"data": VerificationRequestDTO.from_verification_request(verification_request)}

@verification_request_bp.get("/me")
@role_required(UserRole.FISHERMAN, UserRole.AUTHOR)
def me():
    verification_request = me_request(current_user.id)
    if verification_request is None:
        return {"data": None}
    return {"data": VerificationRequestDTO.from_verification_request(verification_request)}

@verification_request_bp.get("/me/all")
@role_required(UserRole.FISHERMAN, UserRole.AUTHOR)
def me_all():
    verification_requests = my_requests(current_user.id)
    return {"data": [VerificationRequestDTO.from_verification_request(r) for r in verification_requests]}