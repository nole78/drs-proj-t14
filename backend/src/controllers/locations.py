from flask import Blueprint, request
from flask_jwt_extended import current_user, get_current_user, jwt_required

from dtos import LocationDTO, LocationSummaryDTO
from middlewares import role_required
from models import UserRole
from services import (LocationError, create_location, delete_location, get_location, list_locations,
                      list_popular_locations, remove_location_image, set_location_image, update_location)

locations_bp = Blueprint("locations", __name__, url_prefix="/api/locations")


# app_errorhandler (not errorhandler) answers LocationError for EVERY blueprint: the rating and
# favorite blueprints (location_ratings.py, location_favorites.py) raise it too
@locations_bp.app_errorhandler(LocationError)
def _location_error(error: LocationError):
    body = {"error": error.message}
    if error.fields:
        body["fields"] = error.fields
    return body, error.status


# Reading is public (the map is the landing page); writing needs a login
@locations_bp.get("")
def list_all():
    summaries, truncated = list_locations(request.args)
    # truncated sits inside data: the frontend httpClient only returns the data field
    return {"data": {"items": [LocationSummaryDTO.from_summary(summary) for summary in summaries],
                     "truncated": truncated}}


# Public like the map: one list for everyone, so one cache key. <int:location_id> never matches
# "popular", so the two routes cannot collide
@locations_bp.get("/popular")
def popular():
    return {"data": list_popular_locations()}


@locations_bp.get("/<int:location_id>")
# Public, but a logged-in viewer also gets my_rating and is_favorite. optional=True forgives only a
# MISSING token: an expired or revoked one is still a 401 (the frontend logs out and retries).
@jwt_required(optional=True)
def get_one(location_id: int):
    # get_current_user(), not current_user: current_user is a proxy object, never None itself,
    # even when there is no user behind it
    return {"data": LocationDTO.from_details(get_location(location_id, get_current_user()))}


@locations_bp.post("")
@role_required(UserRole.AUTHOR)
def create():
    details = create_location(current_user, request.get_json(silent=True))
    return {"data": LocationDTO.from_details(details)}, 201


@locations_bp.put("/<int:location_id>")
@jwt_required()
def update(location_id: int):
    details = update_location(current_user, location_id, request.get_json(silent=True))
    return {"data": LocationDTO.from_details(details)}


@locations_bp.delete("/<int:location_id>")
@jwt_required()
def delete(location_id: int):
    delete_location(current_user, location_id)
    return "", 204


# Image: a separate multipart request after the JSON create, field name "image".
# Bad files get 400 and too large requests 413, both answered by controllers/images.py.
@locations_bp.put("/<int:location_id>/image")
@jwt_required()
def put_image(location_id: int):
    details = set_location_image(current_user, location_id, request.files.get("image"))
    return {"data": LocationDTO.from_details(details)}


@locations_bp.delete("/<int:location_id>/image")
@jwt_required()
def delete_image(location_id: int):
    remove_location_image(current_user, location_id)
    return "", 204

