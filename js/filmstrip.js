/* Hub "Now showing" filmstrip + section fold-in reveals.
   Two reels of game frames drift in opposite directions; drag or scroll them, click a frame to play.
   Pauses on hover, focus and when off screen; no auto-drift with reduced motion.
   Fold-ins skip very tall sections (the library) so no giant layer is composited. */
(function(){
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function pick(games,n,seed){const a=games.slice();let s=seed;for(let i=a.length-1;i>0;i--){s=(s*16807)%2147483647;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a.slice(0,n);}
function frame(g,k){const b=document.createElement('button');b.type='button';b.className='frm';b.dataset.id=g.id;
 b.setAttribute('aria-label','Play '+g.name.toLowerCase());
 const no=String(k+1).padStart(2,'0');
 b.innerHTML='<span class="frm-pic"><img loading="lazy" decoding="async" width="320" height="240" alt=""></span><span class="frm-cap"><i>'+no+'A</i><b></b><em></em></span>';
 b.querySelector('img').src='docs/thumbs/'+g.id+'.jpg';b.querySelector('b').textContent=g.name;b.querySelector('em').textContent=(g.story||g.how||'').toLowerCase();
 b.addEventListener('click',()=>{if(b.closest('.film').dataset.dragged==='1')return;location.hash=g.id;});return b;}
function reel(el,list,dir){const track=document.createElement('div');track.className='film-track';
 list.forEach((g,k)=>track.appendChild(frame(g,k)));
 // second copy for a seamless loop (hidden from assistive tech and tab order)
 list.forEach((g,k)=>{const f=frame(g,k);f.tabIndex=-1;f.setAttribute('aria-hidden','true');track.appendChild(f);});
 el.appendChild(track);let hold=false,vis=false,x=0,down=null;
 el.addEventListener('pointerenter',()=>hold=true);el.addEventListener('pointerleave',()=>{hold=false;down=null;});
 el.addEventListener('focusin',()=>hold=true);el.addEventListener('focusout',()=>hold=false);
 el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button)return;down={x:e.clientX,s:el.scrollLeft,m:0};el.dataset.dragged='0';});
 addEventListener('pointerup',()=>{down=null;setTimeout(()=>{el.dataset.dragged='0';},0);});
 el.addEventListener('pointermove',e=>{if(!down||e.pointerType!=='mouse')return;const d=e.clientX-down.x;if(Math.abs(d)>4){el.dataset.dragged='1';el.scrollLeft=down.s-d;}});
 let raf=0;const wake=()=>{if(!raf&&vis&&!reduce)raf=requestAnimationFrame(tick);};
 if('IntersectionObserver' in window)new IntersectionObserver(es=>{vis=es[0].isIntersecting;wake();},{rootMargin:'100px'}).observe(el);else vis=true;
 if(dir<0)requestAnimationFrame(()=>{el.scrollLeft=track.scrollWidth/2;});
 // the reel only asks for frames while it is on screen (and never with reduced motion)
 let last=0;const tick=t=>{raf=0;if(!vis||reduce){last=0;return;}const dt=Math.min(50,t-(last||t));last=t;if(!hold&&!document.hidden){x+=dir*dt*.035;const w=track.scrollWidth/2;let s=el.scrollLeft+x|0;x-=(x|0);if(s>=w)s-=w;if(s<=0)s+=w;el.scrollLeft=s;}raf=requestAnimationFrame(tick);};
 wake();}
function build(){const host=document.getElementById('reel');if(!host||host.dataset.ready)return;const A=window.A;
 const gs=A.games.filter(g=>!g.href&&!g.img);host.dataset.ready='1';const day=Math.floor(Date.now()/864e5);
 const all=pick(gs,36,day%2147483646+1);const cnt=host.querySelector('.cnt');if(cnt)cnt.textContent=gs.length+' cabinets';
 reel(host.querySelector('[data-row="0"]'),all.slice(0,18),1);reel(host.querySelector('[data-row="1"]'),all.slice(18),-1);}
function folds(){const els=[...document.querySelectorAll('main .sect')];if(reduce||!('IntersectionObserver' in window))return;
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{rootMargin:'0px 0px -8% 0px',threshold:.02});
 els.forEach(el=>{const r=el.getBoundingClientRect();if(r.top<innerHeight||r.height>innerHeight*2.5)return;el.classList.add('fold');io.observe(el);});}
function wait(n){if(window.A&&A.games&&A.games.length>400&&A.games.some(g=>g.story)){build();return;}if(n<200)setTimeout(()=>wait(n+1),100);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{folds();wait(0);});else{folds();wait(0);}
})();
