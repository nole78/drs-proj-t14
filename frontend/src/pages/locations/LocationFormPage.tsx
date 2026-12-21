import { useEffect, useState } from 'react'
import { Link, useLocation as useRouterLocation, useNavigate, useParams } from 'react-router'
import { ApiError } from '../../api/httpClient'
import { LocationForm } from '../../components/locations/LocationForm'
import { Icon } from '../../components/ui/Icon'
import { PageLoading } from '../../components/ui/PageLoading'
import { useLocation } from '../../hooks/useLocations'
import { useSession } from '../../hooks/useSession'
import { getErrorMessage } from '../../utils/apiError'
import { ForbiddenPage } from '../errors/ForbiddenPage'
import { NotFoundPage } from '../errors/NotFoundPage'

// /locations/new (authors, see router.tsx) and /locations/:id/edit (the location's author)
export function LocationFormPage() {
  const params = useParams()
  const editing = params.id !== undefined
  const id = Number(params.id)
  const validId = Number.isInteger(id) && id > 0
  const location = useLocation(editing && validId ? id : null)
  const { claims } = useSession()
  // Set after a create whose image upload failed (see LocationForm). Kept in this page's state and
  // cleared from history at once: the browser keeps history state across a reload, so a refresh
  // would show the error again. The page stays mounted through the replace, so its copy survives
  // until the form (which first waits for the location to load) picks it up.
  const routerLocation = useRouterLocation()
  const navigate = useNavigate()
  const [imageError] = useState(() => (routerLocation.state as { imageError?: string } | null)?.imageError)
  const hasHistoryState = routerLocation.state !== null
  useEffect(() => {
    if (hasHistoryState) navigate(routerLocation.pathname, { replace: true, state: null })
  }, [hasHistoryState, navigate, routerLocation.pathname])

  if (editing && !validId) return <NotFoundPage />
  if (editing && location.isPending) return <PageLoading />
  if (editing && location.isError) {
    if (location.error instanceof ApiError && location.error.status === 404) return <NotFoundPage />
    return <p className="py-16 text-center text-muted">{getErrorMessage(location.error)}</p>
  }
  // Only hides the form; the backend refuses an update from anyone but the author
  if (editing && location.data && location.data.author?.id !== Number(claims?.sub)) return <ForbiddenPage />

  const title = editing ? 'Izmena lokacije' : 'Nova lokacija'
  return (
    <div className="font-brand text-ink">
      <title>{`${title} · Ribarac`}</title>
      <Link
        to={editing ? `/locations/${id}` : '/locations'}
        className="mb-4 inline-flex min-h-10 items-center gap-1.5 pr-3 text-sm font-semibold text-muted hover:text-ink"
      >
        <Icon name="arrowLeft" size={18} />
        {editing ? 'Nazad na lokaciju' : 'Nazad na mapu'}
      </Link>
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">{title}</h1>
      {/* key: a fresh form per location, so switching between edit pages never mixes their values */}
      <LocationForm key={location.data?.id ?? 'new'} location={location.data} initialImageError={imageError} />
    </div>
  )
}
