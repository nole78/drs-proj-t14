"""Location input rules, from the spec ("Upravljanje ribolovnim lokacijama"):
name; latitude -90..90 and longitude -180..180 (both required); water type; one or more
target fish; recommended season and time of day; trip length; difficulty (beginner,
intermediate, advanced); recommended number of fishermen; gear and baits; technique; badges.

Pure functions, no database or HTTP: whether ids exist is tested in tests/controllers.
"""
import math

import pytest
from werkzeug.datastructures import MultiDict

from models import Difficulty, Season, TimeOfDay, WaterType
from services.location_validation import parse_location_filters, validate_location


def valid_body(**overrides) -> dict:
    body = {
        "name": "  Dunav kod Banatske Palanke  ",
        "latitude": 44.82,
        "longitude": 21,
        "water_type": "river",
        "recommended_seasons": ["summer", "autumn"],
        "recommended_times_of_day": ["morning"],
        "recommended_trip_length_hours": 6,
        "difficulty": "beginner",
        "recommended_fisherman_count": 2,
        "gear_and_baits": "Feeder, kukuruz",
        "technique": "Zabaciti uz obalu",
        "fish_ids": [1, 2],
        "badge_ids": [3],
    }
    return body | overrides


def errors_for(**overrides) -> dict:
    return validate_location(valid_body(**overrides))[1]


# --- valid input ---------------------------------------------------------------------

def test_valid_body_has_no_errors_and_is_converted():
    clean, errors = validate_location(valid_body())

    assert errors == {}
    assert clean["name"] == "Dunav kod Banatske Palanke"
    assert clean["longitude"] == 21.0 and isinstance(clean["longitude"], float)
    assert clean["water_type"] is WaterType.RIVER
    assert clean["recommended_seasons"] == [Season.SUMMER, Season.AUTUMN]
    assert clean["recommended_times_of_day"] == [TimeOfDay.MORNING]
    assert clean["difficulty"] is Difficulty.BEGINNER
    assert clean["fish_ids"] == [1, 2]
    assert clean["badge_ids"] == [3]


def test_every_water_type_from_the_spec_is_accepted():
    for water_type in ("river", "lake", "canal", "sea", "gravel_pit"):
        assert "water_type" not in errors_for(water_type=water_type)


def test_coordinate_limits_are_inclusive():
    assert errors_for(latitude=-90, longitude=-180) == {}
    assert errors_for(latitude=90, longitude=180) == {}


def test_badges_are_optional():
    body = valid_body()
    del body["badge_ids"]

    clean, errors = validate_location(body)

    assert errors == {}
    assert clean["badge_ids"] == []


def test_repeated_values_are_kept_once():
    clean, errors = validate_location(valid_body(recommended_seasons=["summer", "summer", "winter"],
                                                 fish_ids=[2, 2, 1], badge_ids=[3, 3]))

    assert errors == {}
    assert clean["recommended_seasons"] == [Season.SUMMER, Season.WINTER]
    assert clean["fish_ids"] == [2, 1]
    assert clean["badge_ids"] == [3]


# --- required fields -----------------------------------------------------------------

REQUIRED_FIELDS = ["name", "latitude", "longitude", "water_type", "recommended_seasons",
                   "recommended_times_of_day", "recommended_trip_length_hours", "difficulty",
                   "recommended_fisherman_count", "gear_and_baits", "technique", "fish_ids"]


@pytest.mark.parametrize("field", REQUIRED_FIELDS)
def test_missing_required_field_is_an_error(field):
    body = valid_body()
    del body[field]

    assert field in validate_location(body)[1]


@pytest.mark.parametrize("body", [None, [], "text", 5])
def test_body_that_is_not_an_object_reports_every_required_field(body):
    assert set(validate_location(body)[1]) == set(REQUIRED_FIELDS)


# --- field rules ---------------------------------------------------------------------

@pytest.mark.parametrize("field,value", [
    ("name", ""), ("name", "   "), ("name", "x" * 101), ("name", 5),
    ("gear_and_baits", ""), ("gear_and_baits", "x" * 5001),
    ("technique", "  "), ("technique", "x" * 5001),
])
def test_text_fields_are_required_and_limited(field, value):
    assert field in errors_for(**{field: value})


def test_text_fields_at_their_limit_are_accepted():
    assert errors_for(name="x" * 100, gear_and_baits="x" * 5000, technique="x" * 5000) == {}


@pytest.mark.parametrize("field,value", [
    ("latitude", 90.0001), ("latitude", -90.5), ("latitude", "44.8"), ("latitude", True),
    ("latitude", math.nan), ("latitude", math.inf),
    ("longitude", 180.1), ("longitude", -181), ("longitude", [20]), ("longitude", False),
])
def test_coordinates_must_be_numbers_in_range(field, value):
    assert field in errors_for(**{field: value})


@pytest.mark.parametrize("field,value", [
    ("water_type", "ocean"), ("water_type", "RIVER"), ("water_type", None),
    ("difficulty", "expert"), ("difficulty", ["beginner"]),
])
def test_single_choice_fields_accept_only_known_values(field, value):
    assert field in errors_for(**{field: value})


@pytest.mark.parametrize("field,value", [
    ("recommended_seasons", []), ("recommended_seasons", "summer"), ("recommended_seasons", ["summer", "monsoon"]),
    ("recommended_times_of_day", []), ("recommended_times_of_day", ["noon"]),
])
def test_season_and_time_of_day_need_at_least_one_known_value(field, value):
    assert field in errors_for(**{field: value})


