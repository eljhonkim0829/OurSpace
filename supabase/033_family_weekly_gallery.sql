-- v5.3a: Family Gallery. Apply after 032. Private original files, max 8 MiB.
create table if not exists public.family_gallery_photos (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.family_circles(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check (kind in ('pictures','places')),
 photo_path text not null unique,
 caption text not null default '' check (char_length(caption)<=300),
 place_name text not null default '' check (char_length(place_name)<=120),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '7 days'),
 check (expires_at>created_at and expires_at<=created_at+interval '7 days 1 minute')
);
create index if not exists family_gallery_lookup on public.family_gallery_photos(family_id,user_id,kind,expires_at);
alter table public.family_gallery_photos enable row level security;
grant select,delete on public.family_gallery_photos to authenticated;
revoke insert,update on public.family_gallery_photos from authenticated;
drop policy if exists "family gallery read" on public.family_gallery_photos;
create policy "family gallery read" on public.family_gallery_photos for select to authenticated
 using (public.is_family_member(family_id) and expires_at>now());
drop policy if exists "family gallery owner delete" on public.family_gallery_photos;
create policy "family gallery owner delete" on public.family_gallery_photos for delete to authenticated
 using (user_id=auth.uid() and public.is_family_member(family_id));
-- Atomic limit enforcement. Advisory transaction lock serializes concurrent uploads by user/family/kind.
create or replace function public.add_family_gallery_photo(p_family uuid,p_kind text,p_path text,p_caption text default '',p_place text default '')
returns uuid language plpgsql security definer set search_path='' as $$
declare new_id uuid; max_count integer;
begin
 if auth.uid() is null or not public.is_family_member(p_family) then raise exception 'Not a family member'; end if;
 if p_kind not in ('pictures','places') then raise exception 'Invalid gallery type'; end if;
 if char_length(coalesce(p_caption,''))>300 or char_length(coalesce(p_place,''))>120 then raise exception 'Caption or place is too long'; end if;
 if split_part(p_path,'/',1)<>p_family::text or split_part(p_path,'/',2)<>'gallery' or
    split_part(p_path,'/',3)<>auth.uid()::text or split_part(p_path,'/',4)<>p_kind or
    split_part(p_path,'/',5)='' or position('/' in split_part(p_path,'/',5))>0 or
    array_length(string_to_array(p_path,'/'),1)<>5 then raise exception 'Invalid private file path'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_family::text||auth.uid()::text||p_kind,0));
 max_count:=case when p_kind='pictures' then 5 else 4 end;
 if (select count(*) from public.family_gallery_photos where family_id=p_family and user_id=auth.uid() and kind=p_kind and expires_at>now())>=max_count then
  raise exception 'Your gallery limit has been reached';
 end if;
 if not exists(select 1 from storage.objects where bucket_id='family-private' and name=p_path) then raise exception 'Uploaded file not found'; end if;
 insert into public.family_gallery_photos(family_id,user_id,kind,photo_path,caption,place_name)
 values(p_family,auth.uid(),p_kind,p_path,coalesce(p_caption,''),coalesce(p_place,'')) returning id into new_id;
 return new_id;
end $$;
revoke all on function public.add_family_gallery_photo(uuid,text,text,text,text) from public;
grant execute on function public.add_family_gallery_photo(uuid,text,text,text,text) to authenticated;
-- Add gallery authorization to the existing family photo access function.
create or replace function public.can_read_family_photo(p_name text)
returns boolean language sql stable security definer set search_path='' as $$
 select case when p_name is null or split_part(p_name,'/',1) !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then false else exists (
  select 1 from public.family_members fm where fm.family_id=split_part(p_name,'/',1)::uuid and fm.user_id=auth.uid()
   and (exists(select 1 from public.family_daily_moments m where m.family_id=fm.family_id and m.photo_path=p_name and m.expires_at>now())
   or exists(select 1 from public.family_circles f where f.id=fm.family_id and f.photo_path=p_name)
   or exists(select 1 from public.family_gallery_photos g where g.family_id=fm.family_id and g.photo_path=p_name and g.expires_at>now()))
 ) end;
$$;
-- Existing family-private upload/delete policies must also accept gallery owner paths.
drop policy if exists "family photo upload" on storage.objects;
create policy "family photo upload" on storage.objects for insert to authenticated with check (
 bucket_id='family-private' and split_part(name,'/',1) ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' and (
 (split_part(name,'/',2)='daily' and split_part(name,'/',3)=auth.uid()::text and public.is_family_member(split_part(name,'/',1)::uuid)) or
 (split_part(name,'/',2)='profile' and public.is_family_manager(split_part(name,'/',1)::uuid)) or
 (split_part(name,'/',2)='gallery' and split_part(name,'/',3)=auth.uid()::text and split_part(name,'/',4) in ('pictures','places') and public.is_family_member(split_part(name,'/',1)::uuid))));
drop policy if exists "family photo delete" on storage.objects;
create policy "family photo delete" on storage.objects for delete to authenticated using (
 bucket_id='family-private' and split_part(name,'/',1) ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' and (
 (split_part(name,'/',2)='daily' and split_part(name,'/',3)=auth.uid()::text and public.is_family_member(split_part(name,'/',1)::uuid)) or
 (split_part(name,'/',2)='profile' and public.is_family_manager(split_part(name,'/',1)::uuid)) or
 (split_part(name,'/',2)='gallery' and split_part(name,'/',3)=auth.uid()::text and public.is_family_member(split_part(name,'/',1)::uuid))));
-- Keep the bucket private and cap original uploads at 8 MiB (applies to family daily photos too).
update storage.buckets set public=false,file_size_limit=8388608 where id='family-private';
