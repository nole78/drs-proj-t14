# Uputstvo za AI agente

Ovo uputstvo važi za sve AI asistente/agente (Claude Code, Codex, Copilot, Cursor, ...) koji rade na ovom repozitorijumu.

## Šta agent sme da radi

Bez posebnog zahteva:

- **Testovi za backend** — samo u `backend/tests/`.
- **Dokumentacija** — `README.md`, `CONTRIBUTING.md` i fajlovi u `docs/` (osim specifikacije u `docs/specification/`).
- **Čitanje** celog repozitorijuma (kod, specifikaciju) da bi razumeo šta radi, testira ili dokumentuje.

Samo kada član tima to izričito zatraži:

- **Pisanje i izmena koda** (backend, frontend, Docker fajlovi, SQL skripte, konfiguracija), po pravilima iz ovog uputstva.
- **GitHub** — pisanje issue-a, PR-ova (naslov i opis), komentara i review-a.
- Izmena ovog fajla.

## Šta agent NE sme da radi

- Ne piše i ne menja kod dok se to izričito ne zatraži. Pitanje o kodu nije zahtev za izmenu.
- Menja samo ono što je potrebno za zadatak koji je dobio.
- Ne menja specifikaciju (`docs/specification/`).
- Frontend testovi se **ne pišu**.
- Ako test otkrije bag u kodu, agent ga **ne popravlja** bez zahteva — prijavi ga korisniku (koji test pada, zašto i gde je verovatno uzrok).
- Ako zadatak traži nešto što nije zatraženo (nova zavisnost, refaktor radi testabilnosti), agent to **predloži** korisniku, ne radi sam.

## Struktura backenda

Agenti prate postojeću strukturu i ne uvode nove foldere bez dogovora sa timom.

| Folder u `backend/src/` | Sadržaj |
|---|---|
| `controllers/` | Flask blueprint-i i rute |
| `services/` | poslovna logika |
| `models/` | SQLAlchemy modeli |
| `dtos/` | objekti koji se šalju klijentu |
| `persistence/` | pristup bazi |
| `middlewares/` | obrada zahteva pre i posle ruta |
| `development/` | pomoćne skripte za razvoj (npr. seed) |

- Fajlovi se imenuju malim slovima sa donjom crtom (`user_dto.py`), klase u PascalCase (`UserDTO`).
- Svaki folder ima `__init__.py`. Kada se u folder doda nešto što se koristi van njega, dodaje se i import u njegov `__init__.py`:

  ```python
  # dtos/__init__.py
  from dtos.user_dto import UserDTO
  ```

  Na drugim mestima se onda uvozi iz foldera: `from dtos import UserDTO`.
- Ako takav import pravi kružnu zavisnost (circular import), ne dodaje se, nego se prijavljuje korisniku.

## Struktura frontenda

Važi isto kao za backend: prati se postojeća struktura, a novi folderi se ne uvode bez dogovora sa timom.

| U `frontend/src/` | Sadržaj |
|---|---|
| `api/` | funkcije za pozive ka backendu, bez React-a; jedan fajl po resursu (`users.ts`), plus `httpClient.ts` i `queryClient.ts` |
| `dtos/` | TypeScript tipovi za podatke sa mreže; jedan fajl po resursu (`user.ts` → `UserDTO`), prate `backend/src/dtos/` |
| `hooks/` | React hook-ovi: `useSession` i query/mutation hook-ovi po resursu (`useUsers.ts`) |
| `context/` | React context-i i njihovi provider-i (`SessionProvider`) |
| `components/ui/` | generičke komponente bez poslovne logike (`Button`, `Input`, `Modal`) |
| `components/layout/` | okvir sajta: `AppLayout`, `Navbar`, `ProtectedRoute` |
| `components/<oblast>/` | komponente jedne oblasti (`components/locations/LocationCard.tsx`) |
| `pages/<oblast>/` | stranice, po jedna za svaku rutu (`pages/admin/UsersPage.tsx`) |
| `utils/` | pomoćne funkcije bez React-a (`jwt.ts`, `tokenStorage.ts`) |
| `router.tsx` | sve rute aplikacije |

