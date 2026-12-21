from dataclasses import dataclass
from models import VerificationRequest

@dataclass
class VerificationRequestDTO:
    id: int
    requester_id: int
    requester_name: str
    requester_surname: str
    requester_email: str
    reviewer_id: int | None
    status: str
    reason: str | None
    created_at: str 
    reviewed_at: str | None
    @classmethod 
    def from_verification_request(cls, verification_request: VerificationRequest) -> "VerificationRequestDTO":
        return cls(verification_request.id,
                   verification_request.requester_id,
                   verification_request.requester.name,
                   verification_request.requester.surname,
                   verification_request.requester.email,
                   verification_request.reviewer_id,
                   verification_request.status.value,
                   verification_request.reason,
                   verification_request.created_at.isoformat(),
                   verification_request.reviewed_at.isoformat() if verification_request.reviewed_at else None)