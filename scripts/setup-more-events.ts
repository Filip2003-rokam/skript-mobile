// Tri izmišljena eventa za snimak. Prodigi se ne dira.
// npx tsx scripts/setup-more-events.ts
// npx tsx scripts/setup-more-events.ts --reset dunav-fintech-forum
// Bez argumenata pravi ili osvežava sva tri (po slug-u, može više puta).
// --reset <slug> osveži taj event i obriše samo tvoje podatke na njemu, pa ih ne upisuje ponovo.
// Vojvodina Startup Week nikad ne upisuje tvoj nalog, da ulazak ide preko QR koda.
// Slike se crtaju u scripts/showcase/, ne skidaju se. Service role ostaje u scripts/.env.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import { adminClient, ensureEventMediaBucket, resetMyEventData, resetMySessionExtras, uploadShowcase, usersByEmail } from './lib/admin.ts';
import { writeCover } from './lib/cover.ts';
import { loadEnv, scriptsDir } from './lib/env.ts';

const require = createRequire(import.meta.url);
const QRCode = require('qrcode') as {
  toFile: (file: string, text: string, options?: { width?: number; margin?: number; color?: { dark: string; light: string } }) => Promise<void>;
};

const sourceSlug = 'startup-revolution-ai-summit';
const prodigiSlug = 'prodigi-business-summit';

type Talk = { title: string; room: string; day: number; start: string; minutes: number; speakers: string[] };

type DemoEvent = {
  slug: string;
  name: string;
  city: string;
  startsOn: string;
  days: number;
  rooms: string[];
  color: string;
  gradientTo: string;
  accessMode: 'networking' | 'open';
  features: Record<string, boolean>;
  talks: Talk[];
  /** Ti si prijavljen i skripta puni tvoje podatke. Vojvodina ostaje prazna zbog QR ulaska. */
  mine: boolean;
};

const dunavTalks: Talk[] = [
  { title: 'Kako izgleda instant plaćanje za malu firmu', room: 'Sala Dunav', day: 1, start: '09:30', minutes: 40, speakers: ['Milena Ristić'] },
  { title: 'Otvoreno bankarstvo bez žargona', room: 'Sala Dunav', day: 1, start: '10:20', minutes: 40, speakers: ['Aleksa Vuković'] },
  { title: 'AI u banci: šta sme da odluči, a šta ne', room: 'Sala Dunav', day: 1, start: '11:15', minutes: 45, speakers: ['Ivana Šćepanović'] },
  { title: 'Regulativa koja stiže 2027.', room: 'Sala Dunav', day: 1, start: '13:30', minutes: 40, speakers: ['Pavle Janković'] },
  { title: 'Račun u tri koraka, iz ugla filijale', room: 'Sala Tisa', day: 1, start: '10:00', minutes: 35, speakers: ['Teodora Lazić'] },
  { title: 'Prevare u plaćanju i kako ih tim uhvati', room: 'Sala Tisa', day: 1, start: '11:00', minutes: 40, speakers: ['Nenad Kostić'] },
  { title: 'Banka i fintech za istim stolom', room: 'Sala Dunav', day: 1, start: '14:30', minutes: 50, speakers: ['Milena Ristić', 'Aleksa Vuković'] },
];

