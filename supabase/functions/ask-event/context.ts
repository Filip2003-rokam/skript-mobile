import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { isFeatureEnabled, parseEventFeatures } from '../../../lib/web/eventFeatures.ts';

// Sve što model sme da zna: event, agenda, listovi predavanja i samo podaci prijavljenog korisnika.
// Mejl i telefon drugih ljudi se namerno ne šalju modelu. Transkript ne ide, samo gotov list.
// Predlozi, sastanci i kontakti ulaze samo kad je taj dodatak uključen.
export type AskContext = { eventId: string; text: string; actions: string[] };

export async function buildContext(admin: SupabaseClient, userId: string, slug: string, now: string): Promise<AskContext | null> {
  const { data: event } = await admin.from('events').select('id, name, city, starts_on, days, rooms, features, access_mode').eq('slug', slug).maybeSingle();
  if (!event) return null;
  const features = parseEventFeatures(event.features);
  const matching = isFeatureEnabled(features, 'matching', event.access_mode);
  const contactsOn = isFeatureEnabled(features, 'contacts', event.access_mode);
  const { data: me } = await admin.from('event_attendees').select('why, role, company, offers, needs').eq('event_id', event.id).eq('user_id', userId).maybeSingle();
  if (!me) return null;

  const [sessions, suggestions, meetings, contacts] = await Promise.all([
    admin.from('event_sessions').select('id, title, room, day, start_time, duration_min, speakers').eq('event_id', event.id).order('day').order('start_time'),
    matching
      ? admin.from('match_suggestions').select('suggested_user_id, score, why, matched_mine, matched_theirs').eq('event_id', event.id).eq('user_id', userId).order('score', { ascending: false }).limit(10)
      : Promise.resolve({ data: [] }),
    contactsOn
      ? admin.from('meetings').select('proposer_id, invitee_id, day, start_time, place, status').eq('event_id', event.id).or(`proposer_id.eq.${userId},invitee_id.eq.${userId}`).in('status', ['pending', 'accepted'])
      : Promise.resolve({ data: [] }),
    contactsOn
      ? admin.from('contacts').select('id, full_name, job_title, company, note, follow_up_date, follow_up_done').eq('owner_id', userId).eq('event_id', event.id).limit(40)
      : Promise.resolve({ data: [] }),
  ]);

  const otherIds = new Set<string>();
  for (const row of suggestions.data ?? []) otherIds.add(row.suggested_user_id);
  for (const row of meetings.data ?? []) otherIds.add(row.proposer_id === userId ? row.invitee_id : row.proposer_id);
  const names = new Map<string, string>();
  if (otherIds.size) {
    const { data: people } = await admin.from('profiles').select('id, full_name').in('id', [...otherIds]);
    for (const person of people ?? []) names.set(person.id, person.full_name ?? '');
  }
  const { data: attendees } = otherIds.size
    ? await admin.from('event_attendees').select('user_id, role, company').eq('event_id', event.id).in('user_id', [...otherIds])
    : { data: [] };
  const work = new Map((attendees ?? []).map((row) => [row.user_id, [row.role, row.company].filter(Boolean).join(', ')]));

  const lines: string[] = [];
  lines.push(`SADA: ${now}`);
  lines.push(`EVENT: ${event.name}, ${event.city ?? ''}, počinje ${event.starts_on ?? '?'}, traje ${event.days ?? 1} dana, sale: ${(event.rooms ?? []).join(', ')}`);
  lines.push(`JA: uloga ${me.role ?? '-'}, firma ${me.company ?? '-'}, zašto sam tu ${me.why.join(', ')}, nudim ${me.offers.join(', ')}, treba mi ${me.needs.join(', ')}`);
  lines.push('AGENDA (id | dan | početak | trajanje | sala | naslov | govornici):');
  for (const s of sessions.data ?? []) {
    lines.push(`${s.id} | ${s.day} | ${String(s.start_time ?? '').slice(0, 5)} | ${s.duration_min ?? 40} min | ${s.room ?? ''} | ${s.title} | ${(s.speakers ?? []).join(', ')}`);
  }
  lines.push(...sheetLines(sessions.data ?? [], await loadSheets(admin, (sessions.data ?? []).map((session) => session.id))));
  if (matching) {
    lines.push('PREDLOZI ZA UPOZNAVANJE (id | ime | uloga i firma | skor | zašto | poklapanje):');
    for (const s of suggestions.data ?? []) {
      lines.push(`${s.suggested_user_id} | ${names.get(s.suggested_user_id) ?? ''} | ${work.get(s.suggested_user_id) ?? ''} | ${s.score} | ${s.why ?? ''} | ${s.matched_mine ?? ''} ↔ ${s.matched_theirs ?? ''}`);
    }
  }
  if (contactsOn) {
    lines.push('MOJI SASTANCI (sa kim | dan | vreme | mesto | status):');
    for (const m of meetings.data ?? []) {
      const other = m.proposer_id === userId ? m.invitee_id : m.proposer_id;
      lines.push(`${names.get(other) ?? ''} | ${m.day} | ${String(m.start_time).slice(0, 5)} | ${m.place} | ${m.status}`);
    }
    lines.push('MOJI KONTAKTI SA OVOG EVENTA (ime | uloga i firma | beleška | follow-up datum | poslat):');
    for (const c of contacts.data ?? []) {
      lines.push(`${c.full_name} | ${[c.job_title, c.company].filter(Boolean).join(', ')} | ${(c.note ?? '').slice(0, 200).replace(/\s+/g, ' ')} | ${c.follow_up_date ?? '-'} | ${c.follow_up_done ? 'da' : 'ne'}`);
    }
  }

  const actions = ['agenda', 'myDay', 'notes', ...(matching ? ['people'] : []), ...(contactsOn ? ['swap'] : [])];
  return { eventId: event.id, text: lines.join('\n'), actions };
}

async function loadSheets(admin: SupabaseClient, sessionIds: string[]): Promise<{ session_id: string; content: unknown }[]> {
  if (sessionIds.length === 0) return [];
  const { data, error } = await admin.from('session_sheets').select('session_id, content').in('session_id', sessionIds).eq('status', 'done');
  if (error) throw error;
  return data ?? [];
}

function sheetLines(sessions: { id: string; title: string }[], sheets: { session_id: string; content: unknown }[]): string[] {
  const titles = new Map(sessions.map((session) => [session.id, session.title]));
  const lines = ['LISTOVI PREDAVANJA (naslov | sadržaj):'];
  let used = 0;
  for (const sheet of sheets) {
    const text = sheetText(sheet.content);
    if (!text || used > 8000) continue;
    const line = `${titles.get(sheet.session_id) ?? ''} | ${text}`;
    lines.push(line);
    used += line.length;
  }
  return lines;
}

function sheetText(content: unknown): string {
  if (!content || typeof content !== 'object') return '';
  const sheet = content as { overview?: unknown; topics?: unknown };
  const parts = [typeof sheet.overview === 'string' ? sheet.overview : ''];
  for (const topic of Array.isArray(sheet.topics) ? sheet.topics.slice(0, 6) : []) {
    if (!topic || typeof topic !== 'object') continue;
    const row = topic as { name?: unknown; summary?: unknown; claims?: unknown };
    const claims = Array.isArray(row.claims) ? row.claims.filter((item) => typeof item === 'string').slice(0, 3).join('; ') : '';
    parts.push([row.name, row.summary, claims].filter((item) => typeof item === 'string' && item).join(': '));
  }
  return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 1500);
}
