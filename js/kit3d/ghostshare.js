// Ghost share links for Pixel Arcade racers (Critter Kart, Kart Grand Prix, Runline).
// A ghost is a list of recorded frames. To fit it in a link we quantise each column
// (positions to centimetres, angles to milliradians), store the change from the previous
// frame (small numbers repeat a lot), deflate the JSON and write it as base64url after
// #ghost= in the address. Nothing leaves the device: the link itself carries the run.
const TAG='ghost=';

// flat [a,b,c, a,b,c, ...] -> delta-coded integers per column
export function packCols(flat,scales){const w=scales.length,out=new Array(flat.length),last=new Array(w).fill(0);
 for(let i=0;i<flat.length;i++){const c=i%w,q=Math.round((+flat[i]||0)*scales[c]);out[i]=q-last[c];last[c]=q;}return out;}
export function unpackCols(ints,scales){const w=scales.length,out=new Array(ints.length),last=new Array(w).fill(0);
 for(let i=0;i<ints.length;i++){const c=i%w;last[c]+=ints[i]|0;out[i]=last[c]/scales[c];}return out;}

const b64u=bytes=>{let s='';for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const unb64u=str=>{const s=atob(str.replace(/-/g,'+').replace(/_/g,'/'));const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b;};
async function pipe(bytes,T){const st=new Blob([bytes]).stream().pipeThrough(T);return new Uint8Array(await new Response(st).arrayBuffer());}

// object -> link-safe text. First letter says how it was stored: z = deflated, j = plain.
export async function encode(obj){const raw=new TextEncoder().encode(JSON.stringify(obj));
 if(typeof CompressionStream==='function'){try{return 'z'+b64u(await pipe(raw,new CompressionStream('deflate-raw')));}catch(e){}}
 return 'j'+b64u(raw);}
export async function decode(code){const k=code[0],bytes=unb64u(code.slice(1));
 const raw=k==='z'?await pipe(bytes,new DecompressionStream('deflate-raw')):bytes;return JSON.parse(new TextDecoder().decode(raw));}

export function linkFor(code){return location.origin+location.pathname+'#'+TAG+code;}

// Read a ghost meant for this game from the address, then tidy the address so a reload
// does not load it twice. Returns {g, name, t, ...} or null.
export async function fromHash(game){const h=location.hash||'';const i=h.indexOf(TAG);if(i<0)return null;
 const code=decodeURIComponent(h.slice(i+TAG.length).split('&')[0]);
 try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
 try{const o=await decode(code);return o&&o.g===game?o:null;}catch(e){console.warn('ghost link could not be read',e);return null;}}

// Build the link and hand it over: the device share sheet where there is one, else the clipboard.
// Returns {url, how} where how is 'shared', 'copied' or 'shown'.
export async function share(obj,title){const url=linkFor(await encode(obj));
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title,text:title,url});return{url,how:'shared'};}catch(e){if(e&&e.name==='AbortError')return{url,how:'cancelled'};}}
 try{await navigator.clipboard.writeText(url);return{url,how:'copied'};}catch(e){}
 try{const ta=document.createElement('textarea');ta.value=url;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();if(ok)return{url,how:'copied'};}catch(e){}
 return{url,how:'shown'};}

// Wire a results-screen button. get() returns the payload (or null when there is nothing to share).
export function shareButton(btn,get,title){if(!btn)return;const label=btn.textContent;
 btn.onclick=async()=>{const o=get();if(!o){btn.textContent='NO GHOST YET';setTimeout(()=>btn.textContent=label,1600);return;}
  btn.disabled=true;let r;try{r=await share(o,title(o));}catch(e){r={how:'failed'};}btn.disabled=false;window.__pxGhostLink=r.url;
  btn.textContent=r.how==='copied'?'LINK COPIED ✓':r.how==='shared'?'SHARED ✓':r.how==='cancelled'?label:r.how==='shown'?'COPY FAILED':'COULD NOT SHARE';
  if(r.how==='shown')prompt('Copy this ghost link',r.url);setTimeout(()=>btn.textContent=label,2200);};}

// Small banner on arrival so the player knows whose ghost they are racing.
export function banner(text){const d=document.createElement('div');d.className='pxgh-banner';d.textContent=text;
 d.style.cssText='position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:99;padding:10px 18px;border-radius:12px;background:rgba(10,14,30,.88);color:#7ff0ff;font:600 14px/1.3 system-ui,sans-serif;letter-spacing:.04em;box-shadow:0 6px 24px rgba(0,0,0,.4);border:1px solid rgba(127,240,255,.4);pointer-events:none;transition:opacity .6s';
 document.body.appendChild(d);setTimeout(()=>d.style.opacity='0',5200);setTimeout(()=>d.remove(),6000);}

// The sender's arcade name (set on the hub's "You" card), cleaned for display; '' when none is set.
export function who(){try{const p=JSON.parse(localStorage.getItem('pxd_profile'));return String(p&&p.user||'').replace(/[^\w .\-]/g,'').trim().slice(0,14).toUpperCase();}catch(e){return'';}}
export const cleanName=(s,fb)=>String(s||'').replace(/[^\w .\-']/g,'').trim().slice(0,14).toUpperCase()||fb;
