import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { PHONE_QUERY, useMediaQuery } from '../../hooks/useMediaQuery'
import { Icon } from './Icon'

export type DropdownProps = {
  // Renders the button that opens the panel; spread the props onto it
  trigger: (props: { open: boolean; toggle: () => void; 'aria-expanded': boolean; 'aria-controls': string }) => ReactNode
  // The panel's content; close() lets an item close the panel after it is chosen
  children: (close: () => void) => ReactNode
  // Heading of the bottom sheet on phones (on wider screens the button says what it is)
  title: string
  align?: 'left' | 'right'
  className?: string
  // Called whenever the panel opens or closes, however that happens
  onOpenChange?: (open: boolean) => void
}

// A button that opens a panel. On wider screens the panel floats under the button and closes
// on Escape and on a click outside. On phones it is a bottom sheet over a dimmed page instead,
// where a small floating panel would be cramped or cut off.
export function Dropdown({ trigger, children, title, align = 'left', className = '', onOpenChange }: DropdownProps) {
  const [open, setOpenState] = useState(false)
  const isPhone = useMediaQuery(PHONE_QUERY)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const titleId = useId()

  const setOpen = (next: boolean) => {
    setOpenState(next)
    onOpenChange?.(next)
  }
  const close = () => setOpen(false)
  // For the document listeners below, so they always call the latest onOpenChange
  const closeFromListener = useEffectEvent(close)

  // Floating panel only: the sheet has its own backdrop and Escape handling
  useEffect(() => {
    if (!open || isPhone) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeFromListener()
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && closeFromListener()
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, isPhone])

  // Keeps the floating panel on screen: a button aligned right can still sit near the left edge
  // when the buttons wrap onto new lines, with its panel sticking out past it (and the other way
  // round). Measured before paint, so the panel never shows in the wrong place.
  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!open || !panel) return
    const fit = () => {
      panel.style.translate = ''
      const { left, right } = panel.getBoundingClientRect()
      const margin = 8
      const shift = left < margin ? margin - left : right > innerWidth - margin ? innerWidth - margin - right : 0
      panel.style.translate = shift ? `${shift}px 0` : ''
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [open, isPhone])

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {trigger({ open, toggle: () => setOpen(!open), 'aria-expanded': open, 'aria-controls': panelId })}
      {open &&
        (isPhone ? (
          // The browser's own modal <dialog>: it sits above everything on the map, keeps focus
          // inside while open and closes on Escape
          <dialog
            ref={(dialog) => {
              if (dialog && !dialog.open) dialog.showModal()
              // close() before React removes it, so focus goes back to the button that opened it
              return () => dialog?.close()
            }}
            id={panelId}
            aria-labelledby={titleId}
            onCancel={(event) => {
              // Escape: let React's state close it, so the two never disagree
              event.preventDefault()
              close()
            }}
            // The content fills the dialog, so a click on the dialog itself is on the backdrop
            onClick={(event) => event.target === event.currentTarget && close()}
            className="mx-0 mt-auto mb-0 w-full max-w-none rounded-t-3xl bg-white p-0 font-brand text-ink shadow-2xl backdrop:bg-ink/40 motion-safe:animate-sheet-up"
          >
            <div className="max-h-[80svh] overflow-y-auto px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="sticky top-0 z-10 flex items-center justify-between bg-white pt-3 pb-1 pl-2">
                <h2 id={titleId} className="font-bold">
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Zatvori"
                  className="grid size-10 place-items-center rounded-full text-muted hover:bg-brand-50 hover:text-ink"
                >
                  <Icon name="close" />
                </button>
              </div>
              {children(close)}
            </div>
          </dialog>
        ) : (
          <div
            ref={panelRef}
            id={panelId}
            className={`absolute top-full z-20 mt-2 max-h-[60svh] max-w-[calc(100vw-1rem)] min-w-56 overflow-y-auto rounded-2xl bg-white p-2 shadow-[0_8px_30px_-8px_rgb(12_36_56/0.35)] ring-1 ring-ink/5 ${
              align === 'right' ? 'right-0' : 'left-0'
            }`}
          >
            {children(close)}
          </div>
        ))}
    </div>
  )
}
