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

## 2026-12-14 — `SET NULL` umesto `CASCADE` za autora lokacije
Strani ključ `fishing_locations.author_id` → `users.id` ima `ondelete="SET NULL"`. Kad se obriše nalog autora (administrator može da briše naloge), njegove lokacije ostaju na platformi, a `author_id` postaje `NULL`.

Zašto ne `CASCADE`: na lokaciju su vezani podaci drugih korisnika (ocene, omiljene, praćenja, komentari i ulovi iz dnevnika). `CASCADE` bi uz lokacije obrisao i sve te podatke, iako ih ti korisnici nisu brisali.

Posledice:
- `author_id` mora da bude nullable (`Mapped[int | None]`), inače baza odbija `SET NULL` i brisanje korisnika pada.
- Na strani `User` relacija ka lokacijama treba da ima `passive_deletes=True`, da bi brisanje prepustila bazi.
- Lokaciju bez autora niko ne može da izmeni ni obriše, jer to po specifikaciji sme samo autor. Klijent i stranica profila autora moraju da podrže lokaciju bez autora (npr. prikaz „obrisan korisnik“).

## 2026-12-15 — Vrste riba i oznake kao zasebne tabele
Ciljne ribe lokacije i dodatne oznake su tabele `fish` i `badges`, vezane za lokaciju preko veznih tabela `location_target_fish` i `location_badges` (više-na-više).

- Ribe nisu slobodan tekst, jer ista tabela treba i dnevniku ulova (vrsta ribe) i PDF izveštaju (najčešće ulovljena vrsta). Sa slobodnim tekstom bi „Šaran“ i „šaran“ bile dve vrste.
- Oznake nisu četiri `bool` kolone, jer specifikacija navodi primere, a ne konačan spisak. Nova oznaka je samo novi red u `badges`, bez migracije.
- Imena riba i oznaka su jedinstvena bez obzira na velika i mala slova (unique indeks nad `lower(name)`).
- Vezne tabele imaju složeni primarni ključ i `ON DELETE CASCADE` na oba strana ključa: brisanje ribe, oznake ili lokacije briše samo njihove veze, a ne drugu stranu.

## 2026-12-15 — Slike van baze
Slike korisnika i lokacija se ne čuvaju u bazi. Baza čuva samo putanju do fajla (`image_path`, nullable). Ista kolona može da čuva i URL ako se slike kasnije prebace na spoljni servis (npr. Cloudinary).

## 2026-12-15 — Enumi bez podrazumevanih vrednosti
Polja lokacije koja unosi autor (tip vode, sezona, doba dana, težina) nemaju podrazumevanu vrednost. Ako klijent ne pošalje polje, baza odbija upis, umesto da lokacija tiho dobije npr. „reka, leto“. Podrazumevanu vrednost imaju samo polja koja sistem postavlja sam (`users.role`, `verification_requests.status`).

Postgres enum čuva **imena** članova (`'PENDING'`), ne vrednosti (`'pending'`), pa se u `CHECK` uslovima i ručnim SQL upitima pišu imena. Dodavanje novog člana enumu traži ručno pisanu migraciju, a `downgrade` svake migracije koja uvodi enum mora ručno da obriše i njegov tip.

## 2026-12-15 — Istorija zahteva za verifikaciju
Svaki zahtev za ulogu autora je poseban red u `verification_requests`, umesto jednog reda po korisniku koji se prepisuje.

- Čuva se istorija: svaki pokušaj, ko ga je obradio, kada i zašto je odbijen.
- Korisnik sme da ima najviše jedan zahtev na čekanju. To garantuje baza, delimičnim unique indeksom nad `requester_id` za redove sa `status = 'PENDING'`, pa ni dva istovremena HTTP zahteva ne mogu da naprave dva zahteva na čekanju.
- Vreme čekanja pre novog zahteva posle odbijanja nije kolona u bazi (`retry_after`). Servis ga računa iz `reviewed_at` poslednjeg odbijenog zahteva, pa je trajanje podešavanje, a ne podatak.
- Odbijen zahtev mora da ima razlog, a samo zahtev na čekanju nema `reviewed_at` (`CHECK` uslovi).
- Brisanje korisnika briše i njegove zahteve (`requester_id` sa `ON DELETE CASCADE`).

## 2026-12-15 — `SET NULL` za administratora koji je obradio zahtev
`verification_requests.reviewer_id` ima `ON DELETE SET NULL`. Kad se obriše administrator, zahtevi koje je obradio ostaju sa statusom, razlogom i datumom, a gubi se samo podatak ko ih je obradio.

- `RESTRICT` bi sprečio brisanje svakog administratora koji je ikad obradio zahtev.
- Logičko brisanje korisnika (`deleted_at`) nije uvedeno: svaki upit bi morao da filtrira obrisane, prijava da ih odbija, a email bi ostao zauzet. Revizija ko je šta odobrio nije tražena specifikacijom.
- Zbog `SET NULL` se ne može zahtevati da obrađen zahtev ima `reviewer_id`; klijent prikazuje „obrisan administrator“.
