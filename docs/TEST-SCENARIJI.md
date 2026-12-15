# Test scenariji

Ručna provera na telefonu. Automatski testovi su `npm test`, `npm run test:db`, `npx tsc --noEmit` i `npx expo lint`.

Dva seed eventa:

- **A** `startup-revolution-ai-summit`, `access_mode = networking`. Uključeni su summaries, qa, ratings, directory, matching, contacts i voice_notes. Boja `#4b2a8c`.
- **B** `the5`, `access_mode = open`. Uključeni su samo summaries, qa i ratings. Boja `#b94267`.

Pred probu pomeri datum ako event nije u toku ili nije prošao, kako scenarijo traži: `npx tsx scripts/move-event.ts GGGG-MM-DD`. Treći argument je slug drugog eventa.

Ulaz na oba eventa je isti: QR ili kod, kartica, „Kako se zoveš?“, pa početna. Nema registracije ni četiri koraka na ulazu.

## 1. Ulaz

| Koraci | Očekivano |
| --- | --- |
| Nov telefon, skeniraj QR eventa A. | Kartica eventa, pa ime. Posle imena si na početnoj eventa A. Nema forme za mejl i lozinku. |
| U Podešavanjima „Sačuvaj na mejl“, unesi kod iz mejla. | Isti nalog. Kontakti i beleške ostaju. |
| Skeniraj QR eventa B. | Isti ulaz u dva ekrana. Početna B nema zvonce ni „Ovde sam“. |

## 2. Jezgro na eventu A i na eventu B

Ovo radi na oba, jer su summaries, qa i ratings uključeni.

| Dodatak | Koraci | Očekivano |
| --- | --- | --- |
| Lične beleške | Otvori predavanje koje je počelo. Tri tapa: tema, uloga, cilj. | Sažetak i stavke. Nema transkripta na ekranu. Isto na B. |
| Pitanja | Dok predavanje traje, pošalji pitanje. Drugim nalogom daj glas. Isti nalog glasa još jednom. | Pitanje se vidi. Broj glasova poraste za jedan. Drugi glas se ne broji. |
| Pitanja van termina | Predavanje koje je završeno ili nije počelo. | Polje za novo pitanje nije tu. |
| Ocena | Na završenom predavanju oceni 1 do 5. | Ocena ostaje. Drugi nalog je ne vidi u svom ekranu. |
| Pitaj Skript | Na početnoj postavi pitanje o agendi. | Kratak odgovor iz podataka eventa. Na B odgovor ne nudi Ljude ni razmenu. |
| Rekap | Na eventu koji je prošao i ima objavljen rekap, otvori početnu. | Prvi tab je Rekap: poruke i predavanja. Beleška na predavanju i dalje ide u tri tapa. |

Rekap se pravi sa `npx tsx scripts/build-recap.ts <slug>` kad listovi postoje. Bez objave početna ostaje obična.

## 3. Dodaci samo na eventu A

| Dodatak | Koraci | Očekivano |
| --- | --- | --- |
| directory | Pogledaj traku. | Tab Ljudi postoji. |
| matching | Prvi put otvori Ljude. | Četiri koraka profila, ako profil nije popunjen. Zatim predlozi. „Zainteresovan“ druga strana ne vidi dok i ona ne klikne. |
| matching | Na početnoj, dok event traje. | Ima „Ovde sam“ i zvonce. |
| contacts | Otvori Razmenu. Jedan pokaže QR, drugi skenira u roku od pet minuta. | Oba imaju kontakt. Kod posle toga ne radi. |
| contacts | Na povezanoj osobi predloži sastanak. Drugi prihvati. | Sastanak je u Mom danu. Podsetnik je 10 minuta ranije. |
| voice_notes | Na Ljudima ili Kontaktima pritisni mikrofon. Reci ime i o čemu ste pričali, do 30 sekundi. | Kartica onoga što je razumljeno, pa kontakt i nacrt mejla. Mejl se ne šalje sam. |
| Boja | Uporedi tab i glavno dugme sa Moj Skriptom. | U eventu A važi ljubičasta eventa. Moj Skript ostaje žut. |

## 4. Event B nema mreženje

| Koraci | Očekivano |
| --- | --- |
| Otvori početnu, traku i Podešavanja. | Nema zvonca, nema „Ovde sam“, nema taba Ljudi ni Kontakti, nema kartica za ljude, razmenu i follow-up. Nema bloka za mreženje u podešavanjima. |
| Otvori razmenu direktno. | Poruka da dodatak nije uključen. |
| Agenda, pitanja, ocena, beleška. | Rade, kao u delu 2. Boja eventa je ružičasta B, samo unutar eventa. |

Baza isti upis odbija: interes, token za razmenu i novi sastanak. To pokriva `npm run test:db` (`networking.test.ts`).

## 5. Moj Skript

| Koraci | Očekivano |
| --- | --- |
| Posle ulaska na A i B otvori Konferencije. | Oba eventa, sa logom, datumima i brojkama. Kartica nije obojena bojom eventa. Boja je samo na logu ako slike nema. |
| Event koji traje (datum pomeren na danas). | Taj event je prvi, sa oznakom Sada. |
| Beleške na eventu koji ima sažetak. | Kartice po predavanju, u Skript bojama. |
| Rekap na eventu gde je objavljen. | Dugme Rekap otvara event, a početna je rekap. |
| Ljudi. | Pretraga, filter follow-up, deljenje, mikrofon gore desno. Na kontaktu nacrt mejla i upis u imenik. |
| Podsetnici. | Follow-up na redu ima Urađeno. Sačuvana predavanja i sastanci idu po vremenu. Sastanak sa B se ne nudi. |
| Nalog bez ijednog eventa. | „Skeniraj QR eventa“ i dugme koje otvara skener. |

## 6. Samo telefon

| Koraci | Očekivano |
| --- | --- |
| Sačuvaj predavanje koje počinje za 15 do 20 minuta. Podsetnici u Podešavanjima su uključeni. Zaključaj telefon. | Oko 10 minuta pre početka stiže obaveštenje, i bez mreže. |
| Isključi internet posle što se agenda učitala. | Agenda, sastanci i kontakti ostaju, uz napomenu da su podaci stari. |
| Na kontaktu „Sačuvaj u imenik“ i na predavanju dodaj u kalendar. | Sistemska forma, popunjena. Aplikacija ne čita imenik ni kalendar. |
