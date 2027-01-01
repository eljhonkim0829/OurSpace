-- v5.5 family music and reminders; run after 035.
create table if not exists public.family_reminders (
 id uuid primary key default gen_random_uuid(), family_id uuid not null references public.family_circles(id) on delete cascade,
 author_id uuid not null references auth.users(id), body text not null check(char_length(body) between 1 and 240),
 created_at timestamptz not null default now()
);
create index if not exists family_reminders_family_idx on public.family_reminders(family_id,created_at desc);
alter table public.family_reminders enable row level security;
grant select,insert,delete on public.family_reminders to authenticated;
drop policy if exists family_reminders_read on public.family_reminders;
create policy family_reminders_read on public.family_reminders for select to authenticated using(public.is_family_member(family_id));
drop policy if exists family_reminders_add on public.family_reminders;
create policy family_reminders_add on public.family_reminders for insert to authenticated with check(author_id=auth.uid() and public.is_family_member(family_id));
drop policy if exists family_reminders_delete on public.family_reminders;
create policy family_reminders_delete on public.family_reminders for delete to authenticated using(author_id=auth.uid() and public.is_family_member(family_id));
create table if not exists public.family_music_tracks (
 id uuid primary key default gen_random_uuid(), family_id uuid not null references public.family_circles(id) on delete cascade,
 user_id uuid not null references auth.users(id), title text not null check(char_length(title) between 1 and 180),
 object_path text not null unique, created_at timestamptz not null default now(),
 constraint family_music_path_check check(split_part(object_path,'/',1)=family_id::text and split_part(object_path,'/',2)=user_id::text)
);
create index if not exists family_music_family_idx on public.family_music_tracks(family_id,created_at desc);
alter table public.family_music_tracks enable row level security;
grant select,insert,delete on public.family_music_tracks to authenticated;
drop policy if exists family_music_read on public.family_music_tracks;
create policy family_music_read on public.family_music_tracks for select to authenticated using(public.is_family_member(family_id));
drop policy if exists family_music_add on public.family_music_tracks;
create policy family_music_add on public.family_music_tracks for insert to authenticated with check(user_id=auth.uid() and public.is_family_member(family_id));
drop policy if exists family_music_delete on public.family_music_tracks;
create policy family_music_delete on public.family_music_tracks for delete to authenticated using(user_id=auth.uid() and public.is_family_member(family_id));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('family-music','family-music',false,12582912,array['audio/mpeg','audio/mp4','audio/ogg','audio/wav','audio/x-wav'])
on conflict(id) do update set public=false,file_size_limit=12582912,allowed_mime_types=excluded.allowed_mime_types;
-- Object paths are family_id/user_id/uuid.ext. Reject malformed family IDs before casting.
create or replace function public.can_read_family_music(p_name text) returns boolean language sql stable security definer set search_path='' as $$
 select case when split_part(p_name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 then exists(select 1 from public.family_members fm where fm.family_id=split_part(p_name,'/',1)::uuid and fm.user_id=(select auth.uid())) else false end;
$$;
revoke all on function public.can_read_family_music(text) from public;
grant execute on function public.can_read_family_music(text) to authenticated;
drop policy if exists family_music_storage_read on storage.objects;
create policy family_music_storage_read on storage.objects for select to authenticated using(bucket_id='family-music' and public.can_read_family_music(name));
drop policy if exists family_music_storage_insert on storage.objects;
create policy family_music_storage_insert on storage.objects for insert to authenticated with check(
 bucket_id='family-music' and split_part(name,'/',2)=(select auth.uid())::text and public.can_read_family_music(name));
drop policy if exists family_music_storage_delete on storage.objects;
create policy family_music_storage_delete on storage.objects for delete to authenticated using(
 bucket_id='family-music' and split_part(name,'/',2)=(select auth.uid())::text and public.can_read_family_music(name));
