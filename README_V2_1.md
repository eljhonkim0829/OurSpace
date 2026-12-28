# Your Space, Our Space — v2.1 UI and Together Cursors

Based on v2.0 Beta. This is a development build, not a verified production release.

## Changes
- Theme-aware backgrounds, inputs, text and controls across all six themes. Please visually check every screen; some decorative gradients may still need tuning.
- Music volume slider, mute button, remembered volume level.
- Music player spacing to reduce overlap with the partner chat button, including mobile spacing.
- Shared couple name and description editing retained, with a realtime subscription for edits made by either partner.
- Partner's nickname is shown in the editor but can only be changed by that partner; each member edits their own label.
- Optional customizable cursor sharing on Our Space routes only: pointer/heart/star/flower and color, with transient private Realtime broadcasts. No cursor movement is saved in the database.

## Setup
1. Keep your existing Supabase database. Run only `supabase/016_cursors_and_couple_realtime.sql` after migrations 001-015.
2. Copy your local `.env` into this project; do not commit `.env` to Git.
3. Run `npm install`, `npm run build`, then `npm run dev`.
4. Test with two different accounts connected as partners. Open the same Our Space page in two browsers, opt in to cursor sharing on both, and move your cursors. On touch-only devices there is no mouse cursor to broadcast.
5. Test editing the shared title and description from each account; test nickname changes from each member's own editor.
6. Test the volume slider and mute button, and all six themes on mobile and desktop.

## Important limitations
- The realtime cursor channel requires Supabase Realtime authorization and successful execution of migration 016. If cursor sharing is unavailable, inspect Realtime logs and policy errors. It is disabled by default.
- Cursor coordinates are viewport-relative and only shown on the same route; they are not precise element-level collaboration.
- The existing experimental music sync and unimplemented v2.0 beta features are not made production-ready by this update.
- No dependency install or full TypeScript production build was completed in the packaging environment due to missing npm cache entries.
- All features remain subject to Supabase/Vercel free-tier limits.
