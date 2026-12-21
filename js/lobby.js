/* PIXEL ARCADE · Lobby: the library (cards or cartridge spines, one shelf per genre), the command bar (chips, sort,
   views), instant search with a results pop-up, the quick look dialog, the "picked for you" rails, favourites,
   recently played, play counts, keyboard navigation and the hub side of the transitions into and out of a game.
   Registers A.lobby, which js/engine/12-hub.js calls once the engine has booted. Shared bits for js/console.js,
   js/hubnav.js and js/spot.js live on A.shelf. */
(function(){
'use strict';
if(typeof document==='undefined'||!window.A)return;
const A=window.A;
const $=id=>document.getElementById(id);
const ls=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}},lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const RM=matchMedia('(prefers-reduced-motion: reduce)'),FINE=matchMedia('(hover: hover) and (pointer: fine)');
const fmt=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0');
const REPO='https://github.com/Normansrule/pixel-arcade/blob/main/';
const BL={SPORTS:'Courts, pitches, lanes and slopes.',CLASSICS:'The golden age, rebuilt from scratch.',VERSUS:'Grab a friend or fight the machine.','RETRO 3D':'Polygon worlds with fog, shadows and speed.',BOARD:'Real search behind every CPU move.',PUZZLE:'Think, then think faster.',ACTION:'Shooters, brawlers and a fighting roster.',CARDS:'Green felt, proper suits, house rules.',SIM:'Zoos, farms, pets and reefs to look after.',PARTY:'Quick head-to-head rounds. Loud, fast, fair.'};
// game rules are written in engine capitals; the box prints them in sentence case but keeps keys (A, W/S) and acronyms
const KEEP=new Set(['CPU','HP','KO','UFO','AI','WASD','NPC','PVP','XP','MP','HUD','DJ','TV','VS']);
const sentence=t=>(t||'').replace(/[A-Z][A-Z']+/g,w=>KEEP.has(w)?w:w.toLowerCase()).replace(/(^|[.!?]\s+)([a-z])/g,(m,p,c)=>p+c.toUpperCase());
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};

/* artwork: the prerendered thumbnail (docs/thumbs, made by thumbs.py), else the game rendered live, a few per frame */
const Q=[];let pumping=false;
const pump=()=>{if(pumping)return;pumping=true;const run=()=>{if(A._e.state!=='hub'){setTimeout(run,300);return;}const t0=performance.now();while(Q.length&&performance.now()-t0<12)Q.shift()();if(Q.length)requestAnimationFrame(run);else pumping=false;};requestAnimationFrame(run);};
const live=(gm,cv)=>{const scr=$('scr'),sv=A.silent,sc=A.cpu,sf=A.fx;A.silent=true;A.cpu=true;A.fx=[];let ok=true;
 try{const t=gm.make();for(let i=0;i<(gm.warm||45);i++){A.bot({});t.update();if(t.over)break;}A.cls();t.draw();A.flush&&A.flush();const x=cv.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(scr,0,0,cv.width,cv.height);}catch(e){ok=false;}
 A.silent=sv;A.cpu=sc;A.fx=sf;return ok;};
const thumbOf=gm=>gm.img||'docs/thumbs/'+gm.id+'.jpg';
// fills holder with an <img>, swapping to a live-rendered <canvas> when there is no thumbnail; done(ok) reports the result
function art(gm,holder,done){
 const im=new Image();im.alt='';im.decoding='async';im.loading='lazy';im.draggable=false;im.width=320;im.height=240;
 im.onload=()=>{done&&done(true);};
 im.onerror=()=>{const cv=document.createElement('canvas');cv.width=320;cv.height=240;im.replaceWith(cv);Q.push(()=>{const ok=live(gm,cv);done&&done(ok);});pump();};
 holder.appendChild(im);im.src=thumbOf(gm);
}
const modeOf=gm=>gm.href?'3D world, free roam':gm.vs?'Vs CPU or 2 players':'Solo, beat your best';
const capOf=gm=>gm.href||gm.hd?'3D':gm.vs?'VS':'1P';
const bestOf=gm=>{try{const u=A.profile&&A.profile.user;const v=localStorage.getItem('pxd_hs_'+(u?u.toLowerCase()+'_':'')+gm.id);return v===null?null:+v;}catch(e){return null;}};
const playable=()=>A.games.filter(g=>!g.href);
// today's pick: the same canvas game for everyone on a given day, changing at midnight UTC
const today=()=>{const pool=A.games.filter(g=>!g.href&&!g.typing&&!g.low),day=Math.floor(Date.now()/864e5);return pool[hash('day'+day)%pool.length];};
// where the last launch came from: the transition grows out of it, and focus returns to its card afterwards
let launchFrom=null;
const play=(gm,from)=>{if(!gm)return;launchFrom=from||document.activeElement;
 if(gm.href){A.played&&A.played(gm.id);if(A.hub&&A.hub.warp)A.hub.warp({name:gm.name,img:thumbOf(gm),href:gm.href},launchFrom);else location.href=gm.href;}
 else A.open(gm);};
A.shelf={art,live,fmt,play,modeOf,capOf,bestOf,RM,sentence,today,thumbOf};

A.lobby=()=>{
 const E=A._e,tc=E.tc,grid=$('grid'),chips=$('chips'),q=$('q'),box=$('box'),cnt=$('libcount'),sortSel=$('sort'),railsEl=$('rails'),lookbg=$('lookbg');
 if(!grid)return;
 // big box worlds: show the first nine posters, the rest behind a button (all of them without JS)
 {const fg=document.querySelector('.fgrid'),n=fg?fg.children.length:0;if(n>9){
  fg.classList.add('short');const w=document.createElement('div'),bt=document.createElement('button');
  const lbl=()=>bt.textContent=fg.classList.contains('short')?'Show all '+fg.querySelectorAll('.fc:not([href="builder/"])').length+' worlds':'Show fewer worlds';
  w.className='fmore';bt.type='button';bt.className='btn ghost';bt.setAttribute('aria-controls','flag');bt.setAttribute('aria-expanded','false');lbl();
  bt.onclick=()=>{const short=fg.classList.toggle('short');bt.setAttribute('aria-expanded',String(!short));lbl();
   if(short)$('flag').scrollIntoView({block:'start',behavior:RM.matches?'auto':'smooth'});};
  w.append(bt);fg.after(w);}}

 const favs=new Set(ls('pxd_favs',[]));let recent=ls('pxd_recent',[]);const plays=ls('pxd_plays',{});
 let filt='All',sort=ls('pxd_sort','shelf'),sel=null,selEl=null,stopPrev=null,flat=false,lookOpen=false;
 if(![...sortSel.options].some(o=>o.value===sort))sort='shelf';sortSel.value=sort;
 const idx=new Map(A.games.map((g,i)=>[g.id,i])),byGid=new Map(A.games.map(g=>[g.id,g]));
 // "new": the newest canvas packs and the highest-numbered 3D world releases
 const canvas=A.games.filter(g=>!g.href),NEW=new Set(canvas.slice(-24).map(g=>g.id));
 {const vs=A.games.filter(g=>g.href&&g.v).sort((a,b)=>b.v-a.v).slice(0,4);vs.forEach(g=>NEW.add(g.id));}
 // "rebuilt": the 3D worlds of the newest round that rebuilt at least three of them (the same rule as the rail in
 // js/motion.js); they get a chip, and "rebuilt", "r47" or "round 47" finds them in the search
 const REB=(()=>{const per=new Map();A.games.forEach(g=>{if(g.href&&g.v)per.set(+g.v,(per.get(+g.v)||0)+1);});
  const top=[...per].filter(e=>e[1]>=3).reduce((m,e)=>Math.max(m,e[0]),0);return{top,ids:new Set(A.games.filter(g=>g.href&&+g.v===top).map(g=>g.id))};})();
 // "updated": what changed in the latest overhaul round, shown as a badge, a card tag and a line in the game panel
 const UPD={round:46,notes:{
  voxel3d:'CUBEHOLM grows up: villages with villagers who trade for coins, ruined towers and buried vaults with treasure, horses to tame and ride, boats, deer, foxes, owls, bees and turtles, doors, ladders, fences, campfires and bells, carrots, pumpkins, berries and saplings, rain, storms and snow, a summoned night boss, and 18 discoveries to find. Earlier this round: wolves, farming, chests, fishing and bounce pads.',
  pressagain:'Five eras now have three landing sites. Wren has a new face that blinks and looks around, hair and hood that swing, and better jumps and landings; glacier ice, aurora, lava glow, wet decks and Earthrise; coyote time and jump buffering; shore crabs on the pirate ship.',
  rocket3d:'Rebuilt cars (a winged supercar and a fastback GT) and power cores: Pulse, Tether, Ignite and Bulwark, fired with F. Cars no longer get stuck on goal walls, ledges, posts or bumpers, and the camera stays off the roof on ramps.',
  platformbrawl:'All eight brawlers are newly sculpted 3D characters with blinking faces and alternate colours. New last-instant parry and a risky power taunt (T), launch flashes and damage pop-ups, richer stages and smarter CPUs.',
  skatecity:'New night park MIDNIGHT DITCH, graded PERFECT and SKETCHY landings, Boneless, No Comply, Wallplant, grind and manual switches, hidden spray cans, a first-run tutorial, a crowd and ambience per park.',
  striker:'Pick defensive, balanced or attacking tactics (1/2/3), hold E for a curled finesse shot and steer it after the strike, stoppage time, extra time or penalties for draws, team sheets, stat banners, new celebrations and chants. Endless throw-ins fixed.'}};
 A.updates=UPD;
 A.played=id=>{recent=[id].concat(recent.filter(x=>x!==id)).slice(0,12);lsSet('pxd_recent',recent);plays[id]=(plays[id]||0)+1;lsSet('pxd_plays',plays);syncChips();};

 /* shelves: a section per genre, every game a button (card face and spine face share one element) */
 const cats=[...new Set(A.games.map(g=>g.cat))],rows={},byId={},shelfEls=[];
 const frag=document.createDocumentFragment();
 cats.forEach(c=>{
  const sec=document.createElement('section');sec.className='shelf';sec.id='cat-'+c.replace(/\W/g,'');sec.setAttribute('aria-labelledby',sec.id+'-h');
  const n=A.games.filter(g=>g.cat===c).length;
  sec.innerHTML='<header class="sec-head"><h2></h2><span class="cnt"></span><button class="see" type="button"></button><p></p></header><div class="spines" role="group"></div>';
  const see=sec.querySelector('.see');see.textContent='See all '+n;see.setAttribute('aria-label','See all '+n+' '+tc(c)+' games');see.onclick=()=>setFilter(c);
  const h=sec.querySelector('h2');h.id=sec.id+'-h';h.textContent=tc(c);sec.querySelector('.cnt').textContent=n+(n===1?' game':' games');sec.querySelector('p').textContent=BL[c]||'';
  rows[c]=sec.querySelector('.spines');rows[c].setAttribute('aria-labelledby',h.id);frag.appendChild(sec);shelfEls.push(sec);
 });
 const flatBox=document.createElement('div');flatBox.className='spines flatlist';flatBox.setAttribute('role','group');flatBox.setAttribute('aria-label','Results');flatBox.hidden=true;
 const label=(el,gm)=>el.setAttribute('aria-label',el._name+', '+tc(gm.cat)+', '+(gm.href?'3D world':fmt(A.limitOf(gm))+' round')+', '+modeOf(gm)+(favs.has(gm.id)?', favourite':''));
 function paintBest(el,gm){const b=gm.href||gm.vs?null:bestOf(gm),bs=el.querySelector('.bs');bs.textContent=b===null?'':'Best '+b;bs.hidden=b===null;}
 A.games.forEach(gm=>{
  const el=document.createElement('button');el.type='button';el.className='spine'+(gm.href?' world':'');el.dataset.cat=gm.cat;el.dataset.id=gm.id;el.tabIndex=-1;el.setAttribute('aria-haspopup','dialog');
  el._tags=((gm.tags||'')+' '+(gm.how||'')+(REB.ids.has(gm.id)?' rebuilt r'+REB.top+' round '+REB.top:'')).toLowerCase();el._name=tc(gm.name);el._norm=norm(el._name);
  // every cartridge has its own shell colour and label icon (js/carts.js)
  const lk=A.carts?A.carts.look(gm):null;
  el.innerHTML='<span class="art" aria-hidden="true"><span class="qp">Play</span></span><span class="gl" aria-hidden="true"></span><span class="cap"></span><span class="nm"></span><span class="clk"></span><span class="meta"><span class="ct"></span><span class="bs"></span></span>';
  if(lk){el.style.setProperty('--cc',lk.c);el.style.setProperty('--con',lk.on);el.style.setProperty('--cdk',lk.dk);el.querySelector('.gl').innerHTML=lk.icon;el.dataset.icon=lk.k;}
  el.querySelector('.cap').textContent=gm.href?'3D WORLD':capOf(gm);el.querySelector('.nm').textContent=el._name;
  el.querySelector('.clk').textContent=gm.href?'FREE':fmt(A.limitOf(gm));
  el.querySelector('.ct').textContent=tc(gm.cat)+(gm.vs?' · Versus':gm.href?'':' · Solo');
  if(NEW.has(gm.id))el.dataset.new='1';if(UPD.notes[gm.id])el.dataset.upd='1';if(gm.net)el.dataset.net='1';
  paintBest(el,gm);label(el,gm);el.title=el._name;
  el.onclick=e=>{const qp=e.target.closest&&e.target.closest('.qp');if(qp&&e.detail)play(gm,el.querySelector('.art'));else look(gm,el);};
  byId[gm.id]=el;rows[gm.cat].appendChild(el);
 });
 grid.querySelector('.skeleton')?.remove();grid.appendChild(frag);grid.appendChild(flatBox);
 syncFavMarks();
 const containers=()=>[...grid.querySelectorAll('.spines')].filter(c=>!c.hidden&&!c.closest('.shelf[hidden]'));
 const visible=row=>[...row.children].filter(x=>!x.hidden&&!(x._more&&peek));
 /* the front of the library shows two rows per shelf ("See all" opens the rest); the full list is one chip away */
 let peek=false;
 function peekRows(){
  const w=grid.clientWidth||1200,boxes=grid.dataset.view!=='shelf',small=innerWidth<=720;
  const cols=boxes?(small?2:Math.max(1,Math.floor((w+16)/(204+16)))):Math.max(1,Math.floor((w+8)/66)),lim=cols*(boxes&&small?3:2);
  Object.values(rows).forEach(r=>{[...r.children].forEach((el,i)=>{const m=i>=lim;if(el._more!==m){el._more=m;el.classList.toggle('more',m);}});
   const sec=r.parentNode,n=r.children.length;sec.querySelector('.see').hidden=n<=lim;
   // an honest size for the shelf while it is off screen, so the scrollbar doesn't jump
   const rh=boxes?(w/cols)*.75+70:300;sec.style.containIntrinsicSize='auto '+Math.round(120+(peek?Math.min(n,lim):n)/cols*rh)+'px';});
 }
 let rzT=0;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{peekRows();resetStops();},150);});

 /* hover and focus previews: after a short pause the card's art comes alive (one card at a time) */
 let pv=null;
 function stopPv(){if(!pv)return;clearTimeout(pv.t);pv.stop&&pv.stop();pv.cv&&pv.cv.remove();pv.el.classList.remove('live');pv=null;}
 function startPv(el,delay){
  if(pv&&pv.el===el)return;stopPv();
  const gm=byGid.get(el.dataset.id);if(!gm||gm.href||RM.matches||A.gfx==='off'||!grid.querySelector('.boxes'))return;
  pv={el,t:setTimeout(()=>{if(!pv||pv.el!==el||E.state!=='hub')return;const holder=el.querySelector('.art'),cv=document.createElement('canvas');cv.width=320;cv.height=240;cv.className='pv';holder.appendChild(cv);pv.cv=cv;pv.stop=A.preview(gm,cv,30);requestAnimationFrame(()=>el.classList.add('live'));},delay)};
 }
 grid.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const el=e.target.closest('.spine');if(el)startPv(el,320);});
 grid.addEventListener('pointerleave',stopPv);
 grid.addEventListener('pointerout',e=>{const el=e.target.closest('.spine');if(el&&!el.contains(e.relatedTarget)&&pv&&pv.el===el)stopPv();});
 grid.addEventListener('focusin',e=>{const el=e.target.closest('.spine');if(el&&el.matches(':focus-visible'))startPv(el,650);});
 grid.addEventListener('focusout',e=>{if(!grid.contains(e.relatedTarget))stopPv();});

 /* roving focus: one tab stop per shelf; arrows walk the grid by position, so it works in every view and sort */
 function resetStops(){containers().forEach(r=>{const v=visible(r);[...r.children].forEach(x=>{x.tabIndex=-1;});const s=v.find(x=>x===selEl)||v[0];if(s)s.tabIndex=0;});}
 function step(el,key){
  const row=el.parentNode,v=visible(row),i=v.indexOf(el);
  if(key==='ArrowRight')return v[i+1]||nextRow(row,1,el,true);
  if(key==='ArrowLeft')return v[i-1]||nextRow(row,-1,el,true);
  if(key==='Home')return v[0];if(key==='End')return v[v.length-1];
  if(key!=='ArrowDown'&&key!=='ArrowUp')return undefined;
  const dn=key==='ArrowDown',r=el.getBoundingClientRect(),cx=r.left+r.width/2;
  let best=null,bt=Infinity;
  // the nearest row in that direction, then the card in it closest to the same column
  for(const c of v){if(c===el)continue;const cr=c.getBoundingClientRect(),dy=dn?cr.top-r.top:r.top-cr.top;if(dy<r.height*.5)continue;const d=dy*10+Math.abs(cr.left+cr.width/2-cx);if(d<bt){bt=d;best=c;}}
  return best||nextRow(row,dn?1:-1,el,false);
 }
 function nextRow(row,dir,el,edge){
  const cs=containers(),k=cs.indexOf(row),c=cs[k+dir];if(!c)return null;const v=visible(c);if(!v.length)return null;
  if(edge)return dir>0?v[0]:v[v.length-1];
  const cx=el.getBoundingClientRect().left;let best=null,bt=Infinity;
  // first row of the next shelf going down, last row of the previous one going up
  const rows=v.map(x=>x.getBoundingClientRect()),edgeTop=dir>0?Math.min(...rows.map(r=>r.top)):Math.max(...rows.map(r=>r.top));
  v.forEach((x,i)=>{if(Math.abs(rows[i].top-edgeTop)>4)return;const d=Math.abs(rows[i].left-cx);if(d<bt){bt=d;best=x;}});return best;
 }
 function moveTo(el,t){if(!t)return;el.tabIndex=-1;t.tabIndex=0;t.focus({preventScroll:true});t.scrollIntoView({block:'nearest',behavior:RM.matches?'auto':'smooth'});}
 grid.addEventListener('keydown',e=>{
  const el=e.target.closest('.spine');if(!el)return;
  if((e.key==='f'||e.key==='F')&&!e.ctrlKey&&!e.metaKey){e.preventDefault();toggleFav(el.dataset.id);return;}
  if(e.key==='Enter'&&e.shiftKey){e.preventDefault();play(byGid.get(el.dataset.id),el.querySelector('.art'));return;}
  const t=step(el,e.key);if(t===undefined)return;e.preventDefault();moveTo(el,t);
 });

 /* quick look: a big live preview, how to play, controls, difficulty, your best, play */
 const bcv=$('boxcv'),nosig=box.querySelector('.nosig'),bfull=$('boxfull');
 let lvl=ls('pxd_lvl',1);if(![0,1,2].includes(lvl))lvl=1;
 function drawBoxArt(gm){
  const x=bcv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,320,240);nosig.hidden=true;
  const im=new Image();im.onload=()=>{if(sel===gm)x.drawImage(im,0,0,320,240);};
  im.onerror=()=>{if(sel!==gm)return;if(!live(gm,bcv))nosig.hidden=false;};
  im.src=thumbOf(gm);
  if(stopPrev){stopPrev();stopPrev=null;}
  if(!gm.href&&!RM.matches)setTimeout(()=>{if(sel===gm&&lookOpen&&!stopPrev)stopPrev=A.preview(gm,bcv,30);},380);
 }
 const kbd=(k,t)=>'<span><kbd>'+k+'</kbd>'+t+'</span>';
 function controls(gm){
  if(gm.href)return kbd('W A S D','move')+kbd('Mouse','look')+kbd('G','graphics')+kbd('Esc','menu');
  if(gm.typing)return kbd('Letters','type')+kbd('Enter','submit')+kbd('P','pause');
  if(gm.mouse)return kbd('Mouse','aim')+kbd('Click','fire')+kbd('Arrows','move')+kbd('P','pause');
  return kbd('Arrows','move')+kbd('Space','A')+kbd('X','B')+kbd('P','pause')+(matchMedia('(pointer: coarse)').matches?kbd('Touch','on-screen pad'):'');
 }
 function badges(gm){const b=[];if(NEW.has(gm.id))b.push(['new','New']);else if(UPD.notes[gm.id])b.push(['upd','Updated']);if(gm.href)b.push(['w','3D world']);if(gm.vs)b.push(['vs','Versus']);if(gm.net)b.push(['net','Online']);if(gm.hd)b.push(['hd','HD']);if(favs.has(gm.id))b.push(['fav','Favourite']);
  return b.map(([k,t])=>'<i data-b="'+k+'">'+t+'</i>').join('');}
 function more(gm){
  const row=$('boxmore');row.innerHTML='';
  const pool=A.games.filter(g=>g.cat===gm.cat&&g.id!==gm.id&&!!g.href===!!gm.href),h=hash(gm.id);
  const pick=[];for(let k=0;k<pool.length&&pick.length<6;k++){const g=pool[(h+k*7919)%pool.length];if(!pick.includes(g))pick.push(g);}
  pick.forEach(g=>{const b=document.createElement('button');b.type='button';b.className='mini';b.setAttribute('aria-label','Quick look: '+tc(g.name));
   const a=document.createElement('span');a.className='mini-art';art(g,a);const n=document.createElement('b');n.textContent=tc(g.name);
   b.append(a,n);b.onclick=()=>{look(g,null,true);};row.appendChild(b);});
  row.parentNode.hidden=!pick.length;
 }
 function syncLvl(){box.querySelectorAll('[data-lvl]').forEach(b=>{const on=+b.dataset.lvl===lvl;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1;});}
 box.querySelectorAll('[data-lvl]').forEach(b=>{b.onclick=()=>{lvl=+b.dataset.lvl;lsSet('pxd_lvl',lvl);syncLvl();};});
 $('boxlvl').addEventListener('keydown',e=>{const d=e.key==='ArrowRight'||e.key==='ArrowDown'?1:e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:0;if(!d)return;e.preventDefault();e.stopPropagation();lvl=Math.max(0,Math.min(2,lvl+d));lsSet('pxd_lvl',lvl);syncLvl();box.querySelector('[data-lvl="'+lvl+'"]').focus();});
 function fillBox(gm){
  bfull.classList.remove('swap');void bfull.offsetWidth;bfull.classList.add('swap');
  box.style.setProperty('--cc',(byId[gm.id]&&byId[gm.id].style.getPropertyValue('--cc'))||'#ff4d00');
  $('boxcat').textContent=tc(gm.cat)+(gm.style?' · '+gm.style+'-style':'');$('boxname').textContent=tc(gm.name);
  const st=$('boxstory');st.textContent=gm.story?sentence(gm.story):'';st.hidden=!gm.story;
  $('boxtime').textContent=gm.href?'Free roam':fmt(A.limitOf(gm));$('boxmode').textContent=modeOf(gm);
  const b=bestOf(gm),bb=$('boxbest');bb.parentNode.hidden=!!(gm.href||gm.vs);bb.textContent=b===null?'None yet':String(b);bb.classList.toggle('none',b===null);
  const pl=plays[gm.id]||0,pe=$('boxplays');pe.textContent=pl?pl+(pl===1?' time':' times'):'Never';pe.classList.toggle('none',!pl);
  $('boxhow').textContent=sentence(gm.how)||(gm.href?'A full 3D world. Press G inside it to change the graphics quality.':'');
  {const u=$('boxupd'),n=UPD.notes[gm.id];if(u){u.hidden=!n;u.innerHTML=n?'<b>New in round '+UPD.round+'</b> ':'';if(n)u.append(n);}}
  $('boxctl').innerHTML=controls(gm);$('boxbadges').innerHTML=badges(gm);
  $('boxlvl').hidden=!(gm.vs&&!gm.href);syncLvl();
  $('boxplay').innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>'+(gm.href?'Enter world':'Play')+' <kbd>Enter</kbd>';
  $('boxtop').hidden=!!(gm.href||gm.vs);
  const s=$('boxsrc');s.hidden=!gm.src;if(gm.src)s.href=REPO+gm.src;
  syncFavBtn();more(gm);drawBoxArt(gm);
 }
 // the dialog grows out of the card that opened it
 function look(gm,el,swap){
  if(selEl)selEl.removeAttribute('aria-current');
  sel=gm;selEl=byId[gm.id];selEl.setAttribute('aria-current','true');resetStops();
  if(!lookOpen){
   const r=(el||selEl).getBoundingClientRect(),vis=r.width&&r.bottom>0&&r.top<innerHeight;
   box.style.setProperty('--fx',vis?Math.round(r.left+r.width/2-innerWidth/2)+'px':'0px');box.style.setProperty('--fy',vis?Math.round(r.top+r.height/2-innerHeight/2)+'px':'40px');
   lookFrom=el&&el.isConnected?el:document.activeElement;
   box.hidden=false;lookbg.hidden=false;lookOpen=true;document.documentElement.classList.add('looking');
   void box.offsetWidth;box.classList.add('open');lookbg.classList.add('open');
  }
  fillBox(gm);if(!swap)$('boxplay').focus({preventScroll:true});else box.focus({preventScroll:true});
 }
 let lookFrom=null,hideT=0;
 function closeLook(refocus){
  if(!lookOpen)return false;lookOpen=false;stopPrev&&stopPrev();stopPrev=null;
  box.classList.remove('open');lookbg.classList.remove('open');document.documentElement.classList.remove('looking');
  clearTimeout(hideT);hideT=setTimeout(()=>{if(!lookOpen){box.hidden=true;lookbg.hidden=true;}},RM.matches?0:320);
  if(refocus!==false){const t=selEl&&!selEl.hidden&&selEl.offsetParent?selEl:lookFrom;if(t&&t.focus)t.focus({preventScroll:true});}
  return true;
 }
 A.shelf.look=gm=>{const g=typeof gm==='string'?byGid.get(gm):gm;if(g)look(g,null);};
 A.shelf.closeLook=closeLook;A.shelf.lookOpen=()=>lookOpen;
 $('boxclose').onclick=()=>closeLook();lookbg.onclick=()=>closeLook();
 $('boxplay').onclick=()=>{const gm=sel;if(!gm)return;if(gm.vs)A.lvl=lvl;const from=box.querySelector('.box-art');closeLook(false);play(gm,from);};
 $('boxtop').onclick=()=>{if(sel)A.showBoard(sel);};
 $('boxfav').onclick=()=>{if(sel)toggleFav(sel.id);};
 // keep Tab inside the dialog
 box.addEventListener('keydown',e=>{
  if(e.key==='Tab'){const f=[...box.querySelectorAll('button,a[href],[tabindex="0"]')].filter(x=>!x.hidden&&!x.closest('[hidden]')&&x.offsetParent);if(!f.length)return;
   const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}}
  else if((e.key==='f'||e.key==='F')&&!e.ctrlKey&&!e.metaKey&&sel){e.preventDefault();toggleFav(sel.id);}
 });
 function toggleFav(id){favs.has(id)?favs.delete(id):favs.add(id);lsSet('pxd_favs',[...favs]);syncFavBtn();syncFavMarks();syncChips();rails();
  const gm=byGid.get(id);if(gm)label(byId[id],gm);if(sel&&sel.id===id)$('boxbadges').innerHTML=badges(sel);
  if(A.hub&&A.hub.toast)A.hub.toast(favs.has(id)?'Saved to favourites':'Removed from favourites');}
 function syncFavBtn(){const on=!!sel&&favs.has(sel.id),b=$('boxfav');b.setAttribute('aria-pressed',on);b.querySelector('span').textContent=on?'Favourited':'Favorite';}
 function syncFavMarks(){Object.values(byId).forEach(el=>{const on=favs.has(el.dataset.id),f=el.querySelector('.fav');if(on&&!f){const i=document.createElement('i');i.className='fav';i.setAttribute('aria-hidden','true');el.appendChild(i);}else if(!on&&f)f.remove();});}
 addEventListener('keydown',e=>{if(E.state!=='hub')return;
  if(e.key==='Escape'&&$('board')&&!$('board').hidden)return;
  if(e.key==='Escape'&&closeLook()){e.preventDefault();return;}
  const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  if((e.key==='/'&&!typing)||(e.key==='k'&&(e.ctrlKey||e.metaKey))){e.preventDefault();if(lookOpen)closeLook(false);q.focus();q.select();}
 });

 /* filters: All, Recent, Favorites, 3D worlds, then one chip per shelf */
 const chip=(c,label,n)=>{const b=document.createElement('button');b.type='button';b.dataset.c=c;b.setAttribute('aria-pressed','false');b.innerHTML='<span></span> <span class="n"></span>';b.firstChild.textContent=label;b.lastChild.textContent=n;
  b.onclick=()=>{setFilter(filt===c&&c!=='All'?'All':c);};chips.appendChild(b);return b;};
 function setFilter(c,noScroll){filt=c;show(true);const lib=$('library');if(!noScroll&&(lib.getBoundingClientRect().top<0||c!=='All'))lib.scrollIntoView({behavior:RM.matches?'auto':'smooth',block:'start'});
  const b=chips.querySelector('[data-c="'+CSS.escape(c)+'"]');if(b)b.scrollIntoView({block:'nearest',inline:'nearest'});}
 A.shelf.filter=(c)=>setFilter(c);
 A.shelf.chipStep=d=>{const bs=[...chips.querySelectorAll('button')].filter(b=>!b.hidden),i=bs.findIndex(b=>b.dataset.c===filt),n=bs[(i+d+bs.length)%bs.length];if(n)setFilter(n.dataset.c);};
 chip('All','All',A.games.length);const cRec=chip('RECENT','Recent',0),cFav=chip('FAV','Favorites',0);
 chip('WORLDS','3D worlds',A.games.filter(g=>g.href).length);chip('UPD','Updated',Object.keys(UPD.notes).filter(id=>byGid.has(id)).length);if(REB.ids.size)chip('REB','Rebuilt',REB.ids.size);
 cats.forEach(c=>chip(c,tc(c),A.games.filter(g=>g.cat===c).length));
 function syncChips(){cRec.lastChild.textContent=recent.length;cFav.lastChild.textContent=favs.size;cRec.hidden=!recent.length&&filt!=='RECENT';cFav.hidden=!favs.size&&filt!=='FAV';if(filt==='RECENT'||filt==='FAV')show();}

 /* search: name, id, then word n-grams of tags and rules ("tow def" finds tower defence) */
 function norm(v){return(v||'').toLowerCase().replace(/[^a-z0-9]/g,'');}
 const tagHit=(el,s)=>{if(!el._grams){const w=el._tags.split(/[^a-z0-9]+/).filter(Boolean),g=[];for(let i=0;i<w.length;i++)for(let k=1;k<=3&&i+k<=w.length;k++)g.push(w.slice(i,i+k).join(''));el._grams=g;}return el._grams.some(x=>x.startsWith(s));};
 const score=(gm,el,s)=>{if(!s)return 1;const n=el._norm;if(n.startsWith(s))return 5;if(gm.id.startsWith(s))return 4.5;if(n.includes(s)||gm.id.includes(s))return 4;if(tagHit(el,s))return 2;if(norm(gm.cat).startsWith(s))return 1;return 0;};
 const inFilter=gm=>filt==='All'||gm.cat===filt||(filt==='FAV'&&favs.has(gm.id))||(filt==='RECENT'&&recent.includes(gm.id))||(filt==='WORLDS'&&!!gm.href)||(filt==='UPD'&&!!UPD.notes[gm.id])||(filt==='REB'&&REB.ids.has(gm.id));
 const SORTS={
  new:(a,b)=>(NEW.has(b.id)-NEW.has(a.id))||(!!UPD.notes[b.id]-!!UPD.notes[a.id])||(idx.get(b.id)-idx.get(a.id)),
  played:(a,b)=>((plays[b.id]||0)-(plays[a.id]||0))||(recent.indexOf(a.id)+1||99)-(recent.indexOf(b.id)+1||99)||idx.get(a.id)-idx.get(b.id),
  best:(a,b)=>{const x=bestOf(a),y=bestOf(b);return(y!==null)-(x!==null)||((plays[b.id]||0)-(plays[a.id]||0))||idx.get(a.id)-idx.get(b.id);},
  quick:(a,b)=>(a.href?1e4:A.limitOf(a))-(b.href?1e4:A.limitOf(b))||idx.get(a.id)-idx.get(b.id),
  az:(a,b)=>byId[a.id]._name.localeCompare(byId[b.id]._name)};
 let lastHits=[];
 function show(anim){
  const s=norm(q.value);let n=0;const sc=new Map();
  A.games.forEach(gm=>{const el=byId[gm.id],v=inFilter(gm)?score(gm,el,s):0;el.hidden=!v;if(v){n++;sc.set(gm.id,v);}});
  const wantFlat=!!s||sort!=='shelf'||filt==='RECENT'||filt==='FAV'||filt==='UPD';
  if(wantFlat){
   let list=A.games.slice();
   if(sort!=='shelf')list.sort(SORTS[sort]);
   else if(s)list.sort((a,b)=>(sc.get(b.id)||0)-(sc.get(a.id)||0)||idx.get(a.id)-idx.get(b.id));
   else if(filt==='RECENT')list.sort((a,b)=>(recent.indexOf(a.id)+1||99)-(recent.indexOf(b.id)+1||99));
   list.forEach(gm=>flatBox.appendChild(byId[gm.id]));flatBox.hidden=false;shelfEls.forEach(sec=>{sec.hidden=true;});
   lastHits=list.filter(gm=>sc.has(gm.id));
  }else{
   if(flat){A.games.forEach(gm=>rows[gm.cat].appendChild(byId[gm.id]));flatBox.hidden=true;}
   peek=filt==='All';
   shelfEls.forEach(sec=>{sec.hidden=!sec.querySelector('.spine:not([hidden])');});
   lastHits=A.games.filter(gm=>sc.has(gm.id));
  }
  if(wantFlat)peek=false;
  flat=wantFlat;grid.classList.toggle('flat',flat);grid.classList.toggle('peek',peek);peekRows();
  chips.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===filt));
  cnt.textContent=n===A.games.length?n+' cartridges':n+' of '+A.games.length+' cartridges';
  railsEl.hidden=!(filt==='All'&&!s&&sort==='shelf');
  const em=$('empty');em.hidden=n>0;
  if(!n){$('emptyq').textContent=q.value.trim()||(filt==='FAV'?'your favorites':'this shelf');
   const sg=$('emptysugg');sg.innerHTML='';
   const pool=playable(),first=s.slice(0,2),near=first?pool.filter(g=>norm(g.name).startsWith(first)):[];
   const pickN=[...near.slice(0,2)];while(pickN.length<4){const g=pool[Math.random()*pool.length|0];if(!pickN.includes(g))pickN.push(g);}
   pickN.forEach(g=>{const b=document.createElement('button');b.type='button';b.className='btn small';b.textContent=tc(g.name);b.onclick=()=>{clearAll();look(g);};sg.appendChild(b);});}
  resetStops();if(anim)reflow();
 }
 // filtering: the first screenful of cards rises in, a few milliseconds apart
 let reT=0;function reflow(){if(RM.matches)return;grid.classList.remove('reflow');
  let k=0;const els=[];for(const c of containers()){for(const el of visible(c)){el.style.setProperty('--i',k);els.push(el);if(++k>24)break;}if(k>24)break;}
  if(window.PXMotion&&PXMotion.cards(els))return;
  void grid.offsetWidth;grid.classList.add('reflow');clearTimeout(reT);reT=setTimeout(()=>grid.classList.remove('reflow'),900);}
 const clearAll=()=>{q.value='';filt='All';show(true);pop();};
 $('emptyclear').onclick=()=>{clearAll();q.focus();};
 sortSel.onchange=()=>{sort=sortSel.value;lsSet('pxd_sort',sort);show(true);};

 /* the search pop-up: the six best matches with art, arrows to pick, Enter for a quick look */
 const qpop=document.createElement('div');qpop.className='qpop';qpop.id='qpop';qpop.setAttribute('role','listbox');qpop.setAttribute('aria-label','Top matches');qpop.hidden=true;
 q.closest('.tools').appendChild(qpop);let act=-1,popItems=[];
 // the part of a name that matches what was typed is marked, letter for letter (spaces and dashes in the name are skipped
 // the way norm() skips them); with nothing typed yet, the pop-up offers the "Featured this week" worlds instead
 function hl(el,name,s){
  el.textContent='';if(!s){el.textContent=name;return;}
  const map=[];let flat='';for(let i=0;i<name.length;i++){const c=name[i].toLowerCase();if(/[a-z0-9]/.test(c)){map.push(i);flat+=c;}}
  const k=flat.indexOf(s);if(k<0){el.textContent=name;return;}
  const a=map[k],b=map[k+s.length-1]+1,m=document.createElement('mark');m.textContent=name.slice(a,b);
  el.append(name.slice(0,a),m,name.slice(b));}
 const featured=()=>[...document.querySelectorAll('#ft .ft-look[data-href]')].map(b=>A.games.find(g=>g.href===b.dataset.href)).filter(Boolean);
 const opts=()=>[...qpop.querySelectorAll('[role=option]')];
 function pop(){
  const s=norm(q.value),feat=!s;popItems=s?lastHits.slice(0,6):featured();act=-1;q.removeAttribute('aria-activedescendant');
  qpop.innerHTML='';if((!s&&!popItems.length)||document.activeElement!==q){qpop.hidden=true;q.setAttribute('aria-expanded','false');return;}
  qpop.classList.toggle('feat',feat);
  if(feat){const h=document.createElement('p');h.className='qh';h.setAttribute('aria-hidden','true');h.textContent='Featured this week';qpop.appendChild(h);}
  popItems.forEach((gm,i)=>{const o=document.createElement('div');o.className='qo';o.id='qo'+i;o.setAttribute('role','option');o.setAttribute('aria-selected','false');
   const a=document.createElement('span');a.className='qo-art';art(gm,a);const t=document.createElement('span');t.className='qo-t';
   t.innerHTML='<b></b><small></small>';hl(t.firstChild,tc(gm.name),s);t.lastChild.textContent=tc(gm.cat)+' · '+(gm.href?'3D world':fmt(A.limitOf(gm)));
   const k=document.createElement('span');k.className='qo-k';k.textContent=gm.href?'Enter':'Play';
   o.append(a,t,k);o.addEventListener('pointerdown',e=>e.preventDefault());
   o.addEventListener('click',e=>{if(e.target.closest('.qo-k'))launchHit(gm,o);else openHit(gm);});
   o.addEventListener('pointermove',()=>mark(i));qpop.appendChild(o);});
  const all=document.createElement('div');all.className='qall';all.setAttribute('role','option');all.id='qoall';
  const n=lastHits.length,lab=document.createElement('span');
  lab.textContent=feat?'Browse the whole library':n?'See all '+n+' in the library':'No matches. Try a genre like "racing" or "puzzle"';
  const keys=document.createElement('span');keys.className='qkeys';keys.setAttribute('aria-hidden','true');
  keys.innerHTML='<span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> quick look</span><span><kbd>Shift</kbd>+<kbd>Enter</kbd> play</span>';
  all.append(lab,keys);
  all.addEventListener('pointerdown',e=>e.preventDefault());all.onclick=e=>{if(!e.target.closest('.qkeys'))toLibrary();};qpop.appendChild(all);
  qpop.hidden=false;q.setAttribute('aria-expanded','true');
 }
 function mark(i){act=i;const os=opts();os.forEach((o,k)=>o.setAttribute('aria-selected',k===i));const o=os[i];
  if(o)q.setAttribute('aria-activedescendant',o.id);else q.removeAttribute('aria-activedescendant');}
 function openHit(gm){q.blur();qpop.hidden=true;look(gm);}
 function launchHit(gm,o){q.blur();qpop.hidden=true;play(gm,o&&o.querySelector('.qo-art'));}
 function toLibrary(){q.blur();qpop.hidden=true;$('library').scrollIntoView({block:'start',behavior:RM.matches?'auto':'smooth'});const f=grid.querySelector('.spine:not([hidden])');if(f)setTimeout(()=>f.focus({preventScroll:true}),RM.matches?0:450);}
 let qT=0;
 let wasQ=false;
 q.addEventListener('input',()=>{clearTimeout(qT);qT=setTimeout(()=>{show(true);pop();
  // the first letter brings the library up under the bar, so results are where you look
  const has=!!q.value.trim();if(has&&!wasQ){const r=$('library').getBoundingClientRect();if(r.top>innerHeight*.6||r.bottom<innerHeight*.4)$('library').scrollIntoView({block:'start'});}wasQ=has;},70);});
 q.addEventListener('focus',()=>{pop();});
 q.addEventListener('blur',()=>{setTimeout(()=>{if(document.activeElement!==q){qpop.hidden=true;q.setAttribute('aria-expanded','false');}},120);});
 q.addEventListener('keydown',e=>{
  const n=qpop.hidden?0:opts().length;
  if(e.key==='Escape'){if(!qpop.hidden&&q.value){e.stopPropagation();e.preventDefault();clearAll();}else if(!q.value){q.blur();}return;}
  if(e.key==='ArrowDown'&&n){e.preventDefault();mark((act+1)%n);}
  else if(e.key==='ArrowUp'&&n){e.preventDefault();mark(act<=0?n-1:act-1);}
  else if(e.key==='Enter'){e.preventDefault();const gm=popItems[act];if(gm){if(e.shiftKey)launchHit(gm,qpop.children[act]);else openHit(gm);}else toLibrary();}
 });

 /* rails above the shelves: today's pick, jump back in, favourites */
 let railStop=null,railIO=null;
 function mini(gm,cls){const b=document.createElement('button');b.type='button';b.className='mini '+(cls||'');b.dataset.gid=gm.id;b.setAttribute('aria-label','Quick look: '+tc(gm.name));
  const a=document.createElement('span');a.className='mini-art';art(gm,a);const n=document.createElement('b');n.textContent=tc(gm.name);
  const m=document.createElement('small');const best=gm.href||gm.vs?null:bestOf(gm);m.textContent=best!==null?'Best '+best:tc(gm.cat);
  b.append(a,n,m);b.onclick=()=>look(gm,b);return b;}
 function rails(){
  if(railStop){railStop();railStop=null;}railsEl.innerHTML='';
  const t=today();
  if(t){const d=document.createElement('article');d.className='today';d.setAttribute('aria-label',"Today's pick: "+tc(t.name));
   d.innerHTML='<div class="today-art"><canvas width="320" height="240" aria-hidden="true"></canvas></div><div class="today-copy"><p class="today-k"><i></i>Today&#8217;s pick</p><h3></h3><p class="today-s"></p><p class="today-h"></p><div class="today-acts"><button class="btn pri" type="button" data-a="play">Play now</button><button class="btn" type="button" data-a="look">Quick look</button></div><p class="today-m"></p></div>';
   d.querySelector('h3').textContent=tc(t.name);d.querySelector('.today-s').textContent=t.story?sentence(t.story):tc(t.cat);d.querySelector('.today-h').textContent=sentence(t.how);
   d.querySelector('.today-m').textContent=tc(t.cat)+' · '+fmt(A.limitOf(t))+' round · '+modeOf(t)+' · a new pick every day';
   const cv=d.querySelector('canvas');const im=new Image();im.onload=()=>cv.getContext('2d').drawImage(im,0,0,320,240);im.src=thumbOf(t);
   d.querySelector('[data-a=play]').onclick=()=>play(t,d.querySelector('.today-art'));d.querySelector('[data-a=look]').onclick=e=>look(t,e.currentTarget);
   railsEl.appendChild(d);
   // the pick plays itself while it is on screen
   if(!RM.matches&&'IntersectionObserver' in window){railIO&&railIO.disconnect();railIO=new IntersectionObserver(es=>{const on=es[0].isIntersecting;if(on&&!railStop)railStop=A.preview(t,cv,24);else if(!on&&railStop){railStop();railStop=null;}});railIO.observe(cv);}
  }
  const row=(title,list,cls)=>{if(!list.length)return;const w=document.createElement('section');w.className='rail '+cls;
   const h=document.createElement('h3');h.textContent=title;const r=document.createElement('div');r.className='rail-row';
   list.forEach(gm=>r.appendChild(mini(gm)));w.append(h,r);railsEl.appendChild(w);};
  const wrap=document.createElement('div');wrap.className='rail-col';
  const R=recent.map(id=>byGid.get(id)).filter(Boolean).slice(0,8),F=[...favs].map(id=>byGid.get(id)).filter(Boolean).slice(0,8);
  const before=railsEl.children.length;
  row('Jump back in',R,'recent');row('Your favourites',F,'favs');
  if(!R.length&&!F.length){const starters=['paddleduel','bytesnake','brickbuster','blockdrop','skyjoust','pinball','invaderwave','courttennis'].map(id=>byGid.get(id)).filter(Boolean);
   row('Start here',(starters.length>=4?starters:playable().slice(0,8)).slice(0,8),'starters');}
  [...railsEl.children].slice(before).forEach(c=>wrap.appendChild(c));railsEl.appendChild(wrap);
 }
 A.shelf.rails=rails;

 /* views: printed spines on planks, or cards with artwork that come alive on hover */
 const vbtn=[...document.querySelectorAll('.views [data-view]')],artIO='IntersectionObserver' in window?new IntersectionObserver(es=>{for(const en of es)if(en.isIntersecting){artIO.unobserve(en.target);en.target._go();}},{rootMargin:'600px 0px'}):null;
 function setView(v){
  vbtn.forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===v));lsSet('pxd_view2',v);grid.dataset.view=v;
  Object.values(rows).concat(flatBox).forEach(r=>r.classList.toggle('boxes',v==='boxes'));
  if(v==='boxes')Object.values(byId).forEach(el=>{if(el._art)return;const gm=byGid.get(el.dataset.id),h=el.querySelector('.art');h.classList.add('loading');el._art=h;
   h._go=()=>art(gm,h,()=>h.classList.remove('loading'));if(artIO)artIO.observe(h);else h._go();});
  else stopPv();
  peekRows();
 }
 vbtn.forEach(b=>b.onclick=()=>{setView(b.dataset.view);reflow();});
 setView(ls('pxd_view2','boxes')==='shelf'?'shelf':'boxes');

 /* into and out of a game: the cabinet grows out of the card you picked; coming back, the hub fades up and the card glows */
 {const cab=$('cab'),_o=A.open;let fromGrid=null;
  A.open=g=>{if(g&&g.id)A.played(g.id);
   const from=launchFrom&&launchFrom.isConnected?launchFrom:null;launchFrom=null;fromGrid=from&&grid.contains(from)||from&&box.contains(from)||from&&railsEl.contains(from)?g.id:null;
   if(cab&&!RM.matches&&E.state==='hub'){const r=from&&from.getBoundingClientRect(),ok=r&&r.width&&r.bottom>0&&r.top<innerHeight;
    cab.style.setProperty('--ox',(ok?r.left+r.width/2:innerWidth/2)+'px');cab.style.setProperty('--oy',(ok?r.top+r.height/2:innerHeight/2)+'px');
    cab.classList.remove('enter');void cab.offsetWidth;cab.classList.add('enter');setTimeout(()=>cab.classList.remove('enter'),900);}
   stopPv();if(lookOpen)closeLook(false);
   return _o(g);};
  const _c=A.close;A.close=()=>{const was=E.state!=='hub',id=E.cur&&E.cur.id,y=scrollY;_c();if(!was)return;
   // the engine focuses the first element with this game's id (it may be a filmstrip frame): stay where you were
   if(Math.abs(scrollY-y)>2)scrollTo(0,y);
   const ir=$('iris');if(ir&&!RM.matches){ir.classList.remove('out');void ir.offsetWidth;ir.classList.add('out');}
   const el=id&&byId[id],gm=id&&byGid.get(id);if(el&&gm){paintBest(el,gm);}
   rails();
   if(fromGrid===id&&el&&!el.hidden&&el.offsetParent){el.focus({preventScroll:true});const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)el.scrollIntoView({block:'center'});
    el.classList.remove('ping');void el.offsetWidth;el.classList.add('ping');setTimeout(()=>el.classList.remove('ping'),1400);}
   fromGrid=null;};
  // the cabinet's Lobby button was bound before this wrapper existed
  const bk=$('back');if(bk)bk.onclick=()=>A.close();}

 /* odds and ends: counts, random picks, theme */
 const st={games:A.games.length,worlds:A.games.filter(g=>g.href).length};
 document.querySelectorAll('[data-stat]').forEach(el=>{if(st[el.dataset.stat])el.textContent=st[el.dataset.stat];});
 document.querySelectorAll('[data-random]').forEach(b=>b.onclick=()=>{const p=playable();play(p[Math.random()*p.length|0],b);});
 if(matchMedia('(max-width: 720px)').matches)q.placeholder='Search '+A.games.length+' games';
 const tb=$('themeBtn');
 // dark is the house look; light is "the shop with the lights on"
 if(tb){const cur=()=>document.documentElement.dataset.theme==='light'?'light':'dark';
  const lab=()=>tb.setAttribute('aria-label',cur()==='dark'?'Switch to light mode':'Switch to dark mode');
  tb.onclick=()=>{const t=cur()==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('pxd_theme',t);}catch(e){}lab();};lab();}
 syncChips();rails();show();
};
})();
