-- v1.6: fix membership table access and isolate private couple-photo reads.
-- Run once after 010_our_music.sql. Does not delete user data.
-- Existing owner/member RLS policies remain enabled.

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.couple_members TO authenticated;
GRANT SELECT ON TABLE public.couples TO authenticated;
GRANT SELECT ON TABLE public.couple_moments TO authenticated;

ALTER TABLE public.couple_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couple_moments ENABLE ROW LEVEL SECURITY;

-- Storage RLS policies are evaluated together. A policy for couple-private
-- that directly selects couple tables can cause unrelated avatar reads to fail.
-- The SECURITY DEFINER helper evaluates the member check internally and returns
-- only a boolean. It never returns photo metadata or bypasses membership checks.
CREATE OR REPLACE FUNCTION public.can_read_couple_private_object(p_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_name IS NULL OR split_part(p_name, '/', 1) !~
      '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
      THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.couple_members cm
      WHERE cm.couple_id = split_part(p_name, '/', 1)::uuid
        AND cm.user_id = (SELECT auth.uid())
        AND (
          (split_part(p_name, '/', 2) = 'profile' AND EXISTS (
            SELECT 1 FROM public.couples c
            WHERE c.id = cm.couple_id AND c.photo_path = p_name
          ))
          OR
          (split_part(p_name, '/', 2) = 'moments' AND EXISTS (
            SELECT 1 FROM public.couple_moments m
            WHERE m.couple_id = cm.couple_id
              AND m.photo_path = p_name
              AND m.expires_at > now()
          ))
        )
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.can_read_couple_private_object(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_read_couple_private_object(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.can_read_couple_private_object(text) TO authenticated;

DROP POLICY IF EXISTS "couple private storage read" ON storage.objects;
CREATE POLICY "couple private storage read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'couple-private'
    AND public.can_read_couple_private_object(name)
  );

-- RLS stays enabled on storage.objects; do not make private buckets public.
