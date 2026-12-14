// Anonimni nalog je authenticated korisnik sa is_anonymous u JWT-u. Triger i RLS ostaju isti.
import { createAnonymousUser, freshDb } from './db';
import { failure } from './fixtures';

const mila = '00000000-0000-4000-8000-0000000000aa';
const other = '00000000-0000-4000-8000-0000000000ab';

describe('anonimni korisnik', () => {
  it('triger pravi profil bez mejla, a JWT is_anonymous i dalje sme da se prijavi na event', async () => {
    const db = await freshDb();
    await createAnonymousUser(db, mila, 'Mila Anon');
    await createAnonymousUser(db, other, 'Drugi');

    const made = await db.query<{ full_name: string; email: string | null }>(
      'select p.full_name, v.email from public.profiles p join public.profile_private v on v.user_id = p.id where p.id = $1',
      [mila],
    );
    expect(made.rows[0].full_name).toBe('Mila Anon');
    expect(made.rows[0].email).toBeNull();

    const event = await db.query<{ id: string }>("insert into public.events (slug, name) values ('ulaz', 'Ulaz') returning id");
    const eventId = event.rows[0].id;

    await db.asAnonymous(mila, async () => {
      const claim = await db.query<{ flag: string | null }>("select auth.jwt()->>'is_anonymous' as flag");
      expect(claim.rows[0].flag).toBe('true');
      await db.query('insert into public.event_attendees (event_id, user_id) values ($1, $2)', [eventId, mila]);
      await db.query("update public.profiles set full_name = 'Mila S.' where id = $1", [mila]);
      await db.query("update public.profiles set full_name = 'Ne' where id = $1", [other]);
    });

    const mine = await db.query<{ full_name: string }>('select full_name from public.profiles where id = $1', [mila]);
    const theirs = await db.query<{ full_name: string }>('select full_name from public.profiles where id = $1', [other]);
    expect(mine.rows[0].full_name).toBe('Mila S.');
    expect(theirs.rows[0].full_name).toBe('Drugi');

    const blocked = await db.asAnon(() =>
      failure(() => db.query('insert into public.event_attendees (event_id, user_id) values ($1, $2)', [eventId, mila])),
    );
    expect(blocked).toBeTruthy();
    await db.close();
  });
});
