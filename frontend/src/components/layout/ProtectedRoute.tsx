import { Navigate, Outlet, useLocation } from 'react-router'
import type { UserRole } from '../../dtos/user'
import { useSession } from '../../hooks/useSession'
import { ForbiddenPage } from '../../pages/errors/ForbiddenPage'

type ProtectedRouteProps = {
  // Roles allowed to open the child routes; omit to allow any logged-in user
  roles?: UserRole[]
}

// Layout route: wrap protected routes in it inside router.tsx.
// Only hides pages in the client; the backend checks the token and role on every request.
export function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const { isAuthenticated, hasRole } = useSession()
  const location = useLocation()

  if (!isAuthenticated) {
    // `from` lets the login page return the user where they started
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  if (roles && !hasRole(roles)) {
    return <ForbiddenPage />
  }
  return <Outlet />
}