const balkanTalks: Talk[] = [
  { title: 'Kasa koja pamti korpu, ne karticu', room: 'Hala', day: 1, start: '09:30', minutes: 40, speakers: ['Una Perić'] },
  { title: 'Dostava istog dana bez sopstvenog magacina', room: 'Hala', day: 1, start: '10:20', minutes: 40, speakers: ['Relja Matić'] },
  { title: 'Povrat robe koji ne jede maržu', room: 'Hala', day: 1, start: '11:15', minutes: 35, speakers: ['Hana Delić'] },
  { title: 'Fotografija proizvoda sa telefona', room: 'Atelje', day: 1, start: '13:00', minutes: 35, speakers: ['Sara Ilić'] },
  { title: 'Popust koji kupac stvarno vidi', room: 'Atelje', day: 1, start: '14:00', minutes: 35, speakers: ['Viktor Nedić'] },
  { title: 'Radnja i sajt kao jedna zaliha', room: 'Hala', day: 1, start: '15:10', minutes: 45, speakers: ['Una Perić', 'Relja Matić'] },
  { title: 'Marketplace ili sopstvena radnja', room: 'Hala', day: 2, start: '09:30', minutes: 40, speakers: ['Mina Obradović'] },
  { title: 'Sezona, lager i šta naručiti u martu', room: 'Hala', day: 2, start: '10:30', minutes: 40, speakers: ['Boris Knežević'] },
  { title: 'Mejl posle kupovine, bez spama', room: 'Atelje', day: 2, start: '11:30', minutes: 35, speakers: ['Jelena Vučić'] },
  { title: 'Plaćanje na rate u maloj radnji', room: 'Hala', day: 2, start: '13:30', minutes: 40, speakers: ['Ognjen Pavlović'] },
  { title: 'Kako izgleda dan u radnji posle sajma', room: 'Hala', day: 2, start: '14:30', minutes: 40, speakers: ['Hana Delić'] },
];

const vojvodinaTalks: Talk[] = [
  { title: 'Prvi razgovor sa kupcem koji još nije kupac', room: 'Scena', day: 1, start: '10:00', minutes: 40, speakers: ['Luka Berić'] },
  { title: 'Šta reći kad pitaju za cenu', room: 'Scena', day: 1, start: '11:00', minutes: 35, speakers: ['Nađa Stojanov'] },
  { title: 'Ugovor na dve strane, ne na dvadeset', room: 'Radionica', day: 1, start: '13:30', minutes: 45, speakers: ['Filip Adamović'] },
  { title: 'Tim od troje i ko šta radi do leta', room: 'Scena', day: 2, start: '10:00', minutes: 40, speakers: ['Maša Kolar'] },
  { title: 'Demo koji staje u deset minuta', room: 'Radionica', day: 2, start: '11:15', minutes: 40, speakers: ['Vuk Radovanović'] },
  { title: 'Gde stati sa idejom i krenuti sa računom', room: 'Scena', day: 2, start: '14:00', minutes: 40, speakers: ['Luka Berić'] },
  { title: 'Prvi krug bez pozorišta', room: 'Scena', day: 3, start: '10:00', minutes: 45, speakers: ['Irina Bajić'] },
  { title: 'Mentori pitaju, vi odgovarate', room: 'Radionica', day: 3, start: '11:30', minutes: 50, speakers: ['Nađa Stojanov', 'Filip Adamović'] },
  { title: 'Šta nosite kući u ponedeljak', room: 'Scena', day: 3, start: '14:00', minutes: 30, speakers: ['Maša Kolar'] },
];

const events: DemoEvent[] = [
  {
    slug: 'dunav-fintech-forum',
    name: 'Dunav Fintech Forum 2026',
    city: 'Novi Sad',
    startsOn: '2026-10-15',
    days: 1,
    rooms: ['Sala Dunav', 'Sala Tisa'],
    color: '#0B3D5C',
    gradientTo: '#1A7A8C',
    accessMode: 'networking' as const,
    features: { summaries: true, qa: true, ratings: true, directory: true, matching: true, contacts: true, voice_notes: true },
    talks: dunavTalks,
    mine: true,
  },
  {
    slug: 'balkan-retail-days',
    name: 'Balkan Retail & Ecommerce Days 2027',
    city: 'Beograd',
    startsOn: '2027-02-18',
    days: 2,
    rooms: ['Hala', 'Atelje'],
    color: '#8C2F1B',
    gradientTo: '#E08A45',
    accessMode: 'open' as const,
    features: { summaries: true, qa: true, ratings: true },
    talks: balkanTalks,
    mine: true,
  },
  {
    slug: 'vojvodina-startup-week',
    name: 'Vojvodina Startup Week 2027',
    city: 'Novi Sad',
    startsOn: '2027-04-14',
    days: 3,
    rooms: ['Scena', 'Radionica'],
    color: '#1B4D32',
    gradientTo: '#3E8F62',
    accessMode: 'networking' as const,
    features: { summaries: true, qa: true, ratings: true, directory: true, matching: true, contacts: true, voice_notes: true },
    talks: vojvodinaTalks,
    mine: false,
  },
];

