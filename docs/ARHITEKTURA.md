# Arhitektura aplikacije Skript

Skript je mobilna aplikacija za učesnika na konferenciji. Jezgro su lične beleške iz predavanja, pitanja, ocene i rekap. Mreženje i glasovne beleške su dodaci po eventu. Telefon nikad ne drži tajne ključeve. U njemu su samo `EXPO_PUBLIC_SUPABASE_URL` i `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

Svaki poziv ka bazi nosi `apikey` (anon ključ) i `Authorization: Bearer` (token prijavljenog korisnika). Postgres zatim primenjuje RLS.

## 1. Slojevi

```text
Ekrani (src/app/)
    → komponente (components/)
        → servisi (lib/services/)
            → Supabase: Auth, Postgres + RLS, Edge funkcije
                → Gemini i Expo Push
        → lib/web/  ista pravila dodataka i trake kao na webu
        → telefon: notifikacije, kalendar, imenik, kamera, mikrofon, AsyncStorage
```

**Ekrani** (`src/app/`) su rute. Expo Router pravi ekran od putanje fajla. `(auth)` i `(tabs)` su grupe: zagrade se ne vide u adresi.

**Komponente** crtaju kartice, liste i tabove. Boje, slova i razmaci su u `constants/theme.ts`. Boja eventa postoji samo unutar `EventThemeProvider` u `e/[slug]/_layout.tsx`.

**Servisi** su jedino mesto odakle ekran priča sa serverom. Ekran ne sastavlja SQL.

**Supabase:**

- **Auth** drži sesiju u AsyncStorage. Ulaz na event je anonimna prijava. Nalog sa lozinkom ostaje za one koji ga već imaju.
- **Postgres** čuva evente, beleške, pitanja, ocene, rekap i, kad je dodatak uključen, mreženje. RLS je na svim tabelama.
- **Edge funkcije** rade ono što telefon ne sme. Sve koriste service role. Ključ nije u aplikaciji.

Pet funkcija:

| Funkcija | Šta radi |
| --- | --- |
| `session-summary` | `state`: da li je list spreman. `generate`: sažetak iz lista, po temi, ulozi i cilju. Transkript se ne šalje telefonu. Radi samo ako je `summaries` uključen. |
| `ask-event` | Odgovor samo iz podataka eventa i podataka prijavljenog korisnika. U kontekst ulaze gotovi listovi, ne transkript. Predlozi, sastanci i prečice Ljudi/Razmena ulaze samo kad je dodatak uključen. Dnevni limit 40 (`ask_runs`). Razgovor se ne čuva. |
| `match-attendees` | Predlozi. Odbije poziv ako `guestMatchingOn` nije ispunjen. Skor je u kodu. Gemini piše razlog i dve poruke, ili ostaje lokalni tekst. Najviše pet pokretanja dnevno (`match_runs`). |
| `voice-note` | Snimak o osobi postaje beleška i nacrt mejla. Radi samo ako je `voice_notes` uključen. Dnevni limit 20 (`voice_note_runs`). |
| `notify-connection` | Webhook na `connections` i `meetings`. Proverava `x-webhook-secret`. Push za sastanak ide samo uz `contacts`, push za zahtev i međusobni interes samo uz `matching`. `--no-verify-jwt`, jer je zove webhook. |

**Gemini** ključ (`GEMINI_API_KEY`, `GEMINI_MODEL`) čitaju `session-summary`, `ask-event`, `match-attendees` i `voice-note`.

**Expo Push.** Telefon upiše token u `push_tokens`. Slanje je `POST https://exp.host/--/api/v2/push/send`. Webhook-ovi nisu u migracijama. Uključuju se u projektu.

## 2. Dva režima i rute

### Moj Skript

Traka: Konferencije, Ljudi, Podsetnici. Skript žuta. Boja eventa samo na logu.

