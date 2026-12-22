import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createLocation,
  deleteLocation,
  deleteLocationImage,
  getLocation,
  getLocations,
  getPopularLocations,
  updateLocation,
  uploadLocationImage,
  type Bbox,
  type LocationFilters,
} from '../api/locations'
import type { LocationPayloadDTO } from '../dtos/location'

// Cache keys of the locations resource. Everything starts with ['locations'], so invalidating
// locationKeys.all refreshes the map, the popular list, the favorites and every detail page.
export const locationKeys = {
  all: ['locations'] as const,
  list: (filters: LocationFilters, bbox: Bbox | null) => ['locations', 'list', filters, bbox] as const,
  popular: ['locations', 'popular'] as const,
  favorites: ['locations', 'favorites'] as const,
  detail: (id: number) => ['locations', 'detail', id] as const,
}

// Pins for the map. bbox null searches everywhere (used while the search box has text).
// While a new area loads, the previous pins stay on the map instead of blinking out.
export function useLocationList(filters: LocationFilters, bbox: Bbox | null, enabled = true) {
  return useQuery({
    queryKey: locationKeys.list(filters, bbox),
    queryFn: () => getLocations(filters, bbox),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function usePopularLocations() {
  return useQuery({ queryKey: locationKeys.popular, queryFn: getPopularLocations })
}

// Also used by the map's hover card: the detail it loads is already cached when the page opens
export function useLocation(id: number | null) {
  return useQuery({
    queryKey: locationKeys.detail(id ?? 0),
    queryFn: () => getLocation(id!),
    enabled: id !== null,
  })
}

// Every change to a location can move it on the map, in the popular list and in favorites
function useInvalidateLocations() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: locationKeys.all })
}

export function useCreateLocation() {
  const invalidate = useInvalidateLocations()
  return useMutation({ mutationFn: createLocation, onSuccess: invalidate })
}

export function useUpdateLocation(id: number) {
  const invalidate = useInvalidateLocations()
  return useMutation({ mutationFn: (body: LocationPayloadDTO) => updateLocation(id, body), onSuccess: invalidate })
}

export function useDeleteLocation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteLocation,
    // Everything but the deleted location's own page: that page is still on screen until the
    // redirect, and refetching it would flash the 404 page. It is dropped by useForgetLocation
    // once the page is gone.
    onSuccess: (_data, id) =>
      queryClient.invalidateQueries({
        queryKey: locationKeys.all,
        predicate: (query) => !isDetailOf(query.queryKey, id),
      }),
  })
}

// Drops a deleted location's page from the cache, so Back to it asks the backend (404) instead
// of showing it. Call it after leaving that page, or its query would refetch at once.
export function useForgetLocation() {
  const queryClient = useQueryClient()
  return (id: number) => queryClient.removeQueries({ queryKey: locationKeys.detail(id) })
}

function isDetailOf(queryKey: readonly unknown[], id: number) {
  const [, kind, keyId] = queryKey
  return kind === 'detail' && keyId === id
}

export function useUploadLocationImage() {
  const invalidate = useInvalidateLocations()
  return useMutation({
    mutationFn: ({ id, file }: { id: number; file: File }) => uploadLocationImage(id, file),
    onSuccess: invalidate,
  })
}

export function useDeleteLocationImage() {
  const invalidate = useInvalidateLocations()
  return useMutation({ mutationFn: deleteLocationImage, onSuccess: invalidate })
}
