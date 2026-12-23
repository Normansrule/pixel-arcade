/* PIXEL ARCADE - afterglow pack (round 50): ten new cabinets. Golf round planets, a rail switchyard, a polarity magnet
   crane, a night ferry, a searchlight heist, a domino-chain puzzle, a rowing race, kite fighting, a high-wire walk and a
   swinging tower crane. Every one runs on the round clock and ends on the results screen; the versus ones have CPUs. */
(function(){'use strict';const A=window.A,{W,H}=A,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0),TAU=Math.PI*2,hyp=Math.hypot;
const tu=(a,b)=>a>b?'TIME UP - '+A.win(0):b>a?'TIME UP - '+A.win(1):'TIME UP - DRAW';
const hash=(i,j)=>{let h=(i*374761393+j*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
const rg=(x0,y0,r0,x1,y1,r1,cs)=>{const gr=A.c.createRadialGradient(x0,y0,r0,x1,y1,r1);if(!gr)return cs[1];cs.forEach((c,i)=>gr.addColorStop(i/(cs.length-1),c));return gr;};
const T=(s,x,y,col,sc,al)=>X.ot(s,x,y,col,sc||1,al);
const hearts=(n,x,y=8)=>{for(let i=0;i<3;i++)X.heart(x+i*12,y,1,i<n?'#ff4f6d':'rgba(255,255,255,.2)');};
const segX=(a,b,c,d)=>{const d1=(b.x-a.x)*(d.y-c.y)-(b.y-a.y)*(d.x-c.x);if(!d1)return null;const u=((c.x-a.x)*(d.y-c.y)-(c.y-a.y)*(d.x-c.x))/d1,v=((c.x-a.x)*(b.y-a.y)-(c.y-a.y)*(b.x-a.x))/d1;return u>0&&u<1&&v>0&&v<1?{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,u,v}:null;};
const space=key=>X.cache(key,()=>{const c=A.c;X.vg(0,0,W,H,['#05060f','#0b1030','#140c2a']);X.stars(140,7,W,H,H,1);c.save();c.globalCompositeOperation='lighter';X.glow(250,50,120,'#5a3aa8',.25);X.glow(60,200,110,'#1a6a9a',.22);c.restore();});

/* ================= GRAVITY PUTT ================= */
// golf around planets: every planet pulls the ball, bounces it off its surface, and the cup floats in space
A.add({id:'gravityputt',name:'GRAVITY PUTT',cat:'SPORTS',time:300,tags:'golf space planets gravity putt orbit slingshot',how:'LEFT/RIGHT AIM, UP/DOWN POWER, A PUTTS. PLANETS PULL THE BALL. SINK 9 HOLES UNDER PAR.',make(){
 const g={over:null,score:0},fx=X.fx();
 const HOLES=[{b:[30,200],c:[290,40],p:[[160,120,26,1]],par:2},{b:[30,120],c:[290,120],p:[[160,120,30,1.3]],par:2},{b:[40,210],c:[280,30],p:[[110,90,22,1],[220,170,24,1]],par:3},
  {b:[160,220],c:[160,24],p:[[160,120,34,1.6]],par:3},{b:[30,40],c:[290,210],p:[[110,150,20,1],[200,80,20,1],[250,170,14,.7]],par:3},{b:[20,120],c:[300,120],p:[[100,60,18,.9],[160,180,24,1.2],[230,70,18,.9]],par:3},
  {b:[160,120],c:[300,30],p:[[90,60,22,1.2],[230,180,30,1.6]],par:3},{b:[25,215],c:[160,120],p:[[160,120,40,-1.4],[60,60,16,.8],[270,200,16,.8]],par:4},{b:[30,30],c:[290,210],p:[[90,170,18,1],[160,60,22,1.1],[230,170,18,1],[160,190,12,.6]],par:4}];
 let hole=0,ball,vel,ang=-.6,pow=.5,moving=false,strokes=0,total=0,last,trail=[],sunk=0,msg='';
 const P=()=>HOLES[hole].p.map(([x,y,r,m])=>({x,y,r,m}));let planets=P();
 const reset=()=>{const h=HOLES[hole];ball={x:h.b[0],y:h.b[1]};vel={x:0,y:0};moving=false;strokes=0;planets=P();last={...ball};trail=[];ang=Math.atan2(h.c[1]-h.b[1],h.c[0]-h.b[0]);};reset();
 // one physics step; returns 'sunk' | 'out' | null
 const step=(b,v)=>{for(const p of planets){const dx=p.x-b.x,dy=p.y-b.y,d2=dx*dx+dy*dy,d=Math.sqrt(d2),f=Math.abs(p.m)*.55*p.r*p.r/Math.max(d2,p.r*p.r)/d*(p.m<0?-1:1);v.x+=dx*f*.06;v.y+=dy*f*.06;}
  b.x+=v.x;b.y+=v.y;
  for(const p of planets){const dx=b.x-p.x,dy=b.y-p.y,d=hyp(dx,dy),R=p.r+2.5;if(d<R){const nx=dx/d,ny=dy/d;b.x=p.x+nx*R;b.y=p.y+ny*R;const vn=v.x*nx+v.y*ny;if(vn<0){v.x-=1.6*vn*nx;v.y-=1.6*vn*ny;v.x*=.82;v.y*=.82;}}}
  const c=HOLES[hole].c,dc=hyp(b.x-c[0],b.y-c[1]),sp=hyp(v.x,v.y);if(dc<6){if(sp<2.6)return'sunk';v.x+=(c[0]-b.x)*.05;v.y+=(c[1]-b.y)*.05;}
  if(b.x<-30||b.x>W+30||b.y<-30||b.y>H+30)return'out';return null;};
 g.update=()=>{if(g.over)return;const k=A.in(0),h=A.hit(0);if(sunk){sunk--;if(!sunk){if(hole+1>=HOLES.length){g.over='COURSE COMPLETE · '+total+' STROKES';return;}hole++;reset();}return;}
  if(!moving){ang+=ax(k)*.03;pow=cl(pow-ay(k)*.012,.1,1);if(h.a){moving=true;strokes++;last={...ball};vel={x:Math.cos(ang)*pow*5.2,y:Math.sin(ang)*pow*5.2};S('blip');trail=[];}}
  else{let r=null;for(let i=0;i<4&&!r;i++){r=step(ball,vel);}if(A.t%2===0){trail.push({x:ball.x,y:ball.y});if(trail.length>40)trail.shift();}
   if(r==='sunk'){const par=HOLES[hole].par,d=strokes-par;total+=strokes;const pts=Math.max(50,(4-d)*100);g.score+=pts;msg=strokes===1?'HOLE IN ONE!':d<=-2?'EAGLE':d===-1?'BIRDIE':d===0?'PAR':d===1?'BOGEY':'+'+d;fx.pop(HOLES[hole].c[0],HOLES[hole].c[1]-14,msg+' +'+pts,'#ffe07a');fx.ring(HOLES[hole].c[0],HOLES[hole].c[1],'#ffe07a',30);S('win');sunk=80;moving=false;}
   else if(r==='out'){strokes++;fx.pop(ball.x<0?20:ball.x>W?W-20:ball.x,ball.y<0?20:ball.y>H?H-20:ball.y,'LOST IN SPACE +1','#ff8a7a');S('lose');ball={...last};vel={x:0,y:0};moving=false;}
   else if(hyp(vel.x,vel.y)<.05&&A.t%10===0){const rest=planets.some(p=>hyp(ball.x-p.x,ball.y-p.y)<p.r+4);if(rest){moving=false;vel={x:0,y:0};}}
   if(strokes>=10&&moving===false&&!sunk){total+=12;fx.pop(160,110,'PICKED UP','#ff8a7a');sunk=60;}}};
 g.draw=()=>{const c=A.c;space('gp_space');const hh=HOLES[Math.min(hole,HOLES.length-1)];
  for(const p of planets){X.glow(p.x,p.y,p.r*1.9,p.m<0?'#ff5aa8':'#5ab4ff',.18);const pal=p.m<0?['#ffb0d8','#c83a8a','#4a0a3a']:p.r>28?['#ffe0a8','#d8843a','#5a2a1a']:p.r>18?['#b8ffd8','#3aa86a','#0a3a2a']:['#d8e0ff','#7a84c8','#2a2a5a'];
   c.fillStyle=rg(p.x-p.r*.4,p.y-p.r*.4,1,p.x,p.y,p.r,pal);c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill();c.save();c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.clip();c.globalAlpha=.18;for(let i=0;i<4;i++){c.fillStyle=i%2?'#fff':'#000';c.fillRect(p.x-p.r,p.y-p.r*.6+i*p.r*.4,p.r*2,p.r*.14);}c.restore();
   if(p.m<0)T('REPEL',p.x,p.y-3,'#fff',1,'c');}
  // the cup: a ring portal with a flag
  const[cx,cy]=hh.c;X.glow(cx,cy,18,'#ffe07a',.4);c.strokeStyle='#ffe07a';c.lineWidth=2;c.beginPath();c.ellipse(cx,cy,7,4,0,0,TAU);c.stroke();X.ell(cx,cy,5,2.6,'#000');c.strokeStyle='#ddd';c.lineWidth=1;c.beginPath();c.moveTo(cx+5,cy);c.lineTo(cx+5,cy-18);c.stroke();X.poly([[cx+5,cy-18],[cx+16,cy-14],[cx+5,cy-10]],'#ff4f6d');
  for(let i=1;i<trail.length;i++){c.globalAlpha=i/trail.length*.5;c.strokeStyle='#8ad8ff';c.beginPath();c.moveTo(trail[i-1].x,trail[i-1].y);c.lineTo(trail[i].x,trail[i].y);c.stroke();}c.globalAlpha=1;
  if(!moving&&!sunk){// predicted line for the first stretch
   const b={...ball},v={x:Math.cos(ang)*pow*5.2,y:Math.sin(ang)*pow*5.2};c.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<70;i++){if(step(b,v))break;if(i%5===0)c.fillRect(b.x-.5,b.y-.5,1.5,1.5);}
   X.meter(8,H-14,60,6,pow,'#ffe07a');T('POWER',8,H-24,'#aab',1);}
  X.orb(ball.x,ball.y,3,'#ffffff');
  X.panel(W-118,4,114,20);T(`HOLE ${Math.min(hole+1,9)}/9  PAR ${hh.par}  STROKE ${strokes}`,W-112,11,'#fff',1);T('SCORE '+g.score,6,6,'#ffe07a',1);fx.draw();};
 g.timeUp=()=>'TIME UP · '+(hole)+' HOLES PLAYED';
 return g;}});

/* ================= SWITCHYARD ================= */
// trains roll in from the left; flip the points so each one reaches the platform of its own colour
A.add({id:'switchyard',name:'SWITCHYARD',cat:'PUZZLE',time:240,tags:'trains railway points switches routing sorting colour',how:'UP/DOWN PICKS A SWITCH, A FLIPS IT (OR CLICK). SEND EVERY TRAIN TO ITS COLOUR. 3 MISTAKES.',make(){
 const g={over:null,score:0},fx=X.fx();const COLS=['#ff5a5a','#ffd24a','#4ad88a','#4a9aff'];
 // track graph: entry -> S0 -> (S1 | S2) -> stations
 const N={in:{x:-10,y:120},s0:{x:74,y:120},s1:{x:150,y:66},s2:{x:150,y:174},a:{x:300,y:36},b:{x:300,y:96},c:{x:300,y:144},d:{x:300,y:204}};
 const SW=['s0','s1','s2'],st={s0:0,s1:0,s2:0},NEXT={s0:['s1','s2'],s1:['a','b'],s2:['c','d']},STC={a:0,b:1,c:2,d:3};
 let this_m=false,sel=0,trains=[],t=0,lives=3,spawnT=60,speed=.9,combo=0;
 const route=(from,to)=>{const a=N[from],b=N[to];return{a,b,len:hyp(b.x-a.x,b.y-a.y)};};
 const spawn=()=>{const col=ri(4);trains.push({col,from:'in',to:'s0',d:0,gold:Math.random()<.12,len:3});};
 g.update=()=>{t++;const h=A.hit(0);if(h.u)sel=(sel+2)%3;if(h.d)sel=(sel+1)%3;if(h.a){st[SW[sel]]^=1;S('blip');}
  if(A.mouse.down&&!this_m){const m=A.mouse;for(let i=0;i<3;i++){const n=N[SW[i]];if(hyp(m.x-n.x,m.y-n.y)<16){sel=i;st[SW[i]]^=1;S('blip');}}}
  this_m=A.mouse.down;if(--spawnT<=0){spawn();spawnT=Math.max(70,150-t/30|0);speed=Math.min(1.9,.9+t/6000);}
  for(const tr of trains){const r=route(tr.from,tr.to);tr.d+=speed*(tr.gold?1.25:1);if(tr.d>=r.len){tr.d-=r.len;tr.from=tr.to;
    if(NEXT[tr.from]){tr.to=NEXT[tr.from][st[tr.from]];}else{const ok=STC[tr.from]===tr.col;tr.done=1;const n=N[tr.from];
     if(ok){combo++;const pts=(tr.gold?50:20)+combo*2;g.score+=pts;fx.pop(n.x-30,n.y-10,'+'+pts,COLS[tr.col]);fx.spark(n.x-6,n.y,COLS[tr.col],10);S('coin');}
     else{combo=0;lives--;fx.pop(n.x-40,n.y-10,'WRONG PLATFORM','#ff6a6a');A.shake=4;S('hit');if(lives<=0)g.over='DEPOT CLOSED';}}}}
  trains=trains.filter(tr=>!tr.done);
  // crash: two trains too close on the same segment
  for(let i=0;i<trains.length;i++)for(let j=i+1;j<trains.length;j++){const p=trains[i],q=trains[j];if(p.from===q.from&&p.to===q.to&&Math.abs(p.d-q.d)<14){const r=route(p.from,p.to);const back=p.d<q.d?p:q;back.d=Math.max(0,back.d-speed);}}};
 const pos=tr=>{const r=route(tr.from,tr.to),f=r.len?tr.d/r.len:0;return{x:r.a.x+(r.b.x-r.a.x)*f,y:r.a.y+(r.b.y-r.a.y)*f,a:Math.atan2(r.b.y-r.a.y,r.b.x-r.a.x)};};
 const rail=(a,b,c)=>{const L=hyp(b.x-a.x,b.y-a.y),nx=-(b.y-a.y)/L*3,ny=(b.x-a.x)/L*3;for(let s=0;s<L;s+=6){const x=a.x+(b.x-a.x)*s/L,y=a.y+(b.y-a.y)*s/L;c.strokeStyle='#5a3a24';c.lineWidth=2;c.beginPath();c.moveTo(x-nx*1.6,y-ny*1.6);c.lineTo(x+nx*1.6,y+ny*1.6);c.stroke();}
  c.strokeStyle='#b8c0c8';c.lineWidth=1;for(const k of[-1,1]){c.beginPath();c.moveTo(a.x+nx*k,a.y+ny*k);c.lineTo(b.x+nx*k,b.y+ny*k);c.stroke();}};
 g.draw=()=>{const c=A.c;X.cache('sy_bg',()=>{const c=A.c;X.vg(0,0,W,H,['#3a4a32','#2e3c28','#26321f']);for(let i=0;i<500;i++){c.fillStyle=`rgba(${hash(i,3)<.5?'20,30,10':'90,110,60'},.35)`;c.fillRect(hash(i,1)*W,hash(i,2)*H,1,1);}
   c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=7;});
  for(const[f,t2]of[['in','s0'],['s0','s1'],['s0','s2'],['s1','a'],['s1','b'],['s2','c'],['s2','d']])rail(N[f],N[t2],c);
  for(const s in STC){const n=N[s];X.block(n.x-8,n.y-12,26,24,COLS[STC[s]],3);X.rr(n.x-6,n.y-9,22,4,1,'rgba(255,255,255,.35)');T(['A','B','C','D'][STC[s]],n.x+5,n.y+3,'#111',1,'c');}
  SW.forEach((s,i)=>{const n=N[s],to=N[NEXT[s][st[s]]];c.strokeStyle=i===sel?'#ffe07a':'#fff';c.lineWidth=3;c.beginPath();c.moveTo(n.x,n.y);c.lineTo(n.x+(to.x-n.x)*.18,n.y+(to.y-n.y)*.18);c.stroke();
   X.disc(n.x,n.y,6,i===sel?'#ffe07a':'#30383a');X.disc(n.x,n.y,3,'#fff');if(i===sel){c.strokeStyle='rgba(255,224,122,.6)';c.lineWidth=1;c.beginPath();c.arc(n.x,n.y,11+Math.sin(t*.2),0,TAU);c.stroke();}});
  for(const tr of trains){const p=pos(tr);c.save();c.translate(p.x,p.y);c.rotate(p.a);for(let k=2;k>=0;k--){const x=-k*11;X.shadow(x,4,6,2,.3);X.block(x-5,-4,10,8,k===0?'#2a2a32':COLS[tr.col],2);if(k===0){X.disc(x+4,0,1.6,'#ffe9a0');}if(tr.gold&&k===1)X.rr(x-4,-1,8,2,1,'#ffe07a');}c.restore();
   if(A.t%8<4&&p.x>4){c.globalAlpha=.4;X.disc(p.x-30*Math.cos(p.a),p.y-30*Math.sin(p.a)-6,2,'#ddd');c.globalAlpha=1;}}
  hearts(lives,6,8);T('SCORE '+g.score,W-6,6,'#ffe07a',1,'r');if(combo>2)T('CHAIN x'+combo,W-6,16,'#8ad8ff',1,'r');fx.draw();};
 return g;}});

/* ================= MAGNET MINER ================= */
// a magnet on a cable: flip its polarity to pull up ore of the opposite charge and push away mines of the same charge
A.add({id:'magnetminer',name:'MAGNET MINER',cat:'CLASSICS',time:180,tags:'magnet polarity mining crane claw ore gems mines',how:'LEFT/RIGHT MOVES THE CRANE, HOLD A TO LOWER, B FLIPS POLARITY. OPPOSITES ATTRACT. 3 LIVES.',make(){
 const g={over:null,score:0},fx=X.fx(),TOP=40;let cx=160,cy=TOP+10,pol=1,items=[],lives=3,held=[],t=0,inv=0;
 const add=()=>{const r=Math.random();const kind=r<.18?'mine':r<.3?'gem':r<.5?'gold':'ore';items.push({kind,x:20+rnd(W-40),y:90+rnd(130),vx:(Math.random()-.5)*.3,vy:0,q:Math.random()<.5?1:-1,v:kind==='gem'?60:kind==='gold'?35:kind==='ore'?15:0,r:kind==='mine'?7:kind==='gem'?4:6});};
 for(let i=0;i<12;i++)add();
 g.update=()=>{t++;if(inv)inv--;const k=A.in(0),h=A.hit(0);cx=cl(cx+ax(k)*2.2,12,W-12);if(h.b){pol=-pol;S('blip');fx.ring(cx,cy,pol>0?'#ff5a5a':'#5a9aff',16);}
  cy=k.a?Math.min(H-12,cy+1.6):Math.max(TOP+10,cy-2.2);
  for(const it of items){if(it.held)continue;const dx=cx-it.x,dy=cy-it.y,d=Math.max(6,hyp(dx,dy));if(d<70){const f=(it.q===pol?-1:1)*(it.kind==='mine'?1.3:1)*28/(d*d);it.vx+=dx/d*f;it.vy+=dy/d*f;}
   it.vx*=.96;it.vy*=.96;it.vy+=Math.sin(t*.02+it.x)*.003;it.x=cl(it.x+it.vx,8,W-8);it.y=cl(it.y+it.vy,TOP+30,H-8);
   if(hyp(cx-it.x,cy-it.y)<it.r+5){if(it.kind==='mine'){if(!inv){lives--;inv=60;fx.spark(it.x,it.y,'#ffb04a',24);fx.flash('#ffb04a',6);A.shake=6;S('boom');it.dead=1;held=[];if(lives<=0){g.over='CABLE SNAPPED';return;}}}
    else if(it.q!==pol){it.held=1;held.push(it);S('pick');}}}
  for(const it of held){it.x+=(cx-it.x)*.4;it.y+=(cy+6-it.y)*.4;}
  if(cy<=TOP+11&&held.length){let pts=0;for(const it of held){pts+=it.v;it.dead=1;}pts=Math.round(pts*(1+(held.length-1)*.25));g.score+=pts;fx.pop(cx,TOP,'+'+pts,'#ffe07a');S('coin');held=[];}
  items=items.filter(i=>!i.dead);while(items.length<12)add();};
 g.draw=()=>{const c=A.c;X.cache('mm_bg',()=>{const c=A.c;X.vg(0,0,W,TOP+20,['#7aa8d8','#b8d4ea']);X.hills(TOP+18,8,'#6a8a4a',0,.04,2);X.vg(0,TOP+20,W,H-TOP-20,['#5a3a24','#3a2416','#1e120a']);
   for(let i=0;i<260;i++){c.fillStyle=`rgba(${hash(i,5)<.5?'0,0,0':'140,100,60'},${.2+hash(i,6)*.3})`;const s=1+hash(i,7)*3;c.fillRect(hash(i,1)*W,TOP+24+hash(i,2)*(H-TOP),s,s*.6);}
   X.vg(0,TOP+18,W,6,['#2a4a1a','#5a3a24']);c.fillStyle='#4a4a52';c.fillRect(0,TOP-6,W,5);});
  X.glow(cx,cy,60,pol>0?'#ff5a5a':'#5a9aff',.12+Math.sin(t*.2)*.03);
  for(const it of items){const col=it.q>0?'#ff6a6a':'#6aa8ff';if(it.kind==='mine'){X.disc(it.x,it.y,it.r,'#2a2a2e');for(let a=0;a<8;a++){const q=a/8*TAU+t*.01;X.disc(it.x+Math.cos(q)*(it.r+2),it.y+Math.sin(q)*(it.r+2),1.4,'#4a4a52');}X.disc(it.x,it.y,2.4,col);}
   else if(it.kind==='gem')X.gem(it.x,it.y,it.r+1,'#c87aff');else X.orb(it.x,it.y,it.r,it.kind==='gold'?'#ffcf4a':'#9a8a7a');
   if(it.kind!=='mine')T(it.q>0?'+':'-',it.x,it.y-it.r-5,col,1,'c');}
  c.strokeStyle='#ccc';c.lineWidth=1;c.beginPath();c.moveTo(cx,TOP-4);c.lineTo(cx,cy-6);c.stroke();X.block(cx-14,TOP-12,28,8,'#e8a23a',2);
  X.rr(cx-9,cy-6,18,9,3,pol>0?'#d83a3a':'#3a6ad8');X.rr(cx-9,cy+1,6,6,1,'#c8c8d0');X.rr(cx+3,cy+1,6,6,1,'#c8c8d0');T(pol>0?'N':'S',cx,cy-2,'#fff',1,'c');
  if(inv&&t%6<3){c.globalAlpha=.4;X.disc(cx,cy,10,'#fff');c.globalAlpha=1;}
  hearts(lives,6,8);T('SCORE '+g.score,W-6,6,'#ffe07a',1,'r');T(held.length?'REEL IT IN!':'',160,TOP+26,'#fff',1,'c');fx.draw();};
 return g;}});

/* ================= LANTERN FERRY ================= */
// a night ferry across a fast river: pick up waiting passengers and land them at the dock with their lantern colour
A.add({id:'lanternferry',name:'LANTERN FERRY',cat:'ACTION',time:180,tags:'boat ferry river night current passengers docking logs',how:'ARROWS STEER THE FERRY. STOP GENTLY AT A DOCK TO BOARD OR LAND PASSENGERS. MIND THE LOGS.',make(){
 const g={over:null,score:0},fx=X.fx(),TB=46,BB=196,COLS=['#ff6a4a','#ffd24a','#6ad8ff','#c88aff'];
 const docks=[];for(let i=0;i<4;i++){docks.push({x:40+i*80,y:TB,side:0,col:i,q:[]});docks.push({x:40+i*80,y:BB,side:1,col:(i+2)%4,q:[]});}
 let b={x:160,y:120,vx:0,vy:0,a:-Math.PI/2},cargo=[],logs=[],hull=3,t=0,inv=0,flow=.55;
 const want=()=>{const d=docks[ri(docks.length)];const targets=docks.filter(o=>o.side!==d.side);d.q.length<3&&d.q.push({to:targets[ri(targets.length)].col,wait:0});};for(let i=0;i<5;i++)want();
 g.update=()=>{t++;if(inv)inv--;const k=A.in(0);flow=.55+Math.sin(t*.004)*.2;b.vx+=ax(k)*.07;b.vy+=ay(k)*.07;b.vx+=(flow*(1-Math.abs(b.y-121)/80)-b.vx)*.01;b.vx*=.985;b.vy*=.97;
  if(ax(k)||ay(k))b.a=Math.atan2(b.vy,b.vx);b.x=cl(b.x+b.vx,10,W-10);b.y=cl(b.y+b.vy,TB+8,BB-8);if(b.x<=10||b.x>=W-10)b.vx*=-.4;
  if(t%Math.max(40,90-t/80|0)===0)logs.push({x:-20,y:TB+18+rnd(BB-TB-36),l:14+rnd(16),v:flow+rnd(.4),r:rnd(.4)-.2});
  for(const l of logs){l.x+=l.v;if(!inv&&Math.abs(b.x-l.x)<l.l/2+6&&Math.abs(b.y-l.y)<7){hull--;inv=70;b.vx=-b.vx*.5+l.v;b.vy*=-1;A.shake=5;S('hit');fx.debris(b.x,b.y,'#8a5a3a',8);fx.pop(b.x,b.y-12,'CRUNCH','#ff8a6a');if(hull<=0){g.over='FERRY SANK';return;}}}
  logs=logs.filter(l=>l.x<W+30);if(t%100===0)want();
  const sp=hyp(b.vx,b.vy);for(const d of docks){if(Math.abs(b.x-d.x)<14&&Math.abs(b.y-d.y)<16&&sp<.9){
   const off=cargo.filter(p=>p.to===d.col);if(off.length){cargo=cargo.filter(p=>p.to!==d.col);let pts=0;for(const p of off)pts+=Math.max(10,40-(p.wait/60|0));g.score+=pts;fx.pop(d.x,d.y+(d.side?-16:16),'+'+pts,COLS[d.col]);S('coin');}
   while(d.q.length&&cargo.length<4){cargo.push(d.q.shift());S('pick');}}
   for(const p of d.q)p.wait++;}
  for(const p of cargo)p.wait++;};
 g.draw=()=>{const c=A.c;X.cache('lf_bg',()=>{const c=A.c;X.vg(0,0,W,TB,['#0a1022','#16203a']);X.vg(0,BB,W,H-BB,['#16203a','#0a1022']);for(let i=0;i<60;i++){X.disc(hash(i,1)*W,hash(i,2)*(TB-14)+4,1+hash(i,3)*2.4,'#0c1a12');X.disc(hash(i,4)*W,BB+12+hash(i,5)*30,1+hash(i,6)*2.4,'#0c1a12');}
   for(let i=0;i<8;i++){X.block(10+i*40,6,16,12,'#1a2236',2);X.rr(14+i*40,9,3,3,0,hash(i,9)<.6?'#ffcf6a':'#2a3048');}});
  X.water(0,TB,W,BB-TB,'#0c1e3a','#123058',t*.5);c.strokeStyle='rgba(140,180,255,.12)';for(let i=0;i<14;i++){const y=TB+8+i*11,o=(t*flow*1.5+i*37)%W;c.beginPath();c.moveTo(o,y);c.lineTo(o+18,y);c.stroke();}
  for(const d of docks){X.wood(d.x-12,d.side?BB-4:TB-4,24,8,'#6a4a2a');c.strokeStyle='#444';c.beginPath();c.moveTo(d.x+10,d.side?BB:TB);c.lineTo(d.x+10,d.side?BB+14:TB-14);c.stroke();X.glow(d.x+10,d.side?BB+14:TB-14,12,COLS[d.col],.5);X.disc(d.x+10,d.side?BB+14:TB-14,2.4,COLS[d.col]);
   d.q.forEach((p,i)=>{const px=d.x-8+i*6,py=d.side?BB+8:TB-10;X.disc(px,py-4,2,'#f2c29a');X.rr(px-2,py-2,4,6,1,'#3a3a4a');X.disc(px+2,py-7,1.2,COLS[p.to]);});}
  for(const l of logs){c.save();c.translate(l.x,l.y);c.rotate(l.r);X.rr(-l.l/2,-3.5,l.l,7,3.5,'#5a3a22');X.rr(-l.l/2,-3.5,l.l,2,1,'#7a5432');X.ell(l.l/2,0,2,3.5,'#a88058');c.restore();}
  X.glow(b.x,b.y,46,'#ffcf6a',.22);c.save();c.translate(b.x,b.y);c.rotate(b.a);X.shadow(0,3,13,5,.35);X.rr(-13,-6,26,12,5,'#d8c8a8');X.rr(-9,-4,14,8,2,'#8a5a3a');X.disc(8,0,2,'#ffe9a0');
  cargo.forEach((p,i)=>X.disc(-6+i*4,0,1.6,COLS[p.to]));c.restore();if(inv&&t%6<3){c.globalAlpha=.5;X.disc(b.x,b.y,12,'#fff');c.globalAlpha=1;}
  X.vignette(.5);T('HULL',6,6,'#aab',1);for(let i=0;i<3;i++)X.rr(32+i*10,5,8,6,1,i<hull?'#ffcf6a':'rgba(255,255,255,.15)');T('SCORE '+g.score,W-6,6,'#ffe07a',1,'r');T('ABOARD '+cargo.length+'/4',W-6,BB+30,'#cde',1,'r');fx.draw();};
 return g;}});

/* ================= SEARCHLIGHT ================= */
// a night courtyard: sweeping searchlights and patrolling guards with torches; crates cast shadows you can hide in
A.add({id:'searchlight',name:'SEARCHLIGHT',cat:'ACTION',time:180,tags:'stealth heist sneak night guards searchlight gems',how:'ARROWS SNEAK, HOLD A TO CREEP. TAKE THE GEMS TO THE VAN. STAY OUT OF THE LIGHT.',make(){
 const g={over:null,score:0},fx=X.fx();let lvl=0,p,gems,crates,lights,guards,alarm=0,lives=3,bag=0,t=0,banner=90;
 const boxHit=(x,y,b)=>x>b.x&&x<b.x+b.w&&y>b.y&&y<b.y+b.h;
 const build=()=>{lvl++;p={x:16,y:H-20};bag=0;alarm=0;crates=[];for(let i=0;i<6+lvl;i++){const w=14+ri(16),h=12+ri(14);crates.push({x:40+rnd(W-80-w),y:30+rnd(H-70-h),w,h});}
  gems=[];for(let i=0;i<3+Math.min(4,lvl);i++){let gx,gy,k=0;do{gx=30+rnd(W-60);gy=24+rnd(H-60);k++;}while(crates.some(b=>boxHit(gx,gy,{x:b.x-4,y:b.y-4,w:b.w+8,h:b.h+8}))&&k<40);gems.push({x:gx,y:gy});}
  lights=[];for(let i=0;i<1+Math.min(3,lvl>>1);i++)lights.push({x:60+i*100+rnd(40),y:6,a:Math.PI/2,sp:.008+lvl*.002,arc:1+rnd(.6),len:150,w:.22,ph:rnd(6)});
  guards=[];for(let i=0;i<Math.min(4,lvl);i++){const y=50+i*44;guards.push({x:40,y,dir:1,a:0,min:30,max:W-40,sp:.45+lvl*.05});}banner=90;};build();
 const visible=(x,y,ox,oy,a,len,w)=>{const dx=x-ox,dy=y-oy,d=hyp(dx,dy);if(d>len)return false;let da=Math.atan2(dy,dx)-a;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)>w)return false;
  for(const b of crates){for(let s=.15;s<1;s+=.1){if(boxHit(ox+dx*s,oy+dy*s,b))return false;}}return true;};
 g.update=()=>{t++;if(banner)banner--;const k=A.in(0),sp=k.a?.5:1.1;const nx=cl(p.x+ax(k)*sp,6,W-6),ny=cl(p.y+ay(k)*sp,6,H-6);if(!crates.some(b=>boxHit(nx,p.y,b)))p.x=nx;if(!crates.some(b=>boxHit(p.x,ny,b)))p.y=ny;
  for(const l of lights)l.a=Math.PI/2+Math.sin(t*l.sp+l.ph)*l.arc;
  for(const gd of guards){gd.x+=gd.dir*gd.sp;if(gd.x>gd.max||gd.x<gd.min)gd.dir*=-1;gd.a=gd.dir>0?0:Math.PI;if(crates.some(b=>boxHit(gd.x+gd.dir*6,gd.y,b)))gd.dir*=-1;}
  let seen=lights.some(l=>visible(p.x,p.y,l.x,l.y,l.a,l.len,l.w))||guards.some(gd=>visible(p.x,p.y,gd.x,gd.y,gd.a,60,.5));
  if(!seen&&!k.a&&(ax(k)||ay(k)))seen=guards.some(gd=>hyp(p.x-gd.x,p.y-gd.y)<22);         // footsteps heard close by
  alarm=seen?alarm+.025:Math.max(0,alarm-.006);
  if(alarm>=1){lives--;S('lose');A.shake=6;fx.flash('#ff3a3a',10);fx.pop(p.x,p.y-10,'SPOTTED!','#ff6a6a');if(lives<=0){g.over='CAUGHT RED-HANDED';return;}p={x:16,y:H-20};alarm=0;bag=Math.floor(bag/2);}
  for(const gm of gems)if(!gm.got&&hyp(p.x-gm.x,p.y-gm.y)<8){gm.got=1;bag++;g.score+=10;S('coin');fx.spark(gm.x,gm.y,'#8affff',10);fx.pop(gm.x,gm.y-8,'GEM +10','#8affff');}
  if(p.x<26&&p.y>H-30&&bag){const pts=bag*50*lvl;g.score+=pts;fx.pop(30,H-40,'+'+pts,'#ffe07a');S('win');bag=0;if(gems.every(gm=>gm.got)){g.score+=200;build();}}};
 g.draw=()=>{const c=A.c;X.vg(0,0,W,H,['#1a1f2a','#14181f']);for(let i=0;i<20;i++)for(let j=0;j<15;j++){c.fillStyle=(i+j)%2?'#1c212c':'#181c26';c.fillRect(i*16,j*16,16,16);}
  X.rr(4,H-30,26,24,3,'#2a2a3a');T('VAN',17,H-22,'#ffe07a',1,'c');
  c.save();c.globalCompositeOperation='lighter';
  const cone=(ox,oy,a,len,w,col,al)=>{const gr=c.createRadialGradient(ox,oy,4,ox,oy,len);if(!gr)return;gr.addColorStop(0,col.replace('A',al));gr.addColorStop(1,col.replace('A',0));c.fillStyle=gr;c.beginPath();c.moveTo(ox,oy);c.arc(ox,oy,len,a-w,a+w);c.closePath();c.fill();};
  for(const l of lights)cone(l.x,l.y,l.a,l.len,l.w,'rgba(255,250,210,A)',.55);for(const gd of guards)cone(gd.x,gd.y,gd.a,60,.5,'rgba(255,220,140,A)',.45);c.restore();
  for(const b of crates){X.soft(b.x+3,b.y+4,b.w,b.h,2,.45,0);X.wood(b.x,b.y,b.w,b.h,'#6a4a2e');c.strokeStyle='rgba(0,0,0,.35)';c.strokeRect(b.x+.5,b.y+.5,b.w-1,b.h-1);}
  for(const gm of gems)if(!gm.got)X.gem(gm.x,gm.y,4,'#6affff');
  for(const l of lights){X.disc(l.x,l.y,6,'#3a3a44');X.disc(l.x,l.y+2,3,'#fff6c8');}
  for(const gd of guards){X.shadow(gd.x,gd.y+5,5,2,.4);X.disc(gd.x,gd.y,5,'#2a3a6a');X.disc(gd.x+gd.dir*2,gd.y-1,2.6,'#f2c29a');X.rr(gd.x-4,gd.y-6,8,2,1,'#1a1a2a');}
  X.shadow(p.x,p.y+4,4,1.6,.4);X.disc(p.x,p.y,4,'#111');X.rr(p.x-3,p.y-2,6,2,1,'#e8e8e8');
  X.meter(W-86,6,80,6,alarm,alarm>.6?'#ff4a4a':'#ffb04a');T('ALARM',W-90,7,'#aab',1,'r');hearts(lives,6,8);T(`LVL ${lvl}  BAG ${bag}  SCORE ${g.score}`,46,6,'#ffe07a',1);
  if(banner)T('NIGHT '+lvl+' · '+gems.filter(x=>!x.got).length+' GEMS',160,110,'#fff',2,'c');X.vignette(.6);fx.draw();};
 return g;}});

