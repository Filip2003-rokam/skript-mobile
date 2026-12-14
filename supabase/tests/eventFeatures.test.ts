// Telefon ne sme da menja dodatke ni režim eventa. Čitanje i dalje važi.
import { freshDb, type Db } from './db';
import { ana, failure, seedEvent } from './fixtures';

let db: Db;
let eventId: string;

beforeEach(async () => {
  db = await freshDb();
  ({ eventId } = await seedEvent(db));
});

afterEach(async () => {
  await db.close();
});

describe('dodaci eventa', () => {
  it('prijavljen vidi features i access_mode, ali ne može da ih upiše', async () => {
    const seen = await db.as(ana, () =>
      db.query<{ access_mode: string; features: Record<string, unknown> }>(
        'select access_mode, features from public.events where id = $1',
        [eventId],
      ),
    );
    expect(seen.rows[0].access_mode).toBe('networking');
    expect(seen.rows[0].features).toEqual({});

    expect(
      await failure(() => db.as(ana, () => db.query(`update public.events set features = '{"matching":false}' where id = $1`, [eventId]))),
    ).toMatch(/permission denied/);
    expect(
      await failure(() => db.as(ana, () => db.query(`update public.events set access_mode = 'open' where id = $1`, [eventId]))),
    ).toMatch(/permission denied/);
    expect(
      await failure(() =>
        db.as(ana, () =>
          db.query(
            `update public.events set primary_color = '#fff', description = 'x', end_date = current_date, recap_published = true where id = $1`,
            [eventId],
          ),
        ),
      ),
    ).toMatch(/permission denied/);
    expect(
      await failure(() => db.as(ana, () => db.query(`update public.event_sessions set description = 'x'`))),
    ).toMatch(/permission denied/);
  });
});
