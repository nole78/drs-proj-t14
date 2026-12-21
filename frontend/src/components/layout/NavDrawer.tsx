import { useEffect } from 'react'
import { NavLink } from 'react-router'
import { useSession } from '../../hooks/useSession'
import { BrandLogo } from '../home/BrandLogo'
import { Icon } from '../ui/Icon'
import { ROLE_LABELS, visibleLinks } from './navLinks'

export type NavDrawerProps = {
  open: boolean
  onClose: () => void
}

// The side menu behind the ☰ button: on the full-screen map in place of a navbar, and on small screens
export function NavDrawer({ open, onClose }: NavDrawerProps) {
  const { isAuthenticated, hasRole, claims, logout } = useSession()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div
        className={`absolute inset-0 bg-ink/30 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />
      <nav
        aria-label="Glavni meni"
        className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white transition-transform duration-300 ease-out-soft ${
          open ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4">
          <BrandLogo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Zatvori meni"
            className="grid size-10 place-items-center rounded-full text-muted hover:bg-brand-50 hover:text-ink"
          >
            <Icon name="close" />
          </button>
        </div>

        <ul className="flex flex-col gap-1 px-3">
          {visibleLinks(isAuthenticated, hasRole).map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end
                onClick={onClose}
                tabIndex={open ? 0 : -1}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold ${
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-ink/80 hover:bg-brand-50/60 hover:text-ink'
                  }`
                }
              >
                <Icon name={link.icon} />
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="mt-auto border-t border-ink/5 px-5 py-4">
          {claims ? (
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">{ROLE_LABELS[claims.role]}</span>
              <button
                type="button"
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  onClose()
                  logout()
                }}
                className="inline-flex items-center gap-2 text-sm font-semibold text-ink/80 hover:text-ink"
              >
                <Icon name="logout" size={18} />
                Odjavi se
              </button>
            </div>
          ) : (
            <NavLink to="/login" onClick={onClose} tabIndex={open ? 0 : -1} className="font-semibold text-brand-700">
              Prijavi se
            </NavLink>
          )}
        </div>
      </nav>
    </div>
  )
}
