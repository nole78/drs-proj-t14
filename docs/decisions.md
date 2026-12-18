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
Ruta `/api/test` (`backend/src/controllers/test.py`) i njen prikaz na početnoj stranici služe samo da provere vezu klijent → Engine → baza. Stoje dok se ne naprave pravi kontroleri, a tada se brišu, zajedno sa importom u `controllers/__init__.py` i registracijom u `app.py`. Na klijentu se brišu `frontend/src/api/test.ts` i `frontend/src/hooks/useTestUsers.ts`, a tabela korisnika iz `frontend/src/pages/home/HomePage.tsx`.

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

## 2026-12-18 — React Router za rute
Rute klijenta vodi `react-router` (data router: `createBrowserRouter` u `frontend/src/router.tsx`). TanStack Router nije izabran iako koristimo TanStack Query: traži generisanje koda i rute po fajlovima, što je za ovaj projekat više nego što treba.

Zajednički izgled sajta je layout ruta `AppLayout`, a zaštićene stranice su unutar layout rute `ProtectedRoute` sa spiskom dozvoljenih uloga.

## 2026-12-18 — TanStack Query za podatke sa servera
Svi zahtevi ka backendu idu kroz TanStack Query: čitanje kroz `useQuery`, izmene kroz `useMutation`. Komponente ne zovu `fetch`, nego hook iz `hooks/`, koji koristi funkciju iz `api/`. Stanje učitavanja i greške, keš, ponovni pokušaj i osvežavanje posle izmene time ne pišemo ručno sa `useEffect` i `useState`. Primer je u [CONTRIBUTING.md](../CONTRIBUTING.md#pozivi-ka-backendu).

Podrazumevano (`frontend/src/api/queryClient.ts`): podaci su sveži 30 s, a neuspeo zahtev se ponavlja do 2 puta, osim za odgovore 4xx.

## 2026-12-18 — JWT u `localStorage` i `Authorization` headeru
Klijent čuva access token u `localStorage` i šalje ga u headeru `Authorization: Bearer <token>`.

- Sesija preživi osvežavanje stranice i deli se između tabova.
- Mana: JavaScript na stranici može da pročita token, pa bi ga XSS napad ukrao. httpOnly cookie bi to sprečio, ali traži CSRF zaštitu na backendu, pa je za ovaj projekat odbačen.
- Kad backend vrati `401` na zahtev koji je imao token (istekao ili na crnoj listi), `api/httpClient.ts` briše token i korisnik je odjavljen. Token kome je `exp` prošao klijent ne smatra važećim ni pre prvog zahteva.

## 2026-12-18 — Sadržaj JWT tokena
Access token koji izdaje backend (flask-jwt-extended) ima sledeća polja. Tip na klijentu je `JwtPayload` u `frontend/src/dtos/jwt.ts`, i backend mora da ga prati.

| Polje | Sadržaj | Ko ga postavlja |
|---|---|---|
| `sub` | id korisnika, kao string (flask-jwt-extended ne prihvata broj) | `create_access_token(identity=str(user.id))` |
| `role` | `fisherman`, `author` ili `admin` (vrednost `UserRole`) | `additional_claims={"role": user.role.value}` |
| `jti` | jedinstveni id tokena, ključ za crnu listu u Redis-u pri odjavi | biblioteka |
| `exp`, `iat` | istek i vreme izdavanja, u sekundama od epohe | biblioteka |
| `type` | `access` | biblioteka |

Posledice:
- Klijent ulogu iz tokena koristi samo za prikaz i preusmeravanje (`ProtectedRoute`). Backend ulogu proverava sam na svakoj zaštićenoj ruti.
- Uloga u tokenu može da zastari: kad administrator odobri zahtev za autora, stari token i dalje kaže `fisherman` dok se korisnik ponovo ne prijavi. Ako to bude smetalo, dodaje se ruta koja izdaje novi token ili vraća trenutnog korisnika (`/api/auth/me`).
