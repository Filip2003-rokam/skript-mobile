// Lične beleške. action state: da li je list spreman. action generate: sažetak iz lista, nikad iz transkripta ka telefonu.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { isFeatureEnabled, parseEventFeatures } from '../../../lib/web/eventFeatures.ts';
import { guestPrompt, normalizeGuestSummary, normalizeSheet, sheetMessages, topicName, type SessionSheet } from './summarySheet.ts';
import { isSummaryChoice, sessionHasEnded, sheetPhase, topicAllowed, type SummaryChoice } from './summaryState.ts';
import { ALL_TOPICS, SUMMARY_LIMITS } from './summaryTypes.ts';
import { geminiJson, sheetSchema, summarySchema } from './gemini.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (request.method !== 'POST') return json({ error: 'invalid_body' }, 400);
  try {
    const admin = serviceClient();
    const userId = await callerId(admin, request);
    if (!userId) return json({ error: 'signed_out' }, 401);
    const body = await request.json().catch(() => null) as { action?: unknown; session_id?: unknown; topic?: unknown; role?: unknown; goal?: unknown; locale?: unknown } | null;
    const sessionId = typeof body?.session_id === 'string' ? body.session_id : '';
    if (!sessionId) return json({ error: 'invalid_body' }, 400);
    const gate = await loadGate(admin, userId, sessionId);
    if ('error' in gate) return json({ available: false, error: gate.error }, gate.status);
    if (body?.action === 'state') return json(await readState(admin, gate));
    if (body?.action !== 'generate') return json({ error: 'invalid_body' }, 400);
    const choice = { topic: body.topic, role: body.role, goal: body.goal, locale: body.locale };
    if (!isSummaryChoice(choice)) return json({ error: 'invalid_choice' }, 400);
    const made = await generate(admin, gate, choice);
    if ('error' in made) return json(made, made.error === 'ai_failed' ? 502 : made.error === 'summary_limit' || made.error === 'rate_limited' ? 429 : made.error === 'sheet_not_ready' ? 409 : 400);
    return json(made);
  } catch (cause) {
    console.error(cause instanceof Error ? cause.message : cause);
    return json({ error: 'ai_failed' }, 500);
  }
});

type Gate = {
  userId: string;
  sessionId: string;
  eventId: string;
  title: string;
  speakers: string[];
  localeHint: string;
};

async function loadGate(admin: SupabaseClient, userId: string, sessionId: string): Promise<Gate | { error: string; status: number }> {
  const { data: session, error } = await admin.from('event_sessions').select('id, event_id, title, day, start_time, duration_min, speakers').eq('id', sessionId).maybeSingle();
  if (error) throw error;
  if (!session) return { error: 'not_available', status: 404 };
  const { data: event, error: eventError } = await admin.from('events').select('starts_on, days, features, access_mode').eq('id', session.event_id).maybeSingle();
  if (eventError) throw eventError;
  if (!event) return { error: 'not_available', status: 404 };
  const { data: seat } = await admin.from('event_attendees').select('id').eq('event_id', session.event_id).eq('user_id', userId).maybeSingle();
  if (!seat) return { error: 'not_attendee', status: 403 };
  if (!isFeatureEnabled(parseEventFeatures(event.features), 'summaries', event.access_mode)) return { error: 'summaries_off', status: 403 };
  if (!sessionHasEnded(event.starts_on, event.days, session)) return { error: 'not_ended', status: 403 };
  return { userId, sessionId, eventId: session.event_id, title: session.title, speakers: session.speakers ?? [], localeHint: 'sr' };
}

async function readState(admin: SupabaseClient, gate: Gate) {
  const phase = await ensureSheet(admin, gate);
  const topics = phase.sheet?.topics.map((topic) => ({ id: topic.id, name: topic.name })) ?? [];
  const saved = await savedRows(admin, gate);
  if (phase.phase === 'hidden') return { available: false };
  return { available: true, sheet: phase.phase, topics, saved, limit: SUMMARY_LIMITS.perSession };
}

