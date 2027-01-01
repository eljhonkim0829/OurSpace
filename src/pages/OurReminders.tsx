import {useCallback,useEffect,useRef,useState} from 'react';
import type {FormEvent} from 'react';
import type {Session} from '@supabase/supabase-js';
import {Heart,Plus,Trash2,Pause,Play,MessageCircleHeart} from 'lucide-react';
import {supabase} from '../lib/supabase';
type Reminder={id:string;couple_id:string;created_by:string;message:string;mood:string;created_at:string};
const colors:{[key:string]:string}={love:'#e9b6d0',gentle:'#a5d9c7',cheer:'#f3d68b'};

export function useSharedReminders(session:Session){const [coupleId,setCoupleId]=useState(''),[items,setItems]=useState<Reminder[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);const load=useCallback(async()=>{if(!supabase){setError('Supabase is not configured. Check Vercel environment variables.');setLoading(false);return;}const m=await supabase.from('couple_members').select('couple_id').eq('user_id',session.user.id).maybeSingle();if(m.error){setError(m.error.message);setLoading(false);return}const id=m.data?.couple_id||'';setCoupleId(id);if(!id){setItems([]);setLoading(false);return}const r=await supabase.from('couple_reminders').select('*').eq('couple_id',id).order('created_at',{ascending:false}).limit(100);if(r.error)setError(r.error.message);else{setItems((r.data||[]) as Reminder[]);setError('')}setLoading(false)},[session.user.id]);useEffect(()=>{void load().catch(e=>{setError(e instanceof Error?e.message:'Could not load reminders');setLoading(false)})},[load]);useEffect(()=>{if(!coupleId||!supabase)return;let active=true;const refresh=()=>{if(active&&!document.hidden)void load().catch(()=>{});};const timer=window.setInterval(refresh,30000);document.addEventListener('visibilitychange',refresh);return()=>{active=false;window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}},[coupleId,load]);return {coupleId,items,error,loading,load}}
export default function OurReminders({session}:{session:Session}){const {coupleId,items,error,loading,load}=useSharedReminders(session);const [message,setMessage]=useState(''),[mood,setMood]=useState('love'),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');async function save(e:FormEvent){e.preventDefault();if(!supabase||!coupleId||!message.trim())return;setBusy(true);const r=await supabase.from('couple_reminders').insert({couple_id:coupleId,created_by:session.user.id,message:message.trim(),mood});setBusy(false);if(r.error)setNotice(r.error.message);else{setMessage('');setNotice('Your little reminder is ready to float ♡');await load()}}async function remove(id:string){if(!supabase||!window.confirm('Delete this shared reminder?'))return;const r=await supabase.from('couple_reminders').delete().eq('id',id);if(r.error)setNotice(r.error.message);else await load()}
 return <div className="reminders-page"><span className="eyebrow">OUR SPACE / LITTLE REMINDERS</span><h1>Little Things to Remember ♡</h1><p className="subtitle">A sweet surprise can find you anywhere in Your Space, Our Space.</p>{loading?<section className="card reminder-empty" role="status"><h2>Loading your reminders…</h2><p>Connecting to your shared space.</p></section>:error?<section className="card reminder-empty" role="alert"><h2>Reminders need attention</h2><p>{error}</p><p>If the table is missing, run <code>supabase/028_wallet_reminders.sql</code> in Supabase SQL Editor. Keep RLS enabled.</p><button type="button" className="primary" onClick={()=>void load()}>Try again</button></section>:!coupleId?<section className="card reminder-empty"><h2>Connect with your partner ♡</h2><p>Once you're connected, you can send each other sweet little reminder bubbles.</p></section>:<div className="reminders-layout"><section className="card reminder-composer"><h2><MessageCircleHeart size={22}/> Make a little bubble</h2><p>Write something your partner will be happy to discover.</p><form onSubmit={save}><label>Your little message<textarea required rows={4} maxLength={240} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Hey love, remember to take a break. I'm proud of you ♡"/></label><fieldset className="reminder-moods"><legend>Choose a feeling</legend>{[['love','Love ♡'],['gentle','Gentle 🌷'],['cheer','Cheerful ✨']].map(([id,label])=><button key={id} type="button" aria-pressed={mood===id} className={'reminder-mood '+(mood===id?'selected':'')} onClick={()=>setMood(id)}><span style={{background:colors[id]}}/>{label}</button>)}</fieldset><div className="reminder-preview" style={{borderColor:colors[mood]}}><small>Bubble preview</small><p>{message||'Your sweet thought will appear here…'}</p></div><button className="primary" disabled={busy||!message.trim()}><Plus size={16}/> {busy?'Saving…':'Share reminder'}</button></form></section><section className="card"><h2><Heart size={20}/> Our little collection</h2><p className="hint">Reminders repeat randomly if no new ones are added. Only connected partners can see them.</p>{items.length===0?<p>No reminders yet. Make your first one!</p>:<div className="reminder-list">{items.map(item=><article key={item.id} className="reminder-list-item"><span className="reminder-dot" style={{background:colors[item.mood]||colors.love}}/><div><p>{item.message}</p><small>{item.created_by===session.user.id?'You':'Partner'} · {new Date(item.created_at).toLocaleDateString()}</small></div>{item.created_by===session.user.id&&<button type="button" className="soft-button" aria-label="Delete reminder" onClick={()=>void remove(item.id)}><Trash2 size={16}/></button>}</article>)}</div>}</section></div>}{(notice||error)&&<p role="status" className="message">{notice||error}</p>}</div>
}
export function ReminderBubbles({session}:{session:Session}){
 const {items}=useSharedReminders(session);
 const [bubble,setBubble]=useState<Reminder|null>(null);
 const [coords,setCoords]=useState({x:100,y:120});const movingRef=useRef<HTMLDivElement|null>(null);
 const [burst,setBurst]=useState(false);
 const [reduced,setReduced]=useState(false);
 // A reminder is a surprise for the recipient, never for its author.
 const eligibleItems=items.filter(item=>item.created_by!==session.user.id);
 const itemsRef=useRef(eligibleItems);itemsRef.current=eligibleItems;
 const last=useRef('');const velocity=useRef({x:1.9,y:1.5});
 const position=useRef({x:100,y:120});const start=useRef(0);
 const [cycle,setCycle]=useState(0);
 useEffect(()=>{const mq=window.matchMedia('(prefers-reduced-motion: reduce)');const onChange=()=>setReduced(mq.matches);onChange();mq.addEventListener('change',onChange);return()=>mq.removeEventListener('change',onChange)},[]);
 useEffect(()=>{
  let timeout:number;let disposed=false;
  // Every new bubble is scheduled only after the previous one finishes or is popped.
  timeout=window.setTimeout(()=>{
   if(disposed)return;
   const list=itemsRef.current;
   if(!list.length||document.hidden){setCycle(n=>n+1);return;}
   const choices=list.filter(r=>r.id!==last.current);
   const pool=choices.length?choices:list;
   const chosen=pool[Math.floor(Math.random()*pool.length)];last.current=chosen.id;
   const size=window.innerWidth<760?100:140;
   position.current={x:Math.random()*Math.max(1,window.innerWidth-size),y:Math.random()*Math.max(1,window.innerHeight-size)};
   velocity.current={x:(Math.random()>.5?1:-1)*(1.4+Math.random()*1.3),y:(Math.random()>.5?1:-1)*(1.2+Math.random()*1.2)};
   start.current=performance.now();setCoords({...position.current});setBurst(false);setBubble(chosen);
  },cycle===0?3000+Math.random()*10000:3000+Math.random()*177000);
  return()=>{disposed=true;window.clearTimeout(timeout)};
 },[cycle]);
 useEffect(()=>{
  if(!bubble||burst)return;
  let raf=0;let previous=performance.now();
  const frame=(now:number)=>{
   const dt=Math.min(2.5,(now-previous)/16.67);previous=now;
   if(now-start.current>=50000){setBubble(null);setCycle(n=>n+1);return;}
   if(!document.hidden&&!reduced){
    const size=window.innerWidth<760?100:140;
    const maxX=Math.max(0,window.innerWidth-size),maxY=Math.max(0,window.innerHeight-size);
    let {x,y}=position.current;let v=velocity.current;
    x+=v.x*dt;y+=v.y*dt;
    if(x<=0||x>=maxX){v.x=-v.x;x=Math.max(0,Math.min(maxX,x))}
    if(y<=0||y>=maxY){v.y=-v.y;y=Math.max(0,Math.min(maxY,y))}
    position.current={x,y};if(movingRef.current)movingRef.current.style.transform=`translate3d(${x}px,${y}px,0)`;
   }
   raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);return()=>cancelAnimationFrame(raf);
 },[bubble,burst,reduced]);
 const pop=()=>{if(!bubble||burst)return;setBurst(true);window.setTimeout(()=>{setBubble(null);setCycle(n=>n+1)},520)};
 return bubble?<div ref={movingRef} className={'reminder-live-position'+(burst?' is-popping':'')} style={{transform:`translate3d(${coords.x}px,${coords.y}px,0)`}}>
  <button type="button" className="reminder-live-bubble" onClick={pop} aria-label={'Pop reminder: '+bubble.message}>
   <span className="reminder-live-highlight" aria-hidden="true"/><span className="reminder-live-sparkle" aria-hidden="true">✦</span>
   <span className="reminder-live-message">{bubble.message}</span>
  </button>{burst&&<span className="reminder-live-burst" aria-hidden="true">✧ ✦ ✧</span>}
 </div>:null;
}
