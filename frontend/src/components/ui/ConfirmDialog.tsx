import { useEffect, useRef, type ReactNode } from 'react'

export type ConfirmDialogProps = {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  // danger: a red confirm button, for deleting
  tone?: 'default' | 'danger'
  pending?: boolean
  onConfirm: () => void
  onCancel: () => void
}

// A modal yes/no question on the browser's own <dialog>: it traps focus, closes on Escape and
// puts the rest of the page out of reach while open.
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  tone = 'default',
  pending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        // Escape: let React's state close it, so the two never disagree
        event.preventDefault()
        if (!pending) onCancel()
      }}
      aria-labelledby="confirm-dialog-title"
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl bg-white p-6 font-brand text-ink shadow-2xl backdrop:bg-ink/40"
    >
      <h2 id="confirm-dialog-title" className="text-lg font-bold">
        {title}
      </h2>
      <div className="mt-2 text-muted">{children}</div>
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="min-h-11 rounded-full px-5 font-bold text-ink hover:bg-brand-50 disabled:opacity-60"
        >
          Otkaži
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={pending}
          className={`min-h-11 rounded-full px-5 font-bold text-white disabled:opacity-60 ${
            tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-600 hover:bg-brand-700'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