| Ekran | Šta prikazuje | Servisi |
| --- | --- | --- |
| `(tabs)/index` | Konferencije: svaki event, brojke, Beleške, Rekap ako je objavljen, Otvori event. Event koji traje je prvi, sa „Sada“. Prazno: „Skeniraj QR eventa“. | `listMyEventStats` |
| `moj/[slug]` | Sažeci i stare lične beleške tog eventa, po predavanju, u karticama. | `getEventBySlug`, `listEventTalkNotes` |
| `(tabs)/people` | Svi kontakti: pretraga, follow-up, deljenje. Mikrofon je gore desno. | `listContacts`, `getContactsForShare` |
| `(tabs)/reminders` | Follow-up na redu, sa „Urađeno“. Zatim sačuvana predavanja i sastanci po vremenu. Sastanci samo sa eventa gde je `contacts` uključen. | `listContacts`, `updateContact`, `getMyEvents`, `listSessions`, `listSavedSessionIds`, `listMeetings` |
| `settings` | Nalog, profil za mreženje samo ako je matching uključen, podsetnici, jezik, odjava, „Sačuvaj na mejl“. | `getMyProfile`, `updateMyProfile`, `signOut` |
| `contact/new`, `contact/[id]` | Nov kontakt, izmena, nacrt mejla, imenik, follow-up. | `contactService`, `voiceNoteService`, `deviceService` |

### Event

`e/[slug]/_layout` postavlja `currentEvent` i traku iz `guestNavTabs` (`lib/web/brandedNav.ts`).

Traka: Početna, ili Rekap kad je rekap objavljen i event prošao. Agenda ako je `qa` ili `ratings` uključen, ili je event open. Završene ako su `summaries` ili `ratings`. Ljudi samo uz `directory` i ako nije open. Kontakti samo uz `contacts` i ako nije open.

| Ekran | Šta prikazuje | Servisi |
| --- | --- | --- |
| `e/[slug]/index` | Početna, ili `RecapScreen` kad je rekap prva stranica. Zvonce i „Ovde sam“ samo uz matching ili contacts. Kartice za ljude, razmenu i follow-up po istom pravilu. | `getEventBySlug`, `loadFacts`, `askService`, `recapService` |
| `e/[slug]/agenda` | Agenda i Moj dan. Sastanci u Mom danu samo uz `contacts`. | `listSessions`, `mySessionsService`, `useMeetings` |
| `e/[slug]/finished` | Završena predavanja. Beleška ako je `summaries`, ocena ako je `ratings`. | `listSessions`, `SummaryFlow`, `ratingService` |
| `e/[slug]/people` | Predlozi, zahtevi, povezani. Prazno ako matching i directory nisu uključeni. Profil u četiri koraka prvi put, i samo uz matching. | `usePeople`, `useMeetings` |
| `e/[slug]/contacts` | Kontakti ovog eventa. Zatvoreno ako `contacts` nije uključen. Glas samo uz `voice_notes`. | `listContacts` |
| `e/[slug]/questions` | Sva pitanja eventa, ako je `qa` uključen. | `questionService` |

Kartica predavanja (`SessionSheet`): beleška (`SummaryFlow`) ako je `summaries`, pitanja dok traje ako je `qa`, ocena ako je `ratings`.

Ulaz i pomoćne rute:

| Ekran | Šta radi |
| --- | --- |
| `(auth)/start` | Bez naloga: skener i prijava za postojeći nalog. |
| `(auth)/login`, `register` | Lozinka. Ulaz na event je ne traži. |
| `scan` | QR eventa. Kod osobe dobije poruku da se skenira u razmeni. |
| `event/[slug]/welcome` | Kartica eventa, i pre prijave. |
| `event/[slug]/name` | „Kako se zoveš?“. Anonimna prijava ako nema sesije, pa `profiles` i `event_attendees`. |
| `event/[slug]/profile` | Četiri koraka za mreženje. Ne otvara se na ulazu. |
| `swap` | QR za razmenu. Zatvoreno ako `contacts` nije uključen. |
| `agenda`, `events`, `events/[slug]` | Stare adrese. Vode na nove rute. |
| `session/[id]/rate` | Ocena iz podsetnika. |
| `+native-intent.tsx` | `skript://event/…` na karticu, `https://…/e/slug` na event. |

## 3. Servisi

