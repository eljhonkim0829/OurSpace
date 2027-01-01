import {useCallback,useEffect,useState} from 'react';
import type {FormEvent} from 'react';
import type {Session} from '@supabase/supabase-js';
import {Camera,Download,MapPin,RefreshCw,Trash2,ZoomIn,ZoomOut,X,RotateCcw} from 'lucide-react';
import {supabase} from '../lib/supabase';

type Family={id:string;name:string};
type Member={user_id:string;nickname:string};
type Photo={id:string;family_id:string;user_id:string;kind:'pictures'|'places';photo_path:string;caption:string;place_name:string;created_at:string;expires_at:string};
const BUCKET='family-private';
const MAX_BYTES=8*1024*1024;
const err=(e:unknown)=>e instanceof Error?e.message:String(e);
export default function FamilyGallery({session}:{session:Session}){
 const [families,setFamilies]=useState<Family[]>([]),[familyId,setFamilyId]=useState(''),[members,setMembers]=useState<Member[]>([]),[photos,setPhotos]=useState<Photo[]>([]);
 const [kind,setKind]=useState<'pictures'|'places'>('pictures'),[urls,setUrls]=useState<Record<string,string>>({}),[file,setFile]=useState<File|null>(null);
 const [preview,setPreview]=useState<Photo|null>(null),[zoom,setZoom]=useState(1),[pendingDelete,setPendingDelete]=useState<Photo|null>(null);
 const [caption,setCaption]=useState(''),[place,setPlace]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const loadFamilies=useCallback(async()=>{
  if(!supabase)return;
  const membership=await supabase.from('family_members').select('family_id').eq('user_id',session.user.id);
  if(membership.error){setError(membership.error.message);setLoading(false);return;}
  const ids=(membership.data||[]).map(m=>m.family_id);
  if(!ids.length){setFamilies([]);setLoading(false);return;}
  const response=await supabase.from('family_circles').select('id,name').in('id',ids);
  if(response.error)setError(response.error.message);
  const list=(response.data||[]) as Family[];setFamilies(list);setFamilyId(old=>{const requested=new URLSearchParams(window.location.search).get('family');return list.find(f=>f.id===requested)?.id||(list.some(f=>f.id===old)?old:list[0]?.id||'')});setLoading(false);
 },[session.user.id]);
 useEffect(()=>{void loadFamilies()},[loadFamilies]);
 const refresh=useCallback(async()=>{
  if(!supabase||!familyId)return;
  const [m,p]=await Promise.all([
   supabase.from('family_members').select('user_id,nickname').eq('family_id',familyId),
   supabase.from('family_gallery_photos').select('*').eq('family_id',familyId).gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false})
  ]);
  if(m.error||p.error){setError((m.error||p.error)!.message);return;}
  const list=(p.data||[]) as Photo[];setMembers((m.data||[]) as Member[]);setPhotos(list);setError('');
  const results=await Promise.all(list.map(async photo=>({path:photo.photo_path,result:await supabase!.storage.from(BUCKET).createSignedUrl(photo.photo_path,600)})));
  const next:Record<string,string>={};results.forEach(x=>{if(x.result.data?.signedUrl)next[x.path]=x.result.data.signedUrl});setUrls(next);
 },[familyId]);
 useEffect(()=>{void refresh();const timer=window.setInterval(()=>void refresh(),60000);return()=>window.clearInterval(timer)},[refresh]);
 const max=kind==='pictures'?5:4;
 const mine=photos.filter(p=>p.kind===kind&&p.user_id===session.user.id).length;
 const visible=photos.filter(p=>p.kind===kind);
 const upload=async(e:FormEvent)=>{
  e.preventDefault();if(!supabase||!file||!familyId||busy)return;
  setError('');setNotice('');setBusy(true);
  const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':file.type==='image/heic'?'heic':file.type==='image/heif'?'heif':'jpg';
  const path=`${familyId}/gallery/${session.user.id}/${kind}/${crypto.randomUUID()}.${ext}`;
  let uploaded=false;
  try{
   if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose an original JPG, PNG or WebP image. HEIC needs conversion before uploading.');
   if(file.size>MAX_BYTES)throw Error('Original photo exceeds 8 MB. Choose a smaller file without altering the original.');
   if(mine>=max)throw Error(`You already have ${max} active photos in this section.`);
   const result=await supabase.storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false});
   if(result.error)throw result.error;uploaded=true;
   const saved=await supabase.rpc('add_family_gallery_photo',{p_family:familyId,p_kind:kind,p_path:path,p_caption:caption,p_place:kind==='places'?place:''});
   if(saved.error)throw saved.error;
   setFile(null);setCaption('');setPlace('');setNotice('Your original photo is now shared with your family.');await refresh();
  }catch(ex){if(uploaded)await supabase.storage.from(BUCKET).remove([path]);setError(err(ex))}finally{setBusy(false)}
 };
 const download=async(photo:Photo)=>{
  if(!supabase)return;setError('');
  const response=await supabase.storage.from(BUCKET).download(photo.photo_path);
  if(response.error||!response.data){setError(response.error?.message||'Download failed');return;}
  const url=URL.createObjectURL(response.data);const a=document.createElement('a');a.href=url;a.download=photo.photo_path.split('/').pop()||'family-photo';document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),60000);
 };
 const remove=async(photo:Photo)=>{
  if(!supabase||photo.user_id!==session.user.id)return;
  setBusy(true);setError('');
  const result=await supabase.from('family_gallery_photos').delete().eq('id',photo.id).eq('user_id',session.user.id);
  if(result.error){setError(result.error.message);setBusy(false);return;}
  const fileResult=await supabase.storage.from(BUCKET).remove([photo.photo_path]);
  if(fileResult.error)setError('Photo removed from gallery, but Storage cleanup failed: '+fileResult.error.message);
  await refresh();setPendingDelete(null);setBusy(false);
 };
 useEffect(()=>{if(!preview&&!pendingDelete)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setPreview(null);setPendingDelete(null)}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[preview,pendingDelete]);
 return <section className="card family-gallery-page">
  <div className="eyebrow">MY FAMILY SPACE</div><h1>Family Gallery ♡</h1><p>Our week in pictures. Original files, shared privately for seven days.</p>
  {loading?<p>Loading your families...</p>:!families.length?<p>Join or create a Family Circle to share photos.</p>:<>
   <label>Family Circle <select value={familyId} onChange={e=>setFamilyId(e.target.value)}>{families.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
   <div className="family-gallery-tabs" role="tablist" aria-label="Family gallery sections"><button role="tab" aria-selected={kind==='pictures'} className={kind==='pictures'?'active':''} onClick={()=>setKind('pictures')}>Family Pictures</button><button role="tab" aria-selected={kind==='places'} className={kind==='places'?'active':''} onClick={()=>setKind('places')}>Picture Places</button></div>
   <div className="family-gallery-summary"><strong>{mine} / {max} of your photos</strong><span>Each photo expires 7 days after upload. Maximum 8 MB per original.</span></div>
   <form className="family-gallery-upload" onSubmit={upload}><h2>{kind==='pictures'?'Share a family picture':'Share a place you visited'}</h2>
    <label>Original photo <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files?.[0]||null)} required/></label>
    {kind==='places'&&<label>Place name <input value={place} maxLength={120} onChange={e=>setPlace(e.target.value)} placeholder="Where was this taken?"/></label>}
    <label>Caption (optional) <textarea value={caption} maxLength={300} onChange={e=>setCaption(e.target.value)} placeholder="A little memory..."/></label>
    <button type="submit" disabled={busy||!file||mine>=max}><Camera size={16}/>{busy?'Saving...':'Share original photo'}</button>
   </form>
   {error&&<p role="alert" className="family-gallery-error">{error} <button type="button" onClick={()=>void refresh()}><RefreshCw size={14}/> Retry</button></p>}
   {notice&&<p role="status">{notice}</p>}
   <div className="family-gallery-grid">{visible.map(photo=><article className="family-gallery-card" key={photo.id}>
    <div className="family-gallery-image">{urls[photo.photo_path]?<button type="button" className="family-gallery-preview-trigger" onClick={()=>{setPreview(photo);setZoom(1)}} aria-label="View photo inside gallery"><img src={urls[photo.photo_path]} alt={photo.caption||'Family photo'}/></button>:<span>Preview unavailable · Original download may still work</span>}</div>
    <div className="family-gallery-info"><strong>{members.find(m=>m.user_id===photo.user_id)?.nickname||'Family member'}</strong>{photo.place_name&&<p><MapPin size={14}/>{photo.place_name}</p>}{photo.caption&&<p>{photo.caption}</p>}<small>Shared {new Date(photo.created_at).toLocaleString()} · Expires {new Date(photo.expires_at).toLocaleString()}</small>
    <div className="family-gallery-actions"><button type="button" onClick={()=>void download(photo)}><Download size={15}/> Original</button>{photo.user_id===session.user.id&&<button type="button" disabled={busy} onClick={()=>setPendingDelete(photo)}><Trash2 size={15}/> Delete</button>}</div></div>
   </article>)}{!visible.length&&<p>No photos here yet. Be the first to share a memory ♡</p>}</div>
  </>}
  {preview&&<div className="gallery-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setPreview(null)}}><section className="gallery-photo-modal" role="dialog" aria-modal="true" aria-label="Original photo preview"><div className="gallery-modal-toolbar"><strong>Original photo preview</strong><div><button type="button" onClick={()=>setZoom(z=>Math.max(1,z-.25))} aria-label="Zoom out"><ZoomOut size={18}/></button><span>{Math.round(zoom*100)}%</span><button type="button" onClick={()=>setZoom(z=>Math.min(5,z+.25))} aria-label="Zoom in"><ZoomIn size={18}/></button><button type="button" onClick={()=>setZoom(1)} aria-label="Reset zoom"><RotateCcw size={18}/></button><button type="button" onClick={()=>void download(preview)} aria-label="Download original"><Download size={18}/></button><button type="button" onClick={()=>setPreview(null)} aria-label="Close preview"><X size={20}/></button></div></div><div className="gallery-photo-stage" onWheel={e=>{e.preventDefault();setZoom(z=>Math.max(1,Math.min(5,z+(e.deltaY<0?.15:-.15))))}}>{urls[preview.photo_path]?<img src={urls[preview.photo_path]} style={{transform:`scale(${zoom})`}} alt={preview.caption||'Family photo'} draggable={false}/>:<p>Photo preview unavailable. Try Original download.</p>}</div><p>Use + / − or mouse wheel to zoom. Download keeps the original file.</p></section></div>}
  {pendingDelete&&<div className="gallery-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setPendingDelete(null)}}><section className="gallery-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="gallery-delete-heading" aria-describedby="gallery-delete-desc"><div className="gallery-confirm-icon"><Trash2 size={23}/></div><h2 id="gallery-delete-heading">Delete this family photo?</h2><p id="gallery-delete-desc">This permanently removes the photo from Family Gallery and cannot be undone.</p><div className="gallery-confirm-actions"><button type="button" disabled={busy} onClick={()=>setPendingDelete(null)}>Cancel</button><button type="button" className="gallery-confirm-danger" disabled={busy} onClick={()=>void remove(pendingDelete)}>{busy?'Deleting…':'Delete photo'}</button></div></section></div>}
 </section>;
}
