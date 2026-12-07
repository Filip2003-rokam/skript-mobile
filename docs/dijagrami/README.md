# Dijagrami za rad

Izvor su migracije `001`–`012` i funkcije u `supabase/functions`. Slike za rad su PNG pored PlantUML izvora. Posle izmene izvora, sliku ponovo napravi iz istog `.puml` fajla.

Plan je pominjao 14 tabela. U bazi ih je 20: jedanaest iz `001_init.sql`, pa `interests`, `voice_note_runs`, `swap_tokens`, `saved_sessions`, `meetings`, `notifications`, `session_ratings`, `session_notes` i `ask_runs`.

| Fajl | Šta je |
| --- | --- |
| `01-slucajevi-koriscenja` | Šta učesnik radi u aplikaciji |
| `02-model-podataka` | Tabele i veze |
| `03-ulazak-na-event` | QR, nalog, profil, `event_attendees` |
| `04-predlozi` | Čitanje predloga i `match-attendees` |
| `05-obostrano-interesovanje` | Dva interesovanja prave vezu i kontakte |
| `06-razmena-uzivo` | QR koji važi pet minuta |
| `07-glasovna-beleska` | Snimak, `voice-note`, kontakt i podsetnik |
| `08-pitaj-skript` | `ask-event`, limit 40, odgovor se ne čuva |
| `09-notifikacije` | Zvonce iz trigera i push iz webhook-a |
