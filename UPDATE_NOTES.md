# v5.6.2 - Chat layout and dark theme

Replace `src/style.css` with the included file. This update is based on the v5.6.1 chat redesign CSS and retains those earlier rules.

- Floating chat width increased to approximately 450px and height to 690px (limited by viewport).
- Compact Family Chats now uses the remaining vertical space for messages.
- Message panels, inputs, chat tabs and Family Activity tabs use theme tokens instead of hardcoded white or pastel backgrounds.
- On mobile, chat remains within the viewport.

No SQL migration. Test all themes, Partner and Family chats, and mobile keyboard behavior after deployment. Full browser and production-build verification were not performed.
