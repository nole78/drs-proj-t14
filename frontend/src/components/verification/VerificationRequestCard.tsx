import { useState, type SyntheticEvent } from 'react'
import { VerificationStatus, type VerificationRequestDTO } from '../../dtos/verificationRequests'
import { useApproveVerificationRequest, useDenyVerificationRequest } from '../../hooks/useVerificationRequests'
import { getErrorMessage } from '../../utils/apiError'
import { BUTTON, formatDate, STATUS_META } from './verificationStyles'

export type VerificationRequestCardProps = {
  request: VerificationRequestDTO
  /** Admin: a pending request gets approve and deny buttons */
  canReview?: boolean
}

export function VerificationRequestCard({ request, canReview = false }: VerificationRequestCardProps) {
  const status = STATUS_META[request.status]

  return (
    <article className="rounded-2xl bg-paper p-4 ring-1 ring-brand-100">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-bold text-ink">
            {request.requester_name} {request.requester_surname}
          </p>
          <p className="truncate text-sm text-muted">{request.requester_email}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${status.className}`}>
          {status.label}
        </span>
      </div>

      <dl className="mt-3 grid gap-1 text-sm text-muted">
        <div className="flex gap-1.5">
          <dt>Poslat:</dt>
          <dd className="font-semibold text-ink/80">{formatDate(request.created_at)}</dd>
        </div>
        {request.reviewed_at && (
          <div className="flex gap-1.5">
            <dt>Obrađen:</dt>
            <dd className="font-semibold text-ink/80">{formatDate(request.reviewed_at)}</dd>
          </div>
        )}
      </dl>

      {request.reason && (
        <p className="mt-3 rounded-xl bg-white px-3 py-2 text-sm leading-relaxed text-ink/85 ring-1 ring-rose-100">
          <span className="font-bold text-rose-700">Razlog: </span>
          {request.reason}
        </p>
      )}

      {canReview && request.status === VerificationStatus.PENDING && <ReviewActions requestId={request.id} />}
    </article>
  )
}

function ReviewActions({ requestId }: { requestId: number }) {
  const approveRequest = useApproveVerificationRequest()
  const denyRequest = useDenyVerificationRequest()
  const [denying, setDenying] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string>()

  const busy = approveRequest.isPending || denyRequest.isPending
  const error = approveRequest.error ?? denyRequest.error

  function submitDeny(e: SyntheticEvent) {
    e.preventDefault()
    if (!reason.trim()) {
      setReasonError('Razlog odbijanja je obavezan')
      return
    }
    denyRequest.mutate({ requestId, reason: reason.trim() })
  }

  function cancelDeny() {
    setDenying(false)
    setReason('')
    setReasonError(undefined)
    denyRequest.reset()
  }

  return (
    <div className="mt-4">
      {denying ? (
        <form onSubmit={submitDeny} noValidate className="grid gap-2">
          <label className="grid gap-1.5 text-sm font-semibold text-ink">
            Razlog odbijanja
            <textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                setReasonError(undefined)
              }}
              rows={3}
              autoFocus
              placeholder="Npr. nedovoljno podataka o iskustvu"
              aria-invalid={reasonError ? true : undefined}
              className={`resize-none rounded-xl bg-white px-3 py-2 font-normal text-ink ring-1 ring-inset placeholder:text-muted/70 focus:outline-none focus:ring-2 ${
                reasonError ? 'ring-rose-300 focus:ring-rose-500' : 'ring-brand-200 focus:ring-brand-500'
              }`}
            />
          </label>
          {reasonError && <p className="text-sm font-semibold text-rose-700">{reasonError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={cancelDeny} disabled={busy} className={BUTTON.secondary}>
              Otkaži
            </button>
            <button type="submit" disabled={busy} className={BUTTON.dangerSolid}>
              {denyRequest.isPending ? 'Odbijam…' : 'Odbij zahtev'}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              approveRequest.reset()
              setDenying(true)
            }}
            disabled={busy}
            className={BUTTON.danger}
          >
            Odbij
          </button>
          <button type="button" onClick={() => approveRequest.mutate(requestId)} disabled={busy} className={BUTTON.primary}>
            {approveRequest.isPending ? 'Odobravam…' : 'Odobri'}
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-sm font-semibold text-rose-700">{getErrorMessage(error)}</p>}
    </div>
  )
}
