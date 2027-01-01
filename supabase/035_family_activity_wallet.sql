-- v5.4.2 Family Activity and Wallet. Apply after migration 034.
CREATE TABLE IF NOT EXISTS public.family_activity_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), family_id uuid NOT NULL REFERENCES public.family_circles(id) ON DELETE CASCADE,
 created_by uuid NOT NULL REFERENCES auth.users(id), kind text NOT NULL CHECK(kind IN ('goal','challenge','question','checkin','note')),
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 120), body text NOT NULL DEFAULT '' CHECK(length(body)<=1500),
 status text NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started','in_progress','finished')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS family_activity_items_family_idx ON public.family_activity_items(family_id,created_at DESC);
CREATE TABLE IF NOT EXISTS public.family_wallet_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), family_id uuid NOT NULL REFERENCES public.family_circles(id) ON DELETE CASCADE,
 created_by uuid NOT NULL REFERENCES auth.users(id), kind text NOT NULL CHECK(kind IN ('income','expense','saving')),
 amount numeric(12,2) NOT NULL CHECK(amount>0 AND amount<=1000000000), description text NOT NULL DEFAULT '' CHECK(length(description)<=200),
 created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS family_wallet_entries_family_idx ON public.family_wallet_entries(family_id,created_at DESC);
ALTER TABLE public.family_activity_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_wallet_entries ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.family_activity_items TO authenticated;
GRANT SELECT,INSERT,DELETE ON public.family_wallet_entries TO authenticated;
-- Reuse the security-definer membership check from migration 034.
DROP POLICY IF EXISTS family_activity_read ON public.family_activity_items;
CREATE POLICY family_activity_read ON public.family_activity_items FOR SELECT TO authenticated USING(public.is_family_plan_member(family_id));
DROP POLICY IF EXISTS family_activity_add ON public.family_activity_items;
CREATE POLICY family_activity_add ON public.family_activity_items FOR INSERT TO authenticated WITH CHECK(public.is_family_plan_member(family_id) AND created_by=(SELECT auth.uid()));
DROP POLICY IF EXISTS family_activity_edit ON public.family_activity_items;
CREATE POLICY family_activity_edit ON public.family_activity_items FOR UPDATE TO authenticated USING(public.is_family_plan_member(family_id)) WITH CHECK(public.is_family_plan_member(family_id));
DROP POLICY IF EXISTS family_activity_remove ON public.family_activity_items;
CREATE POLICY family_activity_remove ON public.family_activity_items FOR DELETE TO authenticated USING(public.is_family_plan_member(family_id) AND created_by=(SELECT auth.uid()));
DROP POLICY IF EXISTS family_wallet_read ON public.family_wallet_entries;
CREATE POLICY family_wallet_read ON public.family_wallet_entries FOR SELECT TO authenticated USING(public.is_family_plan_member(family_id));
DROP POLICY IF EXISTS family_wallet_add ON public.family_wallet_entries;
CREATE POLICY family_wallet_add ON public.family_wallet_entries FOR INSERT TO authenticated WITH CHECK(public.is_family_plan_member(family_id) AND created_by=(SELECT auth.uid()));
DROP POLICY IF EXISTS family_wallet_remove ON public.family_wallet_entries;
CREATE POLICY family_wallet_remove ON public.family_wallet_entries FOR DELETE TO authenticated USING(public.is_family_plan_member(family_id) AND created_by=(SELECT auth.uid()));
