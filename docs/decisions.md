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
- Uloga u tokenu može da zastari: kad administrator odobri zahtev za autora, stari token i dalje kaže `fisherman`. Frontend ga zato menja kroz `POST /api/auth/token` (vidi „WebSocket: sobe i događaji“, Uloga posle odobrenja).

## 2026-12-21 — Logičko brisanje lokacija (`deleted_at`)
Brisanje lokacije postavlja `fishing_locations.deleted_at` na trenutno vreme, umesto da obriše red. `NULL` znači da je lokacija aktivna.

- Na lokaciju su vezani podaci drugih korisnika (ocene, omiljene, ulovi, komentari). Pravo brisanje bi ih obrisalo preko `CASCADE`, iako ih ti korisnici nisu brisali.
- Za korisnike je logičko brisanje odbačeno (vidi 2026-12-15), jer bi email ostao zauzet. Lokacija nema jedinstvenih polja, pa tog problema nema.
- Vreme umesto `bool` kolone: isti trošak, a zna se kada je obrisana i lako se vraća (`deleted_at = NULL`).
- Svaki upit mora da preskoči obrisane lokacije: mapa, lista, popularne lokacije, profil autora (broj i lista lokacija), prosečne ocene, top autori i PDF izveštaj. Obrisana lokacija se ponaša kao da ne postoji: detalji, izmena, ocena i omiljene vraćaju `404`.
- Šta se prikazuje u dnevniku ulova za ulov na obrisanoj lokaciji odlučuje vlasnik dnevnika ulova.

## 2026-12-21 — Sezona i doba dana kao nizovi enuma
`recommended_seasons` i `recommended_times_of_day` su Postgres nizovi postojećih enum tipova (`season[]`, `timeofday[]`), jer lokacija često ima više dobrih sezona (npr. proleće i jesen).

- Bar jedna vrednost je obavezna (`CHECK cardinality(...) >= 1`).
- Za filtriranje se koristi `.contains([Season.AUTUMN])` (Postgres `@>`); `.any()` je u SQLAlchemy 2.1 zastareo.
- `downgrade` migracije zadržava samo prvi element niza.
- Novi član enuma (`WaterType.GRAVEL_PIT`) traži ručno pisanu migraciju (`ALTER TYPE ... ADD VALUE`) van transakcije (`autocommit_block`); `downgrade` pravi tip ponovo bez te vrednosti i namerno puca ako je neka lokacija koristi.

## 2026-12-21 — `code` za oznake (badges)
Tabela `badges` ima kolonu `code` (`night_fishing`, `free`, `kid_friendly`, `permit_required`, ...): jedinstvenu, malim slovima sa donjom crtom, i nikad je ne prikazujemo korisniku.

- Klijent po njoj bira ikonicu, a filter je čitljiv (`?badge=night_fishing`).
- `id` zavisi od redosleda upisa i razlikuje se između baza; `name` je tekst za prikaz i sme da se menja.
- Ime je za ljude, kod je za kod.

## 2026-12-21 — Ocene i omiljene lokacije
Ocene (`location_ratings`) i omiljene (`location_favorites`) su mapirane klase, a ne obične vezne tabele.

- Složeni primarni ključ garantuje jednu ocenu, odnosno jedno označavanje omiljene, po korisniku i lokaciji. Upis ide kao Postgres upsert (`INSERT ... ON CONFLICT`), pa ni dva istovremena zahteva ne prave duplikat.
- Redosled kolona u ključu prati najčešći upit, jer indeks pomaže samo upitima koji filtriraju po njegovim levim kolonama: kod ocena je `(location_id, user_id)` (prosek po lokaciji), a kod omiljenih `(user_id, location_id)` (moje omiljene). Druga kolona ima zaseban indeks.
- Omiljene nisu `relationship(secondary=...)` na korisniku, jer bi takva lista sadržala i obrisane lokacije. Svako čitanje je eksplicitan upit koji ih preskače.
- Prosečna ocena i broj ocena se računaju upitom (`AVG`, `COUNT`), ne čuvaju se kao kolone na lokaciji. Jedan izvor istine; brzinu za listu popularnih lokacija daje Redis keš.
- Pravilo da autor ne ocenjuje svoju lokaciju zavisi od druge tabele, pa ga proverava servis, ne baza.
- Brisanje korisnika briše i njegove ocene i omiljene (`ON DELETE CASCADE`).

