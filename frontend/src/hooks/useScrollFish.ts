import { useEffect, type RefObject } from 'react'
import { dropRipple } from '../utils/ripples'

// Half the fish's box, in px; it is centred this far in from the right edge
const HALF = 22
// Distance the fish swims between two rings of its wake
const WAKE_SPACING = 26

/**
 * Keeps `fishRef` level with the scrollbar's handle: its centre follows the middle of the handle,
 * easing after it instead of jumping, with a sideways wiggle while it swims. Behind it, rings drop
 * into `layerRef` (a fixed, full-height layer) every few px it moves, and now and then while it
 * rests. Writes styles straight to the elements, so scrolling never re-renders. Under reduced
 * motion it goes straight to its place and leaves no rings.
 *
 * Sets on the fish: `data-dir` ("down", "up" or "rest", for which way it faces) and
 * `data-swimming` while it moves.
 */
export function useScrollFish(fishRef: RefObject<HTMLElement | null>, layerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const fish = fishRef.current
    const layer = layerRef.current
    if (!fish || !layer) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let current = Number.NaN
    let travelled = 0
    let lastScroll = window.scrollY
    let frame = 0
    let idleTimer = 0

    // The middle of the scrollbar's handle: the handle is as long as the share of the page on
    // screen and moves down the free part of the track as the page scrolls
    const target = () => {
      const view = window.innerHeight
      const page = document.documentElement.scrollHeight
      const handle = page > view ? (view * view) / page : view
      const progress = page > view ? Math.min(1, Math.max(0, window.scrollY / (page - view))) : 0
      const middle = progress * (view - handle) + handle / 2
      return Math.min(view - HALF - 6, Math.max(HALF + 6, middle))
    }

    const ring = (size: number) => dropRipple(layer, layer.clientWidth - HALF, current, size, 'pointer-ripple wake-ripple', 12)

    const step = (time: number) => {
      const goal = target()
      const gap = goal - current
      const settled = Number.isNaN(current) || reduce.matches || Math.abs(gap) < 0.4
      const next = settled ? goal : current + gap * 0.14
      if (!Number.isNaN(current) && !reduce.matches) {
        travelled += Math.abs(next - current)
        if (travelled >= WAKE_SPACING) {
          travelled = 0
          ring(44 + Math.random() * 30)
        }
      }
      current = next
      const wiggle = settled ? 0 : Math.sin(time / 60) * Math.min(4, Math.abs(gap) / 10)
      fish.style.translate = `${wiggle.toFixed(2)}px ${(current - HALF).toFixed(1)}px`
      fish.toggleAttribute('data-swimming', !settled)
      if (settled) fish.dataset.dir = 'rest'
      frame = settled ? 0 : requestAnimationFrame(step)
    }

    const wake = () => {
      const y = window.scrollY
      if (y !== lastScroll) fish.dataset.dir = y > lastScroll ? 'down' : 'up'
      lastScroll = y
      if (!frame) frame = requestAnimationFrame(step)
    }

    // A small ring now and then while it rests, as if it were treading water
    const idle = () => {
      if (!reduce.matches && !frame && document.visibilityState === 'visible') ring(30 + Math.random() * 16)
      idleTimer = window.setTimeout(idle, 1800 + Math.random() * 1600)
    }

    fish.dataset.dir = 'rest'
    wake()
    idleTimer = window.setTimeout(idle, 1500)
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    const observer = new ResizeObserver(wake)
    observer.observe(document.body)

    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(idleTimer)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
      observer.disconnect()
      layer.replaceChildren()
    }
  }, [fishRef, layerRef])
}
