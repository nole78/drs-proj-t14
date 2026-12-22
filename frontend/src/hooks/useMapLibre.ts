import { Map as MapLibreMap, setWorkerUrl, type MapOptions } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { MAP_STYLE } from '../components/locations/mapStyle'

// MapLibre draws tiles in a background worker. Vite bundles the library into its own folder, which
// breaks the worker's relative address, so the worker file's real URL is handed over explicitly.
setWorkerUrl(workerUrl)

// MapLibre draws with WebGL2. Every current browser has it, but it can be switched off (some
// locked-down or remote setups); then the page says so instead of crashing.
function hasWebGL2(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

export type MapLibreState = {
  // The map once its style has loaded (null before), so callers can add sources and layers
  map: MapLibreMap | null
  // False when the browser can't draw the map at all
  supported: boolean
}

// Creates a MapLibre map in the container once and removes it on unmount.
// Only the options of the first render are used: later changes go through the map's own methods.
export function useMapLibre(
  containerRef: RefObject<HTMLDivElement | null>,
  options: Omit<MapOptions, 'container' | 'style'>,
): MapLibreState {
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const [supported] = useState(hasWebGL2)
  const optionsRef = useRef(options)

  useEffect(() => {
    if (!containerRef.current || !supported) return
    const instance = new MapLibreMap({
      container: containerRef.current,
      style: MAP_STYLE,
      // A fishing map has no use for rotation or tilt; north stays up
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: { compact: true },
      ...optionsRef.current,
    })
    instance.touchZoomRotate.disableRotation()
    instance.on('load', () => setMap(instance))
    return () => {
      setMap(null)
      instance.remove()
    }
  }, [containerRef, supported])

  return { map, supported }
}
