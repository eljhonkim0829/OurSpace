import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Bell,Smartphone,Download,ArrowRight,X} from 'lucide-react';
const VERSION='v4.4';
const KEY='ourspace-announcement-seen-'+VERSION;
export function AnnouncementBanner(){
 const [dismissed,setDismissed]=useState(()=>localStorage.getItem(KEY)==='true');
 if(dismissed)return null;
 return <aside className="release-banner" aria-label="Product announcement"><Smartphone size={23}/><div><strong>Our Android APK is coming soon!</strong><p>Get ready to take Your Space, Our Space anywhere.</p><Link to="/app-downloads">See app updates <ArrowRight size={14}/></Link></div><button type="button" aria-label="Dismiss announcement" onClick={()=>{localStorage.setItem(KEY,'true');setDismissed(true)}}><X size={18}/></button></aside>
}
export function NotificationBell(){const [open,setOpen]=useState(false);const [read,setRead]=useState(()=>localStorage.getItem(KEY)==='true');return <div className="release-notification"><button type="button" className="release-bell" aria-label="Announcements" aria-expanded={open} onClick={()=>{setOpen(!open);setRead(true);localStorage.setItem(KEY,'true')}}><Bell size={19}/>{!read&&<span className="release-dot"/>}</button>{open&&<div className="release-notification-panel"><strong>Announcements</strong><Link to="/app-downloads" onClick={()=>setOpen(false)}><Smartphone size={17}/> Android APK coming soon · What's new in {VERSION}</Link></div>}</div>}
export default function AppDownloads(){return <section className="card app-downloads"><div className="eyebrow">ANNOUNCEMENTS</div><h1>App version: Download here</h1><p>Your Space, Our Space for Android is being prepared. We'll enable downloads when the APK is available and verified.</p><div className="download-status"><Smartphone size={27}/><div><strong>Android APK</strong><p>Coming soon — no APK available yet</p></div><button type="button" disabled><Download size={16}/> Download APK</button></div><h2>Release notes</h2><article><strong>{VERSION} — Photo interactions and announcements</strong><p>Renamed Overview to Us &lt;3, refined Our Plan and Our Music, added dedicated Our Activity tabs and a daily question for partners, centered the partner heart, and reduced unused space below daily photos. Games are planned for later.</p></article></section>}
