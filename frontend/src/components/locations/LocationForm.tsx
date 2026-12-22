import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import {
  Difficulty,
  Season,
  TimeOfDay,
  WaterType,
  type LocationDTO,
  type LocationPayloadDTO,
} from '../../dtos/location'
import { useBadges } from '../../hooks/useBadges'
import { useFish } from '../../hooks/useFish'
import {
  useCreateLocation,
  useDeleteLocationImage,
  useUpdateLocation,
  useUploadLocationImage,
} from '../../hooks/useLocations'
import { getErrorMessage, getFieldErrors } from '../../utils/apiError'
import {
  FISHERMEN_MAX,
  FISHERMEN_MIN,
  NAME_MAX,
  TEXT_MAX,
  TRIP_HOURS_MAX,
  TRIP_HOURS_MIN,
  validateLocationForm,
  type FieldErrors,
  type LocationFormValues,
} from '../../utils/locationValidation'
import { ChoiceChips, type Choice } from '../ui/ChoiceChips'
import { fieldErrorId, inputClass } from '../../utils/formField'
import { Field } from '../ui/Field'
import { BadgeIcon } from './BadgeIcon'
import { CoordinatePicker } from './CoordinatePicker'
import { ImageField } from './ImageField'
import { DIFFICULTY_LABELS, SEASON_LABELS, TIME_OF_DAY_LABELS, WATER_TYPE_LABELS } from './locationLabels'

export type LocationFormProps = {
  // Given: edit this location. Omitted: create a new one.
  location?: LocationDTO
  // Shown under the image after a save whose upload failed (see onSaved below)
  initialImageError?: string
}

const options = <T extends string>(values: Record<string, T>, labels: Record<T, string>): Choice<T>[] =>
  Object.values(values).map((value) => ({ value, label: labels[value] }))

const WATER_TYPES = options(WaterType, WATER_TYPE_LABELS)
const DIFFICULTIES = options(Difficulty, DIFFICULTY_LABELS)
const SEASONS = options(Season, SEASON_LABELS)
const TIMES = options(TimeOfDay, TIME_OF_DAY_LABELS)

function initialValues(location?: LocationDTO): LocationFormValues {
  if (!location) {
    return {
      name: '',
      latitude: '',
      longitude: '',
      water_type: '',
      recommended_seasons: [],
      recommended_times_of_day: [],
      recommended_trip_length_hours: '',
      difficulty: '',
      recommended_fisherman_count: '',
      gear_and_baits: '',
      technique: '',
      fish_ids: [],
      badge_ids: [],
    }
  }
  return {
    name: location.name,
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    water_type: location.water_type,
    recommended_seasons: location.recommended_seasons,
    recommended_times_of_day: location.recommended_times_of_day,
    recommended_trip_length_hours: String(location.recommended_trip_length_hours),
    difficulty: location.difficulty,
    recommended_fisherman_count: String(location.recommended_fisherman_count),
    gear_and_baits: location.gear_and_baits,
    technique: location.technique,
    fish_ids: location.target_fish.map((fish) => fish.id),
    badge_ids: location.badges.map((badge) => badge.id),
  }
}

// Called only after validateLocationForm passed, so the casts and numbers are safe
function toPayload(values: LocationFormValues): LocationPayloadDTO {
  return {
    name: values.name.trim(),
    latitude: Number(values.latitude),
    longitude: Number(values.longitude),
    water_type: values.water_type as WaterType,
    recommended_seasons: values.recommended_seasons as Season[],
    recommended_times_of_day: values.recommended_times_of_day as TimeOfDay[],
    recommended_trip_length_hours: Number(values.recommended_trip_length_hours),
    difficulty: values.difficulty as Difficulty,
    recommended_fisherman_count: Number(values.recommended_fisherman_count),
    gear_and_baits: values.gear_and_baits.trim(),
    technique: values.technique.trim(),
    fish_ids: values.fish_ids,
    badge_ids: values.badge_ids,
  }
}

// The order fields appear in, so the first error gets the focus
const FIELD_ORDER: (keyof FieldErrors)[] = [
  'name',
  'water_type',
  'latitude',
  'longitude',
  'difficulty',
  'recommended_seasons',
  'recommended_times_of_day',
  'recommended_trip_length_hours',
  'recommended_fisherman_count',
  'fish_ids',
  'badge_ids',
  'gear_and_baits',
  'technique',
  'image',
]

