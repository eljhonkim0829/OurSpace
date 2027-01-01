# My Family Space — implementation specification (not yet built)

## Scope
Separate Family Circle from couples; 1–18 members, owner/admin/member access roles, self-chosen nickname/relationship label and optional avatar on joining. Custom family title, description, photo. Family <3 sidebar with avatar, Family Plan, Family Activity, Family Wallet, Family Music, Family Reminders, Family Chats.

## Privacy & database
Separate family_circles, family_members, family_invites, family_tasks, family_daily_photos, family_gallery, family_wallet_transactions, family_savings_goals, family_music, family_reminders, family_group_messages, family_direct_threads, family_direct_participants, family_direct_messages, family_message_reads, family_location_pings. All with RLS checking membership and permissions. DMs accessible only to their two participants, not owner/admin. Financial records need per-record visibility. Invite codes hashed, time-limited, revocable; capacity enforced transactionally server-side. Keep couple-private buckets and couple tables untouched. Family files in separate private Storage bucket with path/ownership validation.

## Family Home and photos
Member grid with chosen nicknames, relationship labels, avatars, online/offline status. One independently expiring 24h photo per member, original downloads for authorized members, captions, mobile photo picker, progress/error feedback. Signed URLs with read checks. Scheduled expiry cleanup with protected storage deletion.

## Family Plan / Activity / Wallet
Calendar, birthdays, events, assigned tasks with not-started/in-progress/finished states; daily questions, check-ins, challenges and memories; separate shared transaction ledger, contributions, savings goals, calculator, privacy controls. No actual payment transfer.

## Family Music
Private family audio library with permitted uploads/downloads, playlists and persistent player. Group listening synchronization needs one authoritative playback session and participant reconnect logic; don't reuse two-person state blindly.

## Family reminders
Family bubbles use a visually distinct palette from partner bubbles, appear at randomized 20-second to 3-minute intervals, pop on tap/click, and reveal reminder content without author attribution. Separate storage/permissions; authors visible to authorized moderators in management UI. Respect reduced-motion preferences. Partner bubbles are always enabled by default, with no frequency/off control in the included patch.

## Family Chats
One draggable floating chat head with top-level Your Partner and expandable Family. Family contains group conversation and individual DMs labeled by member nickname and avatar. Separate unread badges, timestamps, read receipts, typing status, muted conversations, and two distinct notification sounds (partner versus family). No sound until browser interaction unlocks audio; no duplicate sounds. Mobile full-screen chat. Only members of each DM may read it.

## Location and safety
Location strictly opt-in per member, confirmation map, immediate revoke, one-hour expiry, accuracy indication, member avatars; no background tracking. Extra safeguards for minors and member removal. Never leak couple data to family.

## Delivery acceptance tests
Production build, migration dry-run, RLS tests with unrelated accounts, 18-member capacity concurrency, invitations and revocation, cross-account 24h photo upload/view/delete/expiry, DM isolation, family group messaging, group music reconnect, bubble animations on Android Chrome, six themes, responsive layouts, notifications and audio, storage cleanup, backup/rollback plan.

## Status
Specification only. No family migrations or frontend Family Space routes have been implemented in this ZIP.