| Servis | Kuda ide |
| --- | --- |
| `authService` | Auth. `signInAnonymously`, `sendEmailLink` i `confirmEmailLink` vežu mejl za isti `user id`. `handle_new_user` pravi `profiles` i `profile_private`. |
| `entryService` | Ulaz: ime, anonimna sesija, `event_attendees`. |
| `eventService` | `events`, `event_attendees`, `event_sessions`. |
| `sessionService` | `event_sessions`, račun uživo i završeno (Europe/Belgrade). |
| `summaryService` | `POST /functions/v1/session-summary`. |
| `questionService` | `session_questions`, `session_question_votes`. |
| `ratingService` | `session_ratings`. |
| `recapService` | `event_recaps`, samo ako je `recap_published`. |
| `askService` | `POST /functions/v1/ask-event`. |
| `sessionNoteService`, `talkNoteService` | Čitanje `session_notes` i `session_summaries` za Moj Skript. |
| `mySessionsService` | `saved_sessions`. |
| `attendeeService` | Svoj red u `event_attendees`, uključujući `in_room`. |
| `profileService` | Profil i brojke po eventu. |
| `matchService`, `interestService`, `connectionService`, `savedService` | Predlozi, interes, veze, sačuvani ljudi. |
| `swapService` | `swap_tokens` i RPC `swap_contact`. |
| `meetingService` | `meetings`. |
| `inboxService` | `notifications`, telefon menja samo `read_at`. |
| `contactService` | `contacts`, samo `owner_id = auth.uid()`. |
| `voiceNoteService` | `POST /functions/v1/voice-note`. |
| `notificationService` | `push_tokens`. |
| `reminderService`, `agendaReminderService` | Lokalne notifikacije. |
| `deviceService` | Kalendar i imenik, kroz sistemsku formu. |

`lib/offlineCache.ts` pamti poslednji uspešan odgovor agende, sastanaka i kontakata.

`isFeatureEnabled` (`lib/web/eventFeatures.ts`): na `open` su matching, directory, contacts i voice_notes uvek ugašeni. `summaries`, `voice_notes`, `stats_public`, `applause` i `booths` su ugašeni dok se izričito ne uključe. Ostali ključevi su uključeni dok nisu `false`. Isto pravilo u bazi radi `event_feature_on`.

## 4. Baza

Migracije `001` do `017`. Dvadeset sedam tabela.

Telefon sme da čita i menja svoje redove:

| Tabela | Pravilo |
| --- | --- |
| `profiles` | Ja i ljudi sa mog eventa (`shares_event`). Menjam samo svoj. |
| `profile_private` | Samo ja (mejl, telefon, LinkedIn). |
| `events`, `event_sessions` | Svi, i pre prijave (008). Nema upisa sa telefona. `events` nosi `features`, `access_mode`, `primary_color`, `description`, `end_date`, `recap_published`. |
| `event_attendees` | Ljudi sa istog eventa. Menjam samo svoj red. |
| `interests` | Samo moji. Najviše pet otvorenih. Upis pada ako matching nije uključen. |
| `connections` | Samo veze u kojima učestvujem. Primalac menja samo status. `accepted` sa telefona ne može da se upiše. |
| `swap_tokens` | Samo svoji. Vlasnika i rok od 5 minuta postavlja baza. Upis pada ako contacts nije uključen. |
| `meetings` | Predlagač i pozvani. `guard_meeting`. Novi predlog pada ako contacts nije uključen. |
| `saved_sessions`, `saved_people`, `contacts`, `push_tokens` | Samo svoji. |
| `session_ratings` | Samo svoja ocena. Upis tek kad predavanje počne i korisnik je na eventu. |
| `session_notes` | Samo svoje. Upis i brisanje, bez izmene. Ekran ih više ne snima. |
| `session_summaries` | Samo svoje, samo čitanje. Upisuje `session-summary`. |
| `session_questions` | Čitanje na eventu. Upis dok predavanje traje i `qa` nije ugašen. Status i tekst telefon ne menja. |
| `session_question_votes` | Jedan glas po osobi (`question_id`, `user_id`). |
| `notifications` | Samo svoja. Samo `read_at`. |
| `match_suggestions` | Samo svoji predlozi. Upisuje `match-attendees`. |
| `event_recaps` | Čitanje ako sam na eventu i `recap_published`. Nema upisa sa telefona. |

