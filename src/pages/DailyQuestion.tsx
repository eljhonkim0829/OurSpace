import {useEffect,useState} from 'react';
import type {Session} from '@supabase/supabase-js';
import {Heart,Send} from 'lucide-react';
import {supabase} from '../lib/supabase';

const questions=[
 'What is one little thing your partner did recently that made you smile?',
 'What would your perfect slow Sunday together look like?',
 'What is one place you want to explore together?',
 'What is a small tradition you would like us to start?',
 'What song reminds you of a happy moment together?',
 'What are you most grateful for about us this week?',
 'What is something new you would love to learn together?'
];
type Answer={user_id:string;answer:string};
export default function DailyQuestion({session,coupleId}:{session:Session;coupleId:string}){
 const [answers,setAnswers]=useState<Answer[]>([]);
 const [draft,setDraft]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Manila'});
 const dayIndex=Math.floor(Date.parse(today+'T00:00:00Z')/86400000)%questions.length;
 useEffect(()=>{
  if(!supabase||!coupleId)return;
  let alive=true;
  const load=async()=>{
   const result=await supabase!.from('couple_daily_answers').select('user_id,answer').eq('couple_id',coupleId).eq('question_date',today);
   if(alive){if(result.error)setError(result.error.message);else{setAnswers((result.data||[]) as Answer[]);setError('')}}};
  void load();
  const channel=supabase.channel(`daily-question:${coupleId}:${today}`).on('postgres_changes',{event:'*',schema:'public',table:'couple_daily_answers',filter:`couple_id=eq.${coupleId}`},()=>void load()).subscribe();
  return()=>{alive=false;void supabase?.removeChannel(channel)};
 },[coupleId,today]);
 const mine=answers.find(a=>a.user_id===session.user.id);
 const partner=answers.find(a=>a.user_id!==session.user.id);
 async function submit(e:React.FormEvent){
  e.preventDefault();if(!supabase||!draft.trim()||mine||busy)return;
  setBusy(true);setError('');
  const result=await supabase.from('couple_daily_answers').insert({couple_id:coupleId,user_id:session.user.id,question_date:today,answer:draft.trim()});
  if(result.error)setError(result.error.message);else{setAnswers(a=>[...a,{user_id:session.user.id,answer:draft.trim()}]);setDraft('')}
  setBusy(false);
 }
 return <section className="card daily-question-card"><div className="eyebrow">ONE QUESTION, TWO HEARTS</div><h2><Heart size={20}/> Daily Question for Two</h2><p className="daily-question-prompt">{questions[dayIndex]}</p><p className="hint">A new question each day. Your answers stay private to your shared space.</p>
 {!mine?<form onSubmit={e=>void submit(e)}><label htmlFor="daily-answer">Your answer</label><textarea id="daily-answer" maxLength={1200} rows={4} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write from the heart…"/><button className="primary" disabled={busy||!draft.trim()}><Send size={16}/>{busy?'Saving…':'Share my answer'}</button></form>:<div className="daily-answer"><strong>Your answer</strong><p>{mine.answer}</p></div>}
 {mine&&partner?<div className="daily-answer"><strong>Your partner's answer</strong><p>{partner.answer}</p></div>:<p className="hint">{mine?'Your answer is saved. Waiting for your partner ♡':'Your partner’s answer will be revealed after you both answer.'}</p>}
 {error&&<p className="message" role="alert">{error}</p>}</section>
}
