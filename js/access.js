/* Accessibility pack, applied on every page of the arcade (the hub loads it as a classic script in <head>; the 3D worlds
   import it through js/fx3d.js). Settings live in localStorage pxd_access (so they travel in save backups):
     cvd   'off' | 'deutan' | 'protan' | 'tritan' | 'grey' | 'contrast'  colour help on every game canvas
           (deutan/protan/tritan: daltonize filters that move the colours a colour-blind eye confuses onto ones it can tell
           apart; grey: high-contrast greyscale; contrast: stronger colours and contrast)
     calm  true = less flashing and shaking: the page reports prefers-reduced-motion to every game, the 3D post effects
           drop film grain, colour fringing and lens streaks and soften bloom, and page animations stop
     text  1 | 1.15 | 1.3   bigger text on the arcade pages and the 3D world HUDs
     rumble 0 | 1 | 1.6 controller rumble strength, buzz phone vibration (js/rumble.js reads these)
     keys  {fromCode: toCode}  key remapping: pressing fromCode acts as toCode in every game (keyboard events are
           re-sent with the new key; typing in text boxes is never remapped)
   window.PXAccess {get(), set(patch), reset(), keyName(code), keyFor(code)} and the event 'pxaccess' on window. */
(function(){
 if(window.PXAccess)return;
 const KEY='pxd_access',DEF={cvd:'off',calm:false,text:1,keys:{},rumble:1,buzz:false};
 let S=load();
 function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');return{...DEF,...o,keys:{...(o.keys||{})}};}catch(e){return{...DEF,keys:{}};}}
 function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
 const html=document.documentElement;

 /* ---------- colour vision filters ---------- */
 // Machado et al. 2009 simulation matrices (severity 1, linear RGB) and Fidaner error-shift daltonization: M = I + E(I - S)
 const SIM={protan:[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],
  deutan:[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.01182,.04294,.968881]],
  tritan:[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.3039]]};
 const SHIFT={protan:[[0,0,0],[.7,1,0],[.7,0,1]],deutan:[[0,0,0],[.7,1,0],[.7,0,1]],tritan:[[1,0,.7],[0,1,.7],[0,0,0]]};
 function dalton(t){const s=SIM[t],e=SHIFT[t],m=[[0,0,0],[0,0,0],[0,0,0]];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){let v=0;for(let k=0;k<3;k++)v+=e[i][k]*((k===j?1:0)-s[k][j]);m[i][j]=(i===j?1:0)+v;}
  return m.map(r=>r.map(v=>v.toFixed(4)).join(' ')+' 0 0').join(' ')+' 0 0 0 1 0';}
 function svg(){let el=document.getElementById('pxa-svg');if(el||!document.body)return el;
  el=document.createElementNS('http://www.w3.org/2000/svg','svg');el.id='pxa-svg';el.setAttribute('aria-hidden','true');el.setAttribute('width','0');el.setAttribute('height','0');el.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  el.innerHTML=['protan','deutan','tritan'].map(t=>`<filter id="pxa-${t}" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="${dalton(t)}"/></filter>`).join('');
  document.body.appendChild(el);return el;}
 const CVDF={protan:'url(#pxa-protan)',deutan:'url(#pxa-deutan)',tritan:'url(#pxa-tritan)',grey:'grayscale(1) contrast(1.22)',contrast:'contrast(1.22) saturate(1.35)'};
 // !important: game canvases set their own filters; the hub's bloom overlay keeps its blur
 const CVDCSS=Object.entries(CVDF).map(([k,f])=>`html[data-pxa-cvd=${k}] canvas:not(#bloom){filter:${f}!important}html[data-pxa-cvd=${k}] #bloom{filter:${f} blur(10px)!important}`).join('\n');
 const CSS=`
${CVDCSS}
html[data-pxa-calm] *,html[data-pxa-calm] *::before,html[data-pxa-calm] *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}
html[data-pxa-text]{--pxa-text:1}
`;
 function style(){if(document.getElementById('pxa-css'))return;const s=document.createElement('style');s.id='pxa-css';s.textContent=CSS;(document.head||html).appendChild(s);}

 /* ---------- calm: report reduced motion to everything that asks ---------- */
 const mm=window.matchMedia&&window.matchMedia.bind(window);
 if(mm){window.matchMedia=function(q){const r=mm(q);if(S.calm&&/prefers-reduced-motion\s*:\s*reduce/.test(q))return{matches:true,media:r.media,onchange:null,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){},dispatchEvent(){return false;}};return r;};}

 /* ---------- bigger text ---------- */
 const isHub=!!document.querySelector('meta[name=pxa-hub]')||/(^|\/)(index\.html)?$/.test(location.pathname)&&!!document.getElementById('you');
 let mo=null;
 function textScale(){const k=+S.text||1;
  if(isHub||document.getElementById('you')){html.style.fontSize=k===1?'':(k*100)+'%';return;}
  // 3D worlds: zoom HUD layers that hold no canvas; wrappers that hold the canvas get their other children zoomed
  if(!document.body)return;const z=k===1?'':String(k);
  const hit=el=>{if(el.nodeType!==1||/^(CANVAS|SCRIPT|STYLE|LINK|svg)$/i.test(el.tagName)||el.id==='pxa-svg'||/pxph/.test(el.className||''))return;
   if(el.querySelector('canvas')){for(const c of el.children)if(c.tagName!=='CANVAS'&&!c.querySelector('canvas'))c.style.zoom=z;}else el.style.zoom=z;};
  for(const el of document.body.children)hit(el);
  if(!mo&&k!==1&&window.MutationObserver){mo=new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.parentElement===document.body)hit(n);});mo.observe(document.body,{childList:true});}}

 /* ---------- key remapping ---------- */
 const NAMES={Space:'Space',Enter:'Enter',Escape:'Esc',Tab:'Tab',Backspace:'Backspace',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Left Alt',AltRight:'Right Alt',ArrowUp:'Up arrow',ArrowDown:'Down arrow',ArrowLeft:'Left arrow',ArrowRight:'Right arrow',CapsLock:'Caps Lock',Slash:'/',Period:'.',Comma:',',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\',Minus:'-',Equal:'=',Backquote:'`'};
 function keyName(c){if(!c)return'';if(NAMES[c])return NAMES[c];if(/^Key[A-Z]$/.test(c))return c.slice(3);if(/^Digit\d$/.test(c))return c.slice(5);if(/^Numpad/.test(c))return'Num '+c.slice(6);return c;}
 const KEYV={Space:' ',ShiftLeft:'Shift',ShiftRight:'Shift',ControlLeft:'Control',ControlRight:'Control',AltLeft:'Alt',AltRight:'Alt',MetaLeft:'Meta',MetaRight:'Meta',Slash:'/',Period:'.',Comma:',',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\',Minus:'-',Equal:'=',Backquote:'`'};
 const KC={Space:32,Enter:13,Escape:27,Tab:9,Backspace:8,ShiftLeft:16,ShiftRight:16,ControlLeft:17,ControlRight:17,AltLeft:18,AltRight:18,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40};
 function keyFor(c){if(KEYV[c])return KEYV[c];if(/^Key[A-Z]$/.test(c))return c.slice(3).toLowerCase();if(/^Digit\d$/.test(c))return c.slice(5);return c;}
 function kc(c){if(KC[c])return KC[c];if(/^Key[A-Z]$/.test(c))return c.charCodeAt(3);if(/^Digit\d$/.test(c))return 48+ +c[5];return 0;}
 const typing=t=>t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&!/^(range|checkbox|radio|button)$/.test(t.type||''));
 function remap(e){if(!e.isTrusted||!S.keys)return;const to=S.keys[e.code];if(!to||to===e.code||typing(e.target)||document.documentElement.hasAttribute('data-pxa-listen'))return;
  e.stopImmediatePropagation();e.preventDefault();
  const ev=new KeyboardEvent(e.type,{code:to,key:keyFor(to),location:/Right$/.test(to)?2:/Left$/.test(to)&&/Shift|Control|Alt|Meta/.test(to)?1:0,repeat:e.repeat,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey,metaKey:e.metaKey,bubbles:true,cancelable:true,composed:true});
  const k=kc(to);if(k){try{Object.defineProperty(ev,'keyCode',{get:()=>k});Object.defineProperty(ev,'which',{get:()=>k});}catch(_){}}
  (e.target||window).dispatchEvent(ev);}
 window.addEventListener('keydown',remap,true);window.addEventListener('keyup',remap,true);

 /* ---------- apply ---------- */
 function apply(){style();
  if(S.cvd&&S.cvd!=='off'){html.setAttribute('data-pxa-cvd',S.cvd);svg();}else html.removeAttribute('data-pxa-cvd');
  if(S.calm)html.setAttribute('data-pxa-calm','');else html.removeAttribute('data-pxa-calm');
  if(window.A&&window.A._e!==undefined){try{window.A.rm=S.calm||!!(mm&&mm('(prefers-reduced-motion: reduce)').matches);}catch(e){}}
  textScale();
  try{window.dispatchEvent(new CustomEvent('pxaccess',{detail:get()}));}catch(e){}}
 function get(){return{...S,keys:{...S.keys}};}
 function set(p){S={...S,...p,keys:{...(p.keys||S.keys)}};save();apply();}
 function reset(){S={...DEF,keys:{}};save();apply();}
 window.PXAccess={get,set,reset,keyName,keyFor,apply};
 // prize counter looks (js/prizes.js) go on before first paint, so the shelf and cabinet never flash the old look
 try{const z=JSON.parse(localStorage.getItem('pxd_prizes')||'null');if(z){if(z.cab)html.dataset.pxpCab=z.cab;if(z.cart)html.dataset.pxpCart=z.cart;if(z.theme)html.dataset.pxpTheme=z.theme;}}catch(e){}
 style();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();
 addEventListener('load',()=>{if(S.cvd!=='off')svg();if(window.A)apply();});
 addEventListener('storage',e=>{if(e.key===KEY){S=load();apply();}});
})();
