import { createUser, freshDb } from './db';
import { failure } from './fixtures';

const ana = '00000000-0000-4000-8000-0000000000a1';
const bora = '00000000-0000-4000-8000-0000000000b1';

describe('lične beleške', () => {
  it('korisnik vidi samo svoj sažetak, a transkript i list ne čita', async () => {
    const db = await freshDb();
    await createUser(db, ana, 'Ana', 'ana-sazetak@primer.com');
    await createUser(db, bora, 'Bora', 'bora-sazetak@primer.com');
    const event = await db.query<{ id: string }>("insert into public.events (slug, name) values ('sazetak', 'Sažetak') returning id");
    const session = await db.query<{ id: string }>(
      'insert into public.event_sessions (event_id, title) values ($1, $2) returning id',
      [event.rows[0].id, 'Keynote'],
    );
    const content = { summary: 'Kratko', for_you: ['jedno'], topic_covered: true };
    await db.query(
      `insert into public.session_summaries (event_id, session_id, user_id, topic, role, goal, locale, content)
       values ($1, $2, $3, 'all', 'founder', 'steps', 'sr', $4::jsonb)`,
      [event.rows[0].id, session.rows[0].id, ana, JSON.stringify(content)],
    );
    await db.query(
      'insert into public.session_transcripts (session_id, event_id, text) values ($1, $2, $3)',
      [session.rows[0].id, event.rows[0].id, 'Govor.'],
    );
    await db.query(
      "insert into public.session_sheets (session_id, event_id, status) values ($1, $2, 'done')",
      [session.rows[0].id, event.rows[0].id],
    );

    const mine = await db.as(ana, () => db.query<{ topic: string }>('select topic from public.session_summaries'));
    expect(mine.rows.map((row) => row.topic)).toEqual(['all']);
    const theirs = await db.as(bora, () => db.query('select topic from public.session_summaries'));
    expect(theirs.rows).toEqual([]);

    const transcript = await db.as(ana, () => failure(() => db.query('select text from public.session_transcripts')));
    const sheet = await db.as(ana, () => failure(() => db.query('select status from public.session_sheets')));
    expect(transcript).toBeTruthy();
    expect(sheet).toBeTruthy();
    await db.close();
  });
});
