# Leave Our Space update

1. Run `supabase/021_leave_our_space.sql` once in Supabase SQL Editor.
2. Copy your existing `.env` into the project directory (never commit it).
3. Run `npm install`, `npm run build`, and `npm run dev`.
4. Open Our Space and scroll to **Leave Our Space**. Confirm to disconnect.

## Behavior
- Only the authenticated member can leave their own couple.
- The remaining partner retains the shared space and its shared database records.
- The departing user loses access through existing couple-member RLS checks.
- The departing user's active location ping and unused invitations are removed.
- If the last member leaves, the couple and its related database records are deleted by cascading foreign keys.
- **Storage files are not physically removed by this SQL function**. A trusted backend cleanup job must delete orphaned files; do not assume immediate storage erasure.
- The user's private account, planner, finances, and notes are unaffected.

For production, test with two separate accounts and audit all storage policies and any existing signed URLs; previously issued signed URLs may remain valid until expiry.
