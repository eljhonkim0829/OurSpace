# v3.1 Visual Polish

This release is based on the v3.0 mobile project, with the corrected opaque mobile sidebar stylesheet.

## Changes
- Consistent card borders, spacing, radius, and restrained shadows.
- Clearer heading hierarchy, nav active states, buttons, and inputs.
- Theme-aware music, chat, placeholder and sidebar colors.
- Subtle hover polish with reduced-motion support.
- Mobile touch-target and card refinements.

No Supabase migration required. No application logic changed.

## Test
Run `npm install`, `npm run build`, and `npm run dev`. Test all six themes and mobile drawer.

IMPORTANT: If your GitHub version has newer code than v3.0, do not replace the whole project. Compare `src/style.css` first or apply only the v3.1 appended CSS rules.
