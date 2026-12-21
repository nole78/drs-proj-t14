from flask import Blueprint, request
from flask_jwt_extended import current_user, jwt_required

from services import rate_location, remove_rating

# Same URL prefix as locations: a rating belongs to a location (/api/locations/<id>/rating).
# LocationError from the service is answered by the app-wide handler in locations.py.
location_ratings_bp = Blueprint("location_ratings", __name__, url_prefix="/api/locations")


# Idempotent PUT/DELETE without a response body. The frontend refetches the detail afterwards
# (invalidateQueries), so the average and count come from one place.
@location_ratings_bp.put("/<int:location_id>/rating")
@jwt_required()
def put_rating(location_id: int):
    rate_location(current_user, location_id, request.get_json(silent=True))
    return "", 204


@location_ratings_bp.delete("/<int:location_id>/rating")
@jwt_required()
def delete_rating(location_id: int):
    remove_rating(current_user, location_id)
    return "", 204
