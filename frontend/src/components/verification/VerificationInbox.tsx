import { useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { useState, type SyntheticEvent } from 'react'
import { VerificationStatus, type VerificationRequestDTO } from '../../dtos/verificationRequest'
import { UserRole } from '../../dtos/user'
import { useSession } from '../../hooks/useSession'
import {
  useMyVerificationRequests,
  useVerificationRequests,
  verificationRequestKeys,
} from '../../hooks/useVerificationRequests'
import { getErrorMessage } from '../../utils/apiError'
import { seenRequestStorage } from '../../utils/seenRequestStorage'
import { Dropdown } from '../ui/Dropdown'
import { VerificationRequestCard } from './VerificationRequestCard'
import { BUTTON, ICON_BUTTON } from './verificationStyles'

// The envelope in the navbar and on the map. Admin: all author requests, filtered by status, with
// the number of pending ones on the badge. Fisherman and author: all their own requests, read only,
// with a badge when a decision on the latest one arrives that they have not opened yet.
// The panel is the shared Dropdown: under the envelope on wider screens, a bottom sheet on phones.
export function VerificationInbox({ floating = false }: { floating?: boolean }) {
  const { claims } = useSession()
  const isAdmin = claims?.role === UserRole.ADMIN
  const [open, setOpen] = useState(false)

  const pending = useVerificationRequests(VerificationStatus.PENDING, isAdmin)
  const mine = useMyVerificationRequests(!isAdmin)

  // A decision is identified by request and status, so a new request decided later shows again
  const latest = mine.data?.[0]
  const decision = latest && latest.status !== VerificationStatus.PENDING ? `${latest.id}:${latest.status}` : null
  const [seen, setSeen] = useState(() => (claims ? seenRequestStorage.get(claims.sub) : null))

  // Opening or closing the panel marks the current decision as seen, also one that arrived while
  // it was open; while it is open the badge is hidden anyway
  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!decision || !claims || decision === seen) return
    seenRequestStorage.set(claims.sub, decision)
    setSeen(decision)
  }

  const count = isAdmin ? (pending.data?.length ?? 0) : !open && decision !== null && decision !== seen ? 1 : 0
  const label = isAdmin ? 'Zahtevi za ulogu autora' : 'Moj zahtev za ulogu autora'
  const title = isAdmin ? 'Zahtevi za autore' : 'Moji zahtevi'

  return (
    <Dropdown
      title={title}
      align="right"
      onOpenChange={handleOpenChange}
      trigger={({ open: isOpen, toggle, ...aria }) => (
        <button
          type="button"
          onClick={toggle}
          {...aria}
          aria-label={count > 0 ? `${label}, novih: ${count}` : label}
          title={label}
          className={`${ICON_BUTTON} ${floating ? 'shadow-md' : ''} ${
            isOpen ? 'bg-brand-50 text-brand-700' : `${floating ? 'bg-white' : ''} text-ink/70 hover:bg-brand-50 hover:text-brand-700`
          }`}
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-[1.35rem]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="m4 7 8 6 8-6" />
          </svg>
          {count > 0 && (
            <span
              aria-hidden
              className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-[0.7rem] leading-none font-extrabold text-white ring-2 ring-white motion-safe:animate-[rise_0.4s_var(--ease-out-soft)_both]"
            >
              {count > 9 ? '9+' : count}
            </span>
          )}
        </button>
      )}
    >
      {() => (
        <section aria-label={label} className="sm:w-[26rem]">
          <header className="px-2 pb-3 sm:px-3 sm:pt-2">
            {/* On phones the bottom sheet already shows the title */}
            <h2 className="hidden text-lg font-extrabold tracking-[-0.02em] text-ink sm:block">{title}</h2>
            <p className="text-sm text-muted">
              {isAdmin ? 'Ribolovci koji žele da dodaju lokacije.' : 'Vaši zahtevi za ulogu autora, najnoviji prvi.'}
            </p>
          </header>
          <div className="px-1 pb-2 sm:px-3 sm:pb-3">
            {isAdmin ? <AdminRequests /> : <MyRequests query={mine} canCreate={claims?.role === UserRole.FISHERMAN} />}
          </div>
        </section>
      )}
    </Dropdown>
  )
}

type Filter = VerificationStatus | undefined

const FILTERS: { value: Filter; label: string }[] = [
  { value: undefined, label: 'Svi' },
  { value: VerificationStatus.PENDING, label: 'Na čekanju' },
  { value: VerificationStatus.ACCEPTED, label: 'Odobreni' },
  { value: VerificationStatus.DENIED, label: 'Odbijeni' },
]

function AdminRequests() {
  const queryClient = useQueryClient()
  // The chosen chip, and the filter of the last search
  const [draft, setDraft] = useState<Filter>(undefined)
  const [applied, setApplied] = useState<Filter>(undefined)
  const requests = useVerificationRequests(applied)

  function search(e: SyntheticEvent) {
    e.preventDefault()
    setApplied(draft)
    // A search always asks the server, also for a filter that is already cached
    queryClient.invalidateQueries({ queryKey: verificationRequestKeys.list(draft) })
  }

  return (
    <div className="grid gap-4">
      <form onSubmit={search} className="flex flex-wrap items-center gap-2">
        <fieldset className="contents">
          <legend className="sr-only">Status zahteva</legend>
          {FILTERS.map((filter) => {
            const active = draft === filter.value
            return (
              <button
                key={filter.label}
                type="button"
                onClick={() => setDraft(filter.value)}
                aria-pressed={active}
                className={`min-h-9 rounded-full px-3.5 text-sm font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
                  active ? 'bg-brand-600 text-white' : 'bg-paper text-ink/75 ring-1 ring-brand-100 ring-inset hover:text-brand-700 hover:ring-brand-200'
                }`}
              >
                {filter.label}
              </button>
            )
          })}
        </fieldset>
        <button type="submit" disabled={requests.isFetching} className={`${BUTTON.primary} ml-auto`}>
          <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2" />
          </svg>
          {requests.isFetching ? 'Tražim…' : 'Pretraži'}
        </button>
      </form>

      {requests.isPending ? (
        <LoadingCards />
      ) : requests.isError ? (
        <p className="text-sm font-semibold text-rose-700">{getErrorMessage(requests.error)}</p>
      ) : requests.data.length === 0 ? (
        <EmptyState text="Nema zahteva za izabrani filter." />
      ) : (
        <ul className="grid gap-3">
          {requests.data.map((request) => (
            <li key={request.id}>
              <VerificationRequestCard request={request} canReview />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function MyRequests({ query, canCreate }: { query: UseQueryResult<VerificationRequestDTO[]>; canCreate: boolean }) {
  if (query.isPending) return <LoadingCards count={1} />
  if (query.isError) return <p className="text-sm font-semibold text-rose-700">{getErrorMessage(query.error)}</p>
  if (query.data.length === 0) {
    return (
      <EmptyState
        text={canCreate ? 'Još niste poslali zahtev. Kliknite + pored koverte da zatražite ulogu autora.' : 'Nemate poslatih zahteva.'}
      />
    )
  }
  return (
    <ul className="grid gap-3">
      {query.data.map((request) => (
        <li key={request.id}>
          <VerificationRequestCard request={request} />
        </li>
      ))}
    </ul>
  )
}

function EmptyState({ text }: { text: string }) {
  return <p className="rounded-2xl bg-paper px-4 py-6 text-center text-sm text-muted ring-1 ring-brand-50">{text}</p>
}

function LoadingCards({ count = 2 }: { count?: number }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label="Učitavanje">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-brand-50" />
      ))}
    </div>
  )
}
