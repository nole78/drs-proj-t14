# controllers/__init__.py
from controllers.test import test_bp # than from other folders just: from controllers import test_bp
from controllers.health import health_bp
from controllers.auth import auth_bp