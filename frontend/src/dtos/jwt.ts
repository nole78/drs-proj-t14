import type { UserRole } from './user'

// Payload of the access token issued by the backend (flask-jwt-extended).
// The backend adds `role` through additional_claims; the rest is set by the library.
// See docs/decisions.md (2026-12-18 — Sadržaj JWT tokena).
export type JwtPayload = {
  sub: string // user id, flask-jwt-extended requires a string
  role: UserRole
  jti: string // token id, used for the Redis blacklist on logout
  exp: number // expiry, seconds since epoch
  iat: number // issued at, seconds since epoch
  type: 'access'
}
