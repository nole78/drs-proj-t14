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

def create_request(user_id) -> VerificationRequest :
    #return here if not valid ID
    user = db.session.get(User, user_id)
    if user is None:
        raise VerificationError("Korisnik ne postoji", 404)
    #Check if its a fishermen --> not unathorized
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
def list_requests(status=None) -> list[VerificationRequest]:
    query = db.select(VerificationRequest).order_by(VerificationRequest.created_at.desc())
    if status is not None:
        query = query.where(VerificationRequest.status == status)
    
    return db.session.scalars(query).all()




    

