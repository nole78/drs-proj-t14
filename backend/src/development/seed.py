from flask.cli import with_appcontext, click
from development import (seed_users, seed_demo_users, seed_fish, seed_badges,
                         seed_locations, seed_ratings_favorites)

@click.command("seed")
@with_appcontext
def seed():
    # Add all seeds here
    # Order matters: users -> fish/badges -> locations -> ratings/favorites
    seed_users.seed()
    seed_demo_users.seed()
    seed_fish.seed()
    seed_badges.seed()
    if seed_locations.seed():
        seed_ratings_favorites.seed()
