from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert

from models import LocationRating, User
from persistence import db
from services.location_validation import validate_rating
from services.locations import LocationError, get_active_location, on_locations_changed

# One rating per user per location: the table's primary key is (location_id, user_id).
# The write is a single INSERT ... ON CONFLICT statement, so two clicks at the same moment
# can't both insert and hit the key (a find-then-add would race).


def rate_location(user: User, location_id: int, data) -> None:
    """Creates or changes the user's rating (any logged-in user except the author)."""
    location = get_active_location(location_id)
    # Spec: "ostali korisnici" (other users) rate a location. Checked before the body: 404, 403, 400
    if location.author_id == user.id:
        raise LocationError("Ne možete oceniti svoju lokaciju", 403)
    value, errors = validate_rating(data)
    if errors:
        raise LocationError("Neispravna ocena", 400, fields=errors)

    statement = insert(LocationRating).values(location_id=location_id, user_id=user.id, value=value)
    db.session.execute(statement.on_conflict_do_update(
        index_elements=[LocationRating.location_id, LocationRating.user_id],
        # excluded = the row this INSERT tried to add. updated_at is set by hand: the column's
        # onupdate only runs for ORM updates, and this is a Core statement
        set_={"value": statement.excluded.value, "updated_at": func.now()}))
    db.session.commit()
    on_locations_changed()


def remove_rating(user: User, location_id: int) -> None:
    """Removes the user's rating; no rating is not an error."""
    get_active_location(location_id)
    db.session.execute(db.delete(LocationRating).where(LocationRating.location_id == location_id,
                                                        LocationRating.user_id == user.id))
    db.session.commit()
    on_locations_changed()
