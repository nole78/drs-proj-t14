# Uputstvo za AI agente

Ovo uputstvo važi za sve AI asistente/agente (Claude Code, Codex, Copilot, Cursor, ...) koji rade na ovom repozitorijumu.

## Šta agent sme da radi

Agent sme **isključivo da piše testove za backend**.

- Testovi se pišu **samo** u `backend/tests/`.
- Agent sme da **čita** ceo repozitorijum (kod u `backend/src/`, specifikaciju u `docs/`) da bi razumeo šta testira.
- Frontend testovi se **ne pišu**.

## Šta agent NE sme da radi

- Ne sme da menja, dodaje ili briše bilo šta van `backend/tests/` (kod aplikacije, frontend, Docker fajlove, SQL skripte, dokumentaciju, konfiguraciju, ovaj fajl).
- Ako test otkrije bag u kodu, agent ga **ne popravlja** — prijavi ga korisniku (koji test pada, zašto i gde je verovatno uzrok).
- Ako je za testiranje potrebna izmena van `backend/tests/` (nova zavisnost, refaktor radi testabilnosti), agent to **predloži** korisniku, ne radi sam.

## Kako se pišu testovi

- Framework: **pytest**.
- Fajlovi: `backend/tests/test_<modul>.py`, funkcije `test_<šta_se_testira>()`.
- Zajednički fixture-i (Flask test klijent, test baza, mock Redis) idu u `backend/tests/conftest.py`.
- Struktura `backend/tests/` prati strukturu `backend/src/` (npr. `src/services/auth.py` → `tests/services/test_auth.py`).
- Testovi ne smeju da zavise od spoljnih servisa (Open-Meteo, SMTP) — koristiti mock (`unittest.mock` / `pytest-mock`).
- Testovi ne smeju da koriste produkcionu/razvojnu bazu; koristiti zasebnu test bazu ili mock.
- Svaki test treba da bude nezavisan od redosleda izvršavanja.

Pokretanje (iz `backend/`, u aktivnom venv-u):

```bash
pytest
```
