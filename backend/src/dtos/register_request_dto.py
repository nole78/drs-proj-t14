import re
from datetime import date
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints, field_validator

from models import Gender

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

def _text(max_length: int):
    return Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length)]

class RegisterRequestDTO(BaseModel):
    """Body of POST /api/auth/register. Unknown fields (e.g. role) are ignored (pydantic default)."""

    name: _text(100)
    surname: _text(100)
    email: Annotated[str, StringConstraints(strip_whitespace=True, to_lower=True, max_length=255)]
    password: str = Field(min_length=8, max_length=128)
    date_of_birth: date
    gender: Gender
    state: _text(100)
    street: _text(255)
    street_number: _text(30)

    @field_validator("*", mode="before")
    @classmethod
    def _no_nul_character(cls, value):
        if isinstance(value, str) and "\x00" in value:
            raise ValueError("Ne sme da sadrži NUL znak")
        return value

    @field_validator("email")
    @classmethod
    def _check_email(cls, value: str) -> str:
        if not EMAIL_PATTERN.match(value):
            raise ValueError("Neispravna imejl adresa")
        return value

    @field_validator("date_of_birth", mode="before")
    @classmethod
    def _date_must_be_text(cls, value):
        if not isinstance(value, str):
            raise ValueError("Neispravan datum rođenja")
        return value.strip()

    @field_validator("date_of_birth")
    @classmethod
    def _check_date(cls, value: date) -> date:
        if not date(1900, 1, 1) <= value < date.today():
            raise ValueError("Neispravan datum rođenja")
        return value
