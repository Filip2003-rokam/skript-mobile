import { readSummaryCard } from './summaryCard';

describe('readSummaryCard', () => {
  it('čita sažetak i stavke', () => {
    expect(readSummaryCard({ summary: 'Kratko.', for_you: ['Jedan', 2, ''] })).toEqual({ summary: 'Kratko.', points: ['Jedan'] });
  });

  it('odbaci red bez teksta', () => {
    expect(readSummaryCard(null)).toBeNull();
    expect(readSummaryCard({ for_you: ['a'] })).toBeNull();
  });
});
