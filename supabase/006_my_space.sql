-- v1.0 My Space: run once AFTER migrations 001-005.
-- All records belong to one authenticated user. No partner access is granted here.
create table if not exists public.tasks (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 200), due_date date,
 priority text not null default 'normal' check(priority in ('low','normal','high')),
 completed boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.calendar_events (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 200),
 starts_at timestamptz not null, ends_at timestamptz,
 description text, created_at timestamptz not null default now(),
 constraint ends_after_start check(ends_at is null or ends_at >= starts_at)
);
create table if not exists public.money_entries (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 200),
 kind text not null check(kind in ('income','expense')),
 amount numeric(14,2) not null check(amount>0), category text,
 entry_date date not null default current_date, created_at timestamptz not null default now()
);
create table if not exists public.savings_goals (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 200),
 target_amount numeric(14,2) not null check(target_amount>0),
 saved_amount numeric(14,2) not null default 0 check(saved_amount>=0),
 target_date date, created_at timestamptz not null default now()
);
create table if not exists public.personal_notes (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 200),
 body text not null default '', created_at timestamptz not null default now()
);
do $$ declare tbl text; begin
 foreach tbl in array array['tasks','calendar_events','money_entries','savings_goals','personal_notes'] loop
  execute format('alter table public.%I enable row level security',tbl);
  execute format('grant select, insert, update, delete on public.%I to authenticated',tbl);
  execute format('create index if not exists %I on public.%I (user_id, created_at desc)',tbl||'_user_created_idx',tbl);
  if not exists(select 1 from pg_policies where schemaname='public' and tablename=tbl and policyname='Owner only') then
   execute format('create policy %I on public.%I for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id)','Owner only',tbl);
  end if;
 end loop;
end $$;
-- Fix the previous avatar issue without making private buckets public.
-- Storage SELECT policies may evaluate couple-related subqueries; RLS remains enabled.
grant select on public.couples, public.couple_moments to authenticated;
