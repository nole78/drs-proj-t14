from flask import Blueprint

from dtos import FishDTO
from services import list_fish

fish_bp = Blueprint("fish", __name__, url_prefix="/api/fish")

# Public: the list is needed by the location form and the map filters
# "" (not "/") so the URL is exactly /api/fish, without a redirect to /api/fish/
@fish_bp.get("")
def get_fish():
    return {"data": [FishDTO.from_fish(fish) for fish in list_fish()]}
