# Location Ping Reliability Fix

Run `supabase/024_location_ping_reliability.sql` after migration 020. This uses an authenticated, scoped RPC so an expired ping can be refreshed even when the expired row is hidden by the normal SELECT policy. The frontend now reports GPS, preference, save and reload errors separately, and immediately renders a confirmed saved ping.

Check `npm run build`, then test with two linked accounts on HTTPS. This is not verified against your live Supabase database. Location is sent only when the user taps Ping, expires after one hour, and remains visible only to couple members through existing SELECT RLS.