## 2026-12-21 — Demo podaci u seed-u
`seed` pored tri test korisnika dodaje još pet autora i pet ribolovaca, fiksnu listu riba i oznaka, dvadesetak stvarnih lokacija i nasumične ocene i omiljene.

- Ocene i omiljene se prave sa fiksnim `random.Random(42)`, pa svi u timu dobijaju iste podatke.
- Svi seed-ovi, uključujući `seed_users`, preskaču ono što već postoji (po email-u, imenu ribe, kodu oznake; lokacije samo u praznu tabelu), pa `seed` može da se pokrene više puta i na bazi koja je već seed-ovana.
- Za potpuno čistu bazu koristi se `docker compose down -v` i `docker compose up -d` (**briše sve podatke**), pa `db upgrade` i `seed`. `db downgrade base` ne služi za to: `downgrade` migracije za šljunčaru namerno puca dok postoje lokacije tog tipa, a seed ih dodaje.

## 2026-12-21 — Upiti nad lokacijama kroz `active_locations()`
Svaki upit nad lokacijama počinje od `active_locations()` iz `services/locations.py`, koji već preskače obrisane lokacije (`deleted_at IS NULL`).

- Globalni filter se ne koristi za lokacije: njihovi upiti i dalje eksplicitno kreću od `active_locations()`. Generički ORM filter postoji za modele koji eksplicitno naslede `SoftDeleteMixin`, ali ga trenutno ne nasleđuje nijedan model (vidi odluku od 2026-12-22).
- Ko piše novi upit nad lokacijama (popularne, profil autora, izveštaj), kreće od `active_locations()` (`from services import active_locations`).
- Funkcija je u `services/`, a ne u `persistence/`: `persistence/__init__.py` bi morao da uvozi modele, a modeli uvoze `persistence`, pa bi nastao kružni import koji zavisi od redosleda uvoza.

## 2026-12-21 — Lista lokacija za mapu i pretraga
`GET /api/locations` vraća lokacije za mapu: `{"data": {"items": [...], "truncated": false}}`.

- `bbox=minLon,minLat,maxLon,maxLat` je pravougaonik vidljivog dela mape; mapa ga šalje pri svakom pomeranju i zumiranju. Nije obavezan: pretraga ide po celoj Srbiji, pa frontend posle zumira mapu na rezultate.
- Nema paginacije (mapa ne lista strane). Najviše 500 rezultata; ako ih ima više, `truncated` je `true` i korisnik treba da zumira ili suzi pretragu. `truncated` je unutar `data` jer `httpClient` na frontendu vraća samo `data`.
- Filteri se ponavljaju: `water_type`, `difficulty` i `fish` (id) znače „bilo koji od“, a `badge` (kod oznake) znači „sve navedene“ (`?badge=free&badge=kid_friendly`).
- `search` traži deo imena bez obzira na velika slova i dijakritike (`saran` nalazi „Šaran“), preko Postgres ekstenzije `unaccent` (migracija `7c41e2a9b6d3`). Ograničenja: `palanka` ne nalazi „Palanke“ (padeži; za to bi trebala pretraga celog teksta sa srpskim rečnikom), a `djuro` ne nalazi „Đuro“ (`unaccent` pretvara đ u d, pa `duro` radi). `%` i `_` se traže kao obični znakovi.
- Lista i detalji su javni (bez prijave), jer je mapa početna strana.

