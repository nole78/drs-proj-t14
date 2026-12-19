import re
from datetime import date

from models import Gender

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PASSWORD_MIN, PASSWORD_MAX = 8, 128

#polje -> max duzina
TEXT_FIELDS = { "name": 100, "surname": 100, "state": 100, "street": 255, "street_number": 30 }

def validate_registration(data) -> tuple[dict, dict]:
    if not isinstance(data, dict):
        data = {}
    clean, error = {}, {}

    def text_of(field):
        value = data.get(field)
        return value.strip() if isinstance(value, str) else ""

    for field, max_length in TEXT_FIELDS.items():
        value = text_of(field)
        if not value:
            error[field] = "Obavezno polje"
        elif len(value) > max_length:
            error[field] = f"Maksimalno {max_length} karaktera"
        clean[field] = value

    email = text_of("email").lower()
    if len(email) > 255 or not EMAIL_PATTERN.match(email):
        error["email"] = "Neispravan email"
    clean["email"] = email

    password = data.get("password")
    if not isinstance(password, str) or not PASSWORD_MIN <= len(password) <= PASSWORD_MAX:
        error["password"] = f"Lozinka mora imati {PASSWORD_MIN}-{PASSWORD_MAX} karaktera"
    else:
        clean["password"] = password

    try:
        birth = date.fromisoformat(text_of("date_of_birth"))
        if not date(1900, 1, 1) <= birth < date.today():
            error["date_of_birth"] = "Neispravan datum rodjenja"
        clean["date_of_birth"] = birth
    except ValueError:
        error["date_of_birth"] = "Neispravan datum rodjenja"

    try:
        clean["gender"] = Gender(text_of("gender"))
    except ValueError:
        error["gender"] = "Izaberite pol"

    return clean, error
