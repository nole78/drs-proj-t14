"""Shared image module (services/images.py).

Contract (spec: location, profile, catch and comment images; team decisions):
- only real JPEG, PNG or WebP images are accepted, judged by content, not by file name
- every stored image is a WebP of at most 1600 px on the long side, never enlarged
- phone rotation is applied, and all metadata (EXIF, GPS) is removed
- the database keeps a key ("folder/<uuid>.webp"); DTOs get a URL built from it
"""
import re
from io import BytesIO

import logging

import pytest
from PIL import Image, ImageCms, ImageOps
from werkzeug.datastructures import FileStorage

from persistence import LocalImageStorage, image_url
from services import ImageError, delete_image, save_image
from tests.helpers.factories import make_image

KEY = re.compile(r"locations/[0-9a-f]{32}\.webp")


def as_upload(data: bytes, filename: str = "photo.jpg") -> FileStorage:
    return FileStorage(stream=BytesIO(data), filename=filename)


def stored(upload_dir, key: str) -> Image.Image:
    image = Image.open(upload_dir / key)
    image.load()
    return image


def jpeg_with_exif(size=(400, 200), orientation: int | None = None) -> bytes:
    exif = Image.Exif()
    exif[0x010F] = "PhoneMaker"                                   # camera make
    exif[0x8825] = {1: "N", 2: (44.0, 49.0, 12.5), 3: "E", 4: (20.0, 27.0, 3.1)}   # GPS
    if orientation:
        exif[0x0112] = orientation
    return make_image("JPEG", size, exif=exif.tobytes())


# --- accepted images ------------------------------------------------------------------

@pytest.mark.parametrize("format", ["JPEG", "PNG", "WEBP"])
def test_jpeg_png_and_webp_are_stored_as_webp_under_a_new_key(upload_dir, format):
    key = save_image(as_upload(make_image(format)), "locations")

    assert KEY.fullmatch(key)
    assert stored(upload_dir, key).format == "WEBP"


def test_every_upload_gets_its_own_key(upload_dir):
    data = make_image()

    assert save_image(as_upload(data), "locations") != save_image(as_upload(data), "locations")


def test_file_name_does_not_matter_only_the_content(upload_dir):
    key = save_image(as_upload(make_image("PNG"), filename="no_extension"), "locations")

    assert stored(upload_dir, key).format == "WEBP"


def test_large_image_is_shrunk_to_1600_px_keeping_the_aspect_ratio(upload_dir):
    key = save_image(as_upload(make_image(size=(4000, 3000))), "locations")

    assert stored(upload_dir, key).size == (1600, 1200)


def test_portrait_image_is_limited_on_its_long_side(upload_dir):
    key = save_image(as_upload(make_image(size=(1000, 3200))), "locations")

    assert stored(upload_dir, key).size == (500, 1600)


def test_small_image_is_not_enlarged(upload_dir):
    key = save_image(as_upload(make_image(size=(640, 480))), "locations")

    assert stored(upload_dir, key).size == (640, 480)


def test_phone_rotation_is_applied_to_the_pixels(upload_dir):
    # Orientation 6 = "rotate 90° to display": a 400x200 file is a 200x400 photo
    key = save_image(as_upload(jpeg_with_exif(size=(400, 200), orientation=6)), "locations")

    image = stored(upload_dir, key)
    assert image.size == (200, 400)
    assert 0x0112 not in image.getexif()


def test_large_rotated_photo_is_both_shrunk_and_turned_upright(upload_dir):
    # A sideways 3200x1600 file is a 1600x3200 photo: shrunk to fit 1600 it becomes 800x1600
    key = save_image(as_upload(jpeg_with_exif(size=(3200, 1600), orientation=6)), "locations")

    assert stored(upload_dir, key).size == (800, 1600)


def test_full_resolution_image_is_never_rotated(upload_dir, monkeypatch):
    # Memory: rotating copies the whole image, so it must happen after shrinking
    sizes = []
    original = ImageOps.exif_transpose

    def recording_transpose(image, **options):
        sizes.append(image.size)
        return original(image, **options)
    monkeypatch.setattr(ImageOps, "exif_transpose", recording_transpose)

    save_image(as_upload(jpeg_with_exif(size=(4000, 3000), orientation=6)), "locations")

    assert sizes and max(sizes[0]) <= 1600


def test_gps_and_all_other_metadata_are_removed(upload_dir):
    key = save_image(as_upload(jpeg_with_exif()), "locations")

    image = stored(upload_dir, key)
    assert dict(image.getexif()) == {}
    assert "exif" not in image.info and "xmp" not in image.info
    assert b"PhoneMaker" not in (upload_dir / key).read_bytes()


