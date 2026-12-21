"""Shape checks for location input. No database access: whether fish and badge ids
exist is checked in services/locations.py, because that needs a query."""
import math
import re
from enum import Enum

from models import Difficulty, Season, TimeOfDay, WaterType

NAME_MAX = 100
TEXT_MAX = 5000
TRIP_HOURS_MIN, TRIP_HOURS_MAX = 1, 72
FISHERMEN_MIN, FISHERMEN_MAX = 1, 50
SEARCH_MAX = 100
RATING_MIN, RATING_MAX = 1, 5
# Every id column is a Postgres INTEGER. Python ints have no limit (unlike C# int), and a bigger
# value would make Postgres fail with "integer out of range" instead of a 400 or 404.
ID_MAX = 2**31 - 1
# Same format as the ck_badge_code_format constraint on badges.code
BADGE_CODE = re.compile(r"[a-z][a-z0-9_]{0,49}")

REQUIRED = "Obavezno polje"
INVALID_CHARACTERS = "Neispravni znakovi"


def _is_int(value) -> bool:
    # bool is a subclass of int in Python: True would otherwise pass as 1
    return isinstance(value, int) and not isinstance(value, bool)


def _is_number(value) -> bool:
    # json.loads accepts NaN and Infinity, so finite is checked too
    return (_is_int(value) or isinstance(value, float)) and math.isfinite(value)


def _is_id(value) -> bool:
    return _is_int(value) and 0 < value <= ID_MAX


def _is_id_text(value: str) -> bool:
    # Length first: int() refuses strings over 4300 digits (Python 3.11+) with a ValueError
    return value.isdecimal() and len(value) <= 10 and _is_id(int(value))


def is_storable_text(value: str) -> bool:
    """Postgres text can't hold a NUL character, and a lone surrogate (a JSON "\\ud800" escape)
    can't be encoded as UTF-8. Both would crash the database call instead of giving a 400."""
    if "\x00" in value:
        return False
    try:
        value.encode("utf-8")
    except UnicodeEncodeError:
        return False
    return True


def _enum_member(enum: type[Enum], value):
    try:
        return enum(value)
    except (ValueError, TypeError):
        return None


def _unique(values: list) -> list:
    # dict keeps insertion order: duplicates removed, first occurrence wins
    return list(dict.fromkeys(values))


def validate_location(data) -> tuple[dict, dict]:
    """Body of POST and PUT /api/locations. Returns (clean, errors); clean values are
    converted (enums, deduplicated lists) and only meaningful when errors is empty."""
    if not isinstance(data, dict):
        data = {}
    clean, errors = {}, {}

    def text(field: str, max_length: int) -> None:
        value = data.get(field)
        value = value.strip() if isinstance(value, str) else ""
        if not value:
            errors[field] = REQUIRED
        elif not is_storable_text(value):
            errors[field] = INVALID_CHARACTERS
        elif len(value) > max_length:
            errors[field] = f"Maksimalno {max_length} karaktera"
        clean[field] = value

    def coordinate(field: str, limit: int) -> None:
        value = data.get(field)
        if value is None:
            errors[field] = REQUIRED
        elif not _is_number(value) or not -limit <= value <= limit:
            errors[field] = f"Broj od -{limit} do {limit}"
        else:
            clean[field] = float(value)

    def whole_number(field: str, low: int, high: int) -> None:
        value = data.get(field)
        if value is None:
            errors[field] = REQUIRED
        elif not _is_int(value) or not low <= value <= high:
            errors[field] = f"Ceo broj od {low} do {high}"
        else:
            clean[field] = value

    def choice(field: str, enum: type[Enum]) -> None:
        member = _enum_member(enum, data.get(field))
        if member is None:
            errors[field] = "Izaberite jednu od ponuđenih vrednosti"
        else:
            clean[field] = member

    def choices(field: str, enum: type[Enum]) -> None:
        values = data.get(field)
        if not isinstance(values, list) or not values:
            errors[field] = "Izaberite bar jednu vrednost"
            return
        members = [_enum_member(enum, value) for value in values]
        if None in members:
            errors[field] = "Nepoznata vrednost"
        else:
            clean[field] = _unique(members)

    def ids(field: str, required: bool) -> None:
        values = data.get(field)
        if values is None and not required:
            clean[field] = []
        elif not isinstance(values, list) or (required and not values):
            errors[field] = "Izaberite bar jednu vrednost" if required else "Mora biti lista"
        elif not all(_is_id(value) for value in values):
            errors[field] = "Neispravan id"
        else:
            clean[field] = _unique(values)

    text("name", NAME_MAX)
    coordinate("latitude", 90)
    coordinate("longitude", 180)
    choice("water_type", WaterType)
    choices("recommended_seasons", Season)
    choices("recommended_times_of_day", TimeOfDay)
    whole_number("recommended_trip_length_hours", TRIP_HOURS_MIN, TRIP_HOURS_MAX)
    choice("difficulty", Difficulty)
    whole_number("recommended_fisherman_count", FISHERMEN_MIN, FISHERMEN_MAX)
    text("gear_and_baits", TEXT_MAX)
    text("technique", TEXT_MAX)
    ids("fish_ids", required=True)
    ids("badge_ids", required=False)

    return clean, errors


