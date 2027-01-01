# Your Space, Our Space — Project handoff (v5.1)

Latest base: v5.0 Family Circle foundation, plus v5.0.1 family sidebar import hotfix. Existing React + Vite + TypeScript + Supabase app; deploy on Vercel from GitHub. Keep `.env`, `node_modules`, and `dist` out of GitHub. User prefers a ZIP; use changed-files ZIP for small updates, full source ZIP for major milestones.

Working features reported by user: couple gallery and 24-hour photo uploads/display, phone location pings, partner reminders after v4.8.2; visual bubble patch v4.8.3. Do not casually change private Storage RLS or location code.

Family requirements: private circles up to 18, user-defined nickname/relationship label separate from Owner/Admin/Member, family home and each member's 24-hour photo, Family Plan, Activity, Wallet, Music, Reminders, group and private chats via draggable bubble, separate partner/family sounds, member sidebar, online status, Family History. Family bubbles distinct in color, randomized 20 seconds–3 minutes, anonymous when popped; user requested always on. Future games Doodle (prompt + free-draw), Guess the Word, Chess (adapt old Battlechess), Checkers on standby.

Implemented family stages: 030_family_circle_foundation.sql with membership and invitation RPCs; 031_family_presence_history.sql adds membership history with RLS; FamilyMembersPanel shows online members and read-only history. Current UI still contains coming-soon placeholders for unimplemented family modules. Family Circle SQL permissions needed repair in earlier deployment; 031 includes SELECT grants while retaining RLS. Do not assume all prior production migrations were applied: check Supabase migration history.

Next: test 031 with two accounts, then implement family daily photos with per-member 24h expiry, private storage access, and file cleanup. Add each major module with proper RLS, tests, and migration. Group/private chat must protect DMs even from admins; family activity feed must never log DM content or precise location trails.

## v5.2 Family Home (2027-01-01)
New `src/pages/FamilyHome.tsx` and `supabase/032_family_home_daily_moments.sql`. Family Home, private individual 24-hour photos, family profile editing, family notes, and note creation timestamps. Read `UPDATE_NOTES_V5_2.md` for setup and limitations. Family photo Storage physical cleanup and the remaining family modules are unfinished. v5.1.2 sticky Members header/drawer must remain working.
