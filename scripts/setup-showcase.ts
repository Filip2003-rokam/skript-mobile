// Pravi lep event za snimak i odbranu: Prodigi Business Summit 2026, kao u Skript demou.
// npx tsx scripts/setup-showcase.ts 2026-12-10
// Agenda i 12 test učesnika se kopiraju sa Startup Revolution AI Summit-a. Tvoj nalog (MY_EMAIL) se NE upisuje,
// da na snimku skeniraš QR i prođeš ulazak. Marko, Tom i Sofia su već zainteresovani za tebe,
// pa klik na Zainteresovan kod njih odmah pravi vezu. Može da se pokrene više puta.
// Novi snimak od nule: dodaj --reset, pa se brišu tvoj ulazak, interesovanja, veze, sastanci i kontakti sa ovog eventa.
// Slike: scripts/showcase/cover.jpg (obavezna) i scripts/showcase/logo.png (ako postoji).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const sourceSlug = 'startup-revolution-ai-summit';
const slug = 'prodigi-business-summit';
const bucket = 'event-media';
const fans = ['marko', 'tom', 'sofia'];

function loadEnv(path: string): Record<string, string> {
  if (!existsSync(path)) throw new Error('Nema scripts/.env. Kopiraj scripts/.env.example i popuni ga.');
  const env: Record<string, string> = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    const eq = trimmed.indexOf('=');
    if (!trimmed || trimmed.startsWith('#') || eq < 0) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return env;
}

async function upload(supabase: SupabaseClient, file: string, path: string, contentType: string): Promise<string | null> {
  const local = join(scriptDir, 'showcase', file);
  if (!existsSync(local)) return null;
  const { error } = await supabase.storage.from(bucket).upload(path, readFileSync(local), { contentType, upsert: true });
  if (error) throw new Error(`Slika ${file} nije otpremljena: ${error.message}`);
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

async function usersByEmail(supabase: SupabaseClient): Promise<Map<string, string>> {
  const byEmail = new Map<string, string>();
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    for (const user of data.users) if (user.email) byEmail.set(user.email.toLowerCase(), user.id);
    if (data.users.length < 200) return byEmail;
  }
}

async function main() {
  const date = process.argv[2] ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Napiši datum početka, npr. npx tsx scripts/setup-showcase.ts 2026-12-10');

  const env = loadEnv(join(scriptDir, '.env'));
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error('U scripts/.env nedostaje SUPABASE_URL ili SUPABASE_SERVICE_ROLE_KEY.');
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

  // Javni folder za slike eventa. Slike nisu tajne: vidi ih svako ko otvori event.
  const { data: buckets } = await supabase.storage.listBuckets();
  if (!buckets?.some((item) => item.name === bucket)) {
    const { error } = await supabase.storage.createBucket(bucket, { public: true });
    if (error) throw new Error(`Folder za slike nije napravljen: ${error.message}`);
  }
  const cover = await upload(supabase, 'cover.jpg', `${slug}/cover.jpg`, 'image/jpeg');
  if (!cover) throw new Error('Nema scripts/showcase/cover.jpg.');
  const logo = await upload(supabase, 'logo.png', `${slug}/logo.png`, 'image/png');

  const { data: source, error: sourceError } = await supabase.from('events').select('id').eq('slug', sourceSlug).maybeSingle();
  if (sourceError || !source) throw new Error(`Izvorni event ${sourceSlug} nije u bazi.`);

  const { data: event, error: eventError } = await supabase
    .from('events')
    .upsert(
      { slug, name: 'Prodigi Business Summit 2026', city: 'Beograd', starts_on: date, days: 2, rooms: ['Main Stage', 'Startup Stage'], color: '#4b2a8c', cover_url: cover, logo_url: logo, matching_enabled: true },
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
    for (const [table, filter] of [
      ['contacts', `owner_id.eq.${me},contact_user_id.eq.${me}`],
      ['connections', `requester_id.eq.${me},receiver_id.eq.${me}`],
      ['meetings', `proposer_id.eq.${me},invitee_id.eq.${me}`],
      ['interests', `user_id.eq.${me},target_user_id.eq.${me}`],
      ['match_suggestions', `user_id.eq.${me},suggested_user_id.eq.${me}`],
    ] as const) {
      const { error } = await supabase.from(table).delete().eq('event_id', event.id).or(filter);
      if (error) throw new Error(`${table}: ${error.message}`);
    }
    await supabase.from('event_attendees').delete().eq('event_id', event.id).eq('user_id', me);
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
