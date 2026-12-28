-- v2.1: Run after migrations 001-015. Never expose the couple channel publicly.
-- Each authenticated member may use only their own couple's private cursor channel.
-- Realtime channel name is cursor-<couple UUID>.
create policy "couple members receive private cursor events"
on realtime.messages for select to authenticated
using (
  realtime.topic() like 'cursor-%'
  and public.is_couple_member(substring(realtime.topic() from 8)::uuid)
);
create policy "couple members send private cursor events"
on realtime.messages for insert to authenticated
with check (
  realtime.topic() like 'cursor-%'
  and public.is_couple_member(substring(realtime.topic() from 8)::uuid)
);
-- Enable Postgres changes for couple profile updates; no-op if already added.
do $$begin
  alter publication supabase_realtime add table public.couples;
exception when duplicate_object then null;
end$$;
do $$begin
  alter publication supabase_realtime add table public.couple_members;
exception when duplicate_object then null;
end$$;
-- Ensure both partners can update shared couple metadata, while nickname updates remain self-only.
grant select, update on public.couples to authenticated;
grant select on public.couple_members to authenticated;
grant update(nickname) on public.couple_members to authenticated;
