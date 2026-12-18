import { useQuery } from '@tanstack/react-query'
import { getHealth } from '../api/health'

export const healthKeys = {
  all: ['health'] as const,
}

export function useHealth() {
  return useQuery({
    queryKey: healthKeys.all,
    queryFn: getHealth,
    // Matches the backend health check, which refreshes in the background
    refetchInterval: 10_000,
  })
}