- Komponente i stranice uvek idu u podfolder oblasti (`auth`, `admin`, `locations`, `catches`, `profile`, `errors`, ...), nikad direktno u `components/` ili `pages/`. Komponenta koju koristi više oblasti ide u `components/ui/`.
- Imenovanje:
  - komponente i stranice: PascalCase `.tsx`, fajl se zove kao komponenta; stranice se završavaju sa `Page` (`LoginPage.tsx`);
  - hook-ovi: `useNesto.ts`;
  - ostalo: camelCase `.ts` (`queryClient.ts`); fajlovi u `api/` po resursu u množini (`locations.ts`), u `dtos/` u jednini (`location.ts`).
- Samo imenovani exporti (`export function LoginPage`), bez `export default`.
- Nema `index.ts` fajlova za ponovni export (za razliku od `__init__.py` na backendu): uvozi se direktno iz fajla (`import type { UserDTO } from '../dtos/user'`).
- Tipovi sa mreže imaju sufiks `DTO` i ista imena polja kao na backendu (`snake_case`, kako stižu).
- Umesto TypeScript `enum`-a (zabranjen zbog `erasableSyntaxOnly`) koristi se `const` objekat i tip istog imena, kao `UserRole` u `dtos/user.ts`.

### Pozivi ka backendu

Primer celog toka je u [CONTRIBUTING.md](CONTRIBUTING.md#pozivi-ka-backendu).

- Komponente i stranice ne zovu `fetch` ni `api` direktno, nego uvek kroz hook iz `hooks/`.
- Funkcije u `api/` koriste `api` iz `api/httpClient.ts`: on dodaje token, vraća sadržaj polja `data` i za svaki odgovor koji nije 2xx baca `ApiError`.
- Čitanje podataka ide kroz `useQuery`, a izmene (POST, PUT, PATCH, DELETE) kroz `useMutation`, koji u `onSuccess` poziva `invalidateQueries` za podatke koje je izmena promenila.
- Query ključevi resursa su u objektu `<resurs>Keys` u fajlu njegovog hook-a (`locationKeys` u `useLocations.ts`), a ne kucaju se ručno po komponentama.
- `useEffect` se ne koristi za učitavanje podataka, nego samo za ono što nije zahtev ka backendu (WebSocket, tajmeri, rad sa DOM-om).

### Sesija i zaštićene rute

- Token i uloga se čitaju samo kroz `useSession()`, nikad direktno iz `localStorage`.
- Zaštićena stranica se ne proverava u samoj stranici, nego se njena ruta stavlja unutar `ProtectedRoute` u `router.tsx` (`roles` je spisak dozvoljenih uloga; bez njega može svaki prijavljeni korisnik).
- Uloga iz tokena služi samo za prikaz i preusmeravanje; prava proverava backend.

## Kako se pišu testovi

- Framework: **pytest**.
- Fajlovi: `test_<modul>.py` u odgovarajućem folderu (vidi ispod), funkcije `test_<šta_se_testira>()`.
- Zajednički fixture-i (Flask test klijent, test baza, mock Redis) idu u `backend/tests/conftest.py`.
- Struktura `backend/tests/` prati strukturu `backend/src/` i ima samo ove foldere:

  | Folder u `backend/tests/` | Sadržaj |
  |---|---|
  | `controllers/` | testovi ruta (`src/controllers/users.py` → `tests/controllers/test_users.py`) |
  | `services/` | testovi poslovne logike (`src/services/auth.py` → `tests/services/test_auth.py`) |
  | `integration/` | testovi koji proveravaju više slojeva zajedno |
  | `helpers/` | po potrebi: pomoćni kod za testove, npr. za integracione (bez samih testova) |

- `backend/tests/` i svaki njegov podfolder imaju `__init__.py`. Bez toga bi se `tests/controllers` i `tests/services` sudarali sa istoimenim paketima iz `src/`.
- Testovi ne smeju da zavise od spoljnih servisa (Open-Meteo, SMTP) — koristiti mock (`unittest.mock` / `pytest-mock`).
- Testovi ne smeju da koriste produkcionu/razvojnu bazu; koristiti zasebnu test bazu ili mock.
- Svaki test treba da bude nezavisan od redosleda izvršavanja.

Pokretanje (iz `backend/`):

```bash
uv run pytest
```
