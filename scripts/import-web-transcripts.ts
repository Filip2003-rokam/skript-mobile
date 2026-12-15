// Uvoz iz web Admin alata (admin-event-audio). Snimak je po sali, ne po predavanju.
// npx tsx scripts/import-web-transcripts.ts <fajl.json> <nas-slug> [--add-missing] [--move-dates] [--dry]
// scripts/seed-transcripts.ts i dalje prima drugi oblik: { slug, transcripts }.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eventPhase } from '../lib/eventPhase.ts';
import { segmentsInWindow, talkWindow, titleKey, transcriptText, wordCount, type CutPart, type CutSegment } from './cutTranscripts.ts';
import { loadEnv, moveEventStart, serviceClient, validDate } from './move-event.ts';

type WebSession = {
  naslov: string;
  sala: string;
  govornici?: string[];
  starts_at: string;
  ends_at: string;
  audio_starts_at: string | null;
  audio_ends_at: string | null;
  kind: string;
};

type WebFile = { event: string; sessions: WebSession[]; parts: WebPart[] };

type WebPart = {
  sala: string;
  recorded_started_at: string;
  recorded_ended_at: string | null;
  trajanje: number | null;
  recording_id: string;
  transcript?: { segments?: CutSegment[] };
};

type Row = {
  naslov: string;
  sala: string;
  stanje: 'upareno' | 'dodato' | 'preskočeno';
  segmenti: number;
  reci: number;
  sessionId: string | null;
  text: string;
  segments: unknown;
  source: WebSession | null;
};

const scriptDir = dirname(fileURLToPath(import.meta.url));
const zone = 'Europe/Belgrade';

function flag(name: string): boolean {
  return process.argv.includes(name);
}

function belgrade(iso: string, kind: 'date' | 'time'): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return kind === 'date' ? `${get('year')}-${get('month')}-${get('day')}` : `${get('hour')}:${get('minute')}`;
}

function dayNumber(startsOn: string, iso: string): number {
  const start = Date.parse(`${startsOn}T00:00:00Z`);
  const talk = Date.parse(`${belgrade(iso, 'date')}T00:00:00Z`);
  return Math.floor((talk - start) / 86400000) + 1;
}

function asParts(parts: WebPart[]): CutPart[] {
  return parts.map((part) => ({
    sala: part.sala,
    recordingId: part.recording_id,
    recordedStartedAt: part.recorded_started_at,
    recordedEndedAt: part.recorded_ended_at,
    durationSec: part.trajanje,
    segments: part.transcript?.segments ?? [],
  }));
}

function plan(sessions: WebSession[], parts: CutPart[], ours: Map<string, string>, addMissing: boolean): Row[] {
  const rows: Row[] = [];
  for (const session of sessions) {
    if (session.kind !== 'talk') {
      console.log(`Preskačem, nije predavanje: ${session.naslov} (${session.kind || 'bez vrste'})`);
      rows.push({ naslov: session.naslov, sala: session.sala, stanje: 'preskočeno', segmenti: 0, reci: 0, sessionId: null, text: '', segments: [], source: session });
      continue;
    }
    const window = talkWindow(session.audio_starts_at, session.audio_ends_at, session.starts_at, session.ends_at);
    const segments = window ? segmentsInWindow(parts, session.sala, window, session.govornici ?? []) : [];
    if (segments.length === 0) {
      console.log(`Preskačem, nema segmenata: ${session.naslov}`);
      rows.push({ naslov: session.naslov, sala: session.sala, stanje: 'preskočeno', segmenti: 0, reci: 0, sessionId: null, text: '', segments: [], source: session });
      continue;
    }
    const text = transcriptText(segments);
    const known = ours.get(titleKey(session.naslov));
    if (!known && !addMissing) {
      console.log(`Neupareno: ${session.naslov}`);
      rows.push({ naslov: session.naslov, sala: session.sala, stanje: 'preskočeno', segmenti: segments.length, reci: wordCount(text), sessionId: null, text, segments, source: session });
      continue;
    }
    rows.push({
      naslov: session.naslov,
      sala: session.sala,
      stanje: known ? 'upareno' : 'dodato',
      segmenti: segments.length,
      reci: wordCount(text),
      sessionId: known ?? null,
      text,
      segments,
      source: session,
    });
  }
  return rows;
}

