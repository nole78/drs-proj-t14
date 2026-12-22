import { useEffect, useRef, useState, type RefObject } from 'react'

export type SpawnerOptions<T> = {
  /** Shortest and longest wait between two spawns, in ms */
  minGapMs: number
  maxGapMs: number
  /** How long one item stays mounted, in ms */
  lifetimeMs: (item: T) => number
  /** Most items alive at once */
  max: number
}

export type Spawned<T> = T & { key: number }

const between = (min: number, max: number) => min + Math.random() * (max - min)

/**
 * Spawns items from `create` at random intervals while `ref` is on screen, and drops each one
 * when its lifetime ends. Nothing spawns under reduced motion or in a hidden tab.
 */
export function useRandomSpawner<T extends object>(
  ref: RefObject<Element | null>,
  create: () => T,
  options: SpawnerOptions<T>,
): Spawned<T>[] {
  const [items, setItems] = useState<Spawned<T>[]>([])
  const latest = useRef({ create, options })

  useEffect(() => {
    latest.current = { create, options }
  })

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const removals = new Set<ReturnType<typeof setTimeout>>()
    let timer: ReturnType<typeof setTimeout> | undefined
    let visible = false
    let nextKey = 0

    const canRun = () => visible && !reduce.matches && !document.hidden

    const spawn = () => {
      const { create: make, options: opts } = latest.current
      const item: Spawned<T> = { ...make(), key: ++nextKey }
      setItems((list) => (list.length >= opts.max ? list : [...list, item]))
      const removal = setTimeout(() => {
        setItems((list) => list.filter((i) => i.key !== item.key))
        removals.delete(removal)
      }, opts.lifetimeMs(item))
      removals.add(removal)
      schedule(between(opts.minGapMs, opts.maxGapMs))
    }

    const schedule = (wait: number) => {
      clearTimeout(timer)
      if (canRun()) timer = setTimeout(spawn, wait)
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      // The first one comes soon after the element scrolls into view
      schedule(600)
    })
    observer.observe(el)

    const onChange = () => schedule(600)
    document.addEventListener('visibilitychange', onChange)
    reduce.addEventListener('change', onChange)

    return () => {
      observer.disconnect()
      clearTimeout(timer)
      removals.forEach(clearTimeout)
      document.removeEventListener('visibilitychange', onChange)
      reduce.removeEventListener('change', onChange)
    }
  }, [ref])

  return items
}