/* ================= DOMINO CHAIN ================= */
// place dominoes so that one push topples a chain all the way to the bell; turn tiles bend the chain round corners
A.add({id:'dominochain',name:'DOMINO CHAIN',cat:'PUZZLE',time:300,tags:'dominoes toppling chain reaction puzzle path bell',how:'ARROWS MOVE, A LAYS A DOMINO, B A CORNER (B AGAIN TURNS IT). A ON GO PUSHES.',make(){
 const g={over:null,score:0},fx=X.fx(),C=12,R=8,CS=22,OX=28,OY=36;const D=[[1,0],[0,1],[-1,0],[0,-1]];
 let lvl=0,grid,cur,start,bell,left,turns,run=null,t=0,msg='',fails=0;
 // build a level by laying out a random path first, so every level is solvable
 const make=()=>{lvl++;grid=[];for(let y=0;y<R;y++){grid.push([]);for(let x=0;x<C;x++)grid[y].push({k:hash(x+lvl*31,y*7+lvl)<.12+lvl*.01?'rock':null});}
  let x=0,y=ri(R),d=0,path=[[x,y]],turnsNeed=0,guard=0;grid[y][0].k=null;
  while(x<C-1&&guard++<200){let nd=d;if(Math.random()<.35)nd=Math.random()<.5?1:3;if(nd!==d&&(nd===1&&y>=R-1||nd===3&&y<=0))nd=0;const nx=x+D[nd][0],ny=y+D[nd][1];if(nx<0||nx>=C||ny<0||ny>=R||path.some(q=>q[0]===nx&&q[1]===ny)){nd=0;}
   if(nd!==d)turnsNeed++;d=nd;x+=D[d][0];y+=D[d][1];path.push([x,y]);grid[y][x].k=null;if(d!==0&&Math.random()<.5){if(x<C-1&&!path.some(q=>q[0]===x+1&&q[1]===y)){turnsNeed++;d=0;}}}
  start={x:path[0][0],y:path[0][1]};bell={x:path[path.length-1][0],y:path[path.length-1][1]};grid[bell.y][bell.x].k='bell';grid[start.y][start.x].k='push';
  left=path.length+2;turns=turnsNeed+2;cur={x:1,y:start.y};run=null;msg='';};make();
 const fire=()=>{run={x:start.x,y:start.y,d:0,t:0,fallen:[],ok:false,done:false};S('blip');};
 g.update=()=>{t++;const h=A.hit(0);
  if(run){if(++run.t%9)return;const nx=run.x+D[run.d][0],ny=run.y+D[run.d][1];const c2=grid[ny]&&grid[ny][nx];
   if(!c2||!c2.k||c2.k==='rock'||c2.fall){run.done=true;run.ok=false;}
   else if(c2.k==='bell'){run.done=true;run.ok=true;}
   else{c2.fall=run.d;run.fallen.push(c2);if(c2.k==='turn')run.d=c2.r;run.x=nx;run.y=ny;S('tick');}
   if(run.done){if(run.ok){const pts=100*lvl+left*10+turns*15;g.score+=pts;fx.pop(OX+bell.x*CS+11,OY+bell.y*CS,'DING! +'+pts,'#ffe07a');fx.ring(OX+bell.x*CS+11,OY+bell.y*CS+11,'#ffe07a',30);S('win');run=null;make();}
    else{fails++;msg='THE CHAIN STOPPED - FIX IT';S('lose');for(const c2 of run.fallen)delete c2.fall;run=null;}}return;}
  if(h.l)cur.x=Math.max(0,cur.x-1);if(h.r)cur.x=Math.min(C-1,cur.x+1);if(h.u)cur.y=Math.max(0,cur.y-1);if(h.d)cur.y=Math.min(R-1,cur.y+1);
  const cell=grid[cur.y][cur.x];
  if(h.a){if(cell.k==='push')fire();else if(!cell.k&&left>0){cell.k='dom';left--;S('pick');}else if(cell.k==='dom'){cell.k=null;left++;S('blip');}}
  if(h.b){if(!cell.k&&turns>0){cell.k='turn';cell.r=1;turns--;S('pick');}else if(cell.k==='turn'){cell.r=(cell.r+1)%4;if(cell.r===2){cell.k=null;turns++;}S('blip');}}};
 g.draw=()=>{const c=A.c;X.vg(0,0,W,H,['#3a2a20','#2a1e16']);X.wood(OX-6,OY-6,C*CS+12,R*CS+12,'#7a5434');X.rr(OX-2,OY-2,C*CS+4,R*CS+4,3,'#24402e');
  for(let y=0;y<R;y++)for(let x=0;x<C;x++){const cell=grid[y][x],px=OX+x*CS,py=OY+y*CS;c.strokeStyle='rgba(255,255,255,.05)';c.strokeRect(px+.5,py+.5,CS-1,CS-1);
   if(cell.k==='rock'){X.block(px+3,py+3,CS-6,CS-6,'#6a6a72',4);}
   else if(cell.k==='push'){X.rr(px+4,py+5,CS-8,CS-10,3,'#c83a3a');T('GO',px+11,py+8,'#fff',1,'c');}
   else if(cell.k==='bell'){X.glow(px+11,py+11,16,'#ffe07a',.3+Math.sin(t*.1)*.1);X.poly([[px+5,py+17],[px+7,py+7],[px+11,py+4],[px+15,py+7],[px+17,py+17]],'#ffcf3a');X.disc(px+11,py+18,2,'#a8801a');}
   else if(cell.k==='dom'||cell.k==='turn'){const f=cell.fall;if(f!==undefined){c.save();c.translate(px+11,py+11);c.rotate([0,Math.PI/2,Math.PI,-Math.PI/2][f]);X.rr(-2,-4,14,8,1.5,'#f6f0e2');X.disc(4,-1,1,'#222');X.disc(8,1,1,'#222');c.restore();}
    else{X.shadow(px+12,py+18,5,2,.4);X.rr(px+8,py+3,6,15,1.5,'#f6f0e2');X.disc(px+11,py+7,1,'#222');X.disc(px+11,py+14,1,'#222');}
    if(cell.k==='turn'){c.strokeStyle='#ffb04a';c.lineWidth=2;const d=D[cell.r];c.beginPath();c.moveTo(px+11,py+11);c.lineTo(px+11+d[0]*9,py+11+d[1]*9);c.stroke();X.disc(px+11+d[0]*9,py+11+d[1]*9,2,'#ffb04a');}}}
  const cx=OX+cur.x*CS,cy=OY+cur.y*CS;c.strokeStyle='#ffe07a';c.lineWidth=1.5;c.strokeRect(cx+1,cy+1,CS-2,CS-2);
  T(`PUZZLE ${lvl}   DOMINOES ${left}   CORNERS ${turns}`,8,8,'#fff',1);T('SCORE '+g.score,W-6,8,'#ffe07a',1,'r');T(msg||'BUILD A CHAIN FROM GO TO THE BELL, THEN PRESS A ON GO',160,H-12,msg?'#ff8a6a':'#cdb',1,'c');fx.draw();};
 return g;}});

