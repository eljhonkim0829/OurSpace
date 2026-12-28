# v2.4 Theme Consistency Fix

Based on the v2.3 hotfix project. This release focuses on appearance only; it does not change the Supabase schema or any account data.

- Centralized six-theme semantic colors for raised panels, subtle surfaces, hover states, text, focus outlines, and danger actions.
- Removed broad button and text overrides that could cause unreadable combinations.
- Updated music category tiles, photo placeholders, settings controls, chat, player, and input colors to use the active theme.
- Preserved the original feature code and database migrations.

## Install
Copy your existing `.env` into this folder. Run `npm install`, then `npm run build` and `npm run dev`. No SQL migration is required.

## Verification
The ZIP archive is checked for integrity. Full TypeScript build verification was unavailable because the environment's preexisting node_modules contains missing type definitions. Run `npm install` locally to restore dependencies before building.

Test each theme in Settings > Appearance across Our Space, Our Music, Planner, Money, chat, and profile pages. If any element remains hard to read, report the page and theme.
