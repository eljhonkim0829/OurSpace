# v5.1.1 Family Drawer + Moving Bubbles

Based on the v5.1 Family Members & History release.

Changed files:
- src/pages/FamilySpace.tsx
- src/pages/FamilyMembersPanel.tsx
- src/pages/OurReminders.tsx
- src/style.css

Family Members and History now open as a right-side overlay drawer via the Members & History button. The drawer uses the existing Supabase Presence and family activity records. On mobile it is a scrollable right-side overlay, with backdrop click, close button and Escape key support.

Reminder bubbles now display reminder text inside a circular, moving soap bubble; they cross the screen without requiring or accepting a tap to open. Their 20-second to 3-minute random schedule and existing partner-only data remain unchanged. Long reminders are visually truncated inside the circle; the full text remains accessible in Our Reminders.

No new SQL migration. Keep previously applied 030 and 031 migrations. Upload these files to the matching GitHub paths. No changes to other pages or database policies.

Verification: syntax-transpilation passed; production build and browser behavior not verified. Test desktop/mobile and Supabase Presence after deployment.
