/* PIXEL ARCADE · Hub navigation: the "Play now" call to action in the intro, the launch curtain into a 3D world,
   small toasts, the phone dock (Home, Browse, Search, Random, Saved) and gamepad browsing of the library
   (D-pad or stick to move, A to choose, B to go back, Y to favourite, LB/RB to change shelf, Start to search).
   Everything waits for js/lobby.js (A.shelf) and does nothing while a game is running. */
(function(){
'use strict';
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),RM=matchMedia('(prefers-reduced-motion: reduce)');
const A=()=>window.A,hubOn=()=>{const a=A();return!(a&&a._e&&a._e.state&&a._e.state!=='hub');};
const hub=(window.A=window.A||{}).hub={};

/* toasts: one line, bottom centre, gone after two seconds */
let tT=0;hub.toast=t=>{const el=$('htoast');if(!el)return;el.textContent=t;el.hidden=false;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>{el.classList.remove('on');setTimeout(()=>{el.hidden=true;},300);},2200);};

/* the launch curtain: the world's poster grows out of what you clicked, then the page goes */
hub.warp=(w,from)=>{
 const el=$('warp');if(!el){location.href=w.href;return;}
 const r=from&&from.getBoundingClientRect&&from.getBoundingClientRect(),ok=r&&r.width&&r.bottom>0&&r.top<innerHeight;
 el.style.setProperty('--ox',(ok?r.left+r.width/2:innerWidth/2)+'px');el.style.setProperty('--oy',(ok?r.top+r.height/2:innerHeight/2)+'px');
 el.style.setProperty('--img',w.img?'url("'+String(w.img).replace(/["\\]/g,'')+'")':'none');
 $('warpname').textContent=w.name||'';el.hidden=false;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');
 setTimeout(()=>{location.href=w.href;},RM.matches?0:460);};
// coming back with the browser's back button restores the page from cache: lift the curtain
addEventListener('pageshow',()=>{const el=$('warp');if(el){el.hidden=true;el.classList.remove('on');}});
// the Big box worlds posters are plain links; give them the same curtain (new-tab clicks stay untouched)
document.addEventListener('click',e=>{
 const a=e.target.closest&&e.target.closest('a.fc[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 const href=a.getAttribute('href');if(!href||/^(https?:)?\/\//.test(href))return;
 const m=/url\((['"]?)([^'")]+)\1\)/.exec(a.getAttribute('style')||'');const nm=a.querySelector('b');
 e.preventDefault();if(window.A&&A.played){const g=(A.games||[]).find(x=>x.href===href);if(g)A.played(g.id);}
 hub.warp({name:nm?nm.textContent:'',img:m?m[2]:'',href},a);});

addEventListener('arcade-ready',()=>{
 const S=A().shelf;if(!S)return;

 /* intro call to action: today's pick in one click, or straight to the library */
 const t=S.today(),pb=$('playToday'),tn=$('todayName');
 if(pb&&t){tn.textContent=A()._e.tc(t.name);pb.setAttribute('aria-label','Play now: '+A()._e.tc(t.name)+", today's pick");pb.onclick=()=>S.play(t,pb);}

 /* phone dock */
 const dock=$('dock');
 if(dock){
  dock.addEventListener('click',e=>{const b=e.target.closest('[data-dock]');if(!b)return;const k=b.dataset.dock;
   if(k==='search'){e.preventDefault();const q=$('q');q.focus();q.select();}
   else if(k==='saved'){e.preventDefault();const p=JSON.parse(localStorage.getItem('pxd_favs')||'[]');const r=JSON.parse(localStorage.getItem('pxd_recent')||'[]');
    if(!p.length&&!r.length){hub.toast('Nothing saved yet: open a game and tap Favorite');return;}S.filter(p.length?'FAV':'RECENT');}
   else if(k==='library'){e.preventDefault();$('library').scrollIntoView({block:'start',behavior:RM.matches?'auto':'smooth'});}});
  // which part of the page you are in
  const lib=$('library'),items=[...dock.querySelectorAll('[data-dock]')];let at='';
  const mark=k=>{if(k===at)return;at=k;items.forEach(i=>i.toggleAttribute('aria-current',i.dataset.dock===k));};
  if('IntersectionObserver' in window)new IntersectionObserver(es=>{mark(es[0].isIntersecting?'library':'home');},{rootMargin:'-45% 0px -45% 0px'}).observe(lib);
  mark('home');
 }

 /* gamepad: browse the hub with a controller; the engine reads the pad itself once a game is open */
 let pads=0,raf=0;const held={},rep={};
 const press=(k,on,now)=>{if(!on){held[k]=0;return false;}if(!held[k]){held[k]=now;rep[k]=now+380;return true;}if(now>=rep[k]&&/^(u|d|l|r)$/.test(k)){rep[k]=now+110;return true;}return false;};
 const focusables=root=>[...root.querySelectorAll('button,a[href],select,[tabindex="0"]')].filter(x=>!x.hidden&&!x.closest('[hidden]')&&x.offsetParent&&!x.disabled);
 const key=k=>{const el=document.activeElement;el&&el.dispatchEvent(new KeyboardEvent('keydown',{key:k,code:k,bubbles:true,cancelable:true}));};
 function dir(k){
  const box=$('box'),el=document.activeElement,map={u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight'};
  if(S.lookOpen()){const f=focusables(box),i=f.indexOf(el),n=f[(i+(k==='d'||k==='r'?1:-1)+f.length)%f.length];if(n)n.focus();return;}
  if(el&&el.closest&&el.closest('#grid .spine')){key(map[k]);return;}
  // not on a card yet: start at the first card of the library
  const first=document.querySelector('#grid .spine:not([hidden])');if(first){first.focus({preventScroll:true});first.scrollIntoView({block:'center',behavior:RM.matches?'auto':'smooth'});}
 }
 function poll(){
  raf=0;if(!pads)return;raf=requestAnimationFrame(poll);if(document.hidden||!hubOn())return;
  const gp=[...(navigator.getGamepads?navigator.getGamepads():[])].find(Boolean);if(!gp)return;
  const b=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),ax=i=>gp.axes[i]||0,now=performance.now();
  const st={u:b(12)||ax(1)<-.55,d:b(13)||ax(1)>.55,l:b(14)||ax(0)<-.55,r:b(15)||ax(0)>.55,a:b(0),b:b(1),y:b(3),lb:b(4),rb:b(5),st:b(9)};
  for(const k of ['u','d','l','r'])if(press(k,st[k],now))dir(k);
  if(press('a',st.a,now)){const el=document.activeElement;if(el&&el!==document.body&&el.click)el.click();}
  if(press('b',st.b,now)){if(!(A().closeBoard&&A().closeBoard()))S.closeLook();}
  if(press('y',st.y,now))key('f');
  if(press('lb',st.lb,now))S.chipStep(-1);if(press('rb',st.rb,now))S.chipStep(1);
  if(press('st',st.st,now)){const q=$('q');q.focus();}
 }
 addEventListener('gamepadconnected',()=>{pads++;if(!raf)raf=requestAnimationFrame(poll);if(hubOn())hub.toast('Controller ready: D-pad to browse, A to choose, B to go back');});
 addEventListener('gamepaddisconnected',()=>{pads=Math.max(0,pads-1);});
});
})();
