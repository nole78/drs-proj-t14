from flask import Blueprint, request
from flask_jwt_extended import current_user, jwt_required

from dtos import LocationDTO, LocationSummaryDTO
from middlewares import role_required
from models import UserRole
from services import (LocationError, create_location, delete_location, get_location, list_locations,
                      remove_location_image, set_location_image, update_location)

locations_bp = Blueprint("locations", __name__, url_prefix="/api/locations")


@locations_bp.errorhandler(LocationError)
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


@locations_bp.get("/<int:location_id>")
def get_one(location_id: int):
    return {"data": LocationDTO.from_details(get_location(location_id))}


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
