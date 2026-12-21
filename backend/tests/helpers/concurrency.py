"""Helpers for tests that run a second request at the same time as the first.

The second request runs in a thread with its own app context, so its own db session and
connection. The tests control the interleaving with events and Postgres locks: no sleeps,
no hoping the threads happen to collide.
"""
import threading
import time

import pytest
from sqlalchemy import text

from models import User
from persistence import db

TIMEOUT = 10


def wait_until_a_query_is_blocked_on_a_lock() -> None:
    """Postgres knows which sessions are waiting for a lock: poll it instead of sleeping."""
    deadline = time.monotonic() + TIMEOUT
    with db.engine.connect() as connection:
        while time.monotonic() < deadline:
            if connection.scalar(text("SELECT count(*) FROM pg_locks WHERE NOT granted")):
                return
            time.sleep(0.01)
    pytest.fail("the request never waited for the row lock")


def run_in_thread(app, action, *args) -> tuple[threading.Thread, list]:
    """Runs a service call as a separate request would: own app context, own db session.
    args[0] is the user's id; the user is loaded in the thread's own session."""
    errors = []

    def target():
        with app.app_context():
            try:
                user = db.session.get(User, args[0])
                action(user, *args[1:])
            except Exception as error:      # surfaced in the main thread by the test
                errors.append(error)
    thread = threading.Thread(target=target)
    thread.start()
    return thread, errors
