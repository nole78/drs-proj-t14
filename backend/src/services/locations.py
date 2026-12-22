from dataclasses import dataclass

from sqlalchemy import Select, func
from sqlalchemy.orm import joinedload, load_only, selectinload

from models import (Badge, Fish, FishingLocation, LocationFavorite, LocationRating, User,
                    location_badges, location_target_fish)
from persistence import cache_delete, contains_text, db, serbian_order
from services.images import delete_image, save_image
from services.location_validation import ID_MAX, parse_location_filters, validate_location

# The map never pages: it asks for the visible area. Past this many results the client
# gets truncated=True and tells the user to zoom in or narrow the search.
LIST_LIMIT = 500

# Cached result built from locations, ratings and favorites (services/popular_locations.py)
POPULAR_LOCATIONS_KEY = "locations:popular"

# Columns a summary card shows (map list, favorites, popular). Lists skip the long texts.
SUMMARY_FIELDS = (FishingLocation.id, FishingLocation.name, FishingLocation.latitude,
                  FishingLocation.longitude, FishingLocation.water_type, FishingLocation.difficulty)


class LocationError(Exception):
    def __init__(self, message, status, fields=None):
        super().__init__(message)
        self.message = message
        self.status = status
        self.fields = fields


@dataclass
class LocationSummary:
    """One map marker: the location (only marker columns loaded) and its rating stats."""
    location: FishingLocation
    avg_rating: float | None
    rating_count: int


@dataclass
class LocationDetails:
    """Everything the detail page shows, loaded with explicit queries."""
    location: FishingLocation
    target_fish: list[Fish]
    badges: list[Badge]
    avg_rating: float | None
    rating_count: int
    favorite_count: int
    # For the logged-in viewer; None and False for an anonymous visitor
    my_rating: int | None = None
    is_favorite: bool = False


def active_locations() -> Select:
    """Start of every location query: hides soft-deleted locations.

    Used instead of a global filter (with_loader_criteria), so a query that does not start
    here (author profile counts, admin report) is never filtered behind its author's back.
    """
    return db.select(FishingLocation).where(FishingLocation.deleted_at.is_(None))


def on_locations_changed() -> None:
    """Runs after every change that can move a location in the popular list: create, update,
    delete, image, a rating or a favorite (location_ratings.py and location_favorites.py call it
    too), always after the commit. Clears the cached popular list, so the next read recomputes it
    (spec: invalidate on location changes, a new rating and a change in favorite count).
    Never raises: if Redis is down the change still succeeds and the cache expires with its TTL."""
    cache_delete(POPULAR_LOCATIONS_KEY)


def rounded_average(average) -> float | None:
    # Postgres avg() returns NUMERIC (Python Decimal), which Flask would send as a string
    return round(float(average), 2) if average is not None else None


def _not_found() -> LocationError:
    return LocationError("Lokacija ne postoji", 404)


def _check_id(location_id: int) -> None:
    # Flask's <int:> accepts any size; an id the column can't hold can't exist
    if location_id > ID_MAX:
        raise _not_found()


def get_active_location(location_id: int) -> FishingLocation:
    """The location, or 404 if it does not exist or is deleted. Also used by ratings and favorites."""
    _check_id(location_id)
    location = db.session.scalar(active_locations().where(FishingLocation.id == location_id))
    if location is None:
        raise _not_found()
    return location


def _get_owned(user: User, location_id: int) -> FishingLocation:
    # Ownership only, not the role: an author who lost the role can still fix or delete
    # what they posted. Checked before the body, so a stranger never learns validation details.
    location = get_active_location(location_id)
    if location.author_id != user.id:
        raise LocationError("Samo autor lokacije može da je izmeni ili obriše", 403)
    return location


def summary_query() -> Select:
    """Active locations with their rating stats, loading only what a summary card shows
    (the map list and the favorites list).
    Rows are (location, avg_rating, rating_count); see load_summaries.
    Badge codes come in one extra query for all rows (selectinload), not one query per marker."""
    ratings = (db.select(LocationRating.location_id,
                         func.avg(LocationRating.value).label("avg_rating"),
                         func.count().label("rating_count"))
               .group_by(LocationRating.location_id)
               .subquery())

    return (active_locations()
            .outerjoin(ratings, ratings.c.location_id == FishingLocation.id)
            .add_columns(ratings.c.avg_rating, func.coalesce(ratings.c.rating_count, 0))
            .options(load_only(*SUMMARY_FIELDS), selectinload(FishingLocation.badges).load_only(Badge.code)))


def load_summaries(query: Select) -> list[LocationSummary]:
    rows = db.session.execute(query).all()
    return [LocationSummary(location, rounded_average(average), count) for location, average, count in rows]


def list_locations(args) -> tuple[list[LocationSummary], bool]:
    filters, errors = parse_location_filters(args)
    if errors:
        raise LocationError("Neispravni filteri", 400, fields=errors)

    query = (summary_query()
             .order_by(serbian_order(FishingLocation.name), FishingLocation.id)
             .limit(LIST_LIMIT + 1))

    if "bbox" in filters:
        min_lon, min_lat, max_lon, max_lat = filters["bbox"]
        query = query.where(FishingLocation.longitude.between(min_lon, max_lon),
                            FishingLocation.latitude.between(min_lat, max_lat))
    if filters["search"]:
        query = query.where(contains_text(FishingLocation.name, filters["search"]))
    if filters["water_type"]:
        query = query.where(FishingLocation.water_type.in_(filters["water_type"]))
    if filters["difficulty"]:
        query = query.where(FishingLocation.difficulty.in_(filters["difficulty"]))
    if filters["fish"]:
        query = query.where(FishingLocation.target_fish.any(Fish.id.in_(filters["fish"])))
    for code in filters["badge"]:
        query = query.where(FishingLocation.badges.any(Badge.code == code))

    summaries = load_summaries(query)
    # One row more than the limit was asked for: if it came back, the result is cut off
    return summaries[:LIST_LIMIT], len(summaries) > LIST_LIMIT


