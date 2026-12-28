import {useEffect,useRef,useState} from 'react';

type WidgetApi={render:(el:HTMLElement,opts:{sitekey:string;callback:(token:string)=>void;"expired-callback":()=>void;"error-callback":()=>void;theme:string})=>string;remove:(id:string)=>void};
declare global {interface Window {turnstile?:WidgetApi}}
let scriptPromise:Promise<void>|null=null;
function loadScript(){
 if(window.turnstile)return Promise.resolve();
 if(!scriptPromise)scriptPromise=new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.onload=()=>resolve();script.onerror=()=>{scriptPromise=null;reject(new Error('Security check failed to load'))};document.head.appendChild(script);
 });return scriptPromise;
}
export default function Turnstile({siteKey,onToken}:{siteKey:string;onToken:(token:string)=>void}){
 const el=useRef<HTMLDivElement>(null);const callback=useRef(onToken);const [error,setError]=useState('');
 useEffect(()=>{callback.current=onToken},[onToken]);
 useEffect(()=>{let active=true;let widgetId:string|undefined;callback.current('');
  loadScript().then(()=>{if(active&&el.current&&window.turnstile){widgetId=window.turnstile.render(el.current,{sitekey:siteKey,theme:'light',callback:(token)=>callback.current(token),'expired-callback':()=>callback.current(''),'error-callback':()=>{callback.current('');setError('Verification failed. Please refresh and try again.')}})}}).catch(()=>{if(active)setError('Could not load security check. Check your connection.')});
  return ()=>{active=false;if(widgetId&&window.turnstile)window.turnstile.remove(widgetId)};
 },[siteKey]);
 return <div className="turnstile-container"><div ref={el}/>{error&&<p role="alert" className="message">{error}</p>}</div>;
}
