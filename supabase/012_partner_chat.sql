-- v1.7: Private couple-only chat. Run after 011_membership_permissions.sql.
create table if not exists public.partner_messages (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(trim(body)) between 1 and 2000),
 created_at timestamptz not null default now()
);
create index if not exists partner_messages_couple_created_idx on public.partner_messages(couple_id,created_at desc);
alter table public.partner_messages enable row level security;
grant select,insert on public.partner_messages to authenticated;
drop policy if exists "partners read their chat" on public.partner_messages;
create policy "partners read their chat" on public.partner_messages for select to authenticated using(public.is_couple_member(couple_id));
drop policy if exists "partners send their chat" on public.partner_messages;
create policy "partners send their chat" on public.partner_messages for insert to authenticated with check(sender_id=(select auth.uid()) and public.is_couple_member(couple_id));
-- Realtime broadcasts changes only to subscribers authorized by RLS.
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='partner_messages') then
  alter publication supabase_realtime add table public.partner_messages;
 end if;
end $$;
