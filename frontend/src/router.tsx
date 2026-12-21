import { createBrowserRouter } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { LoginPage } from './pages/auth/LoginPage'
import { NotFoundPage } from './pages/errors/NotFoundPage'
import { HomePage } from './pages/home/HomePage'
import { PageLoading } from './components/ui/PageLoading'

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
        path: '/locations/:id',
        hydrateFallbackElement: <PageLoading />,
        lazy: async () => ({ Component: (await import('./pages/locations/LocationDetailPage')).LocationDetailPage }),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
