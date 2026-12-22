from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

from models import VerificationRequest, User
from models.user import UserRole
from persistence import db
from models.verification_request import VerificationStatus
from dataclasses import asdict
from dtos import VerificationRequestDTO
from extensions import socketio
class VerificationError(Exception):
    def __init__(self, message, status):
        super().__init__(message)
        self.message = message
        self.status = status

def _verify_user(user_id) -> User:
    user = db.session.get(User, user_id)
    if user is None:
            raise VerificationError("Korisnik ne postoji", 404)
    
    return user
def _find_latest_by_user(user_id) -> VerificationRequest | None:
    verification_request = db.session.scalar(
    db.select(VerificationRequest)
    .where(VerificationRequest.requester_id == user_id)
    .order_by(VerificationRequest.created_at.desc()))
   
    return verification_request

def create_request(user_id) -> VerificationRequest :
    #return here if not valid ID
    user = _verify_user(user_id)

    if user.role != UserRole.FISHERMAN:
        raise VerificationError("Samo ribolovac može da pošalje zahtev", 403)
    if any(r.status == VerificationStatus.PENDING for r in user.verification_requests):
        raise VerificationError("Već imate zahtev na čekanju", 409)

    verification_request = VerificationRequest(requester_id = user_id)
    db.session.add(verification_request)
    try:
        db.session.commit()
        

    except IntegrityError:
        #dva zahteva istog korisnika u istom trenutku
        db.session.rollback()
        raise VerificationError("Već imate zahtev na čekanju", 409)
    #Sending the dto to the admins room
    dto = VerificationRequestDTO.from_verification_request(verification_request)
    socketio.emit("verification_request:created", asdict(dto), to="admins")
    return verification_request

#return all the requests to the admin GET
def list_requests(status) -> list[VerificationRequest]:
    query = db.select(VerificationRequest).order_by(VerificationRequest.created_at.desc())
    
    if status is not None:
        try:
            status = VerificationStatus(status)
        except ValueError:
            raise VerificationError("Nepoznat status zahteva", 400)
        query = query.where(VerificationRequest.status == status)

    return db.session.scalars(query).all()

def _get_pending(request_id) -> VerificationRequest:
    verification_request = db.session.get(VerificationRequest, request_id, with_for_update=True)
    if verification_request is None:
        raise VerificationError("Zahtev ne postoji", 404)
    if verification_request.status != VerificationStatus.PENDING:
        raise VerificationError("Zahtev je već obrađen", 409)
    return verification_request

def _emit_review(verification_request):
    data = asdict(VerificationRequestDTO.from_verification_request(verification_request))
    socketio.emit("verification_request:reviewed", data, to="admins")
    socketio.emit("verification_request:reviewed", data, to=f"user:{verification_request.requester_id}")

def approve_request(request_id, reviewer_id) -> VerificationRequest:
    verification_request = _get_pending(request_id)
    verification_request.status = VerificationStatus.ACCEPTED
    verification_request.reviewer_id = reviewer_id
    verification_request.reviewed_at = func.now()
    verification_request.requester.role =  UserRole.AUTHOR
    db.session.commit()

    _emit_review(verification_request)
    return verification_request

def deny_request(request_id, reviewer_id, reason) -> VerificationRequest:
    if not isinstance(reason, str) or not reason.strip():
        raise VerificationError("Razlog odbijanja je obavezan", 400)
    verification_request = _get_pending(request_id)
    verification_request.status = VerificationStatus.DENIED
    verification_request.reason = reason.strip()
    verification_request.reviewer_id = reviewer_id
    verification_request.reviewed_at = func.now()
    db.session.commit()

    _emit_review(verification_request)
    return verification_request

def me_request(user_id) -> VerificationRequest | None:
    _verify_user(user_id)
    verification_request = _find_latest_by_user(user_id)
    return verification_request

#all requests of one user, newest first
def my_requests(user_id) -> list[VerificationRequest]:
    _verify_user(user_id)
    query = (db.select(VerificationRequest)
             .where(VerificationRequest.requester_id == user_id)
             .order_by(VerificationRequest.created_at.desc(), VerificationRequest.id.desc()))
    return db.session.scalars(query).all()
    