# v2.2 — Invite, chat placement, theme polish

Built on the v2.1 complete project.

## Install
1. Back up your current project. Extract this ZIP.
2. Copy your local `.env` into the project root. Never commit it.
3. In Supabase SQL Editor, run `supabase/017_invite_reliability.sql` **once**, after previous migrations.
4. Run `npm install`, `npm run build`, then `npm run dev`.

## Test
- Sign in as a user with a created Our Space and no partner. Click Generate invitation code. The code should appear.
- Sign in in another browser with a separate user, and accept that code. Codes expire after 24h and are one-use.
- Drag the chat bubble by its icon. Click it to open chat.
- Check forms, dropdowns, location panel, and settings in all six themes.
- Cursor sharing controls now participate in page layout rather than floating over other content.

## Limitations
- Dragged chat position resets after page refresh; this avoids saving screen-specific coordinates.
- This patch improves many contrast rules, but complete visual review across all pages and themes still requires browser testing.
- If invitation generation still fails, capture the exact Supabase RPC error.
- The v2.1 beta features and security caveats remain.
