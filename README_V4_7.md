# v4.7 — Reminder visibility and favicon

Based on v4.6. Updated `src/pages/OurReminders.tsx` to show a visible loading state, a specific Supabase error and retry action, and a friendly empty state when no partner is connected. Browser storage failures no longer crash the reminder bubble overlay. Improved reminder form spacing and focus visibility.

Added `public/ourspace-favicon.png` and `public/ourspace-favicon.ico` from the newly designed cuddling cats/heart planet icon. Updated `index.html` to use these filenames with a cache-busting query.

## Important
If reminders say the database table is missing, run `supabase/028_wallet_reminders.sql` in Supabase SQL Editor. Do not disable RLS. If it still fails, copy the on-page error (without credentials) for targeted diagnosis.

## Verification
ZIP integrity verified. Full production build not verified because dependency installation timed out. Test reminder page and bubbles with two linked accounts after deployment.
