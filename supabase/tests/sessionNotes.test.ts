import { freshDb, type Db } from './db';
import { ana, bora, dejan, failure, seedEvent } from './fixtures';

let db: Db;
let eventId: string;
let pastId: string;
let futureId: string;

beforeEach(async () => {
  db = await freshDb();
  ({ eventId } = await seedEvent(db));
  // Svoj raspored, da test ne zavisi od sata: jedno predavanje je bilo juče, drugo je za nedelju dana.
  await db.query('update public.events set starts_on = current_date - 1, days = 10 where id = $1', [eventId]);
  const past = await db.query<{ id: string }>(
    "insert into public.event_sessions (event_id, title, day, start_time) values ($1, 'Juče', 1, '10:00') returning id",
    [eventId],
  );
  const future = await db.query<{ id: string }>(
    "insert into public.event_sessions (event_id, title, day, start_time) values ($1, 'Za nedelju', 9, '10:00') returning id",
    [eventId],
  );
  pastId = past.rows[0].id;
  futureId = future.rows[0].id;
});

afterEach(async () => {
  await db.close();
});

function note(user: string, sessionId: string, summary = 'Kratko', takeaways: string[] = ['Jedan'], otherEvent: string | null = null) {
  return db.as(user, () =>
    db.query('insert into public.session_notes (user_id, session_id, summary, takeaways, event_id) values ($1, $2, $3, $4, $5)', [
      user,
      sessionId,
      summary,
      takeaways,
      otherEvent,
    ]),
  );
}

describe('beleške sa predavanja', () => {
  it('učesnik upiše belešku, a event se popuni iz predavanja', async () => {
    await note(ana, pastId, '  Sažetak  ', ['A', 'B', 'C'], '00000000-0000-4000-8000-000000000999');
    const mine = await db.as(ana, () => db.query<{ summary: string; takeaways: string[]; event_id: string }>('select summary, takeaways, event_id from public.session_notes'));
    expect(mine.rows).toEqual([{ summary: 'Sažetak', takeaways: ['A', 'B', 'C'], event_id: eventId }]);
  });

  it('belešku vidi samo onaj ko ju je napisao', async () => {
    await note(ana, pastId);
    const theirs = await db.as(bora, () => db.query('select * from public.session_notes'));
    expect(theirs.rows).toHaveLength(0);
    expect(await failure(() => db.asAnon(() => db.query('select * from public.session_notes')))).toMatch(/permission denied/);
  });

  it('ne može u tuđe ime, pre početka, van eventa, ni prazna', async () => {
    expect(await failure(() => db.as(ana, () => db.query("insert into public.session_notes (user_id, session_id, summary) values ($1, $2, 'x')", [bora, pastId])))).not.toBeNull();
    expect(await failure(() => note(ana, futureId))).toMatch(/kad predavanje počne/);
    expect(await failure(() => note(dejan, pastId))).toMatch(/učesnici eventa/);
    expect(await failure(() => note(ana, pastId, '   '))).not.toBeNull();
  });

  it('najviše tri stavke, svaka do 300 znakova', async () => {
    expect(await failure(() => note(ana, pastId, 'x', ['1', '2', '3', '4']))).not.toBeNull();
    expect(await failure(() => note(ana, pastId, 'x', ['a'.repeat(301)]))).toMatch(/predugačka/);
  });

  it('beleška se briše, ali ne menja', async () => {
    await note(ana, pastId);
    expect(await failure(() => db.as(ana, () => db.query("update public.session_notes set summary = 'drugo'")))).toMatch(/permission denied/);
    await db.as(ana, () => db.query('delete from public.session_notes'));
    const left = await db.query('select * from public.session_notes');
    expect(left.rows).toHaveLength(0);
  });
});
