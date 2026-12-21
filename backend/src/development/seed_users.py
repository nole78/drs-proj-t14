from models.user import User, UserRole, Gender
from sqlalchemy import func
from persistence import db
from werkzeug.security import generate_password_hash
from datetime import date

# For db to work seed needs to be a part of flask app
# Apply seed through terminal: "uv run flask --app src/app.py seed"
def seed():
    # Creating one of each role of users
    admin = User(email="admin@example.com",
                 name="admin",
                 surname="admin",
                 gender=Gender.MALE,
                 date_of_birth=date.fromisoformat("2004-04-23"),
                 role = UserRole.ADMIN,
                 password_hash=generate_password_hash("admin1234"))

    fisherman = User(email="fisherman@example.com",
                     name="fisherman",
                     surname="fisherman",
                     gender=Gender.MALE,
                     date_of_birth=date.fromisoformat("2004-07-04"),
                     role = UserRole.FISHERMAN,
                     password_hash=generate_password_hash("fisherman1234"))

    author = User(email="author@example.com",
                  name="author",
                  surname="author",
                  gender=Gender.FEMALE,
                  date_of_birth=date.fromisoformat("2004-11-24"),
                  role = UserRole.AUTHOR,
                  password_hash=generate_password_hash("author1234"))

    # Adding seed users to database
    # Rerun-safe: users whose email already exists are skipped, so `seed` can run again
    # on a database that was seeded before (and still add the other seeds)
    added = 0
    for user in (admin, fisherman, author):
        exists = db.session.scalar(db.select(User.id).where(func.lower(User.email) == user.email))
        if not exists:
            db.session.add(user)
            added += 1
    db.session.commit()
    print(f"[seed] users: {added} added")