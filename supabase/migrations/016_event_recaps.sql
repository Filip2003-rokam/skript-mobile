-- Javni rekap. content je isti oblik kao na webu: messages, examples, stats, sessions.
-- Telefon čita red samo ako je učesnik i events.recap_published.

create table public.event_recaps (
  event_id uuid primary key references public.events (id) on delete cascade,
  content jsonb not null,
  published_at timestamptz
);

alter table public.event_recaps enable row level security;

create policy event_recaps_read on public.event_recaps
  for select to authenticated
  using (
    exists (
      select 1
        from public.events e
        join public.event_attendees a on a.event_id = e.id and a.user_id = auth.uid()
       where e.id = event_id
         and e.recap_published
    )
  );

revoke all on public.event_recaps from public, anon, authenticated;
grant select on public.event_recaps to authenticated;
grant all on public.event_recaps to service_role;
