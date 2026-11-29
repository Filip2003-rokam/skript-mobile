-- Privatne ocene predavanja, kao na webu. Učesnik vidi i menja samo svoju ocenu.
-- Druge ocene sa telefona ne vidi niko: organizator ih čita na serveru (service role).

create table public.session_ratings (
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null references public.event_sessions (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  comment text check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, session_id)
);

-- Oceniti sme samo učesnik eventa, i tek kad predavanje počne (po vremenu u Beogradu).
create function public.guard_session_rating()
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
    raise exception 'Ocenjuješ samo u svoje ime.';
  end if;
  if tg_op = 'UPDATE' and (new.user_id <> old.user_id or new.session_id <> old.session_id) then
    raise exception 'Menja se samo ocena i komentar.';
  end if;

  select s.event_id,
         ((e.starts_on + (coalesce(s.day, 1) - 1)) + s.start_time) at time zone 'Europe/Belgrade'
    into session_event, starts_at
    from public.event_sessions s
    join public.events e on e.id = s.event_id
   where s.id = new.session_id;

  if not exists (select 1 from public.event_attendees where event_id = session_event and user_id = new.user_id) then
    raise exception 'Predavanje ocenjuju samo učesnici eventa.';
  end if;
  if starts_at is not null and starts_at > now() then
    raise exception 'Predavanje se ocenjuje kad počne.';
  end if;

  new.comment = nullif(btrim(new.comment), '');
  new.updated_at = now();
  if tg_op = 'INSERT' then
    new.created_at = now();
  end if;
  return new;
end;
$$;

create trigger session_ratings_guard
  before insert or update on public.session_ratings
  for each row execute function public.guard_session_rating();

alter table public.session_ratings enable row level security;

create policy session_ratings_own on public.session_ratings
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.session_ratings from anon, authenticated;
grant select, insert, update on public.session_ratings to authenticated;
grant all on public.session_ratings to service_role;
