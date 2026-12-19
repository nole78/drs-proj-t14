import time

from flask import current_app
from flask_jwt_extended import create_access_token, decode_token
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from models import User
from persistence import db, redis_client
from services.register_validation import validate_registration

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

def register_user(data) -> User:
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
    return user