## 2026-12-21 — Izmena i brisanje lokacije
- `PUT` menja celu lokaciju: forma za izmenu uvek šalje sva polja, pa kreiranje i izmena dele istu validaciju. Liste riba i oznaka se zamenjuju poslatim listama.
- Kreira samo uloga autor. Izmenu i brisanje proverava vlasništvo, ne uloga: autor kome je uloga oduzeta i dalje može da ispravi ili obriše ono što je objavio. Administrator ne briše tuđe lokacije, jer specifikacija to pravo daje samo autoru lokacije.
- Redosled provera: `404` (ne postoji ili je obrisana), pa `403` (nije vlasnik), pa `400` (neispravni podaci), da neko ko nije vlasnik ne dobije detalje validacije.
- Validacija oblika podataka (`services/location_validation.py`) ne pristupa bazi; da li poslati id-jevi riba i oznaka postoje proverava servis i vraća grešku u istom obliku (`fields`).

## 2026-12-21 — Slike: ključ u bazi, obrada pri upload-u, lokalno pa Cloudinary
Dopunjuje „Slike van baze“ (2026-12-15). Baza u `image_path` čuva samo ključ (`locations/<uuid>.webp`), nikad URL; URL se pravi iz ključa (`IMAGE_BASE_URL` + ključ). Prelazak na drugo skladište (Cloudinary) tako ne menja nijedan red u bazi.

- Ključ je uuid, a ne heš sadržaja: dva zapisa sa istom fotografijom dobijaju dva fajla, pa brisanje jednog nikad ne kvari drugi.
- Svaka slika se pri upload-u obrađuje (Pillow): prihvataju se samo JPEG, PNG i WebP po sadržaju fajla, primenjuje se rotacija sa telefona, smanjuje se na najviše 1600 px i čuva kao WebP. Svi metapodaci se brišu, i GPS koordinate, jer bi fotografija tajnog mesta za pecanje inače otkrivala tačnu lokaciju. Najviše 10 MB po zahtevu i 40 megapiksela po slici (zaštita od „decompression bomb“ fajlova).
- Slika se šalje zasebnim multipart zahtevom posle kreiranja (`PUT /api/locations/<id>/image`, `DELETE` za uklanjanje), pa JSON forma i njena validacija ostaju iste.
- Slika lokacije nije obavezna, ni u API-ju ni u formi (kao mesto na mapi bez fotografije); bez slike se prikazuje zamenska slika.
- Zamena slike: novi fajl, pa commit, pa brisanje starog. Ako commit ne uspe, novi fajl se briše, a stara slika ostaje. Logički obrisana lokacija zadržava sliku.
- Stari ključ se čita tek posle zaključavanja reda (`SELECT ... FOR UPDATE`), pa dva istovremena upload-a ne ostavljaju fajl bez zapisa. Brisanje starog fajla nikad ne obara zahtev: greška se upiše u log, a najgore što ostaje je višak fajla.
- Za sada se slike čuvaju lokalno (`backend/uploads/`, u Docker-u volume) i servira ih backend sa dugim keširanjem (ključ nikad ne dobija novi sadržaj). Lokalni disk radi dok sve instance backend-a dele isti folder; za deploy (besplatni Render nema trajni disk) prelazi se na Cloudinary. Koraci su u CONTRIBUTING.md, odeljak „Slike“.
- `ImageError` i prevelik zahtev se vraćaju kao JSON u svim blueprint-ima (`400` / `413`, `fields.image`), pa profili, ulovi i komentari ne pišu svoje handlere.

## 2026-12-21 — Ocene i omiljene lokacije
Specifikacija: „Ostali korisnici mogu da ocene lokaciju ocenom na skali od jedan do pet, da je dodaju u listu omiljenih“.

