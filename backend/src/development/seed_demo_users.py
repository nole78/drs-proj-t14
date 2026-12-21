from datetime import date
from sqlalchemy import func
from werkzeug.security import generate_password_hash

from models import User, UserRole, Gender
from persistence import db

# Extra authors and fishermen so ratings, favorites and "top authors" have realistic data.
# Same passwords as in seed_users: author1234 / fisherman1234
# (name, surname, email, role, gender, date of birth, city)
DEMO_USERS = [
    ("Marko", "Petrović", "marko.petrovic@example.com", UserRole.AUTHOR, Gender.MALE, "1988-03-14", "Novi Sad"),
    ("Jelena", "Jovanović", "jelena.jovanovic@example.com", UserRole.AUTHOR, Gender.FEMALE, "1992-07-02", "Beograd"),
    ("Nikola", "Ilić", "nikola.ilic@example.com", UserRole.AUTHOR, Gender.MALE, "1979-11-23", "Smederevo"),
    ("Milica", "Stanković", "milica.stankovic@example.com", UserRole.AUTHOR, Gender.FEMALE, "1995-01-30", "Kraljevo"),
    ("Stefan", "Marković", "stefan.markovic@example.com", UserRole.AUTHOR, Gender.MALE, "1985-05-09", "Subotica"),
    ("Luka", "Nikolić", "luka.nikolic@example.com", UserRole.FISHERMAN, Gender.MALE, "2000-09-17", "Zrenjanin"),
    ("Ana", "Đorđević", "ana.djordjevic@example.com", UserRole.FISHERMAN, Gender.FEMALE, "1998-12-05", "Niš"),
    ("Petar", "Pavlović", "petar.pavlovic@example.com", UserRole.FISHERMAN, Gender.MALE, "1990-04-21", "Kragujevac"),
    ("Ivana", "Popović", "ivana.popovic@example.com", UserRole.FISHERMAN, Gender.FEMALE, "2001-06-11", "Čačak"),
    ("Miloš", "Savić", "milos.savic@example.com", UserRole.FISHERMAN, Gender.MALE, "1983-08-28", "Pančevo"),
]

PASSWORDS = {UserRole.AUTHOR: "author1234", UserRole.FISHERMAN: "fisherman1234"}


def seed():
    # Rerun-safe: users whose email already exists are skipped
    added = 0
    for name, surname, email, role, gender, born, city in DEMO_USERS:
        exists = db.session.scalar(db.select(User.id).where(func.lower(User.email) == email))
        if exists:
            continue
        db.session.add(User(name=name, surname=surname, email=email, role=role, gender=gender,
                            date_of_birth=date.fromisoformat(born),
                            state="Srbija", street=f"Glavna ulica ({city})", street_number=str(10 + added),
                            password_hash=generate_password_hash(PASSWORDS[role])))
        added += 1
    db.session.commit()
    print(f"[seed] demo users: {added} added")
