"""JSON values in Redis for results that are expensive to compute.

A cache is only a copy: the database stays the source of truth. So these helpers never raise
when Redis is down or slow to answer. A failed read is a miss (the caller computes from the
database), a failed write or delete is logged and the TTL cleans up.
"""
import json

from flask import current_app
from redis.exceptions import RedisError

from persistence.redis_client import redis_client


def cache_get(key: str):
    """The cached value, or None on a miss or when Redis can't be reached."""
    try:
        raw = redis_client.get(key)
    except RedisError:
        current_app.logger.warning("Redis read failed for %s; computing from the database", key, exc_info=True)
        return None
    return json.loads(raw) if raw is not None else None


def cache_set(key: str, value, ttl_seconds: int) -> None:
    """Stores a JSON-serializable value that expires after ttl_seconds."""
    try:
        redis_client.set(key, json.dumps(value), ex=ttl_seconds)
    except RedisError:
        current_app.logger.warning("Redis write failed for %s", key, exc_info=True)


def cache_delete(*keys: str) -> None:
    """Removes cached values after the data behind them changed. Call it after the commit:
    deleting first would let a reader cache the old data again before the commit lands."""
    try:
        redis_client.delete(*keys)
    except RedisError:
        current_app.logger.warning("Redis delete failed for %s; the value expires with its TTL", keys, exc_info=True)
