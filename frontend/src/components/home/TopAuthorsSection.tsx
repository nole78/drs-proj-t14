import { PointerRipples } from '../ui/PointerRipples'
import { HOME_SECTIONS, type AuthorTestimonial } from './homeContent'

export type TopAuthorsSectionProps = {
  authors: AuthorTestimonial[]
}

export function TopAuthorsSection({ authors }: TopAuthorsSectionProps) {
  return (
    <section
      id={HOME_SECTIONS.topAuthors}
      aria-labelledby="top-autori-title"
      className="relative isolate scroll-mt-16 overflow-hidden bg-white py-20 sm:py-28"
    >
      {/* Slack lines of water running behind the cards */}
      <svg
        aria-hidden
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-[14%] -z-10 h-40 w-full"
      >
        {BACK_LINES.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="var(--color-brand-100)" strokeWidth={2 - i * 0.4} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <PointerRipples />

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl">
            <h2 id="top-autori-title" className="text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] text-ink sm:text-5xl">
              Ribolovci punih ruku
            </h2>
          </div>
          <p className="max-w-md text-lg leading-relaxed text-muted">
            Autori dodaju lokacije i savete za njih. Evo šta kažu o Ribarcu oni sa najviše ocenjenih mesta.
          </p>
        </div>

        <ul className="mt-14 grid gap-6 md:grid-cols-3">
          {authors.map((author) => (
            <li key={author.id}>
              <AuthorCard author={author} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function AuthorCard({ author }: { author: AuthorTestimonial }) {
  return (
    <figure className="group relative flex h-full flex-col overflow-hidden rounded-[2rem] bg-paper p-7 pb-32 ring-1 ring-brand-100 transition duration-300 ease-out-soft hover:shadow-[0_24px_48px_-28px_rgb(12_36_56/0.4)] hover:ring-brand-200 motion-safe:hover:-translate-y-0.5 sm:p-8 sm:pb-32">
      <div className="flex items-center gap-5">
        {/* Round photo in a blue ring, set off like the hero's */}
        <div className="relative size-24 shrink-0">
          <span aria-hidden className="absolute -inset-1.5 translate-x-1 rounded-full border-[5px] border-brand-500" />
          <div className="relative size-full overflow-hidden rounded-full ring-4 ring-paper">
            <img
              src={author.photo}
              alt={`${author.name} sa ulovom`}
              loading="lazy"
              className="size-full object-cover transition-transform duration-500 ease-out-soft motion-safe:group-hover:scale-[1.03]"
            />
          </div>
        </div>
        <figcaption className="text-lg font-bold text-ink">{author.name}</figcaption>
      </div>

      <blockquote className="mt-7 flex-1 text-[1.05rem] leading-relaxed text-ink/85">
        <span aria-hidden className="font-extrabold text-brand-500">„</span>
        {author.quote}
        <span aria-hidden className="font-extrabold text-brand-500">“</span>
      </blockquote>

      <CardWater label={author.water} />
    </figure>
  )
}

/** One wave every 100 units across 800, so sliding by half the width loops without a seam */
function cardWave(amplitude: number, top: number): string {
  let d = `M0 ${top}`
  for (let x = 0; x < 800; x += 100) d += ` q25 ${-amplitude} 50 0 t50 0`
  return `${d} V90 H0Z`
}

const CARD_BACK_WAVE = cardWave(9, 30)
const CARD_FRONT_WAVE = cardWave(7, 42)

function backLine(y: number, amplitude: number, phase: number): string {
  let d = `M${-phase} ${y}`
  for (let x = -phase; x < 1600; x += 240) d += ` q60 ${-amplitude} 120 0 t120 0`
  return d
}

const BACK_LINES = [backLine(60, 14, 0), backLine(82, 12, 70), backLine(104, 10, 140)]

// The author's water at the foot of the card; it starts to flow when the card is hovered
function CardWater({ label }: { label: string }) {
  return (
    <div className="absolute inset-x-0 bottom-0 h-24">
      <div className="absolute inset-0 w-[200%] motion-safe:group-hover:animate-card-wave-slow">
        <svg viewBox="0 0 800 90" preserveAspectRatio="none" className="size-full">
          <path d={CARD_BACK_WAVE} fill="var(--color-brand-200)" />
        </svg>
      </div>
      <div className="absolute inset-0 w-[200%] motion-safe:group-hover:animate-card-wave">
        <svg viewBox="0 0 800 90" preserveAspectRatio="none" className="size-full">
          <path d={CARD_FRONT_WAVE} fill="var(--color-brand-600)" />
        </svg>
      </div>
      <p className="absolute bottom-5 left-7 flex items-center gap-2 text-sm font-bold text-white sm:left-8">
        <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <path d="M2 9c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2" />
        </svg>
        {label}
      </p>
    </div>
  )
}
