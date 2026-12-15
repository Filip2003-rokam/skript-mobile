# Plan: mobilna aplikacija, event režim kao na webu + lični Moj Skript

Datum: 14. 12. 2026.
Repo: `skript-mobile` (`main` na `daf622a`, 9. 12.). Uzor: `connectlog-5d7cd8eb` (`main` na `d7df1a1`, 14. 12.).

## Odluke

- **Baza:** mobilna do odbrane ostaje na svom Supabase projektu. Posle odbrane verovatno prelazi na bazu weba. Zato nove tabele i funkcije pravimo **po uzoru na web, sa istim imenima i oblikom gde god može**, da prelazak bude zamena izvora a ne prepisivanje ekrana.
- **Dva režima:**
  1. **Event režim:** sve što učesnik radi na jednom eventu. Izgleda i ponaša se kao `/e/:slug` na webu: boje i logo eventa, iste kartice u donjoj traci i isti dodaci po eventu.
  2. **Moj Skript:** lična upotreba van eventa. Konferencije (moje beleške i rekap), Ljudi (kontakti, glasovna beleška, follow-up), Podsetnici. Isto kao odluka za web od 8. 12.
- **Snimanje predavanja radi laptop u sali, ne telefon.** Učesnik dobija lične beleške iz transkripta u tri tapa. Za diplomski transkripti ulaze seed-om (izvoz JSON transkripata iz Admin alata, npr. Skoplje).

## Šta je danas pogrešno (kratko)

- Event je ekran unutar taba „Eventi“, a ispod njega stoji globalna traka (Moj Skript / Ljudi / mikrofon / Beleške / Eventi).
- Nema boja ni loga eventa (IDEJA §7 ih namerno gasi).
- Nema dodataka po eventu (`features`, `access_mode`). Mreženje se uvek prikazuje.
- Nema „Moj sažetak“ u tri tapa, pitanja bez mikrofona, taba Završeno ni rekapa.
- Telefon snima beleške sa predavanja (`session_notes`), što je suprotno proizvodu.
- Moj Skript je pomešan sa eventom (kartica „Sada“, mikrofon pita „osoba ili predavanje“).

## Pravila za svaku fazu

- Jedna faza je jedna grana od svežeg `main` (`mob-1-rezimi`, `mob-2-baza` …), pa PR.
- Logika se prenosi sa weba, ne izmišlja se. Čiste funkcije (`eventFeatures.ts`, `brandedNav.ts`, `homeFeed.ts`, `finishedSessions.ts`) kopiraju se u `lib/web/` skoro bez izmena, sa svojim testovima.
- Svaki tekst ide u `lib/i18n/sr.ts` i `en.ts`. Za tekst koji postoji na webu uzima se tekst sa weba (`src/i18n/locales/*/branded.json`).
- Pre PR-a: `npx tsc --noEmit`, `npx expo lint`, `npm test`, `npm run test:db`, pa provera na telefonu na srpskom i engleskom.
- Ono što radi samo telefon ostaje i jača: push, podsetnik pred predavanje, poziv na ocenu, kalendar, imenik, snimanje sa zaključanim ekranom, rad bez mreže.

---

## Faza 1: Dva režima u navigaciji (bez baze)

**Šta se dobija:** kad otvoriš event, ulaziš u njega preko celog ekrana, sa njegovom trakom. Izlazak je dugme gore levo („Moj Skript“).

