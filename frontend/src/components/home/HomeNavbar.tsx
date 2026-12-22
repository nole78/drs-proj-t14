import { useEffect, useState, type MouseEvent } from 'react'
import { Link } from 'react-router'
import { visibleLinks } from '../layout/navLinks'
import { useSession } from '../../hooks/useSession'
import { scrollToSection, useScrolled, useScrollSpy } from '../../hooks/useScrollSpy'
import { ButtonLink } from '../ui/ButtonLink'
import { VerificationNav } from '../verification/VerificationNav'
import { BrandLogo } from './BrandLogo'
import { HOME_ROUTES, HOME_SECTIONS, NAV_LINKS, type HomeSectionId } from './homeContent'

// Shared by the section links (scroll) and the page links (router), so both look the same
const DESKTOP_LINK =
  'group relative inline-flex min-h-11 items-center px-3 text-[0.95rem] font-semibold transition-colors duration-200'
const UNDERLINE =
  'absolute inset-x-3 bottom-2 h-0.5 origin-left rounded-full bg-brand-500 transition-transform duration-300 ease-out-soft'
const MOBILE_LINK = 'flex min-h-12 items-center border-b border-brand-50 text-lg font-semibold text-ink'

// The map sits inside "Kako radi", so only whole sections are spied on
const SPIED_SECTIONS = [HOME_SECTIONS.howItWorks, HOME_SECTIONS.topAuthors] as const

export function HomeNavbar() {
  const { claims, isAuthenticated, hasRole, logout } = useSession()
  const scrolled = useScrolled()
  const active = useScrollSpy(SPIED_SECTIONS)
  const [menuOpen, setMenuOpen] = useState(false)
  // Signed in, the app's pages join the section links: "Lokacije" opens the map itself instead of
  // scrolling to the map preview, followed by the other pages the user may open (Omiljene, ...)
  const appLinks = isAuthenticated
    ? visibleLinks(isAuthenticated, hasRole).filter((link) => link.to !== '/' && link.to !== '/locations')
    : []
  const routeFor = (id: HomeSectionId) => (isAuthenticated && id === HOME_SECTIONS.locations ? '/locations' : null)

  // Escape closes the phone menu
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const goTo = (id: HomeSectionId) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    setMenuOpen(false)
    scrollToSection(id)
  }

  const solid = scrolled || menuOpen

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[1000] transition-[background-color,box-shadow,backdrop-filter] duration-300 ease-out-soft ${
        solid ? 'bg-white/85 shadow-[0_1px_0_rgb(12_36_56/0.06),0_8px_24px_-12px_rgb(12_36_56/0.18)] backdrop-blur-xl' : 'bg-transparent'
      }`}
    >
      <a
        href="#pocetak"
        className="sr-only rounded-full bg-white px-4 py-2 font-bold text-brand-700 focus:not-sr-only focus:absolute focus:top-3 focus:left-4"
      >
        Preskoči na sadržaj
      </a>

      <nav
        aria-label="Glavna navigacija"
        className={`mx-auto flex max-w-7xl items-center gap-8 px-5 transition-[height] duration-300 ease-out-soft sm:px-8 ${
          scrolled ? 'h-16' : 'h-20'
        }`}
      >
        <Link to="/" aria-label="Ribarac, početna" className="rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500">
          <BrandLogo />
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = active === link.id
            const route = routeFor(link.id)
            if (route) {
              return (
                <li key={link.id}>
                  <Link to={route} className={`${DESKTOP_LINK} text-ink/70 hover:text-ink`}>
                    {link.label}
                    <span aria-hidden className={`${UNDERLINE} scale-x-0 group-hover:scale-x-100`} />
                  </Link>
                </li>
              )
            }
            return (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  onClick={goTo(link.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`group relative inline-flex min-h-11 items-center px-3 text-[0.95rem] font-semibold transition-colors duration-200 ${
                    isActive ? 'text-brand-700' : 'text-ink/70 hover:text-ink'
                  }`}
                >
                  {link.label}
                  <span
                    aria-hidden
                    className={`absolute inset-x-3 bottom-2 h-0.5 origin-left rounded-full bg-brand-500 transition-transform duration-300 ease-out-soft ${
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </a>
              </li>
            )
          })}
          {appLinks.map((link) => (
            <li key={link.to}>
              <Link to={link.to} className={`${DESKTOP_LINK} text-ink/70 hover:text-ink`}>
                {link.label}
                <span aria-hidden className={`${UNDERLINE} scale-x-0 group-hover:scale-x-100`} />
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1.5 md:gap-2">
          <VerificationNav />

          <div className="hidden items-center gap-2 md:flex">
            {claims ? (
              <button
                type="button"
                onClick={logout}
                className="min-h-11 rounded-full px-4 font-semibold text-ink/70 transition-colors hover:text-ink"
              >
                Odjavi se
              </button>
            ) : (
              <>
                <Link
                  to={HOME_ROUTES.login}
                  className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-ink/75 transition-colors hover:text-brand-700"
                >
                  Prijavi se
                </Link>
                <ButtonLink to={HOME_ROUTES.register}>Pridruži se</ButtonLink>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="home-menu"
            aria-label={menuOpen ? 'Zatvori meni' : 'Otvori meni'}
            className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-brand-50 md:hidden"
          >
            <span aria-hidden className="relative block h-3.5 w-5">
              <span className={`absolute left-0 h-0.5 w-5 rounded-full bg-current transition-transform duration-300 ${menuOpen ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <span className={`absolute top-1.5 left-0 h-0.5 w-5 rounded-full bg-current transition-opacity duration-200 ${menuOpen ? 'opacity-0' : ''}`} />
              <span className={`absolute left-0 h-0.5 w-5 rounded-full bg-current transition-transform duration-300 ${menuOpen ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
          </button>
        </div>
      </nav>

      <div
        id="home-menu"
        hidden={!menuOpen}
        className="border-t border-brand-100 bg-white/95 px-5 pt-3 pb-6 backdrop-blur-xl md:hidden"
      >
        <ul className="flex flex-col">
          {NAV_LINKS.map((link) => {
            const route = routeFor(link.id)
            return (
              <li key={link.id}>
                {route ? (
                  <Link to={route} className={MOBILE_LINK}>
                    {link.label}
                  </Link>
                ) : (
                  <a href={`#${link.id}`} onClick={goTo(link.id)} className={MOBILE_LINK}>
                    {link.label}
                  </a>
                )}
              </li>
            )
          })}
          {appLinks.map((link) => (
            <li key={link.to}>
              <Link to={link.to} className={MOBILE_LINK}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        {claims ? (
          <button type="button" onClick={logout} className="mt-5 min-h-12 w-full rounded-full font-bold text-brand-700 ring-1 ring-brand-200">
            Odjavi se
          </button>
        ) : (
          <div className="mt-5 grid gap-3">
            <ButtonLink to={HOME_ROUTES.register} size="lg" onClick={() => setMenuOpen(false)}>
              Pridruži se
            </ButtonLink>
            <ButtonLink to={HOME_ROUTES.login} variant="secondary" size="lg" onClick={() => setMenuOpen(false)}>
              Prijavi se
            </ButtonLink>
          </div>
        )}
      </div>
    </header>
  )
}
