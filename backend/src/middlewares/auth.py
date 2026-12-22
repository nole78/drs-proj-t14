from functools import wraps

from flask_jwt_extended import JWTManager, current_user, jwt_required

from models import User
from persistence import db
from services import is_token_revoked

jwt = JWTManager()

@jwt.token_in_blocklist_loader
def _check_blocklist(_header, payload):
    return is_token_revoked(payload["jti"])

@jwt.user_lookup_loader
def _load_user(_header, payload):
    return db.session.get(User, int(payload["sub"]))

def _unauthorized(message):
    return {"error": message}, 401

@jwt.unauthorized_loader
def _missing_token(_reason):
    return _unauthorized("Potrebna je prijava")

@jwt.invalid_token_loader
def _invalid_token(_reason):
    return _unauthorized("Neispravan token")

@jwt.expired_token_loader
def _expired_token(_header, _payload):
    return _unauthorized("Neispravan ili istekao token")

@jwt.revoked_token_loader
def _revoked_token(_header, _payload):
    return _unauthorized("Neispravan ili istekao token")

@jwt.user_lookup_error_loader
def _deleted_user(_header, _payload):
    return _unauthorized("Potrebna je autentifikacija")

def role_required(*roles):
    def decorator(view):
        @wraps(view)
        @jwt_required()
        def wrapper(*args, **kwargs):
            if current_user.role not in roles:
                return {"error": "Nemate dozvolu za ovu radnju"}, 403
            return view(*args, **kwargs)
        return wrapper
    return decorator