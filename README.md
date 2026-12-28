# Your Space, Our Space — v0.3

React + Vite + Supabase + Google OAuth. **No Cloudflare Turnstile**.

## Setup
1. `npm install`
2. Copy `.env.example` to `.env` and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase publishable key). Never commit `.env`.
3. In Supabase SQL Editor run `supabase/001_foundation.sql`, then `supabase/002_our_space.sql` (only once for a fresh project).
4. Enable Google under Supabase Authentication > Providers. Add `http://localhost:5173/**` to Supabase Authentication URL Configuration redirect allow list.
5. `npm run dev`. Sign in, visit Our Space, create a couple and generate a code; second account joins using the code.
6. Deploy to Vercel Hobby for noncommercial use; add both VITE variables to Vercel project settings and add your deployed URL to Supabase Auth redirect allow list.

## Included features
- Google OAuth and email/password authentication. No CAPTCHA.
- Couple creation and 24-hour invite code; one partner per user.
- Custom shared title, subtitle, member-specific nickname, and shared profile image (max 5 MB).
- One 24-hour photo per member, original bytes uploaded without compression, max 20 MB. Separate expirations; new photo replaces member's prior record.
- Voluntary 1-hour approximate location ping, rounded to ~0.01 degree (~1 km latitude); no background tracking. Link opens OpenStreetMap website, no paid maps API. No embedded map tiles in this release.
- Private Supabase Storage and row-level security for active records.

## Important limitations before public launch
- **Physical file cleanup is not implemented**: expired photos are hidden by RLS and signed URLs are short-lived (60 seconds), but old Storage objects remain until a trusted scheduled cleanup deletes them. Replaced photos/profile pictures also leave old objects. Set up server-side cleanup before allowing substantial usage; do not use a browser-side secret key.
- Location ping expiry is enforced in RLS, but expired rows remain until cleaned.
- The approximate location may still be sensitive; consent is required each time. Location permission works on HTTPS or localhost.
- Signed URLs may remain accessible for up to 60 seconds after expiry.
- The UI map is decorative, with an OpenStreetMap link to view an approximate location. Leaflet map tiles are not yet integrated.
- Planner, money, notes, shared calendar/goals/savings and permanent memories are planned, not implemented.
- No automated tests or full production security audit. Rate-limit invites and add additional anti-abuse controls before a public launch.
- The Supabase Free tier and Vercel Hobby plan have usage limits.


## v0.4 Personal profile and account menu
Run `supabase/003_personal_profiles.sql` in the Supabase SQL Editor **after** 001 and 002. It adds a private `user-avatars` bucket and an avatar path to the existing profiles table.

The top-right avatar opens **My Profile**, **Settings**, and **Log Out**. My Profile lets you update your display name and upload/remove a personal avatar (JPG, PNG, WebP, maximum 5 MB). The personal avatar is separate from the shared couple photo. The browser uses short-lived signed URLs for private images.

Never upload `.env` or secret keys to GitHub. Copy `.env.example` to `.env` and provide your existing Supabase URL and publishable key. No Cloudflare or paid service is required.

Note: This is an account-settings foundation, not a complete privacy/data-export or account-deletion system. Profile-photo cleanup is best-effort; additional maintenance can remove orphaned files.


## v0.5 Account settings
Run `supabase/004_account_settings.sql` after previous migrations.
Deploy the `delete-my-account` Supabase Edge Function using Supabase CLI (`supabase functions deploy delete-my-account`). The function must use Supabase-managed server-side credentials, never frontend VITE_ variables. Test account deletion with two linked test accounts before enabling it for real users.

Username is unique (3–24 lowercase letters/numbers/underscores). Password updates use Supabase Auth; Google OAuth accounts can keep using Google. Sidebar stays fixed on desktop. Ordinary UI text selection and right-click menus are discouraged, but browsers cannot prevent copying/screenshots or developer tools.

## v0.6: Mandatory username onboarding
1. Run `supabase/005_required_usernames.sql` in the Supabase SQL Editor after previous migrations.
2. Copy your existing `.env` into this new folder (never commit it).
3. Run `npm install` and `npm run build`, then `npm run dev`.
4. Sign in with a new or existing account without a username: a required username screen appears before the app.
5. Username: 4–20 characters, case-insensitive unique, letters/numbers/@/underscore/dot only.
6. Without an uploaded avatar, the top-right avatar shows the first alphabetic letter in the username, updating after a username change; if there is no letter it shows the first digit, otherwise `?`.
7. The username gate is enforced in the React UI, not as a database-level prohibition on accessing other tables. Add server-side onboarding enforcement if that security boundary is needed.


