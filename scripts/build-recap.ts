// Pravi rekap seed eventa iz gotovih listova, ili uvozi JSON sa weba.
// npx tsx scripts/build-recap.ts startup-revolution-ai-summit [--publish]
// npx tsx scripts/build-recap.ts startup-revolution-ai-summit putanja/rekap.json [--publish]
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { buildRecapFromSheets, parseRecapContent } from '../lib/web/recap.ts';
import { sessionInSpan } from '../lib/web/sessionSpan.ts';

const scriptDir = dirname(fileURLToPath(import.meta.url));

function loadEnv(path: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 0) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
  }
  return env;
}

async function main() {
  const args = process.argv.slice(2);
  const publish = args.includes('--publish');
  const positional = args.filter((arg) => !arg.startsWith('--'));
  const slug = positional[0];
  const file = positional[1];
  if (!slug) throw new Error('Navedi slug eventa.');
  const env = loadEnv(join(scriptDir, '.env'));
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data: event, error } = await supabase.from('events').select('id, days').eq('slug', slug).maybeSingle();
  if (error) throw error;
  if (!event) throw new Error(`Nema eventa ${slug}.`);

  const built = file ? { content: readJson(file), sheetCount: null } : await fromSheets(supabase, event.id, event.days);
  const content = built.content;
  if (!content) throw new Error('Rekap nema nijednu poruku.');
  const { error: writeError } = await supabase.from('event_recaps').upsert({
    event_id: event.id,
    content,
    published_at: new Date().toISOString(),
  });
  if (writeError) throw writeError;
  const sheets = built.sheetCount == null ? 'iz fajla' : String(built.sheetCount);
  console.log(`Listova: ${sheets}. U rekapu: ${content.sessions.length} predavanja.`);
  if (!publish) {
    console.log(`Rekap je upisan za ${slug}, objava nije menjana.`);
    return;
  }
  const { error: flagError } = await supabase.from('events').update({ recap_published: true }).eq('id', event.id);
  if (flagError) throw flagError;
  console.log(`Objavljen rekap za ${slug}: ${content.messages.length} poruka, ${content.sessions.length} predavanja.`);
}

function readJson(file: string) {
  const raw = JSON.parse(readFileSync(resolve(file), 'utf8')) as { content?: unknown };
  return parseRecapContent(raw.content ?? raw);
}

async function fromSheets(supabase: ReturnType<typeof createClient>, eventId: string, days: number | null) {
  const { data: sessions, error } = await supabase.from('event_sessions').select('id, title, room, speakers, duration_min, start_time, day').eq('event_id', eventId);
  if (error) throw error;
  const visible = (sessions ?? []).filter((session) => sessionInSpan(session.day, days));
  const ids = visible.map((session) => session.id);
  const { data: sheets, error: sheetError } = ids.length
    ? await supabase.from('session_sheets').select('session_id, content').in('session_id', ids).eq('status', 'done')
    : { data: [], error: null };
  if (sheetError) throw sheetError;
  const rows = (sheets ?? []) as { session_id: string; content: { overview?: string; topics?: { name?: string }[] } | null }[];
  return { content: buildRecapFromSheets(visible, rows), sheetCount: rows.length };
}

main().catch((cause) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