const balkanSaved = ['Dostava istog dana bez sopstvenog magacina', 'Marketplace ili sopstvena radnja'];

type ManualContact = {
  fullName: string;
  jobTitle: string;
  company: string;
  email: string;
  phone: string;
  note: string | null;
  followUpDate: string | null;
  followUpDone: boolean;
  followUpDraft: string | null;
};

type MineProfile = { why: string[]; role: string; company: string; offers: string[]; needs: string[] };

const fallbackProfile: MineProfile = {
  why: ['Find partners', 'Learn'],
  role: 'Product',
  company: 'Polje',
  offers: ['Software development'],
  needs: ['Partners', 'Clients'],
};

function belgradeIso(offsetDays: number): string {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + offsetDays)).toISOString().slice(0, 10);
}

function workingDaysAfter(iso: string, days: number): string {
  const [year, month, date] = iso.split('-').map(Number);
  const cursor = new Date(Date.UTC(year, month - 1, date));
  let left = days;
  while (left > 0) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) left -= 1;
  }
  return cursor.toISOString().slice(0, 10);
}

function voiceNote(summary: string, items: string[], topic: string): string {
  return [summary, '', ...items.map((item) => `• ${item}`), '', `Tema: ${topic}`].join('\n');
}

function mailDraft(subject: string, body: string): string {
  return `Predmet: ${subject}\n\n${body}`;
}

function dunavContacts(today: string): ManualContact[] {
  const later = workingDaysAfter(today, 3);
  return [
    {
      fullName: 'Jovana Belić',
      jobTitle: 'Rukovodilac plaćanja',
      company: 'Obala Pay',
      email: 'jovana.belic@obala-pay.example',
      phone: '+381 64 220 118',
      note: voiceNote(
        'Pričali smo posle predavanja o instant plaćanju. Jovana hoće da vidi sandbox pre nego što njihova firma pusti pravo plaćanje.',
        ['Poslati primer zahteva i rokove sandboxa.', 'Ona proverava sa timom za usklađenost.', 'Javiti se kad prođu njihov interni sastanak.'],
        'Instant plaćanja',
      ),
      followUpDate: later,
      followUpDone: false,
      followUpDraft: mailDraft(
        'Sandbox za instant plaćanje',
        'Jovana, hvala na razgovoru na Dunav Fintech Forumu. Šaljem primer zahteva za sandbox, kao što smo se dogovorili. Javi kad tim za usklađenost prođe kroz to, pa nastavljamo.',
      ),
    },
    {
      fullName: 'Stefan Novak',
      jobTitle: 'Savetnik za usklađenost',
      company: 'Tisa Clearing',
      email: 'stefan.novak@tisa-clearing.example',
      phone: '+381 63 441 902',
      note: voiceNote(
        'Stefan je objašnjavao šta od otvorenog bankarstva sme da izađe iz banke, a šta ostaje unutra. Nije obećao uvod, samo da pogleda naš opis.',
        ['Poslati kratak opis šta bismo čitali iz naloga.', 'Ne pominjati brojke kojih nije bilo u razgovoru.', 'Sačekati njegov odgovor pre novog poziva.'],
        'Otvoreno bankarstvo',
      ),
      followUpDate: later,
      followUpDone: false,
      followUpDraft: mailDraft(
        'Opis pristupa nalogu',
        'Stefane, hvala na razgovoru na forumu. U prilogu je kratak opis šta bismo čitali iz naloga, bez ičega što nismo stigli da pomenemo. Pogledaj kad stigneš.',
      ),
    },
    {
      fullName: 'Lara Simić',
      jobTitle: 'Partnerstva',
      company: 'Reka kartica',
      email: 'lara.simic@reka-kartica.example',
      phone: '+381 65 118 440',
      note: 'Posle panela smo se dogovorili da joj pošaljem tri rečenice o tome kome ovo služi. Mejl je otvoren i označen kao poslat.',
      followUpDate: '2026-10-20',
      followUpDone: true,
      followUpDraft: mailDraft(
        'Tri rečenice posle panela',
        'Lara, hvala na razgovoru na Dunav Fintech Forumu. Ukratko: pomažemo maloj firmi da vidi plaćanje bez šaltera, u okviru onoga što regulativa već dozvoljava. Ako ti treba još nešto, tu sam.',
      ),
    },
    {
      fullName: 'Miloš Katić',
      jobTitle: 'Osnivač',
      company: 'Sava Ledger',
      email: 'milos.katic@sava-ledger.example',
      phone: '+381 60 772 315',
      note: 'Razmenili smo kontakte u pauzi. Rekao je da se javim čim se vratim sa puta, oko evidencije plaćanja za male timove.',
      followUpDate: belgradeIso(-1),
      followUpDone: false,
      followUpDraft: null,
    },
  ];
}