## v0.7 avatar fixes
- The personal profile page shows a circular local preview before saving a new avatar. Choose photo, then **Save photo**.
- Uploads are limited to JPG, PNG, or WebP files of at most 5 MiB.
- Each replacement uses a new storage path; the profile record updates first, then the previous storage object is deleted. A failed cleanup is reported to the user.
- The top-right avatar refreshes from the updated profile path; users without photos see their username initial.
- If the photo remains an initial, inspect the profile-page status message and browser console, and verify the `user-avatars` bucket and policies from `003_personal_profiles.sql`.
- No new database migration is required for v0.7 if you already ran `003_personal_profiles.sql`.
- Run `npm install`, `npm run build`, then `npm run dev`.

## v0.8 — Automatic avatar compression
Profile photos above 5 MiB are automatically resized and encoded as JPEG in the browser, targeting 5 MiB or less before upload. Photos already within the limit are kept unchanged. Transparent areas in oversized PNG/WebP images become white; resizing may reduce detail. The existing private `user-avatars` bucket and 5 MiB server-side limit remain in place. No additional SQL migration is required.


## v0.9 avatar reliability fix
The avatar save now verifies the database path and signed URL before clearing the preview, and displays explicit errors if the link fails. The display-name save uses a targeted UPDATE rather than a separate UPSERT. No additional SQL migration is required when `003_personal_profiles.sql` and existing grants are applied. If the avatar path still stays NULL, inspect the error displayed on the profile page and the POST/PATCH request.

## v1.0 — My Space (new)
This update builds on v0.9 and preserves Google OAuth, profile photos, account settings, and Our Space.

1. Back up your current project and extract this complete ZIP to a new folder.
2. Copy your existing `.env` into the new project (never commit it).
3. In Supabase SQL Editor run `supabase/006_my_space.sql` **once**, after the earlier migrations. It creates five owner-only RLS tables and grants the couple-table read privileges required by existing private Storage policies. It does not disable RLS.
4. Run `npm install`, `npm run build`, and `npm run dev`.
5. Test a task, calendar event, income/expense entry, savings goal, and note; refresh to confirm persistence. Test with a second account to verify records are isolated.

The planner provides task lists and dated events (not yet a full month-grid calendar). Money records are manual journal entries, not bank balances or real transfers. Savings progress is manually entered. The home dashboard counts stored items. Couple shared calendar, shared savings, interactive map, and photo cleanup remain future work.

### Build verification
This ZIP was checked for archive integrity. npm dependency installation timed out in the packaging environment, so a production TypeScript build was not verified; run `npm run build` locally and report any errors.

## v1.1 — Our Moments weekly gallery

Run **`supabase/007_weekly_gallery.sql` once**, after 006. This creates a separate weekly gallery (up to 8 original photos per partner, 7-day independent expiration). The original 24-hour daily updates remain unchanged. Weekly uploads accept JPEG/PNG/WebP up to **20 MB per file**, uncompressed. The two galleries are private and RLS hides expired photos immediately. A private security-definer Storage authorization function also isolates the personal avatar bucket from couple-specific table permissions.

**Important: physical cleanup requires a scheduled backend job.** Deploy `supabase/functions/cleanup-expired-photos` as a Supabase Edge Function, set a strong server-only `CLEANUP_SECRET`, and invoke its POST endpoint hourly from a trusted scheduler with header `x-cleanup-secret`. Deploy with `--no-verify-jwt` *only because the function checks the separate secret itself*. Never put the cleanup secret or service-role key in the frontend. This cleanup function removes expired weekly gallery objects and rows in batches of 100; run hourly to keep storage usage down. It is **not automatically scheduled by installing this ZIP**. Do not publicly launch claiming physical deletion is automated until the scheduler is configured and tested. The original 24-hour daily photos also require their own physical cleanup; their database expiry checks already hide them.

To deploy the function using the Supabase CLI (optional after local testing):

```sh
supabase functions deploy cleanup-expired-photos --no-verify-jwt
supabase secrets set CLEANUP_SECRET=YOUR_LONG_RANDOM_SECRET
```

The app uses the same existing `.env` variables. No new frontend keys or paid mapping services are required.


## v1.2 — My Money calculator

The My Money page now includes a collapsible calculator. It evaluates arithmetic locally (without `eval`), supports parentheses and normal operator precedence, and lets a signed-in user record the result as either income or expense with a description. Recorded transactions are inserted into the existing `money_entries` Supabase table and appear in the journal and balance immediately after refresh. No additional SQL migration is required beyond `006_my_space.sql`. This calculator does not move money or connect to any bank.

