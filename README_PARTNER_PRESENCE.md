# v3.6 - Partner connection widget

Run `supabase/023_partner_presence.sql` in Supabase SQL Editor **after 001-022**.

The widget appears only on Our Space routes after both partner accounts are linked. It uses the existing Supabase user avatars, usernames and couple nicknames. It uses a private Realtime Presence channel scoped by couple ID. Online means the user has this website open with an active Realtime connection (not necessarily currently viewing Our Space). Offline detection can be delayed by network disconnects and mobile browser suspension. The widget does not persist location or activity history.

Test with two distinct browsers/accounts. Check both partner avatars and online indicators. Close one tab and allow a few seconds for the presence timeout. Also verify that a third unrelated account cannot subscribe to the private channel.

No existing migrations should be rerun. No additional paid services are required; Supabase Realtime free-tier limits apply.

Build: `npm install && npm run build`.
