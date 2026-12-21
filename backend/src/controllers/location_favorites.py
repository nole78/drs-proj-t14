from flask import Blueprint
from flask_jwt_extended import current_user, jwt_required

from dtos import LocationSummaryDTO
from services import add_favorite, list_favorites, remove_favorite

# Same URL prefix as locations: a favorite belongs to a location (/api/locations/<id>/favorite).
# LocationError from the service is answered by the app-wide handler in locations.py.
location_favorites_bp = Blueprint("location_favorites", __name__, url_prefix="/api/locations")


# Flask keeps one URL map for all blueprints, and <int:location_id> in locations.py never matches
# "favorites", so the two routes cannot collide
@location_favorites_bp.get("/favorites")
@jwt_required()
def favorites():
    return {"data": [LocationSummaryDTO.from_summary(summary) for summary in list_favorites(current_user)]}


# Idempotent PUT/DELETE without a response body. The frontend refetches the detail afterwards
# (invalidateQueries), so the favorite count comes from one place.
@location_favorites_bp.put("/<int:location_id>/favorite")
@jwt_required()
def put_favorite(location_id: int):
    add_favorite(current_user, location_id)
    return "", 204


@location_favorites_bp.delete("/<int:location_id>/favorite")
@jwt_required()
def delete_favorite(location_id: int):
    remove_favorite(current_user, location_id)
    return "", 204
