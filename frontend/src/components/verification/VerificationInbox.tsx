import { useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { useEffect, useEffectEvent, useId, useRef, useState, type SyntheticEvent } from 'react'
import { VerificationStatus, type VerificationRequestDTO } from '../../dtos/verificationRequests'
import { UserRole } from '../../dtos/user'
import { useSession } from '../../hooks/useSession'
import {
  useMyVerificationRequests,
  useVerificationRequests,
  verificationRequestKeys,
} from '../../hooks/useVerificationRequests'
import { getErrorMessage } from '../../utils/apiError'
import { seenRequestStorage } from '../../utils/seenRequestStorage'
import { VerificationRequestCard } from './VerificationRequestCard'
import { BUTTON, ICON_BUTTON } from './verificationStyles'

// The envelope in the navbar. Admin: all author requests, filtered by status, with the number
// of pending ones on the badge. Fisherman and author: all their own requests, read only,
// with a badge when a decision on the latest one arrives that they have not opened yet.
export function VerificationInbox() {
  const { claims } = useSession()
  const isAdmin = claims?.role === UserRole.ADMIN
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  const pending = useVerificationRequests(VerificationStatus.PENDING, isAdmin)
  const mine = useMyVerificationRequests(!isAdmin)

  // A decision is identified by request and status, so a new request decided later shows again
  const latest = mine.data?.[0]
  const decision = latest && latest.status !== VerificationStatus.PENDING ? `${latest.id}:${latest.status}` : null
  const [seen, setSeen] = useState(() => (claims ? seenRequestStorage.get(claims.sub) : null))

  // Opening or closing the panel marks the current decision as seen, also one that arrived while
  // it was open; while it is open the badge is hidden anyway
  function markSeen() {
    if (!decision || !claims || decision === seen) return
    seenRequestStorage.set(claims.sub, decision)
    setSeen(decision)
  }

  function toggle() {
    markSeen()
    setOpen((o) => !o)
  }

  const close = useEffectEvent(() => {
    markSeen()
    setOpen(false)
  })

  const count = isAdmin ? (pending.data?.length ?? 0) : !open && decision !== null && decision !== seen ? 1 : 0

  // A click outside or Escape closes the panel
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const label = isAdmin ? 'Zahtevi za ulogu autora' : 'Moj zahtev za ulogu autora'

  return (
    // On phones the panel spans the header (the nearest positioned box), from sm up it hangs under the envelope
    <div ref={rootRef} className="sm:relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={count > 0 ? `${label}, novih: ${count}` : label}
        title={label}
        className={`${ICON_BUTTON} ${open ? 'bg-brand-50 text-brand-700' : 'text-ink/70 hover:bg-brand-50 hover:text-brand-700'}`}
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

      {open && (
        <section
          id={panelId}
          aria-label={label}
          className="absolute inset-x-3 top-full z-10 mt-2 overflow-hidden rounded-[1.75rem] bg-white shadow-[0_24px_48px_-24px_rgb(12_36_56/0.45)] ring-1 ring-brand-100 sm:inset-x-auto sm:right-0 sm:mt-3 sm:w-[26rem] motion-safe:animate-[rise_0.3s_var(--ease-out-soft)_both]"
        >
          <header className="border-b border-brand-50 px-5 pt-5 pb-4">
            <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink">{isAdmin ? 'Zahtevi za autore' : 'Moji zahtevi'}</h2>
            <p className="text-sm text-muted">
              {isAdmin ? 'Ribolovci koji žele da dodaju lokacije.' : 'Vaši zahtevi za ulogu autora, najnoviji prvi.'}
            </p>
          </header>
          <div className="max-h-[min(32rem,70vh)] overflow-y-auto px-5 py-4">
            {isAdmin ? <AdminRequests /> : <MyRequests query={mine} canCreate={claims?.role === UserRole.FISHERMAN} />}
          </div>
        </section>
      )}
    </div>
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
