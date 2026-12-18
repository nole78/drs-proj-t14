// Placeholder until the backend has a login route. ProtectedRoute sends
// logged-out users here, with the page they came from in location.state.from.
export function LoginPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2">
      <h1 className="text-2xl font-semibold">Prijava</h1>
      <p>Prijava još nije implementirana.</p>
    </div>
  )
}
