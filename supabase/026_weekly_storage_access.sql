-- v4.1: make weekly gallery objects readable only to current couple members
-- when their corresponding unexpired gallery record exists. Never make the bucket public.
-- Run after 025_v40_reliability.sql. Existing objects and records are untouched.
CREATE OR REPLACE FUNCTION public.can_read_couple_private_object(p_name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $fn$
 SELECT CASE WHEN p_name IS NULL OR split_part(p_name,'/',1) !~
 '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN false
 ELSE EXISTS (
 SELECT 1 FROM public.couple_members cm
 WHERE cm.couple_id = split_part(p_name,'/',1)::uuid
 AND cm.user_id = (SELECT auth.uid())
 AND (
  (split_part(p_name,'/',2)='profile' AND EXISTS
   (SELECT 1 FROM public.couples c WHERE c.id=cm.couple_id AND c.photo_path=p_name))
  OR (split_part(p_name,'/',2)='moments' AND EXISTS
   (SELECT 1 FROM public.couple_moments m WHERE m.couple_id=cm.couple_id
    AND m.photo_path=p_name AND m.expires_at>now()))
  OR (split_part(p_name,'/',2)='weekly' AND EXISTS
   (SELECT 1 FROM public.weekly_gallery_photos w WHERE w.couple_id=cm.couple_id
    AND w.photo_path=p_name AND w.expires_at>now()))
 )) END;
$fn$;
REVOKE ALL ON FUNCTION public.can_read_couple_private_object(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_couple_private_object(text) TO authenticated;
-- Keep the existing SELECT storage.objects policy in place.
-- If signed URLs still return NoSuchKey, inspect Storage API auth context before changing policies.
