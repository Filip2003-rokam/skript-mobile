import { countPhrase } from './countPhrase';

const notes = { one: 'beleška', few: 'beleške', many: 'beleški' };

describe('countPhrase', () => {
  it('sklanja srpski broj', () => {
    expect(countPhrase(1, notes, 'sr')).toBe('1 beleška');
    expect(countPhrase(3, notes, 'sr')).toBe('3 beleške');
    expect(countPhrase(5, notes, 'sr')).toBe('5 beleški');
    expect(countPhrase(11, notes, 'sr')).toBe('11 beleški');
    expect(countPhrase(22, notes, 'sr')).toBe('22 beleške');
  });

  it('engleski razlikuje jedninu', () => {
    expect(countPhrase(1, { one: 'note', few: 'notes', many: 'notes' }, 'en')).toBe('1 note');
    expect(countPhrase(4, { one: 'note', few: 'notes', many: 'notes' }, 'en')).toBe('4 notes');
  });
});
