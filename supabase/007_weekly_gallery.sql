-- Run once after 006_my_space.sql. Daily 24-hour photos remain unchanged.
create table if not exists public.weekly_gallery_photos (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 photo_path text not null unique,
 caption text not null default '' check(char_length(caption)<=140),
 original_name text not null default '',
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '7 days'),
 constraint gallery_valid_expiry check(expires_at>created_at and expires_at<=created_at+interval '7 days 2 minutes')
);
create index if not exists weekly_gallery_expiry_idx on public.weekly_gallery_photos(expires_at);
create index if not exists weekly_gallery_couple_idx on public.weekly_gallery_photos(couple_id,user_id);
alter table public.weekly_gallery_photos enable row level security;
grant select,insert,delete on public.weekly_gallery_photos to authenticated;
create policy "gallery members see active" on public.weekly_gallery_photos for select to authenticated
 using(public.is_couple_member(couple_id) and expires_at>now());
create policy "gallery owner deletes" on public.weekly_gallery_photos for delete to authenticated
 using(user_id=auth.uid() and public.is_couple_member(couple_id));
-- SECURITY DEFINER insert serializes uploads per user to enforce the 8-photo cap.
create or replace function public.add_weekly_gallery_photo(p_couple_id uuid,p_path text,p_caption text,p_original_name text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if auth.uid() is null or not public.is_couple_member(p_couple_id) then raise exception 'Not authorized'; end if;
 if p_path not like p_couple_id::text||'/weekly/'||auth.uid()::text||'/%' then raise exception 'Invalid photo path'; end if;
 if length(p_caption)>140 or length(p_original_name)>255 then raise exception 'Caption or filename too long'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text,42));
 if (select count(*) from public.weekly_gallery_photos where couple_id=p_couple_id and user_id=auth.uid() and expires_at>now())>=8 then raise exception 'Your weekly gallery is full (8 photos)'; end if;
 insert into public.weekly_gallery_photos(couple_id,user_id,photo_path,caption,original_name)
 values(p_couple_id,auth.uid(),p_path,coalesce(p_caption,''),coalesce(p_original_name,'')) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.add_weekly_gallery_photo(uuid,text,text,text) from public;
grant execute on function public.add_weekly_gallery_photo(uuid,text,text,text) to authenticated;
-- Storage authorization: security-definer function avoids cross-bucket RLS permission errors.
create or replace function public.can_read_couple_storage(p_name text)
returns boolean language sql stable security definer set search_path='' as $$
 select case when split_part(p_name,'/',1) ~ '^[0-9a-f-]{36}$' then
 public.is_couple_member(split_part(p_name,'/',1)::uuid) and (
 exists(select 1 from public.couples c where c.id=split_part(p_name,'/',1)::uuid and c.photo_path=p_name)
 or exists(select 1 from public.couple_moments m where m.couple_id=split_part(p_name,'/',1)::uuid and m.photo_path=p_name and m.expires_at>now())
 or exists(select 1 from public.weekly_gallery_photos w where w.couple_id=split_part(p_name,'/',1)::uuid and w.photo_path=p_name and w.expires_at>now())
 ) else false end
$$;
revoke all on function public.can_read_couple_storage(text) from public;
grant execute on function public.can_read_couple_storage(text) to authenticated;
drop policy if exists "couple private storage read" on storage.objects;
create policy "couple private storage read" on storage.objects for select to authenticated
 using(bucket_id='couple-private' and public.can_read_couple_storage(name));
drop policy if exists "couple private storage upload" on storage.objects;
create policy "couple private storage upload" on storage.objects for insert to authenticated
 with check(bucket_id='couple-private' and split_part(name,'/',1) ~ '^[0-9a-f-]{36}$'
 and public.is_couple_member(split_part(name,'/',1)::uuid)
 and (split_part(name,'/',2)='profile' or
 (split_part(name,'/',2) in ('moments','weekly') and split_part(name,'/',3)=auth.uid()::text)));
-- Owner may remove own weekly objects. Existing profile and daily photo deletions can be added separately.
create policy "couple weekly owner removes storage" on storage.objects for delete to authenticated
 using(bucket_id='couple-private' and split_part(name,'/',2)='weekly'
 and split_part(name,'/',3)=auth.uid()::text and public.is_couple_member(split_part(name,'/',1)::uuid));
