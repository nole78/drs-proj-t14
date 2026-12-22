import { Link } from 'react-router'
import { useSession } from '../../hooks/useSession'
import { ROLE_LABELS } from '../layout/navLinks'
import { Dropdown } from '../ui/Dropdown'
import { Icon } from '../ui/Icon'

// Top right of the map: the account circle with a small menu, or "Prijavi se" when logged out
export function AccountMenu() {
  const { claims, logout } = useSession()

  if (!claims) {
    return (
      <Link
        to="/login"
        state={{ from: { pathname: '/locations' } }}
        className="inline-flex min-h-10 items-center rounded-full bg-brand-600 px-4 text-sm font-bold text-white shadow-md hover:bg-brand-700"
      >
        Prijavi se
      </Link>
    )
  }

  return (
    <Dropdown
      title="Nalog"
      align="right"
      trigger={({ open, toggle, ...aria }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label="Nalog"
          {...aria}
          className={`grid size-11 place-items-center rounded-full shadow-md ring-2 ring-white transition ${
            open ? 'bg-brand-700 text-white' : 'bg-brand-600 text-white hover:bg-brand-700'
          }`}
        >
          <Icon name="user" />
        </button>
      )}
    >
      {(close) => (
        <div className="sm:w-52">
          <p className="px-2 pt-1 pb-2 text-sm text-muted">{ROLE_LABELS[claims.role]}</p>
          <Link
            to="/favorites"
            onClick={close}
            className="flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-ink hover:bg-brand-50"
          >
            <Icon name="heart" size={18} />
            Omiljene
          </Link>
          <button
            type="button"
            onClick={() => {
              close()
              logout()
            }}
            className="flex min-h-10 w-full items-center gap-2 rounded-xl px-2 text-left text-sm font-semibold text-ink hover:bg-brand-50"
          >
            <Icon name="logout" size={18} />
            Odjavi se
          </button>
        </div>
      )}
    </Dropdown>
  )
}
