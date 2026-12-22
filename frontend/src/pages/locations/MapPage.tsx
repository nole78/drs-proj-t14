import type { Map as MapLibreMap } from 'maplibre-gl'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { Bbox } from '../../api/locations'
import { NavDrawer } from '../../components/layout/NavDrawer'
import { AccountMenu } from '../../components/locations/AccountMenu'
import { LocationMap } from '../../components/locations/LocationMap'
import { LocationPreviewCard } from '../../components/locations/LocationPreviewCard'
import { MapFilterPills } from '../../components/locations/MapFilterPills'
import { MapSearch } from '../../components/locations/MapSearch'
import { CLUSTER_MAX_ZOOM } from '../../components/locations/mapStyle'
import { PopularMenu } from '../../components/locations/PopularMenu'
import { Icon } from '../../components/ui/Icon'
import { VerificationNav } from '../../components/verification/VerificationNav'
import type { LocationSummaryDTO, PopularLocationDTO } from '../../dtos/location'
import { UserRole } from '../../dtos/user'
import { useLocationFilters } from '../../hooks/useLocationFilters'
import { useLocationList } from '../../hooks/useLocations'
import { useSession } from '../../hooks/useSession'
import { areaToLoad, bboxArea, containsBbox } from '../../utils/bbox'

// A pin must stay under the mouse this long before its card opens, so sweeping across the map
// doesn't open (and load) a card for every pin on the way
const HOVER_DELAY_MS = 120

