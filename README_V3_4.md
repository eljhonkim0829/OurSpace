# v3.4 Music reliability update

Changes:
- Android Chrome Media Session metadata and lock-screen/notification play, pause, previous, next and seek actions.
- Reapply stored audio volume on every new source load and when playable.
- Improve contrast of music controls in all themes.

Installation: Copy existing .env, run npm install, npm run build, npm run dev. No SQL migration.

Limitations: Android Chrome background playback is OS/browser-dependent and not guaranteed. Shared listening updates may be delayed when Chrome is backgrounded. Test using two accounts. This release has not passed a full local build in this environment because npm dependencies were not available offline.
