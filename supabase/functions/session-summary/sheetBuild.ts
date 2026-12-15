import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { geminiJson, sheetSchema } from './gemini.ts';
import { normalizeSheet, sheetMessages, type SessionSheet } from './summarySheet.ts';
import { canRebuildSheet, sheetPhase, type SheetPhase } from './summaryState.ts';
import { SHEET_STALE_MS, SUMMARY_LIMITS } from './summaryTypes.ts';

export type SheetGate = {
  sessionId: string;
  eventId: string;
  title: string;
  speakers: string[];
  localeHint: string;
};

type SheetStatus = 'processing' | 'done' | 'failed';

export async function loadSheet(admin: SupabaseClient, gate: SheetGate, now = Date.now()): Promise<{ phase: SheetPhase; sheet: SessionSheet | null; rebuild: boolean }> {
  const { data: transcript, error } = await admin.from('session_transcripts').select('text').eq('session_id', gate.sessionId).maybeSingle();
  if (error) throw error;
  const { data: row, error: sheetError } = await admin.from('session_sheets').select('status, attempts, requested_at, content').eq('session_id', gate.sessionId).maybeSingle();
  if (sheetError) throw sheetError;
  const clock = {
    hasTranscript: Boolean(transcript?.text?.trim()),
    status: (row?.status ?? null) as SheetStatus | null,
    attempts: row?.attempts ?? 0,
    requestedAt: row?.requested_at ?? null,
    now,
  };
  const phase = sheetPhase(clock);
  return { phase, sheet: phase === 'ready' ? (row?.content ?? null) as SessionSheet | null : null, rebuild: canRebuildSheet(clock) };
}

// Supabase: EdgeRuntime.waitUntil ne blokira odgovor. Instanca radi dok obećanje ne završi.
export function runInBackground(work: Promise<unknown>) {
  const guarded = work.catch((cause) => console.error(cause instanceof Error ? cause.message : cause));
  const runtime = (globalThis as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime;
  if (runtime?.waitUntil) runtime.waitUntil(guarded);
}

export async function scheduleSheet(admin: SupabaseClient, gate: SheetGate) {
  const view = await loadSheet(admin, gate);
  if (!view.rebuild) return view;
  const stamp = await claimSheet(admin, gate);
  if (stamp) runInBackground(fillSheet(admin, gate, stamp));
  return { ...view, phase: view.phase === 'ready' ? view.phase : 'pending' as const, rebuild: false };
}

async function fillSheet(admin: SupabaseClient, gate: SheetGate, stamp: string) {
  const { data: transcript, error } = await admin.from('session_transcripts').select('text').eq('session_id', gate.sessionId).maybeSingle();
  if (error) throw error;
  const text = transcript?.text?.trim() ?? '';
  const made = text ? await geminiJson(sheetMessages({ title: gate.title, people: gate.speakers, language: gate.localeHint, transcript: text }), sheetSchema) : null;
  const sheet = made ? normalizeSheet(made.json) : null;
  const doneAt = new Date().toISOString();
  const { error: writeError } = await admin.from('session_sheets').update({
    status: sheet ? 'done' : 'failed',
    content: sheet,
    model: made?.model ?? null,
    error: sheet ? null : text ? 'invalid_output' : 'no_transcript',
    completed_at: doneAt,
    updated_at: doneAt,
  }).eq('session_id', gate.sessionId).eq('status', 'processing').eq('requested_at', stamp);
  if (writeError) throw writeError;
}

async function claimSheet(admin: SupabaseClient, gate: SheetGate): Promise<string | null> {
  const now = new Date();
  const stamp = now.toISOString();
  const inserted = await admin.from('session_sheets').insert({
    session_id: gate.sessionId,
    event_id: gate.eventId,
    status: 'processing',
    attempts: 1,
    requested_at: stamp,
    updated_at: stamp,
  }).select('session_id');
  if (!inserted.error) return stamp;
  if (inserted.error.code !== '23505') throw inserted.error;
  return takeOver(admin, gate.sessionId, stamp, now);
}

async function takeOver(admin: SupabaseClient, sessionId: string, stamp: string, now: Date): Promise<string | null> {
  const { data: current, error } = await admin.from('session_sheets').select('status, attempts, requested_at').eq('session_id', sessionId).maybeSingle();
  if (error) throw error;
  if (!current) return null;
  const status = current.status as SheetStatus;
  if (!canRebuildSheet({ hasTranscript: true, status, attempts: current.attempts, requestedAt: current.requested_at, now: now.getTime() })) return null;
  let update = admin.from('session_sheets').update({
    status: 'processing',
    attempts: current.attempts + 1,
    requested_at: stamp,
    updated_at: stamp,
    error: null,
    completed_at: null,
  }).eq('session_id', sessionId).eq('status', status).eq('attempts', current.attempts);
  if (status === 'processing') {
    const cutoff = new Date(now.getTime() - SHEET_STALE_MS).toISOString();
    update = current.requested_at ? update.lt('requested_at', cutoff) : update.is('requested_at', null);
  } else {
    update = update.lt('attempts', SUMMARY_LIMITS.sheetAttempts);
  }
  const { data, error: updateError } = await update.select('session_id');
  if (updateError) throw updateError;
  return data && data.length > 0 ? stamp : null;
}
