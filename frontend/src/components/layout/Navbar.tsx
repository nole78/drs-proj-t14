import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router'
import { useSession } from '../../hooks/useSession'
import { BrandLogo } from '../home/BrandLogo'
import { Icon } from '../ui/Icon'
import { ROLE_LABELS, visibleLinks } from './navLinks'
import { NavDrawer } from './NavDrawer'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-[0.95rem] font-semibold transition-colors ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-ink/70 hover:text-ink'
  }`

export function Navbar() {
  const { claims, isAuthenticated, hasRole, logout } = useSession()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const links = visibleLinks(isAuthenticated, hasRole)

  // The drawer is for small screens; it closes if the window grows past them
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 768px)')
    const close = () => wide.matches && setDrawerOpen(false)
    wide.addEventListener('change', close)
    return () => wide.removeEventListener('change', close)
  }, [])

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-ink/5 bg-white/85 font-brand backdrop-blur-xl">
        <nav aria-label="Glavna navigacija" className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Otvori meni"
            className="grid size-11 place-items-center rounded-full text-ink/70 hover:bg-brand-50 md:hidden"
          >
            <Icon name="menu" />
          </button>
          <Link to="/" aria-label="Ribarac, početna" className="rounded-2xl">
            <BrandLogo />
          </Link>

          <ul className="ml-4 hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end className={linkClass}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="ml-auto hidden items-center gap-3 md:flex">
            {claims ? (
              <>
                <span className="text-sm text-muted">{ROLE_LABELS[claims.role]}</span>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold text-ink/70 hover:bg-brand-50 hover:text-ink"
                >
                  <Icon name="logout" size={18} />
                  Odjavi se
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex min-h-11 items-center rounded-full bg-brand-600 px-5 font-bold text-white hover:bg-brand-700"
              >
                Prijavi se
              </Link>
            )}
          </div>
        </nav>
      </header>
      {/* Outside the header: its backdrop blur would otherwise become the drawer's frame */}
      <NavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  )
}