- Rute: `PUT` / `DELETE /api/locations/<id>/rating` (telo `{"value": 1..5}`), `PUT` / `DELETE /api/locations/<id>/favorite` i `GET /api/locations/favorites` (moje omiljene). `PUT` i `DELETE` su idempotentni: ponovljen zahtev ostavlja isto stanje, a uklanjanje nečega čega nema nije greška.
- Ocenjuje svaki prijavljeni korisnik osim autora lokacije (`403`), uključujući druge autore i administratore. Ocena je samo ceo broj od 1 do 5 (ne `4.5`, `"5"` ni `true`). Redosled provera je isti kao kod izmene: `404`, pa `403`, pa `400`.
- U omiljene može da doda svako, i autor svoju lokaciju (utiče samo na njegovu listu).
- Jedna ocena i jedna omiljena po korisniku i lokaciji (složeni primarni ključ). Upis je jedna naredba `INSERT ... ON CONFLICT` (za ocenu `DO UPDATE`, za omiljenu `DO NOTHING`), pa dva istovremena klika ne mogu da padnu na ključu, što bi se desilo sa „pronađi pa dodaj“.
- Odgovori su `204` bez tela: frontend posle izmene ponovo učitava detalj (`invalidateQueries`), pa se prosek i brojevi računaju na jednom mestu.
- `my_rating` i `is_favorite` su samo u detalju, ne u listi za mapu (do 500 lokacija pri svakom pomeranju mape). Detalj je javan, uz opcionu prijavu: bez tokena su `null` i `false`. Istekao ili opozvan token na detalju i dalje daje `401` (biblioteka prašta samo token koji nedostaje); frontend tada odjavljuje korisnika i ponovo učitava stranicu.
- Logički obrisana lokacija se ne može oceniti ni dodati u omiljene (`404`). Postojeće ocene i omiljene ostaju u bazi, ali se ne prikazuju, jer svi upiti kreću od `active_locations()`. Lista omiljenih je od najnovije, bez straničenja.
- Svaka promena ocene ili omiljene poziva `on_locations_changed()` iz `services/locations.py`, isto mesto gde faza 6 briše keš popularnih lokacija.
- Ocene i omiljene imaju svoje fajlove (`services/location_ratings.py`, `services/location_favorites.py` i istoimene kontrolere), odvojeno od same lokacije, a URL-ovi ostaju pod `/api/locations`. Pomoćne funkcije koje dele sa lokacijama (`get_active_location`, `summary_query`, `load_summaries`, `on_locations_changed`) su javne (bez `_`), a zavisnost ide samo u jednom smeru: oni uvoze iz `locations.py`, nikad obrnuto, pa nema kružnog importa.
- `LocationError` se vraća kao JSON u svim blueprint-ima (`app_errorhandler`, kao `ImageError`), jer ga bacaju i blueprint-i ocena i omiljenih.
- Za profil autora (prosečna ocena) i izveštaj: ocene logički obrisanih lokacija ne treba računati, pa i ti upiti treba da kreću od `active_locations()`.

## 2026-12-21 — Keš popularnih lokacija
Specifikacija: „keširanje liste najpopularnijih lokacija (npr. po oceni ili broju omiljenih)“ i „Obavezno definisati TTL i strategiju invalidacije keša“.

