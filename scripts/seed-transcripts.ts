// Učitava već isečene transkripte: { slug, transcripts: [{ title, text, segments }] }.
// Izvoz iz web Admin alata ide kroz scripts/import-web-transcripts.ts.
// npx tsx scripts/seed-transcripts.ts putanja/do/transkripata.json
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

type Transcript = { title: string; text: string; segments?: unknown };
type FileShape = { slug: string; transcripts: Transcript[] };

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
  const file = process.argv[2];
  if (!file) throw new Error('Navedi putanju do JSON fajla.');
  const payload = JSON.parse(readFileSync(resolve(file), 'utf8')) as FileShape;
  const env = loadEnv(join(scriptDir, '.env'));
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data: event, error } = await supabase.from('events').select('id').eq('slug', payload.slug).maybeSingle();
  if (error) throw error;
  if (!event) throw new Error(`Nema eventa ${payload.slug}.`);
  const { data: sessions, error: sessionError } = await supabase.from('event_sessions').select('id, title').eq('event_id', event.id);
  if (sessionError) throw sessionError;
  for (const item of payload.transcripts) {
    const match = (sessions ?? []).find((session) => session.title.trim().toLowerCase() === item.title.trim().toLowerCase());
    if (!match) {
      console.log(`Preskačem, nema predavanja: ${item.title}`);
      continue;
    }
    const { error: writeError } = await supabase.from('session_transcripts').upsert({
      session_id: match.id,
      event_id: event.id,
      text: item.text,
      segments: item.segments ?? [],
    });
    if (writeError) throw writeError;
    console.log(`Upisan transkript: ${item.title}`);
  }
}

main().catch((cause) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
