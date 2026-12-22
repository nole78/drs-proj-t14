import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { logout as logoutRequest } from '../api/auth'
import type { UserRole } from '../dtos/user'
import { decodeJwt, isExpired } from '../utils/jwt'
import { tokenStorage } from '../utils/tokenStorage'
import { SessionContext, type Session } from './SessionContext'

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const token = useSyncExternalStore(tokenStorage.subscribe, tokenStorage.get)

  const claims = useMemo(() => {
    const payload = token ? decodeJwt(token) : null
    return payload && !isExpired(payload) ? payload : null
  }, [token])

  const login = useCallback(
    (newToken: string) => {
      tokenStorage.set(newToken)
      // Cached data was loaded as a visitor or as another user (my rating, favorites)
      queryClient.clear()
    },
    [queryClient],
  )

  const logout = useCallback(() => {
    // The request reads the token right now, so it can be cleared below without waiting.
    // If the server can't be reached the user is still logged out locally.
    logoutRequest().catch(() => {})
    tokenStorage.clear()
    // Cached data belongs to the user who logged out
    queryClient.clear()
  }, [queryClient])

  const session = useMemo<Session>(
    () => ({
      token: claims ? token : null,
      claims,
      isAuthenticated: claims !== null,
      hasRole: (roles: UserRole[]) => claims !== null && roles.includes(claims.role),
      login,
      logout,
    }),
    [token, claims, login, logout],
  )

  return <SessionContext value={session}>{children}</SessionContext>
}
