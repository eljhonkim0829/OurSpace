# v3.5 Our Activity & Games Foundation

Based on the user's v3.4 ZIP. Overview remains the existing couple dashboard; Our Activity is now a separate route and screen.

## Installation
1. Run `supabase/022_couple_activities.sql` once in Supabase SQL Editor after 021.
2. Preserve your existing `.env` and `public` favicon files when replacing the project.
3. Run `npm install`, `npm run build`, and `npm run dev`.
4. Test with two connected accounts: create goals/challenges, complete and delete them, and verify partner access.

## Features
- Separate Our Activity dashboard, couple goals, challenges, date idea generator, and existing Little Notes / Mood Check-ins.
- Both partners can view and manage shared activities, with database RLS.
- Our Games card reserves space for a future chess port; it does not claim to run multiplayer chess yet.

## Battlechess migration planning
The older Gavi Workshop Battlechess source uses a separate Supabase project and Edge Function. Do not paste its old Supabase URL, publishable key, or authentication tokens into this project. Before adding chess, port the game UI/rules into a React component, install chess.js, create couple-only matches and moves with server-side turn validation, and adapt multiplayer authentication to this project's existing Supabase session. Never trust client-submitted moves without server-side validation.

## Notes
- New activity table is required; existing data is not reset.
- Supabase Realtime postgres_changes notifications require enabling replication for the new table in the dashboard if instant updates are desired. Manual Refresh always works.
- No game backend has been migrated yet.
