/* PHOTO MODE for every 3D world (imported once by js/fx3d.js, so each world that uses cinematic() gets it).
   F4 or the camera button: the world freezes (game clock, timers on performance.now, sound), the HUD hides and a free
   camera takes over. WASD/arrows move, drag to look, wheel or pinch to zoom, Q/E down/up, Shift faster, Alt slower.
   Filters, exposure, field of view, tilt, vignette, letterbox, rule-of-thirds grid and an arcade stamp.
   Space/Enter or the shutter takes a picture: it is saved to the album (js/album.js, IndexedDB) and can be downloaded.
   Pad: left stick move, right stick look, LT/RT down/up, LB/RB filter, A shutter, B exit.
   How the freeze works: requestAnimationFrame and performance.now are wrapped here before the game's own module code
   runs. While frozen, the game's frame callbacks are held and performance.now stands still; on exit the held callbacks
   run with time shifted by the frozen span, so games see one ordinary frame and no time passed.
   Test hook: window.PXPhoto {open(), close(), shoot() -> Promise<Blob>, get active, state, filters, setFilter(i), move(dx,dy,dz), look(dyaw,dpitch)} */
import * as THREE from '../vendor/three.module.min.js';
import './album.js';

const W=window;
if(!W.__pxPhoto){W.__pxPhoto=true;init();}

