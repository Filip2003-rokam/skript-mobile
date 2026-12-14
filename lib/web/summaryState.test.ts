import { limitReached, latestSavedSummary, sheetPhase, sessionHasEnded, topicAllowed, topicUncovered } from './summaryState';
import { ALL_TOPICS, type SavedSummary } from './summaryTypes';

const saved = (created: string): SavedSummary => ({
  topic: ALL_TOPICS,
  role: 'founder',
  goal: 'steps',
  locale: 'sr',
  content: { summary: 'x', for_you: ['a'], topic_covered: true },
  created_at: created,
});

describe('stanje ličnih beleški', () => {
  it('bez transkripta nema kartice, a neuspeo list posle tri pokušaja ostaje neuspeo', () => {
    expect(sheetPhase({ hasTranscript: false, status: null, attempts: 0 })).toBe('hidden');
    expect(sheetPhase({ hasTranscript: true, status: null, attempts: 0 })).toBe('pending');
    expect(sheetPhase({ hasTranscript: true, status: 'done', attempts: 1 })).toBe('ready');
    expect(sheetPhase({ hasTranscript: true, status: 'failed', attempts: 3 })).toBe('failed');
    expect(sheetPhase({ hasTranscript: true, status: 'failed', attempts: 1 })).toBe('pending');
  });

  it('limit, nepokrivena tema i poslednji sačuvan sažetak', () => {
    expect(limitReached(2)).toBe(false);
    expect(limitReached(3)).toBe(true);
    expect(topicUncovered({ summary: 'nema', for_you: ['a'], topic_covered: false })).toBe(true);
    expect(latestSavedSummary([saved('2026-01-01T00:00:00Z'), saved('2026-06-01T00:00:00Z')])?.created_at).toBe('2026-06-01T00:00:00Z');
    expect(topicAllowed(ALL_TOPICS, [])).toBe(true);
    expect(topicAllowed('t1', [{ id: 't2' }])).toBe(false);
  });

  it('predavanje pre početka nije završeno, a posle kraja jeste', () => {
    const session = { day: 1, start_time: '10:00', duration_min: 30 };
    expect(sessionHasEnded('2026-12-20', 1, session, new Date(2026, 11, 20, 9, 0))).toBe(false);
    expect(sessionHasEnded('2026-12-20', 1, session, new Date(2026, 11, 20, 10, 40))).toBe(true);
    expect(sessionHasEnded('2026-12-01', 1, session, new Date(2026, 11, 20, 9, 0))).toBe(true);
  });
});
