import { useEffect, useRef, useState } from 'react'
import type { LocationSummaryDTO } from '../../dtos/location'
import { Icon } from '../ui/Icon'
import { BadgeList } from './BadgeList'
import { formatRating, WATER_TYPE_LABELS } from './locationLabels'

export type MapSearchProps = {
  // The search in the address; the box shows it and reports changes after a short pause
  value: string
  onSearch: (text: string) => void
  onOpenMenu: () => void
  // Results for the current search (null while there is no search)
  results: LocationSummaryDTO[] | null
  truncated: boolean
  loading: boolean
  // The search request failed (results is then empty, but that doesn't mean nothing matched)
  error: boolean
  onPick: (location: LocationSummaryDTO) => void
}

const DEBOUNCE_MS = 300

// The search box at the top left, Google Maps style: ☰ for the menu, the text field, and the
// results underneath while there is a search. The search covers all of Serbia, not only the view.
export function MapSearch({ value, onSearch, onOpenMenu, results, truncated, loading, error, onPick }: MapSearchProps) {
  const [text, setText] = useState(value)

  // A change from outside (Back, a cleared filter) shows in the box. Adjusted while rendering,
  // the way React recommends, instead of in an effect that would render twice.
  // The box's own search coming back (trimmed) is skipped: it would drop the space after
  // "Dunav " while the user is still typing.
  const [shownValue, setShownValue] = useState(value)
  if (value !== shownValue) {
    setShownValue(value)
    if (text.trim() !== value) setText(value)
  }

  // The page passes a new onSearch on every render (a hover, a finished fetch); read from a ref, it
  // can't restart the timer below
  const onSearchRef = useRef(onSearch)
  useEffect(() => {
    onSearchRef.current = onSearch
  })

  // One request after typing stops, not one per letter
  useEffect(() => {
    if (text.trim() === value) return
    const timer = setTimeout(() => onSearchRef.current(text.trim()), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [text, value])

  return (
    <div className="w-full sm:w-[22rem]">
      <div className="flex h-12 items-center gap-1 rounded-full bg-white pr-2 pl-1 shadow-[0_1px_3px_rgb(12_36_56/0.12),0_6px_20px_-8px_rgb(12_36_56/0.3)] focus-within:ring-2 focus-within:ring-brand-500">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Otvori meni"
          className="grid size-10 shrink-0 place-items-center rounded-full text-ink/70 hover:bg-brand-50 hover:text-ink"
        >
          <Icon name="menu" />
        </button>
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Pretraži lokacije"
          aria-label="Pretraži lokacije po nazivu"
          maxLength={100}
          className="h-full min-w-0 flex-1 bg-transparent text-[0.95rem] text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
        />
        {text ? (
          <button
            type="button"
            onClick={() => {
              setText('')
              onSearch('')
            }}
            aria-label="Obriši pretragu"
            className="grid size-9 place-items-center rounded-full text-muted hover:bg-brand-50 hover:text-ink"
          >
            <Icon name="close" size={18} />
          </button>
        ) : (
          <Icon name="search" className="mr-2 text-muted" />
        )}
      </div>

      {results && (
        <div className="mt-2 max-h-[min(60svh,28rem)] overflow-y-auto rounded-2xl bg-white p-2 shadow-[0_8px_30px_-8px_rgb(12_36_56/0.35)]">
          {error ? (
            <p className="px-3 py-3 text-sm text-muted">Pretraga trenutno nije dostupna. Pokušajte ponovo.</p>
          ) : loading && results.length === 0 ? (
            <p className="px-3 py-3 text-sm text-muted">Pretraga…</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-3 text-sm text-muted">Nema lokacija sa tim nazivom.</p>
          ) : (
            <ul aria-label="Rezultati pretrage">
              {results.map((location) => (
                <li key={location.id}>
                  <button
                    type="button"
                    onClick={() => onPick(location)}
                    className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-brand-50"
                  >
                    <Icon name="pin" className="mt-0.5 text-brand-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">{location.name}</span>
                      <span className="block text-sm text-muted">
                        {WATER_TYPE_LABELS[location.water_type]}
                        {location.avg_rating !== null && ` · ★ ${formatRating(location.avg_rating)}`}
                      </span>
                    </span>
                    <BadgeList codes={location.badges} size={18} className="mt-1 shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {truncated && <p className="px-3 pt-1 pb-2 text-xs text-muted">Prikazano je prvih 500. Precizirajte naziv.</p>}
        </div>
      )}
    </div>
  )
}
