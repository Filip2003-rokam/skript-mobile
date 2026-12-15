import { supabase } from '../supabase';
import { readSummaryCard } from '../summaryCard';

export type TalkCard = {
  id: string;
  sessionId: string;
  title: string;
  room: string;
  day: number;
  start: string;
  summary: string;
  points: string[];
  role: string;
  goal: string;
};

type SessionBits = { title?: string; room?: string | null; day?: number | null; start_time?: string | null };
type SessionLink = SessionBits | SessionBits[] | null;

function sessionOf(value: SessionLink): { title: string; room: string; day: number; start: string } {
  const row = Array.isArray(value) ? value[0] : value;
  return {
    title: row?.title ?? '',
    room: row?.room ?? '',
    day: row?.day ?? 1,
    start: String(row?.start_time ?? '').slice(0, 5),
  };
}

function card(id: string, sessionId: string, link: SessionLink, summary: string, points: string[], role = '', goal = ''): TalkCard {
  return { id, sessionId, ...sessionOf(link), summary, points, role, goal };
}

// Sažeci i lične beleške jednog eventa, za ekran Beleške u Moj Skriptu.
export async function listEventTalkNotes(eventId: string): Promise<TalkCard[]> {
  const [summaries, notes] = await Promise.all([
    supabase.from('session_summaries').select('id, session_id, role, goal, content, event_sessions(title, room, day, start_time)').eq('event_id', eventId),
    supabase.from('session_notes').select('id, session_id, summary, takeaways, event_sessions(title, room, day, start_time)').eq('event_id', eventId),
  ]);
  if (summaries.error) throw summaries.error;
  if (notes.error) throw notes.error;

  const cards: TalkCard[] = [];
  for (const row of summaries.data ?? []) {
    const content = readSummaryCard(row.content);
    if (!content) continue;
    cards.push(card(row.id, row.session_id, row.event_sessions as SessionLink, content.summary, content.points, row.role, row.goal));
  }
  for (const row of notes.data ?? []) {
    cards.push(card(row.id, row.session_id, row.event_sessions as SessionLink, row.summary, row.takeaways ?? []));
  }
  return cards;
}
