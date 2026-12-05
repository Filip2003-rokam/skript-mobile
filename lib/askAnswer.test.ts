import { toAnswer } from './askAnswer';

describe('toAnswer', () => {
  it('vraća tekst i samo poznate ekrane, bez ponavljanja', () => {
    expect(toAnswer({ answer: ' U 14:30 je Pricing. ', actions: ['agenda', 'hack', 'agenda', 'people'] })).toEqual({
      role: 'model',
      text: 'U 14:30 je Pricing.',
      actions: ['agenda', 'people'],
    });
  });

  it('prazan odgovor nije poruka', () => {
    expect(toAnswer({ answer: '  ' })).toBeNull();
    expect(toAnswer(null)).toBeNull();
  });
});
