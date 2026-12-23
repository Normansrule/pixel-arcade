/* Hub photo album: the #you card (count + four latest pictures) and the #album dialog (grid, big view, download, delete).
   Pictures come from photo mode in the 3D worlds (js/photo.js) through window.PXAlbum (js/album.js). */
(function(){
 const $=id=>document.getElementById(id);if(!$('al-peek')||!window.PXAlbum)return;
 let shots=[],urls=[],cur=null;
 const CAM='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
 const HINTS=['Critter Kart','Wild Quest','Rivertown','Kindlewild'];
 const url=s=>s.url||(s.url=(urls.push(URL.createObjectURL(s.blob)),urls[urls.length-1]));
 const when=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'})+' '+new Date(t).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
 async function load(){try{shots=await PXAlbum.list();}catch(e){shots=[];}urls.forEach(u=>URL.revokeObjectURL(u));urls=[];shots.forEach(s=>delete s.url);paint();}
 function paint(){$('al-count').textContent=shots.length;$('al-h').lastChild.textContent=shots.length===1?' picture':' pictures';
  const peek=$('al-peek');peek.innerHTML='';
  for(let k=0;k<4;k++){const li=document.createElement('li');const s=shots[k];
   if(s){const i=new Image();i.src=url(s);i.alt=(s.title||s.game)+' photo';i.loading='lazy';li.appendChild(i);li.onclick=()=>openDlg(s);li.style.cursor='pointer';}
   else{li.className='ph';li.innerHTML=CAM+'Try '+HINTS[k];}
   peek.appendChild(li);}
  const g=$('al-grid');g.innerHTML='';$('al-empty').hidden=!!shots.length;$('al-clear').hidden=!shots.length;
  shots.forEach(s=>{const li=document.createElement('li');li.tabIndex=0;li.setAttribute('role','button');li.setAttribute('aria-label',(s.title||s.game)+', '+when(s.t));
   const i=new Image();i.src=url(s);i.alt='';i.loading='lazy';const c=document.createElement('span');c.textContent=(s.title||s.game)+' · '+(s.filter||'Natural');li.append(i,c);
   li.onclick=()=>view(s);li.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();view(s);}};g.appendChild(li);});}
 function view(s){cur=s;$('al-grid').hidden=true;$('al-empty').hidden=true;$('al-view').hidden=false;$('al-big').src=url(s);$('al-big').alt=(s.title||s.game)+' photo';
  $('al-cap').textContent=(s.title||s.game)+' · '+(s.filter||'Natural')+' · '+(s.w&&s.h?s.w+'×'+s.h+' · ':'')+when(s.t);$('al-dl').focus();}
 function back(){cur=null;$('al-view').hidden=true;$('al-grid').hidden=false;$('al-empty').hidden=!!shots.length;}
 function openDlg(s){const d=$('album');back();if(d.showModal&&!d.open)d.showModal();else d.setAttribute('open','');if(s)view(s);}
 $('al-open').onclick=()=>openDlg();
 $('al-close').onclick=()=>$('album').close();
 $('al-back').onclick=back;
 $('al-dl').onclick=()=>cur&&PXAlbum.download(cur);
 $('al-del').onclick=async()=>{if(!cur)return;await PXAlbum.remove(cur.id);await load();back();};
 $('al-clear').onclick=async()=>{if(!confirm('Delete every picture in the album?'))return;await PXAlbum.clear();await load();};
 $('album').addEventListener('close',back);
 addEventListener('pageshow',load);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
 load();
 window.PXAlbumUI={reload:load};
})();
