import { Outlet, ScrollRestoration } from 'react-router'
import { Navbar } from './Navbar'

// Shared frame of every page: navigation on top, the current page below
export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-paper font-brand text-ink">
      <Navbar />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6">
        <Outlet />
      </main>
      {/* A new page starts at the top; Back returns to where the previous one was scrolled */}
      <ScrollRestoration />
    </div>
  )
}
