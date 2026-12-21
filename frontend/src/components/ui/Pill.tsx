import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

export type PillProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  // Filled blue while a filter is set or a menu is open
  active?: boolean
  // Shown after the label, e.g. how many values a filter has ("Ribe · 2")
  count?: number
  icon?: ReactNode
}

// A floating rounded button for the map: white with a soft shadow, blue when active
export const Pill = forwardRef<HTMLButtonElement, PillProps>(function Pill(
  { active = false, count, icon, children, className = '', type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap shadow-[0_1px_3px_rgb(12_36_56/0.12),0_4px_14px_-6px_rgb(12_36_56/0.25)] transition duration-200 ease-out-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${
        active ? 'bg-brand-600 text-white hover:bg-brand-700' : 'bg-white text-ink hover:bg-brand-50'
      } ${className}`}
      {...rest}
    >
      {icon}
      {children}
      {count ? <span className={active ? 'text-white/85' : 'text-muted'}>· {count}</span> : null}
    </button>
  )
})
