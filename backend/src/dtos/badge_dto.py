from dataclasses import dataclass
from models import Badge

@dataclass
class BadgeDTO:
    id: int
    code: str           # stable identifier for the client (icons, filters)
    name: str           # display text
    description: str | None

    @classmethod
    def from_badge(cls, badge: Badge) -> "BadgeDTO":
        return cls(id=badge.id, code=badge.code, name=badge.name, description=badge.description)
