-- v4.5: Couple-only shared wallet and reminder bubbles.
CREATE TABLE IF NOT EXISTS public.couple_wallet_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('income','expense')),
 amount_cents bigint NOT NULL CHECK(amount_cents>0),
 description text NOT NULL CHECK(length(trim(description)) BETWEEN 1 AND 160),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.couple_reminders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 couple_id uuid NOT NULL REFERENCES public.couples(id) ON DELETE CASCADE,
 created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 message text NOT NULL CHECK(length(trim(message)) BETWEEN 1 AND 240),
 mood text NOT NULL DEFAULT 'love' CHECK(mood IN ('love','gentle','cheer')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS couple_wallet_couple_date ON public.couple_wallet_entries(couple_id,created_at DESC);
CREATE INDEX IF NOT EXISTS couple_reminders_couple_date ON public.couple_reminders(couple_id,created_at DESC);
ALTER TABLE public.couple_wallet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couple_reminders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.couple_wallet_entries FROM anon;
REVOKE ALL ON public.couple_reminders FROM anon;
GRANT SELECT,INSERT,DELETE ON public.couple_wallet_entries TO authenticated;
GRANT SELECT,INSERT,DELETE ON public.couple_reminders TO authenticated;
DROP POLICY IF EXISTS wallet_member_read ON public.couple_wallet_entries;
CREATE POLICY wallet_member_read ON public.couple_wallet_entries FOR SELECT TO authenticated USING (public.is_couple_member(couple_id));
DROP POLICY IF EXISTS wallet_member_insert ON public.couple_wallet_entries;
CREATE POLICY wallet_member_insert ON public.couple_wallet_entries FOR INSERT TO authenticated WITH CHECK (user_id=(SELECT auth.uid()) AND public.is_couple_member(couple_id));
DROP POLICY IF EXISTS wallet_owner_delete ON public.couple_wallet_entries;
CREATE POLICY wallet_owner_delete ON public.couple_wallet_entries FOR DELETE TO authenticated USING (user_id=(SELECT auth.uid()) AND public.is_couple_member(couple_id));
DROP POLICY IF EXISTS reminders_member_read ON public.couple_reminders;
CREATE POLICY reminders_member_read ON public.couple_reminders FOR SELECT TO authenticated USING (public.is_couple_member(couple_id));
DROP POLICY IF EXISTS reminders_member_insert ON public.couple_reminders;
CREATE POLICY reminders_member_insert ON public.couple_reminders FOR INSERT TO authenticated WITH CHECK (created_by=(SELECT auth.uid()) AND public.is_couple_member(couple_id));
DROP POLICY IF EXISTS reminders_owner_delete ON public.couple_reminders;
CREATE POLICY reminders_owner_delete ON public.couple_reminders FOR DELETE TO authenticated USING (created_by=(SELECT auth.uid()) AND public.is_couple_member(couple_id));
