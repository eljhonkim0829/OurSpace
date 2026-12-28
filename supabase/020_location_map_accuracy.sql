-- v2.7: allow more accurate optional location pings while retaining the
-- existing couple-only RLS policies and one-hour expiration.
-- No existing location rows are deleted.
ALTER TABLE public.location_pings
  ALTER COLUMN latitude TYPE numeric(9,6),
  ALTER COLUMN longitude TYPE numeric(9,6);
ALTER TABLE public.location_pings
  ADD COLUMN IF NOT EXISTS accuracy_m integer;
ALTER TABLE public.location_pings
  ADD CONSTRAINT location_pings_accuracy_valid CHECK (accuracy_m IS NULL OR (accuracy_m BETWEEN 1 AND 1000000));
-- Existing policies on public.location_pings remain enabled and unchanged.
