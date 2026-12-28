-- v2.9: Leave Our Space. Run after earlier migrations.
-- Remaining partner keeps the shared space and its shared records.
-- The leaving user's active location ping and pending invitations are removed.
create or replace function public.leave_our_space()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_couple uuid;
begin
  if v_user is null then
    raise exception 'You must be signed in';
  end if;
  select couple_id into v_couple
  from public.couple_members
  where user_id = v_user
  for update;
  if v_couple is null then
    raise exception 'You are not a member of an Our Space';
  end if;

  -- Do not continue sharing the departing user's location.
  delete from public.location_pings where couple_id = v_couple and user_id = v_user;
  -- Old invitations must not be redeemable after the creator leaves.
  delete from public.partner_invitations where couple_id = v_couple and created_by = v_user and used_at is null;
  delete from public.couple_members where couple_id = v_couple and user_id = v_user;

  -- If nobody remains, remove the now-empty couple and its database records.
  -- Storage objects are not deleted by this function: a trusted server-side
  -- cleanup job must remove orphaned files separately.
  if not exists(select 1 from public.couple_members where couple_id = v_couple) then
    delete from public.couples where id = v_couple;
  end if;
end;
$$;
revoke all on function public.leave_our_space() from public;
revoke all on function public.leave_our_space() from anon;
grant execute on function public.leave_our_space() to authenticated;
