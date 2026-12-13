# Uputstvo za AI agente

Ovo uputstvo važi za sve AI asistente/agente (Claude Code, Codex, Copilot, Cursor, ...) koji rade na ovom repozitorijumu.

## Šta agent sme da radi

- **Testovi za backend** — samo u `backend/tests/`.
- **Dokumentacija** — `README.md`, `CONTRIBUTING.md` i fajlovi u `docs/` (osim specifikacije u `docs/specification/`).
- **GitHub** — pisanje issue-a, PR-ova (naslov i opis), komentara i review-a, na zahtev člana tima.
- **Čitanje** celog repozitorijuma (kod, specifikaciju) da bi razumeo šta testira ili dokumentuje.
- Frontend testovi se **ne pišu**.

## Šta agent NE sme da radi

- Ne sme da menja, dodaje ili briše ništa osim gore navedenog (kod aplikacije, frontend, Docker fajlove, SQL skripte, konfiguraciju, specifikaciju).
- Ovaj fajl menja samo kada član tima to izričito zatraži.
- Ako test otkrije bag u kodu, agent ga **ne popravlja** — prijavi ga korisniku (koji test pada, zašto i gde je verovatno uzrok).
- Ako je potrebna izmena van dozvoljenog (nova zavisnost, refaktor radi testabilnosti), agent to **predloži** korisniku, ne radi sam.

## Kako se pišu testovi

- Framework: **pytest**.
- Fajlovi: `backend/tests/test_<modul>.py`, funkcije `test_<šta_se_testira>()`.
- Zajednički fixture-i (Flask test klijent, test baza, mock Redis) idu u `backend/tests/conftest.py`.
- Struktura `backend/tests/` prati strukturu `backend/src/` (npr. `src/services/auth.py` → `tests/services/test_auth.py`).
- Testovi ne smeju da zavise od spoljnih servisa (Open-Meteo, SMTP) — koristiti mock (`unittest.mock` / `pytest-mock`).
- Testovi ne smeju da koriste produkcionu/razvojnu bazu; koristiti zasebnu test bazu ili mock.
- Svaki test treba da bude nezavisan od redosleda izvršavanja.

Pokretanje (iz `backend/`):

```bash
uv run pytest
```
