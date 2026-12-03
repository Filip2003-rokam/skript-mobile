# Ručni test scenariji

Radi se na telefonu, sa dva naloga kad scenario traži drugu osobu. Oba naloga su na istom eventu i imaju dopunjene profile (šta nude i šta im treba). Za razmenu uživo drugi nalog može biti pregledač: u Metro terminalu pritisni `w`, prijavi se i otvori Razmeni kontakt. Poslednja kolona ostaje prazna dok se test ne odradi.

Scenariji 19 do 25 i 27 traže fizički telefon sa development build-om, jer Expo Go i emulator nemaju sve: push token, kalendar, imenik i snimanje sa zaključanim ekranom. Pravila u bazi (ko šta vidi) ne testiraju se ručno nego komandom `npm run test:db`, scenario 28.

Pre testiranja pomeri event na dan testa: `npx tsx scripts/move-event.ts GGGG-MM-DD`, sa datumom testa. Bez toga aplikacija smatra da je event prošao, pa nema „uživo“, sledećih predavanja ni podsetnika (scenariji 21, 23 i 27).

## 1. Registracija

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Otvori aplikaciju dok nisi prijavljen. 2. Pritisni „Već imaš nalog? Prijavi se“, pa „Napravi nalog“. 3. Unesi ime, novi mejl i lozinku od najmanje 8 znakova. 4. Pritisni „Napravi nalog“. | Prvi ekran je „Upoznaj prave ljude na eventu“ sa dugmetom „Skeniraj QR eventa“. Posle registracije aplikacija otvori početnu, ili napiše „Nalog je napravljen. Prijavi se.“ Posle prijave istim podacima vidi se početna sa „Nema eventa na nalogu. Skeniraj QR kod da uđeš.“ | |

## 2. Pogrešna lozinka

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Na prijavi unesi postojeći mejl i pogrešnu lozinku od najmanje 8 znakova. 2. Pritisni „Prijavi se“. | Ostaješ na prijavi. Piše „Pogrešna lozinka. Proveri mejl i lozinku pa pokušaj ponovo.“ | |

## 3. Pogrešan QR

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Prijavi se. 2. Otvori „Skeniraj“. 3. Dozvoli kameru. 4. Skeniraj QR koji nije Skript kod (na primer običan link). | Kamera ostaje otvorena. Piše „Ovo nije Skript QR kod. Skeniraj kod eventa.“ | |

## 4. Ulazak na event

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Odjavi se. 2. Na prvom ekranu pritisni „Skeniraj QR eventa“. 3. Skeniraj QR eventa ili u polje „Kod eventa“ unesi tačan kod i pritisni „Uđi“. 4. Na kartici eventa pritisni „Uđi“. 5. Napravi nov nalog. | Posle „Uđi“ otvara se nov nalog sa porukom „Još jedan korak: napravi nalog…“. Posle registracije, bez ponovnog skeniranja, vidi se naziv eventa. Ako profil za taj event još nije popunjen, otvori se četiri koraka. Ako jeste, otvori se početna tog eventa. | |

## 5. Predlozi kad Gemini ne radi

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Na serveru privremeno skloni ili pokvari `GEMINI_API_KEY`. 2. Na telefonu otvori Eventi → event → Ljudi na eventu, Predlozi. 3. Pritisni „Napravi predloge“. 4. Vrati ključ na server. | Lista se ipak pojavi. Razlog je lokalni tekst, na primer „Praviš softver ↔ Treba im razvojni tim“, a ne „Predlozi trenutno nisu dostupni“. | |

## 6. Interesovanje

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 0. Otvori karticu predloga: vide se „Traži“ i „Nudi“ te osobe. 1. Na predlogu pritisni „Zainteresovan“. 2. Otvori tab Zahtevi. 3. Drugim nalogom otvori Zahteve istog eventa. | Osoba nestane iz predloga. Piše „Na odgovor čeka 1 od 5 interesovanja.“ i dugme „Povuci“. Drugi nalog taj klik ne vidi. | |

