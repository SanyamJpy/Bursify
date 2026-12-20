create or replace function public.get_my_bookings()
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
    and (
      (b.starts_at at time zone 'Europe/Berlin')::date >=
        (pg_catalog.now() at time zone 'Europe/Berlin')::date
      or b.ends_at > pg_catalog.now()
    )
  order by b.starts_at;
$$;
