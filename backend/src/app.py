from flask import Flask
from flask_cors import CORS
from config import Config
from controllers import health_bp, auth_bp, fish_bp, badges_bp, locations_bp, location_ratings_bp, location_favorites_bp, images_bp
from development import seed
from persistence import db
from flask_migrate import Migrate
from middlewares import jwt

from services import start_health_service


# Create app
def create_app(config=Config):
    app = Flask(__name__)
    app.config.from_object(config)
    CORS(app, origins=[app.config["FRONTEND_URL"]])

    # Add database
    db.init_app(app)
    Migrate(app, db)

    # JWT authentication
    jwt.init_app(app)

    # Register controllers
    app.register_blueprint(auth_bp)
    app.register_blueprint(health_bp)
    app.register_blueprint(fish_bp)
    app.register_blueprint(badges_bp)
    app.register_blueprint(locations_bp)
    app.register_blueprint(location_ratings_bp)
    app.register_blueprint(location_favorites_bp)
    app.register_blueprint(images_bp)
    app.cli.add_command(seed)

    # Route for checking if backend is running properly
    @app.route("/")
    def main():
        return "Backend running!"

    return app

def run():
    app = create_app()
    start_health_service(app)
    app.run()

if __name__ == "__main__":
    run()