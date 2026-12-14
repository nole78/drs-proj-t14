from flask import Blueprint

from persistence import db, redis_client
from services import get_health

health_bp = Blueprint("health", __name__, url_prefix="/api/health")

@health_bp.get("/")
def health():
    status = get_health()
    if status is None:
        return {"data": None}, 503
    ok = status.database.running and status.redis.running
    return {"data": status}, 200 if ok else 503

