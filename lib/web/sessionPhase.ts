// Deo connectlog sessionTypes.ts koji homeFeed koristi. Ručni start i satnica daju istu fazu.

export type SessionPhase = 'scheduled' | 'live' | 'qa' | 'ended';

export const LIVE_AUTO_CLOSE_HOURS_DEFAULT = 4;

type PhaseSession = {
  started_at?: string | null;
  ended_at?: string | null;
  qa_opened_at?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  phase?: string | null;
};

function sessionLiveState(session: PhaseSession, now: number, autoCloseHours: number): 'idle' | 'live' | 'ended' {
  if (!session.started_at) return 'idle';
  if (session.ended_at) return 'ended';
  const started = Date.parse(session.started_at);
  if (!Number.isFinite(started)) return 'idle';
  if (now >= started + autoCloseHours * 60 * 60 * 1000) return 'ended';
  return 'live';
}

export function sessionPhase(
  session: PhaseSession,
  now = Date.now(),
  autoCloseHours = LIVE_AUTO_CLOSE_HOURS_DEFAULT,
): SessionPhase {
  if (session.started_at) {
    if (session.ended_at || sessionLiveState(session, now, autoCloseHours) === 'ended') return 'ended';
    if (session.qa_opened_at) return 'qa';
    return 'live';
  }

  const start = session.starts_at ? Date.parse(session.starts_at) : Number.NaN;
  const end = session.ends_at ? Date.parse(session.ends_at) : Number.NaN;
  if (Number.isFinite(start) && Number.isFinite(end)) {
    if (now < start) return 'scheduled';
    if (now < end) return 'live';
    return 'ended';
  }

  if (session.phase === 'scheduled' || session.phase === 'live' || session.phase === 'qa' || session.phase === 'ended') {
    return session.phase;
  }
  return 'scheduled';
}