Telefon nema čitanje: `session_transcripts`, `session_sheets`, `match_runs`, `voice_note_runs`, `ask_runs`, `summary_runs`. To su transkript, list i brojači limita. Pristup ima service role.

Trigeri:

- `handle_new_user` pravi profil za novi nalog, i za anonimni.
- `handle_connection_accepted` prepiše mejl i telefon u kontakt obe strane. Klijent tuđi `profile_private` ne čita.
- `match_mutual_interest` od dva „Zainteresovan“ pravi prihvaćenu vezu.
- `limit_open_interests` drži limit pet.
- `guard_interest_feature`, `stamp_swap_token`, `swap_contact`, `guard_meeting` odbijaju interes, razmenu i novi sastanak kad dodatak nije uključen.
- `guard_session_question` i `guard_question_vote` drže pitanje u toku predavanja i jedan glas.
- `guard_session_rating` i `guard_session_note` puštaju samo učesnika, tek kad predavanje počne.
- `notify_connection_change` i `notify_meeting_change` pune zvonce.

## 5. Ono što radi samo telefon

| Mogućnost | Gde |
| --- | --- |
| Push | `notificationService`, `notify-connection` |
| Follow-up u 9:00 | `reminderService` |
| 10 minuta pred predavanje i sastanak | `agendaReminderService`, `lib/reminders.ts` |
| Poziv na ocenu kad sačuvano predavanje završi | `ratingReminders` |
| Kalendar i imenik, bez čitanja | `deviceService` |
| Snimanje glasovne beleške i sa zaključanim ekranom | `components/voice/VoiceNote.tsx` |
| Poslednji podaci bez mreže | `lib/offlineCache.ts` |
| Kamera | `scan.tsx`, `swap.tsx`, `lib/skriptQr.ts` |

## 6. Glavni tokovi

### Ulazak

1. QR `skript://event/{slug}` ili link `/e/{slug}`, ili kod ukucan rukom.
2. `/event/{slug}/welcome` čita event i pre prijave.
3. „Uđi“ vodi na ime. Bez sesije `signInAnonymously`. Triger upiše profil, telefon upiše `event_attendees`, pa `/e/{slug}`.
4. Četiri koraka za mreženje nisu ovde. Otvaraju se prvi put na tabu Ljudi, i samo ako je matching uključen.
5. „Sačuvaj na mejl“ veže anonimni nalog (`updateUser` + `verifyOtp`). `user id` ostaje isti.

U Auth dashboardu, ručno, van migracije: Anonymous sign-ins, Manual linking, i captcha ili manji limit po IP-u. Posle vezivanja mejla klijent zove `refreshSession`.

### Lična beleška

1. Dodatak `summaries` je uključen, predavanje je počelo ili se završilo.
2. Tri tapa: tema, uloga, cilj. `session-summary` pročita list. Ako lista nema, sažetak se ne pravi.
3. Sažetak se upiše u `session_summaries`. Telefon ga posle čita. Transkript i list ostaju bez grant-a za `authenticated`.

### Pitanje

1. `qa` je uključen i predavanje traje po satu u Beogradu.
2. Upis u `session_questions`. Glas je red u `session_question_votes`. Drugi glas istog korisnika ne prolazi.
3. `status` (`new`, `read`, `asked`, `hidden`) menja samo SQL, ne telefon.

### Rekap

`npx tsx scripts/build-recap.ts <slug>` sklopi rekap iz gotovih listova. `--publish` postavi `recap_published`. Kad je event prošao i rekap objavljen, `e/[slug]` prikaže rekap umesto početne.

### Mreženje

Isti tokovi kao ranije (predlozi, slepi interes, QR od pet minuta, sastanak), ali samo kad `event_feature_on` kaže da je dodatak uključen. Na eventu B (`the5`, `open`) nema taba Ljudi, nema zvonca, nema „Ovde sam“, a upis interesa, tokena i sastanka baza odbija.

## 7. Podizanje projekta od nule

Komande su iz `skript-mobile`. Tajne se ne pišu u repo.