- `GET /api/locations/popular` vraća najviše 10 lokacija (kartica kao na mapi, plus `favorite_count`). Javna je kao mapa, pa je jedna lista za sve i jedan ključ u Redis-u (`locations:popular`).
- Rangiranje je Bayesov prosek: svaka lokacija kreće sa 5 zamišljenih ocena jednakih proseku svih ocena na sajtu, pa `skor = (5 × prosek sajta + zbir ocena) / (5 + broj ocena)`. Tako jedna petica ne pobeđuje četrdeset ocena sa prosekom 4,8, što bi se desilo sa običnim prosekom. Pri istom skoru prednost ima lokacija sa više omiljenih. Omiljene nisu deo formule, jer bi za to trebalo izmisliti težinu (koliko zvezdica vredi jedna omiljena).
- Lokacije bez ocena i logički obrisane lokacije nisu u listi, a ocene obrisanih lokacija se ne računaju ni u prosek sajta.
- Strategija: cache-aside. Čitanje vraća listu iz Redis-a ili je računa iz baze i čuva. Svaka promena koja može da pomeri listu (dodavanje, izmena i brisanje lokacije, slika, ocena, omiljena) posle commit-a briše ključ (`on_locations_changed()` u `services/locations.py`), pa je sledeće čitanje sveže. Ključ se briše, a ne menja, da logika rangiranja postoji samo na jednom mestu.
- TTL je 10 minuta i služi samo kao zaštita: ako brisanje ključa izostane ili ne uspe, zastarela lista nestaje najkasnije posle 10 minuta. Isto važi za retku trku u kojoj čitanje koje je počelo pre promene upiše staru listu posle brisanja.
- Redis je samo keš, baza je izvor istine: ako Redis ne radi, lista se računa iz baze, a promene uspevaju (greška se upiše u log). Pomoćne funkcije su u `persistence/cache.py` (`cache_get`, `cache_set`, `cache_delete`) i nikad ne bacaju grešku.
- Testovi koriste `fakeredis` (Redis u memoriji): fixture `fake_redis` u `tests/conftest.py` svakom testu daje prazan Redis, nikad razvojni.
- Za top listu autora (izveštaj): briše je ista vrsta promena (ocene i lokacije), pa njen ključ treba dodati u `on_locations_changed()`, umesto da se pravi nova kuka.

## 2026-12-21 — WebSocket: sobe i događaji
Obaveštenja u realnom vremenu idu preko Socket.IO (`flask-socketio` na backendu, `socket.io-client` na frontendu). Prvo se koriste za zahteve za ulogu autora, a ista infrastruktura služi i za obaveštenja pratiocima o novom ulovu.

**Konekcija**
- Klijent šalje access token u `auth`: `io(API_URL, { auth: { token } })`. Na `connect` (`controllers/socket_events.py`) token se proverava kao na REST rutama (`get_user_from_token`): bez tokena, sa neispravnim, isteklim ili opozvanim tokenom, i za obrisanog korisnika, veza se odbija.
- Token se proverava samo pri povezivanju. Kad istekne ili se korisnik odjavi, otvorena veza ostaje dok je klijent ne zatvori, pa je frontend zatvara pri odjavi i pri promeni tokena.

**Sobe**

| Soba | Ko ulazi | Za šta |
|---|---|---|
| `user:<id>` | svaki prijavljeni korisnik (svi njegovi tabovi) | obaveštenja samo za tog korisnika |
| `admins` | administratori | novi i obrađeni zahtevi za ulogu autora |

Korisnik ulazi u sobe pri povezivanju i sam izlazi kad se veza prekine. Klijent ne bira sobe, nego ih određuje server iz tokena, pa niko ne može da sluša tuđa obaveštenja.

**Događaji**

| Događaj | Kome | Kada |
|---|---|---|
| `verification_request:created` | `admins` | ribolovac je poslao zahtev |
| `verification_request:reviewed` | `admins` i `user:<id>` podnosioca | administrator je odobrio ili odbio zahtev |

- Ime događaja je `<resurs>:<šta se desilo>`, u prošlom vremenu, jer javlja nešto što se već desilo.
- Payload je isti DTO koji vraća REST ruta (`VerificationRequestDTO`, preko `asdict`), pa frontend nema poseban tip za događaje.
- Događaj se šalje tek posle uspešnog `commit`-a, da klijent nikad ne dobije obaveštenje o nečemu što nije sačuvano.
- Frontend na događaj, i posle ponovnog povezivanja, poziva `invalidateQueries` za zahteve, umesto da sam menja keš. Podaci tako uvek dolaze sa servera, a događaj propušten dok veza nije radila ne pravi razliku.

