import { useQuery } from '@tanstack/react-query'
import { getFish } from '../api/fish'

export const fishKeys = {
  all: ['fish'] as const,
}

// The fish list changes only through the seed, so one load per visit is enough
export function useFish() {
  return useQuery({ queryKey: fishKeys.all, queryFn: getFish, staleTime: Infinity })
}
