// Zajednički pristup bazi za demo skripte. Ključ dolazi iz scripts/.env i ne ispisuje se.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { scriptsDir } from './env.ts';

export const eventMediaBucket = 'event-media';

export function adminClient(env: Record<string, string>): SupabaseClient {
  const url = env.SUPABASE_URL?.trim();
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) throw new Error('U scripts/.env nedostaje SUPABASE_URL ili SUPABASE_SERVICE_ROLE_KEY.');
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function usersByEmail(supabase: SupabaseClient): Promise<Map<string, string>> {
  const byEmail = new Map<string, string>();
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    for (const user of data.users) if (user.email) byEmail.set(user.email.toLowerCase(), user.id);
    if (data.users.length < 200) return byEmail;
  }
}

// Javni folder za slike eventa. Slike nisu tajne: vidi ih svako ko otvori event.
export async function ensureEventMediaBucket(supabase: SupabaseClient): Promise<void> {
  const { data: buckets } = await supabase.storage.listBuckets();
  if (!buckets?.some((item) => item.name === eventMediaBucket)) {
    const { error } = await supabase.storage.createBucket(eventMediaBucket, { public: true });
    if (error) throw new Error(`Folder za slike nije napravljen: ${error.message}`);
  }
}

export async function uploadShowcase(supabase: SupabaseClient, file: string, path: string, contentType: string): Promise<string | null> {
  const local = join(scriptsDir, 'showcase', file);
  if (!existsSync(local)) return null;
  const { error } = await supabase.storage.from(eventMediaBucket).upload(path, readFileSync(local), { contentType, upsert: true });
  if (error) throw new Error(`Slika ${file} nije otpremljena: ${error.message}`);
  return supabase.storage.from(eventMediaBucket).getPublicUrl(path).data.publicUrl;
}

// Briše samo redove ulogovanog naloga na jednom eventu. Event, agenda i drugi učesnici ostaju.
// Isti skup kao setup-showcase: kontakti, veze, sastanci, interesovanja, predlozi i prijava.
export async function resetMyEventData(supabase: SupabaseClient, eventId: string, me: string): Promise<void> {
  for (const [table, filter] of [
    ['contacts', `owner_id.eq.${me},contact_user_id.eq.${me}`],
    ['connections', `requester_id.eq.${me},receiver_id.eq.${me}`],
    ['meetings', `proposer_id.eq.${me},invitee_id.eq.${me}`],
    ['interests', `user_id.eq.${me},target_user_id.eq.${me}`],
    ['match_suggestions', `user_id.eq.${me},suggested_user_id.eq.${me}`],
  ] as const) {
    const { error } = await supabase.from(table).delete().eq('event_id', eventId).or(filter);
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  const { error } = await supabase.from('event_attendees').delete().eq('event_id', eventId).eq('user_id', me);
  if (error) throw new Error(error.message);
}

// Beleške, ocene i Moj dan nisu u showcase resetu. Ovde se brišu samo moji redovi, preko id-jeva predavanja.
export async function resetMySessionExtras(supabase: SupabaseClient, eventId: string, me: string): Promise<void> {
  const { error: notesError } = await supabase.from('session_notes').delete().eq('event_id', eventId).eq('user_id', me);
  if (notesError) throw new Error(`session_notes: ${notesError.message}`);
  const { data: sessions, error: sessionError } = await supabase.from('event_sessions').select('id').eq('event_id', eventId);
  if (sessionError) throw new Error(sessionError.message);
  const sessionIds = (sessions ?? []).map((row) => row.id as string);
  if (sessionIds.length === 0) return;
  const { error: ratingError } = await supabase.from('session_ratings').delete().eq('user_id', me).in('session_id', sessionIds);
  if (ratingError) throw new Error(`session_ratings: ${ratingError.message}`);
  const { error: savedError } = await supabase.from('saved_sessions').delete().eq('user_id', me).in('session_id', sessionIds);
  if (savedError) throw new Error(`saved_sessions: ${savedError.message}`);
}
