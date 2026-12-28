-- v1.4. Run after 008_our_plan.sql. This migration creates new tables only.
create table if not exists public.user_preferences (
 user_id uuid primary key references auth.users(id) on delete cascade,
 theme text not null default 'pastel' check (theme in ('pastel','snow','lavender','midnight','graphite','dusk')),
 allow_location_ping boolean not null default false,
 reminders_enabled boolean not null default false
);
alter table public.user_preferences enable row level security;
grant select,insert,update on public.user_preferences to authenticated;
create policy "Preferences owner read" on public.user_preferences for select to authenticated using (user_id=(select auth.uid()));
create policy "Preferences owner insert" on public.user_preferences for insert to authenticated with check (user_id=(select auth.uid()));
create policy "Preferences owner update" on public.user_preferences for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

create table if not exists public.couple_savings_goals (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 title text not null check (char_length(trim(title)) between 1 and 100),
 target_cents bigint not null check (target_cents > 0),
 created_at timestamptz not null default now()
);
create table if not exists public.couple_savings_contributions (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id) on delete cascade,
 goal_id uuid not null references public.couple_savings_goals(id) on delete cascade,
 user_id uuid not null references auth.users(id),
 amount_cents bigint not null check (amount_cents > 0),
 created_at timestamptz not null default now()
);
create index if not exists couple_savings_goals_couple_idx on public.couple_savings_goals(couple_id);
create index if not exists couple_savings_contributions_goal_idx on public.couple_savings_contributions(goal_id);
alter table public.couple_savings_goals enable row level security;
alter table public.couple_savings_contributions enable row level security;
grant select,insert,delete on public.couple_savings_goals to authenticated;
grant select,insert,delete on public.couple_savings_contributions to authenticated;
create policy "Couple savings goal read" on public.couple_savings_goals for select to authenticated using (public.is_couple_member(couple_id));
create policy "Couple savings goal create" on public.couple_savings_goals for insert to authenticated with check (public.is_couple_member(couple_id) and created_by=(select auth.uid()));
create policy "Couple savings goal delete" on public.couple_savings_goals for delete to authenticated using (public.is_couple_member(couple_id));
create policy "Couple savings contribution read" on public.couple_savings_contributions for select to authenticated using (public.is_couple_member(couple_id));
create policy "Couple savings contribution create" on public.couple_savings_contributions for insert to authenticated with check (user_id=(select auth.uid()) and public.is_couple_member(couple_id) and exists (select 1 from public.couple_savings_goals g where g.id=goal_id and g.couple_id=couple_id));
create policy "Couple savings contribution delete" on public.couple_savings_contributions for delete to authenticated using (user_id=(select auth.uid()) and public.is_couple_member(couple_id));
