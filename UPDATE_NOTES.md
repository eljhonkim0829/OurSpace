# v5.6.1 Chat UI Update

Updated: src/pages/PartnerChat.tsx, src/pages/FamilyChats.tsx, src/style.css.

- Partner messages have distinct rounded, theme-aware backgrounds.
- Floating chat header changes when switching to Family mode.
- Family group and private messages display sender nickname outside the bubble and a round avatar (profile image when available; initial otherwise).
- Message timestamps include time and date in the viewer's locale; family chat has day separators.
- No database migration.

Replace the three files at their existing paths in GitHub, commit, and check Vercel build. Test group and direct messages on desktop/mobile, including avatars and switching back to partner chat.

Verification: archive integrity checked. Full TypeScript production build could not be completed because npm dependency installation timed out. Avatar access depends on existing profile and storage policies.
