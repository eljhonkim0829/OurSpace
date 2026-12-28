-- v1.3: Shared plans. Run once after 007_weekly_gallery.sql.
-- Both members can manage shared plans. No access for nonmembers.
create table if not exists public.couple_plan_items (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 kind text not null check(kind in ('event','todo','bucket')),
 title text not null check(char_length(trim(title)) between 1 and 160),
 details text not null default '' check(char_length(details)<=2000),
 scheduled_at timestamptz,
 completed boolean not null default false,
 created_at timestamptz not null default now(),
 constraint event_has_date check(kind <> 'event' or scheduled_at is not null)
);
create index if not exists couple_plan_items_couple_kind_idx on public.couple_plan_items(couple_id,kind,created_at desc);
alter table public.couple_plan_items enable row level security;
grant select,insert,delete on public.couple_plan_items to authenticated;
grant update (title,details,scheduled_at,completed) on public.couple_plan_items to authenticated;
create policy "Couple members read plans" on public.couple_plan_items for select to authenticated using (public.is_couple_member(couple_id));
create policy "Couple members add plans" on public.couple_plan_items for insert to authenticated with check (public.is_couple_member(couple_id) and created_by=(select auth.uid()));
create policy "Couple members edit plans" on public.couple_plan_items for update to authenticated using (public.is_couple_member(couple_id)) with check (public.is_couple_member(couple_id));
create policy "Couple members delete plans" on public.couple_plan_items for delete to authenticated using (public.is_couple_member(couple_id));
