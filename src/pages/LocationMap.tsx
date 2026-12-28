import {useEffect,useRef,useState} from 'react';
import {MapPin,ExternalLink} from 'lucide-react';

export type MapPing={user_id:string;latitude:number;longitude:number;accuracy_m?:number|null;created_at:string;expires_at:string};
type Props={pings:MapPing[];myId:string;partnerName?:string;now:number};
// Leaflet is loaded from its public CDN to avoid adding a dependency to the existing lockfile.
// If a CDN is blocked, an OpenStreetMap link remains available.
let leafletPromise:Promise<any>|undefined;
function loadLeaflet():Promise<any>{
 if((window as any).L)return Promise.resolve((window as any).L);
 if(!leafletPromise){
  leafletPromise=new Promise((resolve,reject)=>{
   if(!document.querySelector('link[data-leaflet]')){
    const css=document.createElement('link');css.rel='stylesheet';css.dataset.leaflet='true';css.href='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(css);
   }
   const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';script.crossOrigin='anonymous';script.onload=()=>resolve((window as any).L);script.onerror=()=>reject(new Error('Map library could not load. Open the map in OpenStreetMap instead.'));document.head.appendChild(script);
  }).catch(err=>{leafletPromise=undefined;throw err});
 }
 return leafletPromise;
}
export default function LocationMap({pings,myId,partnerName,now}:Props){
 const container=useRef<HTMLDivElement>(null);const map=useRef<any>(null);const markers=useRef<any>(null);const [error,setError]=useState('');
 const active=pings.filter(p=>new Date(p.expires_at).getTime()>now && Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude)));
 const signature=active.map(p=>`${p.user_id}:${p.latitude}:${p.longitude}:${p.accuracy_m}`).join('|');
 useEffect(()=>{let cancelled=false;loadLeaflet().then(L=>{
  if(cancelled||!container.current)return;
  if(!map.current){map.current=L.map(container.current,{scrollWheelZoom:false,zoomControl:true}).setView([14.5995,120.9842],11);
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',maxZoom:19}).addTo(map.current);
   markers.current=L.layerGroup().addTo(map.current);
  }
  markers.current.clearLayers();
  const points=active.map(p=>{
   const mine=p.user_id===myId;const label=mine?'Your ping':(partnerName||'Partner')+' ping';const lat=Number(p.latitude),lng=Number(p.longitude);const accuracy=Math.max(15,Number(p.accuracy_m)||120);
   const color=mine?'#598b72':'#c978a0';
   const marker=L.circleMarker([lat,lng],{radius:9,color:'#fff',weight:2,fillColor:color,fillOpacity:1}).addTo(markers.current);
   const time=new Date(p.created_at).toLocaleString();
   const popup=document.createElement('div');const strong=document.createElement('strong');strong.textContent=label;popup.appendChild(strong);popup.appendChild(document.createElement('br'));popup.appendChild(document.createTextNode(`Shared ${time} · estimated accuracy ±${Math.round(accuracy)} m`));marker.bindPopup(popup);
   L.circle([lat,lng],{radius:accuracy,color,weight:1,fillColor:color,fillOpacity:.11,interactive:false}).addTo(markers.current);
   return [lat,lng];
  });
  if(points.length===1)map.current.setView(points[0],14);
  else if(points.length>1)map.current.fitBounds(L.latLngBounds(points).pad(.3),{maxZoom:15});
  else map.current.setView([14.5995,120.9842],11);
  window.setTimeout(()=>map.current?.invalidateSize(),100);
 }).catch(e=>{if(!cancelled)setError(e instanceof Error?e.message:'Map unavailable')});
 return()=>{cancelled=true};
 },[signature,myId,partnerName]);
 useEffect(()=>()=>{map.current?.remove();map.current=null},[]);
 const first=active[0];
 return <div className="location-map-wrap"><div className="location-map" ref={container} role="region" aria-label="Interactive map showing active partner location pings"/>
 {active.length===0&&<div className="location-map-empty">No active location pings yet. Tap Ping my location to place a marker.</div>}
 {error&&<p className="location-map-error" role="status">{error}</p>}
 <div className="location-map-legend"><span><i className="location-dot mine"/> You</span><span><i className="location-dot partner"/> Partner</span><span>Circles show estimated accuracy</span></div>
 {first&&<a className="location-map-open" href={`https://www.openstreetmap.org/?mlat=${first.latitude}&mlon=${first.longitude}#map=15/${first.latitude}/${first.longitude}`} target="_blank" rel="noopener noreferrer"><MapPin size={13}/> Open in OpenStreetMap <ExternalLink size={12}/></a>}
 <small className="location-map-credit">© OpenStreetMap contributors · Map tiles require internet access</small>
 </div>;
}
