-- Pitanja publike. Iste provere kao na webu, ali glas i autor su nalog (user_id), ne guest token.
-- Status (pročitano, postavljeno, sakriveno) menja samo server. Telefon ga ne sme.

create table public.session_questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.event_sessions (id) on delete cascade,
  body text not null,
  display_name text,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'new',
  vote_count integer not null default 0,
  created_at timestamptz not null default now(),
  constraint session_questions_body_chk check (length(trim(body)) between 1 and 500),
  constraint session_questions_name_chk check (display_name is null or length(trim(display_name)) between 1 and 80),
  constraint session_questions_status_chk check (status in ('new', 'read', 'asked', 'hidden')),
  constraint session_questions_votes_chk check (vote_count >= 0)
);

create index session_questions_session_created_idx on public.session_questions (session_id, status, created_at);
create index session_questions_session_votes_idx on public.session_questions (session_id, vote_count desc);

create table public.session_question_votes (
  question_id uuid not null references public.session_questions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (question_id, user_id)
);

-- Pitanje ide samo od učesnika, samo dok predavanje traje, i samo kad je features.qa uključen.
create function public.guard_session_question()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  session_event uuid;
  starts_at timestamptz;
  duration_min int;
  features jsonb;
begin
  if tg_op = 'UPDATE' then
    if auth.uid() is not null and (
      new.status is distinct from old.status
      or new.body is distinct from old.body
      or new.user_id is distinct from old.user_id
      or new.session_id is distinct from old.session_id
      or new.display_name is distinct from old.display_name
    ) then
      raise exception 'Status i tekst menja samo server.';
    end if;
    return new;
  end if;

  if auth.uid() is not null and new.user_id <> auth.uid() then
    raise exception 'Pišeš samo u svoje ime.';
  end if;

  new.body := btrim(new.body);
  new.display_name := nullif(btrim(coalesce(new.display_name, '')), '');
  new.status := 'new';
  new.vote_count := 0;

  select s.event_id,
         s.duration_min,
         e.features,
         ((e.starts_on + (coalesce(s.day, 1) - 1)) + s.start_time) at time zone 'Europe/Belgrade'
    into session_event, duration_min, features, starts_at
    from public.event_sessions s
    join public.events e on e.id = s.event_id
   where s.id = new.session_id;

  if session_event is null then
    raise exception 'Predavanje ne postoji.';
  end if;
  if not exists (
    select 1 from public.event_attendees where event_id = session_event and user_id = new.user_id
  ) then
    raise exception 'Pitanja šalju samo učesnici eventa.';
  end if;
  if features ? 'qa' and features->'qa' = 'false'::jsonb then
    raise exception 'Pitanja nisu uključena za ovaj event.';
  end if;
  if starts_at is null or duration_min is null or duration_min <= 0
     or now() < starts_at or now() >= starts_at + make_interval(mins => duration_min) then
    raise exception 'Pitanje ide samo dok predavanje traje.';
  end if;

  if new.display_name is null then
    select nullif(btrim(full_name), '') into new.display_name
      from public.profiles where id = new.user_id;
  end if;
  return new;
end;
$$;

create trigger session_questions_guard
  before insert or update on public.session_questions
  for each row execute function public.guard_session_question();

-- Jedan glas po nalogu. Broj na pitanju prati ovu tabelu.
create function public.guard_question_vote()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  question_status text;
  session_event uuid;
begin
  if tg_op = 'DELETE' then
    return old;
  end if;
  if auth.uid() is not null and new.user_id <> auth.uid() then
    raise exception 'Glas je samo tvoj.';
  end if;
  select q.status, s.event_id into question_status, session_event
    from public.session_questions q
    join public.event_sessions s on s.id = q.session_id
   where q.id = new.question_id;
  if question_status is null or question_status = 'hidden' then
    raise exception 'Sakriveno pitanje nema glas.';
  end if;
  if not exists (
    select 1 from public.event_attendees where event_id = session_event and user_id = new.user_id
  ) then
    raise exception 'Glasaju samo učesnici eventa.';
  end if;
  return new;
end;
$$;

create function public.sync_question_vote()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.session_questions set vote_count = vote_count + 1 where id = new.question_id;
    return new;
  end if;
  update public.session_questions set vote_count = greatest(vote_count - 1, 0) where id = old.question_id;
  return old;
end;
$$;

create trigger session_question_votes_guard
  before insert on public.session_question_votes
  for each row execute function public.guard_question_vote();

create trigger session_question_votes_count
  after insert or delete on public.session_question_votes
  for each row execute function public.sync_question_vote();

alter table public.session_questions enable row level security;
alter table public.session_question_votes enable row level security;

create policy session_questions_read on public.session_questions
  for select to authenticated
  using (
    status is distinct from 'hidden'
    and exists (
      select 1
        from public.event_sessions s
        join public.event_attendees a on a.event_id = s.event_id and a.user_id = auth.uid()
       where s.id = session_id
    )
  );

create policy session_questions_insert on public.session_questions
  for insert to authenticated
  with check (user_id = auth.uid());

create policy session_question_votes_own on public.session_question_votes
  for select to authenticated
  using (user_id = auth.uid());

create policy session_question_votes_insert on public.session_question_votes
  for insert to authenticated
  with check (user_id = auth.uid());

create policy session_question_votes_delete on public.session_question_votes
  for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.session_questions, public.session_question_votes from public, anon, authenticated;
grant select, insert on public.session_questions to authenticated;
grant select, insert, delete on public.session_question_votes to authenticated;
grant all on public.session_questions, public.session_question_votes to service_role;
