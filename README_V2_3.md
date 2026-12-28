# v2.3 UI and Listen Together update

Run `supabase/018_shared_volume.sql` in Supabase SQL Editor after migrations 001-017.
Copy your own `.env` into the project folder. Run `npm install`, `npm run build`, `npm run dev`.

Changes: cursor settings as a compact popover, theme-aware cards, music playback persists across route changes, global mini player, and shared volume/mute while Listen Together is enabled.

Test with two connected accounts: start Listen Together on both, change volume/mute, play/pause, seek, switch pages, and verify both players. Mobile browser background suspension/autoplay restrictions still apply.
