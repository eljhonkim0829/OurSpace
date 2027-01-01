import PhotoLightbox from './PhotoLightbox';
import {useEffect,useState} from 'react';
import type {Session} from '@supabase/supabase-js';
import {Camera,Download,Trash2,Clock3,ImagePlus} from 'lucide-react';
import {supabase} from '../lib/supabase';
type Photo={id:string;user_id:string;photo_path:string;caption:string;original_name:string;expires_at:string;created_at:string};
type Member={user_id:string;nickname:string};
const BUCKET='couple-private';
const LIMIT=20*1024*1024;
const allowed=['image/jpeg','image/png','image/webp'];
function remaining(iso:string){const ms=Math.max(0,new Date(iso).getTime()-Date.now());return ms?`${Math.floor(ms/86400000)}d ${Math.floor(ms%86400000/3600000)}h left`:'Expired'}
export default function WeeklyGallery({session,coupleId,members}:{session:Session;coupleId:string;members:Member[]}){
 const [photos,setPhotos]=useState<Photo[]>([]),[urls,setUrls]=useState<Record<string,string>>({}),[imageErrors,setImageErrors]=useState<Record<string,string>>({}),[preview,setPreview]=useState<{src:string;caption:string}|null>(null);
 const [confirmDelete,setConfirmDelete]=useState<Photo|null>(null);
 const [storageDiagnostic,setStorageDiagnostic]=useState('');const [checkingStorage,setCheckingStorage]=useState(false);
 const [caption,setCaption]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[downloading,setDownloading]=useState<string|null>(null),[retrying,setRetrying]=useState<string|null>(null),[tick,setTick]=useState(0);
 const me=session.user.id;
 async function reload(){if(!supabase)return;const {data,error}=await supabase.from('weekly_gallery_photos').select('*').eq('couple_id',coupleId).gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false});if(error)setMessage(error.message);else setPhotos(data||[])}
 useEffect(()=>{void reload();const t=window.setInterval(()=>{setTick(x=>x+1);void reload()},60000);return()=>clearInterval(t)},[coupleId]);
 useEffect(()=>{let live=true;const paths=photos.map(x=>x.photo_path);if(!supabase)return;Promise.all(paths.map(async path=>{const {data,error}=await supabase!.storage.from(BUCKET).createSignedUrl(path,600);return {path,url:data?.signedUrl||'',error:error?.message||''}})).then(entries=>{if(!live)return;setUrls(Object.fromEntries(entries.filter(x=>x.url).map(x=>[x.path,x.url])));setImageErrors(Object.fromEntries(entries.filter(x=>!x.url).map(x=>[x.path,(x.error||'Unable to load photo.')+' — check Storage authorization and the object path.'])));setRetrying(null)}).catch(e=>{if(live)setMessage(e instanceof Error?e.message:String(e))});return()=>{live=false}},[photos,tick]);
 async function upload(files:FileList|null){if(!files||!supabase)return;setBusy(true);setMessage('');try{
  const current=photos.filter(x=>x.user_id===me).length;
  if(current+files.length>8)throw new Error(`You have ${current}/8 photos. You can add ${8-current} more.`);
  for(const file of Array.from(files)){
   if(!allowed.includes(file.type))throw new Error('Only JPG, PNG, and WebP photos are supported.');
   if(file.size>LIMIT)throw new Error(`${file.name} exceeds the 20 MB per-photo limit. Original photos are not compressed.`);
   const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
   const path=`${coupleId}/weekly/${me}/${crypto.randomUUID()}.${ext}`;
   const uploaded=await supabase.storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false});
   if(uploaded.error)throw uploaded.error;
   const saved=await supabase.rpc('add_weekly_gallery_photo',{p_couple_id:coupleId,p_path:path,p_caption:caption.trim(),p_original_name:file.name.slice(0,255)});
   if(saved.error){await supabase.storage.from(BUCKET).remove([path]);throw saved.error}
  }
  setCaption('');await reload();setMessage('Your photos were added in their original quality.');
 }catch(e){setMessage(e instanceof Error?e.message:String(e))}finally{setBusy(false)}}
 async function remove(photo:Photo){if(!supabase||photo.user_id!==me||busy)return;setBusy(true);setMessage('Deleting photo…');try{
  const result=await supabase.from('weekly_gallery_photos').delete().eq('id',photo.id).eq('user_id',me);if(result.error)throw result.error;
  const deleted=await supabase.storage.from(BUCKET).remove([photo.photo_path]);if(deleted.error)setMessage('Gallery entry removed, but storage cleanup needs attention: '+deleted.error.message);
  await reload();setConfirmDelete(null);if(!deleted.error)setMessage('Photo deleted from your gallery.');
 }catch(e){setMessage('Delete failed: '+(e instanceof Error?e.message:String(e)))}finally{setBusy(false)}}
 async function checkStorageAccess(){
  if(!supabase)return;
  setCheckingStorage(true);setStorageDiagnostic('Checking access to your private gallery folder…');
  try{
   const prefix=`${coupleId}/weekly/${me}`;
   const {data,error}=await supabase.storage.from(BUCKET).list(prefix,{limit:100});
   if(error)throw error;
   const own=photos.filter(p=>p.user_id===me);
   const found=own.filter(p=>data?.some(item=>p.photo_path.endsWith('/'+item.name))).length;
   setStorageDiagnostic(`Authenticated Storage listing succeeded. Found ${found} of ${own.length} your current gallery files. If previews still show Object not found, the Storage signed-URL authorization needs investigation.`);
  }catch(e){setStorageDiagnostic('Authenticated Storage listing failed: '+(e instanceof Error?e.message:String(e))+'. Your files have not been changed.');}
  finally{setCheckingStorage(false)}
 }
 async function download(photo:Photo){
  if(!supabase||downloading)return;
  setDownloading(photo.id);setMessage('Downloading original photo…');
  try{
    const {data,error}=await supabase.storage.from(BUCKET).download(photo.photo_path);
    if(error||!data)throw new Error(error?.message||'Storage did not return the original file.');
    const url=URL.createObjectURL(data);
    const a=document.createElement('a');a.href=url;a.download=photo.original_name||'our-moment';document.body.appendChild(a);a.click();a.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),30000);setMessage('Original photo download started.');
  }catch(e){setMessage('Original download failed: '+(e instanceof Error?e.message:String(e))+'. Check private Storage access.');}
  finally{setDownloading(null)}
 }
 return <section className="card weekly-gallery"><div className="section-head"><div><h2><Camera size={22}/> Our Moments · 7 days</h2><p>Two private galleries, up to eight original photos each. Every photo has its own 7-day timer.</p></div></div>
 <div className="weekly-upload"><input aria-label="Optional weekly photo caption" maxLength={140} placeholder="A little caption (optional)" value={caption} onChange={e=>setCaption(e.target.value)}/><label className="primary upload-small"><ImagePlus size={15}/> + Add photos<input hidden multiple type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||photos.filter(x=>x.user_id===me).length>=8} onChange={e=>{void upload(e.target.files);e.target.value=''}}/></label></div>
 <div className="gallery-diagnostics"><button type="button" className="soft-button" disabled={checkingStorage} onClick={()=>void checkStorageAccess()}>{checkingStorage?"Checking private Storage…":"Check gallery access"}</button>{storageDiagnostic&&<p role="status" aria-live="polite">{storageDiagnostic}</p>}</div>
 <small className="hint">Original files retained · maximum 20 MB per photo · expires after 7 days · download before expiry to keep a copy.</small>
 {members.map(member=>{const items=photos.filter(x=>x.user_id===member.user_id);return <div className="weekly-person" key={member.user_id}><div className="weekly-person-head"><h3>{member.user_id===me?'Your gallery':`${member.nickname}'s gallery`}</h3><span>{items.length}/8 photos</span></div><div className="weekly-grid">{items.map(photo=><article className="weekly-tile" key={photo.id}><div className="weekly-photo">{urls[photo.photo_path]?<button type="button" className="photo-preview-trigger" onClick={()=>setPreview({src:urls[photo.photo_path],caption:photo.caption||'Our Moment'})} aria-label="Open full-size gallery photo"><img src={urls[photo.photo_path]} alt={photo.caption||'Weekly photo'} loading="lazy" onError={()=>setImageErrors(prev=>({...prev,[photo.photo_path]:'Photo could not be displayed.'}))}/></button>:<div className="photo-load-failure" role="status">{imageErrors[photo.photo_path]||'Loading photo…'}{imageErrors[photo.photo_path]&&<button type="button" className="soft-button" onClick={()=>{setRetrying(photo.photo_path);setTick(x=>x+1)}}>{retrying===photo.photo_path?'Retrying…':'Retry'}</button>}</div>}</div><div className="weekly-info"><strong title={photo.caption}>{photo.caption||'A little moment ♡'}</strong><small><Clock3 size={12}/> {remaining(photo.expires_at)}</small><div className="weekly-actions"><button type="button" disabled={!!downloading} onClick={()=>void download(photo)} title="Download original"><Download size={15}/> {downloading===photo.id?'Downloading…':'Original'}</button>{photo.user_id===me&&<button type="button" disabled={busy} onClick={()=>{setMessage('');setConfirmDelete(photo)}} title="Delete photo" aria-label="Delete photo"><Trash2 size={15}/></button>}</div></div></article>)}{items.length===0&&<div className="weekly-empty">No photos yet ♡</div>}</div></div>})}
 {confirmDelete&&<div className="gallery-confirm-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setConfirmDelete(null)}}>
  <div className="gallery-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="gallery-confirm-title" aria-describedby="gallery-confirm-description" onKeyDown={e=>{if(e.key==='Escape'&&!busy)setConfirmDelete(null)}}>
   <div className="gallery-confirm-icon"><Trash2 size={23}/></div>
   <h3 id="gallery-confirm-title">Delete this photo?</h3>
   <p id="gallery-confirm-description">“{confirmDelete.caption||confirmDelete.original_name||'Our Moment'}” will be removed from your shared gallery. This cannot be undone.</p>
   <div className="gallery-confirm-actions">
    <button type="button" className="soft-button" autoFocus disabled={busy} onClick={()=>setConfirmDelete(null)}>Cancel</button>
    <button type="button" className="gallery-confirm-danger" disabled={busy} onClick={()=>void remove(confirmDelete)}>{busy?'Deleting…':<><Trash2 size={16}/> Delete photo</>}</button>
   </div>
   {busy&&<p role="status" className="gallery-confirm-progress">Removing your photo…</p>}
  </div>
 </div>}
 <PhotoLightbox photo={preview} onClose={()=>setPreview(null)}/><p className="message photo-action-status" role="status" aria-live="polite">{message}</p></section>
}