function printTable(rows: Row[]) {
  console.log('| naslov | sala | stanje | segmenti | reči |');
  console.log('| --- | --- | --- | ---: | ---: |');
  for (const row of rows) {
    const title = row.naslov.replace(/\|/g, '/');
    console.log(`| ${title} | ${row.sala} | ${row.stanje} | ${row.segmenti} | ${row.reci} |`);
  }
}

async function main() {
  const positional = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  const file = positional[0];
  const slug = positional[1];
  if (!file || !slug) throw new Error('Navedi fajl i slug: npx tsx scripts/import-web-transcripts.ts <fajl.json> <nas-slug> [--dry]');
  const dry = flag('--dry');
  const addMissing = flag('--add-missing');
  const moveDates = flag('--move-dates');
  const payload = JSON.parse(readFileSync(resolve(file), 'utf8')) as WebFile;
  const env = loadEnv(join(scriptDir, '.env'));
  const supabase = serviceClient(env);
  const { data: event, error } = await supabase.from('events').select('id, starts_on, days').eq('slug', slug).maybeSingle();
  if (error) throw error;
  if (!event) throw new Error(`Nema eventa ${slug}.`);
  let startsOn = event.starts_on;

  const talks = payload.sessions.filter((session) => session.kind === 'talk' && session.starts_at);
  const first = talks.map((session) => session.starts_at).sort()[0];
  const future = eventPhase(event.starts_on, event.days).phase === 'before';
  if (future) {
    const next = first ? belgrade(first, 'date') : '';
    console.log(`Upozorenje: ${slug} počinje ${event.starts_on ?? 'bez datuma'}, predavanja još nisu završena i list se ne pravi.`);
    if (moveDates && next && validDate(next)) {
      if (dry) console.log(`--dry: pomerio bih početak na ${next}.`);
      else {
        await moveEventStart(supabase, slug, next);
        startsOn = next;
      }
    }
  }

  const { data: sessions, error: sessionError } = await supabase.from('event_sessions').select('id, title').eq('event_id', event.id);
  if (sessionError) throw sessionError;
  const ours = new Map<string, string>();
  for (const session of sessions ?? []) ours.set(titleKey(session.title), session.id);
  const rows = plan(payload.sessions ?? [], asParts(payload.parts ?? []), ours, addMissing);
  printTable(rows);
  if (dry) {
    console.log(`npx tsx scripts/build-sheets.ts ${slug}`);
    return;
  }

  for (const row of rows) {
    if (row.stanje === 'preskočeno') continue;
    const source = row.source;
    let sessionId = row.sessionId;
    if (!sessionId && source && addMissing) {
      const minutes = Math.max(1, Math.round((Date.parse(source.ends_at) - Date.parse(source.starts_at)) / 60000));
      const { data: created, error: insertError } = await supabase.from('event_sessions').insert({
        event_id: event.id,
        title: source.naslov,
        room: source.sala,
        speakers: source.govornici ?? [],
        day: startsOn ? dayNumber(startsOn, source.starts_at) : 1,
        start_time: belgrade(source.starts_at, 'time'),
        duration_min: Number.isFinite(minutes) ? minutes : null,
      }).select('id').single();
      if (insertError) throw insertError;
      sessionId = created.id;
    }
    if (!sessionId) continue;
    const { error: writeError } = await supabase.from('session_transcripts').upsert({
      session_id: sessionId,
      event_id: event.id,
      text: row.text,
      segments: row.segments,
    });
    if (writeError) throw writeError;
  }
  console.log(`npx tsx scripts/build-sheets.ts ${slug}`);
}

main().catch((cause) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
