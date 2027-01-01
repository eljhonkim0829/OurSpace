# v5.0 Family Circle Foundation

This is the **first implemented stage** of My Family Space, not the completed Family Space feature set.

## Implemented
- Separate `/family-space` route and sidebar entry.
- Create a family with a custom name and initial family nickname/relationship.
- Join via private expiring invitation code.
- Family member directory with roles, capped at 18 by an atomic server-side function.
- Edit your own family nickname/relationship, leave as non-owner.
- Database Row Level Security for membership-scoped reads; mutations via authenticated RPCs.

## Required installation
1. In Supabase SQL Editor, run `supabase/030_family_circle_foundation.sql` **once**, after earlier migrations.
2. Upload the full source tree to your GitHub repository (not node_modules, dist, or .env).
3. Keep existing Vercel environment variables; deploy and check build logs.
4. Sign in, create a family, generate a code, and join from a second account.

## Not yet implemented
Family photo/avatar uploads, owner transfer, family deletion, member removal, role promotion, family chat, family group chat, family daily photos, wallet, plan, activity, music, reminders, group listening, and family GPS. They require additional secure schema, frontend, and live two-account tests. Existing couple-only data is intentionally not reused.

## Verification
ZIP integrity and source structure verified. Full npm build and live Supabase multi-account tests not completed in this environment. Do not claim production readiness until verified.
