-- v4.4: daily question for connected partners. Apply once in Supabase SQL Editor.
create table if not exists public.couple_daily_answers (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 question_date date not null,
 answer text not null check (char_length(answer) between 1 and 1200),
 created_at timestamptz not null default now(),
 unique(couple_id,user_id,question_date)
);
alter table public.couple_daily_answers enable row level security;
drop policy if exists "Members read daily answers" on public.couple_daily_answers;
create policy "Members read daily answers" on public.couple_daily_answers for select to authenticated
 using (exists(select 1 from public.couple_members m where m.couple_id=couple_daily_answers.couple_id and m.user_id=(select auth.uid())));
drop policy if exists "Members create own daily answer" on public.couple_daily_answers;
create policy "Members create own daily answer" on public.couple_daily_answers for insert to authenticated
 with check (user_id=(select auth.uid()) and exists(select 1 from public.couple_members m where m.couple_id=couple_daily_answers.couple_id and m.user_id=(select auth.uid())));
revoke all on public.couple_daily_answers from anon;
grant select,insert on public.couple_daily_answers to authenticated;
