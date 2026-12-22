import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import type { LocationFilters } from '../api/locations'
import { Difficulty, WaterType } from '../dtos/location'

const WATER_TYPES = new Set<string>(Object.values(WaterType))
const DIFFICULTIES = new Set<string>(Object.values(Difficulty))

// The map's filters live in the address (?water_type=lake&fish=3), with the same names the backend
// uses: a reload or a shared link shows the same map, and Back undoes a filter.
// Unknown values are dropped instead of being sent to the backend for a 400.
export type SetFilters = (next: LocationFilters, options?: { replace?: boolean }) => void

export function useLocationFilters(): [LocationFilters, SetFilters] {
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

  const setFilters = useCallback<SetFilters>(
    (next, { replace = false } = {}) => {
      const query = new URLSearchParams()
      if (next.search) query.set('search', next.search)
      next.water_type.forEach((value) => query.append('water_type', value))
      next.difficulty.forEach((value) => query.append('difficulty', value))
      next.fish.forEach((value) => query.append('fish', String(value)))
      next.badge.forEach((value) => query.append('badge', value))
      // Each filter change is a history entry, so Back undoes it. replace is for changes that
      // shouldn't pile up entries, like each letter typed into a search that is already running.
      setParams(query, { replace })
    },
    [setParams],
  )

  return [filters, setFilters]
}
