import { divIcon, latLngBounds } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect } from 'react'
import { MapContainer, Marker, Polygon, Polyline, Tooltip, useMap } from 'react-leaflet'
import type { MapSpot } from './homeContent'
import { SERBIA_BORDER, SERBIA_BOUNDS } from './serbiaBorder'
import { SERBIA_RIVERS, type River } from './serbiaRivers'

export type SerbiaMapProps = {
  spots: MapSpot[]
  className?: string
}

// No tile layer: Serbia is drawn as one white polygon on the section's blue, so the shape and the
// pins always line up, at any size (unlike a CSS clip-path laid over tiles).
const BOUNDS = latLngBounds(SERBIA_BOUNDS)

// A plain location pin, its tip on the spot; it lifts a little on hover
const PIN = divIcon({
  className: '',
  iconSize: [24, 32],
  iconAnchor: [12, 31],
  tooltipAnchor: [0, -30],
  html:
    '<svg viewBox="0 0 24 32" width="24" height="32" class="block origin-bottom transition-transform duration-200 ease-out-soft hover:-translate-y-0.5 hover:scale-110">' +
    '<path d="M12 31c-1-3.6-10-11.2-10-18.5a10 10 0 0 1 20 0C22 19.8 13 27.4 12 31Z" fill="#155d90"/>' +
    '<circle cx="12" cy="12.5" r="4" fill="#ffffff"/>' +
    '</svg>',
})

// Rivers in light brand blues on the white country: the Dunav widest, the small rivers hairlines
const RIVER_STYLE: Record<River['weight'], { color: string; weight: number }> = {
  3: { color: '#4a9bd6', weight: 3 },
  2: { color: '#7db9e4', weight: 2 },
  1: { color: '#aed4ef', weight: 1.4 },
}

export function SerbiaMap({ spots, className = '' }: SerbiaMapProps) {
  return (
    <MapContainer
      bounds={BOUNDS}
      boundsOptions={{ padding: [12, 12] }}
      zoomSnap={0}
      zoomControl={false}
      attributionControl={false}
      dragging={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      boxZoom={false}
      keyboard={false}
      style={{ background: 'transparent' }}
      className={`font-brand ${className}`}
    >
      <FitToSerbia />
      <Polygon
        positions={SERBIA_BORDER}
        interactive={false}
        pathOptions={{
          color: '#ffffff',
          weight: 1.5,
          fillColor: '#ffffff',
          fillOpacity: 1,
          lineJoin: 'round',
        }}
      />
      {SERBIA_RIVERS.map((river, i) => (
        <Polyline
          key={`${river.name}-${i}`}
          positions={river.path}
          interactive={false}
          pathOptions={{ ...RIVER_STYLE[river.weight], lineCap: 'round', lineJoin: 'round' }}
        />
      ))}
      {spots.map((spot) => (
        <Marker key={spot.name} position={spot.position} icon={PIN} title={spot.name} alt={spot.name}>
          <Tooltip direction="top" className="rounded-xl! border-0! px-3! py-2! font-brand! shadow-lg!">
            <span className="block font-bold text-ink">{spot.name}</span>
            <span className="block text-xs text-muted">{spot.water}</span>
          </Tooltip>
        </Marker>
      ))}
    </MapContainer>
  )
}

// Keeps the whole country in view when the box changes size (columns stacking, window resizing)
function FitToSerbia() {
  const map = useMap()

  useEffect(() => {
    const fit = () => {
      map.invalidateSize({ animate: false })
      map.fitBounds(BOUNDS, { padding: [12, 12], animate: false })
    }
    const observer = new ResizeObserver(fit)
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])

  return null
}
