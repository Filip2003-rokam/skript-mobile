import { eventPhase, localDay } from '../eventPhase';
import type { SessionRow } from '../services/sessionService';
import type { HomeFeedSession, SummaryListStatus } from './homeFeed';

// Sat eventa je lokalni sat telefona, isto kao sessionMark. Početna ne pita session-summary za status.
export function toHomeFeedSession(startsOn: string | null, days: number | null, session: SessionRow, now = new Date()): HomeFeedSession {
  if (!startsOn || !session.start_time) {
    const phase = eventPhase(startsOn, days, now).phase === 'after' ? 'ended' : 'scheduled';
    return { id: session.id, kind: 'talk', starts_at: '', ends_at: null, phase };
  }
  const start = localDay(startsOn);
  start.setDate(start.getDate() + (session.day ?? 1) - 1);
  const [hour, minute] = session.start_time.split(':').map(Number);
  start.setHours(Number.isFinite(hour) ? hour : 0, Number.isFinite(minute) ? minute : 0, 0, 0);
  const end = new Date(start.getTime() + Math.max(session.duration_min ?? 0, 0) * 60_000);
  return { id: session.id, kind: 'talk', starts_at: start.toISOString(), ends_at: end.toISOString() };
}

export function assumeReady(sessions: { id: string }[]): Map<string, SummaryListStatus> {
  return new Map(sessions.map((session) => [session.id, 'ready']));
}
