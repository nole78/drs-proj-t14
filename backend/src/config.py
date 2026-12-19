import os
from datetime import timedelta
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
