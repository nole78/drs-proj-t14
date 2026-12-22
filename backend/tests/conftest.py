"""Shared pytest fixtures.

Tests run against a separate Postgres database (TEST_DATABASE_URL), never the dev database:
- the database is created automatically if it doesn't exist,
- at the start of every test run the schema is dropped and rebuilt with the real migrations,
- before every test all tables are emptied, so tests don't depend on each other or on their order.

Redis is never the dev Redis either: every test gets its own empty fakeredis (see fake_redis).
"""
import os
import sys
from pathlib import Path

import pytest
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

# This must run before anything imports config.py, which reads DATABASE_URL at import time.
# load_dotenv doesn't overwrite variables that are already set, so config.py keeps the test URL.
load_dotenv(Path(__file__).resolve().parents[1] / ".env")
TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL")
if not TEST_DATABASE_URL:
    pytest.exit("TEST_DATABASE_URL is missing in backend/.env (see backend/.env.example)", returncode=1)

# The tests drop the whole schema of this database, so check the database NAME, not the URL string:
# the same database can be written as localhost or 127.0.0.1, with another driver or extra options.
_test_database = make_url(TEST_DATABASE_URL).database or ""
_dev_database = make_url(os.environ["DATABASE_URL"]).database if os.environ.get("DATABASE_URL") else None
if not _test_database.endswith("_test"):
    pytest.exit(f"The database in TEST_DATABASE_URL must end in _test (got '{_test_database}'); "
                "the tests drop its whole schema", returncode=1)
if _test_database == _dev_database:
    pytest.exit("TEST_DATABASE_URL and DATABASE_URL point at the same database (tests would wipe dev data)",
                returncode=1)
os.environ["DATABASE_URL"] = TEST_DATABASE_URL

MIGRATIONS_DIR = Path(__file__).resolve().parents[1] / "migrations"


def _ensure_test_database(url: str) -> None:
    url = make_url(url)
    # CREATE DATABASE can't run inside a transaction, hence AUTOCOMMIT
    engine = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with engine.connect() as connection:
        exists = connection.scalar(text("SELECT 1 FROM pg_database WHERE datname = :name"), {"name": url.database})
        if not exists:
            connection.execute(text(f'CREATE DATABASE "{url.database}"'))
    engine.dispose()


@pytest.fixture(scope="session")
def app():
    from flask_migrate import upgrade
    from app import create_app
    from config import Config
    from persistence import db

    class TestConfig(Config):
        # socketio.test_client refuses to run with a message queue; one process needs none
        SOCKETIO_MESSAGE_QUEUE = None

    _ensure_test_database(TEST_DATABASE_URL)
    flask_app = create_app(TestConfig)
    flask_app.config["TESTING"] = True

    # Short app context only for the setup; it must not stay open for the whole run (see clean_database)
    with flask_app.app_context():
        # Fresh schema every run (also drops enum types), built by the same migrations as production
        db.session.execute(text("DROP SCHEMA public CASCADE"))
        db.session.execute(text("CREATE SCHEMA public"))
        db.session.commit()
        upgrade(directory=str(MIGRATIONS_DIR))
    yield flask_app


@pytest.fixture(autouse=True)
def clean_database(app):
    """Empty tables and give every test its own app context.

    A test-client request reuses an app context that is already active instead of pushing its own,
    so `g` (where flask_jwt_extended keeps the token and user) and the db session live as long as
    that context. One context per test means nothing carries over from one test to the next;
    leaving the `with` block runs teardown_appcontext, which also removes the db session.
    Requests inside the same test still share the test's context.
    """
    from persistence import db

    with app.app_context():
        tables = ", ".join(f'"{table.name}"' for table in db.metadata.sorted_tables)
        db.session.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
        db.session.commit()
        yield


@pytest.fixture(autouse=True)
def upload_dir(app, tmp_path, monkeypatch):
    """Every test stores images in its own temporary folder, never in backend/uploads."""
    directory = tmp_path / "uploads"
    monkeypatch.setitem(app.config, "UPLOAD_DIR", str(directory))
    return directory


@pytest.fixture(autouse=True)
def fake_redis(app, monkeypatch):
    """Every test gets its own empty in-memory Redis (fakeredis), never the dev Redis.

    Modules hold their own reference to the client (`from persistence import redis_client`), so
    replacing it in persistence alone would not reach them: it is replaced in every loaded module
    that holds the real client (auth, health, cache, and any module added later).
    """
    import fakeredis
    from persistence.redis_client import redis_client as real_client

    fake = fakeredis.FakeRedis(decode_responses=True)
    for module in list(sys.modules.values()):
        if getattr(module, "redis_client", None) is real_client:
            monkeypatch.setattr(module, "redis_client", fake)
    return fake


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def socket_client(app):
    """Opens Socket.IO connections: socket_client(token) or socket_client(auth={...}).

    Connections left open are closed after the test, so no room membership leaks into the next one.
    """
    from extensions import socketio

    opened = []

    def connect(token=None, *, auth=None):
        test_client = socketio.test_client(app, auth=auth if auth is not None else {"token": token})
        opened.append(test_client)
        return test_client

    yield connect
    for test_client in opened:
        if test_client.is_connected():
            test_client.disconnect()


@pytest.fixture
def user_data():
    """A valid JSON body for POST /api/auth/register"""
    return {
        "name": "Pera", "surname": "Perić", "email": "pera@example.com", "password": "lozinka123",
        "date_of_birth": "2000-05-10", "gender": "male",
        "state": "Srbija", "street": "Dunavska", "street_number": "12a",
    }
