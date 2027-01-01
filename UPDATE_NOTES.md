# v5.4.1 Family Plan layout repair

Replace `src/pages/FamilyPlan.tsx` and `src/style.css` in the GitHub project.

Cause: the Family Plan component used nested HTML `main` and `header` tags that inherited global application shell rules. Replaced those wrappers with page-specific `div` elements and added scoped responsive styles to prevent narrow-column layout, fixed header height, and overlapping controls.

No Supabase migration. Existing tasks and data unchanged. Verify on desktop and mobile after Vercel deployment.
