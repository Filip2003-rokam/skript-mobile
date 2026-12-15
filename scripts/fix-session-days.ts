// Ponovo računa dan već uvezenih predavanja kad se početak eventa poravna sa izvozom.
// npx tsx scripts/fix-session-days.ts <slug> <fajl.json> [--dry]
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { titleKey } from './cutTranscripts.ts';
import { loadEnv, moveEventStart, serviceClient } from './move-event.ts';
import { alignDates, dayNumber, sessionSchedule, type DatedTalk } from './sessionDays.ts';

type WebSession = DatedTalk & { naslov: string; kind: string };
type Ours = { id: string; title: string; day: number | null; start_time: string | null };

const scriptDir = dirname(fileURLToPath(import.meta.url));

function talksOf(sessions: WebSession[]): Map<string, WebSession> {
  const map = new Map<string, WebSession>();
  for (const session of sessions) {
    if (session.kind !== 'talk' || !session.starts_at) continue;
    const key = titleKey(session.naslov);
    const previous = map.get(key);
    if (!previous || session.starts_at < previous.starts_at) map.set(key, session);
  }
  return map;
}

async function main() {
  const positional = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  const slug = positional[0];
  const file = positional[1];
  if (!slug || !file) throw new Error('Navedi slug i fajl: npx tsx scripts/fix-session-days.ts <slug> <fajl.json> [--dry]');
  const dry = process.argv.includes('--dry');
  const payload = JSON.parse(readFileSync(resolve(file), 'utf8')) as { sessions?: WebSession[] };
  const exported = talksOf(payload.sessions ?? []);
  const aligned = alignDates([...exported.values()]);
  if (!aligned) throw new Error('U izvozu nema predavanja sa datumom.');

  const env = loadEnv(join(scriptDir, '.env'));
  const supabase = serviceClient(env);
  const { data: event, error } = await supabase.from('events').select('id, starts_on, days').eq('slug', slug).maybeSingle();
  if (error) throw error;
  if (!event) throw new Error(`Nema eventa ${slug}.`);

  const { data: sessions, error: sessionError } = await supabase
    .from('event_sessions')
    .select('id, title, day, start_time')
    .eq('event_id', event.id);
  if (sessionError) throw sessionError;

  const matched: { id: string; title: string; oldDay: number | null; newDay: number; time: string; duration: number }[] = [];
  const seen = new Set<string>();
  for (const session of (sessions ?? []) as Ours[]) {
    const source = exported.get(titleKey(session.title));
    if (!source) {
      console.log(`Ne diram, nije u izvozu: ${session.title} (dan ${session.day ?? '?'})`);
      continue;
    }
    seen.add(titleKey(session.title));
    const clock = sessionSchedule(source);
    matched.push({
      id: session.id,
      title: session.title,
      oldDay: session.day,
      newDay: dayNumber(aligned.startsOn, source.starts_at),
      time: clock.start_time,
      duration: clock.duration_min,
    });
  }
  for (const source of exported.values()) {
    if (!seen.has(titleKey(source.naslov))) console.log(`Nije u bazi: ${source.naslov}`);
  }

  matched.sort((a, b) => a.newDay - b.newDay || a.time.localeCompare(b.time) || a.title.localeCompare(b.title));
  console.log(`Početak ${event.starts_on ?? 'bez datuma'} → ${aligned.startsOn}, dana ${event.days ?? 1} → ${aligned.days}.`);
  console.log('| naslov | stari dan | novi dan | vreme |');
  console.log('| --- | ---: | ---: | --- |');
  for (const row of matched) {
    console.log(`| ${row.title.replace(/\|/g, '/')} | ${row.oldDay ?? '?'} | ${row.newDay} | ${row.time} |`);
  }
  if (dry) return;

  await moveEventStart(supabase, slug, aligned.startsOn, aligned.days);
  for (const row of matched) {
    const { error: writeError } = await supabase.from('event_sessions').update({
      day: row.newDay,
      start_time: row.time,
      duration_min: row.duration,
    }).eq('id', row.id);
    if (writeError) throw writeError;
  }
  console.log(`Ažurirano ${matched.length} predavanja na ${slug}.`);
}

main().catch((cause) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
