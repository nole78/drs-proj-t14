import { useEffect, useState } from 'react'

const API = import.meta.env.VITE_API_URL

type User = { id: number; name: string; surname: string; email: string; role: string }

function get(path: string) {
  return fetch(API + path).then((res) => {
    if (!res.ok) throw new Error(res.statusText)
    return res
  })
}

// TEMPORARY: backend connectivity test, remove once real pages exist (see docs/decisions.md)
function App() {
  const [message, setMessage] = useState('Učitavanje...')
  const [users, setUsers] = useState<User[]>()
  const [dbError, setDbError] = useState(false)

  useEffect(() => {
    get('/')
      .then((res) => res.text())
      .then(setMessage)
      .catch(() => setMessage('Backend nije dostupan'))
    get('/api/test')
      .then((res) => res.json())
      .then((body) => setUsers(body.data))
      .catch(() => setDbError(true))
  }, [])

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-3xl font-semibold">Ribolovne lokacije</h1>
      <p>{message}</p>
      {dbError ? (
        <p>DB greška</p>
      ) : !users ? (
        <p>Učitavanje...</p>
      ) : users.length === 0 ? (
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
            {users.map((u) => (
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
    </main>
  )
}

export default App
