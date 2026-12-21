import { useRef } from 'react'
import { useScrollFish } from '../../hooks/useScrollFish'
import { FISH_SHAPES } from './fishJumps'

// The hero's fish, a smuđ, as the scroll marker
const FISH = FISH_SHAPES.smudj

/**
 * A smuđ swimming beside the scrollbar, level with its handle: it heads down or up as the page
 * scrolls, wiggling and beating its tail, leaves a wake of rings, and turns to face the page and
 * treads water when the page stops. Decorative: the real scrollbar stays.
 */
export function ScrollFish() {
  const fishRef = useRef<HTMLDivElement>(null)
  const layerRef = useRef<HTMLDivElement>(null)
  useScrollFish(fishRef, layerRef)

  return (
    <div aria-hidden className="pointer-events-none fixed inset-y-0 right-0 z-[900] hidden w-28 xl:block">
      <div ref={layerRef} className="absolute inset-0 overflow-hidden" />

      <div ref={fishRef} className="group absolute top-0 right-0 grid size-11 place-items-center">
        {/* Faces down (90°) or up (270°, mirrored so its back stays outward), or the page (180°) at rest */}
        <svg
          viewBox="-50 -25 92 50"
          className="h-6 w-11 rotate-90 drop-shadow-[0_2px_3px_rgb(12_36_56/0.25)] transition-[rotate,scale] duration-500 ease-out-soft group-data-[dir=rest]:rotate-180 group-data-[dir=rest]:-scale-y-100 group-data-[dir=up]:rotate-270 group-data-[dir=up]:-scale-y-100"
        >
          <g className="animate-[fish-idle_1.8s_ease-in-out_infinite_alternate] group-data-[swimming]:animate-none">
            <path d={FISH.fins} fill="var(--color-brand-300)" />
            <path
              d={FISH.tail}
              fill="var(--color-brand-300)"
              className="origin-right animate-[tail-flap_0.42s_ease-in-out_infinite_alternate] [transform-box:fill-box] group-data-[swimming]:animate-[tail-flap_0.14s_ease-in-out_infinite_alternate]"
            />
            <path d={FISH.body} fill="white" stroke="var(--color-brand-700)" strokeWidth={3} />
            <path d={FISH.back} fill="var(--color-brand-400)" />
            <circle cx={FISH.eye.x} cy={FISH.eye.y} r={FISH.eye.r + 0.6} fill="var(--color-brand-900)" />
          </g>
        </svg>
      </div>
    </div>
  )
}
