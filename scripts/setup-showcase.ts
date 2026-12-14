// Pravi lep event za snimak i odbranu: Prodigi Business Summit 2026, kao u Skript demou.
// npx tsx scripts/setup-showcase.ts 2026-12-10
// Agenda i 12 test učesnika se kopiraju sa Startup Revolution AI Summit-a. Tvoj nalog (MY_EMAIL) se NE upisuje,
// da na snimku skeniraš QR i prođeš ulazak. Marko, Tom i Sofia su već zainteresovani za tebe,
// pa klik na Zainteresovan kod njih odmah pravi vezu. Može da se pokrene više puta.
// Novi snimak od nule: dodaj --reset, pa se brišu tvoj ulazak, interesovanja, veze, sastanci i kontakti sa ovog eventa.
// Slike: scripts/showcase/cover.jpg (obavezna) i scripts/showcase/logo.png (ako postoji).
import { adminClient, ensureEventMediaBucket, resetMyEventData, uploadShowcase, usersByEmail } from './lib/admin.ts';
import { loadEnv } from './lib/env.ts';

const sourceSlug = 'startup-revolution-ai-summit';
const slug = 'prodigi-business-summit';
const fans = ['marko', 'tom', 'sofia'];

async function main() {
  const date = process.argv[2] ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Napiši datum početka, npr. npx tsx scripts/setup-showcase.ts 2026-12-10');

  const env = loadEnv();
  const supabase = adminClient(env);

  await ensureEventMediaBucket(supabase);
  const cover = await uploadShowcase(supabase, 'cover.jpg', `${slug}/cover.jpg`, 'image/jpeg');
  if (!cover) throw new Error('Nema scripts/showcase/cover.jpg.');
  const logo = await uploadShowcase(supabase, 'logo.png', `${slug}/logo.png`, 'image/png');

  const { data: source, error: sourceError } = await supabase.from('events').select('id').eq('slug', sourceSlug).maybeSingle();
  if (sourceError || !source) throw new Error(`Izvorni event ${sourceSlug} nije u bazi.`);

  const { data: event, error: eventError } = await supabase
    .from('events')
    .upsert(
      { slug, name: 'Prodigi Business Summit 2026', city: 'Beograd', starts_on: date, days: 2, rooms: ['Main Stage', 'Startup Stage'], color: '#4b2a8c', primary_color: '#4b2a8c', cover_url: cover, logo_url: logo, access_mode: 'networking', description: 'Mreženje, beleške, pitanja i ocene.', features: { summaries: true, qa: true, ratings: true, directory: true, matching: true, contacts: true, voice_notes: true } },
      { onConflict: 'slug' },
    )
    .select('id')
    .single();
  if (eventError || !event) throw new Error(eventError?.message ?? 'Event nije upisan.');

  const { data: sessions } = await supabase.from('event_sessions').select('title, room, day, start_time, duration_min, speakers').eq('event_id', source.id);
  await supabase.from('event_sessions').delete().eq('event_id', event.id);
  const { error: sessionError } = await supabase.from('event_sessions').insert((sessions ?? []).map((row) => ({ ...row, event_id: event.id })));
  if (sessionError) throw new Error(sessionError.message);

  const users = await usersByEmail(supabase);
  const me = env.MY_EMAIL ? users.get(env.MY_EMAIL.toLowerCase()) : undefined;
  const { data: attendees } = await supabase.from('event_attendees').select('user_id, why, role, company, offers, needs, in_room').eq('event_id', source.id);
  const guests = (attendees ?? []).filter((row) => row.user_id !== me).map((row) => ({ ...row, event_id: event.id }));
  const { error: attendeeError } = await supabase.from('event_attendees').upsert(guests, { onConflict: 'event_id,user_id' });
  if (attendeeError) throw new Error(attendeeError.message);

  if (me && process.argv.includes('--reset')) {
    await resetMyEventData(supabase, event.id, me);
    console.log('Tvoji podaci sa ovog eventa su obrisani. Na telefonu se odjavi sa eventa ili ponovo otvori aplikaciju.');
  }

  let liked = 0;
  if (me) {
    for (const name of fans) {
      const fan = users.get(`test-${name}@skript.test`);
      if (!fan) continue;
      const { data: existing } = await supabase.from('interests').select('id').eq('event_id', event.id).eq('user_id', fan).eq('target_user_id', me).maybeSingle();
      if (existing) continue;
      const { error } = await supabase.from('interests').insert({ event_id: event.id, user_id: fan, target_user_id: me, kind: 'interested' });
      if (error) throw new Error(error.message);
      liked += 1;
    }
  }

  console.log(`Prodigi Business Summit 2026 počinje ${date}: ${sessions?.length ?? 0} sesija, ${guests.length} učesnika, slika ${logo ? 'i logo ' : ''}otpremljena.`);
  console.log(me ? `Novih interesovanja za tebe: ${liked} (Marko, Tom, Sofia).` : 'MY_EMAIL nije u scripts/.env, pa interesovanja nisu upisana.');
  console.log(`QR za ulazak: https://demo.skript.events/e/${slug}  (ili kod: ${slug})`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
