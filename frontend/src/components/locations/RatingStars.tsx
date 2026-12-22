import { useState } from 'react'
import { Icon } from '../ui/Icon'

export type RatingStarsProps = {
  // The viewer's own rating, null when they haven't rated
  value: number | null
  onRate: (value: number) => void
  onRemove: () => void
  pending: boolean
}

const STARS = [1, 2, 3, 4, 5] as const
const STAR_LABELS: Record<number, string> = { 1: 'Loše', 2: 'Osrednje', 3: 'Dobro', 4: 'Vrlo dobro', 5: 'Odlično' }

// Five stars for the viewer's own rating. Hovering previews a value; clicking saves it at once
// (PUT is safe to repeat, so a changed mind is just another click).
export function RatingStars({ value, onRate, onRemove, pending }: RatingStarsProps) {
  const [preview, setPreview] = useState<number | null>(null)
  const shown = preview ?? value ?? 0

  return (
    <div>
      <div
        role="radiogroup"
        aria-label="Vaša ocena"
        className="flex items-center gap-0.5"
        onMouseLeave={() => setPreview(null)}
      >
        {STARS.map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} od 5: ${STAR_LABELS[star]}`}
            disabled={pending}
            onMouseEnter={() => setPreview(star)}
            onFocus={() => setPreview(star)}
            onBlur={() => setPreview(null)}
            onClick={() => star !== value && onRate(star)}
            className="rounded-lg p-1 transition-transform duration-150 hover:scale-110 disabled:opacity-60 motion-reduce:hover:scale-100"
          >
            <Icon
              name="star"
              size={30}
              filled={star <= shown}
              className={star <= shown ? 'text-amber-500' : 'text-ink/25'}
            />
          </button>
        ))}
        <span className="ml-2 min-w-24 text-sm font-semibold text-muted" aria-live="polite">
          {shown ? STAR_LABELS[shown] : 'Ocenite lokaciju'}
        </span>
      </div>
      {value !== null && (
        <button
          type="button"
          onClick={onRemove}
          disabled={pending}
          className="mt-1 text-sm font-semibold text-brand-700 hover:underline disabled:opacity-60"
        >
          Ukloni moju ocenu
        </button>
      )}
    </div>
  )
}
