import type { MouseEvent } from 'react'
import { Link } from 'react-router'
import { scrollToSection } from '../../hooks/useScrollSpy'
import { BrandLogo } from './BrandLogo'
import { WaveWordmark } from './WaveWordmark'
import { BRAND_NAME, type FooterColumn, type FooterLink } from './homeContent'

export type HomeFooterProps = {
  columns: FooterColumn[]
}

export function HomeFooter({ columns }: HomeFooterProps) {
  return (
    <footer className="relative isolate overflow-hidden bg-brand-700 text-white">
      <div className="mx-auto max-w-7xl px-5 pt-20 pb-10 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div className="max-w-sm">
            <BrandLogo tone="onBlue" size="lg" />
            <p className="mt-6 leading-relaxed text-brand-50">
              Mapa ribolovnih lokacija Srbije koju pišu sami ribolovci: gde, kada i čime, sa ocenama onih koji su
              već bili na vodi.
            </p>
          </div>

          <nav aria-label="Podnožje" className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.title}>
                <h2 className="text-sm font-bold tracking-[0.14em] text-brand-50 uppercase">{column.title}</h2>
                <ul className="mt-4 space-y-1">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <FooterAnchor link={link} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* The name, set large as the page's last word, with water and jumping fish in it */}
        <WaveWordmark word={BRAND_NAME} className="mt-16" />

        <div className="mt-8 flex flex-col gap-2 border-t border-white/15 pt-6 text-sm text-brand-50 sm:flex-row sm:justify-between">
          <p>© {YEAR} {BRAND_NAME}. Sva prava zadržana.</p>
          <p>Napravljeno za ribolovce Srbije.</p>
        </div>
      </div>
    </footer>
  )
}

const YEAR = new Date().getFullYear()

const linkClass =
  'group inline-flex min-h-11 items-center text-white/90 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

// The underline draws in on hover
function Underline({ children }: { children: string }) {
  return (
    <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1.5px] bg-[position:0_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-300 ease-out-soft group-hover:bg-[length:100%_1.5px]">
      {children}
    </span>
  )
}

function FooterAnchor({ link }: { link: FooterLink }) {
  if (link.href.startsWith('#')) {
    const id = link.href.slice(1)
    const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault()
      scrollToSection(id)
    }
    return (
      <a href={link.href} onClick={onClick} className={linkClass}>
        <Underline>{link.label}</Underline>
      </a>
    )
  }
  return (
    <Link to={link.href} className={linkClass}>
      <Underline>{link.label}</Underline>
    </Link>
  )
}
