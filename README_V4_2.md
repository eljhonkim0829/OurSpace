# v4.2 Gallery delete confirmation

Changes: `src/pages/WeeklyGallery.tsx`, `src/style.css`.

- Delete icon opens a confirmation dialog showing the selected photo.
- Cancel leaves the photo untouched; confirmation invokes the existing deletion flow.
- Deletion shows progress and error feedback; original storage cleanup errors remain visible.
- Responsive dialog, focus outline, reduced-motion styling.

No SQL migration is needed for this UI change.

Important: this update does NOT resolve existing Supabase Storage `NoSuchKey` errors for photo preview or download, nor the daily upload issue. Do not delete photos to troubleshoot those errors.

Build verification could not complete in the provided environment because installed type-definition dependencies are incomplete (TS2688). Run `npm install` and `npm run build` locally or let Vercel build, then verify the dialog before deploying publicly.
