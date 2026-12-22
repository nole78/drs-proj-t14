import { useAuthorRoleSync, useVerificationRequestEvents } from '../../hooks/useVerificationRequests'

// Mounted once in main.tsx, inside SocketProvider: the live updates and the swap to the author
// token work on every page, also on the map, which has no navbar. Renders nothing.
export function VerificationEvents() {
  useVerificationRequestEvents()
  useAuthorRoleSync()
  return null
}
