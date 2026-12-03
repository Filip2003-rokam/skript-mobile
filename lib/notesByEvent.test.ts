import { notesByEvent } from './notesByEvent';

const row = (id: string, eventId: string | null, note: string | null) => ({ id, fullName: id, note, eventId, eventName: eventId ? `E-${eventId}` : null });

describe('beleške po eventu', () => {
  it('preskače kontakte bez beleške', () => {
    expect(notesByEvent([row('a', '1', ''), row('b', '1', '  '), row('c', '1', null)])).toEqual([]);
  });

  it('grupiše po eventu redom dolaska, a bez eventa ide na kraj', () => {
    const groups = notesByEvent([row('a', null, 'x'), row('b', '2', 'y'), row('c', '1', 'z'), row('d', '2', 'w')]);
    expect(groups.map((group) => [group.key, group.items.map((item) => item.id)])).toEqual([
      ['2', ['b', 'd']],
      ['1', ['c']],
      ['', ['a']],
    ]);
    expect(groups[0].eventName).toBe('E-2');
  });
});
