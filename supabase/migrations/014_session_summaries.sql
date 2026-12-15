-- Lične beleške: transkript i list čita samo edge funkcija. Telefon vidi samo svoje sažetke.

create table public.session_transcripts (
  session_id uuid primary key references public.event_sessions (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  segments jsonb not null default '[]'::jsonb,
  text text not null default ''
);

create table public.session_sheets (
  session_id uuid primary key references public.event_sessions (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  status text not null default 'processing' check (status in ('processing', 'done', 'failed')),
  content jsonb,
  model text,
  attempts integer not null default 0,
  error text,
  input_tokens integer,
  output_tokens integer,
  requested_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.session_summaries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  session_id uuid not null references public.event_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  topic text not null,
  role text not null check (role in ('founder', 'investor', 'student', 'company', 'other')),
  goal text not null check (goal in ('steps', 'ideas', 'quotes')),
  locale text not null check (locale in ('sr', 'en')),
  content jsonb not null,
  model text,
  input_tokens integer,
  output_tokens integer,
  created_at timestamptz not null default now(),
  unique (session_id, user_id, topic, role, goal, locale)
);

create index session_summaries_user_idx on public.session_summaries (user_id, session_id, created_at);

create table public.summary_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index summary_runs_user_idx on public.summary_runs (user_id, created_at);

alter table public.session_transcripts enable row level security;
alter table public.session_sheets enable row level security;
alter table public.session_summaries enable row level security;
alter table public.summary_runs enable row level security;

create policy session_summaries_select on public.session_summaries
  for select to authenticated
  using (user_id = auth.uid());

revoke all on public.session_transcripts, public.session_sheets, public.session_summaries, public.summary_runs
  from public, anon, authenticated;
grant select on public.session_summaries to authenticated;
