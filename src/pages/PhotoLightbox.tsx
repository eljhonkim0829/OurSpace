import {useEffect} from 'react';
import {X,ExternalLink} from 'lucide-react';
type Photo={src:string;caption:string};
export default function PhotoLightbox({photo,onClose}:{photo:Photo|null;onClose:()=>void}){
 useEffect(()=>{if(!photo)return;const key=(event:KeyboardEvent)=>{if(event.key==='Escape')onClose()};document.addEventListener('keydown',key);const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.removeEventListener('keydown',key);document.body.style.overflow=old}},[photo,onClose]);
 if(!photo)return null;
 return <div className="photo-lightbox" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div className="photo-lightbox-dialog" role="dialog" aria-modal="true" aria-label="Photo preview"><div className="photo-lightbox-bar"><span>{photo.caption}</span><div><a className="soft-button" href={photo.src} target="_blank" rel="noopener noreferrer" aria-label="Open image in new tab"><ExternalLink size={17}/></a><button type="button" className="soft-button" onClick={onClose} aria-label="Close preview"><X size={19}/></button></div></div><img src={photo.src} alt={photo.caption}/></div></div>
}
