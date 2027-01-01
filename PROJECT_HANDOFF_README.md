# YOUR SPACE, OUR SPACE — PROJECT HANDOFF

**Release:** v4.4 Shared Experiences (January 2027)
**Status:** React/Vite + Supabase + Vercel web application. Android APK not released. Games are planned but not implemented.

## Read this first in a new ChatGPT conversation

> Continue developing Your Space, Our Space from the attached v4.4 project ZIP and this handoff. Do not rebuild from scratch or assume older ZIPs contain the latest fixes. Inspect the actual source files and migrations before editing. Preserve working photo galleries, 24-hour photos, location pings, shared music, chat, partner presence, and the six themes. User prefers a complete project ZIP per approved release, with clear instructions, a release-notes notification, and a refreshed handoff README. Avoid claiming untested features are fully verified. Games remain on standby until major fixes are done.

## Stack and deployment

- React 19, TypeScript, Vite, react-router-dom, lucide-react, Supabase JS.
- Vercel hosts the frontend. Supabase handles Auth, Postgres, Storage, Realtime.
- `.env` is not included; set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel and locally.
- Never put service-role secrets in VITE_ variables or commit `.env`.
- `npm ci`, `npm run build`, `npm run dev` from project root.
- Deploy by pushing source to GitHub main; Vercel builds automatically.
- Planet logo/favicon is kept in GitHub public folder; preserve any current production favicon files if the ZIP does not include them.

## Current working features (user-reported)

- Google login, profile pictures, private couples space.
- Our Moments weekly gallery: user confirmed photos display correctly in v4.3.
- 24-hour photos: user confirmed upload and display working in v4.3.
- Location ping works on Android phone; PC geolocation can be inaccurate (showed Pasig instead of Quezon City). One-hour expiry, confirmation, stop-sharing and map controls exist.
- Shared music upload, categories, downloads, shuffle/repeat, Listen Together, Android media-session integration (not fully live-tested across two devices).
- Partner chat, presence, shared planning, notes, expenses, settings and themes.
- v4.3 notification bell, APK coming-soon page, release notes, cursor overlay fix and photo confirmation dialog.

## v4.4 changes

1. Our Space submenu `Overview` renamed to `Us <3` (route stays `/our-space`).
2. Desktop daily photo panel no longer stretches to location map height.
3. Partner status heart uses a dedicated center grid column independent of name length.
4. Our Plan has a compact summary strip, refined tabs/cards and responsive spacing.
5. Our Music gets a theme-aware Listening Lounge hero, improved song and category styling; original playback logic unchanged.
6. Our Activity has separate tabs: Daily Question, Goals & Challenges, Date Ideas, Check-ins & Notes, Our Games.
7. Daily Question for Two stores one answer per user/day/couple using migration `supabase/027_daily_question.sql`. Both partners' answers are shown together once the viewer has answered; date follows Asia/Manila.
8. Our Games is an explicitly non-playable future-feature showcase.
9. Release notes updated to v4.4.

## REQUIRED new migration

Run `supabase/027_daily_question.sql` in Supabase SQL Editor once before using Daily Question. It creates `public.couple_daily_answers` with member-only SELECT and own-answer INSERT policies. Existing migrations 001–026 should NOT be blindly rerun against a live database.

## Open tasks and validation

- Confirm Daily Question works on both partners' accounts and updates on refresh; Realtime updates may require publication configuration.
- Verify all six themes and responsive layouts on desktop and Android Chrome.
- Confirm original photo downloads, photo expiry cleanup of both records and Storage objects, and partner gallery access.
- Verify shared music controls, notification updates and Android background playback on two devices.
- Audit Supabase RLS, private Storage, account deletion and leaving couple.
- Test a production build before public launch. Local npm install may be unavailable in some execution environments; do not confuse ZIP integrity with successful build.
- Do not enable an APK link until a real verified Android package exists.

## Future games — ON HOLD

- Doodle: prompt/challenge drawing and synchronized collaborative free draw.
- Guess the Word: two-player clues/guesses.
- Chess: adapt Gavi Workshop Battlechess logic, do NOT reuse its separate Supabase backend or copy tokens directly; migrate securely with couple-only authorization.
- Checkers: two-player game with validated moves.

## Project conventions and preferences

- Free-tier-friendly services, privacy-first. No public couple photo bucket, no disabling RLS.
- Preserve six themes (Pastel, Snow, Lavender, Midnight, Graphite, Dusk); avoid hardcoded Pastel colors.
- Prioritize mobile usability for photos and location, not just desktop.
- Make controls feel responsive with hover, active, focus, loading, success/error feedback.
- Every future release should update website notification/release notes with a concise change summary.
- User requested combined ZIP updates only when approved, not frequent piecemeal patches.
- Keep this handoff updated for future conversations; ChatGPT cannot guarantee automatic full-chat transfer.

## Important security reminder

Earlier browser screenshots displayed session bearer tokens. Avoid sharing headers containing Authorization and consider revoking exposed sessions. Never include access tokens in handoff files.

## v4.5 addendum
Our Wallet and global Little Reminder Bubbles added. Run `supabase/028_wallet_reminders.sql`. Both features use couple-scoped RLS; reminder settings are local to the browser. Games remain on hold. Preserve working v4.3 photo permissions and v4.4 activities. See `README_V4_5.md`.

## v4.6 follow-up
- Added `supabase/029_notes_and_plan_status.sql` for personal note checklists and shared plan statuses.
- My Notes is separated into regular Notes and Checklists, using a responsive grid; Money, tasks, events, savings goals now use responsive card grids.
- Shared Our Plan to-dos have statuses Not started / In progress / Finished.
- Run the migration before deploying. Verify mobile layout and Supabase writes. Do not overwrite the working private photo Storage fixes.
- Future games (Doodle, Guess the Word, Chess, Checkers) remain deferred.

## v4.7 update
- Reminder page now displays loading, missing-couple, and Supabase error states with Retry rather than appearing blank.
- Reminder bubbles tolerate blocked localStorage.
- New cats/heart-planet favicon in `public/`, linked in `index.html`.
- Confirm `supabase/028_wallet_reminders.sql` is applied; full build and live verification pending.

## v4.8.1 Realtime correction
Reminders page and floating bubbles previously reused a Supabase Realtime channel name, triggering callbacks-after-subscribe crash. Unique channel identities added; verify on Vercel. See README_V4_8_1.md.

## v4.8.2
Reminder channel crash addressed by polling (30s while visible); bubble error overlay hidden; reminder layout widened. Verify on Vercel and both partner accounts.

## v5.0 Family Circle foundation
Added `src/pages/FamilySpace.tsx`, route/sidebar wiring in `src/pages/App.tsx`, styles in `src/style.css`, and `supabase/030_family_circle_foundation.sql`. Run SQL before using Family Space. Current functionality: create/join family, invite code, directory, nickname/relationship editing, non-owner leave. Up to 18 members. **All other Family Space features remain planned, not implemented.** See README_V5_0.md. Do not expose couple data to family members.