- Nova grupa ruta `src/app/e/[slug]/` sa svojim `Tabs` i svojom trakom: `index` (Početna ili Rekap), `agenda`, `finished` (Završeno), `people` (Ljudi), `contacts` (Kontakti). Isti ključevi kao `GuestNavKey` na webu.
- Tabovi se biraju funkcijom `guestNavTabs` prenetom sa weba. Dok faza 2 ne doda `features`, sve je uključeno.
- `(tabs)` postaje Moj Skript: **Konferencije, Ljudi, Podsetnici**, a Podešavanja ostaju na zupčaniku. Tab „Eventi“ i stek `(tabs)/events/[slug]` se brišu. `lib/eventRoutes.ts` vodi na `/e/[slug]`.
- Mikrofon više nije u sredini trake. U Moj Skript je dugme „Glasovna beleška“ na tabu Ljudi. U eventu je na tabu Kontakti, samo kad je uključen dodatak `voice_notes`.
- `+native-intent.tsx`: `https://…/e/slug` vodi pravo na `/e/[slug]`.
- Stare adrese iz push obaveštenja (`/agenda?…`, `/people?view=requests…`) preusmeravaju na nove.

**Pazi:** `currentEvent` sada postavlja ulazak u `/e/[slug]`, ne otvaranje taba.

**Gotovo je kad:** iz Moj Skripta tapneš konferenciju, ceo ekran je event, a „Moj Skript“ gore levo te vraća nazad. Nijedna stara adresa iz obaveštenja ne vodi na prazan ekran.

## Faza 2: Baza za dodatke i brending eventa

**Šta se dobija:** svaki event ima svoje uključene dodatke i svoj izgled, kao na webu.

Migracija `013_event_features.sql`:
- `events`: `features jsonb not null default '{}'`, `access_mode text not null default 'networking' check (access_mode in ('networking','open'))`, `primary_color text`, `description text`, `end_date date` (ako `days` ne pokriva sve), `recap_published boolean default false`.
- `matching_enabled` se prebacuje u `features.matching` i briše se.
- `event_sessions`: `description text`, `status`, ako treba za „uživo“ i „završeno“ kao na webu.

Kod: `lib/web/eventFeatures.ts` (kopija sa weba, uključujući `OPEN_FORCED_OFF`, `homeLayoutOf`, `eventChatEnabled`). Tabovi iz faze 1 sada slušaju `features`.

**Pazi:** u režimu `open` nema mreženja, imenika, kontakata ni glasovnih beleški, kao na webu. RLS testovi u `supabase/tests/` dobijaju proveru da telefon ne može da menja `features`.

**Gotovo je kad:** seed ima dva eventa (jedan `networking` sa svim dodacima, jedan `open` samo sa beleškama i pitanjima), i traka se na njima razlikuje isto kao na webu.

## Faza 3: Izgled eventa

**Šta se dobija:** event na telefonu izgleda kao isti event na webu: naslovna fotografija, logo, boja, „by Skript“.

- Tema eventa (`EventThemeProvider`): glavna boja iz `primary_color`, ostalo iz Skript teme. Kontrast teksta na boji računa se kao na webu (`src/lib/color.ts`).
- Ekran učitavanja eventa: logo, ime, spinner, „Powered by Skript“ (kao u PONUDI).
- Zaglavlje eventa sa naslovnom fotografijom koja se gubi u pozadinu (`EventCoverBanner`, `AgendaHeaderCover`).
- Moj Skript ostaje u Skript žutoj. IDEJA §7 se menja: boja eventa važi u event režimu.

**Gotovo je kad:** dva seed eventa sa različitim bojama i logom izgledaju kao dva različita eventa, a Moj Skript je isti na oba.

## Faza 4: Ulaz bez forme

**Šta se dobija:** QR, ime, unutra. Kao na webu, bez pravljenja naloga na ulazu.

- Supabase anonimna prijava (`signInAnonymously`): korisnik odmah ima `auth.uid()`, pa sva postojeća RLS pravila rade bez izmene.
- Kartica eventa → „Kako se zoveš?“ → unutra. Profil za mreženje (četiri koraka) traži se tek kad otvori Ljude, i samo ako je mreženje uključeno.
- Mejl se traži kasnije (Moj Skript, čuvanje beleški, kontakti): anonimni nalog se veže za mejl kodom (`updateUser({ email })` + OTP), i sve ostaje.

