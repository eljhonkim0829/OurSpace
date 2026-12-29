# v3.8 — Photos and Map Improvements

- Larger responsive Leaflet map.
- Full-size lightbox previews for daily photos and weekly gallery images.
- Private signed-URL failures now display an error rather than indefinite Loading.
- Daily upload errors now identify whether the storage or database stage failed.

No database migration included. **Important:** A 24-hour upload still uses delete-then-insert; if the insert fails, the previous database entry can be lost. This needs a database-side atomic replacement before production. Photo errors may still require Supabase policy corrections; do not disable RLS. Expired files require scheduled backend cleanup.

Run `npm install && npm run build` and test with two linked accounts, including an actual upload, gallery viewing, and GPS pings. This release has not been validated against a live Supabase project.
