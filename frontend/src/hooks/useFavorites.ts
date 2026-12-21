import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addFavorite, getFavorites, removeFavorite } from '../api/locations'
import { locationKeys } from './useLocations'

export function useFavorites() {
  return useQuery({ queryKey: locationKeys.favorites, queryFn: getFavorites })
}

// favorite true adds, false removes. Both are safe to repeat, so a double click can't fail.
// A favorite changes the detail page, the favorites list and the popular list (its tie-break).
export function useSetFavorite(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (favorite: boolean) => (favorite ? addFavorite(id) : removeFavorite(id)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: locationKeys.all }),
  })
}
