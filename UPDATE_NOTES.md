# Bubble always-on patch + Family Space implementation handoff

This ZIP is NOT the complete Family Space implementation. It contains the requested always-on reminder bubble behavior and a detailed Family Space architecture handoff. Do not treat the family specification as deployed code.

## Changed source
- src/pages/OurReminders.tsx: removes the bubble frequency/off switch; reminders appear at randomized 20-second to 3-minute intervals whenever shared reminders exist.

## Family Space
See FAMILY_SPACE_IMPLEMENTATION_SPEC.md. A secure 18-member family platform requires schema, RLS, auth/invitations, media, group/DM messaging, music, and multi-account tests before release.

## Apply
Replace src/pages/OurReminders.tsx in your existing v4.8.3 project. No SQL migration for this patch.
