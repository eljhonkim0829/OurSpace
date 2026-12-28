-- v0.4: run after 001_foundation.sql and 002_our_space.sql.
-- Personal avatars live in a private bucket. Only the owner can read/write files.
alter table public.profiles add column if not exists avatar_path text;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('user-avatars','user-avatars',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;

create policy "Avatar owner reads" on storage.objects for select to authenticated
using (bucket_id='user-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Avatar owner uploads" on storage.objects for insert to authenticated
with check (bucket_id='user-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Avatar owner deletes" on storage.objects for delete to authenticated
using (bucket_id='user-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
-- An avatar path must point to the current user's own folder.
create or replace function public.validate_own_avatar_path() returns trigger
language plpgsql set search_path = '' as $$
begin
 if new.avatar_path is not null and split_part(new.avatar_path,'/',1) <> new.id::text then
  raise exception 'Avatar must belong to profile owner';
 end if;
 return new;
end; $$;
drop trigger if exists validate_profile_avatar on public.profiles;
create trigger validate_profile_avatar before insert or update on public.profiles
for each row execute function public.validate_own_avatar_path();