def test_transparency_is_kept(upload_dir):
    key = save_image(as_upload(make_image("PNG", mode="RGBA", color=(0, 128, 255, 0))), "locations")

    assert stored(upload_dir, key).mode == "RGBA"


def test_rgb_color_profile_is_kept(upload_dir):
    # Wide-gamut phone photos (Display P3) need their profile to show the right colors
    srgb = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()
    key = save_image(as_upload(make_image(icc_profile=srgb)), "locations")

    assert stored(upload_dir, key).info.get("icc_profile") == srgb


def test_color_profile_for_other_colors_is_dropped(upload_dir):
    # The stored image is RGB, so a CMYK profile would describe the wrong colors
    cmyk_header = bytes(16) + b"CMYK" + bytes(108)
    key = save_image(as_upload(make_image(icc_profile=cmyk_header)), "locations")

    assert "icc_profile" not in stored(upload_dir, key).info


# --- rejected uploads -----------------------------------------------------------------

@pytest.mark.parametrize("format", ["GIF", "BMP", "TIFF"])
def test_other_image_formats_are_rejected(upload_dir, format):
    with pytest.raises(ImageError):
        save_image(as_upload(make_image(format), filename="photo.jpg"), "locations")


@pytest.mark.parametrize("data", [
    b"",
    b"MZ\x90\x00 this is an exe, not a jpg",
    b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>",
])
def test_files_that_are_not_images_are_rejected(upload_dir, data):
    with pytest.raises(ImageError):
        save_image(as_upload(data, filename="photo.jpg"), "locations")


def test_cut_off_image_is_rejected(upload_dir):
    data = make_image(size=(800, 600))

    with pytest.raises(ImageError):
        save_image(as_upload(data[: len(data) // 2]), "locations")


def test_image_with_too_many_pixels_is_rejected(upload_dir, monkeypatch):
    # Our own limit, small so the test stays light. Pillow's global limit is left at its default,
    # so this also proves the check does not rely on Pillow's warning.
    monkeypatch.setattr("services.images.MAX_PIXELS", 100 * 100)

    with pytest.raises(ImageError, match="prevelika"):
        save_image(as_upload(make_image(size=(101, 100))), "locations")
    save_image(as_upload(make_image(size=(100, 100))), "locations")       # exactly at the limit


def test_image_that_pillow_itself_refuses_is_a_clean_error(upload_dir, monkeypatch):
    # Far over Pillow's own limit, Image.open raises DecompressionBombError: still a 400, not a 500
    monkeypatch.setattr(Image, "MAX_IMAGE_PIXELS", 10)

    with pytest.raises(ImageError, match="prevelika"):
        save_image(as_upload(make_image(size=(101, 100))), "locations")


@pytest.mark.parametrize("upload", [None, FileStorage(stream=BytesIO(b""), filename="")])
def test_missing_file_is_rejected(upload_dir, upload):
    with pytest.raises(ImageError):
        save_image(upload, "locations")


def test_rejected_upload_stores_nothing(upload_dir):
    with pytest.raises(ImageError):
        save_image(as_upload(b"not an image"), "locations")

    assert not upload_dir.exists() or not any(upload_dir.rglob("*.*"))


def test_unknown_folder_is_a_programming_error(upload_dir):
    with pytest.raises(ValueError):
        save_image(as_upload(make_image()), "secrets")


# --- delete and url -------------------------------------------------------------------

def test_delete_removes_the_file(upload_dir):
    key = save_image(as_upload(make_image()), "locations")

    delete_image(key)

    assert not (upload_dir / key).exists()


def test_delete_of_no_image_or_a_missing_file_is_not_an_error(upload_dir):
    delete_image(None)
    delete_image("locations/" + "0" * 32 + ".webp")


def test_delete_that_fails_is_logged_not_raised(upload_dir, monkeypatch, caplog):
    # It runs after a commit: the change already succeeded, a leftover file only wastes space
    key = save_image(as_upload(make_image()), "locations")

    def failing_delete(self, key):
        raise PermissionError("read-only disk")
    monkeypatch.setattr(LocalImageStorage, "delete", failing_delete)

    with caplog.at_level(logging.ERROR):
        delete_image(key)

    assert key in caplog.text
    assert (upload_dir / key).exists()


def test_url_is_built_from_the_base_url_and_the_key(app):
    app.config["IMAGE_BASE_URL"], original = "https://cdn.example.com/img/", app.config["IMAGE_BASE_URL"]
    try:
        assert image_url("locations/abc.webp") == "https://cdn.example.com/img/locations/abc.webp"
        assert image_url(None) is None
    finally:
        app.config["IMAGE_BASE_URL"] = original
