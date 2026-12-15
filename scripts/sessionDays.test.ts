import { alignDates, dayNumber } from './sessionDays';

describe('dan predavanja i poravnanje eventa', () => {
  const talks = [
    { starts_at: '2026-10-30T08:00:00+01:00', ends_at: '2026-10-30T09:00:00+01:00' },
    { starts_at: '2026-10-30T12:00:00+01:00', ends_at: '2026-10-30T13:00:00+01:00' },
    { starts_at: '2026-10-31T08:00:00+01:00', ends_at: '2026-10-31T09:30:00+01:00' },
  ];

  it('event mesec dana ranije dobija dan 29, a posle poravnanja dane 1 i 2', () => {
    const oldStart = '2026-10-02';
    expect(dayNumber(oldStart, talks[0].starts_at)).toBe(29);
    expect(dayNumber(oldStart, talks[2].starts_at)).toBe(30);

    const aligned = alignDates(talks);
    expect(aligned).toEqual({ startsOn: '2026-10-30', days: 2 });
    expect(dayNumber(aligned!.startsOn, talks[0].starts_at)).toBe(1);
    expect(dayNumber(aligned!.startsOn, talks[1].starts_at)).toBe(1);
    expect(dayNumber(aligned!.startsOn, talks[2].starts_at)).toBe(2);
  });
});
