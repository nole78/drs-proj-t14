import { useBadgeNames } from '../../hooks/useBadges'
import { BadgeIcon } from './BadgeIcon'

export type BadgeListProps = {
  // Badge codes as the backend sends them on a pin or a card
  codes: string[]
  size?: number
  className?: string
}

// A row of badge icons, e.g. on the map hover card. Until the names load, the code stands in
// for the label, so the icons never wait for the request.
export function BadgeList({ codes, size = 22, className = '' }: BadgeListProps) {
  const names = useBadgeNames()
  if (codes.length === 0) return null

  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label="Oznake">
      {codes.map((code) => (
        <li key={code}>
          <BadgeIcon code={code} label={names?.get(code) ?? code} size={size} />
        </li>
      ))}
    </ul>
  )
}