**Pazi:** proveriti da je anonimna prijava uključena u Supabase podešavanjima i dodati limit (captcha ili limit po IP-u) da se ne prave hiljade naloga. U ARHITEKTURA dodati zašto je ovo isti put kao `guest_token` na webu.

**Gotovo je kad:** nov telefon od skeniranja do početne eventa prođe u dva ekrana, a posle unosa mejla isti podaci su na nalogu.

## Faza 5: Početna eventa kao na webu

**Šta se dobija:** „Beleške su spremne“, „Uživo“, „Uskoro“, pa sklopiva kartica „O eventu“. Kad je izabran chat raspored (`home_layout: chat`), početna je razgovor (postojeći `ask-event`).

- Prenosi se `selectHomeFeed` / `homeFeedIsEmpty` sa weba.
- Postojeće `AskInline`, `TryCards`, `HereToggle` i zvonce ostaju, ali se prikazuju po dodacima (zvonce i „Ovde sam“ samo uz mreženje).
- Posle eventa, kad je `recap_published`, prvi tab je Rekap (faza 8).

**Gotovo je kad:** event sa završenim, živim i budućim predavanjem pokaže sva tri dela, a tap vodi na predavanje.

## Faza 6: Lične beleške u tri tapa (jezgro)

**Šta se dobija:** na završenom predavanju učesnik bira temu, ulogu i šta želi da ponese, i dobija kratak sažetak i tri stavke napisane za njega. Tab Završeno: sva završena predavanja, sa beleškama i ocenom.

Migracija `014_session_summaries.sql` (oblik kao na webu, `20260927120000_moj_sazetak.sql`):
- `session_transcripts` (session_id, tekst po govorniku). Puni se seed-om, telefon ne može da čita sirov transkript.
- `session_sheets` (session_id, event_id, status `processing|done|failed`, content jsonb sa temama). Pravi ga edge funkcija.
- `session_summaries` (event_id, session_id, **user_id** umesto `guest_token`, topic, role, goal, locale, content). Isti `UNIQUE` i isti skup uloga (founder, investor, student, company, other) i ciljeva (steps, ideas, quotes).
- RLS: korisnik vidi samo svoje sažetke. List i transkript čita samo funkcija.

Edge funkcija `session-summary` sa akcijama `state` i `generate`, kao na webu, sa Gemini-jem i dnevnim limitom (kao `voice_note_runs`). Prvi poziv napravi list ako ga nema.

Ekrani: `SummaryStepCard` (tri pitanja, jedno po jedno) i kartica beleški, na predavanju, na početnoj i u tabu Završeno. Stanja koja web ima moraju da postoje i ovde: list se priprema, list nije uspeo, limit, tema nije pokrivena.

Telefon snima beleške sa predavanja: `session/[id]/note`, `transcribeSessionNote` i tab Beleške se **gase**. Tabela `session_notes` ostaje u migracijama (istorija), a ekran se briše.

Ocena (`session_ratings`) seli se u tab Završeno i u list predavanja. Poziv na ocenu kad predavanje završi ostaje.

**Gotovo je kad:** na seed eventu iz Skoplja tri tapa daju pravi sažetak iz pravog transkripta, a ponovni ulazak pokaže sačuvan.

## Faza 7: Pitanja bez mikrofona

**Šta se dobija:** na predavanju koje traje učesnik postavi pitanje i glasa za tuđa.

- Migracija `015_session_questions.sql`: `session_questions` i `session_question_votes`, iste kolone i provere kao na webu (1–500 znakova, status `new|read|asked|hidden`), `user_id` umesto `guest_token`.
- RLS: pitanje svi vide dok nije sakriveno, glas samo jedan po korisniku, a status menja samo server.
- Ekran: deo predavanja (`SessionQuestionsPanel` sa weba), plus „Sva pitanja“ ako treba.
- Moderatorski ekran nije u obimu (radi ga web). Za odbranu status menja seed skripta ili SQL.