function resetSlugFromArgs(): string | null {
  const index = process.argv.indexOf('--reset');
  if (index < 0) return null;
  const slug = process.argv[index + 1];
  const known = events.map((event) => event.slug).join(', ');
  if (!slug || slug.startsWith('--') || !events.some((event) => event.slug === slug)) {
    throw new Error(`Napiši slug uz --reset. Jedan od: ${known}`);
  }
  return slug;
}

async function replaceTalks(supabase: SupabaseClient, eventId: string, talks: Talk[]): Promise<Map<string, string>> {
  const { error: deleteError } = await supabase.from('event_sessions').delete().eq('event_id', eventId);
  if (deleteError) throw new Error(deleteError.message);
  const rows = talks.map((talk) => ({
    event_id: eventId,
    title: talk.title,
    room: talk.room,
    day: talk.day,
    start_time: talk.start,
    duration_min: talk.minutes,
    speakers: talk.speakers,
  }));
  const { data, error } = await supabase.from('event_sessions').insert(rows).select('id, title');
  if (error) throw new Error(error.message);
  const byTitle = new Map<string, string>();
  for (const row of data ?? []) byTitle.set(row.title as string, row.id as string);
  if (byTitle.size !== talks.length) throw new Error('Predavanja nisu sva upisana.');
  return byTitle;
}

async function profileForMe(supabase: SupabaseClient, me: string): Promise<MineProfile> {
  const { data, error } = await supabase.from('event_attendees').select('why, role, company, offers, needs').eq('user_id', me);
  if (error) throw new Error(error.message);
  const filled = (data ?? []).find(
    (row) =>
      Array.isArray(row.why) &&
      row.why.length > 0 &&
      row.role &&
      row.company &&
      ((row.offers?.length ?? 0) > 0 || (row.needs?.length ?? 0) > 0),
  );
  if (!filled?.role || !filled.company) return fallbackProfile;
  return { why: filled.why, role: filled.role, company: filled.company, offers: filled.offers ?? [], needs: filled.needs ?? [] };
}

async function upsertMe(supabase: SupabaseClient, eventId: string, me: string, profile: MineProfile): Promise<void> {
  const { error } = await supabase.from('event_attendees').upsert(
    { event_id: eventId, user_id: me, why: profile.why, role: profile.role, company: profile.company, offers: profile.offers, needs: profile.needs, in_room: false },
    { onConflict: 'event_id,user_id' },
  );
  if (error) throw new Error(error.message);
}

async function copyTestAttendees(supabase: SupabaseClient, sourceId: string, targetId: string, users: Map<string, string>, me: string): Promise<number> {
  const testIds = new Set(
    [...users.entries()].filter(([email]) => /^test-[a-z]+@skript\.test$/.test(email) && users.get(email) !== me).map(([, id]) => id),
  );
  const { data, error } = await supabase.from('event_attendees').select('user_id, why, role, company, offers, needs, in_room').eq('event_id', sourceId);
  if (error) throw new Error(error.message);
  const guests = (data ?? []).filter((row) => testIds.has(row.user_id)).map((row) => ({ ...row, event_id: targetId }));
  if (guests.length < 12 || guests.length > 15) {
    throw new Error(`Test učesnika za prepis je ${guests.length}, a treba ih 12 do 15. Pokreni npx tsx scripts/seed-test-users.ts.`);
  }
  const { error: upsertError } = await supabase.from('event_attendees').upsert(guests, { onConflict: 'event_id,user_id' });
  if (upsertError) throw new Error(upsertError.message);
  return guests.length;
}

