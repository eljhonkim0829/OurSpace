# v4.0 consolidated reliability work (not yet production certified)

Run `supabase/025_v40_reliability.sql` after earlier migrations.

Implemented in this package:
- Device GPS confirmation before a one-hour ping is published.
- Dedicated member-scoped Stop Sharing RPC; immediate UI removal.
- Profile/name markers on the map (avatar fallback to initial).
- Transactional replacement of the 24-hour photo database record.
- Existing full-screen photo viewer, map zoom, chat, music and other features retained.

IMPORTANT: This is NOT the full checklist completed or a security certification. Remaining work includes verifying gallery Storage policies, server-side expired-file cleanup scheduling, a permanent Memory Book, shared goal reorganization, end-to-end partner tests, mobile/theme accessibility audits, and account deletion/security review. GPS coordinates can be wrong due to the device provider; the confirmation step avoids silently publishing an inaccurate location.

Run `npm install && npm run build`, then test two connected accounts. Do not publish publicly until RLS and deletion paths are verified.
