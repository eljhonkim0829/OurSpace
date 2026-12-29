-- Partner-only profile display and private Realtime presence.
-- Run after migrations 001-022.
create or replace function public.get_partner_presence_profiles()
returns table(user_id uuid, username text, nickname text, avatar_path text)
language sql stable security definer
set search_path = ''
as $$
  select m.user_id, coalesce(p.username,'partner')::text,
         coalesce(m.nickname,p.username,'Partner')::text, p.avatar_path
  from public.couple_members m
  join public.profiles p on p.id = m.user_id
  where m.couple_id in (
    select own.couple_id from public.couple_members own
    where own.user_id = (select auth.uid())
  )
  and (select auth.uid()) is not null
  limit 2;
$$;
revoke all on function public.get_partner_presence_profiles() from public, anon;
grant execute on function public.get_partner_presence_profiles() to authenticated;

-- Allow a partner to retrieve only the avatar belonging to their connected partner.
-- Avatar objects must remain in the user's own UUID-named folder.
create or replace function public.can_read_partner_avatar(owner_id uuid)
returns boolean language sql stable security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.couple_members me
    join public.couple_members them on them.couple_id=me.couple_id
    where me.user_id=(select auth.uid()) and them.user_id=owner_id
  );
$$;
revoke all on function public.can_read_partner_avatar(uuid) from public, anon;
grant execute on function public.can_read_partner_avatar(uuid) to authenticated;

drop policy if exists "Connected partner reads avatar" on storage.objects;
create policy "Connected partner reads avatar" on storage.objects
for select to authenticated
using (
  bucket_id='user-avatars'
  and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
  and public.can_read_partner_avatar(((storage.foldername(name))[1])::uuid)
);

-- Presence uses a PRIVATE channel; its topic includes the couple UUID.
-- Both reading and sending presence are restricted to current couple members.
create or replace function public.can_access_partner_presence(topic_name text)
returns boolean language sql stable security definer
set search_path = ''
as $$
  select topic_name ~ '^partner-presence:[0-9a-f-]{36}$'
    and (select auth.uid()) is not null
    and exists (
      select 1 from public.couple_members m
      where m.user_id=(select auth.uid())
      and m.couple_id::text=substring(topic_name from 18)
    );
$$;
revoke all on function public.can_access_partner_presence(text) from public, anon;
grant execute on function public.can_access_partner_presence(text) to authenticated;

drop policy if exists "Couple presence receive" on realtime.messages;
create policy "Couple presence receive" on realtime.messages
for select to authenticated
using (public.can_access_partner_presence(realtime.topic()));

drop policy if exists "Couple presence send" on realtime.messages;
create policy "Couple presence send" on realtime.messages
for insert to authenticated
with check (public.can_access_partner_presence(realtime.topic()));
