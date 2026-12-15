import { freshDb, type Db } from './db';
import { ana, bora, failure, seedEvent } from './fixtures';

let db: Db;
let eventId: string;

beforeEach(async () => {
  db = await freshDb();
  ({ eventId } = await seedEvent(db));
});

afterEach(async () => {
  await db.close();
});

function interest() {
  return db.as(ana, () =>
    db.query("insert into public.interests (event_id, user_id, target_user_id, kind) values ($1, $2, $3, 'interested')", [eventId, ana, bora]),
  );
}

function meeting() {
  return db.as(ana, () =>
    db.query("insert into public.meetings (event_id, proposer_id, invitee_id, day, start_time, place) values ($1, $2, $3, 1, '11:00', 'Hol')", [eventId, ana, bora]),
  );
}

function swapToken() {
  return db.as(ana, () =>
    db.query("insert into public.swap_tokens (owner_id, event_id, token) values ($1, $2, 'kod-otvorenog-eventa')", [ana, eventId]),
  );
}

describe('mreženje kao dodatak', () => {
  it('otvoren event odbija interes, sastanak i razmenu', async () => {
    await db.query("update public.events set access_mode = 'open', features = '{\"matching\":true,\"contacts\":true}'::jsonb where id = $1", [eventId]);
    expect(await failure(interest)).toMatch(/Predlozi nisu/);
    expect(await failure(meeting)).toMatch(/Sastanci nisu/);
    expect(await failure(swapToken)).toMatch(/Razmena nije/);
  });

  it('isključen dodatak odbija samo taj deo, a uključen prolazi', async () => {
    await db.query("update public.events set features = '{\"matching\":false}'::jsonb where id = $1", [eventId]);
    expect(await failure(interest)).toMatch(/Predlozi nisu/);
    await meeting();
    await swapToken();

    await db.query('delete from public.meetings');
    await db.query('delete from public.swap_tokens');
    await db.query("update public.events set features = '{\"contacts\":false}'::jsonb where id = $1", [eventId]);
    await interest();
    expect(await failure(meeting)).toMatch(/Sastanci nisu/);
    expect(await failure(swapToken)).toMatch(/Razmena nije/);
  });
});
