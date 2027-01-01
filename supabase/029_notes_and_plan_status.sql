-- Safe additive migration: preserve existing notes and shared plans.
ALTER TABLE public.personal_notes ADD COLUMN IF NOT EXISTS is_checklist boolean NOT NULL DEFAULT false;
ALTER TABLE public.personal_notes ADD COLUMN IF NOT EXISTS checklist_done jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.couple_plan_items ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'not_started';
UPDATE public.couple_plan_items SET status='finished' WHERE completed=true AND status<>'finished';
ALTER TABLE public.couple_plan_items DROP CONSTRAINT IF EXISTS couple_plan_items_status_check;
ALTER TABLE public.couple_plan_items ADD CONSTRAINT couple_plan_items_status_check CHECK (status IN ('not_started','in_progress','finished'));
