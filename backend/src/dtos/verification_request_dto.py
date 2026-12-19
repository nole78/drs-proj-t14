from dataclasses import dataclass
from models import VerificationRequest

@dataclass
class VerificationRequestDTO:
    id: int
    requester_id: int
    reviewer_id: int | None
    status: str
    reason: str | None
    created_at: str
    reviewed_at: str
    @classmethod
    def from_verification_request(cls, verification_request: VerificationRequest) -> "VerificationRequestDTO":
        return cls(verification_request.id,
                   verification_request.requester_id,
                   verification_request.reviewer_id,
                   verification_request.status.value,
                   verification_request.reason,
                   verification_request.created_at,
                   verification_request.reviewed_at)