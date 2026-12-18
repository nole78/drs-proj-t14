import { Link } from 'react-router'

export function ForbiddenPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2">
      <h1 className="text-2xl font-semibold">403</h1>
      <p>Nemate pristup ovoj stranici.</p>
      <Link to="/" className="underline">
        Nazad na početnu
      </Link>
    </div>
  )
}
