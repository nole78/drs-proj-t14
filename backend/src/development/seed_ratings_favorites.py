import random

from models import FishingLocation, User, UserRole, LocationRating, LocationFavorite
from persistence import db


def seed():
    # Called only right after locations were seeded into an empty table (see seed.py).
    # Fixed random seed: every teammate gets exactly the same demo data.
    rng = random.Random(42)
    users = list(db.session.scalars(db.select(User).where(User.role != UserRole.ADMIN).order_by(User.id)))
    locations = list(db.session.scalars(db.select(FishingLocation).order_by(FishingLocation.id)))

    ratings = favorites = 0
    for location in locations:
        # Authors don't rate their own locations (same rule the service will enforce)
        others = [u for u in users if u.id != location.author_id]
        # Each location gets its own "quality", so averages differ and the popular list is meaningful
        quality = rng.uniform(2.5, 4.8)
        for user in rng.sample(others, k=rng.randint(2, len(others))):
            value = max(1, min(5, round(rng.gauss(quality, 0.8))))
            db.session.add(LocationRating(location=location, user=user, value=value))
            ratings += 1
        for user in rng.sample(others, k=rng.randint(0, len(others) // 2)):
            db.session.add(LocationFavorite(location=location, user=user))
            favorites += 1
    db.session.commit()
    print(f"[seed] ratings: {ratings} added, favorites: {favorites} added")
