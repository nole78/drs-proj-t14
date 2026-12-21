import type { CSSProperties } from 'react'

// The fishing line, float and hook, shared by the Kako radi steps and the scroll fish.
// `light` is drawn in white for the blue section; `dark` in navy, so it reads on white and blue alike.
export type TackleTone = 'light' | 'dark'

const INK = '#0c2438'

const TONES: Record<TackleTone, { line: string; lineOpacity: number; floatTop: string; floatBottom: string; hook: string }> = {
  light: { line: 'white', lineOpacity: 0.55, floatTop: 'white', floatBottom: INK, hook: 'white' },
  dark: { line: INK, lineOpacity: 0.45, floatTop: 'white', floatBottom: INK, hook: INK },
}

export type TackleProps = {
  tone?: TackleTone
  /** Size and place; the line is 14px wide, the float 20 x 36, the hook 20 x 32 */
  className?: string
  style?: CSSProperties
}

// Two waves of slack line that start and end on the centre, so the ends meet a float's stem or
// the hook's eye; the drawing stretches to the element's height and the stroke keeps its width
export function FishingLine({ tone = 'light', className, style }: TackleProps) {
  const { line, lineOpacity } = TONES[tone]
  return (
    <svg viewBox="0 0 14 100" preserveAspectRatio="none" aria-hidden className={className} style={style}>
      <path
        d="M7 0C12 8 12 17 7 25S2 42 7 50s5 17 0 25-5 17 0 25"
        fill="none"
        stroke={line}
        strokeOpacity={lineOpacity}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export function FishingFloat({ tone = 'light', className, style }: TackleProps) {
  const { line, floatTop, floatBottom } = TONES[tone]
  return (
    <svg viewBox="0 0 20 36" aria-hidden className={className} style={style}>
      <path d="M10 0v8" stroke={line} strokeWidth="1.5" />
      <path
        d="M10 7c5.5 0 8 6 8 11H2c0-5 2.5-11 8-11Z"
        fill={floatTop}
        stroke={tone === 'dark' ? INK : 'none'}
        strokeWidth="1.2"
      />
      <path d="M2 18h16c0 6-3.5 11-8 11s-8-5-8-11Z" fill={floatBottom} />
      <path d="M10 29v7" stroke={line} strokeWidth="1.5" />
    </svg>
  )
}

export function FishingHook({ tone = 'light', className, style }: TackleProps) {
  return (
    <svg
      viewBox="-1 0 20 30"
      aria-hidden
      className={className}
      style={style}
      fill="none"
      stroke={TONES[tone].hook}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 0v19a5 5 0 0 1-10 0v-5l3 3" />
    </svg>
  )
}