// The locations map: the whole screen is the map, with floating search, filters and account
// controls. Its route sits outside AppLayout (see router.tsx).
export function MapPage() {
  const { hasRole } = useSession()
  const [filters, setFilters] = useLocationFilters()
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // The area whose pins are loaded: bigger than the view, so small moves need no request
  const [area, setArea] = useState<Bbox | null>(null)
  const searching = filters.search !== ''
  // While searching, the search covers everywhere (no bbox); otherwise only the loaded area
  const list = useLocationList(filters, searching ? null : area, searching || area !== null)
  const pins = useMemo(() => list.data?.items ?? [], [list.data])
  const truncated = list.data?.truncated ?? false

  const truncatedRef = useRef(truncated)
  useEffect(() => {
    truncatedRef.current = truncated
  }, [truncated])
  const onViewChange = useCallback((view: Bbox) => {
    setArea((loaded) => {
      // Still inside what is loaded, and nothing was cut off: keep it, no request
      const zoomedIntoCutList = truncatedRef.current && loaded !== null && bboxArea(view) < bboxArea(loaded) / 4
      if (loaded && containsBbox(loaded, view) && !zoomedIntoCutList) return loaded
      return areaToLoad(view)
    })
  }, [])

  // Hover opens a passing preview; a click (or a pick from search or Popularno) selects
  const [hoveredId, setHoveredId] = useState<number | null>(null)
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const onHover = useCallback((id: number | null) => {
    clearTimeout(hoverTimer.current)
    if (id === null) setHoveredId(null)
    else hoverTimer.current = setTimeout(() => setHoveredId(id), HOVER_DELAY_MS)
  }, [])
  useEffect(() => () => clearTimeout(hoverTimer.current), [])

  const [selectedId, setSelectedId] = useState<number | null>(null)
  // A pick from Popularno may come before its pin is loaded; its data stands in until then
  const [pickedFallback, setPickedFallback] = useState<LocationSummaryDTO | null>(null)
  const findPin = (id: number | null) => (id === null ? undefined : pins.find((pin) => pin.id === id))
  const selected = findPin(selectedId) ?? (pickedFallback?.id === selectedId ? pickedFallback : undefined)
  const hovered = hoveredId !== selectedId ? findPin(hoveredId) : undefined

  const onSelect = useCallback((id: number | null) => {
    setSelectedId(id)
    setPickedFallback(null)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setSelectedId(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Past the zoom where pins still cluster, so the picked pin is drawn on its own (orange)
  const flyTo = (location: { id: number; latitude: number; longitude: number }) => {
    map?.flyTo({
      center: [location.longitude, location.latitude],
      zoom: Math.max(map.getZoom(), CLUSTER_MAX_ZOOM + 1),
      duration: 1200,
    })
    setSelectedId(location.id)
  }
  const pickSearchResult = (location: LocationSummaryDTO) => {
    setPickedFallback(location)
    flyTo(location)
  }
  const pickPopular = (location: PopularLocationDTO) => {
    setPickedFallback({ ...location, badges: [] })
    flyTo(location)
  }

  return (
    <div className="relative h-svh w-full overflow-hidden bg-paper font-brand text-ink antialiased">
      <title>Mapa lokacija · Ribarac</title>

      <LocationMap
        locations={pins}
        selectedId={selectedId}
        onViewChange={onViewChange}
        onHover={onHover}
        onSelect={onSelect}
        onReady={setMap}
      />

      {map && hovered && <LocationPreviewCard map={map} location={hovered} interactive={false} onClose={() => {}} />}
      {map && selected && (
        <LocationPreviewCard map={map} location={selected} interactive onClose={() => setSelectedId(null)} />
      )}

      {/* Top: search and filters on the left, the account on the right */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-2 p-3 pr-28 sm:p-4 sm:pr-44">
        <div className="pointer-events-auto flex w-full flex-wrap items-start gap-2">
          <MapSearch
            value={filters.search}
            // A new search is one Back step; editing a running one replaces it instead of adding a step per letter
            onSearch={(search) =>
              setFilters({ ...filters, search }, { replace: filters.search !== '' && search !== '' })
            }
            onOpenMenu={() => setDrawerOpen(true)}
            // Until the search answers, list.data is still the previous list (keepPreviousData): the
            // area's pins or an older search. Those aren't this search's results, so it shows as loading.
            results={searching ? (list.isPlaceholderData ? [] : pins) : null}
            truncated={searching && !list.isPlaceholderData && truncated}
            loading={list.isFetching}
            error={searching && list.isError}
            onPick={pickSearchResult}
          />
          <div className="flex flex-wrap items-center gap-2 sm:pt-1">
            <MapFilterPills filters={filters} onChange={setFilters} />
            <PopularMenu onPick={pickPopular} />
          </div>
        </div>
      </div>
      {/* On phones a column under the account circle, so the search keeps its width */}
      <div className="absolute top-3 right-3 z-20 flex flex-col-reverse items-center gap-1.5 sm:top-4 sm:right-4 sm:flex-row">
        <VerificationNav floating />
        <AccountMenu />
      </div>

      {/* Status under the top bar */}
      {!searching && (truncated || list.isError) && (
        <p
          role="status"
          className="pointer-events-none absolute top-36 left-1/2 z-10 -translate-x-1/2 rounded-full bg-ink/85 px-4 py-2 text-sm font-semibold text-white shadow-lg sm:top-24"
        >
          {list.isError ? 'Lokacije trenutno nisu dostupne' : 'Približite mapu da vidite sve lokacije'}
        </p>
      )}

      {/* Bottom: new location for authors on the left, zoom on the right */}
      {hasRole([UserRole.AUTHOR]) && (
        <Link
          to="/locations/new"
          className="absolute bottom-6 left-3 z-20 inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-5 font-bold text-white shadow-[0_8px_24px_-8px_rgb(12_36_56/0.5)] hover:bg-brand-700 sm:left-4"
        >
          <Icon name="plus" />
          Nova lokacija
        </Link>
      )}
      <div className="absolute right-3 bottom-10 z-20 flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_3px_rgb(12_36_56/0.12),0_6px_20px_-8px_rgb(12_36_56/0.3)] sm:right-4">
        <button
          type="button"
          onClick={() => map?.zoomIn()}
          aria-label="Uvećaj"
          className="grid size-11 place-items-center text-ink hover:bg-brand-50"
        >
          <Icon name="plus" />
        </button>
        <span className="mx-2 h-px bg-ink/10" />
        <button
          type="button"
          onClick={() => map?.zoomOut()}
          aria-label="Umanji"
          className="grid size-11 place-items-center text-ink hover:bg-brand-50"
        >
          <Icon name="minus" />
        </button>
      </div>

      <NavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  )
}
