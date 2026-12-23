/* Prize counter (hub #you): spend the tokens every game pays out on cabinet skins (the frame around the game screen),
   cartridge colours (every cartridge on the shelf) and hub themes (the arcade's accent colour).
   Tokens spent are counted separately (pxd_prizes.spent), so your player level, which grows with every token ever
   earned, never drops. pxd_prizes = {spent, own:[ids], cab, cart, theme}; travels in save backups.
   The look is applied as html[data-pxp-cab|cart|theme] attributes, styled in style.css; js/prizes.js applies them as
   soon as it loads, so the shelf and game screen never flash the old look. */
(function(){
 const A=window.A;if(!A)return;
 const KEY='pxd_prizes',html=document.documentElement;
 const P=[
  // cabinets: the frame around the game screen
  {id:'midnight',k:'cab',n:'Midnight',d:'The original black bezel.',c:0},
  {id:'wood',k:'cab',n:'Woodgrain',d:'Walnut veneer from a 1979 upright.',c:150},
  {id:'carbon',k:'cab',n:'Carbon fibre',d:'Woven, lacquered, fast.',c:250},
  {id:'chrome',k:'cab',n:'Chrome',d:'Polished trim that catches the light.',c:300},
  {id:'candy',k:'cab',n:'Candy stripe',d:'Seaside pier cabinet.',c:350},
  {id:'neon',k:'cab',n:'Neon tube',d:'A glowing pink tube all the way round.',c:450},
  {id:'gold',k:'cab',n:'Gold leaf',d:'For champions only.',c:800},
  // cartridges: every shell on the shelf
  {id:'original',k:'cart',n:'Original',d:'Each game its own colour.',c:0},
  {id:'arctic',k:'cart',n:'Arctic white',d:'Clean white shells.',c:120},
  {id:'jet',k:'cart',n:'Jet black',d:'Gloss black shells.',c:120},
  {id:'atomic',k:'cart',n:'Atomic purple',d:'See-through purple plastic.',c:250},
  {id:'glow',k:'cart',n:'Glow in the dark',d:'Pale green that glows.',c:300},
  {id:'rainbow',k:'cart',n:'Rainbow run',d:'A spectrum along every shelf.',c:400},
  {id:'goldcart',k:'cart',n:'Gold edition',d:'Like the famous gold cartridge.',c:700},
  // hub themes: the accent colour
  {id:'sunset',k:'theme',n:'Sunset',d:'Signal orange.',c:0,col:'#ff4d00'},
  {id:'mint',k:'theme',n:'Mint',d:'Cool green accents.',c:100,col:'#14d39a'},
  {id:'laser',k:'theme',n:'Laser blue',d:'Electric blue accents.',c:100,col:'#2f7bff'},
  {id:'bubble',k:'theme',n:'Bubblegum',d:'Hot pink accents.',c:150,col:'#ff3d8b'},
  {id:'violet',k:'theme',n:'Ultraviolet',d:'Purple accents.',c:150,col:'#8b5cff'},
  {id:'brass',k:'theme',n:'Brass',d:'Warm gold accents.',c:250,col:'#e0a92a'}];
 const DEF={spent:0,own:['midnight','original','sunset'],cab:'midnight',cart:'original',theme:'sunset'};
 function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');const s={...DEF,...o};s.own=[...new Set([...DEF.own,...(Array.isArray(o.own)?o.own:[])])].filter(id=>P.some(p=>p.id===id));s.spent=Math.max(0,Math.floor(+s.spent||0));
  for(const k of['cab','cart','theme'])if(!s.own.includes(s[k])||!P.some(p=>p.id===s[k]&&p.k===k))s[k]=DEF[k];return s;}catch(e){return{...DEF,own:[...DEF.own]};}}
 let S=load();
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
 const earned=()=>{try{return Math.max(0,Math.floor(A.profile.tokens||0));}catch(e){return 0;}};
 const balance=()=>Math.max(0,earned()-S.spent);
 function apply(){html.dataset.pxpCab=S.cab;html.dataset.pxpCart=S.cart;html.dataset.pxpTheme=S.theme;}
 apply();
 function buy(id){const p=P.find(x=>x.id===id);if(!p)return{ok:false,why:'No such prize.'};
  if(S.own.includes(id)){S[p.k]=id;save();apply();return{ok:true,equip:true};}
  if(balance()<p.c)return{ok:false,why:`You need ${p.c-balance()} more tokens.`};
  S.spent+=p.c;S.own.push(id);S[p.k]=id;save();apply();return{ok:true,bought:true};}

 /* ---------- card ---------- */
 const $=id=>document.getElementById(id);let tab='cab';
 const SW={cab:p=>`<span class="pz-cab pz-cab-${p.id}"><i></i></span>`,cart:p=>`<span class="pz-cart pz-cart-${p.id}"><i></i><i></i><i></i></span>`,theme:p=>`<span class="pz-theme" style="--pc:${p.col}"><i></i></span>`};
 function paint(){const box=$('pz-grid');if(!box)return;$('pz-bal').textContent=balance().toLocaleString();$('pz-earned').textContent=earned().toLocaleString();
  document.querySelectorAll('#pz-tabs button').forEach(b=>{const on=b.dataset.k===tab;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;});
  box.innerHTML='';for(const p of P.filter(x=>x.k===tab)){const own=S.own.includes(p.id),on=S[p.k]===p.id,can=balance()>=p.c;
   const li=document.createElement('li');li.className='pz'+(on?' on':'')+(own?' own':'')+(!own&&!can?' locked':'');
   li.innerHTML=`${SW[p.k](p)}<b></b><small></small><button type="button" class="btn"></button>`;li.querySelector('b').textContent=p.n;li.querySelector('small').textContent=p.d;
   const bt=li.querySelector('button');bt.textContent=on?'In use':own?'Use':p.c===0?'Use':`${p.c} tokens`;bt.disabled=on||(!own&&!can);
   bt.setAttribute('aria-label',on?`${p.n}, in use`:own?`Use ${p.n}`:`Buy ${p.n} for ${p.c} tokens`);
   if(!own&&!can)bt.title=`You need ${p.c-balance()} more tokens`;
   bt.onclick=()=>{const r=buy(p.id);$('pz-msg').textContent=r.ok?(r.bought?`${p.n} is yours. ${balance().toLocaleString()} tokens left.`:`${p.n} is on.`):r.why;if(r.bought){li.classList.add('ding');}paint();};
   box.appendChild(li);}}
 function wire(){if(!$('pz-grid'))return;
  $('pz-tabs').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;tab=b.dataset.k;paint();});
  $('pz-tabs').addEventListener('keydown',e=>{const ks=['cab','cart','theme'];let i=ks.indexOf(tab);if(e.key==='ArrowRight')i=(i+1)%3;else if(e.key==='ArrowLeft')i=(i+2)%3;else return;e.preventDefault();tab=ks[i];paint();$('pz-tabs').querySelector(`[data-k=${tab}]`).focus();});
  paint();addEventListener('pageshow',paint);document.addEventListener('visibilitychange',()=>{if(!document.hidden){S=load();apply();paint();}});
  // tokens change when a game ends: refresh when the lobby comes back
  const t0=A.close;if(typeof t0==='function')A.close=function(...a){const r=t0.apply(this,a);setTimeout(paint,50);return r;};}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
 window.PXPrizes={list:P,get state(){return{...S,own:[...S.own],balance:balance(),earned:earned()};},buy,paint,reset(){S={...DEF,own:[...DEF.own]};save();apply();paint();}};
})();
