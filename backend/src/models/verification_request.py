from datetime import datetime
from enum import Enum
from sqlalchemy import ForeignKey, Text, DateTime, func, CheckConstraint, text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from persistence import db

class VerificationStatus(Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    DENIED = "denied"

class VerificationRequest(db.Model):
    __tablename__ = "verification_requests"
    # Constraints
    __table_args__ = (
        # max one pending request per user
        Index("uq_one_pending_request_per_user", "requester_id", unique=True,
              postgresql_where=text("status = 'PENDING'")),
        # when denied there must be a reason
        CheckConstraint("status <> 'DENIED' OR reason IS NOT NULL", name="ck_denied_has_reason"),
        CheckConstraint("(status = 'PENDING') = (reviewed_at IS NULL)", name="ck_reviewed_at_matches_status"),
        CheckConstraint("reviewed_at IS NULL OR reviewed_at >= created_at", name="ck_reviewed_after_created"),
    )

    # Columns
    id: Mapped[int] = mapped_column(primary_key=True)
    requester_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    reviewer_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    status: Mapped[VerificationStatus] = mapped_column(default=VerificationStatus.PENDING)
    reason: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    # Relationships
    requester: Mapped["User"] = relationship(back_populates="verification_requests", foreign_keys=[requester_id])
    reviewer: Mapped["User | None"] = relationship(back_populates="verification_reviews", foreign_keys=[reviewer_id])