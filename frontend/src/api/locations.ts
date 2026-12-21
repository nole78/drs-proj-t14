import type {
  Difficulty,
  LocationDTO,
  LocationListDTO,
  LocationPayloadDTO,
  LocationSummaryDTO,
  PopularLocationDTO,
  WaterType,
} from '../dtos/location'
import { api } from './httpClient'

// [west, south, east, north] in degrees, the order the backend's bbox takes
export type Bbox = [number, number, number, number]

// Filters of the map list. Several values of one field mean "any of them" (water_type, difficulty, fish);
// several badges mean "all of them", as on the backend.
export type LocationFilters = {
  search: string
  water_type: WaterType[]
  difficulty: Difficulty[]
  fish: number[]
  badge: string[]
}

export const NO_FILTERS: LocationFilters = { search: '', water_type: [], difficulty: [], fish: [], badge: [] }

function listQuery(filters: LocationFilters, bbox: Bbox | null): string {
  const params = new URLSearchParams()
  // Rounded so tiny float noise doesn't make a new URL; 4 decimals is about 10 m
  if (bbox) params.set('bbox', bbox.map((value) => value.toFixed(4)).join(','))
  if (filters.search.trim()) params.set('search', filters.search.trim())
  filters.water_type.forEach((value) => params.append('water_type', value))
  filters.difficulty.forEach((value) => params.append('difficulty', value))
  filters.fish.forEach((value) => params.append('fish', String(value)))
  filters.badge.forEach((value) => params.append('badge', value))
  const query = params.toString()
  return query ? `?${query}` : ''
}

export const getLocations = (filters: LocationFilters, bbox: Bbox | null) =>
  api.get<LocationListDTO>(`/api/locations${listQuery(filters, bbox)}`)

export const getPopularLocations = () => api.get<PopularLocationDTO[]>('/api/locations/popular')
export const getLocation = (id: number) => api.get<LocationDTO>(`/api/locations/${id}`)
export const createLocation = (body: LocationPayloadDTO) => api.post<LocationDTO>('/api/locations', body)
export const updateLocation = (id: number, body: LocationPayloadDTO) => api.put<LocationDTO>(`/api/locations/${id}`, body)
export const deleteLocation = (id: number) => api.delete<null>(`/api/locations/${id}`)

// Multipart, field name "image"; JPEG, PNG or WebP up to 10 MB
export function uploadLocationImage(id: number, file: File) {
  const form = new FormData()
  form.append('image', file)
  return api.put<LocationDTO>(`/api/locations/${id}/image`, form)
}

export const deleteLocationImage = (id: number) => api.delete<null>(`/api/locations/${id}/image`)

// Ratings and favorites have their own controllers on the backend, but the same /api/locations URLs
export const rateLocation = (id: number, value: number) => api.put<null>(`/api/locations/${id}/rating`, { value })
export const removeRating = (id: number) => api.delete<null>(`/api/locations/${id}/rating`)
export const addFavorite = (id: number) => api.put<null>(`/api/locations/${id}/favorite`)
export const removeFavorite = (id: number) => api.delete<null>(`/api/locations/${id}/favorite`)
export const getFavorites = () => api.get<LocationSummaryDTO[]>('/api/locations/favorites')
