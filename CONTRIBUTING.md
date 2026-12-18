# Kako doprinositi projektu

## Tim

| Član | GitHub | Zaduženja |
|---|---|---|
| David Novaković | [@nole78](https://github.com/nole78) | Struktura projekta, Docker (PostgreSQL, Redis), model baze i ORM |
| Ignjat Radojičić | [@IgnjatRadojicic](https://github.com/IgnjatRadojicic) | |
| Marton Viktor Melar | [@Martonelly](https://github.com/Martonelly) | |
| Anja Srećković | [@anja-sreckovic](https://github.com/anja-sreckovic) | |

## Tok rada

1. **Issue.** Svaki zadatak ima svoj issue. Pre početka rada dodeli issue sebi, da dvoje ne radi isto.
2. **Grana.** Napravi novu granu iz ažurnog `main`-a:
   ```bash
   git switch main
   git pull
   git switch -c feature/<broj-issue-a>-<kratak-opis>
   ```
   Prefiksi: `feature/` (nova funkcionalnost), `fix/` (ispravka), `docs/` (dokumentacija), `chore/` (konfiguracija, Docker, zavisnosti).
   Primer: `feature/12-jwt-login`.
3. **Commit-ovi.** Mali i smisleni, sa porukom u imperativu koja kaže *šta* commit radi:
   `Add User and Location models`, `Fix login lockout TTL`.
4. **Pull request.** Kad je zadatak gotov, otvori PR ka `main`-u. U opisu napiši šta je urađeno i dodaj `Closes #<broj>` da se issue sam zatvori pri merge-u.
5. **Review.** Bar jedan drugi član tima mora da odobri PR pre merge-a. Direktan push na `main` nije dozvoljen.
6. **Merge.** Merge radi autor PR-a posle odobrenja. Granu posle toga obriši.

Pre otvaranja PR-a:
- povuci najnoviji `main` i reši konflikte kod sebe;
- proveri da se aplikacija pokreće i da testovi prolaze (`uv run pytest` u `backend/`).

## Konfiguracija i tajne

- Sve vrednosti zavisne od okruženja (lozinke, JWT secret, URL-ovi, API ključevi) idu u `.env`, nikad u kod. Backend i frontend imaju zasebne `.env` fajlove (`backend/.env`, `frontend/.env`).
- `.env` se **ne commit-uje**. Kad dodaš novu promenljivu, dodaj je i u `.env.example` sa primer vrednošću.

## Baza podataka

- Šemu definišu **SQLAlchemy modeli** u backend-u. SQL se ne piše ručno.
- Svaka izmena modela ide uz migraciju (Flask-Migrate / Alembic):
  ```bash
  uv run flask --app src/app.py db migrate -m "Kratak opis izmene"
  uv run flask --app src/app.py db upgrade
  ```
- Generisanu migraciju pregledaj pre commit-a i commit-uj je zajedno sa izmenom modela.
- Ne menjaj migracije koje su već na `main`-u. Za ispravku napravi novu migraciju.

## Python

- Koristi se [uv](https://docs.astral.sh/uv/); virtuelno okruženje (`backend/.venv`) pravi sam:
  ```bash
  cd backend
  uv sync
  ```
- Nove zavisnosti se dodaju komandom, ne ručno i ne preko `pip`:
  ```bash
  uv add <paket>          # zavisnost aplikacije
  uv add --dev <paket>    # razvojna zavisnost (npr. pytest)
  ```
- `pyproject.toml` i `uv.lock` se commit-uju zajedno. `uv.lock` se ne menja ručno; konflikt u njemu rešava se tako što se uzme verzija sa `main`-a i ponovo pokrene `uv lock`.

## Frontend

Struktura foldera i pravila imenovanja su u [AGENTS.md](AGENTS.md#struktura-frontenda) i važe i za ljude.

### Zavisnosti

- Nove zavisnosti se dodaju komandom iz `frontend/`:
  ```bash
  npm install <paket>       # zavisnost aplikacije
  npm install -D <paket>    # razvojna zavisnost (alati, tipovi)
  ```
- `package.json` i `package-lock.json` se commit-uju zajedno. Posle `git pull` pokreni `npm install` ako se promenio `package-lock.json`. Konflikt u njemu rešava se tako što se uzme verzija sa `main`-a i ponovo pokrene `npm install`.

### Pozivi ka backendu

Podaci sa backenda idu kroz [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview). Komponenta ne zove `fetch`, nego koristi hook, a hook koristi funkciju iz `api/`. Tako stanje učitavanja i greške, keš i osvežavanje posle izmene ne pišemo ručno u svakoj komponenti.

Tok za jedan resurs (primer za lokacije; ovi fajlovi još ne postoje):

**1. `dtos/location.ts`**: oblik podataka kakav vraća backend.

```ts
export type LocationDTO = {
  id: number
  name: string
  latitude: number
  longitude: number
}

export type NewLocationDTO = Omit<LocationDTO, 'id'>
```

**2. `api/locations.ts`**: samo pozivi, bez React-a. `api.get` i ostali vraćaju sadržaj polja `data` iz odgovora, sami dodaju token, a za odgovor koji nije 2xx bacaju `ApiError` (sa `status` i `body`).

```ts
import type { LocationDTO, NewLocationDTO } from '../dtos/location'
import { api } from './httpClient'

export const getLocations = () => api.get<LocationDTO[]>('/api/locations')
export const getLocationById = (id: number) => api.get<LocationDTO>(`/api/locations/${id}`)
export const createLocation = (body: NewLocationDTO) => api.post<LocationDTO>('/api/locations', body)
```

**3. `hooks/useLocations.ts`**: `useQuery` za čitanje, `useMutation` za izmene.

```ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createLocation, getLocationById, getLocations } from '../api/locations'

// Ključevi keša za ovaj resurs; ['locations'] obuhvata i ['locations', id]
export const locationKeys = {
  all: ['locations'] as const,
  detail: (id: number) => ['locations', id] as const,
}

export function useLocations() {
  return useQuery({ queryKey: locationKeys.all, queryFn: getLocations })
}

export function useLocationById(id: number) {
  return useQuery({ queryKey: locationKeys.detail(id), queryFn: () => getLocationById(id) })
}

export function useCreateLocation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createLocation,
    // Posle uspešnog dodavanja lista lokacija se sama ponovo učita
    onSuccess: () => queryClient.invalidateQueries({ queryKey: locationKeys.all }),
  })
}
```

**4. `pages/locations/LocationsPage.tsx`**: komponenta samo koristi hook-ove.

```tsx
import { useCreateLocation, useLocations } from '../../hooks/useLocations'

export function LocationsPage() {
  const locations = useLocations() // učitava se kad se stranica otvori
  const create = useCreateLocation() // poziva se na klik

  if (locations.isPending) return <p>Učitavanje...</p>
  if (locations.isError) return <p>Greška: {locations.error.message}</p>

  return (
    <>
      <ul>
        {locations.data.map((location) => (
          <li key={location.id}>{location.name}</li>
        ))}
      </ul>
      <button
        onClick={() => create.mutate({ name: 'Dunav', latitude: 44.8, longitude: 20.4 })}
        disabled={create.isPending}
      >
        Dodaj
      </button>
      {create.isError && <p>{create.error.message}</p>}
    </>
  )
}
```

Primer koji već radi: `api/health.ts`, `hooks/useHealth.ts` i `pages/home/HomePage.tsx`.

| Umesto | Koristi |
|---|---|
| `useEffect` + `useState` za učitavanje pri otvaranju | `useQuery` (`data`, `isPending`, `isError`, `error`) |
| `fetch` na klik dugmeta | `useMutation` i `mutate(...)` |
| ručno ponovno učitavanje liste posle izmene | `invalidateQueries` u `onSuccess` mutacije |
| `setInterval` za periodično osvežavanje | `refetchInterval` u `useQuery` |
| `if` oko `useEffect`-a dok parametar ne postoji | `enabled: id !== undefined` u `useQuery` |
| radnja posle jednog konkretnog poziva (npr. preusmeravanje) | `mutate(body, { onSuccess: () => navigate('/...') })` |

Greška je `ApiError` kad je backend odgovorio, pa se po potrebi proverava `error instanceof ApiError && error.status === 404`. Ako je token istekao (backend vrati `401`), `api/httpClient.ts` sam odjavljuje korisnika.

### Sesija i zaštićene stranice

Token se čuva u `localStorage` i šalje u headeru `Authorization: Bearer <token>`. U komponentama se čita samo kroz `useSession()`:

```tsx
const { isAuthenticated, claims, hasRole, login, logout } = useSession()

hasRole(['author', 'admin']) // da li je korisnik autor ili administrator
login(token) // posle uspešne prijave, token iz odgovora backenda
```

Zaštićene stranice se dodaju u `router.tsx` unutar `ProtectedRoute`:

```tsx
{ element: <ProtectedRoute />, children: [                      // svaki prijavljeni korisnik
  { path: '/profile', element: <ProfilePage /> },
]},
{ element: <ProtectedRoute roles={['admin']} />, children: [   // samo administrator
  { path: '/admin/users', element: <UsersPage /> },
]},
```

Neprijavljenog korisnika `ProtectedRoute` šalje na `/login` (stranica sa koje je došao je u `location.state.from`), a korisniku bez dozvoljene uloge prikazuje stranicu 403. Ovo samo sakriva stranice u klijentu; backend i dalje mora da proveri token i ulogu na svakoj ruti.

## AI alati

AI asistenti u ovom repozitorijumu pišu backend testove i dokumentaciju, a kod, issue-e i PR-ove samo kada to član tima izričito zatraži. Pravila su u [AGENTS.md](AGENTS.md).
