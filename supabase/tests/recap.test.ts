import { freshDb, type Db } from './db';
import { ana, dejan, failure, seedEvent } from './fixtures';

let db: Db;
let eventId: string;

const content = {
  messages: ['Novac se traži rano.'],
  examples: ['Šta je rečeno o finansiranju?'],
  stats: { sessions: 1, speakers: 1, speech_seconds: 1800, words: 4 },
  sessions: [{ id: 's', title: 'Uvod', stage_name: 'A', starts_at: '10:00', speakers: ['Ana'] }],
};

beforeEach(async () => {
  db = await freshDb();
  ({ eventId } = await seedEvent(db));
  await db.query('insert into public.event_recaps (event_id, content, published_at) values ($1, $2::jsonb, now())', [eventId, JSON.stringify(content)]);
});

afterEach(async () => {
  await db.close();
});

describe('rekap', () => {
  it('učesnik čita rekap tek kad je objavljen, a neko van eventa ne', async () => {
    const hidden = await db.as(ana, () => db.query('select event_id from public.event_recaps'));
    expect(hidden.rows).toEqual([]);
    await db.query('update public.events set recap_published = true where id = $1', [eventId]);
    const seen = await db.as(ana, () => db.query<{ content: { messages: string[] } }>('select content from public.event_recaps'));
    expect(seen.rows[0].content.messages).toEqual(['Novac se traži rano.']);
    const outsider = await db.as(dejan, () => db.query('select event_id from public.event_recaps'));
    expect(outsider.rows).toEqual([]);
    expect(await failure(() => db.asAnon(() => db.query('select event_id from public.event_recaps')))).toMatch(/permission denied/);
    expect(await failure(() => db.as(ana, () => db.query('update public.event_recaps set published_at = null')))).toMatch(/permission denied/);
  });
});
