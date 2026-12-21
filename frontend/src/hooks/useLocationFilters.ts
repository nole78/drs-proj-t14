import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import type { LocationFilters } from '../api/locations'
import { Difficulty, WaterType } from '../dtos/location'

const WATER_TYPES = new Set<string>(Object.values(WaterType))
const DIFFICULTIES = new Set<string>(Object.values(Difficulty))

// The map's filters live in the address (?water_type=lake&fish=3), with the same names the backend
// uses: a reload or a shared link shows the same map, and Back undoes a filter.
// Unknown values are dropped instead of being sent to the backend for a 400.
export function useLocationFilters(): [LocationFilters, (next: LocationFilters) => void] {
  const [params, setParams] = useSearchParams()

  const filters = useMemo<LocationFilters>(
    () => ({
      search: params.get('search') ?? '',
      water_type: params.getAll('water_type').filter((value) => WATER_TYPES.has(value)) as WaterType[],
      difficulty: params.getAll('difficulty').filter((value) => DIFFICULTIES.has(value)) as Difficulty[],
      fish: params.getAll('fish').map(Number).filter((value) => Number.isInteger(value) && value > 0),
      badge: params.getAll('badge').filter((value) => /^[a-z][a-z0-9_]*$/.test(value)),
    }),
    [params],
  )

  const setFilters = useCallback(
    (next: LocationFilters) => {
      const query = new URLSearchParams()
      if (next.search) query.set('search', next.search)
      next.water_type.forEach((value) => query.append('water_type', value))
      next.difficulty.forEach((value) => query.append('difficulty', value))
      next.fish.forEach((value) => query.append('fish', String(value)))
      next.badge.forEach((value) => query.append('badge', value))
      // Typing in the search box replaces the entry instead of adding one per letter
      setParams(query, { replace: true })
    },
    [setParams],
  )

  return [filters, setFilters]
}
