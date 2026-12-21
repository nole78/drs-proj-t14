"""Location services under concurrent requests (services/locations.py).

Contract:
- when two requests change the same location's image at once, every file that is no longer
  referenced is deleted; only the image the row finally points to stays on disk

The second request runs in a thread; see tests/helpers/concurrency.py.
"""
import threading
from io import BytesIO

import pytest
from sqlalchemy import text
from werkzeug.datastructures import FileStorage

import services.locations as locations_service
from models import FishingLocation, UserRole
from persistence import db
from services import remove_location_image, save_image, set_location_image
from tests.helpers.concurrency import TIMEOUT, run_in_thread, wait_until_a_query_is_blocked_on_a_lock
from tests.helpers.factories import make_image, make_location, make_user


def as_upload() -> FileStorage:
    return FileStorage(stream=BytesIO(make_image()), filename="photo.jpg")


@pytest.fixture
def location_with_image(upload_dir):
    author = make_user(UserRole.AUTHOR)
    location = make_location(author)
    location.image_path = save_image(as_upload(), "locations")
    ids = (author.id, location.id, location.image_path)
    # Committed and read before returning: the main thread then has no open transaction that
    # the threads could end up waiting on
    db.session.commit()
    return ids


@pytest.mark.parametrize("action", ["replace", "remove"])
def test_image_change_committed_meanwhile_is_not_left_behind(app, upload_dir, location_with_image,
                                                             monkeypatch, action):
    """Request B reads the location, then request A commits a new image before B finishes.
    B must treat A's image as the old one and delete it, not the image it saw at the start."""
    author_id, location_id, first_key = location_with_image
    b_has_read_the_row = threading.Event()
    continue_b = threading.Event()

    # Pause B right after it has read the location (and, for replace, saved its new file)
    if action == "replace":
        real_save = locations_service.save_image

        def pausing_save(file, folder):
            key = real_save(file, folder)
            b_has_read_the_row.set()
            assert continue_b.wait(TIMEOUT)
            return key
        monkeypatch.setattr(locations_service, "save_image", pausing_save)
        thread, errors = run_in_thread(app, set_location_image, author_id, location_id, as_upload())
    else:
        real_get_owned = locations_service._get_owned

        def pausing_get_owned(user, location_id):
            location = real_get_owned(user, location_id)
            b_has_read_the_row.set()
            assert continue_b.wait(TIMEOUT)
            return location
        monkeypatch.setattr(locations_service, "_get_owned", pausing_get_owned)
        thread, errors = run_in_thread(app, remove_location_image, author_id, location_id)

    assert b_has_read_the_row.wait(TIMEOUT)

    # Request A, by hand on its own connection: lock the row and point it at a new image,
    # but do not commit yet
    a_key = save_image(as_upload(), "locations")
    with db.engine.connect() as connection:
        transaction = connection.begin()
        connection.execute(text("SELECT id FROM fishing_locations WHERE id = :id FOR UPDATE"),
                           {"id": location_id})
        connection.execute(text("UPDATE fishing_locations SET image_path = :key WHERE id = :id"),
                           {"key": a_key, "id": location_id})

        # Let B go on: it must now wait for A's lock before reading the current image
        continue_b.set()
        wait_until_a_query_is_blocked_on_a_lock()

        transaction.commit()
        (upload_dir / first_key).unlink()      # A deletes the image it replaced, as the real code does

    thread.join(TIMEOUT)
    assert not thread.is_alive() and errors == []

    db.session.expire_all()
    final_key = db.session.get(FishingLocation, location_id).image_path
    files = {path.relative_to(upload_dir).as_posix() for path in upload_dir.rglob("*.webp")}
    # A's image was replaced (or removed) by B, so its file must be gone: no orphan
    assert a_key not in files
    assert files == ({final_key} if final_key else set())

