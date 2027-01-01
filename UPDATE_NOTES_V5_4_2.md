# v5.4.2 Family Activity & Wallet

Apply migration `supabase/035_family_activity_wallet.sql` **after** 034. Then replace `src/pages/App.tsx`, `src/pages/FamilyActivity.tsx`, `src/pages/FamilyWallet.tsx`, and `src/style.css` with this patch.

- Activity: family-scoped goals, challenges, questions, check-ins, notes; creation dates; progress statuses.
- Wallet: family-scoped income, expenses, savings contributions, PHP totals, history and arithmetic calculator.
- Family Plan already displays task creation dates; no change needed to that file.

**Limitations:** All family members can view wallet entries and edit activity status; do not use this for sensitive financial details or minors until per-member permissions are implemented. There is no bank connection, savings goal target table, assignment system, daily-question rotation, realtime subscriptions, or activity audit logging yet. Delete confirmations remain browser-native in these new pages.

Test with two accounts and two families before relying on it. The full app and live Supabase behavior require deployment verification.
