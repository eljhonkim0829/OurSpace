import {useCallback,useEffect,useState} from 'react';
import type {FormEvent} from 'react';
import type {Session} from '@supabase/supabase-js';
import {CalendarDays,CheckCircle2,Plus,RefreshCw,Trash2} from 'lucide-react';
import {supabase} from '../lib/supabase';
type Family={id:string;name:string};
type Task={id:string;family_id:string;title:string;description:string;status:'not_started'|'in_progress'|'finished';due_at:string|null;created_at:string;created_by:string};
const readable=(date:string)=>new Date(date).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});
export default function FamilyPlan({session}:{session:Session}){
 const requested=new URLSearchParams(window.location.search).get('family');
 const [families,setFamilies]=useState<Family[]>([]),[familyId,setFamilyId]=useState(''),[tasks,setTasks]=useState<Task[]>([]);
 const [title,setTitle]=useState(''),[description,setDescription]=useState(''),[due,setDue]=useState('');
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const loadFamilies=useCallback(async()=>{
  if(!supabase)return;
  const membership=await supabase.from('family_members').select('family_id').eq('user_id',session.user.id);
  if(membership.error){setError(membership.error.message);setLoading(false);return;}
  const ids=[...new Set((membership.data||[]).map(x=>x.family_id))];
  if(!ids.length){setFamilies([]);setFamilyId('');setLoading(false);return;}
  const res=await supabase.from('family_circles').select('id,name').in('id',ids);
  if(res.error)setError(res.error.message);
  const found=(res.data||[]) as Family[];setFamilies(found);
  setFamilyId(current=>found.some(f=>f.id===requested)?requested!:found.some(f=>f.id===current)?current:found[0]?.id||'');setLoading(false);
 },[session.user.id,requested]);
 const loadTasks=useCallback(async()=>{
  if(!supabase||!familyId)return;
  const res=await supabase.from('family_plan_tasks').select('id,family_id,title,description,status,due_at,created_at,created_by').eq('family_id',familyId).order('created_at',{ascending:false});
  if(res.error)setError(res.error.message);else{setTasks((res.data||[]) as Task[]);setError('');}
 },[familyId]);
 useEffect(()=>{void loadFamilies()},[loadFamilies]);
 useEffect(()=>{void loadTasks()},[loadTasks]);
 const add=async(e:FormEvent)=>{e.preventDefault();if(!supabase||!familyId||!title.trim()||busy)return;setBusy(true);setError('');
  const res=await supabase.from('family_plan_tasks').insert({family_id:familyId,created_by:session.user.id,title:title.trim(),description:description.trim(),due_at:due?new Date(due+'T12:00:00').toISOString():null});
  if(res.error)setError(res.error.message);else{setTitle('');setDescription('');setDue('');setNotice('Task added to your family plan.');await loadTasks();}setBusy(false);
 };
 const status=async(task:Task,value:Task['status'])=>{if(!supabase||busy)return;setBusy(true);const res=await supabase.from('family_plan_tasks').update({status:value}).eq('id',task.id).eq('family_id',familyId);if(res.error)setError(res.error.message);else await loadTasks();setBusy(false)};
 const remove=async(task:Task)=>{if(!supabase||busy||!window.confirm('Delete “'+task.title+'” from this family plan?'))return;setBusy(true);const res=await supabase.from('family_plan_tasks').delete().eq('id',task.id).eq('family_id',familyId);if(res.error)setError(res.error.message);else await loadTasks();setBusy(false)};
 return <main className="family-plan-page"><header className="family-plan-heading"><div><div className="eyebrow">MY FAMILY SPACE</div><h1><CalendarDays size={28}/> Family Plan</h1><p>Make plans, share responsibilities, and celebrate progress together.</p></div><button type="button" className="pill-link" onClick={()=>void loadTasks()}><RefreshCw size={16}/> Refresh</button></header>
 {loading?<p>Loading your families…</p>:families.length===0?<p>Create or join a Family Circle first to plan together.</p>:<>
 <label className="family-plan-selector">Family Circle<select value={familyId} onChange={e=>setFamilyId(e.target.value)}>{families.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
 {error&&<div className="family-plan-alert" role="alert">{error}</div>}{notice&&<div className="family-plan-notice" role="status">{notice}</div>}
 <form className="card family-plan-form" onSubmit={add}><h2><Plus size={19}/> Add a family task</h2><label>Task title<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Prepare for our family gathering"/></label><label>Details<textarea rows={3} maxLength={1000} value={description} onChange={e=>setDescription(e.target.value)} placeholder="What needs to be done?"/></label><label>Due date (optional)<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label><button className="pill-link" disabled={busy||!title.trim()} type="submit">{busy?'Saving…':'Add task'}</button></form>
 <section className="family-plan-tasks"><h2>To-do list: <span>{tasks.length} tasks</span></h2>{tasks.length===0?<div className="card">No tasks yet. Add your family's first plan above.</div>:<div className="family-plan-grid">{tasks.map(task=><article className="card family-plan-task" key={task.id}><div className="family-plan-task-top"><h3>{task.title}</h3>{task.status==='finished'&&<CheckCircle2 size={20} aria-label="Finished"/>}</div>{task.description&&<p>{task.description}</p>}<div className="family-plan-task-meta">Created {readable(task.created_at)}{task.due_at?' · Due '+readable(task.due_at):''}</div><div className="family-plan-task-actions"><label>Status<select aria-label={'Status for '+task.title} disabled={busy} value={task.status} onChange={e=>void status(task,e.target.value as Task['status'])}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="finished">Finished</option></select></label><button type="button" disabled={busy} onClick={()=>void remove(task)} aria-label={'Delete '+task.title}><Trash2 size={17}/> Delete</button></div></article>)}</div>}</section>
 </>}</main>;
}
