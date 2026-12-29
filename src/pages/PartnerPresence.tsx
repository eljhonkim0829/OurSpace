import {useEffect,useState} from 'react';
import type {Session} from '@supabase/supabase-js';
import {Heart,Users} from 'lucide-react';
import {supabase} from '../lib/supabase';

type Person={user_id:string;username:string;nickname:string;avatar_path:string|null};
type PresencePayload={user_id:string;online_at:string};
const initial=(name:string)=>name.match(/[a-z0-9]/i)?.[0]?.toUpperCase()||'?';

export default function PartnerPresence({session,visible,compact=false}:{session:Session;visible:boolean;compact?:boolean}){
 const [people,setPeople]=useState<Person[]>([]);
 const [avatars,setAvatars]=useState<Record<string,string>>({});
 const [online,setOnline]=useState<string[]>([]);
 const [connected,setConnected]=useState(false);
 const [error,setError]=useState('');
 useEffect(()=>{
  if(!supabase)return;
  let alive=true;
  let channel:ReturnType<typeof supabase.channel>|null=null;
  let refreshTimer:ReturnType<typeof setInterval>|undefined;
  async function init(){
   const client=supabase!;
   const {data,error:lookupError}=await client.rpc('get_partner_presence_profiles');
   if(!alive)return;
   if(lookupError){setError('Partner status unavailable');return;}
   const members=(data||[]) as Person[];
   setPeople(members);
   if(members.length<2)return;
   const {data:membership}=await client.from('couple_members').select('couple_id').eq('user_id',session.user.id).limit(1).maybeSingle();
   if(!alive||!membership?.couple_id)return;
   async function refreshAvatars(){
    const entries=await Promise.all(members.filter(m=>m.avatar_path).map(async m=>{
     const {data}=await client.storage.from('user-avatars').createSignedUrl(m.avatar_path!,300);
     return [m.user_id,data?.signedUrl||''] as const;
    }));
    if(alive)setAvatars(Object.fromEntries(entries));
   }
   void refreshAvatars();
   refreshTimer=setInterval(()=>void refreshAvatars(),240000);
   channel=client.channel(`partner-presence:${membership.couple_id}`,{
    config:{private:true,presence:{key:session.user.id}}
   });
   channel.on('presence',{event:'sync'},()=>{
    if(!alive||!channel)return;
    const state=channel.presenceState<PresencePayload>();
    setOnline(Object.keys(state).filter(key=>state[key]?.length>0));
   }).on('presence',{event:'leave'},()=>{
    if(!alive||!channel)return;
    const state=channel.presenceState<PresencePayload>();
    setOnline(Object.keys(state).filter(key=>state[key]?.length>0));
   }).subscribe(async status=>{
    if(!alive)return;
    if(status==='SUBSCRIBED'){
     setConnected(true);setError('');
     await channel?.track({user_id:session.user.id,online_at:new Date().toISOString()});
    }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){
     setConnected(false);setError('Live status unavailable');
    }
   });
  }
  void init();
  return()=>{alive=false;if(refreshTimer)clearInterval(refreshTimer);if(channel)void supabase!.removeChannel(channel)};
 },[session.user.id]);
 if(!visible||people.length<2)return null;
 return <section className={compact?"partner-presence-compact":"partner-presence-card card"} aria-label="Partner connection">
  {!compact&&<div className="partner-presence-heading"><div><h2><Users size={19}/> Together</h2><p>Your connected space</p></div><span className="partner-presence-connected"><Heart size={14}/> Connected</span></div>}
  <div className="partner-presence-people">{people.map((person,index)=>
   <div className="partner-presence-person" key={person.user_id}>
    <div className="partner-presence-avatar">{avatars[person.user_id]?<img src={avatars[person.user_id]} alt={`${person.nickname||person.username}'s avatar`}/>:<span>{initial(person.username)}</span>}</div>
    <strong>{person.user_id===session.user.id?'You':person.nickname||person.username}</strong>
    {!compact&&<small>@{person.username}</small>}
    <span className="partner-presence-status"><i className={connected&&online.includes(person.user_id)?'online':'offline'}/>{!connected?'Status unavailable':online.includes(person.user_id)?'Online':'Offline'}</span>
    {index===0&&<span className="partner-presence-heart" aria-hidden="true"><Heart size={18}/></span>}
   </div>)}
  </div>
  {error&&<small className="partner-presence-note">{error}</small>}
 </section>;
}
