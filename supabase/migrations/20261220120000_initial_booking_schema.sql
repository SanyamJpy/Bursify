-- Shared practice-room schema for the Supabase development project.
-- All booking instants are stored as timestamptz and interpreted in Europe/Berlin.

create extension if not exists btree_gist with schema extensions;

create table public.rooms (
  id text primary key,
  name text not null,
  details text not null default '',
  sort_order integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default pg_catalog.now()
);

insert into public.rooms (id, name, details, sort_order)
values
  ('room-1', 'Ür 1', 'Überraum 1', 1),
  ('room-2', 'Ür 2', 'Überraum 2', 2),
  ('room-3', 'Fr', 'Fahrradraum', 3),
  ('room-4', 'Sr', 'Sportraum', 4);

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
    check (pg_catalog.char_length(pg_catalog.btrim(display_name)) between 1 and 40),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.clock_timestamp();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create table public.bookings (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  room_id text not null references public.rooms (id) on update restrict on delete restrict,
  owner_id uuid not null references auth.users (id) on update restrict on delete restrict,
  display_name text not null
    check (pg_catalog.char_length(pg_catalog.btrim(display_name)) between 1 and 40),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  note text
    check (note is null or pg_catalog.char_length(note) <= 180),
  status text not null default 'booked'
    check (status in ('booked', 'cancelled', 'released_early')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint bookings_positive_duration check (ends_at > starts_at),
  constraint bookings_maximum_four_hours check (ends_at <= starts_at + interval '4 hours')
);

create trigger bookings_set_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

alter table public.bookings
  add constraint bookings_no_overlapping_room_reservations
  exclude using gist (
    room_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  )
  where (status <> 'cancelled');

create index bookings_owner_starts_at_idx
  on public.bookings (owner_id, starts_at)
  where (status <> 'cancelled');

create table public.booking_events (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on update restrict on delete restrict,
  room_id text not null references public.rooms (id) on update restrict on delete restrict,
  actor_id uuid references auth.users (id) on update restrict on delete set null,
  actor_display_name text not null
    check (pg_catalog.char_length(pg_catalog.btrim(actor_display_name)) between 1 and 40),
  event_type text not null
    check (event_type in ('booking_created', 'booking_updated', 'booking_cancelled', 'room_freed_early')),
  booking_starts_at timestamptz not null,
  booking_ends_at timestamptz not null,
  previous_starts_at timestamptz,
  previous_ends_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  constraint booking_events_positive_duration check (booking_ends_at > booking_starts_at)
);

create index booking_events_created_at_idx
  on public.booking_events (created_at desc);

alter table public.rooms enable row level security;
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;

create policy rooms_read_active
  on public.rooms for select to authenticated
  using (is_active);

create policy profiles_read_own
  on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));

create policy profiles_insert_own
  on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy profiles_update_own
  on public.profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy bookings_read_shared_schedule
  on public.bookings for select to authenticated
  using (status <> 'cancelled');

create policy booking_events_read_recent
  on public.booking_events for select to authenticated
  using (created_at >= pg_catalog.now() - interval '24 hours');

revoke all on table public.rooms, public.profiles, public.bookings, public.booking_events
  from anon, authenticated;

grant select on table public.rooms to authenticated;
grant select (user_id, display_name, created_at, updated_at),
  insert (user_id, display_name),
  update (display_name)
  on table public.profiles to authenticated;
grant select (
  id, room_id, display_name, starts_at, ends_at, note, status, created_at, updated_at
) on table public.bookings to authenticated;
grant select (
  id, booking_id, room_id, actor_display_name, event_type,
  booking_starts_at, booking_ends_at, previous_starts_at, previous_ends_at, created_at
) on table public.booking_events to authenticated;

