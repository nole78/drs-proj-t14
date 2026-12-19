import time

from flask import current_app
from flask_jwt_extended import create_access_token, decode_token
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from models import User
from persistence import db, redis_client
from services.register_validation import validate_registration

_DUMMY_HASH = generate_password_hash("dummy-password")

class AuthError(Exception):
    def __init__(self, message, status, fields=None, retry_after=None):
        super().__init__(message)
        self.message = message
        self.status = status
        self.fields = fields
        self.retry_after = retry_after

def _find_by_email(email) -> User | None:
    return db.session.scalar(db.select(User).where(func.lower(User.email) == email))

def _email_taken() -> AuthError:
    return AuthError("Email je već zauzet", 409, fields={"email": "Email je već zauzet"})

def _issue_token(user: User) -> str:
    return create_access_token(identity=str(user.id), additional_claims={"role": user.role.value})

def register_user(data) -> tuple[str, User]:
    clean, error = validate_registration(data)
    if error:
        raise AuthError("Neispravni podaci", 400, fields=error)
    if _find_by_email(clean["email"]):
        raise _email_taken()

    password = clean.pop("password")
    user = User(**clean, password_hash = generate_password_hash(password))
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
    return AuthError(f"Previše neuspešnih pokušaja. Pokušajte ponovo za {minutes} min.",
                     429, retry_after=seconds)


def login_user(data) -> tuple[str, User]:
    data = data if isinstance(data, dict) else {}
    email, password = data.get("email"), data.get("password")
    if not isinstance(email, str) or not isinstance(password, str) or not email.strip() or not password:
        raise AuthError("Email i lozinka su obavezni", 400)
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
