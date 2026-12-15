// Briše stara seed predavanja koja nisu u web izvozu, zajedno sa vezanim redovima.
// npx tsx scripts/clean-seed-sessions.ts <slug> <fajl.json> [--dry]
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { titleKey } from './cutTranscripts.ts';
import { loadEnv, serviceClient } from './move-event.ts';

type WebSession = { naslov: string; kind: string };
type Ours = { id: string; title: string; day: number | null };

const scriptDir = dirname(fileURLToPath(import.meta.url));
const linked = [
  ['session_ratings', 'ocene'],
  ['session_questions', 'pitanja'],
  ['session_summaries', 'sažeci'],
  ['session_sheets', 'listovi'],
  ['session_transcripts', 'transkripti'],
  ['saved_sessions', 'sačuvana'],
  ['session_notes', 'beleške'],
] as const;

function exportTitles(sessions: WebSession[]): Set<string> {
  const titles = new Set<string>();
  for (const session of sessions) {
    if (session.kind === 'talk' && session.naslov) titles.add(titleKey(session.naslov));
  }
  return titles;
}

async function counts(supabase: ReturnType<typeof serviceClient>, ids: string[]): Promise<Map<string, number[]>> {
  const table = new Map(ids.map((id) => [id, linked.map(() => 0)]));
  for (let index = 0; index < linked.length; index += 1) {
    const [name] = linked[index];
    const { data, error } = await supabase.from(name).select('session_id').in('session_id', ids);
    if (error) throw error;
    for (const row of data ?? []) {
      const bucket = table.get(row.session_id);
      if (bucket) bucket[index] += 1;
    }
  }
  return table;
}

async function main() {
  const positional = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  const slug = positional[0];
  const file = positional[1];
  if (!slug || !file) throw new Error('Navedi slug i fajl: npx tsx scripts/clean-seed-sessions.ts <slug> <fajl.json> [--dry]');
  const dry = process.argv.includes('--dry');
  const payload = JSON.parse(readFileSync(resolve(file), 'utf8')) as { sessions?: WebSession[] };
  const known = exportTitles(payload.sessions ?? []);
  const supabase = serviceClient(loadEnv(join(scriptDir, '.env')));
  const { data: event, error } = await supabase.from('events').select('id').eq('slug', slug).maybeSingle();
  if (error) throw error;
  if (!event) throw new Error(`Nema eventa ${slug}.`);
  const { data: sessions, error: sessionError } = await supabase.from('event_sessions').select('id, title, day').eq('event_id', event.id);
  if (sessionError) throw sessionError;
  const extra = ((sessions ?? []) as Ours[]).filter((session) => !known.has(titleKey(session.title)));
  extra.sort((a, b) => (a.day ?? 1) - (b.day ?? 1) || a.title.localeCompare(b.title));
  if (extra.length === 0) {
    console.log('Nema predavanja van izvoza.');
    return;
  }
  const tallies = await counts(supabase, extra.map((session) => session.id));
  const head = linked.map(([, label]) => label).join(' | ');
  console.log(`| naslov | dan | ${head} |`);
  console.log(`| --- | ---: | ${linked.map(() => '---:').join(' | ')} |`);
  for (const session of extra) {
    const row = tallies.get(session.id) ?? [];
    console.log(`| ${session.title.replace(/\|/g, '/')} | ${session.day ?? '?'} | ${row.join(' | ')} |`);
  }
  if (dry) return;
  const { error: deleteError } = await supabase.from('event_sessions').delete().in('id', extra.map((session) => session.id));
  if (deleteError) throw deleteError;
  console.log(`Obrisano ${extra.length} predavanja na ${slug}. Vezani redovi padaju kaskadno.`);
}

main().catch((cause) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
