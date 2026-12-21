import { useState, type ChangeEvent, type SyntheticEvent } from "react";
import type { RegisterRequestDTO } from "../../dtos/auth";
import { useRegister } from "../../hooks/useAuth";
import { useSession } from "../../hooks/useSession";
import { Link, Navigate } from "react-router";
import { getErrorMessage, getFieldErrors } from "../../utils/apiError";
import { FormField } from "../../components/ui/FormField";

type Form = Omit<RegisterRequestDTO, 'gender'> & { gender: string; confirm_password: string }
type Errors = Partial<Record<keyof Form, string>>

const EMPTY: Form = {
    name: '',
    surname: '',
    email: '',
    password: '',
    confirm_password: '',
    date_of_birth: '',
    gender: '',
    state: '',
    street: '',
    street_number: '',
}

function validate(form: Form): Errors {
    const errors: Errors = {}
    for (const field of ['name', 'surname', 'state', 'street', 'street_number'] as const) {
        if (!form[field].trim()) errors[field] = 'Obavezno polje'
    }

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) errors.email = 'Neispravna imejl adresa'

    if (form.password !== form.confirm_password) errors.confirm_password = 'Lozinke se moraju podudarati'

    const today = new Date().toLocaleDateString('sv')
    if (!form.date_of_birth || form.date_of_birth >= today || form.date_of_birth < '1900-01-01') {
        errors.date_of_birth = 'Neispravan datum rođenja'
    }

    if (!form.gender) errors.gender = 'Izaberite pol'

    return errors
}

export function RegisterPage() {
    const { isAuthenticated } = useSession()
    const register = useRegister()
    const [form, setForm] = useState<Form>(EMPTY)
    const [clientErrors, setClientErrors] = useState<Errors>({})

    if(isAuthenticated) return <Navigate to="/" replace/>

    const errors: Errors = { ...getFieldErrors(register.error), ...clientErrors }

    const bind = (field: keyof Form) => ({
        value: form[field],
        error: errors[field],
        onChange: (e: ChangeEvent<HTMLInputElement>) => {
            register.reset()
            setClientErrors((errors) => ({ ...errors, [field]: undefined }))
            setForm({ ...form, [field]: e.target.value })
        }
    })

    function handleSubmit(e: SyntheticEvent) {
        e.preventDefault()
        register.reset()
        const found = validate(form)
        setClientErrors(found)
        if (Object.keys(found).length > 0) return

        const { confirm_password: _, gender, ...rest } = form
        register.mutate({ ...rest, gender: gender as RegisterRequestDTO['gender'] })
    }

    return (
        <div className="mx-auto flex w-full max-w-sm flex-col gap-4 p-4">
            <h1 className="text-2xl font-semibold">Registracija</h1>
            <form className="flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
                <FormField label="Ime" {...bind('name')} />
                <FormField label="Prezime" {...bind('surname')} />
                <FormField label="Email" type="email" {...bind('email')} />
                <FormField label="Lozinka" type="password" {...bind('password')} />
                <FormField label="Potvrda lozinke" type="password" {...bind('confirm_password')} />
                <FormField label="Datum rođenja" type="date" {...bind('date_of_birth')} />
                <label className="flex flex-col gap-1">
                    Pol
                    <select
                        className="rounded border border-gray-300 px-3 py-2"
                        value={form.gender}
                        onChange={(e) => {
                            register.reset()
                            setClientErrors((errors) => ({ ...errors, gender: undefined }))
                            setForm({ ...form, gender: e.target.value })
                        }}
                    >
                        <option value="">Izaberite pol:</option>
                        <option value="female">Ženski</option>
                        <option value="male">Muški</option>
                        <option value="other">Drugo</option>
                    </select>
                    {errors.gender && <span className="text-sm text-red-600">{errors.gender}</span>}
                </label>
                <FormField label="Država" {...bind('state')} />
                <FormField label="Ulica" {...bind('street')} />
                <FormField label="Broj" {...bind('street_number')} />
                {register.isError && <p className="text-red-600">{getErrorMessage(register.error)}</p>}
                <button className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50" disabled={register.isPending}>
                    Registruj se
                </button>
            </form>
            <p>
                Već imate nalog?{' '}
                <Link className="underline" to="/login">
                    Prijavi se
                </Link>
            </p>
        </div>
  )
}

