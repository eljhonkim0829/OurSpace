import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'Method not allowed' });
  try {
    const { confirmation } = await req.json();
    if (confirmation !== 'DELETE') return reply(400, { error: 'Confirmation required' });
    const authHeader = req.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) return reply(401, { error: 'Not authenticated' });
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: userError } = await authClient.auth.getUser();
    if (userError || !user) return reply(401, { error: 'Session invalid. Please sign in again.' });
    const lastSignIn = Date.parse(user.last_sign_in_at || '');
    if (!Number.isFinite(lastSignIn) || Date.now() - lastSignIn > 10 * 60 * 1000) return reply(403, { error: 'For account deletion, please sign out and sign back in, then retry within 10 minutes.' });
    const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
    const uid = user.id;
    const check = async (result: { error: { message: string } | null }) => { if (result.error) throw new Error(result.error.message); };
    const { data: memberships, error: memberError } = await admin.from('couple_members').select('couple_id').eq('user_id', uid);
    if (memberError) throw memberError;
    // Remove owned personal uploads and couple moment files before deleting their records.
    const { data: avatarObjects, error: avatarError } = await admin.storage.from('user-avatars').list(uid, { limit: 1000 });
    if (avatarError) throw avatarError;
    if (avatarObjects?.length) await check(await admin.storage.from('user-avatars').remove(avatarObjects.map(x => `${uid}/${x.name}`)));
    for (const member of memberships || []) {
      const { data: moments, error: momentsError } = await admin.from('couple_moments').select('photo_path').eq('couple_id', member.couple_id).eq('user_id', uid);
      if (momentsError) throw momentsError;
      if (moments?.length) {
        // Shared moment images are in the couple-private private bucket.
        await check(await admin.storage.from('couple-private').remove(moments.map(x => x.photo_path)));
      }
    }
    await check(await admin.from('couple_moments').delete().eq('user_id', uid));
    await check(await admin.from('location_pings').delete().eq('user_id', uid));
    await check(await admin.from('partner_invitations').delete().eq('created_by', uid));
    await check(await admin.from('couple_members').delete().eq('user_id', uid));
    for (const member of memberships || []) {
      const { count, error } = await admin.from('couple_members').select('*', { count: 'exact', head: true }).eq('couple_id', member.couple_id);
      if (error) throw error;
      if (count === 0) {
        const { data: couple } = await admin.from('couples').select('photo_path').eq('id', member.couple_id).maybeSingle();
        if (couple?.photo_path) await check(await admin.storage.from('couple-private').remove([couple.photo_path]));
        await check(await admin.from('couples').delete().eq('id', member.couple_id));
      }
    }
    const { error: deletionError } = await admin.auth.admin.deleteUser(uid);
    if (deletionError) throw deletionError;
    return reply(200, { success: true });
  } catch (err) {
    console.error('Account deletion failed', err);
    return reply(500, { error: 'Could not complete account deletion. Contact the site administrator.' });
  }
});
