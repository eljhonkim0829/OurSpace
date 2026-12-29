-- v3.5: private partner-only activity board. Run after migration 021.
create table if not exists public.couple_activities (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id) on delete cascade,
 created_by uuid not null references auth.users(id) on delete cascade,
 kind text not null check (kind in ('goal','challenge')),
 title text not null check (char_length(title) between 1 and 120),
 description text not null default '' check (char_length(description)<=1000),
 completed boolean not null default false,
 created_at timestamptz not null default now()
);
create index if not exists couple_activities_couple_idx on public.couple_activities(couple_id,created_at desc);
alter table public.couple_activities enable row level security;
grant select,insert,update,delete on public.couple_activities to authenticated;
-- The membership check uses only the authenticated user's own membership.
create policy "Couple members read activities" on public.couple_activities for select to authenticated
 using (exists (select 1 from public.couple_members m where m.couple_id=couple_activities.couple_id and m.user_id=(select auth.uid())));
create policy "Couple members create activities" on public.couple_activities for insert to authenticated
 with check (created_by=(select auth.uid()) and exists (select 1 from public.couple_members m where m.couple_id=couple_activities.couple_id and m.user_id=(select auth.uid())));
create policy "Couple members update activities" on public.couple_activities for update to authenticated
 using (exists (select 1 from public.couple_members m where m.couple_id=couple_activities.couple_id and m.user_id=(select auth.uid())))
 with check (exists (select 1 from public.couple_members m where m.couple_id=couple_activities.couple_id and m.user_id=(select auth.uid())));
create policy "Couple members delete activities" on public.couple_activities for delete to authenticated
 using (exists (select 1 from public.couple_members m where m.couple_id=couple_activities.couple_id and m.user_id=(select auth.uid())));
