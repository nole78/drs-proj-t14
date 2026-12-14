from models.user import User, UserRole, Gender
from persistence.db import db
from werkzeug.security import generate_password_hash
from app import app
from datetime import datetime

# For db to work seed needs to be a part of flask app
# Apply seed through terminal: "uv run flask --app src/development/seed.py seed"
@app.cli.command("seed")
def seed():
    # Creating one of each role of users
    admin = User(email="admin@example.com",
                 name="admin",
                 surname="admin",
                 gender=Gender.MALE,
                 date_of_birth=datetime.fromisoformat("2004-04-23"),
                 role = UserRole.ADMIN,
                 password_hash=generate_password_hash("admin1234"))

    fisherman = User(email="fisherman@example.com",
                     name="fisherman",
                     surname="fisherman",
                     gender=Gender.MALE,
                     date_of_birth=datetime.fromisoformat("2004-07-04"),
                     role = UserRole.FISHERMAN,
                     password_hash=generate_password_hash("fisherman1234"))

    author = User(email="author@example.com",
                  name="author",
                  surname="author",
                  gender=Gender.FEMALE,
                  date_of_birth=datetime.fromisoformat("2004-11-24"),
                  role = UserRole.AUTHOR,
                  password_hash=generate_password_hash("author1234"))

    # Adding seed users to database
    db.session.add(admin)
    db.session.add(fisherman)
    db.session.add(author)
    db.session.commit()