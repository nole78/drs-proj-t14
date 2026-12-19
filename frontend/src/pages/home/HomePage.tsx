import { useHealth } from '../../hooks/useHealth'

// TEMPORARY: backend connectivity test, remove once real pages exist (see docs/decisions.md)
export function HomePage() {
  const health = useHealth()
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
    </div>
  )
}
