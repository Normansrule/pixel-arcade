/* Photo album: pictures taken in photo mode, kept on this device in IndexedDB (database pxd_album, store shots).
   Works as a classic script (the hub) and as a module import (js/photo.js). Exposes window.PXAlbum:
     add(blob, {game,title,w,h,filter}) -> id     list() -> [{id,t,game,title,w,h,filter,blob}] newest first
     remove(id)   clear()   count()   download(shot)   MAX (oldest pictures are dropped past it) */
(function(){
 if(window.PXAlbum)return;
 const DB='pxd_album',ST='shots',MAX=60;
 let dbp=null;
 function open(){if(dbp)return dbp;dbp=new Promise((ok,no)=>{let q;try{q=indexedDB.open(DB,1);}catch(e){no(e);return;}
  q.onupgradeneeded=()=>{const d=q.result;if(!d.objectStoreNames.contains(ST))d.createObjectStore(ST,{keyPath:'id',autoIncrement:true});};
  q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);});dbp.catch(()=>{dbp=null;});return dbp;}
 const tx=(mode,fn)=>open().then(d=>new Promise((ok,no)=>{const t=d.transaction(ST,mode),s=t.objectStore(ST);let out;const r=fn(s);if(r)r.onsuccess=()=>{out=r.result;};t.oncomplete=()=>ok(out);t.onerror=t.onabort=()=>no(t.error);}));
 async function list(){const all=await tx('readonly',s=>s.getAll());return (all||[]).sort((a,b)=>b.t-a.t);}
 async function add(blob,meta={}){const rec={t:Date.now(),blob,game:meta.game||'',title:meta.title||'',w:meta.w||0,h:meta.h||0,filter:meta.filter||''};
  const id=await tx('readwrite',s=>s.add(rec));
  try{const all=await list();if(all.length>MAX)await tx('readwrite',s=>{let last;for(const x of all.slice(MAX))last=s.delete(x.id);return last;});}catch(e){}
  try{localStorage.setItem('pxd_album_n',String(Math.min(MAX,(+localStorage.getItem('pxd_album_n')||0)+1)));}catch(e){}
  return id;}
 const remove=id=>tx('readwrite',s=>s.delete(id));
 const clear=()=>tx('readwrite',s=>s.clear());
 const count=()=>tx('readonly',s=>s.count());
 function fileName(x){const d=new Date(x.t||Date.now()),p=n=>String(n).padStart(2,'0');
  return `pixel-arcade-${(x.game||'photo').replace(/[^a-z0-9-]+/gi,'-').toLowerCase()}-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.jpg`;}
 function download(x){const u=URL.createObjectURL(x.blob),a=document.createElement('a');a.href=u;a.download=fileName(x);document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
 window.PXAlbum={add,list,remove,clear,count,download,fileName,MAX};
})();
