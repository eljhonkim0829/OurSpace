import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {MapPin,ExternalLink,Expand,X} from 'lucide-react';
import {supabase} from '../lib/supabase';

export type MapPing={user_id:string;latitude:number;longitude:number;accuracy_m?:number|null;created_at:string;expires_at:string};
type Props={pings:MapPing[];myId:string;partnerName?:string;now:number};
let leafletPromise:Promise<any>|undefined;
function loadLeaflet():Promise<any>{
 if((window as any).L)return Promise.resolve((window as any).L);
 if(!leafletPromise){
  leafletPromise=new Promise((resolve,reject)=>{
   if(!document.querySelector('link[data-leaflet]')){
    const css=document.createElement('link');css.rel='stylesheet';css.dataset.leaflet='true';css.href='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(css);
   }
   const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';script.crossOrigin='anonymous';script.onload=()=>resolve((window as any).L);script.onerror=()=>reject(new Error('Map library could not load.'));document.head.appendChild(script);
  }).catch(err=>{leafletPromise=undefined;throw err});
 }
 return leafletPromise;
}
function MapCanvas({active,myId,partnerName,expanded,onExpand,profiles}:{active:MapPing[];myId:string;partnerName?:string;expanded:boolean;onExpand?:()=>void;profiles:Record<string,{name:string;avatar:string}>}){
 const container=useRef<HTMLDivElement>(null);const map=useRef<any>(null);const markers=useRef<any>(null);const [error,setError]=useState('');
 const signature=active.map(p=>`${p.user_id}:${p.latitude}:${p.longitude}:${p.accuracy_m}`).join('|');
 useEffect(()=>{let cancelled=false;
  loadLeaflet().then(L=>{
   if(cancelled||!container.current)return;
   if(!map.current){
    map.current=L.map(container.current,{scrollWheelZoom:true,zoomControl:true,closePopupOnClick:false}).setView([14.5995,120.9842],11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',maxZoom:19}).addTo(map.current);
    markers.current=L.layerGroup().addTo(map.current);
   }
   markers.current.clearLayers();
   const points=active.map(p=>{
    const mine=p.user_id===myId;const label=mine?'Your ping':(partnerName||'Partner')+' ping';
    const lat=Number(p.latitude),lng=Number(p.longitude),accuracy=Math.max(15,Number(p.accuracy_m)||120);
    const color=mine?'#598b72':'#c978a0';
    const person=profiles[p.user_id];const displayName=person?.name||(mine?'You':partnerName||'Partner');
    const safeName=displayName.replace(/[&<>"']/g,'');
    const avatar=person?.avatar;
    const html=avatar?`<div class="map-person-pin" style="border-color:${color}"><img src="${avatar.replace(/"/g,'%22')}" alt=""/></div><span class="map-person-name">${safeName}</span>`:`<div class="map-person-pin" style="border-color:${color}">${safeName.charAt(0).toUpperCase()}</div><span class="map-person-name">${safeName}</span>`;
    const marker=L.marker([lat,lng],{icon:L.divIcon({html,className:'map-person-marker',iconSize:[56,64],iconAnchor:[28,34]})}).addTo(markers.current);
    const popup=document.createElement('div');const strong=document.createElement('strong');strong.textContent=label;popup.appendChild(strong);popup.appendChild(document.createElement('br'));
    popup.appendChild(document.createTextNode(`Shared ${new Date(p.created_at).toLocaleString()} · estimated accuracy ±${Math.round(accuracy)} m`));marker.bindPopup(popup);
    L.circle([lat,lng],{radius:accuracy,color,weight:1,fillColor:color,fillOpacity:.11,interactive:false}).addTo(markers.current);
    return [lat,lng];
   });
   if(points.length===1)map.current.setView(points[0],15);
   else if(points.length>1)map.current.fitBounds(L.latLngBounds(points).pad(.3),{maxZoom:15});
   else map.current.setView([14.5995,120.9842],11);
   window.setTimeout(()=>{if(!cancelled)map.current?.invalidateSize()},150);
  }).catch(e=>{if(!cancelled)setError(e instanceof Error?e.message:'Map unavailable')});
  return()=>{cancelled=true};
 },[signature,myId,partnerName,profiles]);
 useEffect(()=>()=>{map.current?.remove();map.current=null},[]);
 return <div className={`location-map-canvas${expanded?' location-map-expanded-canvas':''}`}>
  <div ref={container} className="location-map" role="region" aria-label="Interactive location map. Use the mouse wheel or zoom buttons to zoom." onClick={e=>{
   if(!expanded&&onExpand&&!((e.target as HTMLElement).closest('.leaflet-control, .leaflet-popup')))onExpand();
  }}/>
  {!expanded&&onExpand&&<button type="button" className="location-map-expand" onClick={onExpand} aria-label="Expand map"><Expand size={16}/> Expand map</button>}
  {active.length===0&&<div className="location-map-empty">No active location pings yet. Tap Ping my location to place a marker.</div>}
  {error&&<p className="location-map-error" role="status">{error}</p>}
 </div>;
}
export default function LocationMap({pings,myId,partnerName,now}:Props){
 const [expanded,setExpanded]=useState(false);
 const [profiles,setProfiles]=useState<Record<string,{name:string;avatar:string}>>({});
 useEffect(()=>{let active=true;if(!supabase||!pings.length)return;
  (async()=>{const {data,error}=await supabase!.rpc('get_partner_presence_profiles');if(error||!active)return;
   const result:Record<string,{name:string;avatar:string}>={};
   for(const p of (data||[]) as {user_id:string;username:string;nickname:string;avatar_path:string|null}[]){
    let avatar='';if(p.avatar_path){const r=await supabase!.storage.from('user-avatars').createSignedUrl(p.avatar_path,300);avatar=r.data?.signedUrl||''}
    result[p.user_id]={name:p.user_id===myId?'You':p.nickname||p.username,avatar};
   }if(active)setProfiles(result);
  })();return()=>{active=false};
 },[myId,pings.map(p=>p.user_id).join(',')]);
 const active=useMemo(()=>pings.filter(p=>new Date(p.expires_at).getTime()>now&&Number.isFinite(Number(p.latitude))&&Number.isFinite(Number(p.longitude))),[pings,now]);
 useEffect(()=>{if(!expanded)return;const previous=document.body.style.overflow;document.body.style.overflow='hidden';
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')setExpanded(false)};window.addEventListener('keydown',onKey);
  return()=>{document.body.style.overflow=previous;window.removeEventListener('keydown',onKey)};
 },[expanded]);
 const first=active[0];
 return <div className="location-map-wrap">
  <MapCanvas active={active} myId={myId} partnerName={partnerName} expanded={false} onExpand={()=>setExpanded(true)} profiles={profiles}/>
  <div className="location-map-legend"><span><i className="location-dot mine"/> You</span><span><i className="location-dot partner"/> Partner</span><span>Circles show estimated accuracy</span></div>
  {first&&<a className="location-map-open" href={`https://www.openstreetmap.org/?mlat=${first.latitude}&mlon=${first.longitude}#map=15/${first.latitude}/${first.longitude}`} target="_blank" rel="noopener noreferrer"><MapPin size={13}/> Open in OpenStreetMap <ExternalLink size={12}/></a>}
  <small className="location-map-credit">© OpenStreetMap contributors · Scroll to zoom · Click map to expand</small>
  {expanded&&createPortal(<div className="location-map-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setExpanded(false)}}>
   <section className="location-map-modal" role="dialog" aria-modal="true" aria-label="Expanded location map">
    <header className="location-map-modal-header"><div><strong>Location Pings</strong><small>Scroll or pinch to zoom · Drag to explore</small></div><button type="button" onClick={()=>setExpanded(false)} aria-label="Close expanded map"><X size={22}/></button></header>
    <MapCanvas active={active} myId={myId} partnerName={partnerName} expanded={true} profiles={profiles}/>
   </section>
  </div>,document.body)}
 </div>;
}
