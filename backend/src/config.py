import os
from datetime import timedelta
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

class Config:
    SQLALCHEMY_DATABASE_URI = os.environ["DATABASE_URL"]
    REDIS_URL = os.environ["REDIS_URL"]
    FRONTEND_URL = os.environ["FRONTEND_URL"]
    SOCKETIO_MESSAGE_QUEUE = REDIS_URL
    HEALTHCHECK_INTERVAL_MS = int(os.environ["HEALTHCHECK_INTERVAL_MS"])

    JWT_SECRET_KEY = os.environ["JWT_SECRET_KEY"]
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)
    LOGIN_MAX_ATTEMPTS = 3
    LOGIN_BLOCK_SECONDS = 15 * 60

    # Images (services/images.py). Defaults work for local development without extra .env lines;
    # "or" (not a get() default) so an empty line in .env also falls back to the default.
    IMAGE_STORAGE = os.environ.get("IMAGE_STORAGE") or "local"   # "local"; "cloudinary" at deploy
    UPLOAD_DIR = os.environ.get("UPLOAD_DIR") or str(Path(__file__).resolve().parents[1] / "uploads")
    IMAGE_BASE_URL = os.environ.get("IMAGE_BASE_URL") or "http://localhost:5000/api/images"
    # Largest request body Flask reads (an upload); bigger requests get 413 before being read
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024
