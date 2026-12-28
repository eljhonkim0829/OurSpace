-- v0.6: Run after 004_account_settings.sql. Existing users must select a username on next login.
-- Allow letters, numbers, @, underscore, dot. Case-insensitive uniqueness is retained.
alter table public.profiles drop constraint if exists username_format;
alter table public.profiles add constraint username_format check (username is null or username ~ '^[a-z0-9@_.]{4,20}$');
-- The client gates access until a username is chosen; NULL remains permitted for
-- newly created auth users so OAuth registration can finish before onboarding.
-- RLS continues to protect each profile.
