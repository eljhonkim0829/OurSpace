# v5.3c — Family navigation and bubble movement patch

Changed files only. Apply to the latest v5.3b GitHub source. No SQL migration included.

- Each Family Circle in the sidebar has an independent expandable group and family-specific navigation URLs.
- Family Home and Gallery read the selected family from the URL, checking membership against the user's accessible families.
- Creating or joining another family now requires a second explicit confirmation. The submit button remains disabled while processing and a local submission lock prevents rapid duplicate clicks.
- Bubble motion now writes `translate3d` directly to the element on every animation frame, rather than relying on React rerenders. Existing pop effect is preserved.

**Limitations:** Database-level atomic creation and idempotent retries have NOT been implemented in this patch. Family Plan, Music, Wallet, Reminders, Activity and Chats are still placeholders. Family-specific avatar rendering in sidebar is not implemented. Bubble movement needs testing in the deployed browser, including reduced-motion OS settings. Full production build was not verified because npm dependency installation timed out.

**Deployment:** Replace the files in their original folders and let Vercel build. If it fails, send the first TypeScript error. Verify switching between two family circles, the second confirmation, and bubble motion.
