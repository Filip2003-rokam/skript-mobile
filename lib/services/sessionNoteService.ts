import { supabase } from '../supabase';
import type { SessionNoteDraft } from './voiceNoteService';

export type SessionNote = {
  id: string;
  sessionId: string;
  sessionTitle: string;
  eventId: string | null;
  eventName: string | null;
  summary: string;
  takeaways: string[];
  createdAt: string;
};

type Row = {
  id: string;
  session_id: string;
  event_id: string | null;
  summary: string;
  takeaways: string[] | null;
  created_at: string;
  event_sessions: { title: string } | { title: string }[] | null;
  events: { name: string } | { name: string }[] | null;
};

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

// Moje beleške sa predavanja, najnovija prva. RLS vraća samo moje.
export async function listMySessionNotes(): Promise<SessionNote[]> {
  const { data, error } = await supabase
    .from('session_notes')
    .select('id, session_id, event_id, summary, takeaways, created_at, event_sessions(title), events(name)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as Row[]).map((row) => ({
    id: row.id,
    sessionId: row.session_id,
    sessionTitle: one(row.event_sessions)?.title ?? '',
    eventId: row.event_id,
    eventName: one(row.events)?.name ?? null,
    summary: row.summary,
    takeaways: row.takeaways ?? [],
    createdAt: row.created_at,
  }));
}

// event_id popunjava triger iz predavanja; telefon šalje samo predavanje i tekst.
export async function saveSessionNote(sessionId: string, draft: SessionNoteDraft): Promise<void> {
  const { error } = await supabase.from('session_notes').insert({
    session_id: sessionId,
    summary: draft.summary,
    takeaways: draft.takeaways,
    transcript: draft.transcript || null,
  });
  if (error) throw error;
}

export async function deleteSessionNote(id: string): Promise<void> {
  const { error } = await supabase.from('session_notes').delete().eq('id', id);
  if (error) throw error;
}
