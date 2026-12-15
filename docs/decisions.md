Use to document and justify decisions with date when decision is made.

## 2026-12-13 — uv za Python zavisnosti
Koristimo `uv` umesto `venv` + `pip` + `requirements.txt`. `uv.lock` daje iste verzije paketa svim članovima tima i Docker slici.

## 2026-12-13 — Next.js za klijent
Klijent je Next.js (React) umesto ranije planiranog React + Vite.

## 2026-12-13 — Zasebni `.env` fajlovi
Backend i frontend imaju svaki svoj `.env`, jer se pokreću odvojeno i svaki ima svoj Dockerfile.

## 2026-12-14 — React + Vite za klijent
Klijent je React + Vite (TypeScript) umesto Next.js, po zahtevu asistenta. Zamenjuje odluku od 2026-12-13.

## 2026-12-14 — Privremena test ruta
Ruta `/api/test` (`backend/src/controllers/test.py`) i njen prikaz na početnoj stranici (`frontend/src/App.tsx`) služe samo da provere vezu klijent → Engine → baza. Stoje dok se ne naprave pravi kontroleri, a tada se brišu, zajedno sa importom u `controllers/__init__.py` i registracijom u `app.py`.
