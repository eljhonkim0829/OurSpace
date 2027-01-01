# v4.8 — Reminder resilience and Us sidebar avatar

- Isolated the reminders route and floating bubble layer with React error boundaries so an unexpected reminder rendering failure cannot blank the whole site.
- Removed the unnecessary loading reset during reminder refresh, which caused the content to disappear and flash.
- Added a circular couple photo beside **Us <3** in the sidebar, with a heart fallback and signed-URL refresh.
- No new Supabase migration. The reminders feature still requires `supabase/028_wallet_reminders.sql` to have been applied.
- Build and two-account testing should be performed before production rollout. If reminders still show an error, capture the visible error or Console stack trace.
