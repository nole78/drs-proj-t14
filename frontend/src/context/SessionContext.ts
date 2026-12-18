import { createContext } from 'react'
import type { JwtPayload } from '../dtos/jwt'
import type { UserRole } from '../dtos/user'

export type Session = {
  token: string | null
  claims: JwtPayload | null // null when not logged in or the token is expired
  isAuthenticated: boolean
  hasRole: (roles: UserRole[]) => boolean
  login: (token: string) => void
  logout: () => void
}

// Read it through hooks/useSession.ts, not directly
export const SessionContext = createContext<Session | null>(null)
