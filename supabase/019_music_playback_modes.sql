-- v2.5: Shared shuffle and repeat mode for Listen Together.
-- Run once after 018_shared_volume.sql. Existing data is preserved.
alter table public.couple_listening
  add column if not exists repeat_mode text not null default 'off',
  add column if not exists shuffle_enabled boolean not null default false;

alter table public.couple_listening
  drop constraint if exists couple_listening_repeat_mode_check;
alter table public.couple_listening
  add constraint couple_listening_repeat_mode_check
  check (repeat_mode in ('off', 'one', 'all'));