async function upsertContact(supabase: SupabaseClient, eventId: string, me: string, person: ManualContact): Promise<void> {
  const { data: existing, error: readError } = await supabase.from('contacts').select('id').eq('owner_id', me).eq('event_id', eventId).eq('email', person.email);
  if (readError) throw new Error(readError.message);
  const [keep, ...extra] = existing ?? [];
  if (extra.length > 0) {
    const { error } = await supabase.from('contacts').delete().in('id', extra.map((row) => row.id as string));
    if (error) throw new Error(error.message);
  }
  const row = {
    owner_id: me,
    contact_user_id: null,
    event_id: eventId,
    full_name: person.fullName,
    job_title: person.jobTitle,
    company: person.company,
    email: person.email,
    phone: person.phone,
    note: person.note,
    follow_up_date: person.followUpDate,
    follow_up_done: person.followUpDone,
    follow_up_draft: person.followUpDraft,
  };
  if (keep) {
    const { error } = await supabase.from('contacts').update(row).eq('id', keep.id);
    if (error) throw new Error(error.message);
    return;
  }
  const { error } = await supabase.from('contacts').insert(row);
  if (error) throw new Error(error.message);
}

async function sessionNotes(supabase: SupabaseClient, me: string, byTitle: Map<string, string>): Promise<void> {
  const notes = [
    {
      title: 'Otvoreno bankarstvo bez žargona',
      summary: 'Aleksa je razdvojio šta korisnik vidi od onoga što banka ne pušta napolje. Sebe sam podsetio da ne obećavam tuđi podatak.',
      takeaways: ['Pitati šta sme da izađe iz banke pre nego što se crta ekran.', 'Sandbox nije isto što i pravi nalog.', 'Ne zvati to otvorenim ako je i dalje zatvoren ugovor.'],
      transcript: 'Hoću da zapamtim: ne obećavati tuđi podatak. Sandbox nije pravi nalog. Pitati šta sme da izađe iz banke.',
    },
    {
      title: 'AI u banci: šta sme da odluči, a šta ne',
      summary: 'Ivana je rekla da model sme da predloži, a čovek da odluči kad je u pitanju novac klijenta. To mi je bilo najbitnije.',
      takeaways: ['Predlog nije odluka.', 'Zapisati ko potvrđuje isplatu.', 'Ne stavljati model tamo gde nema čoveka u petlji.'],
      transcript: 'Bitno mi je da model predlaže, a čovek odlučuje kad je novac klijenta. Zapisati ko potvrđuje.',
    },
  ];
  const rows = notes.map((note) => {
    const sessionId = byTitle.get(note.title);
    if (!sessionId) throw new Error(`Nema predavanja „${note.title}“.`);
    return { user_id: me, session_id: sessionId, summary: note.summary, takeaways: note.takeaways, transcript: note.transcript };
  });
  const { error } = await supabase.from('session_notes').insert(rows);
  if (error) throw new Error(error.message);
}

async function rateTalk(supabase: SupabaseClient, me: string, byTitle: Map<string, string>): Promise<void> {
  const sessionId = byTitle.get('Regulativa koja stiže 2027.');
  if (!sessionId) throw new Error('Nema predavanja za ocenu.');
  const { error } = await supabase.from('session_ratings').upsert(
    { user_id: me, session_id: sessionId, stars: 4, comment: 'Jasno šta stiže sledeće godine, bez strašenja. Falio mi je jedan konkretan primer iz filijale.' },
    { onConflict: 'user_id,session_id' },
  );
  if (error) throw new Error(error.message);
}

