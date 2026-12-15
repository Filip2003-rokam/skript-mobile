# Skript, mobilna aplikacija

Skript je mobilni deo proizvoda koji organizator već ima na webu. Jezgro je ono što učesnik ponese sa predavanja: lična beleška iz lista koji je nastao od transkripta, pitanje publici dok predavanje traje, ocena i rekap posle eventa. Mreženje (predlozi, imenik, razmena, sastanci) i glasovna beleška o osobi su dodaci koje organizator uključuje po eventu.

Ovo je diplomski rad. Aplikacija je u React Native-u (Expo SDK 58). Server je Supabase: Postgres sa RLS pravilima, Auth i Edge funkcije. Projekat je odvojen od produkcije na webu, da se podaci ne mešaju.

## Šta aplikacija radi

Dva režima.

- **Moj Skript** je lična arhiva van eventa, u Skript žutoj. Tri taba: Konferencije (logo, datumi, brojke, Beleške, Rekap, Otvori event), Ljudi (kontakti sa svih eventa) i Podsetnici. Zupčanik vodi na Podešavanja.
- **Event** (`/e/[slug]`) zauzima ceo ekran i nosi boju tog eventa. Traka zavisi od dodataka. Gore levo je povratak u Moj Skript.

Jezgro, na svakom eventu gde je dodatak uključen:

- **Lične beleške.** Organizatorov snimak ostaje na serveru. Edge funkcija od transkripta pravi list, a od lista sažetak za učesnika. Telefon list i transkript ne vidi. Učesnik u tri tapa bira temu, ulogu i šta želi da ponese.
- **Pitanja.** Dok predavanje traje i `qa` je uključen. Glas svakog učesnika broji se jednom. Status pitanja menja samo server.
- **Ocene.** Od 1 do 5, uz komentar. Vidi ih samo onaj ko je ocenio, i organizator na serveru.
- **Rekap.** Posle eventa, kad je objavljen, postaje prva stranica eventa. U Moj Skriptu dugme Rekap vodi tamo.
- **Pitaj Skript.** Odgovor samo iz podataka eventa i podataka prijavljenog korisnika. Razgovor se ne čuva. Dnevni limit je 40.

Dodaci po eventu (`events.features` i `access_mode`):

- **matching:** predlozi, „Zainteresovan“, „Ovde sam“, profil za mreženje prvi put na tabu Ljudi.
- **directory:** tab Ljudi.
- **contacts:** razmena QR-om, sastanci, Moj dan sa sastancima, kontakti eventa.
- **voice_notes:** glasovna beleška o osobi (do 30 sekundi) i nacrt follow-up mejla. Mejl se ne šalje sam.
- Na `access_mode = 'open'` matching, directory, contacts i voice_notes su uvek ugašeni, i na ekranu i u bazi.

Seed za odbranu: event A `startup-revolution-ai-summit` (networking, svi dodaci uključeni) i event B `the5` (open, samo summaries, qa i ratings).

Samo telefon: push, podsetnik 10 minuta pred sačuvano predavanje i sastanak, poziv na ocenu, kalendar, imenik, snimanje glasovne beleške i sa zaključanim ekranom, poslednji učitani podaci bez mreže.

Detalji su u [docs/IDEJA.md](docs/IDEJA.md) i [docs/ARHITEKTURA.md](docs/ARHITEKTURA.md).

## Dokumentacija

| Fajl | Šta je u njemu |
| --- | --- |
| [docs/IDEJA.md](docs/IDEJA.md) | Problem, ideja, zašto mobilna pored weba, obim, šta dalje |
| [docs/ARHITEKTURA.md](docs/ARHITEKTURA.md) | Slojevi, rute, servisi, tabele i RLS, Edge funkcije, podizanje od nule |
| [docs/TEST-SCENARIJI.md](docs/TEST-SCENARIJI.md) | Ručni scenariji za event A, event B i Moj Skript |
| [docs/dijagrami](docs/dijagrami/README.md) | PlantUML: slučajevi, model, ulaz, beleške, pitanja |
| [docs/Demo-popis.md](docs/Demo-popis.md) | Zastareo snimak starog demoa. Nije opis aplikacije |

## Pokretanje

Treba Node 20+ i telefon sa development build-om. Expo Go nema kalendar, imenik i snimanje u pozadini.

```bash
npm install
cp .env.example .env          # EXPO_PUBLIC_SUPABASE_URL i EXPO_PUBLIC_SUPABASE_ANON_KEY
npx expo start
npx expo run:android          # ili run:ios, prvi put pravi development build
```

U `.env` idu samo javna adresa i anon ključ. Service role i Gemini ključ su u Edge funkcijama i u `scripts/.env`, ne u aplikaciji.

Kako se projekat podiže od nule piše u [docs/ARHITEKTURA.md](docs/ARHITEKTURA.md#7-podizanje-projekta-od-nule).

## Provere

```bash
npm test                      # Jest: čiste funkcije, prevodi, podsetnici, QR, dodaci
npm run test:db               # Postgres u testu (PGlite): RLS, trigeri, beleške, pitanja, rekap, mreženje
npx tsc --noEmit
npx expo lint                 # 0 grešaka; upozorenja u efektima su poznata i nisu kvar
```

`test:db` ne treba Docker. Svaki test dobije praznu bazu sa svim migracijama i radi kao prijavljen korisnik (`authenticated` i `auth.uid()`).

## Struktura

```text
src/app/              ekrani (Expo Router)
  (tabs)/             Moj Skript: konferencije, ljudi, podsetnici
  e/[slug]/           event režim
  event/[slug]/       ulaz: kartica, ime, profil za mreženje
  moj/[slug]/         beleške jednog eventa u arhivi
components/           celine i zajednički izgled (ui/)
lib/services/         jedino mesto odakle ekran zove server
lib/web/              ista pravila dodataka i navigacije kao na webu
constants/theme.ts    boje, slova, razmaci
supabase/migrations/  šema, RLS, trigeri (001–017)
supabase/functions/   session-summary, ask-event, match-attendees, voice-note, notify-connection
supabase/tests/       testovi baze
scripts/              seed, pomeranje datuma, izgradnja rekapa
```

## Veza sa webom

Produkcija je connectlog.app. Organizator tamo snima salu, a učesnik dobija ličnu belešku. Ova aplikacija ima svoju bazu, istog oblika gde je to bilo moguće, da se kasnije prebaci na bazu weba. Mapiranje tabela je u [docs/IDEJA.md](docs/IDEJA.md#6-šta-dalje).