def validate_rating(data) -> tuple[int | None, dict]:
    """Body of PUT /api/locations/<id>/rating: {"value": 1..5}, a whole number only."""
    if not isinstance(data, dict):
        return None, {"value": REQUIRED}
    value = data.get("value")
    if value is None:
        return None, {"value": REQUIRED}
    # Not 4.5 (a half star), not "5" (a string) and not true (a bool, which Python counts as 1)
    if not _is_int(value) or not RATING_MIN <= value <= RATING_MAX:
        return None, {"value": f"Ocena mora biti ceo broj od {RATING_MIN} do {RATING_MAX}"}
    return value, {}


def parse_location_filters(args) -> tuple[dict, dict]:
    """Query string of GET /api/locations (request.args, a MultiDict).

    - bbox=minLon,minLat,maxLon,maxLat: only locations inside the visible map rectangle
    - search: part of the name, case and diacritic insensitive
    - water_type, difficulty, fish (id): may repeat (?fish=1&fish=2), a location matches ANY of them
    - badge (code, ?badge=free&badge=kid_friendly): may repeat, a location must have ALL of them
    Every filter is optional. Returns (clean, errors) like validate_location.
    """
    clean, errors = {}, {}

    raw_bbox = args.get("bbox")
    if raw_bbox is not None:
        bbox = _parse_bbox(raw_bbox)
        if bbox is None:
            errors["bbox"] = "Očekuje se minLon,minLat,maxLon,maxLat (lon -180..180, lat -90..90, min <= max)"
        else:
            clean["bbox"] = bbox

    search = (args.get("search") or "").strip()
    if len(search) > SEARCH_MAX:
        errors["search"] = f"Maksimalno {SEARCH_MAX} karaktera"
    elif not is_storable_text(search):
        errors["search"] = INVALID_CHARACTERS
    clean["search"] = search or None

    for field, enum in (("water_type", WaterType), ("difficulty", Difficulty)):
        members = [_enum_member(enum, value) for value in args.getlist(field)]
        if None in members:
            errors[field] = "Nepoznata vrednost"
        else:
            clean[field] = _unique(members)

    fish = args.getlist("fish")
    # isdecimal, not isdigit: "²".isdigit() is True, but int("²") fails
    if not all(_is_id_text(value) for value in fish):
        errors["fish"] = "Neispravan id"
    else:
        clean["fish"] = _unique(int(value) for value in fish)

    # Badges are filtered by code, not id (docs/decisions.md: readable ?badge=night_fishing)
    badges = args.getlist("badge")
    if not all(BADGE_CODE.fullmatch(value) for value in badges):
        errors["badge"] = "Neispravan kod oznake"
    else:
        clean["badge"] = _unique(badges)

    return clean, errors


def _parse_bbox(raw: str) -> tuple[float, float, float, float] | None:
    parts = raw.split(",")
    if len(parts) != 4:
        return None
    try:
        min_lon, min_lat, max_lon, max_lat = (float(part) for part in parts)
    except ValueError:
        return None
    if not all(math.isfinite(value) for value in (min_lon, min_lat, max_lon, max_lat)):
        return None
    if not (-180 <= min_lon <= max_lon <= 180 and -90 <= min_lat <= max_lat <= 90):
        return None
    return min_lon, min_lat, max_lon, max_lat
