import { useMemo } from 'react'
import { fieldErrorId, inputClass } from '../../utils/formField'
import { LocationPointMap } from './LocationPointMap'

export type CoordinatePickerProps = {
  // As typed, so a half-typed number isn't rewritten under the cursor
  latitude: string
  longitude: string
  onChange: (latitude: string, longitude: string) => void
  latitudeError?: string
  longitudeError?: string
}

// Pick the spot on the map (click, or drag the pin), or type the numbers; each follows the other
export function CoordinatePicker({ latitude, longitude, onChange, latitudeError, longitudeError }: CoordinatePickerProps) {
  const point = useMemo(() => {
    const lat = Number(latitude)
    const lng = Number(longitude)
    const valid = latitude.trim() && longitude.trim() && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    return valid && Number.isFinite(lat) && Number.isFinite(lng) ? { latitude: lat, longitude: lng } : null
  }, [latitude, longitude])

  return (
    <div className="flex flex-col gap-3">
      <LocationPointMap
        point={point}
        onChange={(picked) => onChange(String(picked.latitude), String(picked.longitude))}
        label="Izbor tačke na mapi: kliknite na mapu ili prevucite pin"
        className="h-80"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <CoordinateInput
          id="latitude"
          label="Geografska širina"
          value={latitude}
          error={latitudeError}
          onChange={(value) => onChange(value, longitude)}
        />
        <CoordinateInput
          id="longitude"
          label="Geografska dužina"
          value={longitude}
          error={longitudeError}
          onChange={(value) => onChange(latitude, value)}
        />
      </div>
    </div>
  )
}

function CoordinateInput(props: {
  id: string
  label: string
  value: string
  error?: string
  onChange: (value: string) => void
}) {
  const { id, label, value, error, onChange } = props
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-muted">
        {label}
      </label>
      <input
        id={id}
        inputMode="decimal"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(',', '.'))}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? fieldErrorId(id) : undefined}
        className={`${inputClass(!!error)} tabular-nums`}
      />
      {error && (
        <p id={fieldErrorId(id)} className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
