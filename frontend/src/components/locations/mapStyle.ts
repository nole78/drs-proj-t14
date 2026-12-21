import type { ExpressionSpecification, LngLatBoundsLike, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl'
import { SERBIA_BORDER, SERBIA_BOUNDS } from '../home/serbiaBorder'

// Our own map style on OpenFreeMap's free vector tiles (OpenStreetMap data, no key needed).
// Water first: lakes and rivers in the brand blues, roads faint, few labels. Layer names follow
// the OpenMapTiles schema (openmaptiles.org/schema), which OpenFreeMap serves.

const BRAND_200 = '#aed4ef'
const BRAND_300 = '#7db9e4'
const BRAND_400 = '#4a9bd6'
const BRAND_700 = '#155d90'
const PAPER = '#f6f9fc'
const INK = '#0c2438'
const MUTED = '#566778'

// OpenStreetMap names in Serbia are often in Cyrillic; the tiles also carry a Latin version
const NAME: ExpressionSpecification = ['coalesce', ['get', 'name:latin'], ['get', 'name']]
const LINES: ExpressionSpecification = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false]
const AREAS: ExpressionSpecification = ['match', ['geometry-type'], ['Polygon', 'MultiPolygon'], true, false]

// The neighbours are faded so Serbia stands out; not hidden, because sea locations are valid too
const outsideSerbia: GeoJSON.Feature<GeoJSON.Polygon> = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'Polygon',
    coordinates: [
      [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]],
      SERBIA_BORDER.map(([lat, lng]) => [lng, lat]),
    ],
  },
}

// [west, south] and [east, north] for MapLibre (the welcome page keeps them as [lat, lng])
export const SERBIA_LNG_LAT_BOUNDS: LngLatBoundsLike = [
  [SERBIA_BOUNDS[0][1], SERBIA_BOUNDS[0][0]],
  [SERBIA_BOUNDS[1][1], SERBIA_BOUNDS[1][0]],
]

