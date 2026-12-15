import { buildRecapFromSheets, parseRecapContent, recapIsHome } from './recap';

describe('rekap', () => {
  it('objavljen rekap posle eventa preuzima prvi tab', () => {
    const past = { recap_published: true, starts_on: '2020-01-01', days: 1 };
    const live = { recap_published: true, starts_on: '2099-01-01', days: 2 };
    expect(recapIsHome(past, new Date(2026, 11, 15))).toBe(true);
    expect(recapIsHome({ ...past, recap_published: false }, new Date(2026, 11, 15))).toBe(false);
    expect(recapIsHome(live, new Date(2026, 11, 15))).toBe(false);
  });

  it('listovi daju poruke i pitanje o temi, a prazan sadržaj se odbija', () => {
    const made = buildRecapFromSheets(
      [{ id: 's1', title: 'Uvod', room: 'A', speakers: ['Ana'], duration_min: 30, start_time: '10:00' }],
      [{ session_id: 's1', content: { overview: 'Kratko o novcu.', topics: [{ name: 'finansiranje' }] } }],
    );
    expect(made.messages).toEqual(['Kratko o novcu.']);
    expect(made.examples[0]).toContain('finansiranje');
    expect(made.sessions[0].title).toBe('Uvod');
    expect(parseRecapContent(made)?.stats.sessions).toBe(1);
    expect(parseRecapContent({ messages: [] })).toBeNull();
  });
});