1. **Migracije.** `npx supabase db push --remote`. `npx supabase migration list --remote` treba da pokaže iste brojeve lokalno i na projektu.
2. **Auth.** U dashboardu uključiti Anonymous sign-ins i Manual linking. Uz to captcha ili manji limit po IP-u.
3. **Seed.** `scripts/.env` iz `scripts/.env.example` (service role, samo na ovoj mašini). `npx tsx scripts/seed-test-users.ts` pravi test naloge. Seed u `supabase/seed.sql` ima event A i event B, bez slika. Logo i naslovnu stavi u `scripts/data/assets/<slug>/logo.png` (ili `.svg`) i `cover.png` (ili `.svg`), pa `npx tsx scripts/upload-event-assets.ts` otpremi u Storage `event-assets` i upiše javni URL. Event bez fajla se preskače. Jedan event: `npx tsx scripts/upload-event-assets.ts <slug> <logo> [cover]`. `npx tsx scripts/move-event.ts GGGG-MM-DD` pomeri summit na dan probe. Treći argument je slug drugog eventa.
4. **Rekap.** `npx tsx scripts/build-recap.ts <slug> --publish` kad listovi predavanja postoje. Bez `--publish` red u `event_recaps` se upiše, a `recap_published` ostane kakav jeste.
5. **Tajne funkcija.** `GEMINI_API_KEY`, `GEMINI_MODEL`, `WEBHOOK_SECRET`.
6. **Funkcije.**
   ```bash
   npx supabase functions deploy session-summary
   npx supabase functions deploy ask-event
   npx supabase functions deploy match-attendees
   npx supabase functions deploy voice-note
   npx supabase functions deploy notify-connection --no-verify-jwt
   ```
7. **Webhook-ovi.** Dva poziva ka `notify-connection`, zaglavlje `x-webhook-secret`: `connections` (Insert, Update) i `meetings` (Insert, Update).
8. **EAS.** U okruženju build-a samo `EXPO_PUBLIC_SUPABASE_URL` i `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

## 8. Testovi

| Komanda | Šta proverava |
| --- | --- |
| `npm test` | Jest: dodaci, rekap, skor, prevodi, podsetnici, QR, datumi |
| `npm run test:db` | PGlite sa svim migracijama: RLS, interes, razmena, sastanci, beleške, pitanja, rekap, zabrana mreženja na open eventu |
| `npx tsc --noEmit` | tipovi aplikacije (Edge funkcije nisu u tom skupu) |
| `npx expo lint` | 0 grešaka. Upozorenja da ekran resetuje stanje u efektu ostaju i nisu kvar |

`db.as(korisnik)` radi kao telefon. Testovi padnu ako se politika olabavi.

Ručni scenariji su u `docs/TEST-SCENARIJI.md`.

## 9. Pitanja komisije

1. **Zašto ekran ne zove Supabase direktno?** Da se isti poziv ne ponavlja i da se putanja ka bazi vidi u servisu.
2. **Šta je anon ključ?** Javni ključ projekta. Ko šta sme, određuju RLS i token korisnika.
3. **Gde je service role?** U Edge funkcijama i u `scripts/.env`. Nije u telefonu, nije u EAS-u, nije u repou.
4. **Kako gost uđe bez lozinke?** `signInAnonymously`. RLS i dalje vidi `auth.uid()`. Mejl se veže kasnije za isti id.
5. **Zašto telefon ne vidi transkript?** Grant za `session_transcripts` i `session_sheets` ima samo service role. Sažetak se pravi na serveru i u `session_summaries` stiže gotov tekst.
6. **Ko bira ljude, Gemini ili kod?** Kod (`score.ts`). Gemini piše rečenicu. Ako ne odgovori, predlog ostaje sa lokalnim tekstom.
7. **Zašto na eventu B nema Ljudi?** `access_mode = 'open'` gasi matching, directory, contacts i voice_notes. Traka ih ne crta, a triger odbija upis.
8. **Kako znamo da RLS radi?** `npm run test:db` radi kao različiti korisnici na pravom Postgresu sa svim migracijama.
9. **Kako posle prihvatanja vidim tuđi mejl?** Triger `security definer` prepiše ga u moj red u `contacts`.
10. **Šta aplikacija namerno ne radi?** Ne snima salu, ne pravi event, ne šalje mejl, ne menja status pitanja i ne bira par pomoću Geminija.
