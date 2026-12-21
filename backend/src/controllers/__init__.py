# controllers/__init__.py
from controllers.health import health_bp
from controllers.auth import auth_bp
from controllers.verification_requests import verification_request_bp
from controllers import socket_events
from controllers.fish import fish_bp
from controllers.badges import badges_bp
from controllers.locations import locations_bp
from controllers.location_ratings import location_ratings_bp
from controllers.location_favorites import location_favorites_bp
from controllers.images import images_bp