## 7. Obostrani klik

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Drugi nalog na predlogu prvog pritisne „Zainteresovan“. 2. Oba otvore Ljude na eventu → Povezani, pa tab Ljudi. | Oba vide osobu pod Povezani. U kontaktima su mejl ili telefon. Nema kartice zahteva sa porukom. | |

## 8. Preskok, povlačenje i šesto interesovanje

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Na predlogu pritisni „Preskoči“. 2. Pritisni „Vrati“. 3. Na Zahtevima pritisni „Povuci“. 4. Ostavi pet otvorenih i klikni šesto. | Preskočena osoba nestane, pa se vrati. Povučena nestane sa Zahteva. Šesti klik napiše „Imaš već 5 otvorenih interesovanja. Povuci jedno pa pokušaj ponovo.“ | |

## 9. Razmena uživo

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Oba naloga su na istom eventu. Jedan otvori Razmeni kontakt (na telefonu ili u pregledaču) i ostavi QR na ekranu. 2. Drugi nalog na istom ekranu pritisne „Skeniraj njihov“ i skenira taj kod. 3. Isti kod, posle osvežavanja ili kad se ekran zatvori, skeniraj sa fotografije. 4. Na „Skeniraj QR“ skeniraj kod osobe. | Posle uspešnog skena piše „Kontakt je sačuvan“ i nudi se glasovna beleška ili „Kasnije“. Oba naloga vide jedan drugog u kontaktima. Mejl se ne šalje sam. Stari kod ne prolazi. Na običnom skeneru piše „Ovo je kod osobe. Otvori Razmeni kontakt na eventu.“ | |

## 10. Nov kontakt

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Otvori tab Ljudi. 2. Pored pretrage pritisni plus. 3. Unesi ime i pritisni „Sačuvaj“. | Vraća se tab Ljudi sa porukom „Sačuvano“. Kontakt je u listi, u grupi trenutnog eventa ili „Bez eventa“. | |

## 9a. Moj Skript i Beleške

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Sa nalogom koji ima kontakte i belešku otvori aplikaciju. 2. Pogledaj Moj Skript. 3. Pritisni brojku Beleške. 4. Dok event traje (pomeren na danas), vrati se na Moj Skript. | Moj Skript pokazuje brojke Ljudi, Beleške i Eventi i follow-up koji je na redu. Beleške pokazuju samo kontakte sa beleškom, grupisane po eventu. Dok event traje, na vrhu je kartica „Sada“ koja otvara taj event. | |

## 9b. Beleška sa predavanja

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Pomeri event na danas (`npx tsx scripts/move-event.ts GGGG-MM-DD`). 2. U Agendi otvori predavanje koje je počelo i pritisni „Moja beleška“. 3. Reci „Najbitnije mi je da validaciju radim pre koda. Hoću da pozovem pet kupaca ove nedelje.“ 4. Zaustavi, pa „Sačuvaj belešku“. | Snimanje počne odmah. Posle obrade vidi se sažetak i stavke „Za zapamtiti“, bez izmišljenih detalja o govorniku. Posle čuvanja otvaraju se Beleške: beleška je uz event, pod naslovom predavanja. Brojka Beleške na Moj Skript je veća za 1. | |
| 1. Dok predavanje traje, pritisni mikrofon na traci. 2. Izaberi „Predavanje: …“. 3. Ponovo mikrofon, pa „Osobu sa kojom sam pričao“. | Prvi put pita „Šta snimaš?“ i otvara belešku tog predavanja. Drugi put otvara nov kontakt. Kad ništa ne traje, mikrofon odmah snima osobu, bez pitanja. | |
| 1. U Beleškama na belešci sa predavanja pritisni „Obriši“, pa u dijalogu „Obriši“. 2. Na predavanju koje još nije počelo otvori karticu. | Beleška nestaje. Na predavanju koje nije počelo nema dugmeta „Moja beleška“. | |

