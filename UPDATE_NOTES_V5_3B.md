# v5.3b - Bubble motion and Family Gallery UI

Changed files only: src/pages/OurReminders.tsx, src/pages/FamilyGallery.tsx, src/style.css.

- Reminder bubbles bounce across the viewport for 50 seconds; click/tap to pop.
- Random delay between 3 seconds and 3 minutes after each bubble.
- Family Gallery photos open inside the website with zoom buttons, wheel zoom, and original download.
- Family Gallery delete uses a styled confirmation dialog instead of window.confirm.

No SQL migration required. Replace matching files in GitHub and check Vercel build.

LIMITATIONS: Touch pinch-to-zoom and conversion of every other native confirm dialog are not included in this patch. Full production build and live browser tests have not been verified.
