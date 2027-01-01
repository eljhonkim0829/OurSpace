# v5.1 Family Members & History

This release builds on the v5.0 Family Circle foundation and the v5.0.1 sidebar update.

## Added
- Collapsible Family Members panel on the right of the Family Circle management page, with family nicknames, relationship labels, and live Supabase Presence online indicators.
- Family History tab with a database-backed, read-only log for family creation, joins, departures, and profile-label changes.
- Responsive panel moves beneath main content on narrow screens.
- No direct client INSERT/UPDATE/DELETE privileges on family history.

## Install
1. Back up your current GitHub source and Supabase database.
2. Replace project files with this source, retaining Vercel environment variables.
3. Run `supabase/031_family_presence_history.sql` in Supabase SQL Editor AFTER migration 030.
4. Deploy to Vercel. Test with two signed-in accounts and check family membership and presence.

## Not implemented yet
The following are **not** complete in this ZIP: family 24-hour photos, family calendar/tasks, wallet, music, reminder bubbles, private/group chat, notification sounds, and activity events for future shared features. The right panel's member click currently shows profile information; private messaging is a future release. The presence indicator reflects an active connection and can be delayed by mobile browser suspension. The activity log records membership-related actions only; future features must add their own server-validated events.

## Verification
The ZIP structure was checked. `npm install` timed out in this environment, so `npm run build` could not be verified. Run it locally or inspect Vercel logs before treating the release as production ready.