@pytest.mark.parametrize("field,value", [
    ("recommended_trip_length_hours", 0), ("recommended_trip_length_hours", 73),
    ("recommended_trip_length_hours", 2.5), ("recommended_trip_length_hours", "4"),
    ("recommended_trip_length_hours", True),
    ("recommended_fisherman_count", 0), ("recommended_fisherman_count", 51),
    ("recommended_fisherman_count", -3),
])
def test_trip_length_and_fisherman_count_are_whole_numbers_in_range(field, value):
    assert field in errors_for(**{field: value})


@pytest.mark.parametrize("value", [[], "1", [0], [-1], ["1"], [1.0], [True], None])
def test_at_least_one_valid_fish_id_is_required(value):
    assert "fish_ids" in errors_for(fish_ids=value)


@pytest.mark.parametrize("value", ["3", [0], ["a"], [True]])
def test_badge_ids_when_sent_must_be_valid_ids(value):
    assert "badge_ids" in errors_for(badge_ids=value)


def test_all_errors_are_reported_at_once():
    errors = errors_for(name="", latitude=200, fish_ids=[])

    assert set(errors) == {"name", "latitude", "fish_ids"}


# --- list filters (query string) -----------------------------------------------------

def parse(**params):
    return parse_location_filters(MultiDict(params))


def test_no_filters_is_valid():
    clean, errors = parse()

    assert errors == {}
    assert "bbox" not in clean
    assert clean["search"] is None
    assert clean["water_type"] == clean["difficulty"] == clean["fish"] == clean["badge"] == []


def test_bbox_is_min_lon_min_lat_max_lon_max_lat():
    clean, errors = parse(bbox="19.5,44.5,21,45.2")

    assert errors == {}
    assert clean["bbox"] == (19.5, 44.5, 21.0, 45.2)


@pytest.mark.parametrize("bbox", [
    "", "19.5,44.5,21", "19.5,44.5,21,45.2,1", "a,b,c,d",
    "21,44.5,19.5,45.2",      # min lon > max lon
    "19.5,45.2,21,44.5",      # min lat > max lat
    "-181,44,21,45", "19,44,181,45", "19,-91,21,45", "19,44,21,91",
    "nan,44,21,45", "19,44,inf,45",
])
def test_malformed_or_out_of_range_bbox_is_an_error(bbox):
    assert "bbox" in parse(bbox=bbox)[1]


def test_search_is_trimmed_and_empty_search_means_no_search():
    assert parse(search="  šaran ")[0]["search"] == "šaran"
    assert parse(search="   ")[0]["search"] is None


def test_search_is_limited_to_100_characters():
    assert "search" not in parse(search="x" * 100)[1]
    assert "search" in parse(search="x" * 101)[1]


def test_filters_may_repeat():
    args = MultiDict([("water_type", "river"), ("water_type", "lake"), ("difficulty", "advanced"),
                      ("fish", "1"), ("fish", "4"), ("badge", "free"), ("badge", "kid_friendly"), ("badge", "free")])

    clean, errors = parse_location_filters(args)

    assert errors == {}
    assert clean["water_type"] == [WaterType.RIVER, WaterType.LAKE]
    assert clean["difficulty"] == [Difficulty.ADVANCED]
    assert clean["fish"] == [1, 4]
    assert clean["badge"] == ["free", "kid_friendly"]


@pytest.mark.parametrize("field,value", [
    ("water_type", "ocean"), ("water_type", ""), ("difficulty", "easy"),
    ("fish", "abc"), ("fish", "0"), ("fish", "-1"), ("fish", "²"),
    ("badge", "2"), ("badge", "Free"), ("badge", "night-fishing"), ("badge", ""), ("badge", "free\n"),
])
def test_unknown_filter_values_are_errors(field, value):
    assert field in parse(**{field: value})[1]


# --- input the database can't store (must be a 400, never a crash) -------------------

NUL = "a\x00b"
LONE_SURROGATE = "a" + chr(0xD800) + "b"   # what JSON "\ud800" decodes to; not encodable as UTF-8
ID_MAX = 2**31 - 1                         # Postgres INTEGER, the type of every id column


@pytest.mark.parametrize("field", ["name", "gear_and_baits", "technique"])
@pytest.mark.parametrize("value", [NUL, LONE_SURROGATE])
def test_text_the_database_cannot_store_is_an_error(field, value):
    assert field in errors_for(**{field: value})


def test_ids_up_to_the_integer_column_limit_are_accepted():
    assert errors_for(fish_ids=[ID_MAX], badge_ids=[ID_MAX]) == {}


@pytest.mark.parametrize("field", ["fish_ids", "badge_ids"])
@pytest.mark.parametrize("value", [ID_MAX + 1, 10**30])
def test_ids_beyond_the_integer_column_limit_are_errors(field, value):
    assert field in errors_for(**{field: [value]})


@pytest.mark.parametrize("value", [NUL, LONE_SURROGATE])
def test_search_the_database_cannot_store_is_an_error(value):
    assert "search" in parse(search=value)[1]


def test_fish_filter_ids_are_limited_to_the_integer_column():
    assert "fish" not in parse(fish=str(ID_MAX))[1]
    assert "fish" in parse(fish=str(ID_MAX + 1))[1]
    # int() refuses strings over 4300 digits (Python 3.11+): must be a 400, not a ValueError
    assert "fish" in parse(fish="9" * 5000)[1]
