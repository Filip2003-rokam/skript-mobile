import { notesByEvent } from './notesByEvent';

const person = (id: string, eventId: string | null, note: string | null) => ({ id, fullName: id, note, eventId, eventName: eventId ? `E-${eventId}` : null });
const talk = (id: string, eventId: string | null) => ({ id, eventId, eventName: eventId ? `E-${eventId}` : null });

describe('beleške po eventu', () => {
  it('preskače kontakte bez beleške', () => {
    expect(notesByEvent([person('a', '1', ''), person('b', '1', '  '), person('c', '1', null)])).toEqual([]);
  });

  it('grupiše po eventu redom dolaska, a bez eventa ide na kraj', () => {
    const groups = notesByEvent([person('a', null, 'x'), person('b', '2', 'y'), person('c', '1', 'z'), person('d', '2', 'w')]);
    expect(groups.map((group) => [group.key, group.people.map((item) => item.id)])).toEqual([
      ['2', ['b', 'd']],
      ['1', ['c']],
      ['', ['a']],
    ]);
    expect(groups[0].eventName).toBe('E-2');
  });

  it('beleške sa predavanja idu u isti event kao ljudi, i taj event je prvi', () => {
    const groups = notesByEvent([person('a', '2', 'x'), person('b', '1', 'y')], [talk('s1', '1'), talk('s2', '1')]);
    expect(groups.map((group) => [group.key, group.sessions.map((item) => item.id), group.people.map((item) => item.id)])).toEqual([
      ['1', ['s1', 's2'], ['b']],
      ['2', [], ['a']],
    ]);
  });
});
