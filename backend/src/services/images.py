"""Shared image module: locations, user profiles, catches and comments all go through it.

    key = save_image(request.files.get("image"), "catches")   # validate, process, store
    delete_image(old_key)                                       # after the new key is committed
    image_url(key)                                              # in the DTO (from persistence)

Every upload is re-encoded, so what is stored is always a clean WebP of at most 1600 px.
"""
import uuid
from io import BytesIO

from flask import current_app
from PIL import Image, ImageOps, UnidentifiedImageError

from persistence import get_image_storage

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MAX_SIDE = 1600
WEBP_QUALITY = 80
# Decompression bomb guard: a few KB file can claim 50000x50000 pixels and fill memory when decoded.
# 40 MP is above any phone camera. Checked in _process from the header, before any pixel is decoded.
# Pillow's own Image.MAX_IMAGE_PIXELS is left at its default: it is process-wide (other code uses
# Pillow too) and above ~179 MP it still raises by itself, which _process also catches.
MAX_PIXELS = 40_000_000
FOLDERS = {"locations", "users", "catches", "comments"}


class ImageError(Exception):
    """Bad upload: answered as 400 with {"error", "fields": {"image": ...}} for every blueprint
    (handler in controllers/images.py)."""

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


def _process(stream) -> bytes:
    try:
        # open reads only the header: format and size are known, no pixels are decoded yet
        with Image.open(stream) as image:
            # The content decides, not the file name or the Content-Type the browser sent
            if image.format not in ALLOWED_FORMATS:
                raise ImageError("Dozvoljene su samo JPEG, PNG i WebP slike")
            # A plain local check, not a warnings filter: warnings.catch_warnings() changes
            # process-wide state, so concurrent requests could switch each other's check off
            if image.width * image.height > MAX_PIXELS:
                raise _too_many_pixels()
            # A color profile carries no private data; without it wide-gamut photos (iPhone
            # Display P3) look dull. Read now: the steps below may drop info.
            icc_profile = _rgb_icc_profile(image)
            # Shrink FIRST: for JPEG, thumbnail decodes at 1/2, 1/4 or 1/8 size straight away.
            # Rotating first would decode and copy the full-resolution image (about 2x the memory).
            # The order does not change the result because the box is a square.
            image.thumbnail((MAX_SIDE, MAX_SIDE))
            # Phones store photos sideways with a rotation flag: apply it to the pixels
            image = ImageOps.exif_transpose(image)
            image = image.convert("RGBA" if image.has_transparency_data else "RGB")
    except Image.DecompressionBombError:
        raise _too_many_pixels()
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError):
        raise ImageError("Fajl nije ispravna slika")

    # Drop all metadata (EXIF with GPS coordinates, camera, comments): a photo of a fishing spot
    # would otherwise carry its exact location. exif_transpose keeps the original EXIF in info.
    image.info = {}
    output = BytesIO()
    image.save(output, "WEBP", quality=WEBP_QUALITY, exif=b"", icc_profile=icc_profile)
    return output.getvalue()


def _too_many_pixels() -> ImageError:
    return ImageError(f"Slika je prevelika (najviše {MAX_PIXELS // 1_000_000} megapiksela)")


def _rgb_icc_profile(image: Image.Image) -> bytes | None:
    """The image's color profile if it describes RGB colors. A CMYK or grayscale profile is
    dropped: the image is converted to RGB, and a profile for other colors would be wrong."""
    profile = image.info.get("icc_profile")
    # ICC header: bytes 16-19 name the color space ("RGB ", "CMYK", "GRAY")
    return profile if profile and profile[16:20] == b"RGB " else None


def save_image(file, folder: str) -> str:
    """Validates and processes an uploaded file (werkzeug FileStorage) and stores it.
    Returns the key to put in the model's image_path. Raises ImageError for a bad upload."""
    if folder not in FOLDERS:
        raise ValueError(f"Unknown image folder: {folder!r}")
    if file is None or not file.filename:
        raise ImageError("Izaberite sliku")

    data = _process(file.stream)
    # uuid, not a hash of the content: two records with the same photo get two files,
    # so deleting one never breaks the other
    key = f"{folder}/{uuid.uuid4().hex}.webp"
    get_image_storage().save(key, data)
    return key


def delete_image(key: str | None) -> None:
    """Removes a stored image; no image or an already missing file is not an error.

    Never raises: it runs after a commit (or while handling another error), when the change has
    already succeeded or already failed. A file that cannot be removed only wastes space, so it
    is logged instead of turning a successful request into a 500."""
    if not key:
        return
    try:
        get_image_storage().delete(key)
    except Exception:
        # current_app.logger like the rest of the app (a module logger is switched off
        # by Alembic's fileConfig when migrations run in the same process, as in the tests)
        current_app.logger.exception("Could not delete image %s; the file is left in storage", key)
