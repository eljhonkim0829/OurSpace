# v5.6 — Family Chats first implementation

## Install
Copy the files in this patch into their matching repository paths. Run `supabase/037_family_chats.sql` in Supabase SQL Editor after migration 036. Commit and check Vercel build logs.

## Added
- Family Chats page: group conversation and member-to-member private conversations, scoped by Family Circle.
- The existing draggable floating chat now offers Your Partner and Family views.
- Family nickname labels, basic message timestamps, 8-second polling, separate soft partner/family tones after browser audio permission.
- Family Music Media Session metadata and play/pause handlers, plus shorter UI wording.
- SQL row-level security: group messages visible to members, DMs only to sender and recipient, recipient must be in the same family at send time.

## Not finished / limitations
- This is a first implementation, not a production-verified release. Full `npm run build` could not be completed locally because npm dependencies/types were incomplete; TSX parse checks passed.
- Notifications only work reliably when the relevant chat component is mounted and the browser allows sound. No background push notifications or reliable notification sounds with the website closed.
- Family chat polls every 8 seconds; it is not Supabase Realtime push. Global unread counters and per-conversation seen status are not yet implemented.
- Android background playback is not guaranteed. Media Session adds metadata and controls but cannot override OS suspension.
- Full family chat integration and accessibility, group privacy and multi-account tests remain necessary.
- The known stationary reminder bubble bug is not addressed by this patch.

## Test
1. Run migration 037 and deploy.
2. Sign into two accounts belonging to the same family; test group chat and DMs.
3. Confirm a third family member cannot read a DM between the first two.
4. Switch Family Circle and confirm its messages are separate.
5. Open the floating chat and select Family; test mobile layout.
6. Start music on Android and test lock screen/media controls. Background playback depends on the device.