/* ================= RIVER ROWERS ================= */
// a two-boat rowing race: stroke on the beat of the catch, keep stamina, steer clear of the buoys
A.add({id:'riverrowers',name:'RIVER ROWERS',cat:'VERSUS',vs:1,time:120,tags:'rowing regatta race rhythm timing boat river',how:'PRESS A WHEN THE DIAL IS GREEN. UP/DOWN DODGE BUOYS. FIRST TO 1000 M WINS.',make(){
 const g={over:null,score:0},fx=X.fx(),GOAL=1000,LY=[90,170];const P=[0,1].map(i=>({d:0,v:0,ph:0,st:1,y:0,inv:0,good:0,last:0}));let buoys=[[],[]],t=0;
 for(let i=0;i<2;i++)for(let d=80;d<GOAL;d+=50+rnd(70))buoys[i].push({d,y:rnd(16)-8});
 g.update=()=>{t++;if(A.cpu){const q=P[1],o={};const ph=q.ph%1;if(ph>.82&&ph<.97&&Math.random()<.25+A.ai*.6)o.a=1;else if(Math.random()<.012*(1-A.ai))o.a=1;
   const nb=buoys[1].find(b=>b.d>q.d&&b.d-q.d<40);if(nb&&Math.abs(nb.y-q.y)<7&&Math.random()<.3+A.ai*.5)o[nb.y>q.y?'u':'d']=1;A.bot(o);}
  for(let i=0;i<2;i++){const p=P[i],h=A.hit(i),k=A.in(i);p.ph+=.012+p.v*.002;if(p.inv)p.inv--;
   if(h.a){const ph=p.ph%1;if(ph>.8&&p.last!==Math.floor(p.ph)){const q=1-Math.abs(ph-.9)*6;p.v+=1.2*Math.max(.3,q)*p.st;p.st=Math.max(.35,p.st-.03);p.good=12;p.last=Math.floor(p.ph);if(i===0)S('blip');}else{p.v*=.8;p.st=Math.max(.35,p.st-.05);if(i===0)S('hit');}}
   p.st=Math.min(1,p.st+.0016);p.v*=.988;p.d+=p.v*.12;p.y=cl(p.y+ay(k)*.6,-10,10);if(p.good)p.good--;
   for(const b of buoys[i])if(!p.inv&&Math.abs(b.d-p.d)<6&&Math.abs(b.y-p.y)<5){p.inv=40;p.v*=.3;if(i===0){S('hit');A.shake=3;}fx.pop(80,LY[i]-24,'BUOY!','#ff8a6a');}
   if(p.d>=GOAL){g.over=A.win(i);S('win');return;}}g.score=Math.round(P[0].d);};
 g.draw=()=>{const c=A.c;X.cache('rr_bg',()=>{X.sky(['#8ac0e8','#c8e0f2'],40);X.hills(40,8,'#6a9a5a',0,.03,4);X.vg(0,40,W,10,['#4a7a3a','#3a6a2e']);X.vg(0,H-20,W,20,['#3a6a2e','#2a4a22']);});
  X.water(0,50,W,H-70,'#2a6a9a','#3a8ac0',t*.6);
  for(let i=0;i<2;i++){const p=P[i],cam=p.d-60;c.strokeStyle='rgba(255,255,255,.35)';for(let d=Math.ceil(cam/50)*50;d<cam+340;d+=50){const x=(d-cam)*1;c.beginPath();c.moveTo(x,LY[i]-20);c.lineTo(x,LY[i]+20);c.stroke();if(d%250===0&&x<W-60)T(d+'M',x+2,LY[i]-26,'#fff',1);}
   const fx0=(GOAL-cam);if(fx0<W){X.rr(fx0-2,LY[i]-24,4,48,1,'#fff');for(let k=0;k<6;k++)X.rr(fx0-2,LY[i]-24+k*8,4,4,0,k%2?'#111':'#fff');}
   for(const b of buoys[i]){const x=b.d-cam;if(x>-10&&x<W+10){X.orb(x,LY[i]+b.y,3.4,'#ff6a3a');}}
   const ox=(P[1-i].d-cam);if(ox>-30&&ox<W+30){c.globalAlpha=.25;X.rr(ox-20,LY[i]+P[1-i].y-3,40,6,3,i?'#ff5a5a':'#5a9aff');c.globalAlpha=1;}
   const bx=60,by=LY[i]+p.y;X.shadow(bx,by+4,24,3,.3);X.rr(bx-24,by-3,48,6,3,i?'#5a9aff':'#ff5a5a');X.rr(bx-24,by-3,48,2,1,'rgba(255,255,255,.4)');
   const ph=p.ph%1,oa=Math.sin(ph*TAU)*.9;for(let r=0;r<4;r++){const rx=bx-14+r*9;X.disc(rx,by-5,2,'#f2c29a');c.strokeStyle='#e8d8b8';c.lineWidth=1.2;for(const s of[-1,1]){c.beginPath();c.moveTo(rx,by);c.lineTo(rx-Math.cos(oa)*8,by+s*(10+Math.sin(oa)*2));c.stroke();}}
   if(p.good){c.globalAlpha=p.good/12;X.ell(bx-14,by+12,10,2,'#fff');c.globalAlpha=1;}
   // the stroke dial: the catch window is green
   const dx=W-30,dy=LY[i]-26;c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=4;c.beginPath();c.arc(dx,dy,9,0,TAU);c.stroke();c.strokeStyle='#4ad88a';c.beginPath();c.arc(dx,dy,9,.8*TAU-Math.PI/2,TAU-Math.PI/2);c.stroke();
   c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.moveTo(dx,dy);c.lineTo(dx+Math.cos(ph*TAU-Math.PI/2)*9,dy+Math.sin(ph*TAU-Math.PI/2)*9);c.stroke();
   X.meter(W-80,LY[i]+24,60,4,p.st,'#ffcf4a');T((i?A.cpu?'CPU':'P2':'P1')+' '+Math.round(p.d)+' M',8,LY[i]-34,'#fff',1);}
  fx.draw();};
 g.timeUp=()=>tu(P[0].d,P[1].d);
 return g;}});

