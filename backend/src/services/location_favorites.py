from sqlalchemy.dialects.postgresql import insert

from models import FishingLocation, LocationFavorite, User
from persistence import db
from services.locations import LocationSummary, get_active_location, load_summaries, on_locations_changed, summary_query

# One favorite per user per location: the table's primary key is (location_id, user_id).
# Adding is a single INSERT ... ON CONFLICT DO NOTHING, so two clicks at the same moment
# can't both insert and hit the key (a find-then-add would race).


def add_favorite(user: User, location_id: int) -> None:
    """Adds the location to the user's favorites; already a favorite is not an error.
    The author may favorite their own location (it only affects their own list)."""
    get_active_location(location_id)
    db.session.execute(insert(LocationFavorite)
                       .values(location_id=location_id, user_id=user.id)
                       .on_conflict_do_nothing())
    db.session.commit()
    on_locations_changed()


def remove_favorite(user: User, location_id: int) -> None:
    """Removes the location from the user's favorites; not a favorite is not an error."""
    get_active_location(location_id)
    db.session.execute(db.delete(LocationFavorite).where(LocationFavorite.location_id == location_id,
                                                          LocationFavorite.user_id == user.id))
    db.session.commit()
    on_locations_changed()


def list_favorites(user: User) -> list[LocationSummary]:
    """The user's favorite locations, most recently added first. Deleted locations are left out
    (the favorite row stays, so a restored location comes back). No paging: a personal list."""
    return load_summaries(summary_query()
                          .join(LocationFavorite, LocationFavorite.location_id == FishingLocation.id)
                          .where(LocationFavorite.user_id == user.id)
                          .order_by(LocationFavorite.created_at.desc(), FishingLocation.id.desc()))
