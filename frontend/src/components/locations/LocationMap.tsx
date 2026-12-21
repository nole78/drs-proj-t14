import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent } from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import type { Bbox } from '../../api/locations'
import type { LocationSummaryDTO } from '../../dtos/location'
import { useMapLibre } from '../../hooks/useMapLibre'
import { addPinImages, CLUSTER_MAX_ZOOM, SERBIA_LNG_LAT_BOUNDS } from './mapStyle'

export type LocationMapProps = {
  locations: LocationSummaryDTO[]
  selectedId: number | null
  // After the map stops moving: the visible area and zoom
  onViewChange: (view: Bbox, zoom: number) => void
  // The pin under the mouse, or null when the mouse leaves it
  onHover: (id: number | null) => void
  // A pin was clicked, or the empty map (null)
  onSelect: (id: number | null) => void
  onReady?: (map: MapLibreMap) => void
}

const SOURCE = 'locations'
const PINS = 'location-pins'
const CLUSTERS = 'location-clusters'

function toGeoJson(locations: LocationSummaryDTO[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: locations.map((location) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [location.longitude, location.latitude] },
      properties: { id: location.id, name: location.name },
    })),
  }
}

function viewOf(map: MapLibreMap): Bbox {
  const bounds = map.getBounds()
  return [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()]
}

// The full-screen map with the location pins. Pins are a GPU layer, not page elements, and
// close pins are grouped into clusters with a count (computed off the main thread by MapLibre).
export function LocationMap({ locations, selectedId, onViewChange, onHover, onSelect, onReady }: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { map, supported } = useMapLibre(containerRef, {
    bounds: SERBIA_LNG_LAT_BOUNDS,
    // Serbia, Kosovo included, as large as the window allows. A little room at the top, where the
    // search and filter pills float; the pills are transparent between them, so the map shows through.
    fitBoundsOptions: { padding: { top: 72, bottom: 8, left: 12, right: 12 } },
    minZoom: 3,
    maxZoom: 17,
  })

  // The callbacks and pins change on every render; the map listeners read the latest from refs
  const handlers = useRef({ onViewChange, onHover, onSelect, onReady })
  const locationsRef = useRef(locations)
  useEffect(() => {
    handlers.current = { onViewChange, onHover, onSelect, onReady }
    locationsRef.current = locations
  })
  const hoveredRef = useRef<number | null>(null)
  // True once the pin layers exist (adding them waits for the pin images)
  const [layersReady, setLayersReady] = useState(false)

  // Sources, layers and listeners, once per map
  useEffect(() => {
    if (!map) return
    let cancelled = false

    const setup = async () => {
      await addPinImages(map)
      if (cancelled || map.getSource(SOURCE)) return

      map.addSource(SOURCE, {
        type: 'geojson',
        data: toGeoJson(locationsRef.current),
        cluster: true,
        clusterRadius: 44,
        clusterMaxZoom: CLUSTER_MAX_ZOOM,
        // Lets a pin be found by its location id (feature-state for hover, selection)
        promoteId: 'id',
      })
      map.addLayer({
        id: CLUSTERS,
        type: 'circle',
        source: SOURCE,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#1a73b0',
          'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 50, 26],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 3,
        },
      })
      map.addLayer({
        id: `${CLUSTERS}-count`,
        type: 'symbol',
        source: SOURCE,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 13,
          'text-allow-overlap': true,
        },
        paint: { 'text-color': '#ffffff' },
      })
      map.addLayer({
        id: PINS,
        type: 'symbol',
        source: SOURCE,
        filter: ['!', ['has', 'point_count']],
        layout: {
          'icon-image': 'pin',
          'icon-anchor': 'bottom',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
        paint: {},
      })
      setLayersReady(true)
      handlers.current.onViewChange(viewOf(map), map.getZoom())
    }

    const onMoveEnd = () => handlers.current.onViewChange(viewOf(map), map.getZoom())

    const onPinMove = (event: MapLayerMouseEvent) => {
      const id = Number(event.features?.[0]?.properties?.id)
      if (!Number.isFinite(id) || hoveredRef.current === id) return
      hoveredRef.current = id
      map.getCanvas().style.cursor = 'pointer'
      handlers.current.onHover(id)
    }
    const onPinLeave = () => {
      hoveredRef.current = null
      map.getCanvas().style.cursor = ''
      handlers.current.onHover(null)
    }
    const onClusterEnter = () => (map.getCanvas().style.cursor = 'pointer')
    const onClusterLeave = () => (map.getCanvas().style.cursor = '')

    const onClick = async (event: MapLayerMouseEvent) => {
      const [feature] = map.queryRenderedFeatures(event.point, { layers: [PINS, CLUSTERS] })
      if (!feature) {
        handlers.current.onSelect(null)
        return
      }
      if (feature.layer.id === CLUSTERS) {
        // Zoom in just far enough for the cluster to split
        const source = map.getSource<GeoJSONSource>(SOURCE)
        const zoom = await source?.getClusterExpansionZoom(feature.properties.cluster_id)
        const [lng, lat] = (feature.geometry as GeoJSON.Point).coordinates
        map.easeTo({ center: [lng, lat], zoom: zoom ?? map.getZoom() + 2 })
        return
      }
      handlers.current.onSelect(Number(feature.properties.id))
    }

    setup()
    map.on('moveend', onMoveEnd)
    map.on('mousemove', PINS, onPinMove)
    map.on('mouseleave', PINS, onPinLeave)
    map.on('mouseenter', CLUSTERS, onClusterEnter)
    map.on('mouseleave', CLUSTERS, onClusterLeave)
    map.on('click', onClick)
    handlers.current.onReady?.(map)

    return () => {
      cancelled = true
      map.off('moveend', onMoveEnd)
      map.off('mousemove', PINS, onPinMove)
      map.off('mouseleave', PINS, onPinLeave)
      map.off('mouseenter', CLUSTERS, onClusterEnter)
      map.off('mouseleave', CLUSTERS, onClusterLeave)
      map.off('click', onClick)
      setLayersReady(false)
    }
  }, [map])

  // New pins: hand the whole set to the source (it re-clusters on its own)
  useEffect(() => {
    if (!map || !layersReady) return
    map.getSource<GeoJSONSource>(SOURCE)?.setData(toGeoJson(locations))
  }, [map, layersReady, locations])

  // The selected pin is drawn in orange
  useEffect(() => {
    if (!map || !layersReady) return
    map.setLayoutProperty(PINS, 'icon-image', [
      'case',
      ['==', ['get', 'id'], selectedId ?? -1],
      'pin-selected',
      'pin',
    ])
  }, [map, layersReady, selectedId])

  // MapLibre's CSS gives its container position: relative, so the full-screen placement is on a wrapper
  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="size-full" aria-label="Mapa ribolovnih lokacija" role="region" />
      {!supported && <MapUnsupported />}
    </div>
  )
}

// In place of the map when the browser has no WebGL2; search still lists locations
function MapUnsupported() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-brand-50 p-6 text-center">
      <div className="max-w-sm">
        <p className="text-lg font-bold text-ink">Mapa ne može da se prikaže</p>
        <p className="mt-2 text-sm text-muted">
          Vaš pregledač nema uključen WebGL2, koji mapa koristi za crtanje. Uključite hardversko ubrzanje u
          podešavanjima pregledača ili otvorite stranicu u drugom pregledaču. Pretraga lokacija i dalje radi.
        </p>
      </div>
    </div>
  )
}
