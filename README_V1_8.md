# Your Space, Our Space v1.8

Based on the user-provided v1.7 project. Changes: redesigned Our Music with manual category tiles and upload modal; partner chat displays partner avatar/name, timestamps and server-persisted read receipts.

## Upgrade
1. Back up the current project and database.
2. Run `supabase/013_chat_read_receipts.sql` once in Supabase SQL Editor after earlier migrations.
3. Copy your existing `.env` locally (never commit it).
4. Run `npm install`, `npm run build`, `npm run dev`.
5. Test with two connected accounts: send a message, open the chat as recipient, confirm Seen appears; upload audio via Add Music and verify category browsing.

## Notes
The sender's Sent label means the insert was saved; Seen is recorded when the recipient opens the chat. Partner avatar loading uses a private signed URL and depends on the storage policies already deployed. The music player remains page-local, not synchronized. Other v2.0 features have not been implemented in this release. No paid services required for this code; free-tier limits still apply.
