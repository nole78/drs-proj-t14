# models/__init__.py
from models.soft_delete import SoftDeleteMixin
from models.user import User, Gender, UserRole # than in other folders just: from models import User
from models.fishing_locations import FishingLocation, WaterType, Season, TimeOfDay, Difficulty
from models.fish import Fish
from models.badge import Badge
from models.verification_request import VerificationRequest
from models.location_badges import location_badges
from models.location_target_fish import location_target_fish
from models.location_rating import LocationRating
from models.location_favorite import LocationFavorite
from models.location_comment import LocationComment
from models.catch import Catch
