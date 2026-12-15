// Pravi list unapred za završena predavanja koja imaju transkript. Service role.
// npx tsx scripts/build-sheets.ts startup-revolution-ai-summit
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { parseEventFeatures, transcriptionLanguageOf } from '../lib/web/eventFeatures.ts';
import { canRebuildSheet, sessionHasEnded } from '../lib/web/summaryState.ts';
import { SHEET_STALE_MS, SUMMARY_LIMITS } from '../lib/web/summaryTypes.ts';
import { sheetSchema } from '../supabase/functions/session-summary/gemini.ts';
import { normalizeSheet, sheetMessages } from '../supabase/functions/session-summary/summarySheet.ts';

const scriptDir = dirname(fileURLToPath(import.meta.url));

type SheetStatus = 'processing' | 'done' | 'failed';
type Talk = { id: string; title: string; day: number | null; start_time: string | null; duration_min: number | null; speakers: string[] | null };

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
  const slug = process.argv[2];
  if (!slug) throw new Error('Navedi slug eventa.');
  const env = loadEnv(join(scriptDir, '.env'));
  if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY nije u scripts/.env.');
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data: event, error } = await supabase.from('events').select('id, starts_on, days, features').eq('slug', slug).maybeSingle();
  if (error) throw error;
  if (!event) throw new Error(`Nema eventa ${slug}.`);
  const language = transcriptionLanguageOf(parseEventFeatures(event.features)) ?? 'sr';
  const { data: sessions, error: sessionError } = await supabase.from('event_sessions').select('id, title, day, start_time, duration_min, speakers').eq('event_id', event.id);
  if (sessionError) throw sessionError;
  const now = new Date();
  let made = 0;
  let skipped = 0;
  for (const session of (sessions ?? []) as Talk[]) {
    if (!sessionHasEnded(event.starts_on, event.days, session, now)) {
      skipped += 1;
      continue;
    }
    const outcome = await buildOne(supabase, env, event.id, session, language);
    if (outcome === 'done') made += 1;
    else skipped += 1;
    console.log(`${session.title}: ${outcome}`);
  }
  console.log(`Listovi za ${slug}: napravljeno ${made}, preskočeno ${skipped}. Jezik ${language}.`);
}

async function buildOne(supabase: SupabaseClient, env: Record<string, string>, eventId: string, session: Talk, language: string): Promise<string> {
  const { data: transcript, error } = await supabase.from('session_transcripts').select('text').eq('session_id', session.id).maybeSingle();
  if (error) throw error;
  const text = transcript?.text?.trim() ?? '';
  if (!text) return 'nema transkripta';
  const { data: row, error: sheetError } = await supabase.from('session_sheets').select('status, attempts, requested_at').eq('session_id', session.id).maybeSingle();
  if (sheetError) throw sheetError;
  const status = (row?.status ?? null) as SheetStatus | null;
  if (status === 'done') return 'već gotov';
  if (row && !canRebuildSheet({ hasTranscript: true, status, attempts: row.attempts, requestedAt: row.requested_at, now: Date.now() })) {
    return status === 'processing' ? 'već se pravi' : 'bez novog pokušaja';
  }
  const stamp = await claim(supabase, eventId, session.id, row);
  if (!stamp) return 'zauzeto';
  const made = await geminiSheet(env, sheetMessages({ title: session.title, people: session.speakers ?? [], language, transcript: text }));
  const sheet = made ? normalizeSheet(made.json) : null;
  const doneAt = new Date().toISOString();
  const { error: writeError } = await supabase.from('session_sheets').update({
    status: sheet ? 'done' : 'failed',
    content: sheet,
    model: made?.model ?? null,
    error: sheet ? null : 'invalid_output',
    completed_at: doneAt,
    updated_at: doneAt,
  }).eq('session_id', session.id).eq('status', 'processing').eq('requested_at', stamp);
  if (writeError) throw writeError;
  return sheet ? 'done' : 'neuspeo odgovor';
}

async function claim(supabase: SupabaseClient, eventId: string, sessionId: string, row: { status: string; attempts: number; requested_at: string | null } | null): Promise<string | null> {
  const now = new Date();
  const stamp = now.toISOString();
  if (!row) {
    const inserted = await supabase.from('session_sheets').insert({
      session_id: sessionId,
      event_id: eventId,
      status: 'processing',
      attempts: 1,
      requested_at: stamp,
      updated_at: stamp,
    }).select('session_id');
    if (!inserted.error) return stamp;
    if (inserted.error.code !== '23505') throw inserted.error;
    return null;
  }
  const status = row.status as SheetStatus;
  let update = supabase.from('session_sheets').update({
    status: 'processing',
    attempts: row.attempts + 1,
    requested_at: stamp,
    updated_at: stamp,
    error: null,
    completed_at: null,
  }).eq('session_id', sessionId).eq('status', status).eq('attempts', row.attempts);
  if (status === 'processing') {
    const cutoff = new Date(now.getTime() - SHEET_STALE_MS).toISOString();
    update = row.requested_at ? update.lt('requested_at', cutoff) : update.is('requested_at', null);
  } else {
    update = update.lt('attempts', SUMMARY_LIMITS.sheetAttempts);
  }
  const { data, error } = await update.select('session_id');
  if (error) throw error;
  return data && data.length > 0 ? stamp : null;
}

async function geminiSheet(env: Record<string, string>, prompt: string): Promise<{ json: Record<string, unknown>; model: string } | null> {
  const model = env.GEMINI_MODEL?.trim() || 'gemini-3.6-flash';
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    signal: AbortSignal.timeout(40_000),
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: sheetSchema },
    }),
  });
  if (!response.ok) throw new Error(`Gemini je vratio ${response.status}`);
  const body = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
  const parsed = JSON.parse(text) as Record<string, unknown>;
  return parsed && typeof parsed === 'object' ? { json: parsed, model } : null;
}

main().catch((cause) => {
  console.error(cause instanceof Error ? cause.message : cause);
  process.exit(1);
});
