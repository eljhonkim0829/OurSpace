# v3.2 Responsive and Visual Polish

This is a complete project based on v3.1 with improved mobile layout, an opaque themed slide-out sidebar, responsive photo grids, touch-friendly buttons and inputs, responsive map, chat, music popup, and typography.

A React hook-order bug in `src/pages/App.tsx` was also corrected by moving the mobile navigation effect before conditional returns.

## Install
1. Keep a backup of your existing project.
2. Copy your `.env` locally (do not commit it).
3. Run `npm install`, `npm run build`, and `npm run dev`.
4. Test all six themes on a real phone, especially the menu, photo upload, location permission and map, chat, and music playback.
5. Commit changes to GitHub to deploy via Vercel.

No new Supabase migration is required. Browser location sharing requires HTTPS (Vercel provides it) and explicit permission. This release does not fix unresolved location-ping database permissions.
