import { useMutation, useQueryClient } from '@tanstack/react-query'
import { rateLocation, removeRating } from '../api/locations'
import { locationKeys } from './useLocations'

// A rating changes the average on the detail page, the map pins and the popular list
export function useRateLocation(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: number) => rateLocation(id, value),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: locationKeys.all }),
  })
}

export function useRemoveRating(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => removeRating(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: locationKeys.all }),
  })
}
