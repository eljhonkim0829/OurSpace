export const THEMES = [
 {id:'pastel',name:'Pastel',description:'Sage, cream and blush',colors:['#f9f8f4','#dce9db','#d986a3']},
 {id:'snow',name:'Snow',description:'White and slate',colors:['#ffffff','#e8edf3','#7e91a8']},
 {id:'lavender',name:'Lavender',description:'Lilac and ivory',colors:['#f9f6ff','#ded5f5','#9a82cb']},
 {id:'midnight',name:'Midnight',description:'Charcoal and blurple',colors:['#1e1f22','#313338','#5865f2']},
 {id:'graphite',name:'Graphite',description:'Deep gray and silver',colors:['#17191d','#292d33','#8d9baf']},
 {id:'dusk',name:'Dusk',description:'Navy and muted violet',colors:['#171b2b','#282c46','#9a8ed5']}
] as const;
export type ThemeId = typeof THEMES[number]['id'];
export function applyTheme(id:string){const valid=THEMES.some(t=>t.id===id)?id:'pastel';document.documentElement.dataset.theme=valid;try{localStorage.setItem('ourspace-theme',valid)}catch{/* storage unavailable */}}
export function initialTheme(){try{return localStorage.getItem('ourspace-theme')||'pastel'}catch{return 'pastel'}}
