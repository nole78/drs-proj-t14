from models import Fish
from persistence import db, serbian_order


def list_fish() -> list[Fish]:
    # Fixed seeded list, sorted by the Serbian alphabet
    return list(db.session.scalars(db.select(Fish).order_by(serbian_order(Fish.name))))
