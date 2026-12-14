from dataclasses import dataclass
from models import User

@dataclass
class UserDTO:
    id: int
    name: str
    surname: str
    email: str
    date_of_birth: str
    gender: str
    state: str | None
    street: str | None
    street_number: str | None
    role: str

    # noinspection PyTypeChecker
    @classmethod
    def from_user(cls, user: User) -> "UserDTO":
        return cls(user.id,
                   user.name,
                   user.surname,
                   user.email,
                   user.date_of_birth.date().isoformat(),
                   user.gender.value,
                   user.state,
                   user.street,
                   user.street_number,
                   user.role.value)