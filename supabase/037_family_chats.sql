-- v5.6 Family Chats. Apply after migration 036.
create table if not exists public.family_chat_messages (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.family_circles(id) on delete cascade,
 sender_id uuid not null references auth.users(id),
 recipient_id uuid references auth.users(id),
 body text not null check (char_length(btrim(body)) between 1 and 2000),
 created_at timestamptz not null default now(),
 constraint no_self_dm check(recipient_id is null or recipient_id<>sender_id)
);
create index if not exists family_chat_lookup on public.family_chat_messages(family_id,created_at desc);
alter table public.family_chat_messages enable row level security;
grant select,insert on public.family_chat_messages to authenticated;
-- Group messages are visible to family members; DMs only to their two participants.
drop policy if exists family_chat_select on public.family_chat_messages;
create policy family_chat_select on public.family_chat_messages for select to authenticated
 using(public.is_family_member(family_id) and
 (recipient_id is null or sender_id=(select auth.uid()) or recipient_id=(select auth.uid())));
drop policy if exists family_chat_insert on public.family_chat_messages;
create policy family_chat_insert on public.family_chat_messages for insert to authenticated
 with check(sender_id=(select auth.uid()) and public.is_family_member(family_id) and
 (recipient_id is null or exists(select 1 from public.family_members fm
 where fm.family_id=family_chat_messages.family_id and fm.user_id=family_chat_messages.recipient_id)));
-- Messages cannot be edited or deleted through the client API in this first release.
