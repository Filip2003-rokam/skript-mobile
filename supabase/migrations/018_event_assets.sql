-- Javni folder za logo i naslovne. Čita svako; upis ide samo service role (nema insert politike).

insert into storage.buckets (id, name, public)
values ('event-assets', 'event-assets', true)
on conflict (id) do update set public = excluded.public;

create policy event_assets_select on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'event-assets');