/* ================= KITE FIGHT ================= */
// two fighter kites; cross the other string while you are pulling and yours cuts it
A.add({id:'kitefight',name:'KITE FIGHT',cat:'VERSUS',vs:1,time:120,tags:'kite fighting patang manja string cut wind festival',how:'LEFT/RIGHT TURN, HOLD A TO PULL. CROSS THEIR STRING WHILE PULLING TO CUT IT.',make(){
 const g={over:null,score:0},fx=X.fx();const base=[{x:50,y:H-14},{x:W-50,y:H-14}];let K=[],wind=.3,t=0,falls=[],cuts=[0,0];
 const spawn=i=>({x:base[i].x+(i?-30:30),y:120,a:-Math.PI/2,v:.6,pull:false,cool:40});K=[spawn(0),spawn(1)];
 g.update=()=>{t++;wind=.3+Math.sin(t*.005)*.25;if(A.cpu){const q=K[1],o=K[0],d={};const want=Math.atan2(o.y-30-q.y,o.x-q.x);let da=want-q.a;da=Math.atan2(Math.sin(da),Math.cos(da));
   if(Math.abs(da)>.2&&Math.random()<.5+A.ai*.4)d[da>0?'r':'l']=1;if(Math.random()<.5+A.ai*.3)d.a=1;if(q.y<30)d.a=0;A.bot(d);}
  for(let i=0;i<2;i++){const q=K[i],k=A.in(i);if(q.cool)q.cool--;q.a+=ax(k)*.07;q.pull=!!k.a;const thrust=q.pull?.09:.0;q.v=Math.min(2.4,q.v*.97+thrust);
   q.x+=Math.cos(q.a)*q.v+wind;q.y+=Math.sin(q.a)*q.v+(q.pull?0:.25);
   // the string holds the kite inside its reach
   const b=base[i],dx=q.x-b.x,dy=q.y-b.y,L=hyp(dx,dy);if(L>210){q.x=b.x+dx/L*210;q.y=b.y+dy/L*210;}q.x=cl(q.x,6,W-6);q.y=cl(q.y,10,H-40);if(q.y>=H-40)q.a=-Math.PI/2;}
  // strings crossing: the kite moving its string faster while pulling cuts the other
  const s0=[base[0],K[0]],s1=[base[1],K[1]],x=segX(s0[0],s0[1],s1[0],s1[1]);
  if(x&&!K[0].cool&&!K[1].cool){const w0=K[0].pull?K[0].v:0,w1=K[1].pull?K[1].v:0;if(Math.abs(w0-w1)>.15){const win=w0>w1?0:1,lose=1-win;cuts[win]++;S(win===0?'win':'lose');fx.spark(x.x,x.y,'#fff',16);fx.pop(x.x,x.y-10,'CUT!','#ffe07a');
    falls.push({x:K[lose].x,y:K[lose].y,a:K[lose].a,c:lose,t:0});K[lose]=spawn(lose);K[win].cool=40;if(cuts[win]>=3){g.over=A.win(win);return;}}}
  for(const f of falls){f.t++;f.x+=wind*2+Math.sin(f.t*.1);f.y+=.6;f.a+=.08;}falls=falls.filter(f=>f.y<H);g.score=cuts[0]*100;};
 const kite=(x,y,a,col,c)=>{c.save();c.translate(x,y);c.rotate(a+Math.PI/2);X.poly([[0,-10],[8,0],[0,10],[-8,0]],col);X.poly([[0,-10],[8,0],[0,0]],'rgba(255,255,255,.3)');c.strokeStyle='rgba(0,0,0,.4)';c.beginPath();c.moveTo(0,-10);c.lineTo(0,10);c.moveTo(-8,0);c.lineTo(8,0);c.stroke();
  c.strokeStyle=col;for(let i=0;i<3;i++){c.beginPath();c.moveTo(0,10+i*4);c.lineTo(Math.sin(A.t*.2+i)*3,14+i*4);c.stroke();}c.restore();};
 g.draw=()=>{const c=A.c;X.cache('kf_bg',()=>{const c=A.c;X.sky(['#f8b46a','#fcd49a','#fdebc8'],H);X.glow(160,200,140,'#fff0c0',.4);X.skyline(H-18,'#8a5a4a',0,5,false);X.vg(0,H-18,W,18,['#6a4a3a','#4a3428']);});
  c.globalAlpha=.4;for(let i=0;i<8;i++){const y=30+i*24,x=((t*(wind*2+.4)+i*90)%(W+60))-30;c.strokeStyle='#fff';c.beginPath();c.moveTo(x,y);c.lineTo(x+20,y);c.stroke();}c.globalAlpha=1;
  for(let i=0;i<2;i++){const b=base[i],q=K[i];c.strokeStyle=i?'#3a6ad8':'#d83a3a';c.lineWidth=q.pull?1.4:.9;c.beginPath();c.moveTo(b.x,b.y);c.quadraticCurveTo((b.x+q.x)/2+wind*20,(b.y+q.y)/2+30,q.x,q.y);c.stroke();
   X.disc(b.x,b.y-6,3,'#f2c29a');X.rr(b.x-3,b.y-3,6,8,1,i?'#3a6ad8':'#d83a3a');kite(q.x,q.y,q.a,i?'#4a8aff':'#ff5a4a',c);}
  for(const f of falls){c.globalAlpha=.7;kite(f.x,f.y,f.a,f.c?'#4a8aff':'#ff5a4a',c);c.globalAlpha=1;}
  T('P1 '+cuts[0],8,6,'#ff5a4a',2);T((A.cpu?'CPU ':'P2 ')+cuts[1],W-8,6,'#4a8aff',2,'r');T('WIND '+(wind>0?'>>':'<<'),160,6,'#6a4a3a',1,'c');fx.draw();};
 g.timeUp=()=>tu(cuts[0],cuts[1]);
 return g;}});

