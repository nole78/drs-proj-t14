import type { PopularLocationDTO } from '../../dtos/location'
import { usePopularLocations } from '../../hooks/useLocations'
import { Dropdown } from '../ui/Dropdown'
import { Icon } from '../ui/Icon'
import { Pill } from '../ui/Pill'
import { formatRating, ratingCountLabel } from './locationLabels'

export type PopularMenuProps = {
  onPick: (location: PopularLocationDTO) => void
}

// "★ Popularno": the top 10 by Bayesian rating (cached on the backend). Choosing one flies the map there.
export function PopularMenu({ onPick }: PopularMenuProps) {
  const popular = usePopularLocations()

  return (
    <Dropdown
      title="Popularno"
      align="right"
      trigger={({ open, toggle, ...aria }) => (
        <Pill active={open} onClick={toggle} icon={<Icon name="star" size={16} filled />} {...aria}>
          Popularno
        </Pill>
      )}
    >
      {(close) => (
        <div className="sm:w-72">
          <p className="px-2 pt-1 pb-2 text-xs font-semibold tracking-wide text-muted uppercase">Najbolje ocenjene</p>
          {popular.isPending ? (
            <p className="px-2 py-2 text-sm text-muted">Učitavanje…</p>
          ) : popular.isError ? (
            <p className="px-2 py-2 text-sm text-muted">Lista trenutno nije dostupna.</p>
          ) : popular.data.length === 0 ? (
            <p className="px-2 py-2 text-sm text-muted">Još nema ocenjenih lokacija.</p>
          ) : (
            <ol>
              {popular.data.map((location, index) => (
                <li key={location.id}>
                  <button
                    type="button"
                    onClick={() => {
                      close()
                      onPick(location)
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-brand-50"
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{location.name}</span>
                      <span className="block text-xs text-muted">
                        ★ {formatRating(location.avg_rating)} · {ratingCountLabel(location.rating_count)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </Dropdown>
  )
}