**Uloga posle odobrenja**
- Backend proverava ulogu iz baze (`role_required`), pa je odobreni korisnik autor odmah. Frontend ulogu čita iz tokena, a stari token i dalje kaže `fisherman`.
- Zato frontend poziva `POST /api/auth/token` kad je poslednji zahtev ribolovca odobren, a token i dalje kaže `fisherman` (`useAuthorRoleSync`): vraća novi token sa trenutnom ulogom iz baze (isti oblik kao login), a stari opoziva. Frontend novi token sačuva kroz `login()` iz `useSession`, bez ponovne prijave, i ponovo otvara WebSocket vezu, kao pri svakoj promeni tokena.
- Provera ide preko liste zahteva, a ne samo preko događaja `verification_request:reviewed`: događaj osveži listu, pa se token menja odmah, a ribolovac koji nije imao otvoren tab kad je zahtev odobren dobije nov token pri sledećem otvaranju aplikacije.

**Zahtevi na frontendu**
- Nema posebne stranice: zahtevi su u panelu koji se otvara iz navbara i sa mape (koverta, `components/verification/`), pa su dostupni sa svake stranice. Na telefonu se panel otvara odozdo, kao ostali meniji (`ui/Dropdown`).
- Događaje sluša `VerificationEvents`, montiran jednom u `main.tsx`, a ne navbar: tako stižu na svakoj stranici, i na mapi, koja nema navbar.
- Administrator bira status (svi, na čekanju, odobreni, odbijeni) i klikne „Pretraži“. Pretraga uvek pita server (`invalidateQueries`), iako su podaci u kešu sveži 30 s.
- Ribolovac i autor vide sve svoje zahteve, samo za čitanje: `GET /api/verification-requests/me/all`, najnoviji prvi (`/me` i dalje vraća samo poslednji). Ribolovac zahtev šalje dugmetom „+“ pored koverte; dok zahtev čeka, dugme samo javlja grešku. Kad dobije ulogu autora, dugme nestaje.
- Broj na koverti: administratoru broj zahteva na čekanju (iz baze, pa ostaje i posle osvežavanja stranice), korisniku 1 dok ne otvori odluku o poslednjem zahtevu. Šta je video pamti se u `localStorage` po korisniku (`utils/seenRequestStorage.ts`), jer to nije podatak sa servera; zato se na drugom uređaju ista odluka ponovo označi.

**`async_mode = "threading"`**
- Radi sa običnim Flask kodom, SQLAlchemy-jem i `threading` nitima (health servis) bez monkey patching-a, koji traže `eventlet` i `gevent`. WebSocket transport daje `simple-websocket`.
- Backend se pokreće kroz `socketio.run(app)` (`run()` u `app.py`), a ne `app.run()`. Ispod je Werkzeug server, koji nije za produkciju: bez terminala (npr. u Docker-u) `socketio.run` odbija da se pokrene bez `allow_unsafe_werkzeug=True`, pa se server za deploy bira posebno.

**Redis kao message queue**
- `SOCKETIO_MESSAGE_QUEUE` je `REDIS_URL`: događaji idu kroz Redis, pa emit radi i kad backend ima više procesa, i iz zasebnog procesa koji nije web server (npr. worker). Bez queue-a bi događaj stigao samo do klijenata povezanih na isti proces.
- Testovi rade bez queue-a (`SOCKETIO_MESSAGE_QUEUE = None` u `tests/conftest.py`), jer `socketio.test_client` ne radi sa njim. Zato je to posebno podešavanje, a ne isti `REDIS_URL`, koji testovi i dalje koriste za crnu listu tokena.

## 2026-12-22 — Dnevnik ulova čuva zapis pri brisanju lokacije ili ribe
Svaki red u `catch` predstavlja jedan ulov korisnika. `user_id` je obavezan, dok su `location_id` i `fish_id` nullable i koriste `ON DELETE SET NULL`.

