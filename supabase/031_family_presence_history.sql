-- Family activity history: private, append-only, no personal messages or location trails.
create table if not exists public.family_activity_events (
 id bigint generated always as identity primary key,
 family_id uuid not null references public.family_circles(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete set null,
 action text not null check (action in ('family_created','member_joined','member_left','identity_updated')),
 occurred_at timestamptz not null default now()
);
create index if not exists family_activity_events_family_time_idx on public.family_activity_events(family_id,occurred_at desc);
alter table public.family_activity_events enable row level security;
drop policy if exists "family activity member read" on public.family_activity_events;
create policy "family activity member read" on public.family_activity_events for select to authenticated using (public.is_family_member(family_id));
revoke all on public.family_activity_events from anon, authenticated;
grant select on public.family_activity_events to authenticated;
-- No direct client writes; trigger records only validated membership changes.
create or replace function public.record_family_membership_event()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if tg_op = 'INSERT' then
  insert into public.family_activity_events(family_id,actor_id,action)
  values(new.family_id,new.user_id,case when new.access_role='owner' then 'family_created' else 'member_joined' end);
  return new;
 elsif tg_op = 'DELETE' then
  insert into public.family_activity_events(family_id,actor_id,action)
  values(old.family_id,old.user_id,'member_left');
  return old;
 elsif old.nickname is distinct from new.nickname or old.relationship_label is distinct from new.relationship_label then
  insert into public.family_activity_events(family_id,actor_id,action)
  values(new.family_id,new.user_id,'identity_updated');
 end if;
 return new;
end; $$;
drop trigger if exists family_members_audit on public.family_members;
create trigger family_members_audit after insert or update or delete on public.family_members
for each row execute function public.record_family_membership_event();
-- Repair missing table grants from 030; RLS still limits visibility.
grant usage on schema public to authenticated;
grant select on public.family_circles,public.family_members to authenticated;
