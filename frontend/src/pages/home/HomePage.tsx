import { useHealth } from '../../hooks/useHealth'
import { useTestUsers } from '../../hooks/useTestUsers'

// TEMPORARY: backend connectivity test, remove once real pages exist (see docs/decisions.md)
export function HomePage() {
  const health = useHealth()
  const users = useTestUsers()
  const status = health.data

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4">
      <h1 className="text-3xl font-semibold">Ribolovne lokacije</h1>

      {health.isPending ? (
        <p>Učitavanje...</p>
      ) : health.isError ? (
        <p>Backend nije dostupan</p>
      ) : !status ? (
        <p>Health status nije dostupan</p>
      ) : (
        <ul className="text-center">
          {(['database', 'redis'] as const).map((name) => (
            <li key={name}>
              {name}:{' '}
              {status[name].running
                ? `radi (${status[name].latency_ms} ms)`
                : `ne radi (${status[name].error})`}
            </li>
          ))}
          <li>Provereno: {new Date(status.checked_at).toLocaleTimeString()}</li>
        </ul>
      )}

      {users.isPending ? (
        <p>Učitavanje...</p>
      ) : users.isError ? (
        <p>DB greška</p>
      ) : users.data.length === 0 ? (
        <p>Nema korisnika</p>
      ) : (
        <table className="border-separate border-spacing-x-4 text-left">
          <thead>
            <tr>
              <th>ID</th>
              <th>Ime</th>
              <th>Prezime</th>
              <th>Email</th>
              <th>Uloga</th>
            </tr>
          </thead>
          <tbody>
            {users.data.map((u) => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.name}</td>
                <td>{u.surname}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
