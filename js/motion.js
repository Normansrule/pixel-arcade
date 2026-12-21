/* Motion layer for the hub, in the spirit of a modern animation library's own showcase: headings whose letters spring
   up one after another, numbers that count up, cards that cascade in when the shelf is filtered, and "the shelf in
   pixels", a wall of one dot per cartridge that ripples outward from wherever it is touched, a section rail down the
   right edge, and section titles underlined by a stroke that draws itself in step with the scroll.
   Round 46 adds the intro wordmark and its depth layers (8), the dot field behind the console (9), the genre filter
   over the 3D world posters (10) and the chip marker with arrow-key browsing (11).
   Round 47 adds the "Featured this week" band (12) and the "Rebuilt this round" rail (0), whose worlds also get a
   filter of their own over the 3D world posters.
   Built on the vendored anime.js (vendor/anime.umd.min.js, MIT). The movement is decoration only: with reduced motion,
   without anime.js or without IntersectionObserver the page stays static, and every control (including the genre
   filter and the arrow keys) still works. */
(function(){
 const AN=window.anime,root=document.documentElement;
 const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const A=window.A,$=id=>document.getElementById(id);
 const on=!!(AN&&!RM&&window.IntersectionObserver);
 if(on)root.classList.add('mo');
 const{animate,stagger,createTimeline}=AN||{};
 const once=(els,fn,margin)=>{const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){io.unobserve(e.target);fn(e.target);}},{rootMargin:margin||'0px 0px -12% 0px'});els.forEach(el=>io.observe(el));};

 /* 0. "Rebuilt this round" (round 47): every 3D world whose registry entry carries the newest round flag (v) gets a
    tall card on a horizontal rail, in its new cover art. The rail is a native scroll-snap strip, so touch, trackpad,
    Shift+wheel and keyboard all scroll it; the mouse can also drag it. The arrows page it, a bar shows how far along
    it is, and the cover nearest the start of the rail is shown large and blurred behind it. Clicking a card plays the
    launch curtain into the world. Built before anything below runs, so the section gets its heading motion and its
    dot on the page rail like every other section. */
 const REB=(()=>{
  const sec=$('rebuilt'),rail=$('rbrail');if(!sec||!rail||!A||!A.games)return null;
  // the newest round that rebuilt at least three worlds (a lone odd number on one entry cannot hijack the rail)
  const worlds=A.games.filter(g=>g.href&&g.v),per=new Map();worlds.forEach(g=>per.set(+g.v,(per.get(+g.v)||0)+1));
  const top=[...per].filter(e=>e[1]>=3).reduce((m,e)=>Math.max(m,e[0]),0);
  const list=worlds.filter(g=>+g.v===top);if(list.length<3)return null;
  const tcs=(A._e&&A._e.tc)||(s=>s.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()));
  const KEEP=/^(CPU|FPS|RTS|MOBA|PVP|HP|XP|CTF|FFA|TDM|1V1|2V2|3V3|5V5|1P|2P|AI|NPC|3D)$/;
  const sentence=t=>(t||'').replace(/[A-Z0-9][A-Z0-9:'-]*[A-Z0-9]|[A-Z]/g,w=>KEEP.test(w)?w.replace('V','v'):w.toLowerCase())
   .replace(/(^|[.!?]\s+)([a-z])/g,(m,p,c)=>p+c.toUpperCase());
  const short=t=>{const s=sentence(t).split(/(?<=\.)\s+/);let o=s[0]||'';if(s[1]&&o.length+s[1].length<96)o+=' '+s[1];return o;};
  const frag=document.createDocumentFragment();
  list.forEach((g,i)=>{
   const a=document.createElement('a');a.className='rbc';a.href=g.href;a.dataset.i=i;
   const art=document.createElement('span');art.className='rbc-art';art.setAttribute('aria-hidden','true');
   const im=new Image();im.alt='';im.decoding='async';im.loading='lazy';im.draggable=false;im.width=480;im.height=600;im.src=g.img||('docs/thumbs/'+g.id+'.jpg');
   im.addEventListener('error',()=>{art.classList.add('noimg');im.remove();},{once:true});
   art.appendChild(im);
   const cp=document.createElement('span');cp.className='rbc-copy';
   const ey=document.createElement('small');ey.textContent=tcs(g.cat||'3D')+' · 3D world';
   const nm=document.createElement('b');nm.textContent=tcs(g.name);
   const ln=document.createElement('span');ln.className='rbc-how';ln.textContent=short(g.how);
   const go=document.createElement('span');go.className='rbc-go';go.setAttribute('aria-hidden','true');go.textContent='Enter world';
   cp.append(ey,nm,ln,go);
   const tag=document.createElement('i');tag.className='rbc-tag';tag.setAttribute('aria-hidden','true');tag.textContent='R'+top;
   const no=document.createElement('i');no.className='rbc-no';no.setAttribute('aria-hidden','true');no.textContent=String(i+1).padStart(2,'0');
   a.append(art,tag,no,cp);a.setAttribute('aria-label',tcs(g.name)+', rebuilt in round '+top+'. '+short(g.how));
   frag.appendChild(a);});
  rail.appendChild(frag);sec.hidden=false;
  const cards=[...rail.children],N=cards.length;
  const cnt=$('rbcount');if(cnt)cnt.textContent=N+' worlds · round '+top;
  const numB=sec.querySelector('.rb-num b'),numT=sec.querySelector('.rb-num span'),prog=sec.querySelector('.rb-prog i'),
   bg=[...sec.querySelectorAll('.rb-bg i')],prev=sec.querySelector('.rb-prev'),next=sec.querySelector('.rb-next');
  numT.textContent=String(N).padStart(2,'0');
  // the lead card (nearest the rail's start edge) drives the counter and the blurred backdrop; found with an
  // IntersectionObserver strip along the start edge, so scrolling never measures layout
  let lead=-1,bgk=0;
  const setLead=i=>{if(i===lead||i<0)return;lead=i;numB.textContent=String(i+1).padStart(2,'0');
   cards.forEach((c,k)=>c.classList.toggle('lead',k===i));
   const src=list[i].img;if(!src)return;bgk^=1;bg[bgk].style.backgroundImage='url("'+src.replace(/["\\]/g,'')+'")';
   bg[bgk].classList.add('on');bg[bgk^1].classList.remove('on');};
  if(window.IntersectionObserver){
   const vis=new Set();
   const io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)vis.add(+e.target.dataset.i);else vis.delete(+e.target.dataset.i);}
    if(vis.size)setLead(Math.min(...vis));},{root:rail,rootMargin:'0px -55% 0px 0px',threshold:.5});
   cards.forEach(c=>io.observe(c));}
  setLead(0);
  // progress bar and arrow state: one read of scrollLeft per frame
  let raf=0;const upd=()=>{raf=0;const max=rail.scrollWidth-rail.clientWidth,x=rail.scrollLeft,k=max>0?x/max:0;
   prog.style.transform='scaleX('+(.08+.92*k).toFixed(4)+')';prev.disabled=x<4;next.disabled=x>max-4;};
  rail.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(upd);},{passive:true});
  if(window.ResizeObserver)new ResizeObserver(()=>{if(!raf)raf=requestAnimationFrame(upd);}).observe(rail);
  upd();
  const page=d=>rail.scrollBy({left:d*Math.max(260,rail.clientWidth*.8),behavior:RM?'auto':'smooth'});
  prev.addEventListener('click',()=>page(-1));next.addEventListener('click',()=>page(1));
  // drag to scroll with a mouse (touch and pens already scroll natively); a drag never counts as a click
  let drag=null;
  rail.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;drag={x:e.clientX,s:rail.scrollLeft,moved:false,id:e.pointerId};});
  rail.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;
   if(!drag.moved&&Math.abs(dx)>6){drag.moved=true;rail.classList.add('dragging');try{rail.setPointerCapture(drag.id);}catch(_){}}
   if(drag.moved)rail.scrollLeft=drag.s-dx;});
  const endDrag=()=>{if(!drag)return;const m=drag.moved;drag=null;rail.classList.remove('dragging');
   if(m){rail.dataset.dragged='1';setTimeout(()=>{delete rail.dataset.dragged;},0);}};
  rail.addEventListener('pointerup',endDrag);rail.addEventListener('pointercancel',endDrag);
  rail.addEventListener('dragstart',e=>e.preventDefault());
  // a click opens the world through the launch curtain (new-tab clicks stay untouched)
  rail.addEventListener('click',e=>{const a=e.target.closest('a.rbc');if(!a)return;
   if(rail.dataset.dragged){e.preventDefault();return;}
   if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const g=list[+a.dataset.i];e.preventDefault();if(A.played)A.played(g.id);
   if(A.hub&&A.hub.warp)A.hub.warp({name:tcs(g.name),img:g.img||'',href:g.href},a);else location.href=g.href;});
  // Left and Right walk the cards, Home and End jump to the ends
  rail.addEventListener('keydown',e=>{const k=e.key;if(!/^(ArrowLeft|ArrowRight|Home|End)$/.test(k)||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   const i=cards.indexOf(document.activeElement);if(i<0)return;
   const n=k==='Home'?0:k==='End'?N-1:Math.max(0,Math.min(N-1,i+(k==='ArrowRight'?1:-1)));
   if(n!==i){e.preventDefault();cards[n].focus({preventScroll:true});cards[n].scrollIntoView({block:'nearest',inline:'nearest',behavior:RM?'auto':'smooth'});}});
  // the first screenful of cards deals in from the right when the section arrives
  if(on&&typeof rail.animate==='function')once([rail],()=>{
   cards.slice(0,7).forEach((c,i)=>c.animate({translate:['90px 0px','0px 0px'],rotate:['y 14deg','y 0deg'],opacity:[0,1]},
    {duration:1000,delay:120+i*70,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}));},'0px 0px -18% 0px');
  return{list,top,hrefs:new Set(list.map(g=>g.href))};
 })();

 /* 1. split headings: each letter sits in a clipped slot and springs up into place */
 function split(el){
  if(el.dataset.split)return[];el.dataset.split='1';
  const label=[...el.childNodes].map(n=>n.nodeName==='BR'?' ':n.textContent).join('').replace(/\s+/g,' ').trim();el.setAttribute('aria-label',label);
  const chars=[];
  const walk=node=>{[...node.childNodes].forEach(n=>{
   if(n.nodeType===3){const frag=document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;
     if(/^\s+$/.test(w)){frag.appendChild(document.createTextNode(' '));return;}
     const word=document.createElement('span');word.className='mw';word.setAttribute('aria-hidden','true');
     for(const c of w){const s=document.createElement('span');s.className='mc';s.textContent=c;word.appendChild(s);chars.push(s);}
     frag.appendChild(word);});
    n.replaceWith(frag);}
   else if(n.nodeType===1&&n.tagName!=='BR'){n.setAttribute('aria-hidden','true');if(n.childNodes.length)walk(n);else chars.push(n);}});};
  walk(el);return chars;}
 const heads=[...document.querySelectorAll('.mega,.sec-head h2')];
 if(on){
  heads.forEach(h=>{const cs=split(h);h._mc=cs;});
  once(heads,h=>{const cs=h._mc||[];if(!cs.length)return;
   animate(cs,{y:{from:'110%'},rotate:{from:()=>AN.utils.random(-28,28)},opacity:{from:0,duration:260},
    delay:stagger(h.classList.contains('mega')?42:26),duration:1100,ease:'outElastic(1,.55)'});});
 }

 /* 2. numbers count up from zero the first time they scroll into view */
 if(on)once([...document.querySelectorAll('[data-stat],.istats b')],el=>{
  const n=parseInt(el.textContent,10);if(!(n>0))return;const o={v:0};let to=n,last=el.textContent;
  // the lobby may write the real count while this is still counting: adopt it instead of overwriting it
  const put=v=>{if(el.textContent!==last){const m=parseInt(el.textContent,10);if(m>0)to=m;}last=String(Math.round(v*to/n));el.textContent=last;};
  animate(o,{v:n,duration:1400,ease:'out(4)',onUpdate:()=>put(o.v),onComplete:()=>put(n)});},'0px');

 /* 3. the shelf in pixels */
 const wall=$('pxgrid'),cap=$('pxcap');
 if(wall&&A&&A.games){
  // dots are grouped shelf by shelf, so the wall reads as bands of colour; each game nudges its shade a little
  const cats=[...new Set(A.games.map(g=>g.cat))],games=A.games.slice().sort((a,b)=>cats.indexOf(a.cat)-cats.indexOf(b.cat)),N=games.length;
  const hue=new Map();cats.forEach((c,i)=>hue.set(c,Math.round(i*360/cats.length+18)%360));
  const jit=id=>{let h=7;for(const c of id)h=(h*31+c.charCodeAt(0))>>>0;return h%17-8;};
  const frag=document.createDocumentFragment(),dots=[];
  games.forEach((g,i)=>{const d=document.createElement('i');d.dataset.k=i;
   d.style.setProperty('--dc','hsl('+(hue.get(g.cat)+jit(g.id))+' 82% '+(58+jit(g.id+'l')*.8)+'%)');if(g.href)d.className='w';frag.appendChild(d);dots.push(d);});
  wall.appendChild(frag);
  const tc=(A._e&&A._e.tc)||(s=>s);
  // the grid shape follows the wall's width, so stagger({grid}) knows which dots are neighbours
  const shape=()=>{const cs=getComputedStyle(wall).gridTemplateColumns.split(' ').length||1;return[cs,Math.ceil(N/cs)];};
  const ripple=(from,strong)=>{if(!on)return;const g=shape();
   animate(dots,{keyframes:[{scale:strong?1.8:1.5,y:strong?-9:-5,duration:170,ease:'out(3)'},{scale:1,y:0,duration:900,ease:'outElastic(1,.45)'}],
    delay:stagger(strong?22:14,{grid:g,from})});};
  let last=-1;
  const show=k=>{if(k===last)return;last=k;const g=games[k];if(!g||!cap)return;
   cap.querySelector('b').textContent=tc(g.name);cap.querySelector('em').textContent=tc(g.cat)+(g.href?' · 3D world':'');
   cap.style.setProperty('--dc',dots[k].style.getPropertyValue('--dc'));cap.classList.add('on');
   if(on)animate(dots[k],{scale:[{to:2.4,duration:120},{to:1,duration:600,ease:'outElastic(1,.5)'}]});};
  wall.addEventListener('pointermove',e=>{const k=e.target.dataset&&e.target.dataset.k;if(k!==undefined)show(+k);});
  wall.addEventListener('pointerleave',()=>{if(cap)cap.classList.remove('on');last=-1;});
  wall.addEventListener('click',e=>{const k=e.target.dataset&&e.target.dataset.k;if(k===undefined)return;
   ripple(+k,true);const g=games[+k],sp=document.querySelector('.spine[data-id="'+g.id+'"]');
   setTimeout(()=>{if(sp)sp.click();else if(A.open)A.open(g);},on?420:0);});
  if(on){
   let idle=0,vis=false;new IntersectionObserver(es=>{vis=es[0].isIntersecting;}).observe(wall);
   once([wall],()=>{const g=shape();
    animate(dots,{scale:{from:0},opacity:{from:0,duration:300},delay:stagger(9,{grid:g,from:'center'}),duration:900,ease:'outElastic(1,.6)',
     onComplete:()=>{clearInterval(idle);idle=setInterval(()=>{if(!document.hidden&&vis)ripple(Math.random()*N|0,false);},5200);}});},'0px 0px -20% 0px');
  }
 }

 /* 5. the 3D world cards: each row unveils from a clipped slit as it scrolls in, image first, then its title, and the
    "New" tag gives a small elastic pop */
 if(on){const fc=[...document.querySelectorAll('.fgrid .fc')];
  once(fc,el=>{const i=fc.indexOf(el)%2,img=el,t=el.querySelectorAll('em,b,span'),tag=el.querySelector('i');
   animate(img,{clipPath:{from:'inset(48% 0 48% 0 round 14px)',to:'inset(0% 0 0% 0 round 14px)'},delay:i*90,duration:900,ease:'outExpo',
    onComplete:()=>{img.style.clipPath='';}});
   if(t.length)animate(t,{x:{from:-18,to:0},opacity:{from:0,to:1},delay:stagger(70,{start:260+i*90}),duration:640,ease:'outQuart',onComplete:a=>t.forEach(e=>{e.style.transform='';e.style.opacity='';})});
   if(tag)animate(tag,{scale:{from:0,to:1},rotate:{from:-20,to:0},delay:620+i*90,duration:900,ease:'outElastic(1,.5)'});},'0px 0px -8% 0px');}

 /* Sections 8 to 11 sit here, ahead of the rail and the swash, because they only add elements while 6 and 7 measure
    the page: all the writes first, then the reads, so the browser lays the page out once. */
 /* 8. the intro: the wordmark's letters spring up one by one once the boot screen lifts, and the title, the stats and
    the tags shift by different amounts as the pointer moves, so the stage reads as layers in front of the room */
 const introEl=$('intro'),stage=document.querySelector('.istage'),mark=document.querySelector('.imark');
 if(on&&mark){
  const cs=split(mark);
  if(cs.length){
   cs.forEach(c=>{c.style.transform='translateY(108%)';c.style.opacity='0';});let gone=false;   // plain writes: nothing is measured here
   const go=()=>{if(gone)return;gone=true;
    animate(cs,{y:{from:'108%',to:'0%'},rotate:{from:()=>AN.utils.random(-14,14),to:0},opacity:{from:0,to:1,duration:240},
     delay:stagger(58,{start:80}),duration:1300,ease:'outElastic(1,.62)',onComplete:()=>cs.forEach(c=>{c.style.transform='';c.style.opacity='';})});};
   const boot=$('boot');
   if(boot&&boot.classList.contains('out'))requestAnimationFrame(go);
   else if(boot&&window.MutationObserver){const mo=new MutationObserver(()=>{if(!boot.isConnected||boot.classList.contains('out')){mo.disconnect();go();}});
    mo.observe(boot,{attributes:true,attributeFilter:['class']});mo.observe(document.body,{childList:true});setTimeout(go,9000);}
   else requestAnimationFrame(go);
  }
  if(stage&&introEl&&matchMedia('(hover:hover) and (pointer:fine)').matches){
   let px=0,py=0,pr=0;const put=()=>{pr=0;introEl.style.setProperty('--px',px.toFixed(3));introEl.style.setProperty('--py',py.toFixed(3));};
   stage.addEventListener('pointermove',e=>{px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1;if(!pr)pr=requestAnimationFrame(put);},{passive:true});
   stage.addEventListener('pointerleave',()=>{px=py=0;if(!pr)pr=requestAnimationFrame(put);});
  }
 }

 /* 9. the console stage: a field of dots. The resting dots are a CSS background; this canvas only paints the ones that
    are lit: those near the pointer, which swell and lean away from it, and a ring that travels out from the console
    every few seconds. It draws only while something is lit and the stage is on screen. */
 const hero=document.querySelector('header.hero');
 if(hero){
  const cv=document.createElement('canvas');cv.className='hfield';cv.setAttribute('aria-hidden','true');hero.prepend(cv);
  if(on&&window.ResizeObserver){
   const g=cv.getContext('2d'),S=26,R=170,TH=64;
   let W=0,H=0,vis=false,raf=0,mx=0,my=0,tx=0,ty=0,heat=0,hot=false,cl=null,waves=[],skip=false;
   new ResizeObserver(es=>{const r=es[0].contentRect;W=Math.round(r.width);H=Math.round(r.height);cv.width=W;cv.height=H;}).observe(cv);
   const kick=()=>{if(!raf&&vis&&!document.hidden)raf=requestAnimationFrame(draw);};
   const wave=(x,y)=>{if(waves.length<3){waves.push({x,y,t:performance.now()});kick();}};
   function draw(now){
    raf=0;if(!vis||document.hidden||!W)return;
    if(cl){const r=cv.getBoundingClientRect();tx=cl[0]-r.left;ty=cl[1]-r.top;if(cl[2]&&waves.length<3)waves.push({x:tx,y:ty,t:now});cl=null;}
    // 30 frames a second is plenty for the slow ring; the pointer gets every frame
    skip=!skip;if(skip&&!hot&&heat<.02){raf=requestAnimationFrame(draw);return;}
    heat+=((hot?1:0)-heat)*(hot?.2:.07);mx+=(tx-mx)*.22;my+=(ty-my)*.22;
    g.clearRect(0,0,W,H);
    if(heat>.02){
     g.fillStyle='#ff6a26';
     const c0=Math.max(0,Math.floor((mx-R)/S)),c1=Math.min(Math.ceil(W/S),Math.ceil((mx+R)/S)),r0=Math.max(0,Math.floor((my-R)/S)),r1=Math.min(Math.ceil(H/S),Math.ceil((my+R)/S));
     for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++){
      const x=c*S+S/2,y=r*S+S/2,dx=x-mx,dy=y-my,d=Math.sqrt(dx*dx+dy*dy);if(d>=R)continue;
      const k=(1-d/R)*(1-d/R)*heat,sz=1.6+k*5.4,push=k*7/(d||1);
      g.globalAlpha=Math.min(1,k*1.15);g.fillRect(x+dx*push-sz/2,y+dy*push-sz/2,sz,sz);}
    }
    if(waves.length){
     const far=Math.hypot(W,H)*.62;g.fillStyle='#ffb38a';
     waves=waves.filter(w=>(now-w.t)*.62<far);
     for(const w of waves){const rad=(now-w.t)*.62,fade=1-rad/far;
      const c0=Math.max(0,Math.floor((w.x-rad-TH)/S)),c1=Math.min(Math.ceil(W/S),Math.ceil((w.x+rad+TH)/S)),r0=Math.max(0,Math.floor((w.y-rad-TH)/S)),r1=Math.min(Math.ceil(H/S),Math.ceil((w.y+rad+TH)/S));
      for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++){
       const x=c*S+S/2,y=r*S+S/2,d=Math.abs(Math.hypot(x-w.x,y-w.y)-rad);if(d>=TH)continue;
       const k=(1-d/TH)*fade,sz=1.6+k*3.6;g.globalAlpha=k*.8;g.fillRect(x-sz/2,y-sz/2,sz,sz);}}
    }
    g.globalAlpha=1;
    if(heat>.02||hot||waves.length)raf=requestAnimationFrame(draw);
   }
   new IntersectionObserver(es=>{vis=es[0].isIntersecting;kick();}).observe(hero);
   if(matchMedia('(hover:hover) and (pointer:fine)').matches){
    hero.addEventListener('pointermove',e=>{cl=[e.clientX,e.clientY,cl?cl[2]:0];hot=true;kick();},{passive:true});
    hero.addEventListener('pointerleave',()=>{hot=false;});
   }
   hero.addEventListener('pointerdown',e=>{cl=[e.clientX,e.clientY,1];kick();},{passive:true});
   // the idle ring starts at the console
   setInterval(()=>{if(!vis||document.hidden||!W||waves.length)return;
    if(W>900)wave(W/2+Math.min(W,1280)*.23,H*.5);else wave(W/2,H*.62);},6400);
  }
 }

 /* 10. big box worlds: a row of genre filters above the posters. Posters that stay glide to their new places and the
    ones that join grow in (a FLIP: measure, change, play back the difference). Works without the motion layer too,
    the posters then simply swap. */
 const fg=document.querySelector('.flag .fgrid');
 if(fg){
  const cards=[...fg.querySelectorAll('.fc')];
  const GROUPS=[
   ['Shooters',/\bfps\b|shooter|tactical|deathmatch|battle royale|sniper|squadron|dogfight|tank battles|conquest|extraction|ctf|capture the flag|jetpack|zombies|undead|war frame|looter/],
   ['Racing',/racing|kart|drift|taxi|car soccer|cars, cops/],
   ['Sports',/football|basketball|golf|sports|skateboard|surf|fighter|car soccer/],
   ['Adventure',/open world|open-world|adventure|story|platformer|stealth|horror|souls|heist|western|freerun/],
   ['Strategy & sim',/strategy|tower defense|city builder|battle arena|auto-battler|sandbox|rocket science|craft|catch|puzzle|editor/],
   ['Party',/party|hangout|social deduction|turf war|companions|costume|platform fighter/]];
  const text=c=>[...c.querySelectorAll('em,span')].map(e=>e.textContent).join(' ').toLowerCase();
  const tags=new Map(cards.map(c=>{const t=text(c);return[c,GROUPS.filter(g=>g[1].test(t)).map(g=>g[0])];}));
  const nav=document.createElement('nav');nav.className='wfilt';nav.setAttribute('aria-label','Filter 3D worlds by genre');
  const count=document.createElement('span');count.className='wcount';count.setAttribute('aria-live','polite');
  let cur='All';
  const mk=(name,n)=>{const b=document.createElement('button');b.type='button';b.dataset.g=name;b.setAttribute('aria-pressed',String(name===cur));
   const s=document.createElement('span');s.textContent=name;const m=document.createElement('small');m.textContent=n;b.append(s,m);nav.appendChild(b);return b;};
  // the worlds rebuilt this round get their own filter first, and a small tag on the poster
  if(REB){const RB='Rebuilt in R'+REB.top;cards.forEach(c=>{if(!REB.hrefs.has(c.getAttribute('href')))return;tags.get(c).unshift(RB);
    if(!c.querySelector('i')){const t=document.createElement('i');t.className='rbt';t.textContent='Rebuilt';c.prepend(t);}});GROUPS.unshift([RB,/$^/]);}
  mk('All',cards.filter(c=>c.getAttribute('href')!=='builder/').length);   // the editor card is not a world
  GROUPS.forEach(g=>{const n=cards.filter(c=>tags.get(c).includes(g[0])).length;if(n)mk(g[0],n);});
  nav.appendChild(count);fg.before(nav);
  const shown=()=>cards.filter(c=>c.offsetParent);
  const pick=name=>{
   if(name===cur)name='All';cur=name;
   const fly=on&&typeof fg.animate==='function',before=new Map();
   if(fly)shown().forEach(c=>{const r=c.getBoundingClientRect();if(r.bottom>-200&&r.top<innerHeight+200)before.set(c,r);});
   fg.classList.toggle('filt',name!=='All');
   cards.forEach(c=>c.classList.toggle('off',name!=='All'&&!tags.get(c).includes(name)));
   nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.g===name)));
   const now=shown();count.textContent=name==='All'?'':now.length+(now.length===1?' world':' worlds');
   if(!fly)return;
   let k=0;const ease='cubic-bezier(.2,.9,.25,1)';
   now.forEach(c=>{const r=c.getBoundingClientRect();if(r.bottom<-200||r.top>innerHeight+200)return;const a=before.get(c);
    // individual translate/scale properties: they do not disturb the hover tilt or the reveal, which own transform and opacity
    if(a){const dx=a.left-r.left,dy=a.top-r.top;if(Math.abs(dx)+Math.abs(dy)>1)c.animate({translate:[dx+'px '+dy+'px','0px 0px']},{duration:560,easing:ease});}
    else c.animate({translate:['0px 26px','0px 0px'],scale:[.9,1]},{duration:520,delay:Math.min(k++,10)*34,easing:ease,fill:'backwards'});});
  };
  nav.addEventListener('click',e=>{const b=e.target.closest('button[data-g]');if(b)pick(b.dataset.g);});
  // arrow keys walk the posters in the direction pressed
  fg.addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   const t=e.target.closest&&e.target.closest('.fc');if(!t)return;
   const r=t.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bs=1e9;
   for(const c of shown()){if(c===t)continue;const q=c.getBoundingClientRect(),x=q.left+q.width/2-cx,y=q.top+q.height/2-cy,along=x*d[0]+y*d[1],across=Math.abs(x*d[1])+Math.abs(y*d[0]);
    if(along<8)continue;const sc=along+across*2.4;if(sc<bs){bs=sc;best=c;}}
   if(best){e.preventDefault();best.focus({preventScroll:true});best.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'});}});
 }

 /* 11. command bars: a marker slides under the chosen shelf chip, and Left, Right, Home and End walk the chips,
    the world filters and the section rail (Up and Down there) */
 const chipsEl=$('chips');
 if(chipsEl&&window.MutationObserver){
  const ink=document.createElement('i');ink.className='chipink';ink.setAttribute('aria-hidden','true');let pr=0,first=true;
  const place=()=>{pr=0;if(!ink.isConnected)chipsEl.prepend(ink);
   const b=chipsEl.querySelector('button[aria-pressed=true]:not([hidden])');
   if(!b||!b.offsetWidth){chipsEl.classList.remove('ink');return;}
   ink.style.setProperty('--x',b.offsetLeft+'px');ink.style.setProperty('--y',b.offsetTop+'px');ink.style.setProperty('--w',b.offsetWidth+'px');ink.style.setProperty('--h',b.offsetHeight+'px');
   chipsEl.classList.add('ink');if(first){first=false;requestAnimationFrame(()=>chipsEl.classList.add('go'));}};
  const later=()=>{if(!pr)pr=requestAnimationFrame(place);};
  new MutationObserver(later).observe(chipsEl,{attributes:true,subtree:true,childList:true,attributeFilter:['aria-pressed','hidden']});
  if(window.ResizeObserver)new ResizeObserver(later).observe(chipsEl);
  if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',later);
  later();
 }
 const rove=(box,sel,vertical)=>{if(!box)return;const P=vertical?'ArrowUp':'ArrowLeft',N=vertical?'ArrowDown':'ArrowRight';
  box.addEventListener('keydown',e=>{const k=e.key;if((k!==P&&k!==N&&k!=='Home'&&k!=='End')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   const t=e.target.closest&&e.target.closest(sel);if(!t)return;
   const bs=[...box.querySelectorAll(sel)].filter(b=>!b.hidden&&b.offsetParent),i=bs.indexOf(t);
   const n=k==='Home'?bs[0]:k==='End'?bs[bs.length-1]:bs[(i+(k===N?1:-1)+bs.length)%bs.length];
   if(n&&n!==t){e.preventDefault();n.focus();n.scrollIntoView({block:'nearest',inline:'nearest'});}});};
 rove(chipsEl,'button');rove(document.querySelector('.wfilt'),'button');

 /* 12. featured this week (round 47): one big stage and five tabs. The slideshow moves on when the bar under the
    chosen tab fills (a CSS animation, so pausing it is one class); it holds while the pointer or focus is inside,
    while the band is off screen or the tab is hidden, and stops for good once a tab is picked or the pause button is
    pressed. A new slide wipes in from the side it comes from, its poster settling from a slight zoom while the copy
    rises line by line; the poster also drifts against the scroll. With reduced motion there is no autoplay and no
    movement, only the switch. "Enter world" opens the launch curtain from the stage, "Quick look" the lobby's box. */
 const ft=$('ft');
 if(ft){
  const slides=[...ft.querySelectorAll('.ft-slide')],tabs=[...ft.querySelectorAll('.ft-tab')],stage=ft.querySelector('.ft-stage'),
   num=ft.querySelector('.ft-num b'),pp=ft.querySelector('.ft-pp'),N=slides.length;
  const autoOK=!RM&&!!window.IntersectionObserver&&N>1;
  let cur=Math.max(0,slides.findIndex(s=>s.classList.contains('on'))),user=false,hover=false,inside=false,vis=false,hideT=0;
  const sync=()=>{ft.classList.toggle('run',autoOK&&!user);ft.classList.toggle('stop',!autoOK||user);
   ft.classList.toggle('hold',hover||inside||!vis||document.hidden);};
  const setUser=v=>{user=v;if(pp){pp.setAttribute('aria-pressed',String(v));pp.setAttribute('aria-label',v?'Play the slideshow':'Pause the slideshow');}sync();};
  if(pp){pp.hidden=!autoOK;pp.addEventListener('click',()=>setUser(!user));}
  const go=(i,dir)=>{i=(i+N)%N;if(i===cur)return;const a=slides[cur],b=slides[i];dir=dir||(i>cur?1:-1);cur=i;
   tabs.forEach((t,k)=>{t.setAttribute('aria-selected',String(k===i));t.tabIndex=k===i?0:-1;});
   if(num)num.textContent=String(i+1).padStart(2,'0');
   a.classList.remove('on');b.hidden=false;b.classList.add('on');clearTimeout(hideT);
   const done=()=>slides.forEach((s,k)=>{if(k!==cur)s.hidden=true;});
   if(!on){done();return;}
   const R='round 22px';
   animate(b,{clipPath:{from:dir>0?'inset(0 0 0 100% '+R+')':'inset(0 100% 0 0 '+R+')',to:'inset(0 0% 0 0% '+R+')'},duration:900,ease:'inOutQuart',onComplete:()=>{b.style.clipPath='';}});
   animate(b.querySelector('.ft-img'),{x:{from:dir*-90+'px',to:'0px'},duration:1300,ease:'outQuart'});
   animate(a.querySelector('.ft-img'),{x:{to:dir*-120+'px'},duration:900,ease:'inOutQuart',onComplete:()=>{a.querySelector('.ft-img').style.transform='';}});
   const lines=[...b.querySelector('.ft-copy').children];
   animate(lines,{y:{from:34,to:0},opacity:{from:0,to:1},delay:stagger(80,{start:280}),duration:820,ease:'outQuart',onComplete:()=>lines.forEach(l=>{l.style.transform='';l.style.opacity='';})});
   hideT=setTimeout(done,920);};
  ft.addEventListener('animationend',e=>{if(e.animationName==='ftbar'&&ft.classList.contains('run')&&!ft.classList.contains('hold'))go(cur+1,1);});
  tabs.forEach((t,k)=>t.addEventListener('click',()=>{setUser(true);go(k);}));
  ft.querySelector('.ft-tabs').addEventListener('keydown',e=>{const k=e.key,i=tabs.indexOf(document.activeElement);if(i<0||e.altKey||e.ctrlKey||e.metaKey)return;
   const n=k==='ArrowRight'?i+1:k==='ArrowLeft'?i-1:k==='Home'?0:k==='End'?N-1:null;if(n===null)return;e.preventDefault();
   const t=tabs[(n+N)%N];t.focus();t.scrollIntoView({block:'nearest',inline:'nearest'});setUser(true);go((n+N)%N,n>i?1:-1);});
  stage.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;sync();}});
  stage.addEventListener('pointerleave',()=>{hover=false;sync();});
  ft.addEventListener('focusin',()=>{inside=true;sync();});
  ft.addEventListener('focusout',()=>{setTimeout(()=>{inside=ft.contains(document.activeElement);sync();},0);});
  document.addEventListener('visibilitychange',sync);
  // the two calls to action: the launch curtain grows from the stage; the quick look is the lobby's own dialog
  ft.addEventListener('click',e=>{
   const a=e.target.closest('.ft-acts a[href]'),q=e.target.closest('.ft-look');const W=window.A,g=h=>W&&W.games&&W.games.find(x=>x.href===h);
   if(a&&!e.button&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&W&&W.hub&&W.hub.warp){const h=a.getAttribute('href'),gm=g(h),s=slides[cur];e.preventDefault();
    if(gm&&W.played)W.played(gm.id);W.hub.warp({name:s.querySelector('.ft-name').textContent,img:(/url\((['"]?)([^'")]+)\1\)/.exec(s.getAttribute('style')||'')||[])[2]||'',href:h},stage);}
   else if(q){const gm=g(q.dataset.href);if(gm&&W.shelf&&W.shelf.look)W.shelf.look(gm);else location.href=q.dataset.href;}});
  if(window.IntersectionObserver)new IntersectionObserver(es=>{vis=es[0].isIntersecting;sync();},{threshold:.35}).observe(stage);
  sync();
  // the poster drifts a little against the scroll while the band is on screen
  if(on){let raf=0,near=false;const par=()=>{raf=0;const r=stage.getBoundingClientRect();
    stage.style.setProperty('--par',(Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/innerHeight))*-34).toFixed(1)+'px');};
   new IntersectionObserver(es=>{near=es[0].isIntersecting;if(near&&!raf)raf=requestAnimationFrame(par);},{rootMargin:'120px 0px'}).observe(stage);
   addEventListener('scroll',()=>{if(near&&!raf)raf=requestAnimationFrame(par);},{passive:true});}
 }

 /* 6. the page rail: a dot for every section down the right edge. It lights the section on screen, fills as the page
    scrolls and jumps there on click. Plain IntersectionObserver, so it works without anime.js too. */
 const secs=[...document.querySelectorAll('main>.sect[aria-labelledby]')].filter(s=>s.id&&$(s.getAttribute('aria-labelledby')));
 if(secs.length>2&&window.IntersectionObserver){
  const nav=document.createElement('nav');nav.className='prail';nav.id='prail';nav.setAttribute('aria-label','Sections');
  nav.innerHTML='<span class="pbar"><i></i></span>';
  const name=s=>{const h=$(s.getAttribute('aria-labelledby'));return(h.getAttribute('aria-label')||h.textContent).replace(/[.\s]+$/,'').trim();};
  const btns=secs.map(s=>{const b=document.createElement('button');b.type='button';b.innerHTML='<span>'+name(s)+'</span>';b.title=name(s);
   b.addEventListener('click',()=>s.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'}));nav.appendChild(b);return b;});
  document.body.appendChild(nav);
  const seen=new Map(),intro=$('intro');let introOn=!!intro;
  const pick=()=>{let best=-1,bv=0;secs.forEach((s,i)=>{const v=seen.get(s)||0;if(v>bv+.02){bv=v;best=i;}});
   btns.forEach((b,i)=>{b.classList.toggle('on',i===best);b.classList.toggle('done',best>=0&&i<best);if(i===best)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
   nav.classList.toggle('show',!introOn&&best>=0);};
  const th=[0,.1,.25,.5,.75,1];
  const io=new IntersectionObserver(es=>{for(const e of es)seen.set(e.target,e.isIntersecting?e.intersectionRect.height/innerHeight:0);pick();},{threshold:th});secs.forEach(s=>io.observe(s));
  if(intro)new IntersectionObserver(es=>{introOn=es[0].intersectionRatio>.15;pick();},{threshold:[0,.15,.3]}).observe(intro);
  // the bar fills from the first section to the end of the page
  let raf=0;const fill=()=>{raf=0;const a=secs[0].offsetTop,z=document.documentElement.scrollHeight-innerHeight;nav.style.setProperty('--pp',Math.max(0,Math.min(1,(scrollY-a+innerHeight*.3)/Math.max(1,z-a+innerHeight*.3))).toFixed(4));};
  addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(fill);},{passive:true});addEventListener('resize',fill);raf=requestAnimationFrame(fill);
  rove(nav,'button',true);
 }

 /* 7. a hand-drawn stroke under each section title draws itself as the title scrolls up the screen (scroll-synced) */
 if(on&&AN.onScroll&&AN.svg&&AN.svg.createDrawable){
  const NS='http://www.w3.org/2000/svg';
  // every stroke goes in first, then the scroll observers (which measure) are started
  [...document.querySelectorAll('main>.sect>.sec-head>h2')].map((h,i)=>{
   const sv=document.createElementNS(NS,'svg');sv.setAttribute('viewBox','0 0 200 12');sv.setAttribute('preserveAspectRatio','none');sv.setAttribute('aria-hidden','true');sv.setAttribute('class','swash');
   const p=document.createElementNS(NS,'path');p.setAttribute('d',i%2?'M3 7C38 2 64 11 101 6s63-5 96 2':'M3 8c30-6 58 2 92-2s70-6 102 1');sv.appendChild(p);h.appendChild(sv);return[h,p];})
  .forEach(([h,p])=>animate(AN.svg.createDrawable(p),{draw:['0 0','0 1'],ease:'inOut(2)',autoplay:AN.onScroll({target:h,enter:'bottom-=8% top',leave:'center+=10% bottom',sync:.25})}));
 }

 /* 4. filtering the library: the first screenful of cards cascades in from the centre */
 window.PXMotion={on,cards(els){if(!on||!els.length)return false;
  animate(els,{y:{from:26},scale:{from:.86},opacity:{from:0,duration:320},delay:stagger(18,{from:'first'}),duration:760,ease:'outElastic(1,.7)',
   onComplete:a=>els.forEach(el=>{el.style.transform='';el.style.opacity='';})});return true;}};
})();
