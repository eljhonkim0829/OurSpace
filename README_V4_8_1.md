# v4.8.1 — Our Reminders Realtime crash fix

## Root cause
`useSharedReminders` is mounted by both the Our Reminders page and the global ReminderBubbles component. Both attempted to attach `postgres_changes` callbacks to the same Supabase Realtime channel name (`reminders-<coupleId>`). When the shared channel had already been subscribed, Supabase threw `cannot add postgres_changes callbacks ... after subscribe()`, causing the page error boundary to display its fallback.

## Fix
Each hook subscription now receives its own unique Realtime channel name, and the existing effect cleanup removes that exact channel on unmount. All callbacks are attached before `.subscribe()`. No SQL migration required.

## Deployment
Upload the updated source to GitHub and let Vercel build. Existing database records, photo/gallery permissions, and favicon are unchanged. Confirm both the Reminders page and global bubbles work while navigating, including two signed-in partner accounts.

## Remaining checks
The production build and live Supabase subscription behavior should be verified on Vercel.
