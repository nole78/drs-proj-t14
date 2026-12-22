import time

from flask import current_app
from flask_jwt_extended import create_access_token, decode_token
from pydantic_core import ValidationError
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from dtos import RegisterRequestDTO
from models import User
from persistence import db, redis_client

_DUMMY_HASH = generate_password_hash("dummy-password")

class AuthError(Exception):
    def __init__(self, message, status, fields=None, retry_after=None):
        super().__init__(message)
        self.message = message
        self.status = status
        self.fields = fields
        self.retry_after = retry_after

def _is_storable_text(value: str) -> bool:
    """False for text PostgreSQL and UTF-8 can't handle: the NUL character and lone surrogates."""
    if "\x00" in value:
        return False
    try:
        value.encode("utf-8")
    except UnicodeEncodeError:
        return False
    return True

def _find_by_email(email) -> User | None:
    return db.session.scalar(db.select(User).where(func.lower(User.email) == email))

def _email_taken() -> AuthError:
    return AuthError("Imejl adresa se već koristi", 409, fields={"email": "Imejl adresa se već koristi"})

def _issue_token(user: User) -> str:
    return create_access_token(identity=str(user.id), additional_claims={"role": user.role.value})

def _field_errors(error: ValidationError) -> dict[str, str]:
    """Turns pydantic errors into {"field": "message"}, the shape the client reads."""
    fields = {}
    for item in error.errors():
        field = str(item["loc"][0]) if item["loc"] else "body"
        message = item["msg"].removeprefix("Value error, ")
        if message == "Field required":
            message = "Obavezno polje"
        elif message.startswith("String should have at least "):
            message = message.replace("String should have at least ", "Najmanje ").replace(" characters", " karaktera")
        elif message.startswith("String should have at most "):
            message = message.replace("String should have at most ", "Najviše ").replace(" characters", " karaktera")
        elif message == "Input should be a valid date":
            message = "Neispravan datum"
        elif field == "gender" and message.startswith("Input should be"):
            message = "Neispravna vrednost pola"
        elif not item["msg"].startswith("Value error, "):
            message = "Neispravni ulazni podaci"
        fields.setdefault(field, message)
    return fields

def register_user(data) -> tuple[str, User]:
    try:
        dto = RegisterRequestDTO.model_validate(data if isinstance(data, dict) else {})
    except ValidationError as e:
        raise AuthError("Neispravni podaci", 400, fields=_field_errors(e))
    if _find_by_email(dto.email):
        raise _email_taken()

    user = User(**dto.model_dump(exclude={"password"}), password_hash=generate_password_hash(dto.password))
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:
        #U slucaju dve registracije istim mejlom, u istom trenutku
        db.session.rollback()
        raise _email_taken()
    return _issue_token(user), user


def _blocked(seconds) -> AuthError:
    minutes = max(1, -(-seconds // 60))
    unit = "minut" if minutes == 1 else "minuta"
    return AuthError(
        f"Previše neuspelih pokušaja prijave. Pokušajte ponovo za {minutes} {unit}.",
        429,
        retry_after=seconds,
    )

def login_user(data) -> tuple[str, User]:
    data = data if isinstance(data, dict) else {}
    email, password = data.get("email"), data.get("password")
    if not isinstance(email, str) or not isinstance(password, str) or not email.strip() or not password:
        raise AuthError("Imejl adresa i lozinka su obavezni", 400)
    if not _is_storable_text(email) or not _is_storable_text(password):
        raise AuthError("Sadrži nevažeći znak", 400)
    email = email.strip().lower()

    max_attempts = current_app.config["LOGIN_MAX_ATTEMPTS"]
    block_seconds = current_app.config["LOGIN_BLOCK_SECONDS"]
    block_key, attempts_key = f"login_block:{email}", f"login_fail:{email}"

    ttl = redis_client.ttl(block_key)
    if ttl > 0:
        raise _blocked(ttl)

    pipeline = redis_client.pipeline()
    pipeline.incr(attempts_key)
    pipeline.expire(attempts_key, block_seconds, nx=True)
    attempts = pipeline.execute()[0]
    if attempts > max_attempts:
        raise _blocked(block_seconds)

    user = _find_by_email(email)
    password_ok = check_password_hash(user.password_hash if user else _DUMMY_HASH, password)

    if not user or not password_ok:
        if attempts >= max_attempts:
            redis_client.set(block_key, 1, ex=block_seconds)
            redis_client.delete(attempts_key)
            raise _blocked(block_seconds)
        raise AuthError("Pogrešan email ili lozinka", 401)

    redis_client.delete(attempts_key)
    return _issue_token(user), user

def logout_token(payload: dict) -> None:
    ttl = max(1, int(payload["exp"] - time.time()))
    redis_client.set(f"blocklist:{payload['jti']}", 1, ex=ttl)

def reissue_token(user: User, payload: dict) -> str:
    """A new access token with the user's current role from the database; the old token is revoked.

    The frontend reads the role from the token, so after a role change (an approved author request)
    it swaps its token for this one instead of making the user log in again."""
    token = _issue_token(user)
    logout_token(payload)
    return token


def is_token_revoked(jti: str) -> bool:
    return redis_client.exists(f"blocklist:{jti}") == 1


def get_user_from_token(token) -> User | None:
    try:
        payload = decode_token(token)
    except Exception:
        return None
    if payload.get("type") != "access" or is_token_revoked(payload["jti"]):
        return None
    return db.session.get(User, int(payload["sub"]))
