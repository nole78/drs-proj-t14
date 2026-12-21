from dataclasses import dataclass

from dtos.badge_dto import BadgeDTO
from dtos.fish_dto import FishDTO
from models import User
from persistence import image_url


@dataclass
class LocationAuthorDTO:
    id: int
    name: str
    surname: str

    @classmethod
    def from_user(cls, user: User | None) -> "LocationAuthorDTO | None":
        # None when the author's account was deleted (author_id is SET NULL)
        return cls(id=user.id, name=user.name, surname=user.surname) if user else None


@dataclass
class LocationSummaryDTO:
    """One map marker (GET /api/locations) and one favorites card.
    badges are codes only, sorted; the client shows the icon and takes the name from GET /api/badges."""
    id: int
    name: str
    latitude: float
    longitude: float
    water_type: str
    difficulty: str
    avg_rating: float | None
    rating_count: int
    badges: list[str]

    @classmethod
    def from_summary(cls, summary) -> "LocationSummaryDTO":
        location = summary.location
        return cls(id=location.id,
                   name=location.name,
                   latitude=location.latitude,
                   longitude=location.longitude,
                   water_type=location.water_type.value,
                   difficulty=location.difficulty.value,
                   avg_rating=summary.avg_rating,
                   rating_count=summary.rating_count,
                   badges=sorted(badge.code for badge in location.badges))


@dataclass
class PopularLocationDTO:
    """One entry of the popular list (GET /api/locations/popular): a summary card plus favorites."""
    id: int
    name: str
    latitude: float
    longitude: float
    water_type: str
    difficulty: str
    avg_rating: float
    rating_count: int
    favorite_count: int

    @classmethod
    def from_row(cls, location, avg_rating: float, rating_count: int, favorite_count: int) -> "PopularLocationDTO":
        return cls(id=location.id,
                   name=location.name,
                   latitude=location.latitude,
                   longitude=location.longitude,
                   water_type=location.water_type.value,
                   difficulty=location.difficulty.value,
                   avg_rating=avg_rating,
                   rating_count=rating_count,
                   favorite_count=favorite_count)


@dataclass
class LocationDTO:
    """Detail page (GET /api/locations/<id>, also returned by create and update)."""
    id: int
    name: str
    latitude: float
    longitude: float
    water_type: str
    recommended_seasons: list[str]
    recommended_times_of_day: list[str]
    recommended_trip_length_hours: int
    difficulty: str
    recommended_fisherman_count: int
    gear_and_baits: str
    technique: str
    image_url: str | None
    target_fish: list[FishDTO]
    badges: list[BadgeDTO]
    author: LocationAuthorDTO | None
    avg_rating: float | None
    rating_count: int
    favorite_count: int
    # The logged-in viewer's own rating and favorite; null and false without a login
    my_rating: int | None
    is_favorite: bool
    created_at: str

    @classmethod
    def from_details(cls, details) -> "LocationDTO":
        location = details.location
        return cls(id=location.id,
                   name=location.name,
                   latitude=location.latitude,
                   longitude=location.longitude,
                   water_type=location.water_type.value,
                   recommended_seasons=[season.value for season in location.recommended_seasons],
                   recommended_times_of_day=[time.value for time in location.recommended_times_of_day],
                   recommended_trip_length_hours=location.recommended_trip_length_hours,
                   difficulty=location.difficulty.value,
                   recommended_fisherman_count=location.recommended_fisherman_count,
                   gear_and_baits=location.gear_and_baits,
                   technique=location.technique,
                   image_url=image_url(location.image_path),
                   target_fish=[FishDTO.from_fish(fish) for fish in details.target_fish],
                   badges=[BadgeDTO.from_badge(badge) for badge in details.badges],
                   author=LocationAuthorDTO.from_user(location.author),
                   avg_rating=details.avg_rating,
                   rating_count=details.rating_count,
                   favorite_count=details.favorite_count,
                   my_rating=details.my_rating,
                   is_favorite=details.is_favorite,
                   created_at=location.created_at.isoformat())
