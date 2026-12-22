import type { Map as MapLibreMap } from 'maplibre-gl'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { LocationSummaryDTO } from '../../dtos/location'
import { useLocation } from '../../hooks/useLocations'
import { Icon } from '../ui/Icon'
import { BadgeList } from './BadgeList'
import { DIFFICULTY_LABELS, formatRating, ratingCountLabel, WATER_TYPE_LABELS } from './locationLabels'

export type LocationPreviewCardProps = {
  map: MapLibreMap
  location: LocationSummaryDTO
  // Hover: a passing preview the mouse can't reach. Selected (after a click): stays, with links.
  interactive: boolean
  onClose: () => void
}

const CARD_WIDTH = 272
// The pin is 32 px tall with its tip on the spot; the card sits just above it
const PIN_HEIGHT = 34

// Where the pin is on screen, kept up to date while the map moves
function usePinPoint(map: MapLibreMap, longitude: number, latitude: number) {
  const project = () => map.project([longitude, latitude])
  const [point, setPoint] = useState(project)

  useEffect(() => {
    const update = () => setPoint(map.project([longitude, latitude]))
    update()
    map.on('move', update)
    return () => {
      map.off('move', update)
    }
  }, [map, longitude, latitude])

  return point
}

// The card over a pin: what the pin already carries shows at once (name, rating, badges), and
// the detail loads behind it for the photo. That detail is cached, so opening the page is instant.
export function LocationPreviewCard({ map, location, interactive, onClose }: LocationPreviewCardProps) {
  const point = usePinPoint(map, location.longitude, location.latitude)
  const detail = useLocation(location.id)
  const container = map.getContainer()

  // Kept inside the map; flipped under the pin when there is no room above it
  const left = Math.min(Math.max(point.x - CARD_WIDTH / 2, 12), container.clientWidth - CARD_WIDTH - 12)
  const below = point.y < 300
  const style = below
    ? { left, top: point.y + 10, width: CARD_WIDTH }
    : { left, bottom: container.clientHeight - point.y + PIN_HEIGHT, width: CARD_WIDTH }

  const rating = formatRating(location.avg_rating)
  const imageUrl = detail.data?.image_url

  return (
    <div
      style={style}
      className={`absolute z-10 overflow-hidden rounded-2xl bg-white shadow-[0_12px_40px_-12px_rgb(12_36_56/0.45)] ring-1 ring-ink/5 ${
        interactive ? '' : 'pointer-events-none'
      }`}
      role={interactive ? 'dialog' : 'tooltip'}
      aria-label={location.name}
    >
      <div className="relative h-28 bg-brand-100">
        {imageUrl ? (
          <img src={imageUrl} alt="" className="size-full object-cover" />
        ) : (
          <div className="grid size-full place-items-center text-brand-300">
            <Icon name={detail.isPending ? 'image' : 'fish'} size={36} />
          </div>
        )}
        <span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-brand-700">
          {WATER_TYPE_LABELS[location.water_type]}
        </span>
        {interactive && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori"
            className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-white/95 text-ink shadow hover:bg-white"
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      <div className="px-4 pt-3 pb-4">
        <p className="leading-snug font-bold text-ink">{location.name}</p>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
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
        <BadgeList codes={location.badges} className="mt-3" />
        {interactive && (
          <Link
            to={`/locations/${location.id}`}
            className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-brand-600 text-sm font-bold text-white hover:bg-brand-700"
          >
            Otvori lokaciju
            <Icon name="chevronRight" size={16} />
          </Link>
        )}
      </div>
    </div>
  )
}
