import { parseSessionNote } from './session.ts';

function equal(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`${JSON.stringify(actual)} !== ${JSON.stringify(expected)}`);
}

Deno.test('beleška sa predavanja: najviše tri stavke, prazne se preskaču', () => {
  const raw = '```json\n{"transcript":"x","summary":" Bitno ","takeaways":["a","","b","c","d"]}\n```';
  equal(parseSessionNote(raw), { summary: 'Bitno', takeaways: ['a', 'b', 'c'], transcript: 'x' });
});

Deno.test('beleška bez sažetka ili pokvaren JSON je null', () => {
  equal(parseSessionNote('{"summary":"","takeaways":[]}'), null);
  equal(parseSessionNote('nije json'), null);
});
