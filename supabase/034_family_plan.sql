-- v5.4 Family Plan. Run after 030-033.
create table if not exists public.family_plan_tasks (
 id uuid primary key default gen_random_uuid(),
 family_id uuid not null references public.family_circles(id) on delete cascade,
 created_by uuid not null references auth.users(id),
 title text not null check (length(btrim(title)) between 1 and 120),
 description text not null default '' check (length(description)<=1000),
 status text not null default 'not_started' check (status in ('not_started','in_progress','finished')),
 due_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists family_plan_tasks_family_idx on public.family_plan_tasks(family_id,created_at desc);
alter table public.family_plan_tasks enable row level security;
grant select,insert,update,delete on public.family_plan_tasks to authenticated;
create or replace function public.is_family_plan_member(p_family uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.family_members fm where fm.family_id=p_family and fm.user_id=(select auth.uid()));
$$;
revoke all on function public.is_family_plan_member(uuid) from public;
grant execute on function public.is_family_plan_member(uuid) to authenticated;
drop policy if exists family_plan_read on public.family_plan_tasks;
create policy family_plan_read on public.family_plan_tasks for select to authenticated using (public.is_family_plan_member(family_id));
drop policy if exists family_plan_insert on public.family_plan_tasks;
create policy family_plan_insert on public.family_plan_tasks for insert to authenticated with check (public.is_family_plan_member(family_id) and created_by=(select auth.uid()));
drop policy if exists family_plan_update on public.family_plan_tasks;
create policy family_plan_update on public.family_plan_tasks for update to authenticated using (public.is_family_plan_member(family_id)) with check (public.is_family_plan_member(family_id));
drop policy if exists family_plan_delete on public.family_plan_tasks;
create policy family_plan_delete on public.family_plan_tasks for delete to authenticated using (public.is_family_plan_member(family_id) and created_by=(select auth.uid()));
