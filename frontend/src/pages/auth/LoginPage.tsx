import { Link, Navigate, useLocation } from "react-router";
import { useSession } from "../../hooks/useSession";
import { useLogin } from "../../hooks/useAuth";
import { useState, type SyntheticEvent } from "react";
import { FormField } from "../../components/ui/FormField";
import { getErrorMessage } from "../../utils/apiError";

type LoginErrors = {
  email?: string
  password?: string
}

export function LoginPage() {
  const { isAuthenticated } = useSession()
  const location = useLocation()
  const login = useLogin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [clientErrors, setClientErrors] = useState<LoginErrors>({})

  if (isAuthenticated) return <Navigate to={location.state?.from ?? '/'} replace /> 
  
  function handleSubmit(e: SyntheticEvent) {
    e.preventDefault()
    login.reset()

    const errors: LoginErrors = {}
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) errors.email = 'Neispravna imejl adresa'
    if (!password) errors.password = 'Obavezno polje'
    setClientErrors(errors)
    if (Object.keys(errors).length > 0) return

    login.mutate({ email: email.trim(), password })
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-4">
      <h1 className="text-2xl font-semibold">Prijava</h1>
      <form className="flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
        <FormField 
          label="Email"
          type="email"
          value={email}
          error={clientErrors.email}
          onChange={(e) => {
            login.reset()
            setClientErrors((errors) => ({ ...errors, email: undefined }))
            setEmail(e.target.value)
          }}
          required />
        <FormField
          label="Lozinka"
          type="password"
          value={password}
          error={clientErrors.password}
          onChange={(e) => {
            login.reset()
            setClientErrors((errors) => ({ ...errors, password: undefined }))
            setPassword(e.target.value)
          }}
          required />
        {login.isError && <p className="text-red-600">{getErrorMessage(login.error)}</p>}
        <button className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50" disabled={login.isPending}>
          Prijavi se
        </button>
      </form>
      <p>
        Nemate nalog?{' '}
        <Link className="underline" to="/register">
          Registrujte se
        </Link>
      </p>
    </div>
  )
  
}
