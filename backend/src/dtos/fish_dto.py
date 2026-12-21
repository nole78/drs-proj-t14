from dataclasses import dataclass
from models import Fish

@dataclass
class FishDTO:
    id: int
    name: str

    @classmethod
    def from_fish(cls, fish: Fish) -> "FishDTO":
        return cls(id=fish.id, name=fish.name)
