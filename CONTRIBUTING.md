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

## Slike

Sve slike (lokacije, profili, ulovi, komentari) idu kroz zajednički modul `services/images.py`. Baza čuva samo **ključ** (`locations/3f2a….webp`) u koloni `image_path`; URL se pravi iz ključa tek kad se šalje klijentu.

### Kako se koristi

```python
from persistence import image_url
from services import save_image, delete_image

# kontroler: fajl iz multipart zahteva, polje "image"
key = save_image(request.files.get("image"), "catches")   # folder: locations, users, catches, comments
old_key, catch.image_path = catch.image_path, key
db.session.commit()
delete_image(old_key)            # stari fajl se briše tek POSLE uspešnog commit-a

# DTO: klijent dobija URL, nikad ključ
image_url=image_url(catch.image_path)    # None ako slike nema
```

- `save_image` prihvata samo prave JPEG, PNG i WebP slike (proverava se sadržaj, ne ime fajla), primenjuje rotaciju sa telefona, smanjuje na najviše 1600 px, briše sve metapodatke (i GPS koordinate) i čuva sve kao WebP. Svaki upload dobija novi ključ (uuid).
- Loša slika baca `ImageError`, a prevelik zahtev (preko 10 MB) `RequestEntityTooLarge`. Oba se u **svakom** blueprint-u automatski vraćaju kao JSON (`400`, odnosno `413`), pa nije potreban sopstveni handler. `fields.image` dobija samo multipart zahtev; prevelik JSON na bilo kojoj ruti dobija opštu poruku bez `fields`.
- Ako commit ne uspe, obriši novi fajl (`delete_image(key)`) i ne diraj stari. Primer je `set_location_image` u `services/locations.py`.
- `delete_image` nikad ne baca grešku: ako fajl ne može da se obriše, to se upiše u log, a zahtev uspeva (najgore što ostaje je višak fajla).
- Ako dva zahteva mogu istovremeno da menjaju sliku istog zapisa, stari ključ se čita tek posle zaključavanja reda (`SELECT ... FOR UPDATE`), inače jedan novi fajl ostaje bez zapisa. Primer je `_lock_image_path` u `services/locations.py`.
- Na frontendu proveri `file.size` pre slanja: kada backend odbije prevelik fajl, razvojni server (i neki proxy-ji) prekidaju vezu, pa `fetch` baca mrežnu grešku umesto da vrati JSON `413`.
- Slika se šalje zasebnim zahtevom posle kreiranja zapisa (`PUT /api/<resurs>/<id>/image`, multipart), kao kod lokacija.
- U testovima svaki test dobija privremeni folder za slike (`upload_dir` u `tests/conftest.py`), a `make_image()` i `upload()` iz `tests/helpers/factories.py` prave sliku u memoriji.

### Lokalno (sada)

Fajlovi se čuvaju u `backend/uploads/` (ne ide na git), a backend ih servira na `GET /api/images/<ključ>`. Podešavanja su u `backend/.env.example` (`IMAGE_STORAGE`, `UPLOAD_DIR`, `IMAGE_BASE_URL`) i imaju podrazumevane vrednosti, pa za lokalni rad ne treba ništa dodavati. U Docker-u `backend/uploads` treba da bude volume, da slike prežive ponovno pravljenje kontejnera.

### Cloudinary (pri deploy-u)

Specifikacija za deploy predlaže Cloudinary, jer besplatni Render nema trajni disk. Kod je pripremljen za to: servisi i DTO-ovi koriste samo `ImageStorage` (`persistence/image_storage.py`), pa se dodaje jedna klasa i menjaju env promenljive. Koraci:

1. Napraviti besplatan Cloudinary nalog; sa početne strane naloga uzeti *cloud name*, *API key* i *API secret*.
2. Dodati SDK: `uv add cloudinary`.
3. U `persistence/image_storage.py` dodati klasu sa istim metodama kao `LocalImageStorage` (`save`, `delete`, `url`), na primer:

   ```python
   import cloudinary.uploader

   class CloudinaryImageStorage:
       def __init__(self, base_url: str):
           self.base_url = base_url.rstrip("/")

       def save(self, key: str, data: bytes) -> None:
           # public_id bez ekstenzije; slika je već obrađena (WebP, bez metapodataka)
           cloudinary.uploader.upload(data, public_id=key.removesuffix(".webp"), format="webp", overwrite=False)

       def delete(self, key: str) -> None:
           cloudinary.uploader.destroy(key.removesuffix(".webp"), invalidate=True)

       def url(self, key: str) -> str:
           return f"{self.base_url}/{key}"
   ```

   i u `get_image_storage()` dodati granu `if kind == "cloudinary": return CloudinaryImageStorage(config["IMAGE_BASE_URL"])`. Pre pisanja proveriti aktuelnu Cloudinary dokumentaciju za Python SDK (imena parametara se menjaju).
4. Na serveru (ne u kodu) postaviti:
   ```
   IMAGE_STORAGE=cloudinary
   CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>    # SDK ga sam čita
   IMAGE_BASE_URL=https://res.cloudinary.com/<cloud_name>/image/upload
   ```
5. Ključevi u bazi ostaju isti, a `image_url` sada vraća Cloudinary adresu. Ruta `/api/images/...` tada vraća `404`, jer slike servira Cloudinary.
6. Slike koje već postoje lokalno treba jednom prebaciti (skripta koja za svaki fajl iz `uploads/` pozove `save` sa istim ključem) ili krenuti od prazne baze slika; seed nema slike.
7. Testovi i dalje koriste lokalno čuvanje (privremeni folder), pa im Cloudinary nalog nije potreban.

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
