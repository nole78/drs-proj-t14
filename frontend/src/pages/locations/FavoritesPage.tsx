import { LocationCard } from '../../components/locations/LocationCard'
import { ButtonLink } from '../../components/ui/ButtonLink'
import { Icon } from '../../components/ui/Icon'
import { PageLoading } from '../../components/ui/PageLoading'
import type { LocationSummaryDTO } from '../../dtos/location'
import { useFavorites, useSetFavorite } from '../../hooks/useFavorites'
import { getErrorMessage } from '../../utils/apiError'

// The logged-in user's saved locations (route inside ProtectedRoute, see router.tsx)
export function FavoritesPage() {
  const favorites = useFavorites()

  return (
    <div className="font-brand text-ink">
      <title>Omiljene lokacije · Ribarac</title>
      <h1 className="text-3xl font-extrabold tracking-tight">Omiljene lokacije</h1>

      {favorites.isPending ? (
        <PageLoading />
      ) : favorites.isError ? (
        <p className="py-16 text-center text-muted">{getErrorMessage(favorites.error)}</p>
      ) : favorites.data.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-3xl bg-white px-6 py-14 text-center ring-1 ring-ink/5">
          <Icon name="heart" size={40} className="text-brand-300" />
          <p className="mt-4 text-lg font-bold">Još nemate omiljenih lokacija</p>
          <p className="mt-1 max-w-sm text-muted">
            Na stranici lokacije kliknite „Dodaj u omiljene” i ona će se pojaviti ovde.
          </p>
          <ButtonLink to="/locations" className="mt-6">
            <Icon name="map" size={18} />
            Otvori mapu
          </ButtonLink>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.data.map((location) => (
            <li key={location.id}>
              <LocationCard location={location} action={<RemoveFavorite location={location} />} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function RemoveFavorite({ location }: { location: LocationSummaryDTO }) {
  const favorite = useSetFavorite(location.id)
  return (
    <button
      type="button"
      onClick={() => favorite.mutate(false)}
      disabled={favorite.isPending}
      aria-label={`Ukloni „${location.name}” iz omiljenih`}
      title="Ukloni iz omiljenih"
      className="grid size-10 place-items-center rounded-full text-rose-600 hover:bg-rose-50 disabled:opacity-50"
    >
      <Icon name="heart" size={22} filled />
    </button>
  )
}
