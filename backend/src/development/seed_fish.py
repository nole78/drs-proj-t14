from sqlalchemy import func

from models import Fish
from persistence import db

# Fixed list (decision 2026-12-21): authors pick from it, they can't add new species.
# Also used by the catch log and the admin report ("most caught species").
FISH = [
    # freshwater
    "Šaran", "Som", "Smuđ", "Štuka", "Deverika", "Babuška", "Klen", "Mrena", "Bucov",
    "Amur", "Tolstolobik", "Kečiga", "Potočna pastrmka", "Grgeč", "Linjak", "Crvenperka",
    "Bodorka", "Mladica",
    # sea (sea is a valid water type)
    "Brancin", "Orada", "Lubin",
]


def seed():
    # Rerun-safe: names are unique case-insensitively, existing ones are skipped
    added = 0
    for name in FISH:
        exists = db.session.scalar(db.select(Fish.id).where(func.lower(Fish.name) == name.lower()))
        if not exists:
            db.session.add(Fish(name=name))
            added += 1
    db.session.commit()
    print(f"[seed] fish: {added} added")