async function saveTalks(supabase: SupabaseClient, me: string, byTitle: Map<string, string>, titles: string[]): Promise<void> {
  const rows = titles.map((title) => {
    const sessionId = byTitle.get(title);
    if (!sessionId) throw new Error(`Nema predavanja „${title}“ za Moj dan.`);
    return { user_id: me, session_id: sessionId };
  });
  const { error } = await supabase.from('saved_sessions').upsert(rows, { onConflict: 'user_id,session_id' });
  if (error) throw new Error(error.message);
}

async function ensureMeeting(supabase: SupabaseClient, eventId: string, me: string, inviteeId: string): Promise<void> {
  const { data, error } = await supabase
    .from('meetings')
    .select('id, status')
    .eq('event_id', eventId)
    .or(`and(proposer_id.eq.${me},invitee_id.eq.${inviteeId}),and(proposer_id.eq.${inviteeId},invitee_id.eq.${me})`);
  if (error) throw new Error(error.message);
  const accepted = (data ?? []).find((row) => row.status === 'accepted');
  if (accepted) return;
  const pending = (data ?? []).find((row) => row.status === 'pending');
  if (pending) {
    const { error: acceptError } = await supabase.from('meetings').update({ status: 'accepted' }).eq('id', pending.id);
    if (acceptError) throw new Error(acceptError.message);
    return;
  }
  const { data: created, error: insertError } = await supabase
    .from('meetings')
    .insert({ event_id: eventId, proposer_id: me, invitee_id: inviteeId, day: 1, start_time: '12:15', place: 'Kafe pored hale' })
    .select('id')
    .single();
  if (insertError || !created) throw new Error(insertError?.message ?? 'Sastanak nije upisan.');
  const { error: acceptError } = await supabase.from('meetings').update({ status: 'accepted' }).eq('id', created.id);
  if (acceptError) throw new Error(acceptError.message);
}

async function fillDunav(supabase: SupabaseClient, eventId: string, me: string, byTitle: Map<string, string>, profile: MineProfile): Promise<void> {
  await upsertMe(supabase, eventId, me, profile);
  for (const person of dunavContacts(belgradeIso(0))) await upsertContact(supabase, eventId, me, person);
  await sessionNotes(supabase, me, byTitle);
  await rateTalk(supabase, me, byTitle);
}

async function fillBalkan(
  supabase: SupabaseClient,
  eventId: string,
  me: string,
  byTitle: Map<string, string>,
  profile: MineProfile,
  users: Map<string, string>,
  sourceId: string,
): Promise<number> {
  const guests = await copyTestAttendees(supabase, sourceId, eventId, users, me);
  await upsertMe(supabase, eventId, me, profile);
  await saveTalks(supabase, me, byTitle, balkanSaved);
  const invitee = users.get('test-ana@skript.test');
  if (!invitee) throw new Error('Nema naloga test-ana@skript.test za sastanak.');
  await ensureMeeting(supabase, eventId, me, invitee);
  return guests;
}

