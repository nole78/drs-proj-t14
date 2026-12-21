from models import Badge
from persistence import db, serbian_order


def list_badges() -> list[Badge]:
    # Fixed seeded list, sorted by the Serbian alphabet
    return list(db.session.scalars(db.select(Badge).order_by(serbian_order(Badge.name))))