def get_location(location_id: int, viewer: User | None = None) -> LocationDetails:
    """viewer: the logged-in user (None when anonymous), for my_rating and is_favorite."""
    _check_id(location_id)
    location = db.session.scalar(
        active_locations()
        .where(FishingLocation.id == location_id)
        .options(joinedload(FishingLocation.author)))
    if location is None:
        raise _not_found()

    target_fish = db.session.scalars(
        db.select(Fish)
        .join(location_target_fish, location_target_fish.c.fish_id == Fish.id)
        .where(location_target_fish.c.location_id == location_id)
        .order_by(serbian_order(Fish.name))).all()
    badges = db.session.scalars(
        db.select(Badge)
        .join(location_badges, location_badges.c.badge_id == Badge.id)
        .where(location_badges.c.location_id == location_id)
        .order_by(serbian_order(Badge.name))).all()
    average, rating_count = db.session.execute(
        db.select(func.avg(LocationRating.value), func.count())
        .where(LocationRating.location_id == location_id)).one()
    favorite_count = db.session.scalar(
        db.select(func.count())
        .select_from(LocationFavorite)
        .where(LocationFavorite.location_id == location_id))

    my_rating, is_favorite = None, False
    if viewer is not None:
        # One query for both: two scalar subqueries in a SELECT without FROM
        my_rating, is_favorite = db.session.execute(db.select(
            db.select(LocationRating.value)
            .where(LocationRating.location_id == location_id, LocationRating.user_id == viewer.id)
            .scalar_subquery(),
            db.select(LocationFavorite)
            .where(LocationFavorite.location_id == location_id, LocationFavorite.user_id == viewer.id)
            .exists())).one()

    return LocationDetails(location, list(target_fish), list(badges),
                           rounded_average(average), rating_count, favorite_count, my_rating, is_favorite)


def _validated(data) -> tuple[dict, list[Fish], list[Badge]]:
    clean, errors = validate_location(data)
    if errors:
        raise LocationError("Neispravni podaci", 400, fields=errors)

    fish_ids, badge_ids = clean.pop("fish_ids"), clean.pop("badge_ids")
    fish = db.session.scalars(db.select(Fish).where(Fish.id.in_(fish_ids))).all() if fish_ids else []
    badges = db.session.scalars(db.select(Badge).where(Badge.id.in_(badge_ids))).all() if badge_ids else []
    for field, wanted, found in (("fish_ids", fish_ids, fish), ("badge_ids", badge_ids, badges)):
        missing = sorted(set(wanted) - {row.id for row in found})
        if missing:
            errors[field] = "Ne postoji: " + ", ".join(map(str, missing))
    if errors:
        raise LocationError("Neispravni podaci", 400, fields=errors)
    return clean, list(fish), list(badges)


def create_location(author: User, data) -> LocationDetails:
    fields, fish, badges = _validated(data)
    # author_id comes from the token, never from the body
    location = FishingLocation(**fields, author_id=author.id, target_fish=fish, badges=badges)
    db.session.add(location)
    db.session.commit()
    on_locations_changed()
    return get_location(location.id, author)


def update_location(user: User, location_id: int, data) -> LocationDetails:
    location = _get_owned(user, location_id)
    fields, fish, badges = _validated(data)
    # PUT is a full replace: every field, and the fish and badge lists, are overwritten
    for name, value in fields.items():
        setattr(location, name, value)
    location.target_fish = fish
    location.badges = badges
    db.session.commit()
    on_locations_changed()
    return get_location(location.id, user)


def delete_location(user: User, location_id: int) -> None:
    location = _get_owned(user, location_id)
    # Soft delete: the row stays, so ratings, catches and comments tied to it survive
    location.deleted_at = func.now()
    db.session.commit()
    on_locations_changed()
    # The image stays with the row (a deleted location can be restored)


def _lock_image_path(location: FishingLocation) -> str | None:
    """Re-reads the row with SELECT ... FOR UPDATE and returns its current image key.

    Two uploads at once would otherwise both read the same old key: both delete it, the second
    commit wins, and the first upload's new file stays on disk with nothing pointing to it.
    With the lock the second request waits here until the first commits, then reads the first
    one's key as its "old" one and deletes that. The lock ends at commit or rollback."""
    db.session.refresh(location, ["image_path"], with_for_update=True)
    return location.image_path


def set_location_image(user: User, location_id: int, file) -> LocationDetails:
    """Uploads or replaces the location's image (owner only)."""
    location = _get_owned(user, location_id)
    # The slow part (decoding, resizing, writing the file) runs before the row is locked
    new_key = save_image(file, "locations")
    old_key = _lock_image_path(location)
    location.image_path = new_key
    # Order: save new file -> commit -> delete old file. If the commit fails the new file is
    # removed and the old image is untouched; nothing points at a missing file.
    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        delete_image(new_key)
        raise
    delete_image(old_key)
    on_locations_changed()
    return get_location(location_id, user)


def remove_location_image(user: User, location_id: int) -> None:
    """Removes the location's image (owner only); no image is not an error."""
    location = _get_owned(user, location_id)
    old_key = _lock_image_path(location)
    location.image_path = None
    db.session.commit()
    delete_image(old_key)
    on_locations_changed()

