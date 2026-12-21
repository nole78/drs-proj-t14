# drs-proj-t14 — Platforma za razmenu ribolovnih lokacija i ulova

Projekat iz predmeta **Distribuirani računarski sistemi 2026/2027**.

Veb platforma na kojoj korisnici dele ribolovne lokacije, beleže ulove, prate lokacije i proveravaju
prognozu povoljnosti ribolova na osnovu vremenskih uslova.

Kompletna specifikacija: [docs/specification/projekat_specifikacija.pdf](docs/specification/projekat_specifikacija.pdf)

## Komponente sistema

| Komponenta | Tehnologija | Uloga |
|---|---|---|
| **Client** | React + Vite (TypeScript) | Korisnički interfejs; REST API + WebSocket ka Engine-u |
| **Engine** | Python Flask | Obrada REST zahteva, real-time događaji, jedini pristupa bazi, Redis-u i vremenskom API-ju |
| **Database** | PostgreSQL | Trajni podaci (pristup preko ORM-a — SQLAlchemy) |
| **Redis** | Redis | Keš, blokade prijave, crna lista tokena |
| Weather API | Open-Meteo (spoljni) | Vremenska prognoza za koordinate lokacije |

Klijent komunicira **samo** sa Engine-om. Svaka komponenta radi u zasebnom Docker kontejneru.

## Funkcionalnosti

- **Autentifikacija** — JWT; posle 3 neuspešne prijave blokada ~15 min (Redis ključ sa TTL-om); odjava stavljanjem tokena na crnu listu u Redis-u.
- **Korisnici** — registracija (ime, prezime, email, datum rođenja, pol, država, ulica, broj); uloge *ribolovac*, *autor*, *administrator*; zahtev za ulogu autora koji admin odobrava/odbija (sa razlogom) uz email obaveštenje i prikaz zahteva u realnom vremenu (WebSocket); izmena profila i profilna slika.
- **Ribolovne lokacije** — CRUD (samo autor lokacije menja/briše); koordinate, tip vode, ciljna riba, sezona, težina, oprema, tehnika, slika, oznake; ocene 1–5, omiljene, komentari.
- **Dnevnik ulova** — vrsta, težina, dužina, datum, slika; lista ulova i rekordni ulov po lokaciji.
- **Prognoza za ribolov** — temperatura, vetar, pritisak, prognoza 3–5 dana; ocena povoljnosti 0–100 (nepovoljno / umereno / povoljno); timeout + circuit breaker, fallback na keš.
- **Praćenje lokacija** — WebSocket obaveštenje pratiocima kada se zabeleži novi ulov.
- **Komentari** — naslov, tekst, opciona slika; email autoru lokacije.
- **Profil autora** — osnovni podaci, datum pridruživanja, broj lokacija, prosečna ocena, najveći ulov, lista lokacija.
- **Izveštaji** — admin statistika i PDF izveštaj (top 5 autora, najčešća vrsta ribe, ukupan broj ulova).
- **Redis keš** — vremenski podaci, popularne lokacije, top autori; definisan TTL i invalidacija.
- **Procesi** — zasebni procesi/workeri za računanje ocene prognoze, generisanje PDF-a i slanje email-ova.

## Struktura projekta

```
drs-proj-t14/
├── backend/              # Flask Engine
│   ├── src/              # izvorni kod
│   ├── migrations/       # migracije baze (Flask-Migrate)
│   ├── tests/            # testovi (pytest)
│   ├── pyproject.toml    # Python zavisnosti
│   ├── uv.lock           # zaključane verzije zavisnosti
│   ├── .env.example      # primer environment promenljivih
│   └── Dockerfile        # (dolazi) slika za Engine
├── frontend/             # React + Vite klijent
│   ├── src/              # izvorni kod
│   ├── .env.example      # primer environment promenljivih
│   └── Dockerfile        # (dolazi) slika za Client
├── docs/                 # dokumentacija i specifikacija
├── docker-compose.yml    # PostgreSQL + Redis (kasnije i backend/frontend)
├── .env.example          # primer promenljivih za Docker Compose
├── AGENTS.md             # pravila za AI agente (CLAUDE.md upućuje na njega)
├── CONTRIBUTING.md       # tim i tok rada
└── README.md
```

