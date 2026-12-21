from flask import Blueprint

from dtos import BadgeDTO
from services import list_badges

badges_bp = Blueprint("badges", __name__, url_prefix="/api/badges")

# Public: the list is needed by the location form and the map filters
# "" (not "/") so the URL is exactly /api/badges, without a redirect to /api/badges/
@badges_bp.get("")
def get_badges():
    return {"data": [BadgeDTO.from_badge(badge) for badge in list_badges()]}
