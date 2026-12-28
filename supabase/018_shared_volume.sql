-- v2.3: share volume only when both partners join Listen Together.
ALTER TABLE public.couple_listening ADD COLUMN IF NOT EXISTS volume_level double precision NOT NULL DEFAULT 0.8 CHECK (volume_level >= 0 AND volume_level <= 1);
ALTER TABLE public.couple_listening ADD COLUMN IF NOT EXISTS muted boolean NOT NULL DEFAULT false;
