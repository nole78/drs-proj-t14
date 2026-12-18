import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2">
      <h1 className="text-2xl font-semibold">404</h1>
      <p>Stranica ne postoji.</p>
      <Link to="/" className="underline">
        Nazad na početnu
      </Link>
    </div>
  )
}
