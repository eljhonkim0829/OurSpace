# v5.3a — Family Gallery (original-quality weekly photos)

Apply to the latest working v5.2 repository, including the v5.1.2 header patch.

## Included
- `src/pages/FamilyGallery.tsx` new gallery page
- `src/pages/App.tsx` Family Gallery link directly after Family Chats, plus route
- `src/style.css` responsive cards
- `supabase/033_family_weekly_gallery.sql` private gallery table, per-member limit, permissions, 8 MiB bucket limit
- `supabase/functions/cleanup-family-gallery/index.ts` optional scheduled physical cleanup endpoint

## Installation
1. Run migration 033 in Supabase SQL Editor **after 032**.
2. Upload the three `src/` files to the matching GitHub paths. Commit and wait for Vercel.
3. Verify with two separate family member accounts: upload, view, download, delete, and attempt a sixth Pictures/fifth Places photo.
4. To reclaim storage, deploy `cleanup-family-gallery` Edge Function and set a strong `CLEANUP_SECRET` using Supabase function secrets. Configure a trusted external daily scheduler to POST with the `x-cleanup-secret` header. Function should retain JWT verification unless your scheduler can authenticate; if disabled for scheduled calls, the secret is mandatory. Run repeatedly until `remainingMayExist` is false. **Without scheduler configuration, physical cleanup is not automatic.**

## Storage and limits
- Family Pictures: 5 active photos per member.
- Picture Places: 4 active photos per member.
- Each original expires exactly 7 days after upload; no permanent archive.
- Each original file must be <= 8 MiB; accepted formats JPG, PNG, WebP. HEIC/HEIF is not supported by this initial version because cross-browser previews are inconsistent.
- No image recompression is performed. Preview uses temporary private signed URLs; Original downloads use authenticated Storage download.
- Quotas are rolling active-photo caps, not calendar-week buckets.
- The 8 MiB limit is enforced on the shared `family-private` bucket and also affects Family Daily Moments and profile uploads. If those must remain 20 MiB, use a separate bucket in a later update.

## Important caveats
- File uploads occur before database reservation. Concurrent uploads are serialized at the database RPC stage, and rejected uploads are removed by the browser where possible. Interrupted uploads can leave orphan Storage objects; administrative cleanup should cover orphans too.
- Existing Family features and Partner Space are otherwise unchanged.
- The free tier's actual storage quota must be checked in Supabase dashboard; 162 photos at 8 MiB would require up to 1296 MiB, excluding other files.
- Production build and live Storage/RLS behavior need verification.
