import { Link, NavLink } from 'react-router'
import type { UserRole } from '../../dtos/user'
import { useSession } from '../../hooks/useSession'
import { VerificationNav } from '../verification/VerificationNav'

const ROLE_LABELS: Record<UserRole, string> = {
  fisherman: 'ribolovac',
  author: 'autor',
  admin: 'administrator',
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-semibold' : 'text-gray-600 hover:text-gray-900'

export function Navbar() {
  const { claims, logout } = useSession()

  return (
    <header className="relative border-b border-gray-200">
      <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link to="/" className="text-lg font-semibold">
          Ribolovne lokacije
        </Link>
        <NavLink to="/" end className={linkClass}>
          Početna
        </NavLink>

        <div className="ml-auto flex items-center gap-4">
          {claims ? (
            <>
              <VerificationNav />
              <span className="text-sm text-gray-600">{ROLE_LABELS[claims.role]}</span>
              <button type="button" onClick={logout} className="text-gray-600 hover:text-gray-900">
                Odjava
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Prijava
              </NavLink>
              <NavLink to="/register" className={linkClass}>
                Registracija
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