## 10a. Mikrofon na traci

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Pritisni mikrofon u sredini trake. 2. Reci „Upoznao sam Anu Jović iz firme Atelje, pričali smo o dizajnu, javi joj se u petak.“ 3. Pritisni „Zaustavi“. 4. Pritisni „Sačuvaj kontakt“. | Snimanje počne odmah, bez drugog dugmeta. Posle obrade piše „Ovo sam razumeo“ sa imenom, firmom, beleškom i datumom follow-up-a. Posle čuvanja otvara se kontakt Ana Jović. | |
| 1. Ponovo pritisni mikrofon. 2. Reci „Ana Jović, dogovorile smo kafu sledeće nedelje.“ 3. Zaustavi. | Ispod rezultata piše „Možda već imaš ovu osobu“ i dugme „Dodaj belešku: Ana Jović“. Na dodir se otvara isti kontakt, a nova beleška je ispod stare. U kontaktima nema duplikata. | |

## 10b. Deljenje kontakata i osvežavanje

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Otvori tab Ljudi. 2. Pritisni ikonicu za deljenje pored plusa. 3. Izaberi Mejl ili Beleške. | Otvara se sistemski meni. Tekst počinje sa „Kontakti iz Skripta (N)“, a ispod su ime, uloga i firma, mejl i telefon, beleška i follow-up za svaki kontakt. Sa uključenim „Follow-up na redu“ dele se samo ti kontakti. | |
| 1. Drugim nalogom pritisni „Zainteresovan“ na tvojoj kartici. 2. Na svom telefonu, na Ljudima na eventu, povuci ekran nadole. | Pojavi se krug, pa nestane kad podaci stignu. Nova veza je u Povezani bez izlaska iz taba. Isto radi na Moj Skript, ekranu eventa, Agendi, Ljudima, Beleškama i Eventima. | |

## 10c. Ovde sam

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Pomeri event na danas (`npx tsx scripts/move-event.ts GGGG-MM-DD` sa današnjim datumom). 2. Otvori Eventi → event. 3. Pritisni „Ovde sam“. 4. Drugim nalogom na Ljudima pritisni dugme za nove predloge. | Prekidač se vidi samo dok event traje. Posle dodira postaje žut, a ispod piše da te drugi lakše nađu. Drugi nalog u novim predlozima vidi tvoj skor veći za 1 nego ranije, ali ne više od 10. Posle ponovnog otvaranja aplikacije prekidač je i dalje uključen. | |

## 11. Izmena kontakta

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Otvori kontakt iz liste. 2. Pritisni „Izmeni“. 3. Promeni firmu i pritisni „Sačuvaj“. | Piše „Izmenjeno“. Na kartici se vidi nova firma. | |

## 12. Brisanje kontakta

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Na otvorenom kontaktu pritisni „Obriši“. 2. U dijalogu pritisni „Obriši“. | Vraća se tab Ljudi sa porukom „Obrisano“. Kontakta nema u listi. | |

## 13. Follow-up označen kao poslat

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Napravi kontakt sa follow-up datumom u obliku DD.MM.GGGG. 2. Otvori ga. 3. Uključi „Follow-up poslat“. | Piše „Izmenjeno“. Prekidač ostaje uključen. U listi piše „Follow-up poslat“. | |

## 14. Notifikacija

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Na fizičkom telefonu prihvati dozvolu za obaveštenja i ostavi aplikaciju u pozadini. 2. Oba naloga na predlogu jedan drugog pritisnu „Zainteresovan“. 3. Dodirni obaveštenje. | Stigne „Povezali ste se“ i otvori Povezane. Razmena uživo to obaveštenje ne šalje. Emulator token često nema, pa tamo obaveštenje ne mora da stigne. | |

## 15. Rad bez interneta

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Otvori Agendu, Moj dan i tab Ljudi dok ima mreže. 2. Isključi internet (avionski režim). 3. Zatvori aplikaciju i otvori je ponovo. 4. Otvori agendu i kontakte. 5. Pokušaj da sačuvaš kontakt ili da napišeš follow-up. | Agenda, sastanci i kontakti se vide, uz traku „Nema mreže. Prikazujem sačuvano u HH:MM.“ Radnja koja traži mrežu napiše „Nema interneta. Proveri vezu i pokušaj ponovo.“ i ne briše listu. | |