export const MAP_STYLE: StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    openmaptiles: {
      type: 'vector',
      url: 'https://tiles.openfreemap.org/planet',
      attribution:
        '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> Podaci © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
    },
    outside_serbia: { type: 'geojson', data: outsideSerbia },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': PAPER } },
    {
      id: 'landcover_wood',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'landcover',
      filter: ['all', AREAS, ['==', ['get', 'class'], 'wood']],
      paint: { 'fill-color': '#e2eee2', 'fill-opacity': 0.7 },
    },
    {
      id: 'park',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'park',
      filter: AREAS,
      paint: { 'fill-color': '#e2eee2', 'fill-opacity': 0.5 },
    },
    {
      id: 'landuse_residential',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'landuse',
      filter: ['all', AREAS, ['==', ['get', 'class'], 'residential']],
      paint: { 'fill-color': '#e9edf2', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.4, 13, 0.8] },
    },
    {
      id: 'road_minor',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      minzoom: 12,
      filter: ['all', LINES, ['match', ['get', 'class'], ['minor', 'service', 'track'], true, false]],
      paint: { 'line-color': '#e6eaef', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.5, 16, 3] },
    },
    {
      id: 'road_secondary',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      minzoom: 9,
      filter: ['all', LINES, ['match', ['get', 'class'], ['secondary', 'tertiary'], true, false]],
      paint: { 'line-color': '#e1e6ec', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.4, 16, 4] },
    },
    {
      id: 'road_major',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'transportation',
      minzoom: 6,
      filter: ['all', LINES, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], true, false]],
      paint: { 'line-color': '#dbe1e8', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.4, 16, 5] },
    },
    // Water goes over the roads: the point of this map is lakes and rivers
    {
      id: 'water',
      type: 'fill',
      source: 'openmaptiles',
      'source-layer': 'water',
      filter: ['all', AREAS, ['!=', ['get', 'brunnel'], 'tunnel']],
      paint: { 'fill-color': BRAND_200, 'fill-outline-color': BRAND_300 },
    },
    {
      id: 'waterway_small',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'waterway',
      minzoom: 9,
      filter: ['all', LINES, ['!=', ['get', 'class'], 'river'], ['!=', ['get', 'brunnel'], 'tunnel']],
      paint: {
        'line-color': BRAND_300,
        'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.4, 13, 1.2, 17, 3],
      },
      layout: { 'line-cap': 'round', 'line-join': 'round' },
    },
    {
      id: 'waterway_river',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'waterway',
      filter: ['all', LINES, ['==', ['get', 'class'], 'river'], ['!=', ['get', 'brunnel'], 'tunnel']],
      paint: {
        'line-color': BRAND_400,
        'line-width': ['interpolate', ['exponential', 1.4], ['zoom'], 5, 1.2, 8, 2.2, 12, 4, 17, 10],
      },
      layout: { 'line-cap': 'round', 'line-join': 'round' },
    },
    {
      id: 'outside_serbia',
      type: 'fill',
      source: 'outside_serbia',
      paint: { 'fill-color': '#eef2f6', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0.75, 10, 0.4] },
    },
    {
      id: 'boundary_country',
      type: 'line',
      source: 'openmaptiles',
      'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
      paint: { 'line-color': '#9aabbb', 'line-width': 1, 'line-dasharray': [3, 2] },
    },
    {
      id: 'waterway_label',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'waterway',
      minzoom: 8,
      filter: ['all', LINES, ['==', ['get', 'class'], 'river']],
      layout: {
        'symbol-placement': 'line',
        'symbol-spacing': 400,
        'text-field': NAME,
        'text-font': ['Noto Sans Italic'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 8, 11, 14, 14],
        'text-letter-spacing': 0.05,
      },
      paint: { 'text-color': BRAND_700, 'text-halo-color': PAPER, 'text-halo-width': 1.5 },
    },
    {
      id: 'water_name',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'water_name',
      minzoom: 7,
      filter: ['match', ['geometry-type'], ['Point', 'MultiPoint'], true, false],
      layout: {
        'text-field': NAME,
        'text-font': ['Noto Sans Italic'],
        'text-size': 12,
        'text-max-width': 8,
      },
      paint: { 'text-color': BRAND_700, 'text-halo-color': BRAND_200, 'text-halo-width': 1 },
    },
    {
      id: 'place_village',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      minzoom: 11,
      filter: ['==', ['get', 'class'], 'village'],
      layout: { 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': 11 },
      paint: { 'text-color': MUTED, 'text-halo-color': PAPER, 'text-halo-width': 1.2 },
    },
    {
      id: 'place_town',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      minzoom: 8,
      filter: ['==', ['get', 'class'], 'town'],
      layout: { 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': 12 },
      paint: { 'text-color': MUTED, 'text-halo-color': PAPER, 'text-halo-width': 1.2 },
    },
    {
      id: 'place_city',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      minzoom: 5,
      filter: ['==', ['get', 'class'], 'city'],
      layout: {
        'text-field': NAME,
        'text-font': ['Noto Sans Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 5, 11, 10, 15],
      },
      paint: { 'text-color': INK, 'text-halo-color': PAPER, 'text-halo-width': 1.5 },
    },
    {
      id: 'place_country',
      type: 'symbol',
      source: 'openmaptiles',
      'source-layer': 'place',
      maxzoom: 8,
      filter: ['==', ['get', 'class'], 'country'],
      layout: {
        'text-field': NAME,
        'text-font': ['Noto Sans Bold'],
        'text-size': 12,
        'text-transform': 'uppercase',
        'text-letter-spacing': 0.15,
      },
      paint: { 'text-color': '#9aabbb', 'text-halo-color': PAPER, 'text-halo-width': 1.5 },
    },
  ],
}

// Up to this zoom, pins close together merge into a numbered circle
export const CLUSTER_MAX_ZOOM = 12

export const PIN_COLOR = BRAND_700
export const PIN_SELECTED_COLOR = '#d9480f'

// The location pin from the welcome page (components/home/SerbiaMap.tsx), tip at the bottom centre
export const pinSvg = (fill: string, width = 48, height = 64) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 32" width="${width}" height="${height}">` +
  `<path d="M12 31c-1-3.6-10-11.2-10-18.5a10 10 0 0 1 20 0C22 19.8 13 27.4 12 31Z" fill="${fill}" stroke="#ffffff" stroke-width="1.5"/>` +
  `<circle cx="12" cy="12.5" r="4" fill="#ffffff"/></svg>`

// The pin as an image the map can draw thousands of times on the GPU.
// Drawn at twice the size for sharp edges on high-DPI screens.
export async function addPinImages(map: MapLibreMap): Promise<void> {
  const pin = (fill: string) => pinSvg(fill)

  const load = async (name: string, svg: string) => {
    if (map.hasImage(name)) return
    const image = new Image(48, 64)
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    await image.decode()
    if (!map.hasImage(name)) map.addImage(name, image, { pixelRatio: 2 })
  }

  await Promise.all([load('pin', pin(PIN_COLOR)), load('pin-selected', pin(PIN_SELECTED_COLOR))])
}
