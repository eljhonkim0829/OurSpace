import {createPortal} from 'react-dom';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {ChangeEvent,FormEvent} from 'react';
import type {Session} from '@supabase/supabase-js';
import {Music2,Plus,Upload,Trash2,Play,Pause,SkipBack,SkipForward,Search,FolderPlus,Download,Volume2,Shuffle,Repeat,Repeat1,ListMusic,X,ChevronUp} from 'lucide-react';
import {supabase} from '../lib/supabase';

type Category={id:string;name:string;created_by:string};
type Song={id:string;couple_id:string;category_id:string|null;title:string;artist:string;file_path:string;original_filename:string;uploaded_by:string;created_at:string};
const BUCKET='couple-music';
const MAX_BYTES=20*1024*1024;
const audioTypes=['audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/aac','audio/ogg','audio/wav','audio/x-wav','audio/webm'];
const extensionOK=(name:string)=>/\.(mp3|m4a|ogg|wav|aac|webm)$/i.test(name);
const errMsg=(e:unknown)=>e instanceof Error?e.message:String(e);
const time=(seconds:number)=>Number.isFinite(seconds)?`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`:'0:00';
export default function OurMusic({session,active=true}:{session:Session;active?:boolean}){
 const [coupleId,setCoupleId]=useState('');const [categories,setCategories]=useState<Category[]>([]);const [songs,setSongs]=useState<Song[]>([]);
 const [uploadOpen,setUploadOpen]=useState(false);const [categoryName,setCategoryName]=useState('');const [categoryId,setCategoryId]=useState('');const [title,setTitle]=useState('');const [artist,setArtist]=useState('');const [file,setFile]=useState<File|null>(null);
 const [filter,setFilter]=useState('all');const [search,setSearch]=useState('');const [current,setCurrent]=useState<Song|null>(null);const [url,setUrl]=useState('');const [playing,setPlaying]=useState(false);const [position,setPosition]=useState(0);const [duration,setDuration]=useState(0);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 const audio=useRef<HTMLAudioElement>(null);
 const [libraryOpen,setLibraryOpen]=useState(false);
 const [miniSearch,setMiniSearch]=useState('');
 const [miniCategory,setMiniCategory]=useState('all');
 const [repeatMode,setRepeatMode]=useState<'off'|'one'|'all'>(()=>{const v=localStorage.getItem('ourspace-repeat');return v==='one'||v==='all'?v:'off'});
 const [shuffle,setShuffle]=useState(()=>localStorage.getItem('ourspace-shuffle')==='true');
 const repeatRef=useRef(repeatMode);const shuffleRef=useRef(shuffle);
 const history=useRef<string[]>([]);
 useEffect(()=>{repeatRef.current=repeatMode;shuffleRef.current=shuffle;localStorage.setItem('ourspace-repeat',repeatMode);localStorage.setItem('ourspace-shuffle',String(shuffle))},[repeatMode,shuffle]);

 const [volume,setVolume]=useState(()=>{const v=Number(localStorage.getItem('ourspace-volume')??'0.8');return Number.isFinite(v)?Math.min(1,Math.max(0,v)):0.8});const [muted,setMuted]=useState(false);
 useEffect(()=>{if(audio.current){audio.current.volume=volume;audio.current.muted=muted}try{localStorage.setItem('ourspace-volume',String(volume))}catch{}},[volume,muted]);
 // Keep the native audio element synchronized with the visible volume slider.
 // In particular, loading a new src must not silently reset the actual output to 100%.
 const volumeRef=useRef(volume);
 const mutedRef=useRef(muted);
 useEffect(()=>{volumeRef.current=volume;mutedRef.current=muted},[volume,muted]);
 const applyAudioVolume=useCallback((element:HTMLAudioElement)=>{
  element.volume=volumeRef.current;
  element.muted=mutedRef.current;
 },[]);
 // Android Chrome exposes these controls on the lock screen and notification shade.
 // Playback still depends on browser/OS background policies.
 useEffect(()=>{
  if(!('mediaSession' in navigator))return;
  const media=navigator.mediaSession;
  if(current){
   media.metadata=new MediaMetadata({title:current.title||current.original_filename,artist:current.artist||'Our Music',album:'Your Space, Our Space'});
  }else{media.metadata=null}
  media.playbackState=playing?'playing':'paused';
  const actions: Array<[MediaSessionAction,MediaSessionActionHandler]>=[
   ['play',()=>{void audio.current?.play().catch(()=>{})}],
   ['pause',()=>audio.current?.pause()],
   ['previoustrack',()=>stepRef.current(-1)],
   ['nexttrack',()=>stepRef.current(1)],
   ['seekto',(details)=>{const el=audio.current;if(el&&typeof details.seekTime==='number'){
    el.currentTime=Math.max(0,Math.min(Number.isFinite(el.duration)?el.duration:details.seekTime,details.seekTime));
    if(togetherRef.current)void publishRef.current(currentRef.current?.id||null,!el.paused,el.currentTime);
   }}],
   ['seekbackward',(details)=>{if(audio.current)audio.current.currentTime=Math.max(0,audio.current.currentTime-(details.seekOffset||10))}],
   ['seekforward',(details)=>{if(audio.current)audio.current.currentTime=Math.min(Number.isFinite(audio.current.duration)?audio.current.duration:Infinity,audio.current.currentTime+(details.seekOffset||10))}]
  ];
  for(const [name,handler] of actions){try{media.setActionHandler(name,handler)}catch{}}
  return()=>{for(const [name] of actions){try{media.setActionHandler(name,null)}catch{}}};
 },[current?.id,current?.title,current?.artist,playing]);
 const stepRef=useRef<(direction:number)=>void>(()=>{});
 const publishRef=useRef<(trackId:string|null,play:boolean,pos:number)=>Promise<void>>(async()=>{});
 const [together,setTogether]=useState(false);const [syncStatus,setSyncStatus]=useState('Listening privately');
 const applying=useRef(false);const togetherRef=useRef(false);const currentRef=useRef<Song|null>(null);const songsRef=useRef<Song[]>([]);
 useEffect(()=>{togetherRef.current=together},[together]);
 useEffect(()=>{currentRef.current=current;songsRef.current=songs},[current,songs]);
 const publish=useCallback(async(trackId:string|null,play:boolean,pos:number,sharedVolume?:number,sharedMuted?:boolean,sharedRepeat?:string,sharedShuffle?:boolean)=>{
  if(!supabase||!coupleId||!togetherRef.current||applying.current)return;
  const {error}=await supabase.from('couple_listening').upsert({couple_id:coupleId,video_track_id:trackId,is_playing:play,position_seconds:Math.max(0,pos),volume_level:sharedVolume??volume,muted:sharedMuted??muted,repeat_mode:sharedRepeat??repeatRef.current,shuffle_enabled:sharedShuffle??shuffleRef.current,updated_at:new Date().toISOString(),updated_by:session.user.id},{onConflict:'couple_id'});
  if(error)setSyncStatus('Sync error: '+error.message);
 },[coupleId,session.user.id,volume,muted]);
 const applyRemote=useCallback(async()=>{
  if(!supabase||!coupleId||!togetherRef.current)return;
  const {data,error}=await supabase.from('couple_listening').select('*').eq('couple_id',coupleId).maybeSingle();
  if(error){setSyncStatus(error.message);return}if(!data)return;
  if(data.updated_by===session.user.id)return;
  if(typeof data.volume_level==='number'){setVolume(Math.max(0,Math.min(1,data.volume_level)));setMuted(Boolean(data.muted));}if(['off','one','all'].includes(data.repeat_mode))setRepeatMode(data.repeat_mode);if(typeof data.shuffle_enabled==='boolean')setShuffle(data.shuffle_enabled);
  const song=songsRef.current.find(t=>t.id===data.video_track_id);
  if(!song)return;
  applying.current=true;
  try{
   if(currentRef.current?.id!==song.id){
    const r=await supabase.storage.from(BUCKET).createSignedUrl(song.file_path,3600);
    if(r.error||!r.data?.signedUrl){setSyncStatus('Unable to access shared track');return}
    setCurrent(song);setUrl(r.data.signedUrl);setPosition(0);
    await new Promise(resolve=>setTimeout(resolve,350));
   }
   const el=audio.current;
   if(el){
    const seconds=Math.max(0,Number(data.position_seconds)+(data.is_playing?(Date.now()-new Date(data.updated_at).getTime())/1000:0));
    if(Math.abs(el.currentTime-seconds)>1.5)el.currentTime=seconds;
    if(data.is_playing){try{await el.play();setSyncStatus('Synchronized with your partner')}catch{setSyncStatus('Tap Play to allow synchronized audio')}}else{el.pause();setSyncStatus('Paused together')}
   }
  }finally{window.setTimeout(()=>{applying.current=false},600)}
 },[coupleId,session.user.id]);
 useEffect(()=>{if(!together||!coupleId||!supabase)return;
  void applyRemote();const channel=supabase.channel('listen-'+coupleId).on('postgres_changes',{event:'*',schema:'public',table:'couple_listening',filter:`couple_id=eq.${coupleId}`},()=>void applyRemote()).subscribe();
  const timer=window.setInterval(()=>void applyRemote(),6000);
  return()=>{clearInterval(timer);void supabase!.removeChannel(channel)};
 },[together,coupleId,applyRemote]);
 async function startTogether(){setTogether(true);togetherRef.current=true;setSyncStatus('Listening together · controls are shared');if(current){await publish(current.id,playing,audio.current?.currentTime||0)}else await applyRemote()}
 function syncVolume(v:number,isMuted:boolean){setVolume(v);setMuted(isMuted);if(togetherRef.current){void publish(currentRef.current?.id||null,!(audio.current?.paused??true),audio.current?.currentTime||0,v,isMuted)}}
 function setModes(nextRepeat:'off'|'one'|'all',nextShuffle:boolean){setRepeatMode(nextRepeat);setShuffle(nextShuffle);repeatRef.current=nextRepeat;shuffleRef.current=nextShuffle;if(togetherRef.current)void publish(currentRef.current?.id||null,!(audio.current?.paused??true),audio.current?.currentTime||0,volume,muted,nextRepeat,nextShuffle)}
 function stopTogether(){togetherRef.current=false;setTogether(false);setSyncStatus('Listening privately')}

 const load=useCallback(async()=>{
  if(!supabase)return;
  const m=await supabase.from('couple_members').select('couple_id').eq('user_id',session.user.id).maybeSingle();
  if(m.error){setMessage(m.error.message);return}
  const id=m.data?.couple_id||'';setCoupleId(id);
  if(!id){setCategories([]);setSongs([]);return}
  const [c,t]=await Promise.all([supabase.from('music_categories').select('*').eq('couple_id',id).order('name'),supabase.from('music_tracks').select('*').eq('couple_id',id).order('created_at',{ascending:false})]);
  if(c.error||t.error){setMessage(c.error?.message||t.error?.message||'Unable to load music.');return}
  setCategories(c.data||[]);setSongs(t.data||[]);
 },[session.user.id]);
 useEffect(()=>{void load()},[load]);
 async function addCategory(e:FormEvent){e.preventDefault();if(!supabase||!coupleId||!categoryName.trim())return;
  setBusy(true);setMessage('');const r=await supabase.from('music_categories').insert({couple_id:coupleId,created_by:session.user.id,name:categoryName.trim()});setBusy(false);
  if(r.error){setMessage(r.error.message);return}setCategoryName('');await load();setMessage('Category added.');
 }
 async function renameCategory(c:Category){if(!supabase)return;const next=window.prompt('Rename category',c.name)?.trim();if(!next||next===c.name)return;
  const r=await supabase.from('music_categories').update({name:next}).eq('id',c.id);if(r.error)setMessage(r.error.message);else await load();
 }
 async function removeCategory(c:Category){if(!supabase||!window.confirm(`Delete category "${c.name}"? Songs will remain in All Songs.`))return;
  const r=await supabase.from('music_categories').delete().eq('id',c.id);if(r.error)setMessage(r.error.message);else{if(filter===c.id)setFilter('all');await load()}
 }
 async function upload(e:FormEvent){e.preventDefault();if(!supabase||!coupleId||!file)return;
  if(file.size>MAX_BYTES){setMessage('Maximum audio file size is 20 MB.');return}
  if(!extensionOK(file.name)||!audioTypes.includes(file.type)&&file.type!==''){setMessage('Use MP3, M4A, AAC, WAV, OGG, or WebM audio.');return}
  const safeExt=(file.name.split('.').pop()||'mp3').toLowerCase();const path=`${coupleId}/${session.user.id}/${crypto.randomUUID()}.${safeExt}`;
  setBusy(true);setMessage('Uploading audio…');
  try{
   const up=await supabase.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type||'audio/mpeg'});if(up.error)throw up.error;
   const record=await supabase.from('music_tracks').insert({couple_id:coupleId,uploaded_by:session.user.id,category_id:categoryId||null,title:title.trim()||file.name.replace(/\.[^.]+$/,''),artist:artist.trim(),file_path:path,original_filename:file.name});
   if(record.error){await supabase.storage.from(BUCKET).remove([path]);throw record.error}
   setTitle('');setArtist('');setFile(null);setCategoryId('');const picker=document.getElementById('music-file') as HTMLInputElement|null;if(picker)picker.value='';await load();setUploadOpen(false);setMessage('Music uploaded successfully.');
  }catch(e){setMessage(errMsg(e))}finally{setBusy(false)}
 }
 async function playSong(song:Song){if(!supabase)return;
  if(current?.id===song.id){if(audio.current?.paused){try{await audio.current.play()}catch{setMessage('Tap Play to allow audio playback.')}}else audio.current?.pause();return}
  setMessage('Loading audio…');const signed=await supabase.storage.from(BUCKET).createSignedUrl(song.file_path,3600);
  if(signed.error||!signed.data?.signedUrl){setMessage(signed.error?.message||'Unable to open this audio.');return}
  setCurrent(song);setUrl(signed.data.signedUrl);setPosition(0);setDuration(0);setPlaying(false);setMessage('');if(togetherRef.current)void publish(song.id,true,0);
 }
 useEffect(()=>{if(url&&audio.current){applyAudioVolume(audio.current);audio.current.load();applyAudioVolume(audio.current);audio.current.play().catch(()=>setMessage('Press Play to start audio.'))}},[url,applyAudioVolume]);
 const filtered=songs.filter(s=>(filter==='all'||s.category_id===filter)&&`${s.title} ${s.artist}`.toLowerCase().includes(search.toLowerCase()));
 function step(delta:number,ended=false){
  const list=songsRef.current.filter(s=>miniCategory==='all'||s.category_id===miniCategory);
  const tracks=list.length?list:songsRef.current;
  if(!tracks.length)return;
  const currentId=currentRef.current?.id;
  if(ended&&repeatRef.current==='one'&&audio.current){audio.current.currentTime=0;void audio.current.play();return}
  const index=tracks.findIndex(s=>s.id===currentId);
  if(delta<0&&shuffleRef.current&&history.current.length){const previous=tracks.find(s=>s.id===history.current.pop());if(previous){void playSong(previous);return}}
  if(delta>0&&shuffleRef.current&&tracks.length>1){if(ended&&repeatRef.current==='off'&&history.current.length>=tracks.length-1){setPlaying(false);return}const previouslyPlayed=new Set(history.current);const available=tracks.filter(s=>s.id!==currentId&&!previouslyPlayed.has(s.id));const candidates=available.length?available:tracks.filter(s=>s.id!==currentId);const selected=candidates[Math.floor(Math.random()*candidates.length)];if(currentId)history.current.push(currentId);if(history.current.length>=tracks.length&&repeatRef.current==='all')history.current=[];void playSong(selected);return}
  const next=index+delta;
  if(ended&&next>=tracks.length&&repeatRef.current==='off'){setPlaying(false);return}
  const target=tracks[(next+tracks.length)%tracks.length];
  if(target)void playSong(target);
 }
 stepRef.current=(direction)=>step(direction);
 publishRef.current=publish;
 const modeControls=<div className="music-play-modes"><button type="button" title={shuffle?'Shuffle on':'Shuffle off'} aria-label="Toggle shuffle" aria-pressed={shuffle} className={shuffle?'mode-active':''} onClick={()=>setModes(repeatMode,!shuffle)}><Shuffle size={17}/></button><button type="button" title={repeatMode==='off'?'Repeat off':repeatMode==='one'?'Repeat song':'Loop library'} aria-label="Change repeat mode" className={repeatMode!=='off'?'mode-active':''} onClick={()=>setModes(repeatMode==='off'?'one':repeatMode==='one'?'all':'off',shuffle)}>{repeatMode==='one'?<Repeat1 size={17}/>:<Repeat size={17}/>}</button><small>{repeatMode==='one'?'Song':repeatMode==='all'?'Library':'Off'}</small></div>;
 const miniSongs=songs.filter(s=>(miniCategory==='all'||s.category_id===miniCategory)&&`${s.title} ${s.artist}`.toLowerCase().includes(miniSearch.toLowerCase()));
 async function removeSong(song:Song){if(!supabase||song.uploaded_by!==session.user.id||!window.confirm('Delete this song permanently from the shared library?'))return;
  const removed=await supabase.storage.from(BUCKET).remove([song.file_path]);if(removed.error){setMessage('Unable to delete audio file: '+removed.error.message);return}
  const deleted=await supabase.from('music_tracks').delete().eq('id',song.id).select('id');if(deleted.error||!deleted.data?.length){setMessage(deleted.error?.message||'File deleted, but database cleanup failed.');return}
  setMessage('Song deleted.');
  if(current?.id===song.id){audio.current?.pause();setCurrent(null);setUrl('');setPlaying(false)}await load();
 }
 async function download(song:Song){if(!supabase)return;const r=await supabase.storage.from(BUCKET).createSignedUrl(song.file_path,60,{download:song.original_filename});if(r.error||!r.data?.signedUrl){setMessage(r.error?.message||'Download failed');return}window.open(r.data.signedUrl,'_blank','noopener,noreferrer')}
 return <div className={"music-page "+(active?"":"music-page-background")}><div className="listening-lounge-hero"><span className="eyebrow">OUR LITTLE LISTENING SPACE</span><h1><Music2 size={29}/> Our Music ♡</h1><p className="subtitle">A cozy soundtrack for the two of you. Pick a song, unwind, and stay a little longer.</p><div className="lounge-hero-decor" aria-hidden="true">♫ ✧ ☾</div></div>
 {!coupleId?<div className="card empty"><Music2 size={34}/><h2>Connect your partner first</h2><p>Create or join Our Space before building your shared music library.</p></div>:<>
 <section className="card music-sync-panel lounge-sync-panel"><div><strong>Listen Together ♡</strong><div className="music-sync-status" role="status">{syncStatus}</div></div><div className="music-sync-actions">{together?<button className="soft-button" onClick={stopTogether}>Leave shared session</button>:<button className="primary" onClick={()=>void startTogether()}>Join / Start Together</button>}</div></section>
 <div className="music-modern-header"><div><span className="eyebrow">YOUR COLLECTION</span><h2>Music library</h2><p>Find your favorite songs and organize them your way.</p></div><button className="primary music-add-button" onClick={()=>setUploadOpen(true)}><Plus size={18}/> Add Music</button></div>
 <section className="music-category-modern"><div className="music-modern-section-title"><h2>Categories</h2><span>Created and named by you</span></div><form className="music-category-form" onSubmit={addCategory}><input aria-label="New category name" placeholder="Name a category..." maxLength={45} value={categoryName} onChange={e=>setCategoryName(e.target.value)} required/><button className="primary" disabled={busy}><FolderPlus size={16}/> Create</button></form><div className="music-category-cards"><button className={'music-category-tile '+(filter==='all'?'selected':'')} onClick={()=>setFilter('all')}><span className="music-category-art">♫</span><strong>All Songs</strong><small>{songs.length} tracks</small></button>{categories.map((c,i)=><div className={'music-category-tile '+(filter===c.id?'selected':'')} key={c.id}><button className="music-category-tile-select" onClick={()=>setFilter(c.id)}><span className="music-category-art">{['♡','♫','✦','☾'][i%4]}</span><strong>{c.name}</strong><small>{songs.filter(s=>s.category_id===c.id).length} tracks</small></button><div className="music-category-actions"><button className="music-mini" aria-label={'Rename '+c.name} onClick={()=>void renameCategory(c)}>Rename</button><button className="music-mini" aria-label={'Delete '+c.name} onClick={()=>void removeCategory(c)}><Trash2 size={14}/></button></div></div>)}</div></section>
 {uploadOpen&&<div className="music-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setUploadOpen(false)}}><section className="music-modal card" role="dialog" aria-modal="true" aria-label="Upload music"><div className="music-modal-title"><div><h2>Upload Music</h2><p>Original audio files up to 20 MB.</p></div><button type="button" onClick={()=>setUploadOpen(false)} aria-label="Close upload">×</button></div><form className="music-upload-form" onSubmit={upload}><label>Audio file<input id="music-file" type="file" accept=".mp3,.m4a,.aac,.ogg,.wav,.webm,audio/*" required onChange={(e:ChangeEvent<HTMLInputElement>)=>setFile(e.target.files?.[0]||null)}/></label>{file&&<small>{file.name} · {(file.size/1024/1024).toFixed(2)} MB</small>}<label>Song title<input value={title} maxLength={120} placeholder="Optional — defaults to filename" onChange={e=>setTitle(e.target.value)}/></label><label>Artist<input value={artist} maxLength={120} placeholder="Optional" onChange={e=>setArtist(e.target.value)}/></label><label>Category<select value={categoryId} onChange={e=>setCategoryId(e.target.value)}><option value="">Uncategorized</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button className="primary" disabled={busy||!file}><Upload size={16}/>{busy?'Uploading…':'Upload Music'}</button></form></section></div>}
 <section className="card music-panel music-library"><div className="music-library-head"><div><h2>Your Shared Library</h2><p>{songs.length} uploaded song{songs.length===1?'':'s'}</p></div><label className="music-search"><Search size={17}/><input aria-label="Search music" placeholder="Search songs or artists" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>{filtered.length===0?<div className="music-empty">No songs here yet. Upload a track to get started.</div>:<div className="music-song-list">{filtered.map(song=><div className={'music-song '+(current?.id===song.id?'music-song-current':'')} key={song.id}><button className="music-song-play" onClick={()=>void playSong(song)} aria-label={'Play '+song.title}>{current?.id===song.id&&playing?<Pause size={18}/>:<Play size={18}/>}</button><div className="music-song-info"><strong>{song.title}</strong><small>{song.artist||'Unknown artist'} · {categories.find(c=>c.id===song.category_id)?.name||'Uncategorized'}</small></div><button className="music-mini" title="Download original" aria-label={'Download '+song.title} onClick={()=>void download(song)}><Download size={17}/></button>{song.uploaded_by===session.user.id&&<button className="music-mini" title="Delete song" aria-label={'Delete '+song.title} onClick={()=>void removeSong(song)}><Trash2 size={17}/></button>}</div>)}</div>}</section>
 {active?<div className="music-player card"><div className="music-player-cover"><Music2 size={26}/></div><div className="music-player-details"><strong>{current?.title||'Choose a song'}</strong><small>{current?.artist||'Your shared music player'}</small></div><div className="music-player-controls"><button disabled={!current} aria-label="Previous song" onClick={()=>step(-1)}><SkipBack size={18}/></button><button disabled={!current} aria-label={playing?'Pause':'Play'} onClick={()=>{if(playing)audio.current?.pause();else audio.current?.play().catch(()=>setMessage('Audio playback was blocked.'))}}>{playing?<Pause size={20}/>:<Play size={20}/>}</button><button disabled={!current} aria-label="Next song" onClick={()=>step(1)}><SkipForward size={18}/></button></div>{modeControls}<div className="music-player-seek"><small>{time(position)}</small><input aria-label="Seek audio" type="range" min={0} max={Math.max(1,duration)} value={Math.min(position,Math.max(1,duration))} disabled={!current} onChange={e=>{if(audio.current){audio.current.currentTime=Number(e.target.value);if(togetherRef.current)void publish(currentRef.current?.id||null,!audio.current.paused,Number(e.target.value))}}}/><small>{time(duration)}</small></div><div className="music-volume-control"><button type="button" aria-label={muted?"Unmute":"Mute"} onClick={()=>syncVolume(volume,!muted)}><Volume2 size={17}/></button><input type="range" aria-label="Music volume" min="0" max="1" step="0.01" value={muted?0:volume} onChange={e=>syncVolume(Number(e.target.value),false)}/><small>{Math.round((muted?0:volume)*100)}%</small></div></div> :current && playing ? createPortal(<div className="music-floating-wrap">
 {libraryOpen&&<section className="music-floating-library card" role="dialog" aria-label="Music library"><div className="music-floating-head"><strong>Music Library</strong><button aria-label="Close music library" onClick={()=>setLibraryOpen(false)}><X size={18}/></button></div><input aria-label="Search your music library" placeholder="Search songs or artists" value={miniSearch} onChange={e=>setMiniSearch(e.target.value)}/><select aria-label="Filter music category" value={miniCategory} onChange={e=>setMiniCategory(e.target.value)}><option value="all">All Songs</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><div className="music-floating-list">{miniSongs.map(song=><button key={song.id} className={'music-floating-track '+(song.id===current?.id?'selected':'')} onClick={()=>void playSong(song)}><Music2 size={17}/><span><strong>{song.title}</strong><small>{song.artist||'Unknown artist'}</small></span>{song.id===current?.id&&playing?<Pause size={16}/>:<Play size={16}/>}</button>)}{!miniSongs.length&&<p>No songs found.</p>}</div></section>}
 <div className="music-player card music-floating-player"><button className="music-floating-library-toggle" onClick={()=>setLibraryOpen(v=>!v)} aria-label="Open music library" aria-expanded={libraryOpen}>{libraryOpen?<ChevronUp size={18}/>:<ListMusic size={18}/>}</button><div className="music-player-details"><strong>{current?.title||"Our Music"}</strong><small>{current?.artist||"Music continues while browsing"}</small></div><div className="music-player-controls"><button disabled={!current} onClick={()=>step(-1)} aria-label="Previous song"><SkipBack size={17}/></button><button disabled={!current} onClick={()=>playing?audio.current?.pause():void audio.current?.play()} aria-label="Play or pause">{playing?<Pause size={18}/>:<Play size={18}/>}</button><button disabled={!current} onClick={()=>step(1)} aria-label="Next song"><SkipForward size={17}/></button></div>{modeControls}<div className="music-volume-control"><button onClick={()=>syncVolume(volume,!muted)} aria-label="Mute or unmute"><Volume2 size={16}/></button><input type="range" min="0" max="1" step="0.01" aria-label="Music volume" value={muted?0:volume} onChange={e=>syncVolume(Number(e.target.value),false)}/></div></div></div>,document.body) : null}
 <audio ref={audio} src={url||undefined} preload="metadata" onLoadStart={e=>applyAudioVolume(e.currentTarget)} onCanPlay={e=>applyAudioVolume(e.currentTarget)} onPlay={()=>{setPlaying(true);if(togetherRef.current&&!applying.current)void publish(currentRef.current?.id||null,true,audio.current?.currentTime||0)}} onPause={()=>{setPlaying(false);if(togetherRef.current&&!applying.current)void publish(currentRef.current?.id||null,false,audio.current?.currentTime||0)}} onTimeUpdate={e=>setPosition(e.currentTarget.currentTime)} onLoadedMetadata={e=>setDuration(e.currentTarget.duration)} onEnded={()=>step(1,true)} onError={()=>{if(url)setMessage('Unable to play this file. Check its format or storage access.')}}/>
 </>}{message&&<p className="message" role="status">{message}</p>}<p className="music-disclaimer">Only upload audio you own or are licensed to store and share. Join Listen Together to share playback with your partner. Browser autoplay restrictions and buffering can affect synchronization.</p></div>
}
