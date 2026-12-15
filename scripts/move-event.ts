// Pomera event na zadati dan, da agenda, „uživo“, podsetnici i Moj dan rade na dan probe ili odbrane.
// npx tsx scripts/move-event.ts 2027-01-20      summit počinje tog dana
// npx tsx scripts/move-event.ts 2027-01-20 the5 drugi event
// Datum je obavezan: „sutra“ pokrenuto posle ponoći ispadne dan kasnije nego što misliš.
// Čita scripts/.env. Service role ključ ostaje ovde i ne ide u aplikaciju.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const scriptDir = dirname(fileURLToPath(import.meta.url));

export function loadEnv(path: string): Record<string, string> {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    throw new Error('Nema scripts/.env. Kopiraj scripts/.env.example i popuni ga.');
  }
  const env: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 0) continue;
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[trimmed.slice(0, eq).trim()] = value;
  }
  return env;
}

export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function serviceClient(env: Record<string, string>): SupabaseClient {
  const url = env.SUPABASE_URL?.trim();
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) throw new Error('U scripts/.env nedostaje SUPABASE_URL ili SUPABASE_SERVICE_ROLE_KEY.');
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function moveEventStart(supabase: SupabaseClient, slug: string, date: string, days?: number): Promise<void> {
  if (!validDate(date)) throw new Error(`Datum treba da bude u obliku GGGG-MM-DD, a stiglo je „${date}“.`);
  if (days != null && (!Number.isInteger(days) || days < 1)) throw new Error(`Broj dana treba da bude ceo broj od 1, a stiglo je „${days}“.`);
  const { data: before, error: readError } = await supabase.from('events').select('name, starts_on, days').eq('slug', slug).maybeSingle();
  if (readError) throw new Error(readError.message);
  if (!before) throw new Error(`Event ${slug} nije u bazi.`);
  const patch: { starts_on: string; days?: number } = { starts_on: date };
  if (days != null) patch.days = days;
  const { error } = await supabase.from('events').update(patch).eq('slug', slug);
  if (error) throw new Error(error.message);
  const span = days == null ? `${before.days ?? 1} dan/a` : `dana ${before.days ?? 1} → ${days}`;
  console.log(`${before.name}: ${before.starts_on ?? 'bez datuma'} → ${date} (${span}).`);
  console.log('Na telefonu zatvori i ponovo otvori aplikaciju, pa otvori Agendu da se podsetnici zakažu za nove datume.');
}

async function main() {
  const date = process.argv[2];
  if (!date) throw new Error('Napiši datum početka eventa, npr. npx tsx scripts/move-event.ts 2027-01-20');
  const slug = process.argv[3] ?? 'startup-revolution-ai-summit';
  const env = loadEnv(join(scriptDir, '.env'));
  await moveEventStart(serviceClient(env), slug, date);
}

const entry = process.argv[1] ? resolve(process.argv[1]) : '';
if (entry === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
