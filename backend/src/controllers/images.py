import re

from flask import Blueprint, current_app, request, send_from_directory
from werkzeug.exceptions import NotFound, RequestEntityTooLarge

from persistence import LocalImageStorage, get_image_storage
from services import ImageError

images_bp = Blueprint("images", __name__, url_prefix="/api/images")

# Only keys that save_image produces: folder/32 hex characters.webp
_KEY = re.compile(r"[a-z]+/[0-9a-f]{32}\.webp")
_ONE_YEAR = 365 * 24 * 60 * 60


# app_errorhandler (not errorhandler) answers these for EVERY blueprint, so locations, profiles,
# catches and comments all return the same JSON without their own handlers
@images_bp.app_errorhandler(ImageError)
def _image_error(error: ImageError):
    return {"error": error.message, "fields": {"image": error.message}}, 400


@images_bp.app_errorhandler(RequestEntityTooLarge)
def _too_large(_error):
    megabytes = current_app.config["MAX_CONTENT_LENGTH"] // (1024 * 1024)
    # Only a file upload is answered as an image error; an oversized JSON body on any other
    # endpoint gets a general message. The header is readable even though the body was refused.
    if request.mimetype != "multipart/form-data":
        return {"error": f"Zahtev je veći od {megabytes} MB"}, 413
    message = f"Fajl je veći od {megabytes} MB"
    return {"error": message, "fields": {"image": message}}, 413


@images_bp.get("/<path:key>")
def get_image(key: str):
    storage = get_image_storage()
    # Only local storage is served by Flask; an external storage (Cloudinary) serves its own URLs
    if not isinstance(storage, LocalImageStorage) or not _KEY.fullmatch(key):
        return {"error": "Slika ne postoji"}, 404
    try:
        # send_from_directory refuses paths outside the folder and raises NotFound for missing files
        response = send_from_directory(storage.directory, key, mimetype="image/webp", max_age=_ONE_YEAR)
    except NotFound:
        # Flask's own 404 is an HTML page; the API answers JSON everywhere
        return {"error": "Slika ne postoji"}, 404
    # A key never gets new content (every upload gets a new uuid), so browsers may cache it forever
    response.cache_control.immutable = True
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response
