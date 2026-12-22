// Shown while a lazily loaded page's code downloads (the map pages, which bring MapLibre)
export function PageLoading() {
  return (
    <div role="status" className="grid min-h-svh place-items-center bg-paper font-brand text-muted">
      <span className="flex items-center gap-3">
        <span className="size-5 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
        Učitavanje…
      </span>
    </div>
  )
}
