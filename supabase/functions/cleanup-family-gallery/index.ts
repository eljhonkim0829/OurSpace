// Deploy as a Supabase Edge Function. Require a private CLEANUP_SECRET header.
// Configure an external scheduler to call this endpoint daily; not automatic on deployment.
import {createClient} from 'npm:@supabase/supabase-js@2';
Deno.serve(async req=>{
 const secret=Deno.env.get('CLEANUP_SECRET');
 if(!secret||req.headers.get('x-cleanup-secret')!==secret)return new Response('Unauthorized',{status:401});
 const url=Deno.env.get('SUPABASE_URL');const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!key)return new Response('Missing server configuration',{status:500});
 const db=createClient(url,key,{auth:{persistSession:false}});
 const {data,error}=await db.from('family_gallery_photos').select('id,photo_path').lt('expires_at',new Date().toISOString()).limit(100);
 if(error)return Response.json({error:error.message},{status:500});
 let removed=0;const failures:string[]=[];
 for(const photo of data||[]){
  const file=await db.storage.from('family-private').remove([photo.photo_path]);
  if(file.error){failures.push(photo.id);continue;}
  const row=await db.from('family_gallery_photos').delete().eq('id',photo.id);
  if(row.error){failures.push(photo.id);continue;}
  removed++;
 }
 return Response.json({removed,failures,remainingMayExist:(data?.length||0)===100});
});