Struktura foldera backenda i frontenda opisana je u [AGENTS.md](AGENTS.md#struktura-backenda) i važi za ceo tim. Kako se na frontendu pozivaju backend rute: [CONTRIBUTING.md](CONTRIBUTING.md#pozivi-ka-backendu).

## Pokretanje

### Potrebni alati

- [uv](https://docs.astral.sh/uv/getting-started/installation/) — Python zavisnosti i virtuelno okruženje (Python 3.11+)
  ```bash
  curl -LsSf https://astral.sh/uv/install.sh | sh                                    # Linux / macOS
  powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex" # Windows
  ```
- [Node.js](https://nodejs.org/) 20.19+ ili 22.12+ (sa `npm`)
- Docker sa Docker Compose (za PostgreSQL i Redis)

Redosled pri prvom pokretanju: baza → backend (zavisnosti, migracije, seed) → frontend.

### 1. PostgreSQL i Redis

Iz korena projekta:

```bash
cp .env.example .env         # pa popuni vrednosti
docker compose up -d
docker compose ps            # oba servisa treba da budu "healthy"
```

Korisnik, lozinka, ime baze i port iz ovog `.env` fajla moraju da se poklapaju sa `DATABASE_URL` u `backend/.env`, a port Redis-a sa `REDIS_URL`.

PostgreSQL uzima korisnika, lozinku i ime baze samo pri prvom pokretanju. Ako ih kasnije promeniš, potrebno je `docker compose down -v`, što **briše sve podatke** u bazi i Redis-u.

Zaustavljanje (podaci ostaju): `docker compose down`.

### 2. Backend

Sve komande se pokreću iz `backend/`.

#### Instalacija zavisnosti

```bash
cd backend
uv sync                      # pravi .venv i instalira zavisnosti iz uv.lock
cp .env.example .env         # pa popuni vrednosti
```

Sve promenljive iz `backend/.env.example` moraju da postoje u `backend/.env`, inače se backend ne pokreće. Posle `git pull` proveri da li je dodata neka nova. `HEALTHCHECK_INTERVAL_MS` je razmak između provera baze i Redis-a, u milisekundama.

`uv sync` pokreni ponovo kad god se posle `git pull` promeni `uv.lock`.

#### Tabele u bazi

```bash
uv run flask --app src/app.py db upgrade
```

Pokreni pri prvom pokretanju i posle svake nove migracije. Kako se prave migracije: [CONTRIBUTING.md](CONTRIBUTING.md#baza-podataka).

#### Seed (test korisnici)

```bash
uv run flask --app src/app.py seed
```

Dodaje po jednog korisnika za svaku ulogu (samo za razvoj):

| Email | Lozinka | Uloga |
|---|---|---|
| `admin@example.com` | `admin1234` | administrator |
| `fisherman@example.com` | `fisherman1234` | ribolovac |
| `author@example.com` | `author1234` | autor |

Seed se pokreće samo nad praznom tabelom; drugi put puca jer email mora biti jedinstven. Za čistu bazu: `docker compose down -v` i `docker compose up -d` u korenu (**briše sve podatke**), pa ponovo `db upgrade` i seed.

#### Pokretanje

```bash
uv run python src/app.py     # http://localhost:5000
```

#### Health check

Dok backend radi, pozadinska nit na svakih `HEALTHCHECK_INTERVAL_MS` proverava bazu i Redis, ispisuje status u konzolu i čuva ga u memoriji. `GET /api/health/` vraća poslednji status: `200` ako oba servisa rade, a `503` ako neki ne radi ili provera još nije urađena.

Nit se pokreće samo preko `uv run python src/app.py`, ne i preko `flask run`.

Testovi:

```bash
uv run pytest
```

Testovi koriste zasebnu bazu iz `TEST_DATABASE_URL` u `backend/.env` (vidi `backend/.env.example`), nikad razvojnu. Ime te baze mora da se završava sa `_test`, inače se testovi ne pokreću (testovi brišu celu njenu šemu). Baza se pravi sama ako ne postoji, šema se na početku svakog pokretanja pravi iz migracija, a tabele se prazne pre svakog testa (`backend/tests/conftest.py`).

#### Dodatne biblioteke

Ove biblioteke još nisu dodate. Dodaj ih tek kada ti zatrebaju, iz `backend/`, sa `uv add <paket>`, i commit-uj `pyproject.toml` i `uv.lock`.

| Paket | Za šta |
|---|---|
| `requests` | pozivi ka vremenskom API-ju (Open-Meteo) |
| `reportlab` | generisanje PDF izveštaja |
| `pillow` | provera i smanjivanje slika |
| `flask-socketio` | WebSocket obaveštenja u realnom vremenu |
| `gunicorn` | server za produkciju i Docker (ne radi na Windows-u) |

`multiprocessing` se ne instalira, deo je Python-a.

#### VS Code: `Import "flask" could not be resolved`

VS Code koristi pogrešan Python, a paketi su instalirani u `backend/.venv`.

1. Pokreni `uv sync` u `backend/`, ako već nisi.
2. `Ctrl+Shift+P` → **Python: Select Interpreter** → **Enter interpreter path...**
3. Izaberi Python iz `backend/.venv`:
   - Windows: `backend\.venv\Scripts\python.exe`
   - Linux / macOS: `backend/.venv/bin/python`
4. Otvori novi terminal. Ako greška ostane, `Ctrl+Shift+P` → **Developer: Reload Window**.

### 3. Frontend

U drugom terminalu, dok backend radi:

```bash
cd frontend
npm install                  # instalacija zavisnosti
cp .env.example .env         # pa popuni vrednosti
npm run dev                  # http://localhost:3000
```

Početna stranica trenutno prikazuje privremeni test veze sa backend-om, status baze i Redis-a i korisnike iz baze (vidi [docs/decisions.md](docs/decisions.md)).

## Pravila za rad

- Konfiguracija (ključevi, URL-ovi, JWT secret, lozinke) ide **isključivo** u `.env`, nikad u kod. Backend i frontend imaju zasebne `.env` fajlove, a `.env` u korenu koristi samo Docker Compose. `.env` se ne commit-uje.
- Šemu baze definišu SQLAlchemy modeli, a izmene idu kroz migracije (Flask-Migrate).
- Lozinke se čuvaju hešovane.
- Validacija i na klijentu i na serveru.
- Python zavisnosti i virtuelno okruženje se vode isključivo preko `uv`.
- Svaki zadatak ide kroz issue → zasebna grana → pull request → review od bar jednog člana tima.

Detaljna pravila (grane, commit-ovi, PR, migracije) su u [CONTRIBUTING.md](CONTRIBUTING.md).

## Tim

Članovi tima i zaduženja: [CONTRIBUTING.md](CONTRIBUTING.md#tim).
