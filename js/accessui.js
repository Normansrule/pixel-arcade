/* Hub accessibility dialog (#access): colour help, calm mode, text size and key remapping, stored by js/access.js. */
(function(){
 const $=id=>document.getElementById(id);if(!$('access')||!window.PXAccess)return;
 const X=window.PXAccess;
 const CVD=[['off','Off'],['deutan','Red-green (green weak)'],['protan','Red-green (red weak)'],['tritan','Blue-yellow'],['grey','Greyscale, high contrast'],['contrast','Stronger colours']];
 const TEXT=[[1,'Normal'],[1.15,'Large'],[1.3,'Largest']];
 const RUMBLE=[[0,'Off'],[1,'Normal'],[1.6,'Strong']];
 const GAMEKEYS=['Space','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ControlLeft','Enter','Escape','KeyE','KeyF','KeyQ','KeyR','KeyG','KeyX','KeyZ','KeyC','KeyV','Tab','KeyP','KeyM','Digit1','Digit2','Digit3'];
 function radios(box,list,cur,onPick){box.innerHTML='';list.forEach(([v,l])=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.textContent=l;b.setAttribute('aria-checked',String(v===cur));b.tabIndex=v===cur?0:-1;b.onclick=()=>onPick(v);
  b.onkeydown=e=>{const i=list.findIndex(x=>x[0]===v);if(/^Arrow(Right|Down)$/.test(e.key)){e.preventDefault();onPick(list[(i+1)%list.length][0]);box.querySelector('[aria-checked=true]').focus();}if(/^Arrow(Left|Up)$/.test(e.key)){e.preventDefault();onPick(list[(i+list.length-1)%list.length][0]);box.querySelector('[aria-checked=true]').focus();}};box.appendChild(b);});}
 function paint(){const S=X.get();
  radios($('ax-cvd'),CVD,S.cvd,v=>{X.set({cvd:v});paint();});
  radios($('ax-text'),TEXT,+S.text||1,v=>{X.set({text:v});paint();});
  $('ax-calm').checked=!!S.calm;
  radios($('ax-rumble'),RUMBLE,S.rumble===undefined?1:+S.rumble,v=>{X.set({rumble:v});paint();});$('ax-buzz').checked=!!S.buzz;
  const ul=$('ax-maps');ul.innerHTML='';const ks=Object.entries(S.keys||{});
  if(!ks.length){const li=document.createElement('li');li.textContent='No keys changed yet';ul.appendChild(li);}
  ks.forEach(([from,to])=>{const li=document.createElement('li');li.innerHTML=`<kbd></kbd><span>acts as</span><kbd></kbd>`;const k=li.querySelectorAll('kbd');k[0].textContent=X.keyName(from);k[1].textContent=X.keyName(to);
   const rm=document.createElement('button');rm.type='button';rm.textContent='×';rm.setAttribute('aria-label',`Stop ${X.keyName(from)} acting as ${X.keyName(to)}`);rm.onclick=()=>{const m={...X.get().keys};delete m[from];X.set({keys:m});paint();};li.appendChild(rm);ul.appendChild(li);});
  const sel=$('ax-from');if(!sel.options.length)GAMEKEYS.forEach(c=>{const o=document.createElement('option');o.value=c;o.textContent=X.keyName(c);sel.appendChild(o);});
  preview();}
 // preview strip: six game colours through the same canvas filter the games get
 function preview(){const c=$('ax-prev');if(!c)return;const x=c.getContext('2d'),cols=['#e8382f','#2fb34a','#2f6fe8','#f5d02a','#f58a1f','#9b3fd6'];const w=c.width/cols.length;
  cols.forEach((col,i)=>{x.fillStyle=col;x.fillRect(i*w,0,w,c.height);x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.arc(i*w+w/2,c.height/2,14,0,7);x.fill();x.fillStyle=col;x.beginPath();x.arc(i*w+w/2,c.height/2,9,0,7);x.fill();});}
 let listening=false;
 function listen(){if(listening)return;listening=true;const b=$('ax-listen');b.classList.add('listening');b.textContent='Press the new key…';$('ax-msg').textContent='Press the key you want to use instead of '+X.keyName($('ax-from').value)+'. Esc cancels.';
  document.documentElement.setAttribute('data-pxa-listen','');
  const on=e=>{e.preventDefault();e.stopImmediatePropagation();removeEventListener('keydown',on,true);listening=false;document.documentElement.removeAttribute('data-pxa-listen');b.classList.remove('listening');b.textContent='Press a new key';
   const to=$('ax-from').value;if(e.code==='Escape'&&to!=='Escape'){$('ax-msg').textContent='Cancelled.';return;}
   if(e.code===to){$('ax-msg').textContent='That is already the same key.';return;}
   const m={...X.get().keys};m[e.code]=to;X.set({keys:m});$('ax-msg').textContent=`${X.keyName(e.code)} now also acts as ${X.keyName(to)} in every game.`;paint();};
  addEventListener('keydown',on,true);}
 $('ax-listen').onclick=listen;
 $('ax-buzz').onchange=()=>{X.set({buzz:$('ax-buzz').checked});};
 $('ax-rtest').onclick=()=>{const R=window.PXRumble;const did=R&&R.pulse(.9,.6,350,true);$('ax-rmsg').textContent=did?'Felt that?':R&&R.pads?'Your pad does not support rumble in this browser.':'Connect a controller and press any button on it first.';};
 $('ax-calm').onchange=()=>{X.set({calm:$('ax-calm').checked});};
 $('ax-reset').onclick=()=>{X.reset();$('ax-msg').textContent='Back to the normal settings.';paint();};
 $('ax-close').onclick=()=>$('access').close();
 const open=()=>{paint();const d=$('access');if(d.showModal&&!d.open)d.showModal();else d.setAttribute('open','');};
 const btn=$('accessBtn');if(btn)btn.onclick=open;
 document.querySelectorAll('[data-open-access]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();open();}));
 window.PXAccessUI={open,paint};
})();
