# v2.7 — Interactive Location Pings

## Setup
1. Keep your existing Supabase `.env` (never commit it).
2. In Supabase SQL Editor, run `supabase/020_location_map_accuracy.sql` once. This preserves existing data and RLS policies.
3. Run `npm install`, `npm run build`, then `npm run dev`.
4. Open **Settings > Privacy**, enable location pings, then open **Our Space**.
5. Choose Approximate (default) or Precise before pressing **Ping my location**. The browser will request permission.

## How it works
- Real OpenStreetMap tiles and interactive Leaflet map, loaded via the jsDelivr CDN. If CDN access fails, use the OpenStreetMap link.
- Each active ping is marked with a labeled circle showing estimated uncertainty.
- Approximate mode rounds coordinates to 3 decimal places (~100 m latitude granularity); the accuracy circle is at least 120 m and may be larger depending on the device.
- Precise mode sends 6-decimal-place GPS coordinates and the browser's reported accuracy. This is **optional** and exposes more sensitive location information to the partner.
- Pings expire independently after one hour. Existing RLS policies limit viewing to the connected couple. The app does not track location in the background.
- The map defaults to a broad Manila view when no pings exist; this is not the user's detected location.
- OpenStreetMap's public tile service is subject to its tile usage policy; switch to an appropriate tile provider before high-traffic deployment.

## Test
- Confirm both partner accounts see the same active markers and approximate accuracy circles.
- Verify one-hour expiry, Stop sharing, and that disabling sharing in Settings deletes your ping.
- Check location permissions on HTTPS in Vercel (localhost is also supported).
- Test all six themes and a narrow mobile viewport.

## Production note
The Leaflet library is fetched from a third-party CDN at runtime. For an offline-capable production build, bundle Leaflet locally and pin/check asset integrity. No Google Maps billing is required.
