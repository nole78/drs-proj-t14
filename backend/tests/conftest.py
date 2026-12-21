"""Shared pytest fixtures.

Tests run against a separate Postgres database (TEST_DATABASE_URL), never the dev database:
- the database is created automatically if it doesn't exist,
- at the start of every test run the schema is dropped and rebuilt with the real migrations,
- before every test all tables are emptied, so tests don't depend on each other or on their order.
"""
import os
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
if TEST_DATABASE_URL == os.environ.get("DATABASE_URL"):
    pytest.exit("TEST_DATABASE_URL must not be the same as DATABASE_URL (tests would wipe dev data)", returncode=1)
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
    from persistence import db

    _ensure_test_database(TEST_DATABASE_URL)
    flask_app = create_app()
    flask_app.config["TESTING"] = True

    with flask_app.app_context():
        # Fresh schema every run (also drops enum types), built by the same migrations as production
        db.session.execute(text("DROP SCHEMA public CASCADE"))
        db.session.execute(text("CREATE SCHEMA public"))
        db.session.commit()
        upgrade(directory=str(MIGRATIONS_DIR))
        yield flask_app
        db.session.remove()


@pytest.fixture(autouse=True)
def clean_database(app):
    from persistence import db

    tables = ", ".join(f'"{table.name}"' for table in db.metadata.sorted_tables)
    db.session.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
    db.session.commit()
    yield
    db.session.remove()


@pytest.fixture
def client(app):
    return app.test_client()
