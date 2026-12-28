-- v2.2: fix invitation creation with a schema-safe random generator.
-- Does not disable RLS or expose invitation records.
create or replace function public.create_partner_invite()
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
  v_code text;
begin
  if (select auth.uid()) is null then raise exception 'Please sign in first'; end if;
  select couple_id into v_id from public.couple_members where user_id = (select auth.uid());
  if v_id is null then raise exception 'Create Our Space before inviting a partner'; end if;
  if (select count(*) from public.couple_members where couple_id = v_id) >= 2 then
    raise exception 'This space already has two partners';
  end if;
  -- gen_random_uuid is built into pg_catalog; avoid extension search_path issues.
  v_code := upper(substr(replace(pg_catalog.gen_random_uuid()::text, '-', ''), 1, 16));
  insert into public.partner_invitations (couple_id, code, created_by)
  values (v_id, v_code, (select auth.uid()));
  return v_code;
end;
$$;
revoke all on function public.create_partner_invite() from public;
grant execute on function public.create_partner_invite() to authenticated;
