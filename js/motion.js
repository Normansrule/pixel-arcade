/* Motion layer for the hub, in the spirit of a modern animation library's own showcase: headings whose letters spring
   up one after another, numbers that count up, cards that cascade in when the shelf is filtered, and "the shelf in
   pixels", a wall of one dot per cartridge that ripples outward from wherever it is touched, a section rail down the
   right edge, and section titles underlined by a stroke that draws itself in step with the scroll.
   Built on the vendored anime.js (vendor/anime.umd.min.js, MIT). Decoration only: with reduced motion, without
   anime.js or without IntersectionObserver the page stays static and every control still works. */
(function(){
 const AN=window.anime,root=document.documentElement;
 const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const A=window.A,$=id=>document.getElementById(id);
 const on=!!(AN&&!RM&&window.IntersectionObserver);
 if(on)root.classList.add('mo');
 const{animate,stagger,createTimeline}=AN||{};
 const once=(els,fn,margin)=>{const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){io.unobserve(e.target);fn(e.target);}},{rootMargin:margin||'0px 0px -12% 0px'});els.forEach(el=>io.observe(el));};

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
  const n=parseInt(el.textContent,10);if(!(n>0))return;const o={v:0};
  animate(o,{v:n,duration:1400,ease:'out(4)',modifier:Math.round,onUpdate:()=>{el.textContent=o.v;}});},'0px');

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
  addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(fill);},{passive:true});addEventListener('resize',fill);fill();
 }

 /* 7. a hand-drawn stroke under each section title draws itself as the title scrolls up the screen (scroll-synced) */
 if(on&&AN.onScroll&&AN.svg&&AN.svg.createDrawable){
  document.querySelectorAll('main>.sect>.sec-head>h2').forEach((h,i)=>{
   const NS='http://www.w3.org/2000/svg',sv=document.createElementNS(NS,'svg');sv.setAttribute('viewBox','0 0 200 12');sv.setAttribute('preserveAspectRatio','none');sv.setAttribute('aria-hidden','true');sv.setAttribute('class','swash');
   const p=document.createElementNS(NS,'path');p.setAttribute('d',i%2?'M3 7C38 2 64 11 101 6s63-5 96 2':'M3 8c30-6 58 2 92-2s70-6 102 1');sv.appendChild(p);h.appendChild(sv);
   animate(AN.svg.createDrawable(p),{draw:['0 0','0 1'],ease:'inOut(2)',autoplay:AN.onScroll({target:h,enter:'bottom-=8% top',leave:'center+=10% bottom',sync:.25})});});
 }

 /* 4. filtering the library: the first screenful of cards cascades in from the centre */
 window.PXMotion={on,cards(els){if(!on||!els.length)return false;
  animate(els,{y:{from:26},scale:{from:.86},opacity:{from:0,duration:320},delay:stagger(18,{from:'first'}),duration:760,ease:'outElastic(1,.7)',
   onComplete:a=>els.forEach(el=>{el.style.transform='';el.style.opacity='';})});return true;}};
})();
