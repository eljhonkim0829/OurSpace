# v4.1 — Gallery access and interaction polish

Run `supabase/026_weekly_storage_access.sql` after previous migrations. This is an idempotent targeted function update, not a public-bucket change.

Changes: weekly private-photo authorization included in the migration; gallery original-download errors visible; busy indicators; retry feedback; theme-aware button hover/press/focus states; responsive touch targets.

**Important:** Existing `NoSuchKey` errors may still arise from Storage service authorization context or object metadata inconsistency. This migration does not guarantee those errors disappear. 24-hour uploads still require separate live investigation of Storage upload and RPC responses. No data is deleted by this migration.

Run `npm install && npm run build` before deployment and test with two signed-in accounts.
