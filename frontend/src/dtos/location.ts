import type { BadgeDTO } from './badge'
import type { FishDTO } from './fish'

// Must match the enums in backend/src/models/fishing_locations.py (enum values)
export const WaterType = {
  RIVER: 'river',
  LAKE: 'lake',
  CANAL: 'canal',
  SEA: 'sea',
  GRAVEL_PIT: 'gravel_pit',
} as const
export type WaterType = (typeof WaterType)[keyof typeof WaterType]

export const Difficulty = {
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
} as const
export type Difficulty = (typeof Difficulty)[keyof typeof Difficulty]

export const Season = {
  SPRING: 'spring',
  SUMMER: 'summer',
  AUTUMN: 'autumn',
  WINTER: 'winter',
} as const
export type Season = (typeof Season)[keyof typeof Season]

export const TimeOfDay = {
  MORNING: 'morning',
  AFTERNOON: 'afternoon',
  EVENING: 'evening',
  NIGHT: 'night',
} as const
export type TimeOfDay = (typeof TimeOfDay)[keyof typeof TimeOfDay]

// Must match LocationSummaryDTO in backend/src/dtos/location_dto.py: one map pin or favorites card
export type LocationSummaryDTO = {
  id: number
  name: string
  latitude: number
  longitude: number
  water_type: WaterType
  difficulty: Difficulty
  avg_rating: number | null
  rating_count: number
  // Badge codes, sorted; names come from GET /api/badges
  badges: string[]
}

// GET /api/locations: at most 500 pins; truncated means there were more (zoom in or filter)
export type LocationListDTO = {
  items: LocationSummaryDTO[]
  truncated: boolean
}

// Must match PopularLocationDTO: GET /api/locations/popular (top 10, only rated locations)
export type PopularLocationDTO = Omit<LocationSummaryDTO, 'badges' | 'avg_rating'> & {
  avg_rating: number
  favorite_count: number
}

export type LocationAuthorDTO = {
  id: number
  name: string
  surname: string
}

// Must match LocationDTO: the detail page (GET /api/locations/<id>, also returned by create and update)
export type LocationDTO = {
  id: number
  name: string
  latitude: number
  longitude: number
  water_type: WaterType
  recommended_seasons: Season[]
  recommended_times_of_day: TimeOfDay[]
  recommended_trip_length_hours: number
  difficulty: Difficulty
  recommended_fisherman_count: number
  gear_and_baits: string
  technique: string
  image_url: string | null
  target_fish: FishDTO[]
  badges: BadgeDTO[]
  // null when the author's account was deleted
  author: LocationAuthorDTO | null
  avg_rating: number | null
  rating_count: number
  favorite_count: number
  // The logged-in viewer's own rating and favorite; null and false without a login
  my_rating: number | null
  is_favorite: boolean
  created_at: string
}

// Body of POST and PUT /api/locations (backend/src/services/location_validation.py)
export type LocationPayloadDTO = {
  name: string
  latitude: number
  longitude: number
  water_type: WaterType
  recommended_seasons: Season[]
  recommended_times_of_day: TimeOfDay[]
  recommended_trip_length_hours: number
  difficulty: Difficulty
  recommended_fisherman_count: number
  gear_and_baits: string
  technique: string
  fish_ids: number[]
  badge_ids: number[]
}
