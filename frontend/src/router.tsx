import { createBrowserRouter } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { LoginPage } from './pages/auth/LoginPage'
import { NotFoundPage } from './pages/errors/NotFoundPage'
import { HomePage } from './pages/home/HomePage'
import { FavoritesPage } from './pages/locations/FavoritesPage'
import { PageLoading } from './components/ui/PageLoading'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { UserRole } from './dtos/user'
import { RegisterPage } from './pages/auth/RegisterPage'

// Protected routes go inside a ProtectedRoute layout route, e.g.:
//   { element: <ProtectedRoute />, children: [...] }                 // any logged-in user
//   { element: <ProtectedRoute roles={['admin']} />, children: [...] } // only these roles
export const router = createBrowserRouter([
  // The welcome page brings its own navbar and full-width sections
  { path: '/', element: <HomePage /> },
  // The map fills the screen with floating controls, so it has no AppLayout either.
  // Loaded only when opened: MapLibre is large and the welcome page doesn't need it.
  {
    path: '/locations',
    hydrateFallbackElement: <PageLoading />,
    lazy: async () => ({ Component: (await import('./pages/locations/MapPage')).MapPage }),
  },
  {
    element: <AppLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      {
        element: <ProtectedRoute roles={[UserRole.AUTHOR]} />,
        children: [
          {
            path: '/locations/new',
            hydrateFallbackElement: <PageLoading />,
            lazy: async () => ({ Component: (await import('./pages/locations/LocationFormPage')).LocationFormPage }),
          },
        ],
      },
      {
        // Any logged-in user. Edit: an author who lost the role can still fix what they posted
        // (the page itself shows Forbidden to anyone but the location's author)
        element: <ProtectedRoute />,
        children: [
          { path: '/favorites', element: <FavoritesPage /> },
          {
            path: '/locations/:id/edit',
            hydrateFallbackElement: <PageLoading />,
            lazy: async () => ({ Component: (await import('./pages/locations/LocationFormPage')).LocationFormPage }),
          },
        ],
      },
      {
        path: '/locations/:id',
        hydrateFallbackElement: <PageLoading />,
        lazy: async () => ({ Component: (await import('./pages/locations/LocationDetailPage')).LocationDetailPage }),
      },
      { path: '/register', element: <RegisterPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
