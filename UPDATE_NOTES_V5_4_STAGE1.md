# v5.4 Stage 1 — Family Plan

This is an incremental implementation, **not** a finished Family Space.

## Included
- Functional Family Plan page replacing the placeholder.
- Create tasks with title, details and optional due date.
- Update task status: Not started, In progress, Finished.
- Delete own tasks with confirmation.
- Per-family data filtering and database row-level policies.
- Responsive task cards.

## Install
1. Copy files preserving paths into GitHub.
2. Run `supabase/034_family_plan.sql` in Supabase SQL Editor.
3. Deploy and test with two family members, then with a member of a different family.

## Not included / remaining
Family Activity, Wallet, Music, Reminders, group/private chats, sound notifications, cleanup jobs, and the stationary bubble fix. Full production build and live Supabase tests must pass before final release.
