-- Run after 012_partner_chat.sql. Partner-only read receipts.
alter table public.partner_messages add column if not exists read_at timestamptz;
grant update (read_at) on public.partner_messages to authenticated;
drop policy if exists "recipient marks partner messages seen" on public.partner_messages;
create policy "recipient marks partner messages seen" on public.partner_messages
 for update to authenticated
 using (public.is_couple_member(couple_id) and sender_id <> (select auth.uid()) and read_at is null)
 with check (public.is_couple_member(couple_id) and sender_id <> (select auth.uid()));
-- Only the read_at column is writable through this grant. Existing select/insert policies remain.
