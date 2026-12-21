"""The popular-locations list, cached in Redis (spec: "keširanje liste najpopularnijih lokacija").

Ranking: Bayesian average. Every location starts with CONFIDENCE imaginary ratings equal to the
site average, and its real ratings pull the score away from there:

    score = (CONFIDENCE * site_average + sum of ratings) / (CONFIDENCE + number of ratings)

So one 5-star rating doesn't beat forty ratings averaging 4.8, as it would with a plain average.
Ties go to the location with more favorites. Locations without ratings are left out.

Caching: cache-aside. A read returns the cached list or computes it and stores it for
POPULAR_TTL_SECONDS. Every change that can move the ranking clears it (on_locations_changed in
services/locations.py), so the TTL is only a safety net for a missed or failed delete.
"""
from dataclasses import asdict

from sqlalchemy import func
from sqlalchemy.orm import load_only

from dtos import PopularLocationDTO
from models import FishingLocation, LocationFavorite, LocationRating
from persistence import cache_get, cache_set, db
from services.locations import POPULAR_LOCATIONS_KEY, SUMMARY_FIELDS, active_locations, rounded_average

POPULAR_LIMIT = 10
POPULAR_TTL_SECONDS = 10 * 60
# How many imaginary site-average ratings each location starts with: the bigger, the more
# ratings a location needs before its own average counts
CONFIDENCE = 5


def list_popular_locations() -> list[dict]:
    """The top POPULAR_LIMIT locations, as JSON-ready dicts (what the cache stores)."""
    cached = cache_get(POPULAR_LOCATIONS_KEY)
    if cached is not None:      # an empty list is a valid cached result, hence not "if cached"
        return cached

    popular = [asdict(PopularLocationDTO.from_row(location, rounded_average(average), count, favorites))
               for location, average, count, favorites in db.session.execute(_popular_query()).all()]
    cache_set(POPULAR_LOCATIONS_KEY, popular, POPULAR_TTL_SECONDS)
    return popular


def _popular_query():
    ratings = (db.select(LocationRating.location_id,
                         func.count().label("rating_count"),
                         func.sum(LocationRating.value).label("rating_total"),
                         func.avg(LocationRating.value).label("avg_rating"))
               .group_by(LocationRating.location_id)
               .subquery())
    favorites = (db.select(LocationFavorite.location_id, func.count().label("favorite_count"))
                 .group_by(LocationFavorite.location_id)
                 .subquery())
    # The average of all ratings on active locations; ratings of deleted locations don't count.
    # Not correlated with the outer query, so Postgres computes it once
    site_average = (db.select(func.avg(LocationRating.value))
                    .join(FishingLocation, FishingLocation.id == LocationRating.location_id)
                    .where(FishingLocation.deleted_at.is_(None))
                    .scalar_subquery())

    score = (CONFIDENCE * site_average + ratings.c.rating_total) / (CONFIDENCE + ratings.c.rating_count)
    favorite_count = func.coalesce(favorites.c.favorite_count, 0)
    return (active_locations()
            # Inner join: a location without ratings has no score and is left out
            .join(ratings, ratings.c.location_id == FishingLocation.id)
            .outerjoin(favorites, favorites.c.location_id == FishingLocation.id)
            .add_columns(ratings.c.avg_rating, ratings.c.rating_count, favorite_count)
            .options(load_only(*SUMMARY_FIELDS))
            .order_by(score.desc(), favorite_count.desc(), FishingLocation.id)
            .limit(POPULAR_LIMIT))
