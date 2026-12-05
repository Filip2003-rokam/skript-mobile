-- Pitaj Skript: brojač pitanja po korisniku, za dnevni limit u funkciji ask-event.
-- Pitanja i odgovori se ne čuvaju, samo vreme poziva. Telefon tabelu ne vidi (RLS bez politika).

create table public.ask_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index ask_runs_user_created_idx on public.ask_runs (user_id, created_at);

alter table public.ask_runs enable row level security;
