from datetime import datetime, timezone

from sqlalchemy import select

from models import FishingLocation, User
from persistence import db
from tests.helpers.factories import make_location, make_user


def test_soft_deleted_users_are_hidden_by_default_but_can_be_included():
    user = make_user()
    user_id = user.id
    user.deleted_at = datetime.now(timezone.utc)
    db.session.commit()
    db.session.remove()

    assert db.session.get(User, user_id) is None
    assert db.session.scalar(select(User).where(User.id == user_id)) is None

    include_deleted = select(User).where(User.id == user_id).execution_options(include_deleted=True)
    assert db.session.scalar(include_deleted).id == user_id


def test_soft_deleted_user_is_filtered_when_loading_location_author():
    author = make_user()
    location = make_location(author)
    location_id = location.id
    author.deleted_at = datetime.now(timezone.utc)
    db.session.commit()
    db.session.remove()

    location = db.session.scalar(select(FishingLocation).where(FishingLocation.id == location_id))

    assert location is not None
    assert location.author is None
