-- Shared little notes and voluntary mood updates
create table if not exists public.couple_checkins (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('note','mood')),
 body text not null check(length(trim(body)) between 1 and 500),
 created_at timestamptz not null default now()
);
create index if not exists couple_checkins_lookup on public.couple_checkins(couple_id,created_at desc);
alter table public.couple_checkins enable row level security;
grant select,insert,delete on public.couple_checkins to authenticated;
create policy "checkins read" on public.couple_checkins for select to authenticated using(public.is_couple_member(couple_id));
create policy "checkins insert" on public.couple_checkins for insert to authenticated with check(user_id=auth.uid() and public.is_couple_member(couple_id));
create policy "checkins delete" on public.couple_checkins for delete to authenticated using(user_id=auth.uid() and public.is_couple_member(couple_id));