create function public.create_booking(
  p_room_id text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_display_name text;
  v_booking_id uuid;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  if v_user_id is null then
    raise exception 'Sign in before booking a room.' using errcode = '28000';
  end if;

  if p_room_id is null or p_starts_at is null or p_ends_at is null then
    raise exception 'Room, start time, and end time are required.' using errcode = '22023';
  end if;

  if p_starts_at <= v_now then
    raise exception 'A booking must start in the future.' using errcode = '22023';
  end if;

  if (p_starts_at at time zone 'Europe/Berlin')::date >
     (v_now at time zone 'Europe/Berlin')::date + 21 then
    raise exception 'Bookings can be made up to 21 days in advance.' using errcode = '22023';
  end if;

  if p_ends_at <= p_starts_at or p_ends_at > p_starts_at + interval '4 hours' then
    raise exception 'A booking must be positive and no longer than four hours.' using errcode = '22023';
  end if;

  if p_note is not null and pg_catalog.char_length(p_note) > 180 then
    raise exception 'Notes must be 180 characters or fewer.' using errcode = '22023';
  end if;

  select p.display_name into v_display_name
  from public.profiles as p
  where p.user_id = v_user_id;

  if v_display_name is null then
    raise exception 'Set your display name before booking a room.' using errcode = '23514';
  end if;

  if not exists (
    select 1 from public.rooms as r
    where r.id = p_room_id and r.is_active
  ) then
    raise exception 'This room is not available for booking.' using errcode = '23503';
  end if;

  insert into public.bookings (
    room_id, owner_id, display_name, starts_at, ends_at, note
  )
  values (
    p_room_id, v_user_id, v_display_name, p_starts_at, p_ends_at,
    nullif(pg_catalog.btrim(p_note), '')
  )
  returning id into v_booking_id;

  insert into public.booking_events (
    booking_id, room_id, actor_id, actor_display_name, event_type,
    booking_starts_at, booking_ends_at
  )
  values (
    v_booking_id, p_room_id, v_user_id, v_display_name, 'booking_created',
    p_starts_at, p_ends_at
  );

  return v_booking_id;
end;
$$;

create function public.update_booking(
  p_booking_id uuid,
  p_room_id text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_display_name text;
  v_booking public.bookings%rowtype;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  if v_user_id is null then
    raise exception 'Sign in before editing a booking.' using errcode = '28000';
  end if;

  select b.* into v_booking
  from public.bookings as b
  where b.id = p_booking_id and b.owner_id = v_user_id
  for update;

  if not found or v_booking.status <> 'booked' then
    raise exception 'Booking not found or no longer editable.' using errcode = 'P0002';
  end if;

  if p_room_id is null or p_starts_at is null or p_ends_at is null then
    raise exception 'Room, start time, and end time are required.' using errcode = '22023';
  end if;

  if p_starts_at <= v_now then
    raise exception 'A booking must start in the future.' using errcode = '22023';
  end if;

  if (p_starts_at at time zone 'Europe/Berlin')::date >
     (v_now at time zone 'Europe/Berlin')::date + 21 then
    raise exception 'Bookings can be made up to 21 days in advance.' using errcode = '22023';
  end if;

  if p_ends_at <= p_starts_at or p_ends_at > p_starts_at + interval '4 hours' then
    raise exception 'A booking must be positive and no longer than four hours.' using errcode = '22023';
  end if;

  if p_note is not null and pg_catalog.char_length(p_note) > 180 then
    raise exception 'Notes must be 180 characters or fewer.' using errcode = '22023';
  end if;

  select p.display_name into v_display_name
  from public.profiles as p
  where p.user_id = v_user_id;

  if v_display_name is null then
    raise exception 'Set your display name before editing a booking.' using errcode = '23514';
  end if;

  if not exists (
    select 1 from public.rooms as r
    where r.id = p_room_id and r.is_active
  ) then
    raise exception 'This room is not available for booking.' using errcode = '23503';
  end if;

  update public.bookings
  set room_id = p_room_id,
      display_name = v_display_name,
      starts_at = p_starts_at,
      ends_at = p_ends_at,
      note = nullif(pg_catalog.btrim(p_note), '')
  where id = p_booking_id;

  insert into public.booking_events (
    booking_id, room_id, actor_id, actor_display_name, event_type,
    booking_starts_at, booking_ends_at, previous_starts_at, previous_ends_at
  )
  values (
    p_booking_id, p_room_id, v_user_id, v_display_name, 'booking_updated',
    p_starts_at, p_ends_at, v_booking.starts_at, v_booking.ends_at
  );
end;
$$;

create function public.cancel_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_display_name text;
  v_booking public.bookings%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sign in before cancelling a booking.' using errcode = '28000';
  end if;

  select b.* into v_booking
  from public.bookings as b
  where b.id = p_booking_id and b.owner_id = v_user_id
  for update;

  if not found or v_booking.status <> 'booked'
     or v_booking.ends_at <= pg_catalog.clock_timestamp() then
    raise exception 'Booking not found or no longer cancellable.' using errcode = 'P0002';
  end if;

  select p.display_name into v_display_name
  from public.profiles as p
  where p.user_id = v_user_id;

  update public.bookings
  set status = 'cancelled'
  where id = p_booking_id;

  insert into public.booking_events (
    booking_id, room_id, actor_id, actor_display_name, event_type,
    booking_starts_at, booking_ends_at
  )
  values (
    p_booking_id, v_booking.room_id, v_user_id, v_display_name, 'booking_cancelled',
    v_booking.starts_at, v_booking.ends_at
  );
end;
$$;

create function public.release_booking_early(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_display_name text;
  v_booking public.bookings%rowtype;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  if v_user_id is null then
    raise exception 'Sign in before releasing a booking.' using errcode = '28000';
  end if;

  select b.* into v_booking
  from public.bookings as b
  where b.id = p_booking_id and b.owner_id = v_user_id
  for update;

  if not found or v_booking.status <> 'booked'
     or v_booking.starts_at > v_now or v_booking.ends_at <= v_now then
    raise exception 'Only a booking in progress can be released early.' using errcode = 'P0002';
  end if;

  select p.display_name into v_display_name
  from public.profiles as p
  where p.user_id = v_user_id;

  update public.bookings
  set ends_at = v_now,
      status = 'released_early'
  where id = p_booking_id;

  insert into public.booking_events (
    booking_id, room_id, actor_id, actor_display_name, event_type,
    booking_starts_at, booking_ends_at, previous_starts_at, previous_ends_at
  )
  values (
    p_booking_id, v_booking.room_id, v_user_id, v_display_name, 'room_freed_early',
    v_booking.starts_at, v_now, v_booking.starts_at, v_booking.ends_at
  );
end;
$$;

create function public.get_my_bookings()
returns table (
  id uuid,
  room_id text,
  display_name text,
  starts_at timestamptz,
  ends_at timestamptz,
  note text,
  status text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    b.id, b.room_id, b.display_name, b.starts_at, b.ends_at,
    b.note, b.status, b.created_at, b.updated_at
  from public.bookings as b
  where b.owner_id = auth.uid()
    and b.status <> 'cancelled'
    and (b.starts_at at time zone 'Europe/Berlin')::date >=
        (pg_catalog.now() at time zone 'Europe/Berlin')::date
  order by b.starts_at;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.create_booking(text, timestamptz, timestamptz, text)
  from public, anon, authenticated;
revoke all on function public.update_booking(uuid, text, timestamptz, timestamptz, text)
  from public, anon, authenticated;
revoke all on function public.cancel_booking(uuid) from public, anon, authenticated;
revoke all on function public.release_booking_early(uuid) from public, anon, authenticated;
revoke all on function public.get_my_bookings() from public, anon, authenticated;

grant execute on function public.create_booking(text, timestamptz, timestamptz, text)
  to authenticated;
grant execute on function public.update_booking(uuid, text, timestamptz, timestamptz, text)
  to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.release_booking_early(uuid) to authenticated;
grant execute on function public.get_my_bookings() to authenticated;
