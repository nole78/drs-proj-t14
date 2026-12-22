import { UserRole } from '../../dtos/user'
import { useSession } from '../../hooks/useSession'
import { useVerificationRequestEvents } from '../../hooks/useVerificationRequests'
import { RequestAuthorButton } from './RequestAuthorButton'
import { VerificationInbox } from './VerificationInbox'

// The author-request controls of the navbar, for every logged-in user: the plus (fishermen only)
// and the envelope. It also listens for the live events, so it belongs in every navbar.
export function VerificationNav() {
  const { claims } = useSession()
  useVerificationRequestEvents()

  if (!claims) return null

  return (
    <div className="flex items-center gap-1.5">
      {/* Once approved the new token says author, so the plus goes away and the envelope stays */}
      {claims.role === UserRole.FISHERMAN && <RequestAuthorButton />}
      {/* A different user starts with a fresh panel and their own "seen" state */}
      <VerificationInbox key={claims.sub} />
    </div>
  )
}
