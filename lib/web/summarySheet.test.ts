import { normalizeGuestSummary, normalizeSheet } from './summarySheet';

describe('oblik lista i sažetka', () => {
  it('list bez tema se odbija, a sažetak bez pokrivene teme ostaje vidljiv', () => {
    expect(normalizeSheet({ topics: [] })).toBeNull();
    const sheet = normalizeSheet({ title: 'Otvaranje', topics: [{ name: 'Cene', summary: 'Pale su.', claims: ['10%'] }] });
    expect(sheet?.topics[0].id).toBe('t1');
    expect(normalizeGuestSummary({ summary: '', for_you: ['a'] })).toBeNull();
    expect(normalizeGuestSummary({ summary: 'Nema te teme.', for_you: ['a', 'b', 'c', 'd'], topic_covered: false })).toEqual({
      summary: 'Nema te teme.',
      for_you: ['a', 'b', 'c'],
      topic_covered: false,
    });
  });
});
