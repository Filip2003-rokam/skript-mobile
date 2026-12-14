-- Dodaci i izgled eventa, isti oblik kao na webu. Telefon i dalje samo čita events i event_sessions.

alter table public.events
  add column features jsonb not null default '{}'::jsonb,
  add column access_mode text not null default 'networking',
  add column primary_color text,
  add column description text,
  add column end_date date,
  add column recap_published boolean not null default false;

alter table public.events
  add constraint events_access_mode_check check (access_mode in ('networking', 'open'));

-- Stari prekidač predloga postaje features.matching, pa se kolona briše.
update public.events
set features = features || jsonb_build_object('matching', matching_enabled);

alter table public.events drop column matching_enabled;

alter table public.event_sessions
  add column description text;

-- Nema politike za upis. Authenticated i anon i dalje imaju samo select (001 i 008).
revoke insert, update, delete on table public.events from anon, authenticated;
revoke insert, update, delete on table public.event_sessions from anon, authenticated;
