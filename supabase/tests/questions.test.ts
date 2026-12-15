import { freshDb, type Db } from './db';
import { ana, bora, dejan, failure, seedEvent } from './fixtures';

let db: Db;
let liveId: string;

beforeEach(async () => {
  db = await freshDb();
  const { eventId } = await seedEvent(db);
  // Prozor koji sadrži trenutak testa, u istoj zoni kao triger.
  const began = await db.query<{ day: string; clock: string }>(
    `select (timezone('Europe/Belgrade', now() - interval '10 minutes'))::date::text as day,
            (timezone('Europe/Belgrade', now() - interval '10 minutes'))::time::text as clock`,
  );
  await db.query('update public.events set starts_on = $2::date, days = 2, features = $3::jsonb where id = $1', [
    eventId,
    began.rows[0].day,
    '{}',
  ]);
  const session = await db.query<{ id: string }>(
    'insert into public.event_sessions (event_id, title, day, start_time, duration_min) values ($1, $2, 1, $3::time, 60) returning id',
    [eventId, 'Uživo', began.rows[0].clock],
  );
  liveId = session.rows[0].id;
});

afterEach(async () => {
  await db.close();
});

function ask(user: string, body: string, sessionId = liveId) {
  return db.as(user, () =>
    db.query<{ id: string }>('insert into public.session_questions (session_id, user_id, body) values ($1, $2, $3) returning id', [sessionId, user, body]),
  );
}

describe('pitanja publike', () => {
  it('dva učesnika vide pitanje jedan drugog, a glas se broji jednom', async () => {
    const asked = await ask(ana, '  Kako krenuti?  ');
    const id = asked.rows[0].id;
    await db.as(bora, () => db.query('insert into public.session_question_votes (question_id, user_id) values ($1, $2)', [id, bora]));
    const again = await failure(() => db.as(bora, () => db.query('insert into public.session_question_votes (question_id, user_id) values ($1, $2)', [id, bora])));
    expect(again).toMatch(/duplicate key|unique/i);

    const seen = await db.as(bora, () =>
      db.query<{ body: string; display_name: string; vote_count: number }>('select body, display_name, vote_count from public.session_questions'),
    );
    expect(seen.rows).toEqual([{ body: 'Kako krenuti?', display_name: 'Ana Petrović', vote_count: 1 }]);
    const author = await db.as(ana, () => db.query<{ vote_count: number }>('select vote_count from public.session_questions'));
    expect(author.rows[0].vote_count).toBe(1);
  });

  it('sakriveno pitanje učesnik ne vidi, a status menja samo server', async () => {
    const asked = await ask(ana, 'Vidljivo');
    const id = asked.rows[0].id;
    expect(await failure(() => db.as(ana, () => db.query("update public.session_questions set status = 'hidden'")))).toMatch(/permission denied/);
    await db.query("update public.session_questions set status = 'hidden' where id = $1", [id]);
    const hidden = await db.as(bora, () => db.query('select id from public.session_questions'));
    expect(hidden.rows).toEqual([]);
    expect(await failure(() => db.as(bora, () => db.query('insert into public.session_question_votes (question_id, user_id) values ($1, $2)', [id, bora]))))
      .toMatch(/Sakriveno/);
  });

  it('pitanje staje van predavanja, bez qa, i od nekog ko nije na eventu', async () => {
    await db.query('update public.event_sessions set duration_min = 5 where id = $1', [liveId]);
    await db.query("update public.events set features = '{\"qa\": false}'::jsonb where id = (select event_id from public.event_sessions where id = $1)", [liveId]);
    expect(await failure(() => ask(ana, 'Ne sad'))).toMatch(/nisu uključena/);

    await db.query("update public.events set features = '{}'::jsonb where id = (select event_id from public.event_sessions where id = $1)", [liveId]);
    await db.query('update public.event_sessions set duration_min = 1, start_time = $2::time where id = $1', [
      liveId,
      (await db.query<{ clock: string }>("select (timezone('Europe/Belgrade', now() - interval '30 minutes'))::time::text as clock")).rows[0].clock,
    ]);
    expect(await failure(() => ask(ana, 'Kasno'))).toMatch(/dok predavanje traje/);

    await db.query('update public.event_sessions set duration_min = 90, start_time = $2::time where id = $1', [
      liveId,
      (await db.query<{ clock: string }>("select (timezone('Europe/Belgrade', now() - interval '5 minutes'))::time::text as clock")).rows[0].clock,
    ]);
    expect(await failure(() => ask(dejan, 'Sa strane'))).toMatch(/učesnici eventa/);
    expect(await failure(() => db.as(ana, () => db.query('insert into public.session_questions (session_id, user_id, body) values ($1, $2, $3)', [liveId, bora, 'Tuđe']))))
      .toMatch(/svoje ime/);
  });

  it('tekst je od 1 do 500 znakova', async () => {
    expect(await failure(() => ask(ana, '   '))).not.toBeNull();
    expect(await failure(() => ask(ana, 'a'.repeat(501)))).not.toBeNull();
  });
});
