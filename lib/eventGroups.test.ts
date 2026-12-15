import { archiveOrder, daysUntil, groupEvents } from './eventGroups';

const now = new Date(2026, 11, 9, 12, 0);
const event = (name: string, starts_on: string | null, days = 1) => ({ name, starts_on, days });

describe('groupEvents', () => {
  it('stavlja event koji traje prvi, pa predstojeće od najbližeg, pa prošle od najnovijeg', () => {
    const groups = groupEvents(
      [
        event('Stari', '2026-10-15'),
        event('Daleki', '2027-04-10', 3),
        event('Sada', '2026-12-08', 2),
        event('Bliski', '2027-02-18', 2),
        event('Skoriji', '2026-12-03', 2),
      ],
      now,
    );
    expect(groups.map((group) => group.phase)).toEqual(['during', 'before', 'after']);
    expect(groups[1].events.map((item) => item.name)).toEqual(['Bliski', 'Daleki']);
    expect(groups[2].events.map((item) => item.name)).toEqual(['Skoriji', 'Stari']);
  });

  it('izostavlja prazne grupe', () => {
    expect(groupEvents([event('Stari', '2026-10-15')], now).map((group) => group.phase)).toEqual(['after']);
  });
});

describe('archiveOrder', () => {
  it('stavi event koji traje na vrh, ostale od najnovijeg', () => {
    const names = archiveOrder(
      [event('Stari', '2026-10-15'), event('Sada', '2026-12-08', 2), event('Noviji', '2026-11-01')],
      now,
    ).map((item) => item.name);
    expect(names).toEqual(['Sada', 'Noviji', 'Stari']);
  });
});

describe('daysUntil', () => {
  it('broji kalendarske dane, bez obzira na sat', () => {
    expect(daysUntil('2026-12-09', now)).toBe(0);
    expect(daysUntil('2026-12-10', new Date(2026, 11, 9, 23, 59))).toBe(1);
    expect(daysUntil('2027-02-18', now)).toBe(71);
  });
});
