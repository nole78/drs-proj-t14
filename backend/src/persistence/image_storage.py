"""Where image files live. The database stores only a key ("locations/3f2a....webp");
the URL is built from the key at runtime, so moving to another storage changes no rows.

Only local disk is implemented (dev, Docker with a volume). Cloudinary is added at deploy:
see "Slike" in CONTRIBUTING.md for the steps.
"""
import os
from pathlib import Path
from typing import Protocol

from flask import current_app
from werkzeug.security import safe_join


class ImageStorage(Protocol):
    """What every storage must do (like an interface in C#: any class with these methods fits)."""

    def save(self, key: str, data: bytes) -> None: ...

    def delete(self, key: str) -> None: ...

    def url(self, key: str) -> str: ...


class LocalImageStorage:
    def __init__(self, directory: str, base_url: str):
        self.directory = directory
        self.base_url = base_url.rstrip("/")

    def _path(self, key: str) -> Path:
        # safe_join returns None for keys that would leave the directory ("../../etc/passwd")
        path = safe_join(self.directory, key)
        if path is None:
            raise ValueError(f"Invalid image key: {key!r}")
        return Path(path)

    def save(self, key: str, data: bytes) -> None:
        path = self._path(key)
        path.parent.mkdir(parents=True, exist_ok=True)
        # Write to a temporary name first and rename: a reader never sees a half-written file
        temporary = path.with_name(path.name + ".part")
        temporary.write_bytes(data)
        os.replace(temporary, path)

    def delete(self, key: str) -> None:
        self._path(key).unlink(missing_ok=True)

    def url(self, key: str) -> str:
        return f"{self.base_url}/{key}"


def get_image_storage() -> ImageStorage:
    """The storage chosen by IMAGE_STORAGE. Read per call (cheap), so tests can point
    UPLOAD_DIR at a temporary folder."""
    config = current_app.config
    kind = config["IMAGE_STORAGE"]
    if kind == "local":
        return LocalImageStorage(config["UPLOAD_DIR"], config["IMAGE_BASE_URL"])
    # Deploy: elif kind == "cloudinary": return CloudinaryImageStorage(...)  (CONTRIBUTING.md, "Slike")
    raise ValueError(f"Unknown IMAGE_STORAGE: {kind!r}")


def image_url(key: str | None) -> str | None:
    """What DTOs expose instead of the raw key; None when there is no image."""
    return get_image_storage().url(key) if key else None
