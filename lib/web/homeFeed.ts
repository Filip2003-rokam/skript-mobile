import { sessionPhase, type SessionPhase } from './sessionPhase';

export type SummaryListStatus = 'ready' | 'preparing' | 'not_recorded' | 'unavailable';

/** Fields the home feed needs in order to sort talks. Callers may pass a full event session. */
export type HomeFeedSession = {
  id: string;
  kind?: string | null;
  starts_at: string;
  ends_at?: string | null;
  started_at?: string | null;
  ended_at?: string | null;
  qa_opened_at?: string | null;
  phase?: string | null;
};

export type HomeFeedSelection<T extends HomeFeedSession> = {
  /** Ended talks whose sheet is ready, newest end first. The first is the featured card. */
  ready: T[];
  /** Ended talks whose sheet is still being prepared, newest end first. */
  preparing: T[];
  /** Live and Q&A talks, soonest start first. */
  live: T[];
  /** At most three talks that have not started, soonest first. Always filled, even beside live. */
  upcoming: T[];
  /** A talk has gone live or ended. Breaks do not count. */
  started: boolean;
};

function isBreak(session: HomeFeedSession): boolean {
  return session.kind === 'break';
}

function phaseOf(session: HomeFeedSession, now: number): SessionPhase {
  return sessionPhase(session, now);
}

function startMs(session: HomeFeedSession): number {
  const n = Date.parse(session.starts_at);
  return Number.isFinite(n) ? n : Number.POSITIVE_INFINITY;
}

function endMs(session: HomeFeedSession): number {
  const raw = session.ended_at || session.ends_at;
  const n = raw ? Date.parse(raw) : Number.NaN;
  return Number.isFinite(n) ? n : 0;
}

function byStart(a: HomeFeedSession, b: HomeFeedSession): number {
  return startMs(a) - startMs(b);
}

function byEndDesc(a: HomeFeedSession, b: HomeFeedSession): number {
  return endMs(b) - endMs(a) || startMs(b) - startMs(a);
}

/**
 * Splits the agenda into the home sections.
 * Breaks are left out. "Ready" and "preparing" exist only when summaries are on,
 * and only for talks that have already ended.
 */
export function selectHomeFeed<T extends HomeFeedSession>(input: {
  sessions: readonly T[];
  summariesOn: boolean;
  summaryStatusById?: ReadonlyMap<string, SummaryListStatus | null | undefined>;
  now?: number;
}): HomeFeedSelection<T> {
  const now = input.now ?? Date.now();
  const talks = input.sessions.filter((session) => !isBreak(session));
  const statusOf = (session: T) => input.summaryStatusById?.get(session.id) ?? null;

  const ready = input.summariesOn
    ? talks.filter((session) => phaseOf(session, now) === 'ended' && statusOf(session) === 'ready').sort(byEndDesc)
    : [];
  const preparing = input.summariesOn
    ? talks.filter((session) => phaseOf(session, now) === 'ended' && statusOf(session) === 'preparing').sort(byEndDesc)
    : [];
  const live = talks
    .filter((session) => {
      const phase = phaseOf(session, now);
      return phase === 'live' || phase === 'qa';
    })
    .sort(byStart);
  const upcoming = talks
    .filter((session) => phaseOf(session, now) === 'scheduled')
    .sort(byStart)
    .slice(0, 3);

  return {
    ready,
    preparing,
    live,
    upcoming,
    started: talks.some((session) => phaseOf(session, now) !== 'scheduled'),
  };
}

/** No notes, live talks, or upcoming talks. The home then opens "About this event". */
export function homeFeedIsEmpty(selection: HomeFeedSelection<HomeFeedSession>): boolean {
  return (
    selection.ready.length === 0 &&
    selection.preparing.length === 0 &&
    selection.live.length === 0 &&
    selection.upcoming.length === 0
  );
}
