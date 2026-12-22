import { UserRole } from '../../dtos/user'
import { useSession } from '../../hooks/useSession'
import { RequestAuthorButton } from './RequestAuthorButton'
import { VerificationInbox } from './VerificationInbox'

// The author-request controls of the navbars and the map, for every logged-in user: the plus
// (fishermen only) and the envelope. The live events are heard app-wide (VerificationEvents).
// `floating`: white buttons with a shadow, to stand out over the map, in a column on phones.
export function VerificationNav({ floating = false }: { floating?: boolean }) {
  const { claims } = useSession()

  if (!claims) return null

  return (
    <div className={`flex items-center gap-1.5 ${floating ? 'flex-col-reverse sm:flex-row' : ''}`}>
      {/* Once approved the new token says author, so the plus goes away and the envelope stays */}
      {claims.role === UserRole.FISHERMAN && <RequestAuthorButton floating={floating} />}
      {/* A different user starts with a fresh panel and their own "seen" state */}
      <VerificationInbox key={claims.sub} floating={floating} />
    </div>
  )
}
