import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './httpClient'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data is considered fresh for 30 s, so switching pages does not refetch it
      staleTime: 30_000,
      // Retrying a 4xx (bad request, unauthorized, not found) gives the same answer
      retry: (failureCount, error) =>
        error instanceof ApiError && error.status < 500 ? false : failureCount < 2,
    },
  },
})