function init(){
 /* ---------- time + frame freeze ---------- */
 const rAF=W.requestAnimationFrame.bind(W),cAF=W.cancelAnimationFrame.bind(W);
 const realNow=performance.now.bind(performance);
 let frozen=false,frozenAt=0,paused=0,held=new Map(),heldId=-1,frameMark=false;
 W.requestAnimationFrame=function(cb){
  if(frozen){const id=heldId--;held.set(id,cb);return id;}
  return rAF(t=>{frameMark=true;cb(t-paused);});};
 W.cancelAnimationFrame=function(id){if(id<0)held.delete(id);else cAF(id);};
 try{performance.now=()=>frozen?frozenAt-paused:realNow()-paused;}catch(e){}
 const ctxs=new Set();
 for(const k of['AudioContext','webkitAudioContext']){const C=W[k];if(!C)continue;
  const P=class extends C{constructor(...a){super(...a);if(!P.skip)ctxs.add(this);}};try{W[k]=P;}catch(e){}}
 const suspended=[];
 function freeze(){if(frozen)return;frozen=true;frozenAt=realNow();
  for(const c of ctxs)if(c.state==='running'){c.suspend().catch(()=>{});suspended.push(c);}
  document.querySelectorAll('video,audio').forEach(m=>{if(!m.paused){m.pause();m.dataset.pxph='1';}});}
 function thaw(){if(!frozen)return;paused+=realNow()-frozenAt;frozen=false;
  suspended.splice(0).forEach(c=>c.resume().catch(()=>{}));
  document.querySelectorAll('[data-pxph]').forEach(m=>{delete m.dataset.pxph;if(m.play)m.play().catch(()=>{});});
  const cbs=[...held.values()];held.clear();cbs.forEach(cb=>W.requestAnimationFrame(cb));}

 /* ---------- what the game draws: renderer, scene, camera ---------- */
 const cines=[];let lastCine=null,lastPick=null;
 W.__pxRegisterCine=(rec)=>{cines.push(rec);const r0=rec.inst.render;rec.inst.render=(...a)=>{if(frameMark&&!active){lastCine=rec;}return r0(...a);};
  const s0=rec.inst.setSize;rec.inst.setSize=(w,h)=>{rec.w=w;rec.h=h;return s0(w,h);};};
 const R0=THREE.WebGLRenderer.prototype.render;
 THREE.WebGLRenderer.prototype.render=function(scene,camera){
  if(frameMark&&!active&&scene&&scene.isScene&&camera&&camera.isPerspectiveCamera&&!(camera.parent&&camera.parent.isCubeCamera)&&scene.children.length>1){
   lastPick={renderer:this,scene,camera};frameMark=false;}
  return R0.call(this,scene,camera);};

 /* ---------- styles + UI ---------- */
 const css=`
.pxph-btn{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:2147483000;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.28);background:rgba(10,12,20,.45);color:#fff;display:grid;place-items:center;cursor:pointer;opacity:.5;transition:opacity .2s,transform .2s;padding:0;backdrop-filter:blur(6px)}
.pxph-btn:hover,.pxph-btn:focus-visible{opacity:1;transform:translateY(-50%) scale(1.08)}
.pxph-btn svg{width:18px;height:18px}
html.pxph-on .pxph-btn{display:none}
[data-pxph-hide]{visibility:hidden!important}
.pxph{position:fixed;inset:0;z-index:2147483001;pointer-events:none;font:500 13px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#eef1f8}
.pxph *{box-sizing:border-box}
.pxph button,.pxph input{transform:none;clip-path:none;filter:none;text-transform:none;letter-spacing:normal;text-shadow:none;min-width:0;min-height:0;margin:0;width:auto;height:auto;line-height:1.2;box-shadow:none;outline-offset:2px}
.pxph button:focus-visible{outline:2px solid #fff}
.pxph-ov{position:absolute;inset:0;pointer-events:none}
.pxph-vig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.85) 100%);opacity:0}
.pxph-tint{position:absolute;inset:0;mix-blend-mode:soft-light;opacity:0}
.pxph-lb{position:absolute;left:0;right:0;height:0;background:#000;transition:height .35s}
.pxph-lb.t{top:0}.pxph-lb.b{bottom:0}
.pxph-grid{position:absolute;inset:0;opacity:0;transition:opacity .2s;background:
 linear-gradient(90deg,transparent calc(33.33% - .5px),rgba(255,255,255,.45) calc(33.33% - .5px),rgba(255,255,255,.45) calc(33.33% + .5px),transparent calc(33.33% + .5px),transparent calc(66.66% - .5px),rgba(255,255,255,.45) calc(66.66% - .5px),rgba(255,255,255,.45) calc(66.66% + .5px),transparent calc(66.66% + .5px)),
 linear-gradient(0deg,transparent calc(33.33% - .5px),rgba(255,255,255,.45) calc(33.33% - .5px),rgba(255,255,255,.45) calc(33.33% + .5px),transparent calc(33.33% + .5px),transparent calc(66.66% - .5px),rgba(255,255,255,.45) calc(66.66% - .5px),rgba(255,255,255,.45) calc(66.66% + .5px),transparent calc(66.66% + .5px))}
.pxph-stamp{position:absolute;right:22px;bottom:18px;font:800 13px/1 system-ui,sans-serif;letter-spacing:.22em;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.6);opacity:.9}
.pxph-stamp small{display:block;font-weight:600;font-size:10px;letter-spacing:.18em;opacity:.8;margin-top:5px;text-align:right}
.pxph-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
.pxph-flash.go{animation:pxphF .45s ease-out}
@keyframes pxphF{0%{opacity:.85}100%{opacity:0}}
.pxph-panel{position:absolute;top:14px;right:14px;width:292px;max-height:calc(100% - 28px);overflow:auto;pointer-events:auto;padding:14px 14px 12px;border-radius:16px;background:rgba(12,14,22,.78);border:1px solid rgba(255,255,255,.12);box-shadow:0 12px 40px rgba(0,0,0,.45);backdrop-filter:blur(14px) saturate(1.3);transition:transform .3s,opacity .3s}
.pxph.min .pxph-panel{transform:translateX(calc(100% + 20px));opacity:0;pointer-events:none}
.pxph-hd{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.pxph-hd b{font-size:12px;letter-spacing:.24em;font-weight:800}
.pxph-hd span{flex:1;font-size:11px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pxph-x{border:0;background:rgba(255,255,255,.1);color:#fff;border-radius:8px;padding:5px 9px;cursor:pointer;font:600 11px system-ui}
.pxph-x:hover{background:rgba(255,255,255,.2)}
.pxph-k{font-size:10px;letter-spacing:.18em;text-transform:uppercase;opacity:.55;margin:10px 0 6px}
.pxph-fl{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.pxph-fl button{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#fff;border-radius:9px;padding:0 0 5px;cursor:pointer;font:600 10px system-ui;overflow:hidden}
.pxph-fl button i{display:block;height:30px;margin-bottom:4px;background:linear-gradient(135deg,#ffb36b,#5aa9ff 55%,#2b2f45)}
.pxph-fl button.on{border-color:#fff;box-shadow:0 0 0 1px #fff inset}
.pxph-sl{display:grid;grid-template-columns:78px 1fr 34px;align-items:center;gap:8px;margin:5px 0}
.pxph-sl label{font-size:11px;opacity:.8}
.pxph-sl output{font:600 10px ui-monospace,monospace;opacity:.7;text-align:right}
.pxph-sl input{width:100%;accent-color:#fff}
.pxph-tg{display:flex;flex-wrap:wrap;gap:6px}
.pxph-tg button{border:1px solid rgba(255,255,255,.14);background:transparent;color:#fff;border-radius:999px;padding:5px 10px;cursor:pointer;font:600 11px system-ui}
.pxph-tg button[aria-pressed=true]{background:#fff;color:#111}
.pxph-shoot{display:flex;gap:8px;margin-top:12px}
.pxph-shoot .pxph-go{flex:1;border:0;border-radius:12px;padding:11px;background:#fff;color:#0b0d14;font:800 12px system-ui;letter-spacing:.16em;cursor:pointer}
.pxph-shoot .pxph-go:active{transform:scale(.98)}
.pxph-help{font-size:10.5px;opacity:.55;margin-top:10px;line-height:1.5}
.pxph-strip{display:flex;gap:6px;overflow-x:auto;margin-top:8px;min-height:0}
.pxph-strip a{flex:0 0 auto;width:62px;height:40px;border-radius:6px;overflow:hidden;border:1px solid rgba(255,255,255,.2);display:block}
.pxph-strip img{width:100%;height:100%;object-fit:cover;display:block}
.pxph-toast{position:absolute;left:50%;bottom:26px;transform:translate(-50%,20px);opacity:0;transition:.3s;pointer-events:auto;display:flex;gap:10px;align-items:center;padding:8px 8px 8px 14px;border-radius:999px;background:rgba(12,14,22,.85);border:1px solid rgba(255,255,255,.14);font-size:12px}
.pxph-toast.on{opacity:1;transform:translate(-50%,0)}
.pxph-toast button{border:0;border-radius:999px;padding:6px 12px;background:#fff;color:#111;font:700 11px system-ui;cursor:pointer}
.pxph-pad{position:absolute;left:18px;bottom:18px;display:none;grid-template-columns:repeat(3,48px);grid-template-rows:repeat(3,48px);gap:4px;pointer-events:auto}
.pxph-pad button{border:1px solid rgba(255,255,255,.2);background:rgba(12,14,22,.55);color:#fff;border-radius:10px;font:700 15px system-ui;touch-action:none}
.pxph-mini{position:absolute;top:14px;right:14px;pointer-events:auto;display:none}
.pxph.min .pxph-mini{display:block}
@media (pointer:coarse){.pxph-pad{display:grid}.pxph-panel{width:250px}}
@media (max-width:640px){.pxph-panel{top:auto;bottom:10px;right:10px;left:10px;width:auto;max-height:46%}.pxph-pad{bottom:auto;top:14px}}
@media (prefers-reduced-motion:reduce){.pxph-flash.go{animation:none}.pxph-panel,.pxph-toast{transition:none}}
`;
 const FILTERS=[
  {n:'Natural',css:'none'},
  {n:'Vivid',css:'saturate(1.45) contrast(1.08)'},
  {n:'Golden',css:'saturate(1.2) contrast(1.04) brightness(1.04)',tint:'#ffb347',ta:.24},
  {n:'Cool',css:'saturate(1.05) contrast(1.06)',tint:'#3f8cff',ta:.28},
  {n:'Noir',css:'grayscale(1) contrast(1.38) brightness(.96)'},
  {n:'Vintage',css:'sepia(.5) contrast(.9) brightness(1.07) saturate(.9)',tint:'#ffd9a0',ta:.2},
  {n:'Dream',css:'brightness(1.08) saturate(1.25) contrast(.88)',tint:'#ff9ed8',ta:.24},
  {n:'Neon',css:'saturate(1.9) contrast(1.16)',tint:'#a04bff',ta:.26}];
 const SW=['linear-gradient(135deg,#ffb36b,#5aa9ff 55%,#2b2f45)','linear-gradient(135deg,#ff8a3d,#1e90ff 55%,#14162a)','linear-gradient(135deg,#ffcf6b,#e0943a 55%,#4a2f1a)','linear-gradient(135deg,#9fd0ff,#3b6cff 55%,#101a3a)','linear-gradient(135deg,#eee,#777 55%,#111)','linear-gradient(135deg,#f3dfb8,#b99a6b 55%,#4c3b28)','linear-gradient(135deg,#ffd0f0,#b9a2ff 55%,#4a3a6a)','linear-gradient(135deg,#ff4fd8,#6b3bff 55%,#120a2a)'];
 const S={filter:0,fov:0,roll:0,exp:0,vig:.35,lb:false,grid:false,stamp:true,speed:1};
 let active=false,root=null,btn=null,el={},src=null,cam=null,saved=null,yaw=0,pitch=0,keys=new Set(),drag=null,pinch=null,origin=new THREE.Vector3(),hiddenEls=[],game='',title='',padPrev=[],tm=0,raf=0,lastT=0,extraCine=null,touchMove=new THREE.Vector3();

 function gameId(){const p=location.pathname.split('/').filter(Boolean);const i=p.length-1;const last=p[i]||'';return (/\.html?$/.test(last)?p[i-1]:last)||'world';}
 function addStyle(){if(document.getElementById('pxph-css'))return;const s=document.createElement('style');s.id='pxph-css';s.textContent=css;document.head.appendChild(s);}
 const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
 function addButton(){if(btn||!document.body)return;addStyle();btn=document.createElement('button');btn.type='button';btn.className='pxph-btn';btn.title='Photo mode (F4)';btn.setAttribute('aria-label','Photo mode (F4)');btn.innerHTML=ICON;
  btn.addEventListener('click',e=>{e.stopPropagation();open();});document.body.appendChild(btn);}
 // only show the button once the page has drawn a 3D frame
 let btnTries=0;(function waitBtn(){if(lastPick||lastCine){addButton();return;}if(++btnTries<600)rAF(waitBtn);})();

 function build(){addStyle();root=document.createElement('div');root.className='pxph';root.setAttribute('role','dialog');root.setAttribute('aria-label','Photo mode');
  root.innerHTML=`<div class="pxph-ov"><div class="pxph-tint"></div><div class="pxph-vig"></div><div class="pxph-grid"></div><div class="pxph-lb t"></div><div class="pxph-lb b"></div><div class="pxph-stamp">PIXEL ARCADE<small></small></div><div class="pxph-flash"></div></div>
<div class="pxph-panel"><div class="pxph-hd"><b>PHOTO MODE</b><span class="pxph-title"></span><button type="button" class="pxph-x" data-a="min" title="Hide panel (H)">Hide</button><button type="button" class="pxph-x" data-a="close" title="Back to the game (Esc)">Exit</button></div>
<p class="pxph-k">Filter</p><div class="pxph-fl">${FILTERS.map((f,i)=>`<button type="button" data-f="${i}"><i style="background:${SW[i]};filter:${f.css}"></i>${f.n}</button>`).join('')}</div>
<p class="pxph-k">Camera and light</p>
<div class="pxph-sl"><label for="pxph-fov">Zoom</label><input id="pxph-fov" type="range" min="15" max="110" step="1"><output></output></div>
<div class="pxph-sl"><label for="pxph-roll">Tilt</label><input id="pxph-roll" type="range" min="-35" max="35" step="1"><output></output></div>
<div class="pxph-sl"><label for="pxph-exp">Exposure</label><input id="pxph-exp" type="range" min="-1.5" max="1.5" step=".05"><output></output></div>
<div class="pxph-sl"><label for="pxph-vig">Vignette</label><input id="pxph-vig" type="range" min="0" max="1" step=".05"><output></output></div>
<div class="pxph-sl"><label for="pxph-spd">Move speed</label><input id="pxph-spd" type="range" min=".2" max="5" step=".1"><output></output></div>
<p class="pxph-k">Frame</p><div class="pxph-tg"><button type="button" data-t="lb">Letterbox</button><button type="button" data-t="grid">Grid</button><button type="button" data-t="stamp">Arcade stamp</button><button type="button" data-a="reset">Reset camera</button></div>
<div class="pxph-shoot"><button type="button" class="pxph-go" data-a="shoot">TAKE PHOTO</button></div>
<div class="pxph-strip" aria-label="Pictures taken this visit"></div>
<p class="pxph-help">WASD or arrows move · drag to look · wheel zooms · Q and E go down and up · Shift faster · Space takes the photo · H hides this panel · Esc exits. Pictures go to your album on the arcade front page.</p></div>
<button type="button" class="pxph-x pxph-mini" data-a="min">Show panel</button>
<div class="pxph-pad" aria-hidden="true"><span></span><button data-m="f">▲</button><span></span><button data-m="l">◀</button><button data-m="u">⇡</button><button data-m="r">▶</button><span></span><button data-m="b">▼</button><button data-m="d">⇣</button></div>
<div class="pxph-toast" role="status"><span></span><button type="button" data-a="dl">Download</button></div>`;
  document.body.appendChild(root);
  const q=s=>root.querySelector(s);el={vig:q('.pxph-vig'),tint:q('.pxph-tint'),grid:q('.pxph-grid'),lbT:q('.pxph-lb.t'),lbB:q('.pxph-lb.b'),stamp:q('.pxph-stamp'),flash:q('.pxph-flash'),title:q('.pxph-title'),strip:q('.pxph-strip'),toast:q('.pxph-toast'),fov:q('#pxph-fov'),roll:q('#pxph-roll'),exp:q('#pxph-exp'),vigS:q('#pxph-vig'),spd:q('#pxph-spd')};
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.f!==undefined)setFilter(+b.dataset.f);
   else if(b.dataset.t){S[b.dataset.t]=!S[b.dataset.t];sync();}
   else if(b.dataset.a==='close')close();else if(b.dataset.a==='min')root.classList.toggle('min');else if(b.dataset.a==='shoot')shoot();
   else if(b.dataset.a==='reset')resetCam();else if(b.dataset.a==='dl'&&lastShot)W.PXAlbum.download(lastShot);});
  const bind=(inp,k,fmt)=>inp.addEventListener('input',()=>{S[k]=+inp.value;sync();});
  bind(el.fov,'fov');bind(el.roll,'roll');bind(el.exp,'exp');bind(el.vigS,'vig');bind(el.spd,'speed');
  root.querySelectorAll('.pxph-pad button').forEach(b=>{const m=b.dataset.m;const on=v=>e=>{e.preventDefault();const V={f:[0,0,-1],b:[0,0,1],l:[-1,0,0],r:[1,0,0],u:[0,1,0],d:[0,-1,0]}[m];touchMove.set(V[0]*v,V[1]*v,V[2]*v);};
   b.addEventListener('pointerdown',on(1));['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,on(0)));});}

 function setFilter(i){S.filter=(i+FILTERS.length)%FILTERS.length;sync();}
 function sync(){if(!root)return;const f=FILTERS[S.filter];
  src&&(src.renderer.domElement.style.filter=f.css==='none'?'':f.css);
  el.tint.style.background=f.tint||'transparent';el.tint.style.opacity=f.tint?f.ta:0;
  el.vig.style.opacity=S.vig;el.grid.style.opacity=S.grid?1:0;const h=S.lb?lbH():0;el.lbT.style.height=el.lbB.style.height=h+'px';
  el.stamp.style.display=S.stamp?'':'none';
  root.querySelectorAll('.pxph-fl button').forEach((b,i)=>b.classList.toggle('on',i===S.filter));
  root.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',String(!!S[b.dataset.t])));
  el.fov.value=S.fov;el.roll.value=S.roll;el.exp.value=S.exp;el.vigS.value=S.vig;el.spd.value=S.speed;
  const o=root.querySelectorAll('.pxph-sl output');o[0].textContent=Math.round(S.fov)+'°';o[1].textContent=Math.round(S.roll)+'°';o[2].textContent=(S.exp>0?'+':'')+S.exp.toFixed(1);o[3].textContent=Math.round(S.vig*100)+'%';o[4].textContent=S.speed.toFixed(1)+'×';
  if(cam){cam.fov=S.fov;cam.updateProjectionMatrix();}
  if(src&&saved)src.renderer.toneMappingExposure=saved.exposure*Math.pow(2,S.exp);}
 function lbH(){const c=src.renderer.domElement.getBoundingClientRect();const want=c.width/2.39;return Math.max(0,(c.height-want)/2);}

 function pickSource(){
  if(lastCine&&lastCine.camera&&lastCine.camera.isPerspectiveCamera)return{renderer:lastCine.renderer,scene:lastCine.scene,camera:lastCine.camera,cine:lastCine};
  if(lastPick)return{...lastPick,cine:cines.find(c=>c.camera===lastPick.camera)||null};
  return null;}

 function hideHud(canvas){hiddenEls=[];let n=canvas;while(n&&n!==document.body&&n.parentElement){for(const s of n.parentElement.children){if(s!==n&&s!==root&&s!==btn&&!s.hasAttribute('data-pxph-hide')&&!/^(SCRIPT|STYLE|LINK)$/.test(s.tagName)){s.setAttribute('data-pxph-hide','');hiddenEls.push(s);}}n=n.parentElement;}}
 function showHud(){hiddenEls.forEach(s=>s.removeAttribute('data-pxph-hide'));hiddenEls=[];}

 function open(){if(active)return true;src=pickSource();if(!src){toastMsg('Photo mode needs a 3D view');return false;}
  if(!root)build();active=true;freeze();document.documentElement.classList.add('pxph-on');
  try{document.pointerLockElement&&document.exitPointerLock();}catch(e){}
  cam=src.camera;const r=src.renderer;
  saved={parent:cam.parent,pos:cam.position.clone(),quat:cam.quaternion.clone(),scale:cam.scale.clone(),fov:cam.fov,aspect:cam.aspect,zoom:cam.zoom,exposure:r.toneMappingExposure,filter:r.domElement.style.filter,
   kids:cam.children.map(k=>[k,k.visible]),vp:r.getViewport(new THREE.Vector4()),sc:r.getScissor(new THREE.Vector4()),scT:r.getScissorTest(),up:cam.up.clone()};
  cam.updateMatrixWorld(true);const wp=new THREE.Vector3(),wq=new THREE.Quaternion(),ws=new THREE.Vector3();cam.matrixWorld.decompose(wp,wq,ws);
  pos.copy(wp);cam.up.set(0,1,0);
  // first-person weapons and camera-held props are hidden; lights carried by the camera (head lamps, torches) stay on
  const hasLight=o=>{let l=false;o.traverse(x=>{if(x.isLight)l=true;});return l;};cam.children.forEach(k=>{if(!hasLight(k))k.visible=false;});
  const e=new THREE.Euler().setFromQuaternion(wq,'YXZ');yaw=e.y;pitch=e.x;S.roll=0;S.fov=Math.round(saved.fov);S.exp=0;origin.copy(wp);
  hideHud(r.domElement);game=gameId();title=(document.title||game).split(/[·|—-]/)[0].trim();el.title.textContent=title;el.stamp.querySelector('small').textContent=title.toUpperCase();
  root.style.display='';root.classList.remove('min');sync();refreshStrip();lastT=realNow();keys.clear();
  const loop=()=>{if(!active)return;tick();raf=rAF(loop);};raf=rAF(loop);
  setTimeout(()=>{const b=root.querySelector('.pxph-go');b&&b.focus({preventScroll:true});},0);return true;}

 function close(){if(!active)return;active=false;cAF(raf);const r=src.renderer;
  cam.position.copy(saved.pos);cam.quaternion.copy(saved.quat);cam.scale.copy(saved.scale);cam.up.copy(saved.up);cam.fov=saved.fov;cam.aspect=saved.aspect;cam.zoom=saved.zoom;cam.updateProjectionMatrix();
  saved.kids.forEach(([k,v])=>k.visible=v);
  r.toneMappingExposure=saved.exposure;r.domElement.style.filter=saved.filter;r.setViewport(saved.vp);r.setScissor(saved.sc);r.setScissorTest(saved.scT);
  root.style.display='none';showHud();document.documentElement.classList.remove('pxph-on');keys.clear();drag=null;src=null;cam=null;thaw();}

 function resetCam(){if(!saved)return;pos.copy(origin);const e=new THREE.Euler().setFromQuaternion(saved.quat,'YXZ');yaw=e.y;pitch=e.x;S.roll=0;S.fov=Math.round(saved.fov);sync();}

 const v=new THREE.Vector3(),fw=new THREE.Vector3(),rt=new THREE.Vector3(),pos=new THREE.Vector3(),_e=new THREE.Euler(),_q=new THREE.Quaternion(),_m=new THREE.Matrix4(),_pi=new THREE.Matrix4(),_one=new THREE.Vector3(1,1,1);
 // the camera stays where the game parented it (lights and effects may ride on it); its local transform is solved so
 // that its world transform is the photo camera's
 function place(){_e.set(pitch,yaw,THREE.MathUtils.degToRad(S.roll),'YXZ');_q.setFromEuler(_e);_m.compose(pos,_q,_one);
  if(cam.parent){cam.parent.updateMatrixWorld(true);_pi.copy(cam.parent.matrixWorld).invert();_m.premultiply(_pi);}
  _m.decompose(cam.position,cam.quaternion,cam.scale);}
 function tick(){const t=realNow(),dt=Math.min(.05,(t-lastT)/1000);lastT=t;
  const gp=pollPad();
  let mx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+gp.mx+touchMove.x;
  let mz=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+gp.mz+touchMove.z;
  let my=(keys.has('KeyE')?1:0)-(keys.has('KeyQ')?1:0)+gp.my+touchMove.y;
  yaw-=gp.lx*dt*2.2;pitch=Math.max(-1.5,Math.min(1.5,pitch-gp.ly*dt*1.8));
  const sp=6*S.speed*(keys.has('ShiftLeft')||keys.has('ShiftRight')?4:1)*(keys.has('AltLeft')||keys.has('AltRight')?.25:1);
  if(mx||my||mz){fw.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));rt.set(Math.cos(yaw),0,-Math.sin(yaw));
   v.copy(rt).multiplyScalar(mx).addScaledVector(fw,-mz);v.y+=my;pos.addScaledVector(v,sp*dt);
   const off=v.subVectors(pos,origin),lim=150;if(off.length()>lim)pos.copy(origin).addScaledVector(off.normalize(),lim);}
  render();}
 function render(){const r=src.renderer,c=r.domElement;const s=r.getSize(new THREE.Vector2());
  place();cam.aspect=s.x/Math.max(1,s.y);cam.fov=S.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  r.setScissorTest(false);r.setViewport(0,0,s.x,s.y);
  const ci=src.cine;
  if(ci&&(ci.w==null||(Math.abs(ci.w-s.x)<2&&Math.abs(ci.h-s.y)<2)))ci.inst.render();
  else if(ci&&ci.make){if(!extraCine||extraCine.cam!==cam){extraCine={cam,inst:ci.make(cam)};}extraCine.inst.render();}
  else R0.call(r,src.scene,cam);}

 /* ---------- shutter ---------- */
 let lastShot=null;
 async function shoot(){if(!active)return null;const r=src.renderer,c=r.domElement;render();
  const w=c.width,h=c.height,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');const f=FILTERS[S.filter];
  x.filter=f.css;x.drawImage(c,0,0);x.filter='none';
  if(f.tint){x.globalAlpha=f.ta;x.globalCompositeOperation='soft-light';x.fillStyle=f.tint;x.fillRect(0,0,w,h);x.globalAlpha=1;x.globalCompositeOperation='source-over';}
  if(S.vig>0){const g=x.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.hypot(w,h)*.55);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+(.85*S.vig).toFixed(3)+')');x.fillStyle=g;x.fillRect(0,0,w,h);}
  if(S.lb){const bh=Math.max(0,(h-w/2.39)/2);x.fillStyle='#000';x.fillRect(0,0,w,bh);x.fillRect(0,h-bh,w,bh);}
  if(S.stamp){const k=h/720;x.save();x.textAlign='right';x.fillStyle='#fff';x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=8*k;
   x.font=`800 ${Math.round(14*k)}px system-ui,sans-serif`;if('letterSpacing' in x)x.letterSpacing=Math.round(3*k)+'px';x.fillText('PIXEL ARCADE',w-22*k,h-(S.lb?Math.max(0,(h-w/2.39)/2):0)-34*k);
   x.font=`600 ${Math.round(10*k)}px system-ui,sans-serif`;x.globalAlpha=.85;x.fillText(title.toUpperCase(),w-22*k,h-(S.lb?Math.max(0,(h-w/2.39)/2):0)-17*k);x.restore();}
  el.flash.classList.remove('go');void el.flash.offsetWidth;el.flash.classList.add('go');click();
  const blob=await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.92));if(!blob)return null;
  const meta={game,title,w,h,filter:f.n};let id=null;try{id=await W.PXAlbum.add(blob,meta);}catch(e){}
  lastShot={id,t:Date.now(),blob,...meta};shots.unshift(lastShot);refreshStrip();
  toastMsg(id!=null?'Saved to your album':'Photo ready (album storage is off)',true);return blob;}
 const shots=[];
 function refreshStrip(){if(!el.strip)return;el.strip.innerHTML='';shots.slice(0,12).forEach(s=>{const a=document.createElement('a');a.href='#';a.title='Download';const i=new Image();i.alt='';i.src=s.url||(s.url=URL.createObjectURL(s.blob));a.appendChild(i);a.onclick=e=>{e.preventDefault();W.PXAlbum.download(s);};el.strip.appendChild(a);});}
 function toastMsg(m,dl){if(!root){build();root.style.display='none';}
  const t=el.toast;t.querySelector('span').textContent=m;t.querySelector('button').style.display=dl?'':'none';
  if(!active){root.style.display='';root.querySelector('.pxph-panel').style.display='none';}
  t.classList.add('on');clearTimeout(tm);tm=setTimeout(()=>{t.classList.remove('on');if(!active){root.style.display='none';root.querySelector('.pxph-panel').style.display='';}},2600);}
 let actx=null;function click(){try{if(!actx){P_skip(true);actx=new (W.AudioContext||W.webkitAudioContext)();P_skip(false);}const t=actx.currentTime,o=actx.createBufferSource(),n=actx.sampleRate*.06,b=actx.createBuffer(1,n,actx.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3)*(i<n*.25?1:.5);o.buffer=b;const g=actx.createGain();g.gain.value=.35;o.connect(g).connect(actx.destination);o.start(t);}catch(e){}}
 function P_skip(on){for(const k of['AudioContext','webkitAudioContext'])if(W[k])W[k].skip=on;}

 /* ---------- gamepad ---------- */
 function pollPad(){const out={mx:0,mz:0,my:0,lx:0,ly:0};let p=null;try{p=[...(navigator.getGamepads?navigator.getGamepads():[])].find(g=>g&&g.connected);}catch(e){}
  if(!p)return out;const dz=a=>Math.abs(a)<.15?0:a;const ax=p.axes,bt=p.buttons.map(b=>b&&(b.pressed||b.value>.4));
  out.mx=dz(ax[0]||0);out.mz=dz(ax[1]||0);out.lx=dz(ax[2]||0);out.ly=dz(ax[3]||0);out.my=(p.buttons[7]?p.buttons[7].value:0)-(p.buttons[6]?p.buttons[6].value:0);
  const edge=i=>bt[i]&&!padPrev[i];if(edge(0))shoot();if(edge(1))close();if(edge(4))setFilter(S.filter-1);if(edge(5))setFilter(S.filter+1);if(edge(3))root.classList.toggle('min');padPrev=bt;return out;}

 /* ---------- input: our listeners go first (capture on window) and swallow game input while active ---------- */
 const ours=e=>root&&e.target&&e.target.nodeType===1&&root.contains(e.target);
 W.addEventListener('keydown',e=>{
  if(e.code==='F4'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();active?close():open();return;}
  if(!active)return;
  e.stopImmediatePropagation();
  if(ours(e)&&/^(BUTTON|INPUT)$/.test(e.target.tagName)&&/^(Tab|Enter|NumpadEnter|Space|ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End)$/.test(e.code))return; // panel keyboard use
  e.preventDefault();
  if(e.code==='Escape'){close();return;}
  if(e.repeat)return;
  if(e.code==='Space'||e.code==='Enter'||e.code==='NumpadEnter'){shoot();return;}
  if(e.code==='KeyH'){root.classList.toggle('min');return;}
  if(e.code==='BracketLeft'||e.code==='KeyZ'){setFilter(S.filter-1);return;}if(e.code==='BracketRight'||e.code==='KeyX'){setFilter(S.filter+1);return;}
  keys.add(e.code);},true);
 W.addEventListener('keyup',e=>{if(!active)return;keys.delete(e.code);if(!ours(e)){e.stopImmediatePropagation();}},true);
 W.addEventListener('blur',()=>keys.clear());
 const swallow=e=>{if(active&&!ours(e))e.stopImmediatePropagation();};
 for(const t of['mousedown','mouseup','click','dblclick','contextmenu','pointerup','touchstart','touchend','touchmove','mousemove'])W.addEventListener(t,e=>{swallow(e);if(active&&!ours(e)&&(t==='contextmenu'))e.preventDefault();},{capture:true,passive:false});
 W.addEventListener('pointerdown',e=>{if(!active||ours(e))return;e.stopImmediatePropagation();drag={x:e.clientX,y:e.clientY,id:e.pointerId};
  if(e.pointerType==='touch'){pinch=pinch||new Map();pinch.set(e.pointerId,{x:e.clientX,y:e.clientY});}},true);
 W.addEventListener('pointermove',e=>{if(!active||ours(e))return;e.stopImmediatePropagation();
  if(pinch&&pinch.size===2&&pinch.has(e.pointerId)){const pts=[...pinch.values()];const d0=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);pinch.set(e.pointerId,{x:e.clientX,y:e.clientY});const q=[...pinch.values()];const d1=Math.hypot(q[0].x-q[1].x,q[0].y-q[1].y);
   if(d0>0){S.fov=Math.max(15,Math.min(110,S.fov*d0/d1));sync();}return;}
  if(!drag||drag.id!==e.pointerId)return;const s=.0042*(S.fov/60);yaw-=(e.clientX-drag.x)*s;pitch=Math.max(-1.5,Math.min(1.5,pitch-(e.clientY-drag.y)*s));drag.x=e.clientX;drag.y=e.clientY;},true);
 const up=e=>{if(pinch){pinch.delete(e.pointerId);if(!pinch.size)pinch=null;}if(drag&&drag.id===e.pointerId)drag=null;};
 W.addEventListener('pointerup',up,true);W.addEventListener('pointercancel',up,true);
 W.addEventListener('wheel',e=>{if(!active||ours(e))return;e.stopImmediatePropagation();e.preventDefault();S.fov=Math.max(15,Math.min(110,S.fov*Math.exp(e.deltaY*.001)));sync();},{capture:true,passive:false});
 W.addEventListener('resize',()=>{if(active)sync();});

 W.PXPhoto={open,close,shoot,setFilter,get active(){return active;},get state(){return{...S,frozen,camera:cam&&pos.toArray(),yaw,pitch,title,game};},filters:FILTERS.map(f=>f.n),
  move(dx=0,dy=0,dz=0){if(cam){pos.add(new THREE.Vector3(dx,dy,dz));render();}},look(dy=0,dp=0){yaw+=dy;pitch+=dp;if(active)render();},get source(){return src;}};
}
