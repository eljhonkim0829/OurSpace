import {useCallback,useEffect,useState} from 'react';
import type {ChangeEvent,FormEvent} from 'react';
import type {Session} from '@supabase/supabase-js';
import {Camera,Heart,RefreshCw,Save,Trash2,Users} from 'lucide-react';
import {supabase} from '../lib/supabase';

type Family={id:string;name:string;description:string;photo_path:string|null};
type Member={user_id:string;nickname:string;relationship_label:string};
type Moment={id:string;family_id:string;user_id:string;photo_path:string;caption:string;created_at:string;expires_at:string};
type Note={id:string;family_id:string;user_id:string;body:string;created_at:string};
const readable=(value:string)=>new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const message=(error:unknown)=>error instanceof Error?error.message:String(error);
const bucket='family-private';
export default function FamilyHome({session}:{session:Session}){
 const [families,setFamilies]=useState<Family[]>([]),[familyId,setFamilyId]=useState(''),[members,setMembers]=useState<Member[]>([]),[moments,setMoments]=useState<Moment[]>([]),[notes,setNotes]=useState<Note[]>([]);
 const [urls,setUrls]=useState<Record<string,string>>({}),[familyPhoto,setFamilyPhoto]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [familyName,setFamilyName]=useState(''),[description,setDescription]=useState(''),[caption,setCaption]=useState(''),[noteBody,setNoteBody]=useState(''),[file,setFile]=useState<File|null>(null),[avatarFile,setAvatarFile]=useState<File|null>(null);
 const loadFamilies=useCallback(async()=>{
  if(!supabase)return;
  const membership=await supabase.from('family_members').select('family_id').eq('user_id',session.user.id);
  if(membership.error){setError(membership.error.message);setLoading(false);return;}
  const ids=(membership.data||[]).map(x=>x.family_id);
  if(!ids.length){setFamilies([]);setFamilyId('');setLoading(false);return;}
  const result=await supabase.from('family_circles').select('id,name,description,photo_path').in('id',ids);
  if(result.error)setError(result.error.message);
  const list=(result.data||[]) as Family[];setFamilies(list);setFamilyId(old=>{const requested=new URLSearchParams(window.location.search).get('family');return list.find(x=>x.id===requested)?.id||(list.some(x=>x.id===old)?old:list[0]?.id||'')});setLoading(false);
 },[session.user.id]);
 useEffect(()=>{void loadFamilies()},[loadFamilies]);
 const refresh=useCallback(async()=>{
  if(!supabase||!familyId)return;
  const [m,p,n]=await Promise.all([
   supabase.from('family_members').select('user_id,nickname,relationship_label').eq('family_id',familyId).order('joined_at'),
   supabase.from('family_daily_moments').select('*').eq('family_id',familyId).gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}),
   supabase.from('family_notes').select('*').eq('family_id',familyId).order('created_at',{ascending:false}).limit(50)
  ]);
  const firstError=m.error||p.error||n.error;
  if(firstError){setError(firstError.message);return;}
  setMembers((m.data||[]) as Member[]);setMoments((p.data||[]) as Moment[]);setNotes((n.data||[]) as Note[]);setError('');
  const family=families.find(x=>x.id===familyId);
  const paths=[...(p.data||[]).map(x=>x.photo_path),...(family?.photo_path?[family.photo_path]:[])];
  const signed=await Promise.all(paths.map(async path=>({path,result:await supabase!.storage.from(bucket).createSignedUrl(path,600)})));
  const next:Record<string,string>={};signed.forEach(x=>{if(x.result.data?.signedUrl)next[x.path]=x.result.data.signedUrl});setUrls(next);
 },[familyId,families]);
 useEffect(()=>{void refresh();const timer=window.setInterval(()=>void refresh(),60000);return()=>clearInterval(timer)},[refresh]);
 const family=families.find(x=>x.id===familyId);
 useEffect(()=>{setFamilyName(family?.name||'');setDescription(family?.description||'');setFamilyPhoto(family?.photo_path||'')},[family]);
 const myMoment=moments.find(x=>x.user_id===session.user.id);
 const saveMoment=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!file||!familyId)return;setBusy(true);setError('');setNotice('');
  const path=`${familyId}/daily/${session.user.id}/${crypto.randomUUID()}.${file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg'}`;
  try{
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Choose a JPG, PNG or WebP image up to 20 MB.');
   const uploaded=await supabase.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false});if(uploaded.error)throw uploaded.error;
   const saved=await supabase.from('family_daily_moments').upsert({family_id:familyId,user_id:session.user.id,photo_path:path,caption:caption.trim(),created_at:new Date().toISOString(),expires_at:new Date(Date.now()+86400000).toISOString()},{onConflict:'family_id,user_id'});
   if(saved.error){await supabase.storage.from(bucket).remove([path]);throw saved.error;}
   if(myMoment?.photo_path&&myMoment.photo_path!==path)await supabase.storage.from(bucket).remove([myMoment.photo_path]);
   setFile(null);setCaption('');setNotice('Your family moment is shared for 24 hours.');await refresh();
  }catch(err){setError(message(err))}finally{setBusy(false)}
 };
 const removeMoment=async()=>{if(!supabase||!myMoment||!window.confirm('Remove your family daily photo?'))return;setBusy(true);const deleted=await supabase.from('family_daily_moments').delete().eq('id',myMoment.id).eq('user_id',session.user.id);if(deleted.error)setError(deleted.error.message);else{const storage=await supabase.storage.from(bucket).remove([myMoment.photo_path]);if(storage.error)setError('Photo record removed, but Storage cleanup failed: '+storage.error.message);else setNotice('Photo removed.');await refresh()}setBusy(false)};
 const saveFamily=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!familyId)return;setBusy(true);setError('');try{
  let path=familyPhoto;
  if(avatarFile){if(!['image/jpeg','image/png','image/webp'].includes(avatarFile.type)||avatarFile.size>20*1024*1024)throw Error('Choose a JPG, PNG or WebP image up to 20 MB.');path=`${familyId}/profile/${crypto.randomUUID()}.${avatarFile.type==='image/png'?'png':avatarFile.type==='image/webp'?'webp':'jpg'}`;const upload=await supabase.storage.from(bucket).upload(path,avatarFile,{contentType:avatarFile.type});if(upload.error)throw upload.error;}
  const result=await supabase.rpc('update_family_profile',{p_family:familyId,p_name:familyName.trim(),p_description:description.trim(),p_photo_path:path||null});
  if(result.error){if(avatarFile&&path)await supabase.storage.from(bucket).remove([path]);throw result.error;}
  setNotice('Family profile updated.');setAvatarFile(null);await loadFamilies();
 }catch(err){setError(message(err))}finally{setBusy(false)}};
 const addNote=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!noteBody.trim())return;setBusy(true);const r=await supabase.from('family_notes').insert({family_id:familyId,user_id:session.user.id,body:noteBody.trim()});if(r.error)setError(r.error.message);else{setNoteBody('');await refresh()}setBusy(false)};
 if(loading)return <section className="card">Opening your Family Home…</section>;
 if(!family)return <section className="card"><h1>Family &lt;3</h1><p>Create or join a Family Circle under My Family Space first.</p></section>;
 return <div className="family-home"><div className="eyebrow">MY FAMILY SPACE / FAMILY HOME</div><h1>Family &lt;3 ♡</h1><p className="subtitle">Little moments from everyone, all in one home.</p>
 {families.length>1&&<label>Family Circle <select value={familyId} onChange={e=>setFamilyId(e.target.value)}>{families.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>}
 <section className="card family-home-hero"><div className="family-home-avatar">{familyPhoto&&urls[familyPhoto]?<img src={urls[familyPhoto]} alt="Family"/>:<Users size={38}/>}</div><div><h2>{family.name}</h2><p>{family.description||'Our little family universe.'}</p><small>{members.length} of 18 members</small></div><button type="button" className="soft-button" onClick={()=>void refresh()}><RefreshCw size={16}/> Refresh</button></section>
 <section className="card"><h2>Family Daily Moments ♡</h2><p>Every member gets one photo that stays for 24 hours after sharing.</p><div className="family-photo-grid">{members.map(member=>{const moment=moments.find(x=>x.user_id===member.user_id);return <article className="family-photo-slot" key={member.user_id}><div className="family-photo-image">{moment&&urls[moment.photo_path]?<a href={urls[moment.photo_path]} target="_blank" rel="noreferrer" title="View full photo"><img src={urls[moment.photo_path]} alt={`${member.nickname}'s daily moment`}/></a>:<Camera size={34}/>}</div><div className="family-photo-meta"><strong>{member.nickname}</strong><small>{member.relationship_label}</small>{moment?<><p>{moment.caption||'A little moment ♡'}</p><small>Shared {readable(moment.created_at)}</small><small>Expires {readable(moment.expires_at)}</small>{urls[moment.photo_path]&&<a href={urls[moment.photo_path]} target="_blank" rel="noreferrer">View original</a>}</>:<small>Waiting for a little moment ♡</small>}</div></article>})}</div></section>
 <div className="family-home-columns"><form className="card" onSubmit={e=>void saveMoment(e)}><h2><Camera size={19}/> Your 24-hour photo</h2><label>Choose photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e:ChangeEvent<HTMLInputElement>)=>setFile(e.target.files?.[0]||null)}/></label><label>Caption (optional)<textarea maxLength={300} rows={2} value={caption} onChange={e=>setCaption(e.target.value)}/></label><button className="primary" disabled={!file||busy}>{busy?'Saving…':'Share my moment'}</button>{myMoment&&<button type="button" className="soft-button" disabled={busy} onClick={()=>void removeMoment()}><Trash2 size={16}/> Remove my photo</button>}</form>
 <form className="card" onSubmit={e=>void saveFamily(e)}><h2><Heart size={19}/> Customize family home</h2><p>Family owner and admins can edit this profile.</p><label>Family name<input required minLength={2} maxLength={80} value={familyName} onChange={e=>setFamilyName(e.target.value)}/></label><label>Description<textarea rows={2} maxLength={500} value={description} onChange={e=>setDescription(e.target.value)}/></label><label>Family picture<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setAvatarFile(e.target.files?.[0]||null)}/></label><button className="primary" disabled={busy}><Save size={16}/> Save family profile</button></form></div>
 <section className="card"><h2>Family Notes ♡</h2><form className="family-note-form" onSubmit={e=>void addNote(e)}><label>Share a note with your family<textarea value={noteBody} onChange={e=>setNoteBody(e.target.value)} maxLength={1000} rows={3}/></label><button className="primary" disabled={!noteBody.trim()||busy}>Post family note</button></form><div className="family-notes-grid">{notes.map(n=><article className="family-note-card" key={n.id}><p>{n.body}</p><small>{members.find(m=>m.user_id===n.user_id)?.nickname||'Family member'} · Created {readable(n.created_at)}</small></article>)}{notes.length===0&&<p>No family notes yet.</p>}</div></section>
 {(error||notice)&&<p role={error?'alert':'status'} className="message">{error||notice}</p>}</div>;
}