- Fizičko brisanje lokacije ili vrste ribe ne briše ulov ni njegove mere i datum. Lokacije se inače soft-delete-uju, pa veza ulova sa lokacijom ostaje sačuvana.
- Ako se vrsta ribe fizički obriše, zapis ulova ostaje, ali više ne prikazuje naziv vrste. Ne čuvamo kopiju naziva u `catch`; opciona slika može pomoći da se ulov prepozna, ali nije uslov za čuvanje zapisa.
- Slika ulova je opciona, u skladu sa specifikacijom. Ulov bez slike je i dalje potpun zapis sa vrstom ribe (dok ta vrsta postoji), težinom, dužinom i datumom.
- Brisanje korisničkog naloga briše njegove ulove (`user_id` sa `ON DELETE CASCADE`), jer su oni deo njegovog ličnog dnevnika.
- Indeks na `location_id` podržava listu i pronalaženje rekordnog ulova za lokaciju; indeks na `user_id` podržava dnevnik konkretnog korisnika.

## 2026-12-22 — Jedan komentar po korisniku i lokaciji
`location_comments` ima složeni primarni ključ `(location_id, author_id)`, pa korisnik može imati najviše jedan komentar na lokaciji. Ponovno slanje komentara menja postojeći zapis, umesto da pravi novi.

- `created_at` ostaje vreme prvog komentara, a `edited_at` označava da je komentar menjan. Servis koji menja komentar mora eksplicitno da postavi `edited_at`.
- Brisanje lokacije ili korisnika fizički briše njihove komentare (`ON DELETE CASCADE`). Lokacije se uobičajeno soft-delete-uju, pa komentari ostaju uz njih.
- Ograničenje na jedan komentar je odluka proizvoda; specifikacija traži mogućnost ostavljanja komentara, ali ne propisuje koliko komentara jedan korisnik može ostaviti na istoj lokaciji.

## 2026-12-22 — ORM filter za soft-delete modele
SQLAlchemy `do_orm_execute` listener iz `models/soft_delete.py` dodaje `deleted_at IS NULL` svim ORM `SELECT` upitima za modele koji naslede `SoftDeleteMixin`, uključujući relacije i alias-e. Mixin i filter su pripremljeni, ali ih trenutno ne koristi nijedan model.

- Privilegovani upit može uključiti obrisane redove sa `execution_options(include_deleted=True)`.
- Filter ne pretvara `DELETE` u soft-delete; servis mora eksplicitno da postavi `deleted_at`. Raw SQL i bulk operacije ne dobijaju automatski ORM filter.
- Korisnici se trenutno fizički brišu; `users` nema `deleted_at` kolonu niti je obuhvaćen filterom. Lokacije i dalje koriste `active_locations()`.

## 2026-12-21 — Oznake na pinovima mape
- Svaki pin u `GET /api/locations` (i kartica u listi omiljenih) ima `badges`: šifre oznaka, sortirane (`["free", "night_fishing"]`). Kartica na hover odmah prikazuje ikonice oznaka, bez novog zahteva.
- Šalju se samo šifre. Ikonicu bira frontend po šifri (`BadgeIcon`, sa opštom ikonicom za šifru koju ne poznaje), a naziv za tooltip uzima iz `GET /api/badges`, koji se učita jednom i kešira.
- Oznake svih pinova stižu jednim dodatnim upitom (`selectinload`), a ne upitom po pinu; test proverava da broj upita ne raste sa brojem lokacija.
- Ostalo za karticu (slika i detalji) frontend učitava na hover preko `GET /api/locations/<id>`, sa istim query ključem kao stranica lokacije, pa je otvaranje stranice posle toga trenutno.
- Lista popularnih ostaje bez oznaka: na mapi služi kao spisak naziva koji vode do pina, a pin oznake već ima.
