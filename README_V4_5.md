# v4.5 — Our Wallet and Little Reminder Bubbles

Built from v4.4. New functionality:
- Our Space > Our Wallet: couple-only shared income/expense ledger, calculator, existing savings-goal tracker, transaction history and realtime refresh.
- Our Space > Our Reminders: couple-shared messages with three moods and owner deletion.
- Floating reminders across all authenticated website sections, appearing at random 20-second to 3-minute intervals, repeating saved reminders, clickable to reveal, reduced-motion support. Frequency cycles Normal → Less Often → Off; preference saved locally in browser.
- Our Activity links to the dedicated reminders composer.

## Required setup
Run `supabase/028_wallet_reminders.sql` in Supabase SQL Editor **before** deploying. This creates two couple-only RLS-protected tables. Never disable RLS or publish private buckets.

## Notes
- The wallet is a manual record; it does not move money. Its balance is income minus expenses in the latest 100 entries displayed, not an audited financial balance.
- The calculator is a simple arithmetic parser, not `eval`.
- Reminder animations run only while the website tab is open and JavaScript is active; background tabs can throttle them.
- No games have been implemented. Doodle (challenge/free draw), Guess the Word, Chess and Checkers remain future work.
- Live two-account tests, migration tests, and mobile browser tests are still required.
