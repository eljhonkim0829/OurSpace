-- Reliable, member-scoped location ping write. No broad table grants or RLS disablement.
-- Apply after 020_location_map_accuracy.sql.
CREATE OR REPLACE FUNCTION public.save_my_location_ping(
 p_latitude numeric, p_longitude numeric, p_accuracy_m integer DEFAULT 120
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_user uuid := auth.uid(); v_couple uuid; v_ping public.location_pings%ROWTYPE;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF p_latitude IS NULL OR p_latitude NOT BETWEEN -90 AND 90
    OR p_longitude IS NULL OR p_longitude NOT BETWEEN -180 AND 180 THEN
   RAISE EXCEPTION 'Invalid location coordinates';
 END IF;
 IF p_accuracy_m IS NULL OR p_accuracy_m NOT BETWEEN 1 AND 1000000 THEN
   RAISE EXCEPTION 'Invalid location accuracy';
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.user_preferences
               WHERE user_id=v_user AND allow_location_ping IS TRUE) THEN
   RAISE EXCEPTION 'Enable location sharing in Privacy settings first';
 END IF;
 SELECT couple_id INTO v_couple FROM public.couple_members WHERE user_id=v_user;
 IF v_couple IS NULL THEN RAISE EXCEPTION 'Join an Our Space before sharing location'; END IF;
 INSERT INTO public.location_pings(couple_id,user_id,latitude,longitude,accuracy_m,created_at,expires_at)
 VALUES(v_couple,v_user,round(p_latitude,6),round(p_longitude,6),p_accuracy_m,now(),now()+interval '1 hour')
 ON CONFLICT(couple_id,user_id) DO UPDATE
 SET latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,accuracy_m=EXCLUDED.accuracy_m,
     created_at=EXCLUDED.created_at,expires_at=EXCLUDED.expires_at
 RETURNING * INTO v_ping;
 RETURN jsonb_build_object('couple_id',v_ping.couple_id,'user_id',v_ping.user_id,
  'latitude',v_ping.latitude,'longitude',v_ping.longitude,'accuracy_m',v_ping.accuracy_m,
  'created_at',v_ping.created_at,'expires_at',v_ping.expires_at);
END $$;
REVOKE ALL ON FUNCTION public.save_my_location_ping(numeric,numeric,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_my_location_ping(numeric,numeric,integer) TO authenticated;