export function LocationForm({ location, initialImageError }: LocationFormProps) {
  const navigate = useNavigate()
  const fish = useFish()
  const badges = useBadges()
  const create = useCreateLocation()
  const update = useUpdateLocation(location?.id ?? 0)
  const uploadImage = useUploadLocationImage()
  const deleteImage = useDeleteLocationImage()

  const [values, setValues] = useState(() => initialValues(location))
  const [errors, setErrors] = useState<FieldErrors>(initialImageError ? { image: initialImageError } : {})
  const [formError, setFormError] = useState<string>()
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imageRemoved, setImageRemoved] = useState(false)
  const saving = create.isPending || update.isPending || uploadImage.isPending || deleteImage.isPending

  const set = <K extends keyof LocationFormValues>(key: K, value: LocationFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
    // A corrected field drops its error; the rest stay until the next submit
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current))
  }

  const showErrors = (found: FieldErrors) => {
    setErrors(found)
    const first = FIELD_ORDER.find((key) => found[key])
    if (first) document.getElementById(first)?.focus()
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(undefined)
    const found = validateLocationForm(values)
    if (Object.keys(found).length > 0) {
      showErrors(found)
      return
    }

    let saved: LocationDTO
    try {
      const payload = toPayload(values)
      saved = location ? await update.mutateAsync(payload) : await create.mutateAsync(payload)
    } catch (error) {
      const fields = getFieldErrors(error) as FieldErrors
      if (Object.keys(fields).length > 0) showErrors(fields)
      else setFormError(getErrorMessage(error))
      return
    }

    // The location is saved; the image goes in its own request. If that one fails, the user lands
    // on the edit page of the saved location with the image error, instead of losing the form.
    try {
      if (imageFile) await uploadImage.mutateAsync({ id: saved.id, file: imageFile })
      else if (imageRemoved && location?.image_url) await deleteImage.mutateAsync(saved.id)
    } catch (error) {
      const message = getFieldErrors(error).image ?? getErrorMessage(error)
      if (location) {
        setErrors({ image: message })
        return
      }
      navigate(`/locations/${saved.id}/edit`, { replace: true, state: { imageError: message } })
      return
    }
    navigate(`/locations/${saved.id}`, { replace: !location })
  }

  const describedBy = (key: keyof FieldErrors) => (errors[key] ? fieldErrorId(key) : undefined)
  const fishChoices: Choice<number>[] = (fish.data ?? []).map((item) => ({ value: item.id, label: item.name }))
  const badgeChoices: Choice<number>[] = (badges.data ?? []).map((badge) => ({
    value: badge.id,
    label: badge.name,
    icon: <BadgeIcon code={badge.code} label={badge.name} decorative size={28} />,
  }))

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <div className="min-w-0 space-y-8">
        <Card title="Osnovno">
          <Field id="name" label="Naziv" error={errors.name}>
            <input
              id="name"
              value={values.name}
              onChange={(event) => set('name', event.target.value)}
              maxLength={NAME_MAX}
              placeholder="npr. Dunav kod Novog Sada"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy('name')}
              className={inputClass(!!errors.name)}
            />
          </Field>
          <Field id="water_type" label="Vrsta vode" error={errors.water_type} group>
            <ChoiceChips
              name="water_type"
              single
              choices={WATER_TYPES}
              selected={values.water_type ? [values.water_type as WaterType] : []}
              onChange={([value]) => set('water_type', value)}
              describedBy={describedBy('water_type')}
            />
          </Field>
        </Card>

        <Card title="Lokacija">
          <CoordinatePicker
            latitude={values.latitude}
            longitude={values.longitude}
            onChange={(latitude, longitude) => {
              set('latitude', latitude)
              set('longitude', longitude)
            }}
            latitudeError={errors.latitude}
            longitudeError={errors.longitude}
          />
        </Card>

        <Card title="Preporuke">
          <Field id="difficulty" label="Težina" error={errors.difficulty} group>
            <ChoiceChips
              name="difficulty"
              single
              choices={DIFFICULTIES}
              selected={values.difficulty ? [values.difficulty as Difficulty] : []}
              onChange={([value]) => set('difficulty', value)}
              describedBy={describedBy('difficulty')}
            />
          </Field>
          <Field id="recommended_seasons" label="Sezona" error={errors.recommended_seasons} group>
            <ChoiceChips
              name="recommended_seasons"
              choices={SEASONS}
              selected={values.recommended_seasons as Season[]}
              onChange={(value) => set('recommended_seasons', value)}
              describedBy={describedBy('recommended_seasons')}
            />
          </Field>
          <Field id="recommended_times_of_day" label="Doba dana" error={errors.recommended_times_of_day} group>
            <ChoiceChips
              name="recommended_times_of_day"
              choices={TIMES}
              selected={values.recommended_times_of_day as TimeOfDay[]}
              onChange={(value) => set('recommended_times_of_day', value)}
              describedBy={describedBy('recommended_times_of_day')}
            />
          </Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field
              id="recommended_trip_length_hours"
              label="Trajanje izlaska (sati)"
              error={errors.recommended_trip_length_hours}
            >
              <input
                id="recommended_trip_length_hours"
                type="number"
                inputMode="numeric"
                min={TRIP_HOURS_MIN}
                max={TRIP_HOURS_MAX}
                value={values.recommended_trip_length_hours}
                onChange={(event) => set('recommended_trip_length_hours', event.target.value)}
                aria-invalid={errors.recommended_trip_length_hours ? true : undefined}
                aria-describedby={describedBy('recommended_trip_length_hours')}
                className={inputClass(!!errors.recommended_trip_length_hours)}
              />
            </Field>
            <Field id="recommended_fisherman_count" label="Broj ribolovaca" error={errors.recommended_fisherman_count}>
              <input
                id="recommended_fisherman_count"
                type="number"
                inputMode="numeric"
                min={FISHERMEN_MIN}
                max={FISHERMEN_MAX}
                value={values.recommended_fisherman_count}
                onChange={(event) => set('recommended_fisherman_count', event.target.value)}
                aria-invalid={errors.recommended_fisherman_count ? true : undefined}
                aria-describedby={describedBy('recommended_fisherman_count')}
                className={inputClass(!!errors.recommended_fisherman_count)}
              />
            </Field>
          </div>
          <Field id="fish_ids" label="Ciljane ribe" error={errors.fish_ids} group>
            {fish.isPending ? (
              <p className="text-sm text-muted">Učitavanje…</p>
            ) : (
              <ChoiceChips
                name="fish_ids"
                choices={fishChoices}
                selected={values.fish_ids}
                onChange={(value) => set('fish_ids', value)}
                describedBy={describedBy('fish_ids')}
              />
            )}
          </Field>
          <Field id="badge_ids" label="Oznake" hint="Nije obavezno" error={errors.badge_ids} group>
            {badges.isPending ? (
              <p className="text-sm text-muted">Učitavanje…</p>
            ) : (
              <ChoiceChips
                name="badge_ids"
                choices={badgeChoices}
                selected={values.badge_ids}
                onChange={(value) => set('badge_ids', value)}
                describedBy={describedBy('badge_ids')}
              />
            )}
          </Field>
        </Card>

        <Card title="Opis">
          <TextArea
            id="gear_and_baits"
            label="Oprema i mamci"
            value={values.gear_and_baits}
            error={errors.gear_and_baits}
            onChange={(value) => set('gear_and_baits', value)}
          />
          <TextArea
            id="technique"
            label="Tehnika"
            value={values.technique}
            error={errors.technique}
            onChange={(value) => set('technique', value)}
          />
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card title="Slika">
          <ImageField
            currentUrl={location?.image_url ?? null}
            file={imageFile}
            onFileChange={(file) => {
              setImageFile(file)
              setImageRemoved(false)
            }}
            removed={imageRemoved}
            onRemovedChange={setImageRemoved}
            error={errors.image}
            onError={(message) => setErrors((current) => ({ ...current, image: message }))}
          />
          {errors.image && (
            <p id={fieldErrorId('image')} className="text-sm font-semibold text-red-700">
              {errors.image}
            </p>
          )}
        </Card>

        <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/5">
          {formError && (
            <p role="alert" className="mb-3 text-sm font-semibold text-red-700">
              {formError}
            </p>
          )}
          {Object.values(errors).some(Boolean) && !formError && (
            <p role="alert" className="mb-3 text-sm font-semibold text-red-700">
              Proverite označena polja.
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand-600 px-6 font-bold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {saving ? 'Čuvanje…' : location ? 'Sačuvaj izmene' : 'Objavi lokaciju'}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={saving}
            className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-full font-semibold text-muted hover:bg-brand-50 hover:text-ink"
          >
            Otkaži
          </button>
        </div>
      </aside>
    </form>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-6 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/5 sm:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

function TextArea(props: {
  id: 'gear_and_baits' | 'technique'
  label: string
  value: string
  error?: string
  onChange: (value: string) => void
}) {
  const { id, label, value, error, onChange } = props
  return (
    <Field id={id} label={label} hint={`${value.trim().length} / ${TEXT_MAX}`} error={error}>
      <textarea
        id={id}
        rows={5}
        value={value}
        maxLength={TEXT_MAX}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? fieldErrorId(id) : undefined}
        className={`${inputClass(!!error)} resize-y`}
      />
    </Field>
  )
}