/* ================= HIGH WIRE ================= */
// cross the wire between towers: the walker is an inverted pendulum, wind gusts push and pigeons land on the pole
A.add({id:'highwire',name:'HIGH WIRE',cat:'CLASSICS',time:180,tags:'tightrope balance wire walker funambulist wind skyscraper',how:'HOLD UP TO WALK, LEFT/RIGHT SHIFT THE POLE TO BALANCE, A SHOOS PIGEONS.',make(){
 const g={over:null,score:0},fx=X.fx();let gap=0,x,lean,lv,wind,gust,birds,t=0,lives=3,fall=0,span,shift=0,banner=0;
 const next=()=>{gap++;span=150+Math.min(110,gap*12);x=0;lean=0;lv=0;wind=0;gust=0;birds=[];banner=70;};next();
 const X0=()=>160-span/2,WY=118;
 g.update=()=>{t++;if(banner)banner--;const k=A.in(0),h=A.hit(0);
  if(fall){fall++;if(fall>70){fall=0;if(lives<=0){g.over='FELL INTO THE NET · '+(gap-1)+' GAPS';return;}x=Math.max(0,x-30);lean=0;lv=0;}return;}
  if(t%240===0)gust=(Math.random()<.5?-1:1)*(.0012+gap*.0002);wind+=(gust-wind)*.02;if(t%240>120)gust*=.97;
  if(Math.random()<.003+gap*.0006&&birds.length<3)birds.push({s:Math.random()<.5?-1:1,y:-30,land:0});
  for(const b of birds){if(b.land<1)b.land+=.02;}
  if(h.a&&birds.length){const b=birds.pop();fx.pop(160,WY-40,'SHOO','#fff');S('blip');lv+=b.s*-.01;}
  shift+=(ax(k)-shift)*.15;const birdT=birds.reduce((a,b)=>a+(b.land>=1?b.s*.0009:0),0);
  // inverted pendulum: gravity grows the lean, the pole shift pushes back, walking adds wobble
  lv+=Math.sin(lean)*.045-shift*.0045+wind+birdT+(k.u?(Math.random()-.5)*.003:0);lv*=.985;lean+=lv;
  if(k.u){x+=.55;g.score+=1;}
  if(Math.abs(lean)>.95){fall=1;lives--;S('lose');A.shake=6;fx.pop(160,WY-30,'WHOA!','#ff6a6a');return;}
  if(x>=span){const pts=100*gap;g.score+=pts;fx.pop(160,WY-40,'GAP '+gap+' +'+pts,'#ffe07a');S('win');next();}};
 g.draw=()=>{const c=A.c;X.cache('hw_bg',()=>{const c=A.c;X.sky(['#1a2a5a','#4a6aa8','#e8a878','#f8d8a8'],H);X.glow(250,170,90,'#ffd8a0',.5);X.skyline(H-30,'#3a4a6a',0,4,true);X.skyline(H-10,'#2a3450',80,11,true);});
  const x0=X0(),x1=160+span/2,wx=x0+x;
  for(const[tx,d]of[[x0,-1],[x1,1]]){X.vg(d<0?tx-46:tx,WY+4,46,H,['#5a6070','#2a3040']);for(let j=0;j<10;j++)for(let i=0;i<4;i++)X.rr((d<0?tx-42:tx+4)+i*10,WY+12+j*14,6,8,0,hash(i+j*5,tx|0)<.4?'#ffd88a':'#1a2030');}
  const sag=8*Math.sin(Math.PI*cl(x/span,0,1));c.strokeStyle='#ddd';c.lineWidth=1;c.beginPath();c.moveTo(x0,WY);c.quadraticCurveTo(wx,WY+sag*2,x1,WY);c.stroke();
  if(fall){const f=fall;X.disc(wx+lean*30,WY+sag+f*f*.06,4,'#f2c29a');}
  else{c.save();c.translate(wx,WY+sag);c.rotate(lean);c.strokeStyle='#222';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(-2+Math.sin(t*.3)*(A.in(0).u?2:0),-12);c.moveTo(0,0);c.lineTo(2,-12);c.stroke();
   X.rr(-3,-24,6,13,2,'#c83a4a');X.disc(0,-28,3.4,'#f2c29a');X.rr(-3,-32,6,2,1,'#222');
   c.save();c.translate(shift*6,-18);c.rotate(-lean*.3);c.strokeStyle='#e8c88a';c.lineWidth=1.6;c.beginPath();c.moveTo(-26,2);c.lineTo(26,2);c.stroke();
   for(const b of birds){const bx=b.s*22,by=2-6*(b.land<1?(1-b.land)*8:1);X.ell(bx,by,3,2,'#8a8a9a');X.disc(bx+b.s*2,by-2,1.4,'#6a6a7a');}c.restore();c.restore();}
  X.meter(110,H-14,100,5,.5+lean/1.9,Math.abs(lean)>.6?'#ff5a4a':'#8ad8ff');c.fillStyle='#fff';c.fillRect(159,H-16,2,9);
  if(Math.abs(wind)>.0006)T('WIND '+(wind>0?'>>':'<<'),160,24,'#fff',1,'c');
  hearts(lives,6,8);T('SCORE '+g.score,W-6,6,'#ffe07a',1,'r');T(Math.round(x/span*100)+'%',160,8,'#fff',1,'c');if(banner)T('GAP '+gap+' · '+span+' FT',160,70,'#fff',2,'c');fx.draw();};
 return g;}});