## 16. Event pre prijave

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Odjavi se. 2. Pritisni „Skeniraj QR eventa“. 3. U polje „Kod eventa“ unesi `startup-revolution-ai-summit` i pritisni „Uđi“. 4. Na kartici pritisni „Uđi“. Na novom nalogu pritisni „Već imaš nalog? Prijavi se“ i prijavi se nalogom koji je već na tom eventu. | Pre prijave vidi se slika, naziv, grad i datum. Posle prijave otvara se početna tog eventa. Ako profil za event još nije popunjen, otvaraju se četiri koraka. | |

## 17. Pisani follow-up

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Otvori kontakt koji ima pisanu belešku. 2. Pritisni „Napiši follow-up“. 3. Pritisni „Kraće“, pa „Formalnije“. 4. Pritisni „Otvori u mejlu“ i ne šalji poruku. 5. Pritisni „Označi kao poslato“. 6. Na kontaktu bez beleške ponovo pritisni „Napiši follow-up“. | Pojavi se predmet i tekst. Kraće i formalnije napišu nov nacrt. Mejl aplikacija se otvori, a poruka ostane neposlata. Posle oznake piše „Označeno kao poslato. Mejl se ne šalje sam.“ i prekidač „Follow-up poslat“ je uključen. Bez beleške piše „Napiši belešku o razgovoru, pa onda follow-up.“ | |

## 18. Dva jezika

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Na telefonu podešenom na engleski otvori aplikaciju prvi put. 2. Na Moj Skript pritisni zupčanik, pa Jezik, i izaberi „Srpski“. 3. Zatvori i ponovo otvori aplikaciju. 4. Drugi nalog pošalje prvom zahtev ili predlog sastanka. | Prvo je sve na engleskom. Posle izbora tabovi su Početna, Agenda, Ljudi, Ja. Izbor ostaje i posle ponovnog pokretanja. Push za zahtev stiže na srpskom, jer je jezik sačuvan na nalogu. | |

## 19. Navigacija

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Uđi na event. 2. Prođi kroz Moj Skript, Ljudi, Beleške, Eventi. 3. U Eventima otvori event, pa Agendu i Ljude na eventu, pa strelicom nazad. 4. Pritisni okruglo dugme sa mikrofonom u sredini trake. 5. Na ekranu eventa pritisni karticu za follow-up. 6. Otvori push obaveštenje o zahtevu. | Svaki tab otvara svoj ekran, a aktivni je označen. Traka ostaje i unutar eventa. Strelica vraća na ekran eventa, pa na listu evenata. Mikrofon odmah snima. Kartica za follow-up otvara tab Ljudi, sa uključenim filterom kad ima follow-up-a na redu. Obaveštenje otvara Ljude na tom eventu, Zahtevi. | |

## 20. Sastanak

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Na Ljudima na eventu, Povezani, otvori osobu i pritisni „Predloži sastanak“. 2. Ostavi mesto prazno i pošalji. 3. Upiši vreme „11:30“ i mesto „Hol“ i pritisni „Pošalji predlog“. 4. Drugi nalog otvori zvonce na početnoj i predlog. 5. Pritisne „Prihvati“. 6. Prvi nalog pokuša da pošalje još jedan predlog istoj osobi dok prvi čeka. | Bez mesta piše „Upiši mesto.“ Posle slanja piše „Predlog je poslat.“, a kod prvog naloga stoji „Čeka potvrdu“. Drugi vidi „{ime} predlaže sastanak“. Posle prihvatanja oba vide „Sastanak zakazan“. Drugi otvoren predlog istoj osobi odbije poruka „Sa ovom osobom već imate otvoren predlog.“ | |

## 21. Moj dan

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Na Agendi otvori predavanje i pritisni „Sačuvaj u moj dan“. 2. Prebaci na „Moj dan“. 3. Na predavanju u Mom danu pritisni „Dodaj u kalendar“. | Dugme postane „U mom danu“. Moj dan prikazuje to predavanje i prihvaćeni sastanak iz scenarija 20, po vremenu. Otvara se forma kalendara telefona sa naslovom i vremenom; posle čuvanja na iPhone-u piše „Dodato u kalendar.“ | |

