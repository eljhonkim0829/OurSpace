-- v5.2: Family home, private 24-hour moments, and dated family notes.
-- Apply after 030 and 031. Never disable RLS or make the bucket public.
alter table public.family_circles add column if not exists photo_path text;
create table if not exists public.family_daily_moments (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.family_circles(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 photo_path text not null,
 caption text not null default '' check(char_length(caption)<=300),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '24 hours'),
 unique(family_id,user_id),
 check(expires_at>created_at)
);
create table if not exists public.family_notes (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.family_circles(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 1000),
 created_at timestamptz not null default now()
);
create index if not exists family_notes_recent_idx on public.family_notes(family_id,created_at desc);
create index if not exists family_daily_expiry_idx on public.family_daily_moments(expires_at);
alter table public.family_daily_moments enable row level security;
alter table public.family_notes enable row level security;
grant select,insert,update,delete on public.family_daily_moments,public.family_notes to authenticated;
grant select on public.family_circles to authenticated;
drop policy if exists "family moments read" on public.family_daily_moments;
create policy "family moments read" on public.family_daily_moments for select to authenticated using(public.is_family_member(family_id) and (expires_at>now() or user_id=auth.uid()));
drop policy if exists "family moments insert" on public.family_daily_moments;
create policy "family moments insert" on public.family_daily_moments for insert to authenticated with check(user_id=auth.uid() and public.is_family_member(family_id) and split_part(photo_path,'/',1)=family_id::text and split_part(photo_path,'/',2)='daily' and split_part(photo_path,'/',3)=user_id::text and expires_at<=now()+interval '25 hours');
drop policy if exists "family moments update" on public.family_daily_moments;
create policy "family moments update" on public.family_daily_moments for update to authenticated using(user_id=auth.uid() and public.is_family_member(family_id)) with check(user_id=auth.uid() and public.is_family_member(family_id) and split_part(photo_path,'/',1)=family_id::text and split_part(photo_path,'/',2)='daily' and split_part(photo_path,'/',3)=user_id::text and expires_at<=now()+interval '25 hours');
drop policy if exists "family moments delete" on public.family_daily_moments;
create policy "family moments delete" on public.family_daily_moments for delete to authenticated using(user_id=auth.uid() and public.is_family_member(family_id));
drop policy if exists "family notes read" on public.family_notes;
create policy "family notes read" on public.family_notes for select to authenticated using(public.is_family_member(family_id));
drop policy if exists "family notes insert" on public.family_notes;
create policy "family notes insert" on public.family_notes for insert to authenticated with check(user_id=auth.uid() and public.is_family_member(family_id));
drop policy if exists "family notes delete" on public.family_notes;
create policy "family notes delete" on public.family_notes for delete to authenticated using(user_id=auth.uid() and public.is_family_member(family_id));
create or replace function public.update_family_profile(p_family uuid,p_name text,p_description text,p_photo_path text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_family_manager(p_family) then raise exception 'Only family managers can edit the family profile'; end if;
 if char_length(trim(coalesce(p_name,''))) not between 2 and 80 or char_length(coalesce(p_description,''))>500 then raise exception 'Invalid family profile'; end if;
 if p_photo_path is not null and (split_part(p_photo_path,'/',1)<>p_family::text or split_part(p_photo_path,'/',2)<>'profile') then raise exception 'Invalid family photo path'; end if;
 update public.family_circles set name=trim(p_name),description=coalesce(p_description,''),photo_path=p_photo_path where id=p_family;
end $$;
revoke all on function public.update_family_profile(uuid,text,text,text) from public;
grant execute on function public.update_family_profile(uuid,text,text,text) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('family-private','family-private',false,20971520,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;
-- Read only files associated with active family moments or the current family profile.
create or replace function public.can_read_family_photo(p_name text)
returns boolean language sql stable security definer set search_path='' as $$
 select case when p_name is null or split_part(p_name,'/',1) !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then false else exists (
  select 1 from public.family_members fm where fm.family_id=split_part(p_name,'/',1)::uuid and fm.user_id=auth.uid()
   and (exists(select 1 from public.family_daily_moments m where m.family_id=fm.family_id and m.photo_path=p_name and m.expires_at>now())
   or exists(select 1 from public.family_circles f where f.id=fm.family_id and f.photo_path=p_name))
 ) end;
$$;
revoke all on function public.can_read_family_photo(text) from public;
grant execute on function public.can_read_family_photo(text) to authenticated;
drop policy if exists "family photo read" on storage.objects;
create policy "family photo read" on storage.objects for select to authenticated using(bucket_id='family-private' and public.can_read_family_photo(name));
drop policy if exists "family photo upload" on storage.objects;
create policy "family photo upload" on storage.objects for insert to authenticated with check(bucket_id='family-private' and split_part(name,'/',1) ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' and (
 (split_part(name,'/',2)='daily' and split_part(name,'/',3)=auth.uid()::text and public.is_family_member(split_part(name,'/',1)::uuid))
 or (split_part(name,'/',2)='profile' and public.is_family_manager(split_part(name,'/',1)::uuid))));
drop policy if exists "family photo delete" on storage.objects;
create policy "family photo delete" on storage.objects for delete to authenticated using(bucket_id='family-private' and split_part(name,'/',1) ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' and (
 (split_part(name,'/',2)='daily' and split_part(name,'/',3)=auth.uid()::text and public.is_family_member(split_part(name,'/',1)::uuid))
 or (split_part(name,'/',2)='profile' and public.is_family_manager(split_part(name,'/',1)::uuid))));
-- Expired Storage objects require a trusted scheduled cleanup job; see UPDATE_NOTES.md.

-- Append-only family history for new shared features; no private photo paths or note text.
alter table public.family_activity_events drop constraint if exists family_activity_events_action_check;
alter table public.family_activity_events add constraint family_activity_events_action_check
check(action in ('family_created','member_joined','member_left','identity_updated','daily_photo_shared','daily_photo_removed','family_note_shared','family_profile_updated'));
create or replace function public.record_family_home_event()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='family_daily_moments' then
  insert into public.family_activity_events(family_id,actor_id,action) values(coalesce(new.family_id,old.family_id),coalesce(new.user_id,old.user_id),case when tg_op='DELETE' then 'daily_photo_removed' else 'daily_photo_shared' end);
 elsif tg_table_name='family_notes' and tg_op='INSERT' then
  insert into public.family_activity_events(family_id,actor_id,action) values(new.family_id,new.user_id,'family_note_shared');
 elsif tg_table_name='family_circles' and tg_op='UPDATE' then
  if old.name is distinct from new.name or old.description is distinct from new.description or old.photo_path is distinct from new.photo_path then
   insert into public.family_activity_events(family_id,actor_id,action) values(new.id,auth.uid(),'family_profile_updated');
  end if;
 end if;
 if tg_op='DELETE' then return old; else return new; end if;
end $$;
drop trigger if exists family_moments_audit on public.family_daily_moments;
create trigger family_moments_audit after insert or update or delete on public.family_daily_moments for each row execute function public.record_family_home_event();
drop trigger if exists family_notes_audit on public.family_notes;
create trigger family_notes_audit after insert on public.family_notes for each row execute function public.record_family_home_event();
drop trigger if exists family_profile_audit on public.family_circles;
create trigger family_profile_audit after update on public.family_circles for each row execute function public.record_family_home_event();