/* ================= SKYLINE CRANE ================= */
// a floor swings from the crane hook; drop it on the tower below. Line it up for perfect floors, the tower sways in the wind
A.add({id:'skylinecrane',name:'SKYLINE CRANE',cat:'CLASSICS',time:180,tags:'crane tower stacking building swing pendulum skyline',how:'A DROPS THE SWINGING FLOOR ONTO THE TOWER. PERFECT DROPS CHAIN. 3 MISSES.',make(){
 const g={over:null,score:0},fx=X.fx(),FW=40,FH=14;let tower=[{x:160,w:FW}],swing=0,sv=.035,len=70,drop=null,lives=3,t=0,cam=0,combo=0,sway=0,residents=0;
 const topY=()=>H-20-tower.length*FH;
 g.update=()=>{t++;const h=A.hit(0);swing+=sv;const amp=.7+Math.min(.5,tower.length*.015);const hx=160+Math.sin(swing)*amp*len,hy=topY()-90;sway=Math.sin(t*.03)*Math.min(8,tower.length*.25);
  if(!drop&&h.a){drop={x:hx,y:hy+len*.2+12,vy:0,vx:Math.cos(swing)*amp*len*sv*.9};S('blip');}
  if(drop){drop.vy+=.25;drop.y+=drop.vy;drop.x+=drop.vx;const top=tower[tower.length-1],ty=topY(),tx=top.x+sway;
   if(drop.y+FH/2>=ty-FH/2+FH/2){const off=drop.x-tx;if(Math.abs(off)<FW*.8){const perfect=Math.abs(off)<3;tower.push({x:perfect?top.x:top.x+off});combo=perfect?combo+1:0;
      const pts=perfect?50+combo*20:25;g.score+=pts;residents+=perfect?8:4;fx.pop(drop.x,ty-20,(perfect?'PERFECT ':'')+'+'+pts,perfect?'#ffe07a':'#fff');S(perfect?'coin':'pick');if(perfect)fx.spark(drop.x,ty,'#ffe07a',12);
      if(Math.abs(off)>FW*.55){fx.pop(drop.x,ty-34,'WOBBLY!','#ff8a6a');}}
    else{lives--;S('lose');A.shake=5;fx.debris(drop.x,ty,'#c8a888',14);fx.pop(drop.x,ty-20,'MISSED!','#ff6a6a');combo=0;if(lives<=0){g.over='SITE CLOSED · '+tower.length+' FLOORS';return;}}
    drop=null;sv=.035+Math.min(.03,tower.length*.0012);}}
  cam+=(Math.max(0,tower.length*FH-120)-cam)*.08;};
 const floor=(x,y,col,win,c)=>{X.block(x-FW/2,y-FH/2,FW,FH,col,1.5);for(let i=0;i<4;i++)X.rr(x-FW/2+4+i*9,y-4,6,7,1,win?'#ffe9a0':'#2a3a5a');};
 g.draw=()=>{const c=A.c;const sky=Math.min(1,tower.length/40);X.vg(0,0,W,H,[sky>.5?'#1a2a5a':'#6aa8e0','#b8d8f0']);X.stars(40,3,W,H,120,sky);
  c.save();c.translate(0,cam);X.skyline(H-10,'#7a90b0',cam*.3,9,true);X.vg(0,H-20,W,40,['#5a6a5a','#3a4a3a']);
  tower.forEach((f,i)=>{const s=i?sway*i/tower.length:0;floor(f.x+s,H-20-i*FH-FH/2,i===0?'#5a5a6a':['#d8b89a','#c8a888','#b8988a'][i%3],residents>i*4,c);});
  const hx=160+Math.sin(swing)*(.7+Math.min(.5,tower.length*.015))*len,hy=topY()-90;c.strokeStyle='#e8a23a';c.lineWidth=3;c.beginPath();c.moveTo(0,hy-len*.8);c.lineTo(W,hy-len*.8);c.stroke();
  c.strokeStyle='#bbb';c.lineWidth=1;c.beginPath();c.moveTo(160,hy-len*.8);c.lineTo(hx,hy+len*.2);c.stroke();if(!drop)floor(hx,hy+len*.2+12,'#e8c8a8',false,c);else floor(drop.x,drop.y,'#e8c8a8',false,c);c.restore();
  hearts(lives,6,8);T('FLOORS '+(tower.length-1),46,6,'#fff',1);T('SCORE '+g.score,W-6,6,'#ffe07a',1,'r');if(combo>1)T('PERFECT x'+combo,W-6,16,'#ffe07a',1,'r');T('RESIDENTS '+residents,W-6,H-12,'#cde',1,'r');fx.draw();};
 return g;}});
})();
