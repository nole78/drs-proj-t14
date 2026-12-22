import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { LocationSummaryDTO } from '../../dtos/location'
import { Icon } from '../ui/Icon'
import { BadgeList } from './BadgeList'
import { DIFFICULTY_LABELS, formatRating, ratingCountLabel, WATER_TYPE_LABELS } from './locationLabels'

export type LocationCardProps = {
  location: LocationSummaryDTO
  // An extra control in the corner (e.g. remove from favorites); kept outside the link
  action?: ReactNode
}

// A location in a list: the whole card opens its page
export function LocationCard({ location, action }: LocationCardProps) {
  const rating = formatRating(location.avg_rating)

  return (
    <article className="group relative flex flex-col rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/5 transition hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0">
      <span className="w-fit rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
        {WATER_TYPE_LABELS[location.water_type]}
      </span>
      <h2 className="mt-3 pr-10 text-lg leading-snug font-bold text-ink">
        <Link to={`/locations/${location.id}`} className="after:absolute after:inset-0 after:rounded-3xl">
          {location.name}
        </Link>
      </h2>
      <p className="mt-1 flex flex-wrap items-center gap-1 text-sm text-muted">
        {rating ? (
          <>
            <Icon name="star" size={15} filled className="text-amber-500" />
            <span className="font-semibold text-ink">{rating}</span>
            <span>({ratingCountLabel(location.rating_count)})</span>
          </>
        ) : (
          <span>Još nema ocena</span>
        )}
        <span aria-hidden>·</span>
        <span>{DIFFICULTY_LABELS[location.difficulty]}</span>
      </p>
      <BadgeList codes={location.badges} className="mt-4" />
      {action && <div className="absolute top-4 right-4 z-10">{action}</div>}
    </article>
  )
}
