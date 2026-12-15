import { sessionInSpan } from './sessionSpan';

describe('predavanje van trajanja eventa', () => {
  it('dan veći od events.days ne ulazi u prikaz, dan 1 ulazi', () => {
    expect(sessionInSpan(2, 1)).toBe(false);
    expect(sessionInSpan(1, 1)).toBe(true);
    expect(sessionInSpan(null, 1)).toBe(true);
    expect(sessionInSpan(2, 2)).toBe(true);
  });
});
