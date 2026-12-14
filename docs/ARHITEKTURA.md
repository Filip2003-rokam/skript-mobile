# Arhitektura aplikacije Skript

Skript je mobilna aplikacija za umrežavanje na događaju. Korisnik uđe na event, vidi koga da upozna, pošalje interesovanje ili razmeni kontakt uživo, dogovori sastanak i posle razgovora snimi belešku. Telefon nikad ne drži tajne ključeve servera. U njemu su samo javna adresa Supabase projekta i anon ključ (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`).

Svaki poziv ka bazi ide na tu adresu. Uz njega idu zaglavlja `apikey` (anon ključ) i `Authorization: Bearer` (pristupni token prijavljenog korisnika). Postgres zatim primenjuje RLS: pravila koja kažu koji red sme da vidi baš taj korisnik.

## 1. Slojevi

```text
Ekrani (src/app/)
    → komponente (components/)
        → servisi (lib/services/)
            → Supabase: Auth, Postgres + RLS, Edge funkcije
                → Gemini i Expo Push
        → telefon: notifikacije, kalendar, imenik, kamera, mikrofon, AsyncStorage
```

**Ekrani** (`src/app/`) su rute. Expo Router pravi ekran od putanje fajla. Ekran drži stanje forme, pokazuje učitavanje, grešku i prazan prikaz, i zove servis ili veću komponentu.

**Komponente** (`components/`) crtaju kartice, dugmad, liste i tabove. Veće celine (Moj Skript, ekran eventa, agenda, ljudi na eventu, podešavanja) ovde sklapaju podatke. Zajednički izgled je u `components/ui/`. Boje, slova i razmaci su u `constants/theme.ts`.

**Servisi** (`lib/services/`) su jedino mesto odakle aplikacija priča sa serverom i sa delovima telefona (kalendar, imenik, notifikacije). Funkcija vrati običan objekat ili baci grešku sa porukom za korisnika. Ekran ne sastavlja SQL.

**Supabase** ima tri dela:

- **Auth** pravi nalog, prijavu i sesiju. Sesija stoji na telefonu u AsyncStorage.
- **Postgres** čuva evente, profile, interesovanja, veze, sastanke, kontakte, predloge i obaveštenja. RLS je uključen na svim tabelama. Tuđi privatni mejl i telefon korisnik vidi tek kad baza, posle obostranog pristanka, upiše kontakt u njegov red.
- **Edge funkcije** rade ono što telefon ne sme: `match-attendees` računa predloge i zove Gemini, `voice-note` pretvara snimak u belešku o osobi i nacrt mejla, ili u belešku sa predavanja (sažetak i do tri stavke), `ask-event` odgovara na pitanja u „Pitaj Skript“, a `notify-connection` šalje push. Sve četiri na serveru koriste service role ključ, koji nije u aplikaciji.

**Spoljni servisi:**

- **Pitaj Skript.** Razgovor je na samom ekranu eventa: polje za pitanje, a odgovori odmah ispod. Kartice „Probaj“ (šta je sada, šta je sledeće, koga da upoznam, kome da se javim) šalju to pitanje. „Pitaj o ovom predavanju“ iz agende vraća na ekran eventa sa pitanjem. Funkcija `ask-event` proveri da je korisnik učesnik eventa, sastavi podatke (event, agenda, njegov profil, njegovi predlozi, sastanci i kontakti sa tog eventa, bez tuđih mejlova i telefona) i pošalje ih Gemini-ju sa uputstvom da odgovara samo iz tih podataka. Model uz odgovor sme da predloži najviše dva ekrana iz zatvorene liste (Agenda, Moj dan, Predlozi, Razmena, Beleške). Razgovor se ne čuva; u `ask_runs` ide samo vreme poziva, zbog limita od 40 pitanja dnevno.
- **Gemini** piše rečenicu „zašto da se upoznate“ i dve prve poruke, prepisuje glasovnu belešku i piše nacrt follow-up mejla. Ključ `GEMINI_API_KEY` čita samo Edge funkcija. Ako Gemini ne odgovori, predlozi se ipak sačuvaju sa lokalnim tekstom iz `score.ts`.
- **Expo Push.** Telefon traži dozvolu, dobije Expo token i upiše ga u `push_tokens`. Slanje ide sa servera (`POST https://exp.host/--/api/v2/push/send`). `notify-connection` čeka webhook-ove na tabelama `connections` i `meetings` i proverava zaglavlje `x-webhook-secret`. Webhook-ovi nisu u SQL migracijama, pa se uključuju u Supabase projektu.

## 2. Navigacija i ekrani

Van eventa aplikacija je **Moj Skript**: lični pregled sa svih eventa. Otvoren event zauzima ceo ekran i ima svoju donju traku, kao gostujući web na `/e/:slug`.

Donja traka Moj Skripta ima tri taba: **Konferencije, Ljudi, Podsetnici**. Zupčanik na Konferencijama vodi na Podešavanja. Mikrofon nije u traci. Glasovna beleška za osobu je dugme na tabu Ljudi i na tabu Kontakti u eventu. Snimanje predavanja ostaje samo iz kartice predavanja, do faze 6.

Traka eventa (`/e/[slug]`) dolazi iz `guestNavTabs` (`lib/web/brandedNav.ts`). Dok faza 2 ne donese pravo polje, uključene su Početna, Agenda, Završene, Ljudi i Kontakti. Gore levo na svakom ekranu eventa je „Moj Skript“ (`router.replace('/')`). Ulazak u event postavlja `currentEvent`. Ruta je putanja fajla, a `(auth)` i `(tabs)` su grupe čije se zagrade ne vide u adresi. Adrese do eventa pravi `lib/eventRoutes.ts`. Stare adrese iz push obaveštenja (`/agenda?…`, `/people?…`, `/events/slug`) preusmeravaju na nove.

| Ekran | Šta prikazuje | Servisi |
| --- | --- | --- |
| `_layout.tsx` | Čeka font i sesiju, pa otvara stek. Prijavljenom korisniku registruje push, prati dodir na obaveštenje i čuva jezik aplikacije na nalogu. | `getSession`, `registerForPush`, `listenForNotificationOpens`, `saveMyLanguage` |
| `+native-intent.tsx` | Prevodi spoljni link: `skript://event/…` na karticu eventa, `https://…/e/slug` i `skript://e/slug` na `/e/[slug]`. | `getSession` |
| `(auth)/start` | Prvi ekran bez naloga: „Skeniraj QR eventa“ i „Već imaš nalog? Prijavi se“. | — |
| `(auth)/login`, `(auth)/register` | Prijava lozinkom i nov nalog za one koji već tako ulaze. Ulaz na event ih ne traži. | `signIn`, `signUp` |
| `(tabs)/index` | Konferencije: postojeći Moj Skript (event koji traje, brojke, follow-up na redu) i lista mojih eventa. Zupčanik vodi na Podešavanja. Tap na event otvara `/e/[slug]`. | `getMyEvents`, `listContacts`, `listMyEventStats` |
| `(tabs)/people` | Svi kontakti sa svih eventa: pretraga, filter za follow-up, deljenje, plus i glasovna beleška. Stara adresa (`/people?view=requests&slug=…`) preusmerava na Ljude tog eventa. | `listContacts`, `getContactsForShare` |
| `(tabs)/reminders` | Podsetnici: follow-up koji je na redu, sačuvana predavanja koja dolaze i sastanci koji dolaze, sa svih eventa. | `listContacts`, `getMyEvents`, `listSessions`, `listSavedSessionIds`, `listMeetings` |
| `e/[slug]` | Režim eventa. `_layout` postavlja `currentEvent` i crta traku iz `guestNavTabs`. | `setSlug` |
| `e/[slug]/index` | Početna eventa (`EventHome`): bez strelice i bez dugmadi Agenda/Ljudi. Zvonce, status, „Ovde sam“, kartice i sledeća predavanja. Gore levo „Moj Skript“. | `getEventBySlug`; `loadHome`; zvonce `listInbox`, `markInboxRead` |
| `e/[slug]/agenda` | Agenda po danima i salama, i Moj dan. | `listSessions`, `listSavedSessionIds`, `setSessionSaved`, `listMeetings`, `syncAgendaReminders`, `addToCalendar` |
| `e/[slug]/finished` | Privremeno: završena predavanja i ocena. Prava sadržina je faza 6. | `getEventBySlug`, `listSessions` |
| `e/[slug]/people` | Ljudi na eventu: Predlozi, Zahtevi, Povezani. | `getSuggestions`, `refreshSuggestions`, `expressInterest`, `skipPerson`, `removeInterest`, `listMine`, `getIncoming`, `getOutgoing`, `getConnected`, `respond`, `proposeMeeting`, `answerMeeting` |
| `e/[slug]/contacts` | Kontakti sa ovog eventa (`event_id`) i glasovna beleška. | `listContacts`, `getEventBySlug` |
| `agenda` | Stara adresa (`/agenda?view=myDay&slug=…`). Preusmerava na `/e/[slug]/agenda`. | `currentEvent` |
| `events`, `events/[slug]` | Stare adrese liste i eventa. Vode na Konferencije, odnosno na `/e/[slug]`. | — |
| `session/[id]/note` | Beleška sa predavanja. Otvara se samo iz kartice predavanja. Posle čuvanja vraća se nazad. | `getSessionRow`, `transcribeSessionNote`, `saveSessionNote` |
| `settings` | Podešavanja: nalog, profil za trenutni event, podsetnici, jezik, odjava. | `getMyProfile`, `updateMyProfile`, `saveMyLanguage`, `signOut` |
| `scan` | Kamera i polje „Kod eventa“. Prepozna kod eventa, kod osobe i obične linkove. | `readSkriptQr` |
| `swap` | Razmena uživo: moj QR (važi 5 minuta) i „Skeniraj njihov“. Posle razmene ponuda za glasovnu belešku. | `issueSwapToken`, `revokeSwapToken`, `swapContact`, `getContact`, `updateContact` |
| `event/[slug]/welcome` | Kartica eventa (radi i pre prijave), dugme „Uđi“. | `getEventBySlug`, `getMyAttendance`, `getSession` |
| `event/[slug]/name` | Drugo pitanje ulaza: „Kako se zoveš?“. Anonimna prijava ako nema sesije, pa upis u `profiles` i `event_attendees`. | `enterWithName`, `signInAnonymously` |
| `event/[slug]/profile` | Četiri koraka profila za mreženje. Otvara se prvi put na tabu Ljudi, i samo ako je matching uključen. | `getMyEventProfile`, `saveMyEventProfile` |
| `contact/new` | Nov kontakt, ručno ili glasovnom beleškom. Sa mikrofona (`?voice=1`) snimanje kreće odmah, a rezultat je kartica „Ovo sam razumeo“: čuvanje jednim dodirom, Izmeni (forma) ili Snimi ponovo. Ako ime liči na postojeći kontakt, nudi se beleška na njemu umesto duplikata (`lib/contactMatch.ts`). | `createContact`, `createContactFromVoice`, `addVoiceToContact`, `listContacts`, `transcribeVoiceNote` |
| `session/[id]/rate` | Ocena predavanja od 1 do 5 i komentar. Otvara se iz kartice predavanja i iz podsetnika posle predavanja. | `getSessionRow`, `getMyRating`, `saveMyRating` |
| `contact/[id]` | Kontakt: izmena, brisanje, follow-up, nacrt mejla, čuvanje u imenik. | `getContact`, `updateContact`, `deleteContact`, `draftFollowUp`, `saveToPhoneContacts` (servis kontakata sam zakaže ili otkaže podsetnik za follow-up) |

## 3. Servisi

Filteri u putanji su skraćeni. Pravi poziv doda `?select=...` i uslove, na primer `event_id=eq.{id}`.

| Servis | Funkcije | Kuda ide |
| --- | --- | --- |
| `authService` | `signUp`, `signIn`, `signInAnonymously`, `sendEmailLink`, `confirmEmailLink`, `signOut`, `getSession`, `onAuthChange`, `authErrorMessage` | `/auth/v1/…`. Posle novog naloga triger `handle_new_user` upiše `profiles` i `profile_private`. Anonimni nalog nema mejl dok `updateUser({ email })` i `verifyOtp` (`email_change`) ne vežu isti `user id`. Odjava prvo briše push token. |
| `eventService` | `getEventBySlug`, `getMyEvents`, `getMyAttendance`, `countLiveSessions` i račun datuma | `events`, `event_attendees`, `event_sessions` |
| `sessionService` | `listSessions`, `upcomingSessions`, `sessionIsLive` i račun vremena | `event_sessions` |
| `mySessionsService` | `listSavedSessionIds`, `setSessionSaved` | `saved_sessions` (samo svoji redovi) |
| `ratingService` | `getMyRating`, `saveMyRating` | `session_ratings` (samo svoj red, upsert po `user_id,session_id`) |
| `attendeeService` | `getMyEventProfile`, `saveMyEventProfile`, `getMyInRoom`, `setMyInRoom` | `event_attendees` (upsert po `event_id,user_id`) |
| `profileService` | `getMyProfile`, `updateMyProfile`, `saveMyLanguage`, `listMyEventStats` | `profiles`, `profile_private`; statistika čita `event_attendees`, `contacts`, `connections`, `saved_people` |
| `matchService` | `getSuggestions`, `refreshSuggestions` | čita `match_suggestions`; osvežavanje je `POST /functions/v1/match-attendees` |
| `interestService` | `expressInterest`, `skipPerson`, `removeInterest`, `listMine` | `interests` (samo svoji redovi) |
| `connectionService` | `getIncoming`, `getOutgoing`, `getConnected`, `respond`, `countIncoming`, `countAcceptedToday` | `connections`; odgovor menja samo status, samo primalac |
| `swapService` | `issueSwapToken`, `revokeSwapToken`, `swapContact`, `swapQr` | `swap_tokens`; razmena je RPC `swap_contact` |
| `meetingService` | `listMeetings`, `proposeMeeting`, `answerMeeting` i prikaz vremena | `meetings`; triger `guard_meeting` čuva pravila |
| `inboxService` | `listInbox`, `markInboxRead`, `inboxText`, `inboxTarget` | `notifications`; telefon sme da menja samo `read_at` |
| `savedService` | `list`, `save`, `unsave` | `saved_people` |
| `contactService` | `listContacts`, `getContact`, `createContact`, `updateContact`, `deleteContact` | `contacts` (samo `owner_id = auth.uid()`) |
| `voiceNoteService` | `transcribeVoiceNote`, `transcribeSessionNote` (`mode: 'session'`), `draftFollowUp` | `POST /functions/v1/voice-note` |
| `sessionNoteService` | `listMySessionNotes`, `saveSessionNote`, `deleteSessionNote` | `session_notes` (samo svoje; upis i brisanje, bez izmene) |
| `notificationService` | `registerForPush`, `unregisterPush`, `listenForNotificationOpens` | `push_tokens`; dodir na obaveštenje otvara `data.url` |
| `reminderService` | `syncFollowUp`, `cancelFollowUp`, `remindersEnabled`, `setRemindersEnabled` | samo telefon: lokalna notifikacija za follow-up u 9:00 |
| `agendaReminderService` | `syncAgendaReminders`, `clearAgendaReminders` | samo telefon: podsetnik 10 minuta pred sačuvano predavanje i dogovoren sastanak i poziv na ocenu kad sačuvano predavanje završi, najviše 20 po vrsti |
| `deviceService` | `addToCalendar`, `saveToPhoneContacts` | samo telefon: sistemska forma kalendara i imenika |

Keš bez mreže (`lib/offlineCache.ts`) obmotava čitanja agende, sastanaka i kontakata. Kad poziv uspe, rezultat se sačuva u AsyncStorage. Kad padne zbog mreže, ekran dobije poslednji sačuvan rezultat, a agenda i kontakti pokažu napomenu da su podaci od ranije.

## 4. Baza

Šema je u `supabase/migrations/` (001 do 013), redom kojim je nastajala.

| Tabela | Ko vidi | Ko menja |
| --- | --- | --- |
| `profiles` | ja i ljudi sa mog eventa (`shares_event`) | samo ja |
| `profile_private` (mejl, telefon, LinkedIn) | samo ja | samo ja |
| `events`, `event_sessions` | svi, i pre prijave. `events` nosi `features` (jsonb), `access_mode` (`networking` ili `open`), `primary_color`, `description`, `end_date`, `recap_published`. Stari `matching_enabled` je `features.matching`. `event_sessions` ima `description`. | niko sa telefona: nema politike za upis, a `insert`/`update`/`delete` su oduzeti i od `authenticated` i od `anon` |
| `event_attendees` | ljudi sa istog eventa | samo svoj red |
| `interests` | samo moji klikovi | upis i brisanje svojih; šesti otvoreni odbija triger |
| `connections` | samo veze u kojima učestvujem | primalac menja samo status; `accepted` iz telefona ne može da se upiše |
| `swap_tokens` | samo svoji | vlasnika i rok od 5 minuta postavlja baza |
| `meetings` | predlagač i pozvani | predlog i odgovor po pravilima trigera `guard_meeting` |
| `saved_sessions`, `saved_people`, `contacts`, `push_tokens` | samo svoji | samo svoji |
| `session_ratings` | samo svoja ocena; organizator čita na serveru | upis i izmena svoje ocene, ne i brisanje; triger `guard_session_rating` pušta samo učesnika i tek kad predavanje počne |
| `session_notes` | samo svoje beleške sa predavanja | upis i brisanje svoje beleške, ne i izmena; triger `guard_session_note` pušta samo učesnika eventa, tek kad predavanje počne, i sam upisuje `event_id` iz predavanja |
| `notifications` | samo svoja | samo `read_at`; upisuju ih trigeri |
| `match_suggestions` | samo svoji predlozi | niko sa telefona; upisuje `match-attendees` |
| `match_runs`, `voice_note_runs` | niko sa telefona | niko sa telefona; brojači za dnevne limite |

Trigeri koji nose pravila:

- `handle_connection_accepted`: kad veza postane prihvaćena, upiše po jedan kontakt za obe strane i prepiše mejl, telefon i LinkedIn iz `profile_private`. Klijent nikad ne čita tuđi `profile_private`.
- `match_mutual_interest`: kad postoje oba „Zainteresovan“, upiše prihvaćenu vezu.
- `limit_open_interests`: najviše 5 otvorenih interesovanja po eventu.
- `guard_meeting`: predlagač može samo da otkaže, pozvani samo da prihvati ili odbije, a vreme i mesto se pri odgovoru ne menjaju.
- `notify_connection_change`, `notify_meeting_change`: upisuju obaveštenja za zvonce.

## 5. Ono što radi samo telefon

| Mogućnost | Kako | Gde |
| --- | --- | --- |
| Push obaveštenja | Expo token u `push_tokens`, slanje sa servera, tekst na jeziku primaoca (`profiles.language`) | `notificationService`, `notify-connection` |
| Podsetnik za follow-up | lokalna notifikacija u 9:00 na dan follow-up-a | `reminderService` |
| Podsetnik pred predavanje i sastanak | lokalna notifikacija 10 minuta ranije, i bez mreže | `agendaReminderService`, `lib/reminders.ts` |
| Poziv na ocenu | lokalna notifikacija kad sačuvano predavanje završi; dodir otvara ocenu | `ratingReminders` u `lib/reminders.ts` |
| Kalendar | iOS: forma sa dozvolom „samo dodavanje“; Android: aplikacija kalendara. Aplikacija ne čita kalendar. | `deviceService.addToCalendar` |
| Imenik | sistemska forma za nov kontakt, popunjena iz Skripta | `deviceService.saveToPhoneContacts` |
| Snimanje u pozadini | `expo-audio` sa `allowsBackgroundRecording`, plugin u `app.json` | `components/voice/VoiceNote.tsx` |
| Rad bez mreže | poslednji uspešan odgovor iz AsyncStorage | `lib/offlineCache.ts` |
| Kamera | `expo-camera`: kod eventa, kod osobe, web link eventa | `scan.tsx`, `swap.tsx`, `lib/skriptQr.ts` |

## 6. Glavni tokovi

### Ulazak na event

1. Na „Skeniraj“ kamera pročita QR. `readSkriptQr` prepozna `skript://event/{slug}` ili link `/e/{slug}`. Kod osobe dobije poruku da se on skenira u Razmeni kontakt. Običan QR dobije poruku da to nije Skript kod.
2. Otvara se `/event/{slug}/welcome`. Kartica se vidi i pre prijave, jer `events` i `event_sessions` smeju da čitaju i neprijavljeni (migracija 008).
3. „Uđi“ vodi na „Kako se zoveš?“. Ako nema sesije, `signInAnonymously` napravi nalog, triger upiše ime u `profiles`, a telefon upiše `event_attendees`. Posle toga je `/e/{slug}`. Nema registracije ni lozinke na ulazu. Ko već ima nalog sa lozinkom i već je na eventu, preskače ime i ulazi odmah.
4. Na „Uđi“ se slug čuva na telefonu, da mikrofon i nov kontakt znaju koji je event otvoren. Četiri koraka profila za mreženje nisu na ulazu. Otvaraju se prvi put kad korisnik uđe u tab Ljudi, i samo ako je `guestMatchingOn`.
5. Moj Skript, Podešavanja i čuvanje kontakta nude „Sačuvaj na mejl“. Kod veže anonimni nalog (`updateUser` + `verifyOtp`), a `user id` ostaje isti, pa kontakti i beleške ostaju. Prijava lozinkom ostaje za naloge koji je već imaju.

Ovo je isti put kao `guest_token` na webu: gost uđe bez lozinke, a podaci pripadaju jednom identitetu koji se kasnije veže za mejl. Na webu je to token na redu učesnika i `claim_event_attendee`. Na telefonu je to `auth.uid()` anonimnog korisnika, pa postojeća RLS pravila rade bez posebnog tokena. `auth.jwt()->>'is_anonymous'` je `true` dok mejl nije vezan. Anonimni korisnik ima ulogu `authenticated`, isto kao nalog sa lozinkom.

**Podešavanja koja se rade ručno u Supabase dashboardu, nisu u migraciji.** U Auth uključiti Anonymous sign-ins i Manual linking (bez ovog drugog mejl se ne veže za isti nalog). Uz to uključiti captcha (invisible CAPTCHA ili Cloudflare Turnstile) ili smanjiti limit po IP-u. Podrazumevani limit anonimnih prijava je 30 po IP adresi na sat. Posle vezivanja mejla klijent zove `refreshSession`, jer stari token i dalje nosi `is_anonymous: true`.

### Predlozi i slepo interesovanje

1. Predlozi se prave sami: prvi put kad otvoriš Ljude na eventu i odmah posle čuvanja profila za event, ali samo ako je dodatak `matching` uključen (`guestMatchingOn`: ugašen je na `open` eventu i kad organizator isključi matching). Posle toga samo na „Osveži predloge“. Na vrhu predloga kartica „Kako Skript bira ljude“ kaže kad su napravljeni i po kojim pravilima. Poziv ide na `match-attendees`. Funkcija odbije event na kom taj dodatak nije uključen, pa proveri da je korisnik na eventu i da danas nije bilo pet pokretanja (`match_runs`, zona Europe/Belgrade).
2. Iz kandidata izbaci postojeće veze, kontakte i ljude iz `interests`. `scoreCandidate` u `score.ts` da skor od 4 do 10 ili odbaci par. Ostane najviše deset.
3. Gemini napiše razlog i dve poruke. Ako ne odgovori za 20 sekundi, ostaje lokalni tekst.
4. „Zainteresovan“ upiše red u `interests`, koji druga strana ne može da pročita. Kad su oboje zainteresovani, `match_mutual_interest` upiše vezu, a `handle_connection_accepted` kontakte za oboje.

### Razmena uživo

1. Na ekranu Razmeni kontakt telefon upiše nasumičan kod u `swap_tokens`. Baza postavi vlasnika i rok od 5 minuta, šta god telefon poslao. Kod se osvežava pre isteka.
2. Druga osoba skenira kod. `swap_contact` proveri: kod postoji, nije iskorišćen ni istekao, nije moj, oboje smo na istom eventu, i ranije nije bilo odbijanja. Tek onda upiše prihvaćenu vezu, a triger kontakte. Kod se označi kao iskorišćen.
3. Posle razmene aplikacija nudi glasovnu belešku za taj kontakt.

### Sastanak i Moj dan

1. Na povezanoj osobi „Predloži sastanak“: dan, vreme, mesto do 60 znakova.
2. Pozvani dobija obaveštenje u zvoncetu i push. Prihvati ili odbije. Predlagač može samo da otkaže.
3. Prihvaćen sastanak ulazi u Moj dan pored sačuvanih predavanja. `syncAgendaReminders` zakaže podsetnik 10 minuta ranije.

### Glasovna beleška i follow-up

1. Mikrofon na traci, ili ponuda posle razmene, snima najviše 30 sekundi. Snimanje radi i kad se ekran zaključa.
2. `voice-note` prepiše snimak i vrati belešku sa temom razgovora. Pre toga proveri `voice_notes` istim pravilom kao `isFeatureEnabled` (na `open` eventu je uvek ugašeno). Telefon šalje `event_id`. Dnevni limit je 20 obrada (`voice_note_runs`).
3. Aplikacija pokaže šta je razumela. Ako izgovoreno ime liči na kontakt koji već imaš (sve izgovorene reči postoje u imenu, bez obzira na kvačice), nudi „Dodaj belešku“ na taj kontakt, pa beleška ide ispod stare. Inače „Sačuvaj kontakt“ pravi nov i otvara ga.
4. „Napiši follow-up“ napravi nacrt mejla iz beleške, kraći ili formalniji po želji. „Otvori u mejlu“ otvara poštu korisnika. Skript ništa ne šalje sam.

### Beleška sa predavanja

1. Na kartici predavanja koje je počelo „Moja beleška“, ili mikrofon na traci dok predavanje traje. Snimanje kreće odmah, do 30 sekundi, i radi sa zaključanim ekranom.
2. `voice-note` sa `mode: 'session'` i naslovom predavanja vrati sažetak i do tri stavke (`session.ts`). Model piše samo ono što je učesnik izgovorio: aplikacija nema transkript sale, pa ne sme da izmišlja šta je govornik rekao. Isti dnevni limit od 20 obrada.
3. „Sačuvaj belešku“ upisuje red u `session_notes` sa telefona (RLS, samo svoj red). Snimak se ne čuva, samo tekst.
4. Beleška se vidi u tabu Beleške, uz event, iznad beleški o ljudima. Web pravi beleške iz snimka sale za sve; kad se baze spoje, i te beleške ulaze ovde (IDEJA, „Šta dalje“).

## 7. Podizanje projekta od nule

Sve komande su iz foldera `skript-mobile`. Vrednosti tajni se ne pišu u repo.

1. **Migracije.** `npx supabase db push --remote` pošalje fajlove iz `supabase/migrations` na povezani projekat. `npx supabase migration list --remote` treba da pokaže iste brojeve u kolonama Local i Remote.
2. **Seed.** Kopiraj `scripts/.env.example` u `scripts/.env` i popuni ga. `npx tsx scripts/seed-test-users.ts` pravi dvanaest test naloga. `npx tsx scripts/seed-my-demo.ts` doda demo interesovanja, vezu, sačuvane ljude i kontakte nalogu iz `MY_EMAIL`. `npx tsx scripts/setup-showcase.ts 2026-12-10` pravi Prodigi Business Summit za snimak (tvoj nalog se ne upisuje; `--reset` briše samo tvoje podatke sa tog eventa). `npx tsx scripts/setup-more-events.ts` pravi ili osvežava tri izmišljena eventa: Dunav Fintech Forum 2026 (prošao, ti si prijavljen), Balkan Retail & Ecommerce Days 2027 (predstoji, profil je popunjen) i Vojvodina Startup Week 2027 (predstoji, nisi prijavljen; QR je `scripts/showcase/qr-vojvodina-startup-week.png`). `--reset <slug>` briše samo tvoje podatke na tom eventu. Naslovne slike se crtaju u `scripts/showcase/`, ne skidaju se.
3. **Datum eventa.** Seed stavlja evente u oktobar 2026, a aplikacija računa „uživo“, „sledeće“, podsetnike i Moj dan prema pravom datumu. Pred probu ili odbranu `npx tsx scripts/move-event.ts 2027-01-20` pomeri summit da počne tog dana. Datum je obavezan, da se ne pogreši oko ponoći. Treći argument je slug drugog eventa.
4. **Tajne funkcija.** `GEMINI_API_KEY`, `GEMINI_MODEL` (čitaju `match-attendees`, `voice-note` i `ask-event`) i `WEBHOOK_SECRET` (čita `notify-connection`).
5. **Funkcije.**
   ```bash
   npx supabase functions deploy match-attendees
   npx supabase functions deploy voice-note
   npx supabase functions deploy ask-event
   npx supabase functions deploy notify-connection --no-verify-jwt
   ```
   Poslednja nema proveru JWT-a jer je zove webhook, a tajnu nosi zaglavlje.
6. **Webhook-ovi.** U Database Webhooks dva webhook-a ka `notify-connection`, oba sa zaglavljem `x-webhook-secret`: tabela `connections` (Insert, Update) i tabela `meetings` (Insert, Update).
7. **EAS build.** Profil `preview` u `eas.json` ima `"environment": "preview"`. Za to okruženje u EAS-u podesi `EXPO_PUBLIC_SUPABASE_URL` i `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Service role i Gemini ključ ne idu u EAS.

## 8. Testovi

| Komanda | Šta proverava |
| --- | --- |
| `npm test` | Jest, 53 testa: beleške po eventu, skor kandidata, poređenje izgovorenog imena sa kontaktima, tekst za deljenje kontakata, provera mejla i lozinke, prevodi (isti ključevi u oba jezika), podsetnici i poziv na ocenu, keš bez mreže, čitanje QR koda, datumi, predstojeća predavanja |
| `npm run test:db` | 42 testa nad pravim Postgres-om (PGlite) sa svim migracijama: sastanci, privatnost, ocene i beleške sa predavanja |
| `npx deno test supabase/functions/voice-note/session_test.ts` | Deno test za čitanje odgovora modela kod beleške sa predavanja (najviše tri stavke, prazna beleška je greška). `npx deno check` za tipove funkcije. |
| `npx tsc --noEmit` | tipovi |
| `npx expo lint` | ESLint sa pravilima za Expo i React hooks: 0 grešaka. Ostaju upozorenja da ekrani resetuju stanje u efektu kad se promeni event; to radi ispravno, a prepravka je za posle odbrane (obrazloženje u `eslint.config.js`). |

Testovi baze ne mokuju pravila. `supabase/tests/db.ts` napravi bazu, primeni sve migracije i doda delove Supabase-a koje migracije očekuju (`auth.users`, `auth.uid()`, uloge `anon` i `authenticated`). `db.as(korisnik, …)` radi kao prijavljen korisnik, isto kao telefon. `privacy.test.ts` proverava:

- profil i prijavu vide samo ljudi sa istog eventa;
- mejl i telefon vidi samo vlasnik, a kontakt nastaje tek posle prihvatanja;
- zahtev ne može sam da se prihvati ni da se prepravi;
- slepo interesovanje i limit od 5;
- kod za razmenu (vlasnik i rok sa servera, jednokratan, ne sa drugog eventa);
- pre prijave se vide samo event i agenda;
- push tokene i predloge vidi samo vlasnik.

Da testovi stvarno hvataju grešku proverava se tako što se privremeno otvori jedna politika: odmah padnu.

Ručni scenariji za telefon su u `docs/TEST-SCENARIJI.md`.

## 9. Pitanja komisije

1. **Zašto ekran ne zove Supabase direktno?**
   Da se isti poziv ne ponavlja u više ekrana i da se putanja ka bazi vidi na jednom mestu, u servisu.

2. **Šta je anon ključ i zašto sme da bude u aplikaciji?**
   To je javni ključ projekta. On samo otvara vrata do API-ja. Ko šta sme da čita određuju RLS i token prijavljenog korisnika.

3. **Gde je service role ključ?**
   Samo na serveru, u Edge funkcijama. Nije u telefonu, nije u `eas.json` i nije u repou.

4. **Šta je RLS?**
   Pravilo u Postgresu koje se primenjuje na svaki red. Na primer, `contacts_own` dozvoljava rad samo ako je `owner_id` jednak `auth.uid()`.

5. **Kako znate da RLS stvarno radi?**
   `npm run test:db` pokreće pravi Postgres sa svim migracijama i radi kao različiti korisnici. Test proverava da Dejan sa drugog eventa ne vidi nikoga sa ovog, da Ceca ne vidi tuđe zahteve, da neprijavljen posetilac dobija „permission denied“. Kad se pravilo namerno olabavi, testovi padnu.

6. **Kako posle prihvatanja vidim tuđi mejl?**
   Triger u bazi, koji radi kao `security definer`, prepiše mejl u moj red u `contacts`. Ja čitam svoj kontakt, nikad tuđi `profile_private`.

7. **Ko bira ljude za predlog, Gemini ili kod?**
   Kod. `scoreCandidate` da skor i odbaci par koji se ne poklapa. Gemini samo napiše rečenicu i dve poruke za već izabrane.

8. **Šta ako Gemini ne radi?**
   Predlozi se upišu sa spremnim tekstom, na primer „Praviš softver ↔ Treba im razvojni tim“. Korisnik i dalje dobije listu.

9. **Zašto je „Zainteresovan“ slep?**
   Da odbijanje ne bude neprijatno. Druga strana vidi tvoj klik samo ako je i ona kliknula, i tada je to već veza.

10. **Može li neko da prihvati vezu umesto druge osobe?**
    Ne. Politika pušta insert samo sa statusom `pending`, a promenu statusa samo primaocu. Prihvaćena veza nastaje samo iz trigera (obostrano interesovanje) ili funkcije `swap_contact` (razmena uživo).

11. **Šta sprečava zloupotrebu koda za razmenu?**
    Rok i vlasnika postavlja baza, ne telefon. Kod važi 5 minuta i samo jednom, samo za osobu sa istog eventa, i ne deli kontakt ako je ranije bilo odbijanja.

12. **Zašto mobilna aplikacija, kad Skript postoji na webu?**
    Push kad je aplikacija zatvorena, podsetnik pred sastanak bez mreže, kalendar, imenik i snimanje sa zaključanim ekranom. To web ne radi ili radi loše. Detaljno u `docs/IDEJA.md`.

13. **Kako stiže obaveštenje?**
    Telefon upiše Expo token. Webhook na `connections` ili `meetings` pozove `notify-connection`, a ona Expo Push. Tekst je na jeziku primaoca. Isto obaveštenje triger upiše i u `notifications`, za zvonce.

14. **Šta notifikacija otvara?**
    Obaveštenje nosi `data.url`: zahteve, povezane, Moj dan ili kontakt. `listenForNotificationOpens` na dodir otvori tu rutu, i kad je aplikacija bila ugašena.

15. **Da li aplikacija radi bez interneta?**
    Agenda, sastanci i kontakti se prikazuju iz poslednjeg uspešnog učitavanja, uz napomenu da su podaci stari. Podsetnici su lokalni i stižu i bez mreže. Radnja koja traži server javi da nema interneta i ne briše listu.

16. **Zašto dva jezika i kako?**
    Konferencije u regionu imaju i strane goste. Jezik se uzima sa telefona (srpski i za hrvatski, bosanski i crnogorski), može se promeniti u profilu i čuva se na nalogu, da push stiže na istom jeziku. Test proverava da oba jezika imaju iste ključeve.

17. **Koje tabele telefon sme da menja?**
    Svoj profil i privatne podatke, svoju prijavu na event, svoja interesovanja, kodove, sačuvane ljude i predavanja, kontakte i push tokene. Veze samo kao primalac i samo status. Sastanke po pravilima trigera. Obaveštenja samo kao pročitana. `events`, `event_sessions` i `match_suggestions` samo čita.

18. **Ko vidi ocenu predavanja?**
    Samo onaj ko ju je dao, i organizator na serveru. Politika `session_ratings_own` pušta samo red gde je `user_id = auth.uid()`, a triger proverava da je ocenjivač na eventu i da je predavanje počelo. `ratings.test.ts` to proverava, i padne kad se politika olabavi.

19. **Zašto poziv na ocenu stiže sa telefona, a ne sa servera?**
    Telefon zna koja je predavanja korisnik sačuvao i kad se završavaju, pa zakaže lokalnu notifikaciju. Stiže i bez mreže, a server ne mora da prati sat svake sesije.

20. **Šta aplikacija namerno ne radi?**
    Ne snima predavanja, ne pravi event sa telefona, ne naplaćuje ulaz, ne šalje mejlove sama i ne bira par pomoću Geminija.
