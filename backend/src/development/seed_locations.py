from models import FishingLocation, Fish, Badge, User
from models.fishing_locations import WaterType, Season, TimeOfDay, Difficulty
from persistence import db

W, S, T, D = WaterType, Season, TimeOfDay, Difficulty

# Real places across Serbia (+ one sea location: coordinates are not limited to Serbia).
# Coordinates are approximate, good enough for the map and the weather forecast.
LOCATIONS = [
    dict(name="Dunav kod Banatske Palanke", lat=44.844, lon=21.338, water=W.RIVER,
         seasons=[S.SPRING, S.AUTUMN], times=[T.MORNING, T.EVENING], hours=6, difficulty=D.INTERMEDIATE, people=3,
         gear="Feeder štap 3.9 m, glista, kukuruz, boile", technique="Feeder sa obale, hranilica na ivici struje.",
         fish=["Šaran", "Deverika", "Som"], badges=["free", "parking"], author="author@example.com"),
    dict(name="Sava kod Ostružnice", lat=44.730, lon=20.315, water=W.RIVER,
         seasons=[S.SUMMER, S.AUTUMN], times=[T.EVENING, T.NIGHT], hours=5, difficulty=D.ADVANCED, people=2,
         gear="Jak štap za soma, bućka, živi mamac", technique="Bućkanje iz čamca u sumrak.",
         fish=["Som", "Smuđ"], badges=["night_fishing", "permit_required"], author="author@example.com"),
    dict(name="Tisa kod Titela", lat=45.205, lon=20.294, water=W.RIVER,
         seasons=[S.SPRING, S.SUMMER], times=[T.MORNING], hours=4, difficulty=D.BEGINNER, people=4,
         gear="Plovak, crvi, hleb", technique="Plovak uz obalu, primamljivanje mrvljenim hlebom.",
         fish=["Kečiga", "Babuška", "Deverika"], badges=["kid_friendly", "free"], author="marko.petrovic@example.com"),
    dict(name="Palićko jezero", lat=46.100, lon=19.765, water=W.LAKE,
         seasons=[S.SPRING, S.SUMMER, S.AUTUMN], times=[T.MORNING, T.AFTERNOON], hours=3, difficulty=D.BEGINNER, people=4,
         gear="Lagani plovak, kukuruz, crvi", technique="Plovak sa uređene obale.",
         fish=["Šaran", "Babuška", "Crvenperka"], badges=["kid_friendly", "parking", "permit_required"], author="stefan.markovic@example.com"),
    dict(name="Ludaško jezero", lat=46.090, lon=19.820, water=W.LAKE,
         seasons=[S.SPRING], times=[T.MORNING], hours=3, difficulty=D.BEGINNER, people=2,
         gear="Plovak, crvi", technique="Tihi ribolov iz trske, bez buke.",
         fish=["Linjak", "Crvenperka"], badges=["permit_required"], author="stefan.markovic@example.com"),
    dict(name="Srebrno jezero", lat=44.770, lon=21.425, water=W.LAKE,
         seasons=[S.SUMMER, S.AUTUMN], times=[T.EVENING, T.NIGHT], hours=8, difficulty=D.INTERMEDIATE, people=3,
         gear="Šaranski štapovi, boile, signalizatori", technique="Šaranski ribolov sa obale, noćenje uz vodu.",
         fish=["Šaran", "Amur", "Som"], badges=["night_fishing", "parking"], author="jelena.jovanovic@example.com"),
    dict(name="Vlasinsko jezero", lat=42.700, lon=22.330, water=W.LAKE,
         seasons=[S.SUMMER], times=[T.MORNING, T.AFTERNOON], hours=5, difficulty=D.INTERMEDIATE, people=2,
         gear="Spinning štap, varalice, plovak", technique="Spinning sa plutajućih ostrva i obale.",
         fish=["Štuka", "Grgeč", "Klen"], badges=["permit_required"], author="milica.stankovic@example.com"),
    dict(name="Zlatarsko jezero", lat=43.540, lon=19.810, water=W.LAKE,
         seasons=[S.SPRING, S.AUTUMN], times=[T.MORNING], hours=6, difficulty=D.ADVANCED, people=2,
         gear="Spinning štap, voblere, varalice", technique="Spinning sa čamca uz strme obale.",
         fish=["Smuđ", "Štuka", "Potočna pastrmka"], badges=["permit_required"], author="milica.stankovic@example.com"),
    dict(name="Perućac", lat=43.960, lon=19.430, water=W.LAKE,
         seasons=[S.AUTUMN, S.WINTER], times=[T.MORNING, T.AFTERNOON], hours=6, difficulty=D.ADVANCED, people=2,
         gear="Jak spinning štap, veliki vobleri", technique="Lov mladice spinningom u hladnim mesecima.",
         fish=["Mladica", "Potočna pastrmka", "Klen"], badges=["permit_required", "parking"], author="nikola.ilic@example.com"),
    dict(name="Drina kod Ljubovije", lat=44.190, lon=19.380, water=W.RIVER,
         seasons=[S.SPRING, S.SUMMER], times=[T.MORNING, T.EVENING], hours=5, difficulty=D.INTERMEDIATE, people=2,
         gear="Mušičarski pribor, sitne varalice", technique="Mušičarenje i spinning na brzacima.",
         fish=["Klen", "Mrena", "Potočna pastrmka"], badges=["permit_required"], author="nikola.ilic@example.com"),
    dict(name="Kanal DTD kod Bečeja", lat=45.620, lon=20.040, water=W.CANAL,
         seasons=[S.SPRING, S.SUMMER, S.AUTUMN], times=[T.MORNING, T.EVENING], hours=4, difficulty=D.BEGINNER, people=3,
         gear="Plovak, feeder, crvi, kukuruz", technique="Plovak ili feeder na mirnoj vodi kanala.",
         fish=["Deverika", "Babuška", "Šaran"], badges=["free", "kid_friendly"], author="marko.petrovic@example.com"),
    dict(name="Begejski kanal kod Zrenjanina", lat=45.380, lon=20.390, water=W.CANAL,
         seasons=[S.SPRING, S.AUTUMN], times=[T.AFTERNOON], hours=3, difficulty=D.BEGINNER, people=2,
         gear="Plovak, crvi", technique="Lagani plovak u gradskom delu kanala.",
         fish=["Crvenperka", "Bodorka", "Babuška"], badges=["free", "kid_friendly", "parking"], author="marko.petrovic@example.com"),
    dict(name="Belocrkvanska jezera", lat=44.898, lon=21.417, water=W.GRAVEL_PIT,
         seasons=[S.SUMMER, S.AUTUMN], times=[T.EVENING, T.NIGHT], hours=8, difficulty=D.INTERMEDIATE, people=3,
         gear="Šaranski pribor, boile, PVA kesice", technique="Šaranski ribolov na bistroj vodi šljunkare.",
         fish=["Šaran", "Amur", "Štuka"], badges=["night_fishing", "permit_required", "parking"], author="jelena.jovanovic@example.com"),
    dict(name="Šljunkara kod Kovina", lat=44.750, lon=20.970, water=W.GRAVEL_PIT,
         seasons=[S.SPRING, S.SUMMER], times=[T.MORNING, T.EVENING], hours=5, difficulty=D.INTERMEDIATE, people=2,
         gear="Feeder, spinning, kukuruz", technique="Feeder na šljunkovitom dnu, spinning za štuku.",
         fish=["Šaran", "Štuka", "Smuđ"], badges=["free"], author="author@example.com"),
    dict(name="Velika Morava kod Ćuprije", lat=43.930, lon=21.370, water=W.RIVER,
         seasons=[S.SUMMER, S.AUTUMN], times=[T.EVENING, T.NIGHT], hours=6, difficulty=D.INTERMEDIATE, people=2,
         gear="Jak štap, glista, pijavica", technique="Dubinski ribolov u virovima.",
         fish=["Som", "Mrena", "Klen"], badges=["night_fishing", "free"], author="nikola.ilic@example.com"),
    dict(name="Gružansko jezero", lat=43.900, lon=20.730, water=W.LAKE,
         seasons=[S.SPRING, S.AUTUMN], times=[T.MORNING], hours=5, difficulty=D.INTERMEDIATE, people=3,
         gear="Spinning, plovak, živi mamac", technique="Lov smuđa i štuke sa obale i čamca.",
         fish=["Smuđ", "Štuka", "Šaran"], badges=["permit_required", "parking"], author="milica.stankovic@example.com"),
    dict(name="Savsko jezero (Ada Ciganlija)", lat=44.786, lon=20.405, water=W.LAKE,
         seasons=[S.SPRING, S.AUTUMN, S.WINTER], times=[T.MORNING, T.AFTERNOON], hours=3, difficulty=D.BEGINNER, people=4,
         gear="Plovak, feeder, kukuruz", technique="Plovak sa uređenih staza, pogodno za početnike.",
         fish=["Šaran", "Babuška", "Deverika"], badges=["kid_friendly", "parking", "permit_required"], author="jelena.jovanovic@example.com"),
    dict(name="Borsko jezero", lat=44.105, lon=22.040, water=W.LAKE,
         seasons=[S.SUMMER], times=[T.MORNING, T.EVENING], hours=4, difficulty=D.BEGINNER, people=3,
         gear="Plovak, spinning", technique="Plovak sa obale, spinning u uvalama.",
         fish=["Šaran", "Smuđ", "Klen"], badges=["kid_friendly", "parking"], author="stefan.markovic@example.com"),
    dict(name="Dunav kod Golupca", lat=44.655, lon=21.630, water=W.RIVER,
         seasons=[S.AUTUMN, S.WINTER], times=[T.MORNING, T.AFTERNOON], hours=6, difficulty=D.ADVANCED, people=2,
         gear="Jak spinning štap, vobleri", technique="Lov smuđa na kamenitim delovima Đerdapa.",
         fish=["Smuđ", "Som", "Bucov"], badges=["permit_required"], author="author@example.com"),
    dict(name="Jadransko more kod Budve", lat=42.280, lon=18.840, water=W.SEA,
         seasons=[S.SUMMER, S.AUTUMN], times=[T.EVENING, T.NIGHT], hours=4, difficulty=D.INTERMEDIATE, people=2,
         gear="Morski spinning štap, varalice, škampi", technique="Spinning sa mola i stena u sumrak.",
         fish=["Brancin", "Orada", "Lubin"], badges=["night_fishing", "free"], author="jelena.jovanovic@example.com"),
]


def seed():
    # Rerun-safe: locations (and their demo ratings/favorites) are only seeded into an empty table
    if db.session.scalar(db.select(FishingLocation.id).limit(1)):
        print("[seed] locations: table not empty, skipped")
        return False

    fish = {f.name: f for f in db.session.scalars(db.select(Fish))}
    badges = {b.code: b for b in db.session.scalars(db.select(Badge))}
    authors = {u.email: u for u in db.session.scalars(db.select(User))}

    for data in LOCATIONS:
        db.session.add(FishingLocation(
            name=data["name"], latitude=data["lat"], longitude=data["lon"], water_type=data["water"],
            recommended_seasons=data["seasons"], recommended_times_of_day=data["times"],
            recommended_trip_length_hours=data["hours"], difficulty=data["difficulty"],
            recommended_fisherman_count=data["people"], gear_and_baits=data["gear"], technique=data["technique"],
            target_fish=[fish[name] for name in data["fish"]],      # KeyError = typo in the list above
            badges=[badges[code] for code in data["badges"]],
            author=authors[data["author"]]))
    db.session.commit()
    print(f"[seed] locations: {len(LOCATIONS)} added")
    return True
