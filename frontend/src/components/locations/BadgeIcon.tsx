import type { ReactNode } from 'react'
import { BadgeCode } from '../../dtos/badge'

export type BadgeIconProps = {
  code: string
  // Shown as the tooltip and read by screen readers (the badge name from GET /api/badges)
  label: string
  // Next to text that already names the badge (a filter option): hidden from screen readers
  decorative?: boolean
  size?: number
  className?: string
}

// Each badge is a coloured circle with a white symbol, drawn on a 24×24 grid so it stays sharp
// from 16 px (a pin card) up to 56 px.
const ICONS: Record<BadgeCode, ReactNode> = {
  // Red with a sheet of paper
  [BadgeCode.PERMIT_REQUIRED]: (
    <>
      <circle cx="12" cy="12" r="12" fill="#d63a3a" />
      <path d="M7.5 5.5h6l3 3v10h-9z" fill="#fff" />
      <path d="M13.5 5.5v3h3z" fill="#f3c0c0" />
      <path d="M9.5 11h5M9.5 13.5h5M9.5 16h3" stroke="#d63a3a" strokeWidth="1.1" strokeLinecap="round" />
    </>
  ),
  // Blue with a child and a ball
  [BadgeCode.KID_FRIENDLY]: (
    <>
      <circle cx="12" cy="12" r="12" fill="#1f84c8" />
      <circle cx="9.6" cy="6.9" r="1.9" fill="#fff" />
      <path
        d="M9.6 9.6v4.3M7 11.3l2.6-.9 2.8 1.6M9.6 13.9l-1.8 3.9M9.6 13.9l1.9 3.9"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="15.6" cy="15.6" r="2.4" fill="#fff" />
      <path d="M13.4 15.1c1.4.5 3 .5 4.4 0M15.6 13.2v4.8" stroke="#1f84c8" strokeWidth=".8" fill="none" />
    </>
  ),
  // Green with a price tag
  [BadgeCode.FREE]: (
    <>
      <circle cx="12" cy="12" r="12" fill="#2e9d58" />
      <path d="M6 11.3V6.6a.6.6 0 0 1 .6-.6h4.7l7 7-5.3 5.3z" fill="#fff" />
      <circle cx="8.7" cy="8.7" r="1.1" fill="#2e9d58" />
    </>
  ),
  // Black with a white crescent moon and a star
  [BadgeCode.NIGHT_FISHING]: (
    <>
      <circle cx="12" cy="12" r="12" fill="#111827" />
      <path d="M10.9 6.53A6 6 0 1 0 17.26 14.17A5 5 0 0 1 10.9 6.53Z" fill="#fff" />
      <path d="M17.6 5.2l.55 1.25 1.25.55-1.25.55-.55 1.25-.55-1.25-1.25-.55 1.25-.55z" fill="#fff" />
    </>
  ),
  // Dark blue with a road-sign P (darker than kid_friendly, so the two don't blend)
  [BadgeCode.PARKING]: (
    <>
      <circle cx="12" cy="12" r="12" fill="#114b74" />
      <rect x="5.5" y="5.5" width="13" height="13" rx="2.5" fill="none" stroke="#fff" strokeWidth="1.1" />
      <path
        fill="#fff"
        fillRule="evenodd"
        d="M9.3 7.6h3.6a3.1 3.1 0 0 1 0 6.2h-1.4v2.6H9.3zM11.5 9.6v2.2h1.3a1.1 1.1 0 0 0 0-2.2z"
      />
    </>
  ),
}

// A badge added later in the database, without its own icon yet: grey with a plain tag
const FALLBACK: ReactNode = (
  <>
    <circle cx="12" cy="12" r="12" fill="#566778" />
    <path d="M6.5 11V7.1a.6.6 0 0 1 .6-.6H11l6.5 6.5-4.5 4.5z" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
    <circle cx="9.2" cy="9.2" r="1" fill="#fff" />
  </>
)

const isKnownCode = (code: string): code is BadgeCode => code in ICONS

export function BadgeIcon({ code, label, decorative = false, size = 24, className = '' }: BadgeIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      className={`shrink-0 ${className}`}
    >
      {!decorative && <title>{label}</title>}
      {isKnownCode(code) ? ICONS[code] : FALLBACK}
    </svg>
  )
}
