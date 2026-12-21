from models import Badge
from persistence import db

# code = stable identifier for the client (icons, filters), name/description = shown to users
# The first four are the spec's examples; "parking" shows a new tag needs no code change.
BADGES = [
    ("night_fishing", "Noćni ribolov", "Ribolov je moguć i noću."),
    ("free", "Besplatno", "Za ribolov na ovoj lokaciji ne plaća se ulaz."),
    ("kid_friendly", "Pogodno za decu", "Bezbedan pristup vodi, pogodno za porodice."),
    ("permit_required", "Potrebna dozvola", "Potrebna je važeća ribolovna dozvola."),
    ("parking", "Parking", "Parking je u blizini lokacije."),
]


def seed():
    # Rerun-safe: badges whose code already exists are skipped
    added = 0
    for code, name, description in BADGES:
        exists = db.session.scalar(db.select(Badge.id).where(Badge.code == code))
        if not exists:
            db.session.add(Badge(code=code, name=name, description=description))
            added += 1
    db.session.commit()
    print(f"[seed] badges: {added} added")
