import { useRef } from 'react'
import { usePointerRipples, type PointerRipplesOptions } from '../../hooks/usePointerRipples'

export type PointerRipplesProps = PointerRipplesOptions

/**
 * Faint water rings that trail the mouse across the parent element. Put it first inside a
 * positioned parent that sets `isolate`, so the rings sit on its ground and under its content.
 */
export function PointerRipples(props: PointerRipplesProps) {
  const layerRef = useRef<HTMLDivElement>(null)
  usePointerRipples(layerRef, props)

  return <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" />
}
