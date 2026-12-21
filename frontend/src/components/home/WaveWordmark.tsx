import { useId, useRef, type CSSProperties } from 'react'
import { useRandomSpawner } from '../../hooks/useRandomSpawner'
import { createFishJump, FISH_SHAPES, fishJumpLifetimeMs, type Droplet, type FishJump, type FishShape } from './fishJumps'

export type WaveWordmarkProps = {
  word: string
  className?: string
}

// Drawing units: the word spans 1200 x 280, the water's surface sits at WATER_Y
const WIDTH = 1200
const HEIGHT = 280
const WATER_Y = 150
const TEXT_Y = HEIGHT - 42

/** A wave across two widths of the word, so sliding it left by one width loops without a seam */
function wavePath(amplitude: number, wavelength: number, offset: number): string {
  const half = wavelength / 2
  let d = `M${-offset} ${WATER_Y} q${half / 2} ${-amplitude} ${half} 0`
  for (let x = half; x < WIDTH * 2 + wavelength; x += half) d += ` t${half} 0`
  return `${d} V${HEIGHT} H${-offset} Z`
}

const FRONT_WAVE = wavePath(16, 240, 0)
const BACK_WAVE = wavePath(22, 300, 80)

const SPAWN = { minGapMs: 650, maxGapMs: 2600, lifetimeMs: fishJumpLifetimeMs, max: 4 }

/**
 * The name set large, with water drifting through the bottom of its letters and fish of
 * different kinds jumping out of it at random, throwing spray. Decorative; under reduced motion
 * the water rests and no fish jumps.
 */
export function WaveWordmark({ word, className = '' }: WaveWordmarkProps) {
  const id = useId()
  const wordClip = `${id}-word`
  const svgRef = useRef<SVGSVGElement>(null)
  const jumps = useRandomSpawner(svgRef, createFishJump, SPAWN)

  const text = (
    <text
      x={WIDTH / 2}
      y={TEXT_Y}
      textAnchor="middle"
      textLength={WIDTH - 20}
      lengthAdjust="spacingAndGlyphs"
      fontSize={300}
      fontWeight={800}
    >
      {word}
    </text>
  )

  return (
    <svg ref={svgRef} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden className={`block w-full overflow-visible ${className}`}>
      <defs>
        <clipPath id={wordClip}>{text}</clipPath>
      </defs>

      {/* The dry letters */}
      <g fill="white" fillOpacity={0.08}>
        {text}
      </g>

      {/* The water inside them */}
      <g clipPath={`url(#${wordClip})`}>
        <g className="motion-safe:animate-wave-back">
          <path d={BACK_WAVE} fill="white" fillOpacity={0.12} />
        </g>
        <g className="motion-safe:animate-wave-front">
          <path d={FRONT_WAVE} fill="white" fillOpacity={0.2} />
        </g>
      </g>

      {/* Fish, drawn over everything */}
      {jumps.map((jump) => (
        <JumpingFish key={jump.key} jump={jump} />
      ))}
    </svg>
  )
}

type Vars = CSSProperties & Record<`--${string}`, string>

