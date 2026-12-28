-- v0.5: Run after 003_personal_profiles.sql.
alter table public.profiles add column if not exists username text;
create unique index if not exists profiles_username_unique on public.profiles (lower(username)) where username is not null;
alter table public.profiles drop constraint if exists username_format;
alter table public.profiles add constraint username_format check (username is null or username ~ '^[a-z0-9_]{3,24}$');
