"""GET /api/images/<key>: serves stored images (local storage).

Contract: public; only keys the image module creates; cached by browsers for a long time
(a key never gets new content); nothing outside the upload folder is reachable.
"""
from io import BytesIO

import pytest
from PIL import Image
from werkzeug.datastructures import FileStorage

from services import save_image
from tests.helpers.factories import make_image


def stored_key() -> str:
    return save_image(FileStorage(stream=BytesIO(make_image()), filename="photo.jpg"), "locations")


def test_stored_image_is_served_publicly_as_webp(client):
    key = stored_key()

    response = client.get(f"/api/images/{key}")

    assert response.status_code == 200
    assert response.mimetype == "image/webp"
    assert Image.open(BytesIO(response.data)).format == "WEBP"


def test_served_image_may_be_cached_for_a_long_time(client):
    response = client.get(f"/api/images/{stored_key()}")

    assert response.cache_control.max_age >= 60 * 60 * 24 * 30
    assert response.cache_control.immutable
    assert response.headers["X-Content-Type-Options"] == "nosniff"


def test_missing_image_is_a_json_404(client):
    response = client.get("/api/images/locations/" + "0" * 32 + ".webp")

    assert response.status_code == 404
    assert response.is_json and "error" in response.get_json()


@pytest.mark.parametrize("key", [
    "secret.txt",                      # exists in the upload folder, but is not an image key
    "../.env",
    "locations/../../.env",
    "%2e%2e/%2e%2e/.env",
    "locations/not-a-key.webp",
    "locations/" + "a" * 32 + ".png",
])
def test_only_image_keys_can_be_requested(client, upload_dir, key):
    upload_dir.mkdir(parents=True, exist_ok=True)
    (upload_dir / "secret.txt").write_text("not for you")

    response = client.get(f"/api/images/{key}")

    assert response.status_code == 404
    assert response.is_json
