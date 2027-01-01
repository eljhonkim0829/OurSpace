# v4.8.2 Reminder Stability and Layout

- Replaced fragile Supabase Realtime reminder listeners with 30-second foreground refresh and immediate refresh on tab return. This avoids the observed post-subscribe listener registration crash. Updates are near-real-time rather than instantaneous.
- Prevented the global bubble error boundary from rendering a giant card that squeezes the main application. Unexpected bubble errors remain logged to the browser console.
- Improved reminder composer/collection responsive layout and minimum card widths.
- No new database migration. Keep existing 028 migration and private RLS policies.
- Verify two partner accounts, creating/deleting reminders, background/foreground refresh, bubble display, mobile layout.
