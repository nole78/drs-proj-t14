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

## AI alati

AI asistenti u ovom repozitorijumu pišu backend testove i dokumentaciju, a kod, issue-e i PR-ove samo kada to član tima izričito zatraži. Pravila su u [AGENTS.md](AGENTS.md).
