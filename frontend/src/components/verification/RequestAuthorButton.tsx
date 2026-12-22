import { useEffect, useState } from 'react'
import { VerificationStatus } from '../../dtos/verificationRequest'
import { useCreateVerificationRequest, useMyVerificationRequests } from '../../hooks/useVerificationRequests'
import { getErrorMessage } from '../../utils/apiError'
import { ICON_BUTTON } from './verificationStyles'

// `id` is new for every click, so the same text shows (and animates) again
type Notice = { kind: 'success' | 'error'; text: string; id: number }

// The plus beside the envelope, for fishermen only: sends a request for the author role.
// It stays while the request waits; clicking it again only says that one is already pending.
export function RequestAuthorButton({ floating = false }: { floating?: boolean }) {
  const mine = useMyVerificationRequests()
  const createRequest = useCreateVerificationRequest()
  const [notice, setNotice] = useState<Notice | null>(null)

  // The notice fades by itself; a new click starts its time again
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  function handleClick() {
    // Known from the cache, so no request is needed; the backend checks it again anyway (409)
    if (mine.data?.some((request) => request.status === VerificationStatus.PENDING)) {
      setNotice({ kind: 'error', text: 'Već imate zahtev na čekanju', id: Date.now() })
      return
    }
    createRequest.mutate(undefined, {
      onSuccess: () => setNotice({ kind: 'success', text: 'Zahtev je poslat administratoru', id: Date.now() }),
      onError: (error) => setNotice({ kind: 'error', text: getErrorMessage(error), id: Date.now() }),
    })
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleClick}
        disabled={createRequest.isPending}
        aria-label="Zatraži ulogu autora"
        title="Zatraži ulogu autora"
        className={`${ICON_BUTTON} ${floating ? 'bg-white shadow-md' : ''} text-brand-700 ring-1 ring-brand-200 ring-inset hover:bg-brand-50 hover:ring-brand-300 disabled:opacity-50 motion-safe:active:scale-95`}
      >
        <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      <p role="status" aria-live="polite" className="absolute top-full right-0 z-10 mt-2">
        {notice && (
          <span
            key={notice.id}
            className={`block w-max max-w-64 rounded-2xl px-4 py-2.5 text-sm font-semibold shadow-[0_16px_32px_-16px_rgb(12_36_56/0.45)] ring-1 motion-safe:animate-[rise_0.3s_var(--ease-out-soft)_both] ${
              notice.kind === 'success' ? 'bg-white text-brand-700 ring-brand-100' : 'bg-rose-50 text-rose-800 ring-rose-200'
            }`}
          >
            {notice.text}
          </span>
        )}
      </p>
    </div>
  )
}
