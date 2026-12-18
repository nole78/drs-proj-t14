import { useQuery } from '@tanstack/react-query'
import { getTestUsers } from '../api/test'

// TEMPORARY: backend connectivity test, remove together with /api/test (see docs/decisions.md)
export const testUserKeys = {
  all: ['test-users'] as const,
}

export function useTestUsers() {
  return useQuery({ queryKey: testUserKeys.all, queryFn: getTestUsers })
}