## v1.3 - Our Plan and navigation
Run `supabase/008_our_plan.sql` in Supabase SQL Editor **after 007**. This adds shared calendar entries, to-dos and bucket-list items, with couple-member-only RLS. Both partners can add, complete, and delete shared entries. The Our Space sidebar now expands to Overview, Our Plan, and Our Activity. Our Activity currently reuses the existing Our Space dashboard (Daily Updates, Weekly Gallery, Location Pings); a dedicated activity layout is planned. The Money calculator is labeled **Calculator**, and the sidebar label is **YOUR CORNER**.

Do not re-run earlier migrations. No new environment variables. Keep `.env` private. This version does not yet include automated physical deletion of expired photos.

## v1.4 — Settings and Our Savings (December 2026)
**Existing installations:** run only `supabase/009_preferences_and_shared_savings.sql` in Supabase SQL Editor, after migrations 001–008. Do not rerun old migrations. Back up the database before changing production schemas.

Settings now has its own navigation: Appearance, Privacy, Notifications, and Account & Security. All six themes (Pastel, Snow, Lavender, Midnight, Graphite, Dusk) apply across the site and save to `user_preferences`. Pastel is the default. Preferences are also cached locally to minimize theme flash on reload.

Privacy: voluntary location pings are disabled by default for new preferences. Enable in Settings > Privacy before sending a ping; turning off attempts to delete existing pings. This is a frontend preference check, not a substitute for authorization/RLS. Couple membership and expiry must remain enforced in the database. Automatic browser notifications and data export are NOT implemented yet; the notification preference is saved for future use.

Our Plan now includes Our Savings: create a shared goal, record each member's manual contributions, see progress and personal contribution totals, and delete a goal. This is recordkeeping only, not a wallet or money transfer. Financial values are stored as integer centavos. Both couple members can read the shared goals; existing owner-only personal finance records remain separate.

Test with two linked accounts and verify the SQL migration and `npm run build` before deploying. Use only free-tier services. No `.env` file is included in this archive.


## v1.5: Our Music
Run `supabase/010_our_music.sql` once in Supabase SQL Editor after migration 009.
Open **Our Space → Our Music**. Create your own category names, upload an MP3/M4A/AAC/OGG/WAV/WebM audio file up to 20 MB, choose a category, and use the built-in player. Songs and categories are shared with your connected partner. Uploaded files are private; each uploader can delete their own tracks. Deleting a category leaves its songs uncategorized.

**Free-tier warning:** Uploaded audio consumes Supabase Storage and bandwidth. No paid music services are used. Upload only files you have rights to store and share. The player works for each user independently; real-time synchronized listening is **not** implemented yet. This release does not include a global mini-player across routes or automatic orphan-file cleanup after account/couple deletion.

## v1.6 — Membership permissions and private storage isolation

**Upgrade from v1.5:** In Supabase SQL Editor run `supabase/011_membership_permissions.sql` once. No existing migration needs to be rerun. The migration grants `authenticated` SELECT/UPDATE on `couple_members` (with existing RLS policies still limiting visibility and edits), restores read permissions needed by the older couple photo schema, and replaces the `couple-private` read policy with a scoped authorization helper. Personal `user-avatars` access should no longer depend on direct table reads in the couple-private storage policy.

The helper must be created by the normal database owner via Supabase SQL Editor, not a limited client role. It is restricted to authenticated callers and checks membership plus the exact stored photo path and expiry. It does not grant unrestricted couple data access.

**Verification:** Test with two linked accounts and one unrelated account. Members should read their shared couple data; unrelated accounts must not read other couples' membership rows or photo files. Test personal avatars and the Our Music upload/playback. Do not disable RLS to resolve any errors.

For existing projects with manually modified policies, inspect `pg_policies` and reconcile before deploying publicly. This release is a database permission/Storage isolation update; it does not add synchronized music playback or other new features. No paid services required.

## v1.7 Partner Chat
Run `supabase/012_partner_chat.sql` after `011_membership_permissions.sql`.
The floating chat head appears for users linked to a couple. Only the two members can read/send messages through RLS. Messages are persisted in Supabase and refreshed through Realtime with a 12-second fallback poll. Only plain text messages are supported; no attachments or push notifications yet.
Test with two accounts in separate browser sessions. If Realtime is not available, messages should still arrive via polling.