async function verify(supabase: SupabaseClient, me: string): Promise<void> {
  const today = belgradeIso(0);
  const slugs = events.map((event) => event.slug);
  const { data: rows, error } = await supabase.from('events').select('id, slug, name, color').in('slug', [...slugs, prodigiSlug]);
  if (error) throw new Error(error.message);
  const bySlug = new Map((rows ?? []).map((row) => [row.slug as string, row]));
  const prodigi = bySlug.get(prodigiSlug);
  if (!prodigi || prodigi.color !== '#4b2a8c') throw new Error('Prodigi je promenjen. Ova skripta ne sme da ga dira.');

  for (const event of events) {
    const row = bySlug.get(event.slug);
    if (!row) throw new Error(`Nema eventa ${event.slug}.`);
    const { count, error: sessionError } = await supabase.from('event_sessions').select('id', { count: 'exact', head: true }).eq('event_id', row.id);
    if (sessionError) throw new Error(sessionError.message);
    if (count !== event.talks.length) throw new Error(`${event.name}: ${count} predavanja, očekivano ${event.talks.length}.`);
  }

  const dunav = bySlug.get('dunav-fintech-forum');
  const balkan = bySlug.get('balkan-retail-days');
  const vojvodina = bySlug.get('vojvodina-startup-week');
  if (!dunav || !balkan || !vojvodina) throw new Error('Neki od tri eventa nedostaje.');

  const { data: mine, error: mineError } = await supabase.from('event_attendees').select('event_id, why, role, company, offers, needs').eq('user_id', me).in('event_id', [dunav.id, balkan.id, vojvodina.id]);
  if (mineError) throw new Error(mineError.message);
  const joined = new Set((mine ?? []).map((row) => row.event_id as string));
  if (!joined.has(dunav.id) || !joined.has(balkan.id)) throw new Error('Nisi prijavljen na Dunav ili Balkan Retail.');
  if (joined.has(vojvodina.id)) throw new Error('Prijavljen si na Vojvodina Startup Week. QR ulazak onda ne radi.');
  const balkanProfile = (mine ?? []).find((row) => row.event_id === balkan.id);
  if (!balkanProfile?.why?.length || !balkanProfile.role || !balkanProfile.company || ((balkanProfile.offers?.length ?? 0) === 0 && (balkanProfile.needs?.length ?? 0) === 0)) {
    throw new Error('Profil za Balkan Retail nije popunjen.');
  }

  const { data: contacts, error: contactError } = await supabase.from('contacts').select('id, note, follow_up_date, follow_up_done, follow_up_draft').eq('owner_id', me).eq('event_id', dunav.id);
  if (contactError) throw new Error(contactError.message);
  const list = contacts ?? [];
  if (list.length !== 4) throw new Error(`Na Dunavu je ${list.length} tvojih kontakata, očekivano 4.`);
  const voice = list.filter((row) => typeof row.note === 'string' && row.note.includes('Tema:'));
  if (voice.length < 2) throw new Error('Glasovne beleške na Dunavu nisu upisane.');
  if (!list.some((row) => row.follow_up_done && row.follow_up_draft)) throw new Error('Nema kontakta sa poslatim follow-up mejlom.');
  if (!list.some((row) => !row.follow_up_done && row.follow_up_date && row.follow_up_date <= today)) throw new Error('Nema follow-up-a koji je na redu.');

  const { count: notes, error: notesError } = await supabase.from('session_notes').select('id', { count: 'exact', head: true }).eq('user_id', me).eq('event_id', dunav.id);
  if (notesError) throw new Error(notesError.message);
  if (notes !== 2) throw new Error(`Beleški sa predavanja: ${notes}, očekivano 2.`);

  const { data: dunavSessions, error: dunavSessionError } = await supabase.from('event_sessions').select('id').eq('event_id', dunav.id);
  if (dunavSessionError) throw new Error(dunavSessionError.message);
  const dunavIds = (dunavSessions ?? []).map((row) => row.id as string);
  const { count: ratings, error: ratingError } = await supabase.from('session_ratings').select('session_id', { count: 'exact', head: true }).eq('user_id', me).in('session_id', dunavIds);
  if (ratingError) throw new Error(ratingError.message);
  if (ratings !== 1) throw new Error(`Ocena predavanja: ${ratings}, očekivano 1.`);

  const { data: balkanSessions, error: balkanSessionError } = await supabase.from('event_sessions').select('id').eq('event_id', balkan.id);
  if (balkanSessionError) throw new Error(balkanSessionError.message);
  const balkanIds = (balkanSessions ?? []).map((row) => row.id as string);
  const { count: saved, error: savedError } = await supabase.from('saved_sessions').select('session_id', { count: 'exact', head: true }).eq('user_id', me).in('session_id', balkanIds);
  if (savedError) throw new Error(savedError.message);
  if (saved !== 2) throw new Error(`Sačuvanih predavanja: ${saved}, očekivano 2.`);

  const { count: meetings, error: meetingError } = await supabase
    .from('meetings')
    .select('id', { count: 'exact', head: true })
    .eq('event_id', balkan.id)
    .eq('status', 'accepted')
    .or(`proposer_id.eq.${me},invitee_id.eq.${me}`);
  if (meetingError) throw new Error(meetingError.message);
  if (meetings !== 1) throw new Error(`Prihvaćenih sastanaka: ${meetings}, očekivano 1.`);

  const { count: guests, error: guestError } = await supabase.from('event_attendees').select('user_id', { count: 'exact', head: true }).eq('event_id', balkan.id).neq('user_id', me);
  if (guestError) throw new Error(guestError.message);
  if ((guests ?? 0) < 12) throw new Error(`Na Balkan Retailu je ${guests} drugih učesnika.`);
}

