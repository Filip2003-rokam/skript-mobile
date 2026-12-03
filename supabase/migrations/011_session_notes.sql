-- Moje beleške sa predavanja: učesnik snimi šta mu je bilo bitno, a voice-note to sredi u kratak sažetak
-- i do tri stavke. Belešku vidi i briše samo onaj ko ju je napravio. Snimak se ne čuva, samo tekst.

create table public.session_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null references public.event_sessions (id) on delete cascade,
  -- Popunjava ga triger iz predavanja, da telefon ne može da upiše tuđi event.
  event_id uuid references public.events (id) on delete cascade,
  summary text not null check (char_length(btrim(summary)) between 1 and 2000),
  takeaways text[] not null default '{}' check (cardinality(takeaways) <= 3),
  transcript text check (char_length(transcript) <= 4000),
  created_at timestamptz not null default now()
);

create index session_notes_user_idx on public.session_notes (user_id, created_at desc);

-- Belešku piše samo učesnik eventa, u svoje ime, i tek kad predavanje počne (po vremenu u Beogradu).
create function public.guard_session_note()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  session_event uuid;
  starts_at timestamptz;
begin
  if auth.uid() is not null and new.user_id <> auth.uid() then
    raise exception 'Beleške pišeš samo u svoje ime.';
  end if;

  select s.event_id,
         ((e.starts_on + (coalesce(s.day, 1) - 1)) + s.start_time) at time zone 'Europe/Belgrade'
    into session_event, starts_at
    from public.event_sessions s
    join public.events e on e.id = s.event_id
   where s.id = new.session_id;

  if session_event is null then
    raise exception 'Predavanje ne postoji.';
  end if;
  if not exists (select 1 from public.event_attendees where event_id = session_event and user_id = new.user_id) then
    raise exception 'Beleške sa predavanja pišu samo učesnici eventa.';
  end if;
  if starts_at is not null and starts_at > now() then
    raise exception 'Beleška se piše kad predavanje počne.';
  end if;
  if exists (select 1 from unnest(new.takeaways) as item where char_length(item) > 300) then
    raise exception 'Stavka je predugačka.';
  end if;

  new.event_id = session_event;
  new.summary = btrim(new.summary);
  new.transcript = nullif(btrim(new.transcript), '');
  new.created_at = now();
  return new;
end;
$$;

create trigger session_notes_guard
  before insert on public.session_notes
  for each row execute function public.guard_session_note();

alter table public.session_notes enable row level security;

create policy session_notes_own on public.session_notes
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Beleška se ne menja: ako ne valja, obriše se i snimi nova.
revoke all on public.session_notes from anon, authenticated;
grant select, insert, delete on public.session_notes to authenticated;
grant all on public.session_notes to service_role;
