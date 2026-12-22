import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../../api/httpClient'
import { BadgeIcon } from '../../components/locations/BadgeIcon'
import { FavoriteButton } from '../../components/locations/FavoriteButton'
import { LocationPointMap } from '../../components/locations/LocationPointMap'
import {
  DIFFICULTY_LABELS,
  formatRating,
  ratingCountLabel,
  SEASON_LABELS,
  TIME_OF_DAY_LABELS,
  WATER_TYPE_LABELS,
} from '../../components/locations/locationLabels'
import { RatingStars } from '../../components/locations/RatingStars'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Icon, type IconName } from '../../components/ui/Icon'
import { PageLoading } from '../../components/ui/PageLoading'
import type { LocationDTO } from '../../dtos/location'
import { useSetFavorite } from '../../hooks/useFavorites'
import { useDeleteLocation, useForgetLocation, useLocation } from '../../hooks/useLocations'
import { useRateLocation, useRemoveRating } from '../../hooks/useRating'
import { useSession } from '../../hooks/useSession'
import { getErrorMessage } from '../../utils/apiError'
import { NotFoundPage } from '../errors/NotFoundPage'

export function LocationDetailPage() {
  const id = Number(useParams().id)
  const location = useLocation(Number.isInteger(id) && id > 0 ? id : null)

  if (!Number.isInteger(id) || id <= 0) return <NotFoundPage />
  if (location.isPending) return <PageLoading />
  if (location.isError) {
    if (location.error instanceof ApiError && location.error.status === 404) return <NotFoundPage />
    return <p className="py-16 text-center text-muted">{getErrorMessage(location.error)}</p>
  }
  return <LocationDetail location={location.data} />
}

