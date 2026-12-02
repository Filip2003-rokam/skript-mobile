import { normalizeName, similarContacts } from './contactMatch';

const contacts = [
  { id: '1', fullName: 'Marko Ilić', eventId: 'summit' },
  { id: '2', fullName: 'Marko Petrović', eventId: 'other' },
  { id: '3', fullName: 'Đorđe Marković', eventId: 'summit' },
  { id: '4', fullName: 'Sofia Reed', eventId: 'summit' },
];

describe('poređenje imena', () => {
  it('ne gleda kvačice ni velika slova', () => {
    expect(normalizeName('Marko ILIĆ')).toEqual(['marko', 'ilic']);
    expect(normalizeName('Đorđe')).toEqual(['djordje']);
  });

  it('puno ime nađe tačno jednog', () => {
    expect(similarContacts('Marko Ilic', contacts, 'summit').map((c) => c.id)).toEqual(['1']);
  });

  it('samo ime nađe sve sa tim imenom, prvo sa istog eventa', () => {
    expect(similarContacts('Marko', contacts, 'other').map((c) => c.id)).toEqual(['2', '1']);
  });

  it('ne poklapa deo reči ni prazno ime', () => {
    expect(similarContacts('Mark', contacts, 'summit')).toEqual([]);
    expect(similarContacts('', contacts, 'summit')).toEqual([]);
    expect(similarContacts('Ana Jović', contacts, 'summit')).toEqual([]);
  });
});
