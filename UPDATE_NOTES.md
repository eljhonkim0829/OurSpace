# v5.6.3 Theme Stability Patch

Replace `src/style.css` in your GitHub repository. No Supabase migration.

- Uses the six existing theme palettes (pastel, snow, lavender, midnight, graphite, dusk).
- Fixes outgoing message timestamp/seen indicator contrast on accent bubbles.
- Keeps incoming messages, forms, selected tabs, and chat panels theme-aware.
- Adds visible keyboard focus to conversation controls.
- Does not change chat logic, family data, or theme selections.

Verification: archive integrity checked; live browser rendering and production build require deployment testing.
