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
