// Ids and classes shared by form controls and the Field around them (components/ui/Field.tsx)

export const fieldErrorId = (id: string) => `${id}-error`
export const fieldHintId = (id: string) => `${id}-hint`

// Shared look of text inputs, selects and text areas in forms
export const inputClass = (invalid: boolean) =>
  `w-full rounded-2xl bg-white px-4 py-3 text-ink ring-1 ring-inset outline-none transition placeholder:text-muted/70 focus:ring-2 ${
    invalid ? 'ring-red-400 focus:ring-red-500' : 'ring-ink/15 focus:ring-brand-500'
  }`
