# v3.3 Mobile navigation, player visibility, theme fixes

Changes:
- Our Music floating player appears only while a track is actually playing outside the Music page. The main Music page retains its controls for resuming a paused track.
- Mobile Our Space submenu stays vertical and scrollable, exposing Overview, Our Plan, Our Music and Our Activity.
- Theme-aware surface overrides for previously hardcoded light music and planning controls.

No database migration is required. Keep your existing .env locally and your existing public/ favicon assets when updating GitHub.

Test all six themes, mobile sidebar, playing and pausing music, and navigation. Run npm ci and npm run build before production deployment.

Build was not verified in the packaging environment because npm dependency installation timed out.
