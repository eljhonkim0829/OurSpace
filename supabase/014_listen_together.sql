-- v2.0: one synchronized listening session per couple. Run after 013.
create table if not exists public.couple_listening (
 couple_id uuid primary key references public.couples(id) on delete cascade,
 video_track_id uuid references public.music_tracks(id) on delete set null,
 is_playing boolean not null default false,
 position_seconds double precision not null default 0 check(position_seconds >= 0),
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null
);
alter table public.couple_listening enable row level security;
grant select,insert,update on public.couple_listening to authenticated;
drop policy if exists "listen couple read" on public.couple_listening;
create policy "listen couple read" on public.couple_listening for select to authenticated using(public.is_couple_member(couple_id));
drop policy if exists "listen couple insert" on public.couple_listening;
create policy "listen couple insert" on public.couple_listening for insert to authenticated with check(updated_by=auth.uid() and public.is_couple_member(couple_id));
drop policy if exists "listen couple update" on public.couple_listening;
create policy "listen couple update" on public.couple_listening for update to authenticated using(public.is_couple_member(couple_id)) with check(updated_by=auth.uid() and public.is_couple_member(couple_id));
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='couple_listening') then
  alter publication supabase_realtime add table public.couple_listening;
 end if;
end $$;