function LocationDetail({ location }: { location: LocationDTO }) {
  const { claims, isAuthenticated } = useSession()
  const isOwner = claims !== null && location.author !== null && Number(claims.sub) === location.author.id
  const rating = formatRating(location.avg_rating)

  return (
    <article className="font-brand text-ink">
      <title>{`${location.name} · Ribarac`}</title>
      <Link
        to="/locations"
        className="mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-full pr-3 text-sm font-semibold text-muted hover:text-ink"
      >
        <Icon name="arrowLeft" size={18} />
        Nazad na mapu
      </Link>

      {/* Photo with the name over it */}
      <header className="relative overflow-hidden rounded-[2rem] bg-brand-100">
        {location.image_url ? (
          <img src={location.image_url} alt={location.name} className="h-64 w-full object-cover sm:h-96" />
        ) : (
          <div className="flex h-56 justify-center pt-8 text-brand-300 sm:h-64 sm:pt-12">
            <Icon name="fish" size={64} />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/40 to-transparent px-6 pt-16 pb-6 sm:px-8">
          <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-brand-700">
            {WATER_TYPE_LABELS[location.water_type]}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{location.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-white/90">
            {rating ? (
              <span className="flex items-center gap-1">
                <Icon name="star" size={18} filled className="text-amber-400" />
                <strong className="text-white">{rating}</strong>({ratingCountLabel(location.rating_count)})
              </span>
            ) : (
              <span>Još nema ocena</span>
            )}
            <span aria-hidden>·</span>
            <span>{DIFFICULTY_LABELS[location.difficulty]}</span>
            {location.author && (
              <>
                <span aria-hidden>·</span>
                <span>
                  Autor: {location.author.name} {location.author.surname}
                </span>
              </>
            )}
          </p>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-8">
          {location.badges.length > 0 && (
            <Section title="Oznake">
              <ul className="flex flex-wrap gap-2">
                {location.badges.map((badge) => (
                  <li
                    key={badge.id}
                    className="flex items-center gap-2 rounded-full bg-white py-1.5 pr-4 pl-1.5 ring-1 ring-ink/10"
                  >
                    <BadgeIcon code={badge.code} label={badge.name} decorative size={28} />
                    <span className="text-sm font-semibold" title={badge.description ?? undefined}>
                      {badge.name}
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Preporuke">
            <dl className="grid gap-3 sm:grid-cols-2">
              <Fact icon="fish" label="Ciljane ribe">
                {location.target_fish.length > 0
                  ? location.target_fish.map((fish) => fish.name).join(', ')
                  : 'Nisu navedene'}
              </Fact>
              <Fact icon="star" label="Sezona">
                {location.recommended_seasons.map((season) => SEASON_LABELS[season]).join(', ')}
              </Fact>
              <Fact icon="clock" label="Doba dana">
                {location.recommended_times_of_day.map((time) => TIME_OF_DAY_LABELS[time]).join(', ')}
              </Fact>
              <Fact icon="clock" label="Trajanje izlaska">
                {hoursLabel(location.recommended_trip_length_hours)}
              </Fact>
              <Fact icon="users" label="Broj ribolovaca">
                {fishermenLabel(location.recommended_fisherman_count)}
              </Fact>
              <Fact icon="pin" label="Težina">
                {DIFFICULTY_LABELS[location.difficulty]}
              </Fact>
            </dl>
          </Section>

          <Section title="Oprema i mamci">
            <p className="leading-relaxed whitespace-pre-line text-ink/85">{location.gear_and_baits}</p>
          </Section>
          <Section title="Tehnika">
            <p className="leading-relaxed whitespace-pre-line text-ink/85">{location.technique}</p>
          </Section>
        </div>

        <aside className="space-y-4">
          {isOwner ? (
            <OwnerActions location={location} />
          ) : isAuthenticated ? (
            <ViewerActions location={location} />
          ) : (
            <Panel>
              <p className="text-sm text-muted">Prijavite se da biste ocenili lokaciju ili je sačuvali u omiljene.</p>
              <Link
                to="/login"
                state={{ from: { pathname: `/locations/${location.id}` } }}
                className="mt-3 inline-flex min-h-11 items-center rounded-full bg-brand-600 px-5 font-bold text-white hover:bg-brand-700"
              >
                Prijavi se
              </Link>
            </Panel>
          )}

          <Panel>
            <h2 className="font-bold">Gde se nalazi</h2>
            <LocationPointMap point={location} label={`Mapa: ${location.name}`} className="mt-3 h-56" />
            <p className="mt-3 text-sm text-muted tabular-nums">
              {coordinatesLabel(location.latitude, location.longitude)}
            </p>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${location.latitude},${location.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
            >
              Uputstva do lokacije
              <Icon name="chevronRight" size={16} />
            </a>
          </Panel>
        </aside>
      </div>
    </article>
  )
}

// A logged-in visitor who isn't the author: rate it and keep it in favorites
function ViewerActions({ location }: { location: LocationDTO }) {
  const rate = useRateLocation(location.id)
  const removeRating = useRemoveRating(location.id)
  const favorite = useSetFavorite(location.id)
  const error = rate.error ?? removeRating.error ?? favorite.error
  // A new action starts clean: an earlier failure (say, a rating) mustn't stay on screen after a
  // later action (say, a favorite) works. Only failed ones are reset, never one still running.
  const clearErrors = () => [rate, removeRating, favorite].forEach((mutation) => mutation.isError && mutation.reset())

  return (
    <Panel>
      <h2 className="font-bold">Vaša ocena</h2>
      <div className="mt-2">
        <RatingStars
          value={location.my_rating}
          onRate={(value) => {
            clearErrors()
            rate.mutate(value)
          }}
          onRemove={() => {
            clearErrors()
            removeRating.mutate()
          }}
          pending={rate.isPending || removeRating.isPending}
        />
      </div>
      <div className="mt-5 border-t border-ink/10 pt-5">
        <FavoriteButton
          isFavorite={location.is_favorite}
          onChange={(value) => {
            clearErrors()
            favorite.mutate(value)
          }}
          pending={favorite.isPending}
        />
        <p className="mt-2 text-sm text-muted">U omiljenim: {location.favorite_count}</p>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
          {getErrorMessage(error)}
        </p>
      )}
    </Panel>
  )
}

// The author: edit or delete (the backend checks ownership again on every request)
function OwnerActions({ location }: { location: LocationDTO }) {
  const navigate = useNavigate()
  const remove = useDeleteLocation()
  const forget = useForgetLocation()
  const [confirming, setConfirming] = useState(false)

  return (
    <Panel>
      <h2 className="font-bold">Vaša lokacija</h2>
      <p className="mt-1 text-sm text-muted">
        U omiljenim: {location.favorite_count}. Svoju lokaciju ne možete da ocenite.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          to={`/locations/${location.id}/edit`}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-5 font-bold text-white hover:bg-brand-700"
        >
          <Icon name="edit" size={18} />
          Izmeni
        </Link>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 font-bold text-red-700 ring-1 ring-red-200 ring-inset hover:bg-red-50"
        >
          <Icon name="trash" size={18} />
          Obriši
        </button>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Obrisati lokaciju?"
        confirmLabel="Obriši"
        tone="danger"
        pending={remove.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() =>
          remove.mutate(location.id, {
            // navigate resolves once the map is showing, so this page can't refetch the location
            onSuccess: async () => {
              await navigate('/locations', { replace: true })
              forget(location.id)
            },
          })
        }
      >
        <p>„{location.name}” više neće biti na mapi ni u omiljenim. Ocene i ulovi vezani za nju ostaju sačuvani.</p>
        {remove.error && (
          <p role="alert" className="mt-3 text-sm font-semibold text-red-700">
            {getErrorMessage(remove.error)}
          </p>
        )}
      </ConfirmDialog>
    </Panel>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

function Panel({ children }: { children: ReactNode }) {
  return <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/5">{children}</section>
}

function Fact({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink/5">
      <Icon name={icon} className="mt-0.5 shrink-0 text-brand-600" />
      <div>
        <dt className="text-sm text-muted">{label}</dt>
        <dd className="font-semibold">{children}</dd>
      </div>
    </div>
  )
}

// Serbian plurals: 1 sat, 2–4 sata, 5+ sati (11–14 always sati)
function hoursLabel(hours: number): string {
  const lastTwo = hours % 100
  const last = hours % 10
  if (last === 1 && lastTwo !== 11) return `${hours} sat`
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${hours} sata`
  return `${hours} sati`
}

function fishermenLabel(count: number): string {
  const lastTwo = count % 100
  const last = count % 10
  if (last === 1 && lastTwo !== 11) return `${count} ribolovac`
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${count} ribolovca`
  return `${count} ribolovaca`
}

function coordinatesLabel(latitude: number, longitude: number): string {
  const format = (value: number) => Math.abs(value).toLocaleString('sr-Latn-RS', { maximumFractionDigits: 5 })
  return `${format(latitude)}° ${latitude >= 0 ? 'S' : 'J'}, ${format(longitude)}° ${longitude >= 0 ? 'I' : 'Z'}`
}