async function main() {
  const resetSlug = resetSlugFromArgs();
  const env = loadEnv();
  const myEmail = env.MY_EMAIL?.trim().toLowerCase();
  if (!myEmail) throw new Error('U scripts/.env nedostaje MY_EMAIL.');
  const supabase = adminClient(env);
  await ensureEventMediaBucket(supabase);

  const users = await usersByEmail(supabase);
  const me = users.get(myEmail);
  if (!me) throw new Error('Nalog iz MY_EMAIL ne postoji u bazi.');

  const { data: source, error: sourceError } = await supabase.from('events').select('id').eq('slug', sourceSlug).maybeSingle();
  if (sourceError || !source) throw new Error(`Izvorni event ${sourceSlug} nije u bazi.`);

  const chosen = resetSlug ? events.filter((event) => event.slug === resetSlug) : events;
  const profile = await profileForMe(supabase, me);
  const coverVersion = Date.now();

  for (const event of chosen) {
    await writeCover({
      file: `${event.slug}.jpg`,
      from: event.color,
      to: event.gradientTo,
    });
    const cover = await uploadShowcase(supabase, `${event.slug}.jpg`, `${event.slug}/cover.jpg`, 'image/jpeg');
    if (!cover) throw new Error(`Naslovna za ${event.slug} nije otpremljena.`);

    const { data: row, error: eventError } = await supabase
      .from('events')
      .upsert(
        {
          slug: event.slug,
          name: event.name,
          city: event.city,
          starts_on: event.startsOn,
          days: event.days,
          rooms: event.rooms,
          color: event.color,
          cover_url: `${cover}?v=${coverVersion}`,
          logo_url: `${cover}?v=${coverVersion}`,
          primary_color: event.color,
          access_mode: event.accessMode,
          features: event.features,
          description: event.accessMode === 'open' ? 'Otvoren event: beleške, pitanja i ocene.' : 'Mreženje, beleške, pitanja i ocene.',
        },
        { onConflict: 'slug' },
      )
      .select('id')
      .single();
    if (eventError || !row) throw new Error(eventError?.message ?? `${event.name} nije upisan.`);

    const byTitle = await replaceTalks(supabase, row.id, event.talks);
    const stripMine = !event.mine || resetSlug === event.slug;
    if (stripMine) {
      await resetMySessionExtras(supabase, row.id, me);
      await resetMyEventData(supabase, row.id, me);
      console.log(`${event.name}: agenda ${event.talks.length}, tvoji podaci nisu upisani.`);
      continue;
    }

    if (event.slug === 'dunav-fintech-forum') await fillDunav(supabase, row.id, me, byTitle, profile);
    if (event.slug === 'balkan-retail-days') {
      const guests = await fillBalkan(supabase, row.id, me, byTitle, profile, users, source.id);
      console.log(`${event.name}: ${event.talks.length} predavanja, ${guests} test učesnika, ti si prijavljen, 2 u Mom danu, 1 sastanak.`);
      continue;
    }
    console.log(`${event.name}: ${event.talks.length} predavanja, ti si prijavljen, 4 kontakta.`);
  }

  if (!resetSlug) {
    const qrFile = join(scriptsDir, 'showcase', 'qr-vojvodina-startup-week.png');
    await QRCode.toFile(qrFile, 'https://demo.skript.events/e/vojvodina-startup-week', {
      width: 800,
      margin: 2,
      color: { dark: '#1B4D32', light: '#FFFFFF' },
    });
    console.log(`QR: https://demo.skript.events/e/vojvodina-startup-week (${qrFile})`);
    await verify(supabase, me);
    console.log('Provera brojeva je prošla. Prodigi nije diran.');
  } else {
    console.log(`Obrisani su samo tvoji podaci na ${resetSlug}.`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
