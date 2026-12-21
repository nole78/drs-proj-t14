# persistence/__init__.py
from persistence.db import db # than from other folders just: from persistence import db
from persistence.redis_client import redis_client
from persistence.collation import serbian_order
from persistence.search import contains_text
