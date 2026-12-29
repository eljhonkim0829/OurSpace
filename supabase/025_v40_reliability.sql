-- v4.0 targeted data-integrity and location revocation migration.
-- Run after 024_location_ping_reliability.sql. Keep RLS enabled.
ALTER TABLE public.location_pings ADD COLUMN IF NOT EXISTS accuracy_m integer;
CREATE OR REPLACE FUNCTION public.stop_my_location_ping()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 DELETE FROM public.location_pings WHERE user_id=v_uid;
END $$;
REVOKE ALL ON FUNCTION public.stop_my_location_ping() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.stop_my_location_ping() TO authenticated;

-- Transactional replacement: the old row is preserved if the insert fails.
-- Storage uploads happen first; the caller removes a failed new upload.
CREATE OR REPLACE FUNCTION public.replace_my_daily_photo(p_path text,p_caption text DEFAULT '')
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_uid uuid := auth.uid();v_couple uuid;
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 SELECT couple_id INTO v_couple FROM public.couple_members WHERE user_id=v_uid;
 IF v_couple IS NULL THEN RAISE EXCEPTION 'No connected space'; END IF;
 IF p_path IS NULL OR length(p_path)>500 OR position(v_couple::text||'/moments/'||v_uid::text||'/' in p_path)<>1 THEN
  RAISE EXCEPTION 'Invalid photo path';
 END IF;
 DELETE FROM public.couple_moments WHERE couple_id=v_couple AND user_id=v_uid;
 INSERT INTO public.couple_moments(couple_id,user_id,photo_path,caption,created_at,expires_at)
 VALUES(v_couple,v_uid,p_path,left(coalesce(p_caption,''),140),now(),now()+interval '24 hours');
END $$;
REVOKE ALL ON FUNCTION public.replace_my_daily_photo(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.replace_my_daily_photo(text,text) TO authenticated;
