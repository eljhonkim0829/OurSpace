# v4.6 — Organized Cards, Notes & Shared To-Dos

Based on v4.5. Changes: shared To-do list heading and per-task status (Not started / In progress / Finished); optional personal checklists with separate Notes and Checklists sections; responsive square-ish notepad cards for private notes, tasks, events, money entries and savings goals; improved layout spacing.

## Required migration
Run `supabase/029_notes_and_plan_status.sql` in the Supabase SQL Editor **before** deploying. The migration is additive and keeps existing records. Existing completed shared plans are marked finished.

## Important
- Existing personal notes remain regular notes. Checklist items are one line each, with their checked state stored in `checklist_done`.
- Personal notes are still private. Shared plans remain couple-scoped under existing RLS policies.
- No changes were made to photo Storage, location ping, or music playback.
- Checklists are not a replacement for the solo Planner's existing task completion control.
- This package is not live-verified against your Supabase project. npm dependencies were unavailable in the build environment, so a complete Vite production build could not be confirmed. Verify Vercel build and test both partner accounts.
