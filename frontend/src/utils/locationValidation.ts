// Same rules and messages as backend/src/services/location_validation.py, so most mistakes show
// before the request. The backend still checks everything; its field errors are shown the same way.

export const NAME_MAX = 100
export const TEXT_MAX = 5000
export const TRIP_HOURS_MIN = 1
export const TRIP_HOURS_MAX = 72
export const FISHERMEN_MIN = 1
export const FISHERMEN_MAX = 50
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const REQUIRED = 'Obavezno polje'

// The form keeps numbers as typed text, so an empty field stays empty instead of turning into 0
export type LocationFormValues = {
  name: string
  latitude: string
  longitude: string
  water_type: string
  recommended_seasons: string[]
  recommended_times_of_day: string[]
  recommended_trip_length_hours: string
  difficulty: string
  recommended_fisherman_count: string
  gear_and_baits: string
  technique: string
  fish_ids: number[]
  badge_ids: number[]
}

export type FieldErrors = Partial<Record<keyof LocationFormValues | 'image', string>>

function text(value: string, max: number): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) return REQUIRED
  if (trimmed.length > max) return `Maksimalno ${max} karaktera`
}

function coordinate(value: string, limit: number): string | undefined {
  if (!value.trim()) return REQUIRED
  const number = Number(value)
  if (!Number.isFinite(number) || number < -limit || number > limit) return `Broj od -${limit} do ${limit}`
}

function wholeNumber(value: string, low: number, high: number): string | undefined {
  if (!value.trim()) return REQUIRED
  const number = Number(value)
  if (!Number.isInteger(number) || number < low || number > high) return `Ceo broj od ${low} do ${high}`
}

export function validateLocationForm(values: LocationFormValues): FieldErrors {
  const errors: FieldErrors = {
    name: text(values.name, NAME_MAX),
    latitude: coordinate(values.latitude, 90),
    longitude: coordinate(values.longitude, 180),
    water_type: values.water_type ? undefined : 'Izaberite jednu od ponuđenih vrednosti',
    recommended_seasons: values.recommended_seasons.length ? undefined : 'Izaberite bar jednu vrednost',
    recommended_times_of_day: values.recommended_times_of_day.length ? undefined : 'Izaberite bar jednu vrednost',
    recommended_trip_length_hours: wholeNumber(values.recommended_trip_length_hours, TRIP_HOURS_MIN, TRIP_HOURS_MAX),
    difficulty: values.difficulty ? undefined : 'Izaberite jednu od ponuđenih vrednosti',
    recommended_fisherman_count: wholeNumber(values.recommended_fisherman_count, FISHERMEN_MIN, FISHERMEN_MAX),
    gear_and_baits: text(values.gear_and_baits, TEXT_MAX),
    technique: text(values.technique, TEXT_MAX),
    fish_ids: values.fish_ids.length ? undefined : 'Izaberite bar jednu vrednost',
  }
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as FieldErrors
}

// Checked before upload: an oversized body often reaches the browser as a network error
// instead of the backend's 413 JSON, so the size is checked here first
export function validateImage(file: File): string | undefined {
  if (!IMAGE_TYPES.includes(file.type)) return 'Dozvoljeni su JPEG, PNG i WebP'
  if (file.size > IMAGE_MAX_BYTES) return 'Fajl je veći od 10 MB'
}
