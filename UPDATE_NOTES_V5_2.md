# Your Space, Our Space v5.2 — Family Home & Daily Moments

## Install
1. Apply the changed source files to the same relative paths in your GitHub repository.
2. In Supabase SQL Editor run `supabase/032_family_home_daily_moments.sql` **after** 030 and 031.
3. Commit to GitHub and check Vercel's build logs and deployed site.
4. Test with at least two distinct family member accounts.

## Changes
- `Family <3` now opens Family Home instead of the family management page.
- Family Home has an editable family name, description, and profile image (owner/admin only, enforced by RPC).
- Each member can share one daily image with a caption, automatically hidden after 24 hours; only the uploader can replace/delete their own image.
- Each family member gets a dedicated photo slot; private image links expire after ten minutes and are refreshed on reload/periodic refresh.
- Family Notes are shared within the family and show author nickname plus original creation date.
- Personal Notes and Checklists now display their creation date; couple notes already had a timestamp and now explicitly say Created.
- Family History receives metadata-only events for photo, note, and family profile actions.

## Important limitations / outstanding work
- Expired photos become inaccessible by database and Storage policy, but **physical removal of expired files from Supabase Storage requires a trusted scheduled cleanup job**, not included in this patch. Do not assume storage is automatically cleaned.
- Photo preview links are temporary; refreshing reloads signed URLs. If a signed URL expires before refresh, reload the page.
- Family note editing/deletion and full-screen image lightbox are not yet implemented.
- Other Family Space modules (Plan, Wallet, Music, Reminders, Activity, Chats) remain on the roadmap.
- Existing family profile photo files may remain in Storage when replaced; secure cleanup is still required.
- This package was syntax-checked, but production build was not completed due to incomplete locally installed TypeScript dependency definitions. Verify Vercel build and live RLS with two users.

## Privacy
Family photos use the new private `family-private` bucket. RLS checks family membership and per-uploader ownership. Do not make the bucket public or disable RLS.