**Gotovo je kad:** dva telefona na istom predavanju vide pitanja jedan drugog, a glas se broji jednom.

## Faza 8: Rekap posle eventa

**Šta se dobija:** posle eventa početna postaje Rekap: šta se čulo, glavne poruke, i pitanja o bilo kojoj sesiji.

- `event_recaps` (event_id, content jsonb), puni ga seed ili funkcija iz listova (`session_sheets`).
- Pitanja o sesijama idu kroz postojeći `ask-event`, prošireno da čita listove predavanja, a ne samo agendu.
- Kartica Rekap se vidi i u Moj Skript → Konferencije.

**Gotovo je kad:** završen seed event sa objavljenim rekapom otvara Rekap kao prvi tab, a pitanje „šta je rečeno o X“ dobija odgovor iz listova.

## Faza 9: Mreženje i kontakti kao dodaci

**Šta se dobija:** ono što danas postoji (predlozi, „Zainteresovan“, razmena QR-om, sastanci, Moj dan, zvonce) ostaje, ali samo na eventima gde je uključeno.

- Ljudi = `directory` + `matching`; Kontakti = `contacts`; glasovna beleška = `voice_notes`.
- `match-attendees` proverava `features.matching` na serveru, ne samo telefon.
- Profil za mreženje kreće prvi put kad otvoriš Ljude, ne na ulazu.

**Gotovo je kad:** na `open` eventu nema nijednog traga mreženja, a na `networking` eventu sve radi kao danas.

## Faza 10: Moj Skript za ličnu upotrebu

**Šta se dobija:** aplikacija posle eventa: sve tvoje sa svih konferencija na jednom mestu.

- **Konferencije:** svaka sa brojkama (beleške, kontakti, glasovne), „Beleške“ (moji sažeci po predavanju), „Rekap“ i „Otvori event“.
- **Ljudi:** svi kontakti, pretraga, follow-up, glasovna beleška, nacrt mejla, imenik (postojeći kod).
- **Podsetnici:** follow-up koji je na redu i sačuvana predavanja i sastanci koji dolaze.
- Prazno stanje: „Skeniraj QR eventa“.

**Gotovo je kad:** posle dva seed eventa Moj Skript pokaže oba, sa beleškama, kontaktima i podsetnicima, a ništa u njemu nije u bojama nekog eventa.

## Faza 11: Dokumentacija za odbranu

- `IDEJA.md`: nov §2 (jezgro su beleške iz transkripta, mreženje je dodatak), §5 obim, §7 izgled.
- `ARHITEKTURA.md`: dva režima, nove tabele i RLS, `session-summary`, anonimna prijava.
- `TEST-SCENARIJI.md` i dijagrami (`01-slucajevi-koriscenja`, `02-model-podataka`, `03-ulazak-na-event`, nov `10-licne-beleske`).
- „Šta dalje“: prelazak na bazu weba, sa tabelom koje tabele i funkcije se mapiraju jedna na drugu.

## Redosled i procena

| Faza | Šta | Procena |
|---|---|---|
| 1 | Dva režima | 2 dana |
| 2 | Baza za dodatke | 1 dan |
| 3 | Izgled eventa | 2 dana |
| 4 | Ulaz bez forme | 1–2 dana |
| 5 | Početna | 1–2 dana |
| 6 | Lične beleške | 4–5 dana |
| 7 | Pitanja | 2 dana |
| 8 | Rekap | 2 dana |
| 9 | Mreženje kao dodatak | 1 dan |
| 10 | Moj Skript | 2 dana |
| 11 | Dokumentacija | 2 dana |

Ako je rok tesan: 1, 2, 3, 6, 10 i 11 su minimum da aplikacija bude „isti Skript kao web“. 4, 5, 7 i 8 se mogu skratiti.
