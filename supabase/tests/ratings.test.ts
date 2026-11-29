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

function rate(user: string, sessionId: string, stars: number, comment: string | null = null) {
  return db.as(user, () =>
    db.query(
      `insert into public.session_ratings (user_id, session_id, stars, comment) values ($1, $2, $3, $4)
       on conflict (user_id, session_id) do update set stars = excluded.stars, comment = excluded.comment`,
      [user, sessionId, stars, comment],
    ),
  );
}

describe('ocene predavanja', () => {
  it('učesnik oceni predavanje koje je počelo i posle promeni ocenu', async () => {
    await rate(ana, pastId, 3, '  Dobro  ');
    await rate(ana, pastId, 5, '');
    const mine = await db.as(ana, () => db.query<{ stars: number; comment: string | null }>('select stars, comment from public.session_ratings'));
    expect(mine.rows).toEqual([{ stars: 5, comment: null }]);
  });

  it('ocenu vidi samo onaj ko je dao', async () => {
    await rate(ana, pastId, 4, 'Korisno');
    const theirs = await db.as(bora, () => db.query('select * from public.session_ratings'));
    expect(theirs.rows).toHaveLength(0);
    const guest = await failure(() => db.asAnon(() => db.query('select * from public.session_ratings')));
    expect(guest).toMatch(/permission denied/);
  });

  it('ne može u tuđe ime, ni pre početka, ni sa drugog eventa', async () => {
    expect(await failure(() => db.as(ana, () => db.query('insert into public.session_ratings (user_id, session_id, stars) values ($1, $2, 4)', [bora, pastId]))))
      .not.toBeNull();
    expect(await failure(() => rate(ana, futureId, 4))).toMatch(/kad počne/);
    expect(await failure(() => rate(dejan, pastId, 4))).toMatch(/učesnici eventa/);
  });

  it('ocena je od 1 do 5, a komentar najviše 500 znakova', async () => {
    expect(await failure(() => rate(ana, pastId, 0))).not.toBeNull();
    expect(await failure(() => rate(ana, pastId, 6))).not.toBeNull();
    expect(await failure(() => rate(ana, pastId, 4, 'a'.repeat(501)))).not.toBeNull();
  });

  it('ocena se ne briše sa telefona', async () => {
    await rate(ana, pastId, 4);
    expect(await failure(() => db.as(ana, () => db.query('delete from public.session_ratings')))).toMatch(/permission denied/);
  });
});
