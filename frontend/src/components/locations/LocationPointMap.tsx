import { Marker } from 'maplibre-gl'
import { useEffect, useRef } from 'react'
import { useMapLibre } from '../../hooks/useMapLibre'
import { Icon } from '../ui/Icon'
import { PIN_COLOR, PIN_SELECTED_COLOR, pinSvg, SERBIA_LNG_LAT_BOUNDS } from './mapStyle'

export type LngLat = { latitude: number; longitude: number }

export type LocationPointMapProps = {
  point: LngLat | null
  // Given: a picker (click the map or drag the pin to move it). Omitted: just shows the spot.
  onChange?: (point: LngLat) => void
  label: string
  className?: string
}

const DETAIL_ZOOM = 12

// A small map with one pin: the spot on the detail page, or the coordinate picker in the form
export function LocationPointMap({ point, onChange, label, className = '' }: LocationPointMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const picker = onChange !== undefined
  const { map, supported } = useMapLibre(
    containerRef,
    point
      ? { center: [point.longitude, point.latitude], zoom: DETAIL_ZOOM, cooperativeGestures: !picker }
      : { bounds: SERBIA_LNG_LAT_BOUNDS, fitBoundsOptions: { padding: 20 }, cooperativeGestures: !picker },
  )

  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  })

  // One marker for the map's lifetime, moved as the point changes
  const markerRef = useRef<Marker | null>(null)
  useEffect(() => {
    if (!map) return
    // On a small map the open attribution covers half of it; it stays one click away behind (i)
    map.getContainer().querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show')
    const element = document.createElement('div')
    element.innerHTML = pinSvg(picker ? PIN_SELECTED_COLOR : PIN_COLOR, 30, 40)
    element.style.cursor = picker ? 'grab' : 'default'
    const marker = new Marker({ element, anchor: 'bottom', draggable: picker })
    const report = () => {
      const { lat, lng } = marker.getLngLat()
      onChangeRef.current?.({ latitude: round(lat), longitude: round(lng) })
    }
    marker.on('dragend', report)
    markerRef.current = marker

    const onClick = (event: { lngLat: { lat: number; lng: number } }) => {
      marker.setLngLat(event.lngLat).addTo(map)
      report()
    }
    if (picker) {
      map.on('click', onClick)
      map.getCanvas().style.cursor = 'crosshair'
    }
    return () => {
      map.off('click', onClick)
      marker.remove()
      markerRef.current = null
    }
  }, [map, picker])

  // The point changed from outside (typed into the number fields): move the pin and follow it
  useEffect(() => {
    const marker = markerRef.current
    if (!map || !marker) return
    if (!point) {
      marker.remove()
      return
    }
    const current = marker.getLngLat() as ReturnType<Marker['getLngLat']> | undefined
    marker.setLngLat([point.longitude, point.latitude]).addTo(map)
    const moved = !current || round(current.lat) !== point.latitude || round(current.lng) !== point.longitude
    if (moved && !map.getBounds().contains([point.longitude, point.latitude])) {
      map.easeTo({ center: [point.longitude, point.latitude] })
    }
  }, [map, point])

  return (
    <div className={`relative overflow-hidden rounded-3xl bg-brand-50 ring-1 ring-ink/10 ${className}`}>
      <div ref={containerRef} className="size-full" role="region" aria-label={label} />
      {!supported && (
        <div className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted">
          <span className="flex flex-col items-center gap-2">
            <Icon name="map" />
            Mapa ne može da se prikaže u ovom pregledaču.
          </span>
        </div>
      )}
    </div>
  )
}

// The backend keeps coordinates as numbers; six decimals is about 10 cm, more is noise
const round = (value: number) => Math.round(value * 1e6) / 1e6
