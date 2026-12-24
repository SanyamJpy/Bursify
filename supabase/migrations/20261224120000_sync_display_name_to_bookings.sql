create function public.update_my_display_name(p_display_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_display_name text := pg_catalog.btrim(p_display_name);
begin
  if v_user_id is null then
    raise exception 'Sign in before updating your display name.'
      using errcode = '28000';
  end if;

  if v_display_name is null
     or pg_catalog.char_length(v_display_name) not between 1 and 40 then
    raise exception 'Display name must be between 1 and 40 characters.'
      using errcode = '22023';
  end if;

  insert into public.profiles (user_id, display_name)
  values (v_user_id, v_display_name)
  on conflict (user_id) do update
    set display_name = excluded.display_name;

  update public.bookings
  set display_name = v_display_name
  where owner_id = v_user_id
    and display_name is distinct from v_display_name;

  update public.booking_events
  set actor_display_name = v_display_name
  where actor_id = v_user_id
    and actor_display_name is distinct from v_display_name;
end;
$$;

revoke all on function public.update_my_display_name(text)
  from public, anon, authenticated;
grant execute on function public.update_my_display_name(text)
  to authenticated;
