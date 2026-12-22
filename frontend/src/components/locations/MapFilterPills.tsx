import type { ReactNode } from 'react'
import type { LocationFilters } from '../../api/locations'
import { Difficulty, WaterType } from '../../dtos/location'
import { useBadges } from '../../hooks/useBadges'
import { useFish } from '../../hooks/useFish'
import { Dropdown } from '../ui/Dropdown'
import { Icon } from '../ui/Icon'
import { Pill } from '../ui/Pill'
import { BadgeIcon } from './BadgeIcon'
import { DIFFICULTY_LABELS, WATER_TYPE_LABELS } from './locationLabels'

export type MapFilterPillsProps = {
  filters: LocationFilters
  onChange: (next: LocationFilters) => void
}

type Option<T> = { value: T; label: string; icon?: ReactNode }

function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
}

// One pill with a checkbox list; blue with a count while something is chosen
function FilterPill<T extends string | number>({
  label,
  options,
  selected,
  onChange,
  note,
}: {
  label: string
  options: Option<T>[]
  selected: T[]
  onChange: (next: T[]) => void
  note?: string
}) {
  return (
    <Dropdown
      title={label}
      trigger={({ open, toggle: toggleOpen, ...aria }) => (
        <Pill active={open || selected.length > 0} count={selected.length} onClick={toggleOpen} {...aria}>
          {label}
          <Icon name="chevronDown" size={16} />
        </Pill>
      )}
    >
      {() => (
        <fieldset>
          <legend className="sr-only">{label}</legend>
          {note && <p className="px-2 pt-1 pb-2 text-xs text-muted">{note}</p>}
          {options.map((option) => (
            <label
              key={option.value}
              className="flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-2 text-sm font-medium text-ink hover:bg-brand-50"
            >
              <input
                type="checkbox"
                checked={selected.includes(option.value)}
                onChange={() => onChange(toggle(selected, option.value))}
                className="size-4 accent-brand-600"
              />
              {option.icon}
              {option.label}
            </label>
          ))}
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="mt-1 w-full rounded-xl px-2 py-2 text-left text-sm font-semibold text-brand-700 hover:bg-brand-50"
            >
              Poništi
            </button>
          )}
        </fieldset>
      )}
    </Dropdown>
  )
}

const WATER_OPTIONS: Option<WaterType>[] = Object.values(WaterType).map((value) => ({
  value,
  label: WATER_TYPE_LABELS[value],
}))
const DIFFICULTY_OPTIONS: Option<Difficulty>[] = Object.values(Difficulty).map((value) => ({
  value,
  label: DIFFICULTY_LABELS[value],
}))

// The filter pills beside the search box: water type, difficulty, fish and badges
export function MapFilterPills({ filters, onChange }: MapFilterPillsProps) {
  const fish = useFish()
  const badges = useBadges()

  return (
    <>
      <FilterPill
        label="Vrsta vode"
        options={WATER_OPTIONS}
        selected={filters.water_type}
        onChange={(water_type) => onChange({ ...filters, water_type })}
      />
      <FilterPill
        label="Težina"
        options={DIFFICULTY_OPTIONS}
        selected={filters.difficulty}
        onChange={(difficulty) => onChange({ ...filters, difficulty })}
      />
      <FilterPill
        label="Ribe"
        options={(fish.data ?? []).map((item) => ({ value: item.id, label: item.name }))}
        selected={filters.fish}
        onChange={(next) => onChange({ ...filters, fish: next })}
        note="Lokacije sa bar jednom izabranom ribom"
      />
      <FilterPill
        label="Oznake"
        options={(badges.data ?? []).map((badge) => ({
          value: badge.code,
          label: badge.name,
          icon: <BadgeIcon code={badge.code} label={badge.name} decorative size={22} />,
        }))}
        selected={filters.badge}
        onChange={(badge) => onChange({ ...filters, badge })}
        note="Lokacije koje imaju sve izabrane oznake"
      />
    </>
  )
}
