import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    SQLALCHEMY_DATABASE_URI = os.environ["DATABASE_URL"]
    REDIS_URL = os.environ["REDIS_URL"]
    FRONTEND_URL = os.environ["FRONTEND_URL"]
    SOCKETIO_MESSAGE_QUEUE = REDIS_URL
    HEALTHCHECK_INTERVAL_MS = int(os.environ["HEALTHCHECK_INTERVAL_MS"])