async function generate(admin: SupabaseClient, gate: Gate, choice: SummaryChoice) {
  const existing = (await savedRows(admin, gate)).find((row) => row.topic === choice.topic && row.role === choice.role && row.goal === choice.goal && row.locale === choice.locale);
  if (existing) return { summary: existing.content, saved: true };
  const count = (await savedRows(admin, gate)).length;
  if (count >= SUMMARY_LIMITS.perSession) return { error: 'summary_limit' };
  if (await dayCount(admin, gate.userId) >= SUMMARY_LIMITS.perDay) return { error: 'rate_limited' };
  const phase = await ensureSheet(admin, gate);
  if (phase.phase !== 'ready' || !phase.sheet) return { error: 'sheet_not_ready' };
  if (!topicAllowed(choice.topic, phase.sheet.topics)) return { error: 'invalid_choice' };
  const name = choice.topic === ALL_TOPICS ? null : topicName(phase.sheet, choice.topic);
  const made = await geminiJson(guestPrompt({ sheet: phase.sheet, sessionTitle: gate.title, topicName: name, role: choice.role, goal: choice.goal, locale: choice.locale }), summarySchema);
  const summary = made ? normalizeGuestSummary(made.json) : null;
  if (!summary || !made) return { error: 'ai_failed' };
  const { error } = await admin.from('session_summaries').insert({
    event_id: gate.eventId,
    session_id: gate.sessionId,
    user_id: gate.userId,
    topic: choice.topic,
    role: choice.role,
    goal: choice.goal,
    locale: choice.locale,
    content: summary,
    model: made.model,
  });
  if (error) throw error;
  await admin.from('summary_runs').insert({ user_id: gate.userId, event_id: gate.eventId });
  return { summary, saved: false };
}

async function ensureSheet(admin: SupabaseClient, gate: Gate): Promise<{ phase: 'hidden' | 'pending' | 'ready' | 'failed'; sheet: SessionSheet | null }> {
  const { data: transcript } = await admin.from('session_transcripts').select('text').eq('session_id', gate.sessionId).maybeSingle();
  const { data: row } = await admin.from('session_sheets').select('status, attempts, content').eq('session_id', gate.sessionId).maybeSingle();
  const status = (row?.status ?? null) as 'processing' | 'done' | 'failed' | null;
  const attempts = row?.attempts ?? 0;
  let phase = sheetPhase({ hasTranscript: Boolean(transcript?.text?.trim()), status, attempts });
  if (phase === 'ready') return { phase, sheet: (row?.content ?? null) as SessionSheet | null };
  if (phase !== 'pending' || !transcript?.text?.trim()) return { phase, sheet: null };
  const made = await geminiJson(sheetMessages({ title: gate.title, people: gate.speakers, language: gate.localeHint, transcript: transcript.text }), sheetSchema);
  const sheet = made ? normalizeSheet(made.json) : null;
  const nextStatus = sheet ? 'done' : 'failed';
  const nextAttempts = attempts + 1;
  await admin.from('session_sheets').upsert({
    session_id: gate.sessionId,
    event_id: gate.eventId,
    status: nextStatus,
    content: sheet,
    model: made?.model ?? null,
    attempts: nextAttempts,
    error: sheet ? null : 'invalid_output',
    requested_at: new Date().toISOString(),
    completed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  phase = sheetPhase({ hasTranscript: true, status: nextStatus, attempts: nextAttempts });
  return { phase, sheet };
}

async function savedRows(admin: SupabaseClient, gate: Gate) {
  const { data, error } = await admin.from('session_summaries').select('topic, role, goal, locale, content, created_at').eq('session_id', gate.sessionId).eq('user_id', gate.userId);
  if (error) throw error;
  return data ?? [];
}

async function dayCount(admin: SupabaseClient, userId: string): Promise<number> {
  const { data, error } = await admin.from('summary_runs').select('id').eq('user_id', userId).gte('created_at', startOfBelgradeDay());
  if (error) throw error;
  return data?.length ?? 0;
}

function startOfBelgradeDay(now = new Date()): string {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Belgrade', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const midnight = new Date(`${day}T00:00:00.000Z`);
  const offset = zoneOffset(midnight);
  let start = new Date(midnight.getTime() - offset);
  const atStart = zoneOffset(start);
  if (atStart !== offset) start = new Date(midnight.getTime() - atStart);
  return start.toISOString();
}

function zoneOffset(date: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Belgrade', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  let hour = pick('hour');
  if (hour === 24) hour = 0;
  return Date.UTC(pick('year'), pick('month') - 1, pick('day'), hour, pick('minute'), pick('second')) - date.getTime();
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

function serviceClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Service role klijent nije podešen.');
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function callerId(admin: SupabaseClient, request: Request): Promise<string | null> {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user.id;
}
