from flask import Blueprint, request
from flask_jwt_extended import current_user

from dtos import VerificationRequestDTO
from middlewares import role_required
from models.user import UserRole
from models.verification_request import VerificationStatus
from services import VerificationError, create_request, list_requests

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
   verification_requests = list_requests(VerificationStatus.PENDING)
   return {"data": [VerificationRequestDTO.from_verification_request(r) for r in verification_requests]}
    