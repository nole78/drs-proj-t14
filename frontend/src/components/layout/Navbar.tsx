import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useSession } from '../../hooks/useSession'
import { VerificationNav } from '../verification/VerificationNav'
import { BrandLogo } from '../home/BrandLogo'
import { HOME_ROUTES } from '../home/homeContent'
import { ButtonLink } from '../ui/ButtonLink'
import { visibleLinks } from './navLinks'

// The navbar of the AppLayout pages, in the welcome page's look (components/home/HomeNavbar.tsx):
// the same logo, underlined links, account buttons and phone menu, with the app's pages as links
export function Navbar() {
  const { claims, isAuthenticated, hasRole, logout } = useSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const links = visibleLinks(isAuthenticated, hasRole)

  // A new page closes the phone menu
  const { pathname } = useLocation()
  const [menuPath, setMenuPath] = useState(pathname)
  if (pathname !== menuPath) {
    setMenuPath(pathname)
    setMenuOpen(false)
  }

  // Escape closes the phone menu
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header className="sticky top-0 z-[1000] bg-white/85 shadow-[0_1px_0_rgb(12_36_56/0.06),0_8px_24px_-12px_rgb(12_36_56/0.18)] backdrop-blur-xl">
      <nav aria-label="Glavna navigacija" className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-5 sm:px-8">
        <Link
          to="/"
          aria-label="Ribarac, početna"
          className="rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-500"
        >
          <BrandLogo />
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end
                className={({ isActive }) =>
                  `group relative inline-flex min-h-11 items-center px-3 text-[0.95rem] font-semibold transition-colors duration-200 ${
                    isActive ? 'text-brand-700' : 'text-ink/70 hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {link.label}
                    <span
                      aria-hidden
                      className={`absolute inset-x-3 bottom-2 h-0.5 origin-left rounded-full bg-brand-500 transition-transform duration-300 ease-out-soft ${
                        isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </>
                )}
              </NavLink>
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
            aria-controls="app-menu"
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
        id="app-menu"
        hidden={!menuOpen}
        className="border-t border-brand-100 bg-white/95 px-5 pt-3 pb-6 backdrop-blur-xl md:hidden"
      >
        <ul className="flex flex-col">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end
                className={({ isActive }) =>
                  `flex min-h-12 items-center border-b border-brand-50 text-lg font-semibold ${isActive ? 'text-brand-700' : 'text-ink'}`
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
        {claims ? (
          <button type="button" onClick={logout} className="mt-5 min-h-12 w-full rounded-full font-bold text-brand-700 ring-1 ring-brand-200">
            Odjavi se
          </button>
        ) : (
          <div className="mt-5 grid gap-3">
            <ButtonLink to={HOME_ROUTES.register} size="lg">
              Pridruži se
            </ButtonLink>
            <ButtonLink to={HOME_ROUTES.login} variant="secondary" size="lg">
              Prijavi se
            </ButtonLink>
          </div>
        )}
      </div>
    </header>
  )
}
