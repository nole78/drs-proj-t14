import type { Bbox } from '../api/locations'

// [west, south, east, north] helpers for deciding when the map needs new pins

export function containsBbox(outer: Bbox, inner: Bbox): boolean {
  return outer[0] <= inner[0] && outer[1] <= inner[1] && outer[2] >= inner[2] && outer[3] >= inner[3]
}

export function bboxArea(bbox: Bbox): number {
  return (bbox[2] - bbox[0]) * (bbox[3] - bbox[1])
}

// The area to load for a view: the view grown by half its size on every side, then rounded
// outwards to a grid. Small pans stay inside it (no request), and returning to a place gives the
// same rounded box, so TanStack Query answers from its cache.
export function areaToLoad(view: Bbox): Bbox {
  const width = view[2] - view[0]
  const height = view[3] - view[1]
  const span = Math.max(width, height)
  const step = span > 4 ? 1 : span > 1 ? 0.25 : span > 0.2 ? 0.05 : 0.01
  const down = (value: number) => Math.floor(value / step) * step
  const up = (value: number) => Math.ceil(value / step) * step
  return [
    Math.max(-180, down(view[0] - width / 2)),
    Math.max(-90, down(view[1] - height / 2)),
    Math.min(180, up(view[2] + width / 2)),
    Math.min(90, up(view[3] + height / 2)),
  ]
}
