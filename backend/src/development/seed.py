from flask.cli import with_appcontext, click
from development import seed_users

@click.command("seed")
@with_appcontext
def seed():
    # Add all seeds here
    seed_users.seed()