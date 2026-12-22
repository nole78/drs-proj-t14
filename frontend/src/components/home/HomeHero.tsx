import type { CSSProperties } from 'react'
import { useSession } from '../../hooks/useSession'
import { ButtonLink } from '../ui/ButtonLink'
import { Icon } from '../ui/Icon'
import { PointerRipples } from '../ui/PointerRipples'
import { HOME_ROUTES } from './homeContent'

// Delay for one step of the entrance
const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` })

export function HomeHero() {
  const { isAuthenticated } = useSession()
  return (
    <section
      id="pocetak"
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden bg-paper pt-28 pb-16 sm:pt-32 lg:flex lg:min-h-svh lg:items-center lg:pt-24 lg:pb-12"
    >
      {/* Soft blue light the photo's ring sinks into */}
      <div
        aria-hidden
        className="absolute -top-40 -right-56 -z-10 size-[56rem] rounded-full bg-[radial-gradient(closest-side,var(--color-brand-100),transparent)] opacity-90"
      />
      <div
        aria-hidden
        className="absolute -bottom-64 -left-40 -z-10 size-[36rem] rounded-full bg-[radial-gradient(closest-side,var(--color-brand-50),transparent)]"
      />
      <PointerRipples />

      <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
        <div className="max-w-xl">
          <h1
            id="hero-title"
            className="text-[2.6rem] leading-[1.04] font-extrabold tracking-[-0.035em] text-ink sm:text-6xl lg:text-[4.1rem] motion-safe:animate-rise"
            style={delay(140)}
          >
            Pronađi mesto gde <span className="text-brand-500">riba zaista grize</span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted motion-safe:animate-rise" style={delay(240)}>
            Ribarac okuplja ribolovce koji dele proverena mesta na rekama, jezerima i moru. Uz svaku lokaciju piše
            koja riba se lovi, u kojoj sezoni, kojom tehnikom i sa kojim mamcem.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row motion-safe:animate-rise" style={delay(340)}>
            {isAuthenticated ? (
              <>
                <ButtonLink to="/locations" size="lg">
                  <Icon name="map" size={20} />
                  Otvori mapu uživo
                </ButtonLink>
                <ButtonLink to="/favorites" variant="secondary" size="lg">
                  <Icon name="heart" size={20} />
                  Omiljene
                </ButtonLink>
              </>
            ) : (
              <>
                <ButtonLink to={HOME_ROUTES.login} size="lg">
                  Prijavi se
                </ButtonLink>
                <ButtonLink to={HOME_ROUTES.register} variant="secondary" size="lg">
                  Pridruži se
                </ButtonLink>
              </>
            )}
          </div>
        </div>

        <HeroPhoto />
      </div>
    </section>
  )
}

// Wavy rings hugging the photo's top-left, drawn around the circle's centre (380, 380)
const RING_CENTRE = 380

function wavyArc(radius: number, amplitude: number, waves: number, fromDeg: number, toDeg: number): string {
  const points: string[] = []
  for (let deg = fromDeg; deg <= toDeg; deg += 1.5) {
    const t = (deg * Math.PI) / 180
    const r = radius + amplitude * Math.sin(t * waves)
    points.push(`${(RING_CENTRE + r * Math.cos(t)).toFixed(1)} ${(RING_CENTRE + r * Math.sin(t)).toFixed(1)}`)
  }
  return `M${points.join('L')}`
}

type WaveRing = { d: string; width: number; colour: string }

const WAVE_RINGS: WaveRing[] = [
  { d: wavyArc(328, 5, 16, 150, 292), width: 9, colour: 'var(--color-brand-500)' },
  { d: wavyArc(352, 6, 16, 160, 284), width: 6, colour: 'var(--color-brand-400)' },
  { d: wavyArc(373, 6, 16, 170, 276), width: 4, colour: 'var(--color-brand-300)' },
  { d: wavyArc(392, 6, 16, 182, 266), width: 3, colour: 'var(--color-brand-200)' },
]

// The catch in a full circle, with blue wave rings breaking over its top-left edge
function HeroPhoto() {
  return (
    <div className="relative mx-auto w-full max-w-[24rem] sm:max-w-[30rem] lg:mr-0 lg:max-w-[32rem] xl:max-w-[34rem]">
      {/* Solid blue disc behind, set down and right so a crescent shows */}
      <div
        aria-hidden
        className="absolute inset-0 translate-x-[4%] translate-y-[4%] rounded-full bg-brand-500 motion-safe:animate-photo-in"
        style={delay(200)}
      />
      <div
        className="group relative aspect-square overflow-hidden rounded-full bg-brand-100 shadow-[0_40px_80px_-36px_rgb(12_36_56/0.55)] ring-[10px] ring-paper motion-safe:animate-photo-in"
        style={delay(120)}
      >
        <img
          src="/images/home/hero-catch.webp"
          alt="Dvoje ribolovaca vadi velikog smuđa iz vode pored čamca"
          fetchPriority="high"
          className="size-full object-cover object-center transition-transform duration-700 ease-out-soft motion-safe:group-hover:scale-[1.03]"
        />
      </div>

      {/* The wave rings, over the photo's edge */}
      <svg
        viewBox="0 0 760 760"
        aria-hidden
        className="pointer-events-none absolute -inset-[12%] size-[124%] overflow-visible"
      >
        {WAVE_RINGS.map((ring, i) => (
          <path
            key={ring.width}
            d={ring.d}
            fill="none"
            stroke={ring.colour}
            strokeWidth={ring.width}
            strokeLinecap="round"
            className="motion-safe:animate-rise"
            style={delay(320 + i * 90)}
          />
        ))}
      </svg>

      {/* One sample location, as the app shows it */}
      <div
        className="absolute bottom-[8%] -left-2 flex items-center gap-3 rounded-2xl bg-white/95 py-3 pr-5 pl-3 shadow-[0_18px_40px_-18px_rgb(12_36_56/0.45)] ring-1 ring-brand-100 backdrop-blur sm:-left-6 motion-safe:animate-rise"
        style={delay(620)}
      >
        <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
          <PinIcon />
        </span>
        <span className="leading-tight">
          <span className="block text-[0.95rem] font-bold text-ink">Srebrno jezero</span>
          <span className="block text-sm text-muted">Smuđ, šaran · proleće</span>
        </span>
      </div>
    </div>
  )
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.4" />
    </svg>
  )
}