## 22. Zvonce

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Drugi nalog pošalje zahtev, predlog sastanka i prihvati jedan. 2. Prvi nalog otvori početnu eventa. 3. Pritisni zvonce. 4. Pritisni jedno obaveštenje. 5. Zatvori i ponovo otvori zvonce. | Na zvoncetu je broj nepročitanih. U listi su „{ime} želi da se poveže“, „{ime} predlaže sastanak“ i slično. Dodir otvara Zahteve ili Moj dan. Posle otvaranja broj nestaje. | |

## 23. Podsetnici

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. U Podešavanjima (zupčanik na Moj Skript), Podsetnici, proveri da je prekidač uključen. 2. Sačuvaj predavanje koje počinje za 15 do 20 minuta (na probnom eventu podesi vreme u bazi). 3. Isključi internet i zaključaj telefon. 4. Sačekaj. 5. Isključi prekidač Podsetnici i ponovi sa drugim predavanjem. | 10 minuta pre početka stigne „Za 10 min počinje“ sa naslovom i salom, i bez interneta. Dodir otvara Moj dan. Kad je prekidač isključen, podsetnik ne stiže. | |

## 24. Imenik telefona

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Otvori kontakt koji ima mejl ili telefon. 2. Pritisni „Sačuvaj u imenik“. 3. U sistemskoj formi pritisni Sačuvaj. 4. Otvori imenik telefona. | Otvara se forma imenika popunjena imenom, firmom, mejlom i telefonom. Kontakt je u imeniku. Aplikacija ne traži da čita ceo imenik. | |

## 25. Glasovna beleška sa zaključanim ekranom

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Pritisni mikrofon u traci i počni snimanje. 2. Zaključaj telefon i govori 15 sekundi. 3. Otključaj i zaustavi snimanje. 4. Snimi duže od 30 sekundi. | Snimak sadrži i deo izgovoren dok je ekran bio zaključan, a beleška ga prepiše. Predugačak snimak dobije „Snimak je predugačak. Snimi najviše 30 sekundi.“ | |

## 26. Ocena predavanja

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. U Agendi otvori predavanje koje još nije počelo. 2. Otvori predavanje koje je u toku ili završeno i pritisni „Oceni predavanje“. 3. Pritisni „Sačuvaj ocenu“ bez izabrane ocene. 4. Izaberi 4, upiši komentar i sačuvaj. 5. Ponovo otvori ocenu tog predavanja. | Predavanje koje nije počelo nema dugme za ocenu. Bez ocene piše „Izaberi ocenu od 1 do 5.“ Posle čuvanja piše „Hvala. Ocena je sačuvana…“. Kad se ocena ponovo otvori, izabrano je 4 i stoji isti komentar. | |

## 27. Poziv na ocenu

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. Na probnom eventu sačuvaj u Moj dan predavanje koje završava za nekoliko minuta. 2. Zatvori aplikaciju i isključi internet. 3. Sačekaj kraj predavanja. 4. Dodirni obaveštenje. | U vreme kraja stigne „Kako je bilo predavanje?“ sa naslovom predavanja, i bez interneta. Dodir otvori ocenu tog predavanja. | |

## 28. Pravila u bazi (automatski)

| Koraci | Očekivano | Stvarni rezultat |
| --- | --- | --- |
| 1. U folderu `skript-mobile` pokreni `npm run test:db`. 2. Privremeno u novoj migraciji `999_proba.sql` napiši `drop policy profiles_select on public.profiles; create policy profiles_select on public.profiles for select to authenticated using (true);`. 3. Ponovo pokreni `npm run test:db`. 4. Obriši `999_proba.sql`. | Prvo prođu svi testovi (sastanci, privatnost i ocene). Sa olabavljenom politikom padnu testovi „učesnik vidi profile i prijave samo ljudi sa svog eventa“ i „neko sa drugog eventa vidi samo sebe“. Posle brisanja fajla opet sve prolazi. | |
