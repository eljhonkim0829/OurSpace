# Your Space, Our Space - v2.5 Music Update

This is a full project ZIP based on the supplied v2.4 theme-fix project.

## Changes
- Floating music panel can open a searchable library, filter by manually created categories, and select tracks.
- Shuffle and Repeat Off / Repeat Song / Loop Library controls appear in the main and floating players.
- One persistent audio element is retained when navigating between app sections.
- When Listen Together is active, repeat and shuffle preferences are written to the shared Supabase session; partner receives them through existing realtime/polling logic.
- Floating library and controls use the existing CSS theme tokens (panel, ink, field, line, muted, accent).

## Setup
1. Keep your previous project as a backup. Extract this ZIP to a new folder.
2. Copy your local `.env` into the new folder (never upload it to GitHub).
3. In Supabase SQL Editor, run `supabase/019_music_playback_modes.sql` **after** migration 018.
4. Run `npm install`, `npm run build`, and `npm run dev`.
5. Test with two linked accounts and audio files you have permission to use.

## Notes
- A browser can block autoplay until the user interacts with the player.
- Sync is best effort; two devices may drift because of network latency or buffering.
- No paid services or music API keys are required. Supabase free tier has storage and realtime limits.
- The project was syntax-checked but the full production build could not be executed here due to missing cached npm dependencies.
