# drs-proj-t14 — Platforma za razmenu ribolovnih lokacija i ulova

Projekat iz predmeta **Distribuirani računarski sistemi 2026/2027**.

Veb platforma na kojoj korisnici dele ribolovne lokacije, beleže ulove, prate lokacije i proveravaju
prognozu povoljnosti ribolova na osnovu vremenskih uslova.

Kompletna specifikacija: [docs/specification/projekat_specifikacija.pdf](docs/specification/projekat_specifikacija.pdf)

## Komponente sistema

| Komponenta | Tehnologija | Uloga |
|---|---|---|
| **Client** | Next.js (React) | Korisnički interfejs; REST API + WebSocket ka Engine-u |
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
│   ├── tests/            # testovi (pytest)
│   ├── pyproject.toml    # Python zavisnosti
│   ├── uv.lock           # zaključane verzije zavisnosti
│   ├── .env.example      # primer environment promenljivih
│   └── Dockerfile        # (dolazi) slika za Engine
├── frontend/             # Next.js klijent
│   ├── app/              # stranice (App Router)
│   └── Dockerfile        # (dolazi) slika za Client
├── docs/                 # dokumentacija i specifikacija
├── docker-compose.yml    # (dolazi) PostgreSQL + Redis (kasnije i backend/frontend)
├── AGENTS.md             # pravila za AI agente (CLAUDE.md upućuje na njega)
├── CONTRIBUTING.md       # tim i tok rada
└── README.md
```

> Detaljnija struktura (controllers, models, services, ...) i arhitektura biće dodate naknadno.

## Pokretanje

### Potrebni alati

- [uv](https://docs.astral.sh/uv/getting-started/installation/) — Python zavisnosti i virtuelno okruženje (Python 3.11+)
  ```bash
  curl -LsSf https://astral.sh/uv/install.sh | sh                                    # Linux / macOS
  powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex" # Windows
  ```
- [Node.js](https://nodejs.org/) 20.9 ili noviji (sa `npm`)
- Docker sa Docker Compose (za PostgreSQL i Redis)

### Backend

```bash
cd backend
uv sync                      # pravi .venv i instalira zavisnosti iz uv.lock
cp .env.example .env         # pa popuni vrednosti
uv run python src/app.py     # http://localhost:5000
```

Testovi:

```bash
uv run pytest
```

### Frontend

```bash
cd frontend
npm install
npm run dev                  # http://localhost:3000
```

### PostgreSQL i Redis

> `docker-compose.yml` još nije popunjen. Kada bude, pokretanje iz korena projekta:

```bash
docker compose up -d
```

## Pravila za rad

- Konfiguracija (ključevi, URL-ovi, JWT secret, lozinke) ide **isključivo** u `.env`, nikad u kod. Backend i frontend imaju zasebne `.env` fajlove. `.env` se ne commit-uje.
- Šemu baze definišu SQLAlchemy modeli, a izmene idu kroz migracije (Flask-Migrate).
- Lozinke se čuvaju hešovane.
- Validacija i na klijentu i na serveru.
- Python zavisnosti i virtuelno okruženje se vode isključivo preko `uv`.
- Svaki zadatak ide kroz issue → zasebna grana → pull request → review od bar jednog člana tima.

Detaljna pravila (grane, commit-ovi, PR, migracije) su u [CONTRIBUTING.md](CONTRIBUTING.md).

## Tim

Članovi tima i zaduženja: [CONTRIBUTING.md](CONTRIBUTING.md#tim).
