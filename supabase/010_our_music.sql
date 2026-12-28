-- Our Music: run after 009_preferences_and_shared_savings.sql.
-- Private couple music library. Each partner may create categories and upload audio.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('couple-music','couple-music',false,20971520,ARRAY['audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/aac','audio/ogg','audio/wav','audio/x-wav','audio/webm'])
on conflict (id) do update set public=false,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;

create table if not exists public.music_categories (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 name text not null check(char_length(trim(name)) between 1 and 45),
 created_at timestamptz not null default now(),
 unique(couple_id,name)
);
create table if not exists public.music_tracks (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id) on delete cascade,
 category_id uuid references public.music_categories(id) on delete set null,
 uploaded_by uuid not null references auth.users(id),
 title text not null check(char_length(trim(title)) between 1 and 120),
 artist text not null default '' check(char_length(artist)<=120),
 file_path text not null unique,
 original_filename text not null check(char_length(original_filename)<=255),
 created_at timestamptz not null default now()
);
create index if not exists music_categories_couple_idx on public.music_categories(couple_id);
create index if not exists music_tracks_couple_idx on public.music_tracks(couple_id);
alter table public.music_categories enable row level security;
alter table public.music_tracks enable row level security;
grant select,insert,update,delete on public.music_categories to authenticated;
grant select,insert,update,delete on public.music_tracks to authenticated;
create policy "Music categories read" on public.music_categories for select to authenticated using(public.is_couple_member(couple_id));
create policy "Music categories insert" on public.music_categories for insert to authenticated with check(created_by=auth.uid() and public.is_couple_member(couple_id));
create policy "Music categories update" on public.music_categories for update to authenticated using(public.is_couple_member(couple_id)) with check(public.is_couple_member(couple_id));
create policy "Music categories delete" on public.music_categories for delete to authenticated using(public.is_couple_member(couple_id));
create policy "Music tracks read" on public.music_tracks for select to authenticated using(public.is_couple_member(couple_id));
create policy "Music tracks insert" on public.music_tracks for insert to authenticated with check(uploaded_by=auth.uid() and public.is_couple_member(couple_id) and file_path like couple_id::text||'/'||auth.uid()::text||'/%' and (category_id is null or exists(select 1 from public.music_categories c where c.id=category_id and c.couple_id=music_tracks.couple_id)));
create policy "Music tracks delete" on public.music_tracks for delete to authenticated using(uploaded_by=auth.uid() and public.is_couple_member(couple_id));

-- Keep storage authorization separate from the existing couple-private bucket.
create or replace function public.can_read_couple_music(p_name text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.music_tracks t where t.file_path=p_name and public.is_couple_member(t.couple_id));
$$;
revoke all on function public.can_read_couple_music(text) from public;
grant execute on function public.can_read_couple_music(text) to authenticated;
create policy "Music storage read" on storage.objects for select to authenticated
 using(bucket_id='couple-music' and public.can_read_couple_music(name));
create policy "Music storage upload" on storage.objects for insert to authenticated
 with check(bucket_id='couple-music' and split_part(name,'/',1) ~ '^[0-9a-f-]{36}$'
 and public.is_couple_member(split_part(name,'/',1)::uuid) and split_part(name,'/',2)=auth.uid()::text);
create policy "Music storage owner delete" on storage.objects for delete to authenticated
 using(bucket_id='couple-music' and split_part(name,'/',2)=auth.uid()::text
 and split_part(name,'/',1) ~ '^[0-9a-f-]{36}$' and public.is_couple_member(split_part(name,'/',1)::uuid));
