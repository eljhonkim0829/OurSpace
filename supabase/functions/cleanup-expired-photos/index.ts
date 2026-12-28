// Deploy with JWT verification disabled, but protect invocation with CLEANUP_SECRET.
// Call from a trusted scheduler. Never expose CLEANUP_SECRET in VITE_ variables.
import {createClient} from 'npm:@supabase/supabase-js@2';
Deno.serve(async request=>{
 if(request.method!=='POST')return new Response('Method not allowed',{status:405});
 const expected=Deno.env.get('CLEANUP_SECRET');
 if(!expected||request.headers.get('x-cleanup-secret')!==expected)return new Response('Unauthorized',{status:401});
 const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!key)return new Response('Missing server configuration',{status:500});
 const client=createClient(url,key,{auth:{persistSession:false}});
 const {data,error}=await client.from('weekly_gallery_photos').select('id,photo_path').lte('expires_at',new Date().toISOString()).limit(100);
 if(error)return Response.json({error:error.message},{status:500});
 let deleted=0;const failures:string[]=[];
 for(const photo of data||[]){
  const removed=await client.storage.from('couple-private').remove([photo.photo_path]);
  if(removed.error){failures.push(`${photo.id}: ${removed.error.message}`);continue}
  const row=await client.from('weekly_gallery_photos').delete().eq('id',photo.id);
  if(row.error)failures.push(`${photo.id}: ${row.error.message}`);else deleted++;
 }
 return Response.json({deleted,failures});
});
