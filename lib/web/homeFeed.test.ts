import { homeFeedIsEmpty, selectHomeFeed, type HomeFeedSession, type SummaryListStatus } from './homeFeed';

const now = Date.parse('2026-11-14T12:00:00.000Z');

function talk(id: string, start: string, end: string, extra: Partial<HomeFeedSession> = {}): HomeFeedSession {
  return { id, kind: 'talk', starts_at: start, ends_at: end, ...extra };
}

function select(sessions: HomeFeedSession[], statuses: Record<string, SummaryListStatus> = {}, summariesOn = true) {
  return selectHomeFeed({
    sessions,
    summariesOn,
    summaryStatusById: new Map(Object.entries(statuses)),
    now,
  });
}

describe('selectHomeFeed', () => {
  it('puts a ready sheet on the notes list, newest end first', () => {
    const early = talk('early', '2026-11-14T08:00:00.000Z', '2026-11-14T09:00:00.000Z');
    const late = talk('late', '2026-11-14T09:00:00.000Z', '2026-11-14T10:30:00.000Z');
    const recorded = talk('recorded', '2026-11-14T07:00:00.000Z', '2026-11-14T08:00:00.000Z');
    const feed = select([early, late, recorded], {
      early: 'ready',
      late: 'ready',
      recorded: 'not_recorded',
    });
    expect(feed.ready.map((session) => session.id)).toEqual(['late', 'early']);
  });

  it('keeps a preparing sheet out of the ready list', () => {
    const session = talk('prep', '2026-11-14T08:00:00.000Z', '2026-11-14T09:00:00.000Z');
    const feed = select([session], { prep: 'preparing' });
    expect(feed.preparing.map((item) => item.id)).toEqual(['prep']);
    expect(feed.ready).toEqual([]);
  });

  it('groups a talk in progress and an open Q&A as live', () => {
    const live = talk('live', '2026-11-14T11:00:00.000Z', '2026-11-14T13:00:00.000Z');
    const qa = talk('qa', '2026-11-14T11:30:00.000Z', '2026-11-14T13:00:00.000Z', {
      started_at: '2026-11-14T11:30:00.000Z',
      qa_opened_at: '2026-11-14T11:45:00.000Z',
    });
    const feed = select([qa, live]);
    expect(feed.live.map((session) => session.id)).toEqual(['live', 'qa']);
    expect(feed.started).toBe(true);
  });

  it('lists scheduled talks under upcoming, three at most, soonest first', () => {
    const sessions = ['15:00', '18:00', '14:00', '16:00'].map((hour) =>
      talk(hour, `2026-11-14T${hour}:00.000Z`, `2026-11-14T${hour.slice(0, 2)}:45:00.000Z`),
    );
    const feed = select(sessions);
    expect(feed.upcoming.map((session) => session.id)).toEqual(['14:00', '15:00', '16:00']);
    expect(feed.started).toBe(false);
  });

  it('drops live and upcoming when every talk has ended', () => {
    const first = talk('first', '2026-11-14T08:00:00.000Z', '2026-11-14T09:00:00.000Z');
    const second = talk('second', '2026-11-14T09:00:00.000Z', '2026-11-14T10:00:00.000Z');
    const feed = select([first, second], { first: 'ready', second: 'preparing' });
    expect(feed.live).toEqual([]);
    expect(feed.upcoming).toEqual([]);
    expect(feed.ready.map((session) => session.id)).toEqual(['first']);
    expect(feed.preparing.map((session) => session.id)).toEqual(['second']);
    expect(feed.started).toBe(true);
  });

  it('treats a day that has not started as upcoming only', () => {
    const morning = talk('morning', '2026-11-14T13:00:00.000Z', '2026-11-14T14:00:00.000Z');
    const later = talk('later', '2026-11-14T15:00:00.000Z', '2026-11-14T16:00:00.000Z');
    const feed = select([later, morning]);
    expect(feed.started).toBe(false);
    expect(feed.live).toEqual([]);
    expect(feed.ready).toEqual([]);
    expect(feed.preparing).toEqual([]);
    expect(feed.upcoming.map((session) => session.id)).toEqual(['morning', 'later']);
  });

  it('ignores sheet status when summaries are off', () => {
    const ended = talk('ended', '2026-11-14T08:00:00.000Z', '2026-11-14T09:00:00.000Z');
    const live = talk('live', '2026-11-14T11:00:00.000Z', '2026-11-14T13:00:00.000Z');
    const feed = select([ended, live], { ended: 'ready', live: 'preparing' }, false);
    expect(feed.ready).toEqual([]);
    expect(feed.preparing).toEqual([]);
    expect(feed.live.map((session) => session.id)).toEqual(['live']);
  });

  it('is empty when nothing is ready, preparing, live, or scheduled', () => {
    const missed = talk('missed', '2026-11-14T08:00:00.000Z', '2026-11-14T09:00:00.000Z');
    const skipped = talk('skipped', '2026-11-14T09:00:00.000Z', '2026-11-14T10:00:00.000Z');
    const coffee = talk('coffee', '2026-11-14T10:00:00.000Z', '2026-11-14T10:20:00.000Z', { kind: 'break' });
    const feed = select([missed, skipped, coffee], { missed: 'not_recorded', skipped: 'unavailable' });
    expect(feed.ready).toEqual([]);
    expect(feed.preparing).toEqual([]);
    expect(feed.live).toEqual([]);
    expect(feed.upcoming).toEqual([]);
    expect(homeFeedIsEmpty(feed)).toBe(true);
  });

  it('leaves breaks out of every section', () => {
    const coffee = talk('coffee', '2026-11-14T11:00:00.000Z', '2026-11-14T11:30:00.000Z', { kind: 'break' });
    const endedBreak = talk('ended-break', '2026-11-14T08:00:00.000Z', '2026-11-14T08:20:00.000Z', { kind: 'break' });
    const laterBreak = talk('later-break', '2026-11-14T15:00:00.000Z', '2026-11-14T15:20:00.000Z', { kind: 'break' });
    const feed = select([coffee, endedBreak, laterBreak], { 'ended-break': 'ready' });
    expect(feed.live).toEqual([]);
    expect(feed.ready).toEqual([]);
    expect(feed.preparing).toEqual([]);
    expect(feed.upcoming).toEqual([]);
    expect(feed.started).toBe(false);
  });
});
