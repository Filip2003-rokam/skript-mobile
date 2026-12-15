# Dijagrami za rad

Izvor su migracije `001`–`017` i funkcije u `supabase/functions`. Slike za rad su PNG pored PlantUML izvora. Posle izmene izvora, sliku ponovo napravi iz istog `.puml` fajla.

U bazi je 27 tabela. Telefon ne čita transkript, list ni brojače limita.

| Fajl | Šta je |
| --- | --- |
| `01-slucajevi-koriscenja` | Jezgro i dodaci. Open event gasi dodatke. |
| `02-model-podataka` | Tabele i veze, uključujući beleške, pitanja i rekap. |
| `03-ulazak-na-event` | QR, kartica, ime, anonimna prijava. Profil za mreženje nije na ulazu. |
| `04-predlozi` | Čitanje predloga i `match-attendees`. |
| `05-obostrano-interesovanje` | Dva interesovanja prave vezu i kontakte. |
| `06-razmena-uzivo` | QR koji važi pet minuta. |
| `07-glasovna-beleska` | Snimak o osobi, `voice-note`, kontakt i podsetnik. |
| `08-pitaj-skript` | `ask-event`, limit 40, odgovor se ne čuva. |
| `09-notifikacije` | Zvonce iz trigera i push iz webhook-a. |
| `10-licne-beleske` | Tri tapa, list na serveru, sažetak na telefonu. |
| `11-pitanja` | Pitanje dok predavanje traje, jedan glas, status samo u SQL-u. |

Izvor za štampu je `.puml`. PNG pored `01`, `02` i `03` je stariji od izvora dok se slika ne napravi ponovo (`java -jar plantuml.jar -tpng fajl.puml`). `10` i `11` su novi izvori, bez slike.
