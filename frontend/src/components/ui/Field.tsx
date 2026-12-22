import type { ReactNode } from 'react'
import { fieldErrorId, fieldHintId } from '../../utils/formField'

export type FieldProps = {
  // Ties the label and messages to the control: the control gets this id
  id: string
  label: string
  hint?: string
  error?: string
  // fieldset: for a group of checkboxes or buttons, labelled by a legend instead of a <label>
  group?: boolean
  children: ReactNode
  className?: string
}

// The label, hint and error around one form control. The control itself sets
// aria-describedby={fieldErrorId(id)} and aria-invalid when there is an error.
export function Field({ id, label, hint, error, group = false, children, className = '' }: FieldProps) {
  const messages = (
    <>
      {hint && (
        <p id={fieldHintId(id)} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={fieldErrorId(id)} className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
    </>
  )

  if (group) {
    return (
      <fieldset id={id} tabIndex={-1} className={`flex flex-col gap-2 outline-none ${className}`}>
        <legend className="mb-2 font-semibold text-ink">{label}</legend>
        {children}
        {messages}
      </fieldset>
    )
  }
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="font-semibold text-ink">
        {label}
      </label>
      {children}
      {messages}
    </div>
  )
}
