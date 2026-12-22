import type { ReactNode } from 'react'

export type Choice<T> = {
  value: T
  label: string
  icon?: ReactNode
}

export type ChoiceChipsProps<T> = {
  // Names the inputs; also groups the radios when single
  name: string
  choices: Choice<T>[]
  selected: T[]
  onChange: (selected: T[]) => void
  // One value (radios) instead of any number (checkboxes)
  single?: boolean
  describedBy?: string
}

// Options as pill-shaped chips over real checkboxes or radios, so the keyboard and screen
// readers treat them as the form controls they are
export function ChoiceChips<T extends string | number>({
  name,
  choices,
  selected,
  onChange,
  single = false,
  describedBy,
}: ChoiceChipsProps<T>) {
  const toggle = (value: T) => {
    if (single) onChange([value])
    else onChange(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value])
  }

  return (
    <div className="flex flex-wrap gap-2">
      {choices.map((choice) => {
        const checked = selected.includes(choice.value)
        return (
          <label
            key={choice.value}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold ring-1 transition ring-inset has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${
              checked ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-ink ring-ink/15 hover:bg-brand-50'
            } ${choice.icon ? 'pl-1.5' : ''}`}
          >
            <input
              type={single ? 'radio' : 'checkbox'}
              name={name}
              value={String(choice.value)}
              checked={checked}
              onChange={() => toggle(choice.value)}
              aria-describedby={describedBy}
              className="sr-only"
            />
            {choice.icon}
            {choice.label}
          </label>
        )
      })}
    </div>
  )
}
