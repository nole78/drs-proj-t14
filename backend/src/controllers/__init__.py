# controllers/__init__.py
from controllers.health import health_bp
from controllers.auth import auth_bp
from controllers.verification_requests import verification_request_bp
from controllers import socket_events