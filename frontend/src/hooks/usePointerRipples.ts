import { useEffect, type RefObject } from 'react'
import { dropRipple } from '../utils/ripples'

export type PointerRipplesOptions = {
  /** Distance the pointer travels between two ripples, in px */
  spacing?: number
  /** Smallest and largest ripple, in px */
  minSize?: number
  maxSize?: number
  /** Ripples alive at once; the oldest goes first */
  max?: number
}

/**
 * Leaves faint rings on the water behind a mouse moving over the layer's parent.
 * The rings live in `layerRef` (an empty, pointer-transparent element React never renders
 * children into); each removes itself when its animation ends. Mouse only, and nothing under
 * reduced motion.
 */
export function usePointerRipples(
  layerRef: RefObject<HTMLElement | null>,
  { spacing = 34, minSize = 46, maxSize = 96, max = 18 }: PointerRipplesOptions = {},
) {
  useEffect(() => {
    const layer = layerRef.current
    const area = layer?.parentElement
    if (!layer || !area) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let lastX = Number.NaN
    let lastY = Number.NaN

    const drop = (x: number, y: number) =>
      dropRipple(layer, x, y, minSize + Math.random() * (maxSize - minSize), 'pointer-ripple', max)

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || reduce.matches) return
      const box = layer.getBoundingClientRect()
      const x = e.clientX - box.left
      const y = e.clientY - box.top
      if (Math.hypot(x - lastX, y - lastY) < spacing) return
      lastX = x
      lastY = y
      drop(x, y)
    }

    const onLeave = () => {
      lastX = Number.NaN
      lastY = Number.NaN
    }

    area.addEventListener('pointermove', onMove, { passive: true })
    area.addEventListener('pointerleave', onLeave)
    return () => {
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerleave', onLeave)
      layer.replaceChildren()
    }
  }, [layerRef, spacing, minSize, maxSize, max])
}
