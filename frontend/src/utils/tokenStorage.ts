// Keeps the access token in localStorage and notifies subscribers when it changes.
// Used by api/httpClient.ts (to send the token) and SessionProvider (to render the session).
const KEY = 'access_token'
const listeners = new Set<() => void>()

function notify() {
  listeners.forEach((listener) => listener())
}

export const tokenStorage = {
  get(): string | null {
    return localStorage.getItem(KEY)
  },

  set(token: string) {
    localStorage.setItem(KEY, token)
    notify()
  },

  clear() {
    localStorage.removeItem(KEY)
    notify()
  },

  // Signature matches useSyncExternalStore; also reacts to login/logout in other tabs
  subscribe(listener: () => void) {
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY) listener()
    }
    listeners.add(listener)
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', onStorage)
    }
  },
}
