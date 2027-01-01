# v5.5 — Family Music and Reminders (initial working release)

Apply migration `supabase/036_family_music_reminders.sql` after 035, then upload source files preserving paths.

- Family Music: private per-family bucket, uploads (12 MiB cap), playback and original download. No group sync or playlists yet.
- Family Reminders: family-specific creation/listing and author-owned deletion. The family-wide floating delivery overlay is NOT integrated yet.
- Existing couple recipient-only bubbles are unchanged.
- Family Chats and notification sounds remain unimplemented.
- Full build and two-account authorization testing must pass before production rollout.
- Music stored in Supabase Free counts against shared project storage.
