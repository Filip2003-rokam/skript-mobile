# Ideja

## 1. Problem

Skript na webu rešava problem organizatora: sala se snima, od govora nastaje transkript, a od transkripta list predavanja. Učesnik ne treba ceo transkript. Treba mu kratka beleška za sebe: šta je čuo, u svojoj ulozi, sa onim što može da uradi posle.

Drugi deo istog problema je u sali. Pitanje do govornika ne stiže jer nema mikrofon za publiku. Ocena se zaboravi čim se izađe. Posle eventa beleške, ljudi i follow-up ostanu rasuti.

Mreženje je dodatak, ne jezgro. Na konferenciji od stotina ljudi učesnik razgovara sa desetak. Spisak imena ne kaže koga da upozna, a kontakt se deli tek kad obe strane pristanu. Organizator to uključuje samo na eventu gde mu treba. Na otvorenom eventu (`open`) tog traga nema.

## 2. Ideja

Mobilna aplikacija radi ono što učesnik radi sa telefona, na istim pravilima kao web.

1. **Lična beleška iz predavanja.** Transkript ostaje na serveru. Edge funkcija od njega pravi list, pa sažetak za jednog učesnika. Tri tapa: tema, uloga, šta želi da ponese. Telefon nikad ne dobija transkript.
2. **Pitanje bez mikrofona.** Dok predavanje traje, učesnik pošalje pitanje i da glas. Svaki glas se broji jednom. Ko je pitanje pročitao ili postavio govorniku, menja se u bazi, ne u aplikaciji.
3. **Ocena i rekap.** Ocena je privatna. Rekap posle eventa skuplja poruke predavanja i postaje prva stranica.
4. **Dodaci za mreženje, po eventu.** Predlozi, imenik, razmena QR-om, sastanci i glasovna beleška o osobi rade samo kad su uključeni. Na open eventu aplikacija ih i ne nudi, a baza upis odbija.
5. **Moj Skript posle eventa.** Arhiva u boji korisnika, ne organizatora: konferencije, ljudi i podsetnici.

## 3. Ko koristi aplikaciju

- **Učesnik** je korisnik telefona. Ulazi QR kodom, bez registracije i lozinke. Ime je dovoljno. Mejl veže kasnije ako hoće da sačuva nalog.
- **Organizator** nema ekran u ovoj aplikaciji. Event, agenda, transkript, list i rekap ulaze u bazu (seed i skripte). Na webu organizator vodi salu.

## 4. Zašto mobilna pored weba

Web je ulaz bez instalacije. Telefon radi ono što pregledač ne radi pouzdano na konferenciji:

| Šta | Web | Mobilna |
| --- | --- | --- |
| Obaveštenje kad je aplikacija zatvorena | Web push na iPhone-u traži da se sajt doda na početni ekran | Expo push |
| Podsetnik pred predavanje i sastanak | Nema pouzdanog načina | Lokalna notifikacija 10 minuta ranije, i bez mreže |
| Poziv na ocenu | Učesnik mora sam da se seti | Telefon javi kad sačuvano predavanje završi |
| Kalendar | .ics fajl | Forma kalendara telefona. Aplikacija kalendar ne čita |
| Kontakt u imenik | vCard | Forma imenika. Aplikacija imenik ne čita |
| Glasovna beleška o osobi | Prekida se kad se ekran zaključa | Snimanje nastavlja |
| Loša mreža u sali | Prazan ekran | Poslednja učitana agenda, sastanci i kontakti |
| Kamera za QR | Pregledač | Kamera u aplikaciji |

Zato aplikacija postoji pored weba. Jezgro (beleška, pitanje, ocena, rekap) je isto. Razlika je u onome što radi samo telefon.

## 5. Obim rada

**U radu:**

- dva režima, dodaci po eventu, boja eventa samo unutar eventa;
- ulaz bez forme: QR ili kod, kartica, ime, anonimna prijava;
- lične beleške iz lista, pitanja, ocene, rekap, Pitaj Skript;
- mreženje i glasovna beleška kao dodaci, uključujući zabranu u bazi kad su ugašeni;
- Moj Skript: konferencije, ljudi, podsetnici;
- RLS, trigeri i testovi baze;
- ono što radi samo telefon (tabela iznad).

**Namerno van rada:**

- snimanje sale i pravljenje transkripta (to radi web i laptop u sali);
- ekran organizatora, statistika, plaćanje i ulaznice;
- standovi i aplauz (ključevi postoje u pravilima dodataka, ekrana nema);
- Gemini ne bira ljude. Skor je pravilo u kodu. Gemini piše rečenicu i prve poruke.

Tabela `session_notes` ostaje u bazi. To su starije lične beleške (sažetak i do tri stavke). Telefon ih sme da pročita, ali ih više ne snima govorom. Nove beleške idu u `session_summaries`.

## 6. Šta dalje

Sledeći korak je jedna baza, ona sa weba. Mobilna aplikacija bi zvala iste tabele i funkcije. Anonimna prijava na telefonu odgovara guest tokenu na webu: gost uđe bez lozinke, a mejl se veže kasnije za isti identitet.

| Ovde | Na webu |
| --- | --- |
| `events` | `branded_events` |
| `event_sessions` | sesije branded eventa |
| `event_attendees` (`user_id`) | `event_attendees` (`guest_token`, pa `claim_event_attendee`) |
| `session_transcripts`, `session_sheets` | iste tabele; telefon i dalje nema čitanje |
| `session_summaries` | `guest_session_summaries` |
| `session-summary` | ista Edge funkcija: list, pa sažetak |
| `session_questions`, `session_question_votes` | iste tabele; autor je nalog, na webu token |
| `session_ratings` | `session_ratings` |
| `event_recaps` | `event_recaps` |
| `connections` | `event_connections` |
| `meetings` | `event_meetings` |
| `contacts` | kontakti učesnika na webu |
| glasovna beleška, `voice-note` | `event_voice_notes` |
| `match-attendees` | uparivanje na webu |
| `ask-event` | Pitaj Skript na webu |
| `notify-connection` | webhook za push |
| čitanje iz tabela (RLS) | `list_my_skript`, `list_my_event_notes` |

Šta ostaje samo na telefonu i posle spajanja: push, lokalni podsetnici, kalendar, imenik, snimanje u pozadini i keš bez mreže.

## 7. Izgled

Van eventa važi Skript žuta, Plus Jakarta Sans i Fredoka. Event režim (`/e/[slug]`) izgleda kao gost na webu (`connectlog.app/e/:slug`), komponenta po komponentu:

- Boja eventa (`primary_color`) je na tački ispod aktivnog taba, dugmetu „Uzmi moje beleške“, tački sale, imenima govornika i pločici govornika (`components/event/EventTheme.tsx`, isto kao `resolveGuestThemeVars` na webu).
- Vrh taba: izlaz na Moj Skript, logo, ime eventa, pilula „by Skript“ i SR | EN, sa blagim sjajem u boji eventa iza (`EventHeader`). Početna i rekap imaju naslovnu fotografiju od ivice do ivice (`EventBanner`).
- Donja traka: aktivni tab je taman i podebljan, sa malom tačkom ispod; bez pilule.
- Kartica predavanja, detalj predavanja, „Moje beleške“ i rekap prate `AgendaSessionCard`, `AgendaSessionSheet`, `BrandedSummaries` i `RecapHeadline` sa weba.

U Moj Skriptu boja eventa stoji samo na malom logu, a kartica konferencije prati `/moj` na webu (logo, ime, datum, brojevi, akcije kao podebljan tekst).
