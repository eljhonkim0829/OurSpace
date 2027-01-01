import {useEffect,useMemo,useState} from 'react';
import type {Session} from '@supabase/supabase-js';
import {X,Users,History,RefreshCw} from 'lucide-react';
import {supabase} from '../lib/supabase';
import {createPortal} from 'react-dom';
export type FamilyMember={family_id:string;user_id:string;nickname:string;relationship_label:string;access_role:string};
type FamilyEvent={id:number;family_id:string;actor_id:string|null;action:string;occurred_at:string};
const labels:Record<string,string>={family_created:'created the Family Circle',member_joined:'joined the family',member_left:'left the family',identity_updated:'updated their family profile'};
export default function FamilyMembersPanel({familyId,members,session,open,onClose}:{familyId:string;members:FamilyMember[];session:Session;open:boolean;onClose:()=>void}){
 const [present,setPresent]=useState<string[]>([]);
 const [events,setEvents]=useState<FamilyEvent[]>([]);
 const [error,setError]=useState('');

 const [selected,setSelected]=useState<string|null>(null);
 const [tab,setTab]=useState<'members'|'history'>('members');
 const online=useMemo(()=>new Set(present),[present]);
 useEffect(()=>{
  if(!supabase||!familyId)return;
  const client=supabase;
  let alive=true;
  const refresh=async()=>{
   const {data,error:readError}=await client.from('family_activity_events').select('id,family_id,actor_id,action,occurred_at').eq('family_id',familyId).order('occurred_at',{ascending:false}).limit(40);
   if(alive){if(readError)setError(readError.message);else{setEvents((data||[]) as FamilyEvent[]);setError('');}}
  };
  void refresh();
  const timer=window.setInterval(()=>{if(!document.hidden)void refresh()},30000);
  const onVisible=()=>{if(!document.hidden)void refresh()};
  document.addEventListener('visibilitychange',onVisible);
  return()=>{alive=false;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible)};
 },[familyId]);
 useEffect(()=>{
  if(!supabase||!familyId)return;
  const client=supabase;
  const channel=client.channel(`family-presence-${familyId}`,{config:{presence:{key:session.user.id}}});
  const update=()=>{const state=channel.presenceState();setPresent(Object.keys(state))};
  channel.on('presence',{event:'sync'},update).on('presence',{event:'join'},update).on('presence',{event:'leave'},update).subscribe(status=>{
   if(status==='SUBSCRIBED')void channel.track({online_at:new Date().toISOString()});
  });
  return()=>{void client.removeChannel(channel)};
 },[familyId,session.user.id]);
 useEffect(()=>{if(!open)return;const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};document.addEventListener('keydown',onKey);return()=>document.removeEventListener('keydown',onKey)},[open,onClose]);
 if(!open)return null;
 return createPortal(<div className="family-drawer-root"><button type="button" className="family-drawer-backdrop" onClick={onClose} aria-label="Close family members panel"/><aside className="family-right-panel family-slide-drawer" role="dialog" aria-modal="true" aria-label="Family members and history">
  <div className="family-drawer-header"><div><strong>Family Members</strong><small>{online.size} online · {members.length} members</small></div><button type="button" className="family-drawer-close" onClick={onClose} aria-label="Close panel"><X size={20}/></button></div>
  <div className="family-panel-tabs" role="group" aria-label="Family sidebar views"><button type="button" className={tab==='members'?'active':''} onClick={()=>setTab('members')}><Users size={15}/> Members</button><button type="button" className={tab==='history'?'active':''} onClick={()=>setTab('history')}><History size={15}/> History</button></div>
  {tab==='members'?<div className="family-panel-list">{members.map(m=><div key={m.user_id}><button type="button" className="family-panel-person" onClick={()=>setSelected(v=>v===m.user_id?null:m.user_id)} aria-expanded={selected===m.user_id}><span className="family-panel-avatar">{m.nickname.slice(0,1).toUpperCase()}<i className={online.has(m.user_id)?'online':'offline'}/></span><span><strong>{m.nickname}</strong><small>{m.relationship_label} · {online.has(m.user_id)?'Online':'Offline'}</small></span></button>{selected===m.user_id&&<div className="family-panel-detail"><small>{m.access_role}{m.user_id===session.user.id?' · You':''}</small><p>Private family chat will be available in the Family Chats release.</p></div>}</div>)}</div>:<div className="family-panel-history">{error?<p role="alert">History unavailable: {error}</p>:events.length===0?<p>No family activity yet.</p>:events.map(e=><div key={e.id} className="family-history-entry"><strong>{members.find(m=>m.user_id===e.actor_id)?.nickname||'A family member'}</strong> {labels[e.action]||'updated the family'}<small>{new Date(e.occurred_at).toLocaleString()}</small></div>)}<button type="button" className="soft-button" onClick={()=>setTab('members')}><RefreshCw size={14}/> Members</button></div>}
 </aside></div>,document.body);
}
