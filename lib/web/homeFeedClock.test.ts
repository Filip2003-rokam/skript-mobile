import { homeFeedIsEmpty, selectHomeFeed } from './homeFeed';
import { assumeReady, toHomeFeedSession } from './homeFeedClock';
import type { SessionRow } from '../services/sessionService';

const session = (patch: Partial<SessionRow>): SessionRow => ({
  id: 'a',
  title: 'A',
  room: null,
  day: 1,
  start_time: '10:00',
  duration_min: 60,
  speakers: [],
  ...patch,
});

describe('toHomeFeedSession', () => {
  const now = new Date(2026, 9, 2, 15, 0, 0);

  it('završeno predavanje ulazi u spremne, a buduće u uskoro', () => {
    const ended = toHomeFeedSession('2026-10-02', 2, session({ id: 'ended', start_time: '10:00' }), now);
    const later = toHomeFeedSession('2026-10-02', 2, session({ id: 'later', start_time: '16:00' }), now);
    const live = toHomeFeedSession('2026-10-02', 2, session({ id: 'live', start_time: '14:30' }), now);
    const feed = selectHomeFeed({
      sessions: [ended, later, live],
      summariesOn: true,
      summaryStatusById: assumeReady([ended, later, live]),
      now: now.getTime(),
    });
    expect(feed.ready.map((item) => item.id)).toEqual(['ended']);
    expect(feed.live.map((item) => item.id)).toEqual(['live']);
    expect(feed.upcoming.map((item) => item.id)).toEqual(['later']);
    expect(homeFeedIsEmpty(feed)).toBe(false);
  });

  it('prazna agenda je prazan feed', () => {
    const feed = selectHomeFeed({ sessions: [], summariesOn: true, now: now.getTime() });
    expect(homeFeedIsEmpty(feed)).toBe(true);
  });
});
