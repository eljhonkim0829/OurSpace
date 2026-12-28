# Your Space, Our Space — v2.0 beta (integration build)

This is an upgrade to the supplied v1.8 project, not a fully verified production release.

## Included in this update
- Sticky top header with account avatar/dropdown.
- Settings replaces the main sidebar while open, with Back to Your Corner; all six existing themes retained.
- Experimental partner synchronized music playback: Join / Start Together, shared track, play/pause, seeking and 6-second reconciliation using Supabase Realtime and PostgreSQL. The audio player is still page-local, not a persistent global mini-player. Mobile autoplay restrictions may require a tap.
- Partner-only Little Notes and Mood Check-ins in Our Activity.
- Existing v1.8 chat (avatars, timestamps, read receipts), music library, planner, finances, couple space, and photos retained.

## Upgrade from existing v1.8
1. Back up your current project. Extract this complete ZIP.
2. Copy your private `.env` into the extracted project root. Never commit `.env`.
3. Run existing migrations through `013_chat_read_receipts.sql` if not already applied.
4. Run `supabase/014_listen_together.sql` then `supabase/015_couple_checkins.sql` in Supabase SQL Editor, in order.
5. Run `npm install`, `npm run build`, `npm run dev`.
6. Test with two partner accounts on separate browsers/devices. Both must click Join / Start Together. Try selecting a track, pausing and seeking; test notes and mood updates. Check Settings sidebar and sticky header on long pages.

## Not complete yet / required before production
- The listening player is not persistent across navigation. Resync is best effort, not sample-accurate. Simultaneous edits may race. Presence and shared queue are not implemented.
- No interactive embedded location map, Memory Book, automatic notifications, chat typing/reactions, or fully tested account-deletion lifecycle.
- Expired photo objects require deployed and scheduled cleanup; merely including Edge Functions does not schedule them.
- Review RLS, permissions and storage cleanup before launch; test two-account isolation and permissions.
- The archive was syntax-parsed but a full TypeScript/Vite build could not be completed here because npm packages could not be downloaded.

No paid service or subscription is required for the code, but free-tier quotas and terms apply.
