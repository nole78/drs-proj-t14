import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { queryClient } from './api/queryClient'
import { VerificationEvents } from './components/verification/VerificationEvents'
import { SessionProvider } from './context/SessionProvider'
import { SocketProvider } from './context/SocketProvider'
import './index.css'
import { router } from './router'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <SocketProvider>
          <VerificationEvents />
          <RouterProvider router={router} />
        </SocketProvider>
      </SessionProvider>
    </QueryClientProvider>
  </StrictMode>,
)
