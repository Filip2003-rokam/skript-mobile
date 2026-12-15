-- Razmena, interes i sastanak stoje kad dodatak nije uključen. Isti uslov kao isFeatureEnabled na telefonu.

create function public.event_feature_on(p_event uuid, p_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when e.access_mode = 'open' and p_key in ('matching', 'directory', 'contacts', 'voice_notes') then false
    when e.features ? p_key and e.features->p_key = 'false'::jsonb then false
    else true
  end
  from public.events e
  where e.id = p_event;
$$;

revoke all on function public.event_feature_on(uuid, text) from public, anon;
grant execute on function public.event_feature_on(uuid, text) to authenticated;

create or replace function public.stamp_swap_token()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not public.event_feature_on(new.event_id, 'contacts') then
    raise exception 'Razmena nije uključena za ovaj event.';
  end if;
  if auth.uid() is not null then
    new.owner_id = auth.uid();
    new.expires_at = now() + interval '5 minutes';
    new.used_at = null;
  end if;
  return new;
end;
$$;

create or replace function public.swap_contact(token text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  pass public.swap_tokens;
  existing public.connections;
  contact_id uuid;
begin
  if me is null then
    raise exception 'Nisi prijavljen.';
  end if;
  if token is null or char_length(token) < 16 or char_length(token) > 80 then
    raise exception 'Ovaj kod nije ispravan. Skeniraj ponovo.';
  end if;

  select * into pass
  from public.swap_tokens
  where swap_tokens.token = swap_contact.token
  for update;

  if not found or pass.used_at is not null or pass.expires_at <= now() then
    raise exception 'Ovaj kod je istekao. Zamoli osobu da otvori Razmeni kontakt ponovo.';
  end if;
  if not public.event_feature_on(pass.event_id, 'contacts') then
    raise exception 'Razmena nije uključena za ovaj event.';
  end if;
  if pass.owner_id = me then
    raise exception 'Ovo je tvoj kod. Skeniraj tuđi.';
  end if;
  if not exists (
    select 1 from public.event_attendees mine
    where mine.event_id = pass.event_id and mine.user_id = me
  ) then
    raise exception 'Ovaj kod je sa drugog eventa. Skeniraj kod osobe sa ovog eventa.';
  end if;
  if not exists (
    select 1 from public.event_attendees owner
    where owner.event_id = pass.event_id and owner.user_id = pass.owner_id
  ) then
    raise exception 'Ova osoba nije na ovom eventu.';
  end if;

  select * into existing
  from public.connections
  where event_id = pass.event_id
    and (
      (requester_id = me and receiver_id = pass.owner_id)
      or (requester_id = pass.owner_id and receiver_id = me)
    )
  limit 1;

  if existing.id is null then
    insert into public.connections (event_id, requester_id, receiver_id, status, source)
    values (pass.event_id, me, pass.owner_id, 'accepted', 'qr');
  elsif existing.status = 'pending' then
    update public.connections set status = 'accepted' where id = existing.id;
  elsif existing.status is distinct from 'accepted' then
    raise exception 'Ova razmena je ranije odbijena. Kontakt se ne deli ponovo.';
  end if;

  update public.swap_tokens set used_at = now() where id = pass.id;

  select id into contact_id
  from public.contacts
  where owner_id = me and contact_user_id = pass.owner_id;

  if contact_id is null then
    raise exception 'Kontakt nije napravljen. Pokušaj ponovo.';
  end if;
  return contact_id;
end;
$$;

create function public.guard_interest_feature()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not public.event_feature_on(new.event_id, 'matching') then
    raise exception 'Predlozi nisu uključeni za ovaj event.';
  end if;
  return new;
end;
$$;

create trigger interests_feature
  before insert on public.interests
  for each row execute function public.guard_interest_feature();

create or replace function public.guard_meeting()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  open_count int;
  event_days int;
begin
  if tg_op = 'INSERT' then
    if not public.event_feature_on(new.event_id, 'contacts') then
      raise exception 'Sastanci nisu uključeni za ovaj event.';
    end if;
    if auth.uid() is not null and new.proposer_id <> auth.uid() then
      raise exception 'Sastanak predlažeš samo u svoje ime.';
    end if;
    new.status = 'pending';
    new.responded_at = null;
    new.place = btrim(new.place);

    select days into event_days from public.events where id = new.event_id;
    if event_days is not null and new.day > event_days then
      raise exception 'Taj dan nije deo eventa.';
    end if;

    perform pg_advisory_xact_lock(hashtext(new.proposer_id::text || new.event_id::text));
    select count(*) into open_count
    from public.meetings
    where event_id = new.event_id and proposer_id = new.proposer_id and status = 'pending';
    if open_count >= 5 then
      raise exception 'Imaš već 5 otvorenih predloga za sastanak. Sačekaj odgovor ili otkaži jedan.';
    end if;

    if exists (
      select 1 from public.meetings
      where event_id = new.event_id
        and proposer_id = new.proposer_id
        and invitee_id = new.invitee_id
        and status = 'declined'
    ) then
      raise exception 'Ova osoba je već odbila sastanak sa tobom.';
    end if;
    return new;
  end if;

  if new.event_id is distinct from old.event_id
    or new.proposer_id is distinct from old.proposer_id
    or new.invitee_id is distinct from old.invitee_id
    or new.day is distinct from old.day
    or new.start_time is distinct from old.start_time
    or new.place is distinct from old.place
    or new.created_at is distinct from old.created_at
  then
    raise exception 'Može se menjati samo status sastanka.';
  end if;

  if old.status <> 'pending' then
    raise exception 'Na ovaj sastanak je već odgovoreno.';
  end if;

  if auth.uid() is not null then
    if auth.uid() = old.invitee_id and new.status not in ('accepted', 'declined') then
      raise exception 'Možeš samo da prihvatiš ili odbiješ.';
    end if;
    if auth.uid() = old.proposer_id and new.status <> 'cancelled' then
      raise exception 'Svoj predlog možeš samo da otkažeš.';
    end if;
  end if;

  new.responded_at = now();
  return new;
end;
$$;
