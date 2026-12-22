import type { InputHTMLAttributes } from 'react'

type FormFieldProps = InputHTMLAttributes<HTMLInputElement> & {
    label: string
    error?: string
}

export function FormField({ label, error, ...input }: FormFieldProps) {
    return (
        <label className="flex flex-col gap-1">
            {label}
            <input className="rounded border border-gray-300 px-3 py-2" {...input} />
            {error && <span className="text-sm text-red-600">{error}</span>}
        </label>
    )
}