function JumpingFish({ jump }: { jump: FishJump }) {
  const shape = FISH_SHAPES[jump.species]
  const t = `${jump.durationS}s`
  const flight: Vars = {
    '--d': `${jump.distance}px`,
    '--h': `${jump.height}px`,
    '--tilt-from': `${jump.tiltFrom}deg`,
    '--tilt-to': `${jump.tiltTo}deg`,
    animation: `jump-x ${t} linear both, jump-fade ${t} linear both`,
  }

  return (
    <g transform={`translate(${jump.x} ${WATER_Y + 2})`}>
      <g transform={`scale(${jump.dir} 1)`}>
        <Ripple delayS={0} scale={jump.scale} />
        <Ripple delayS={jump.durationS * 0.9} scale={jump.scale} x={jump.distance} />
        <Spray drops={jump.takeoff} />
        <g transform={`translate(${jump.distance} 0)`}>
          <Spray drops={jump.landing} />
        </g>

        <g style={flight}>
          <g style={{ animation: `jump-y ${t} both` }}>
            <g style={{ animation: `jump-tilt ${t} linear both` }}>
              <g transform={`scale(${jump.scale})`}>
                <FishDrawing shape={shape} />
                <Trail x={shape.tailX} />
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

// One fish, back to front: fins, the flapping tail, a pale belly under a blue-tinted back,
// markings, fine lines and the eye with its catch-light
function FishDrawing({ shape }: { shape: FishShape }) {
  const line = 'var(--color-brand-800)'
  return (
    <>
      <path d={shape.fins} fill="var(--color-brand-100)" fillOpacity={0.85} />
      <path d={shape.rays} fill="none" stroke={line} strokeOpacity={0.3} strokeWidth={0.6} strokeLinecap="round" />
      <path
        d={shape.tail}
        fill="var(--color-brand-100)"
        fillOpacity={0.9}
        className="origin-right [transform-box:fill-box]"
        style={{ animation: 'tail-flap 0.24s ease-in-out infinite alternate' }}
      />
      <path d={shape.body} fill="white" />
      <path d={shape.back} fill="var(--color-brand-200)" fillOpacity={0.9} />
      {shape.bars && <path d={shape.bars} fill="none" stroke="var(--color-brand-400)" strokeOpacity={0.35} strokeWidth={2.2} strokeLinecap="round" />}
      {shape.spots?.map(([cx, cy, r]) => (
        <ellipse key={`${cx},${cy}`} cx={cx} cy={cy} rx={r * 1.3} ry={r} fill="var(--color-brand-300)" fillOpacity={0.7} />
      ))}
      <path d={shape.details} fill="none" stroke={line} strokeOpacity={0.35} strokeWidth={0.7} strokeLinecap="round" />
      {shape.whiskers && (
        <path d={shape.whiskers} fill="none" stroke="white" strokeOpacity={0.85} strokeWidth={1.1} strokeLinecap="round" />
      )}
      <circle cx={shape.eye.x} cy={shape.eye.y} r={shape.eye.r} fill="var(--color-brand-900)" />
      <circle cx={shape.eye.x + shape.eye.r * 0.3} cy={shape.eye.y - shape.eye.r * 0.35} r={shape.eye.r * 0.35} fill="white" />
    </>
  )
}

function Spray({ drops }: { drops: Droplet[] }) {
  return (
    <>
      {drops.map((drop, i) => (
        <circle
          key={i}
          r={drop.r}
          fill="white"
          opacity={0}
          style={
            {
              '--dx': `${drop.dx}px`,
              '--h': `${drop.height}px`,
              animation: `droplet ${drop.durationS}s ${drop.delayS}s forwards`,
            } as Vars
          }
        />
      ))}
    </>
  )
}

// Three drops shed from the tail over and over while the fish flies
function Trail({ x }: { x: number }) {
  return (
    <>
      {[0, 0.16, 0.32].map((delay, i) => (
        <circle
          key={delay}
          cx={x}
          cy={i * 3 - 3}
          r={2.2 - i * 0.4}
          fill="white"
          style={{ animation: `trail 0.48s ${delay}s linear infinite` }}
        />
      ))}
    </>
  )
}

function Ripple({ delayS, scale, x = 0 }: { delayS: number; scale: number; x?: number }) {
  return (
    <ellipse
      cx={x}
      cy={0}
      rx={34 * scale}
      ry={6 * scale}
      fill="none"
      stroke="white"
      strokeOpacity={0.55}
      strokeWidth={2}
      opacity={0}
      className="origin-center [transform-box:fill-box]"
      style={{ animation: `ripple 0.9s ${delayS}s cubic-bezier(0.22, 1, 0.36, 1) forwards` }}
    />
  )
}
