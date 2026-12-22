import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export type DropdownProps = {
  // Renders the button that opens the panel; spread the props onto it
  trigger: (props: { open: boolean; toggle: () => void; 'aria-expanded': boolean; 'aria-controls': string }) => ReactNode
  // The panel's content; close() lets an item close the panel after it is chosen
  children: (close: () => void) => ReactNode
  align?: 'left' | 'right'
  className?: string
}

// A button with a floating panel under it. Closes on Escape and on a click outside.
export function Dropdown({ trigger, children, align = 'left', className = '' }: DropdownProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  // Keeps the open panel on screen. On a phone the buttons wrap onto new lines, so one aligned
  // right can sit at the left edge with its panel sticking out past it (and the other way round).
  // Measured before paint, so the panel never shows in the wrong place.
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
  }, [open])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {trigger({ open, toggle: () => setOpen((value) => !value), 'aria-expanded': open, 'aria-controls': panelId })}
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          className={`absolute top-full z-20 mt-2 max-h-[60svh] max-w-[calc(100vw-1rem)] min-w-56 overflow-y-auto rounded-2xl bg-white p-2 shadow-[0_8px_30px_-8px_rgb(12_36_56/0.35)] ring-1 ring-ink/5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {children(close)}
        </div>
      )}
    </div>
  )
}
