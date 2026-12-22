import { createBrowserRouter } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { LoginPage } from './pages/auth/LoginPage'
import { NotFoundPage } from './pages/errors/NotFoundPage'
import { HomePage } from './pages/home/HomePage'
import { RegisterPage } from './pages/auth/RegisterPage'

// Protected routes go inside a ProtectedRoute layout route, e.g.:
//   { element: <ProtectedRoute />, children: [...] }                 // any logged-in user
//   { element: <ProtectedRoute roles={['admin']} />, children: [...] } // only these roles
export const router = createBrowserRouter([
  // The welcome page brings its own navbar and full-width sections
  { path: '/', element: <HomePage /> },
  {
    element: <AppLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
