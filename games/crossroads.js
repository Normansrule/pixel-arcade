/* PIXEL ARCADE - crossroads pack (round 50, new games 11-20): a metro map, a glassblower's bench, a canal lock, a loom,
   tetherball, zip lines, a surveyor's map, a telegraph key, avalanche control and an icebreaker. Every one runs on the
   round clock and ends on the results screen; tetherball has three CPU levels. */
(function(){'use strict';const A=window.A,{W,H}=A,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0),TAU=Math.PI*2,hyp=Math.hypot;
const tu=(a,b)=>a>b?'TIME UP - '+A.win(0):b>a?'TIME UP - '+A.win(1):'TIME UP - DRAW';
const hash=(i,j)=>{let h=(i*374761393+j*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
const T=(s,x,y,col,sc,al)=>X.ot(s,x,y,col,sc||1,al);
const hearts=(n,x,y=8)=>{for(let i=0;i<3;i++)X.heart(x+i*12,y,1,i<n?'#ff4f6d':'rgba(255,255,255,.2)');};
const lin=(x0,y0,x1,y1,cs)=>{const gr=A.c.createLinearGradient(x0,y0,x1,y1);if(!gr)return cs[0];cs.forEach((c,i)=>gr.addColorStop(i/(cs.length-1),c));return gr;};
const rad=(x,y,r0,r1,cs)=>{const gr=A.c.createRadialGradient(x,y,r0,x,y,r1);if(!gr)return cs[0];cs.forEach((c,i)=>gr.addColorStop(i/(cs.length-1),c));return gr;};
const shape=(k,x,y,r,col)=>{const c=A.c;c.fillStyle=col;c.beginPath();if(k===0)c.arc(x,y,r,0,TAU);else if(k===1)c.rect(x-r*.9,y-r*.9,r*1.8,r*1.8);else{c.moveTo(x,y-r*1.1);c.lineTo(x+r,y+r*.8);c.lineTo(x-r,y+r*.8);c.closePath();}c.fill();};

/* ================= METRO LINES ================= */
// draw metro lines between stations; trains carry each passenger to a station of the shape they want
A.add({id:'metrolines',name:'METRO LINES',cat:'SIM',time:240,tags:'subway metro transit map lines stations passengers network',how:'ARROWS MOVE, A ADDS A STATION TO THE LINE, B SWITCHES LINE. NO STATION MAY OVERFLOW.',make(){
 const g={over:null,score:0},fx=X.fx(),LC=['#e8443a','#3a8ae8','#f2b630'];let cur={x:160,y:120},sel=0,t=0,track=6;
 const st=[],lines=[[],[],[]],trains=[null,null,null];
 const addSt=()=>{for(let k=0;k<60;k++){const x=24+rnd(W-48),y=30+rnd(H-56);if(st.every(s=>hyp(s.x-x,s.y-y)>34)){st.push({x,y,k:st.length<3?st.length:ri(3),q:[],over:0});return;}}};
 for(let i=0;i<4;i++)addSt();
 const used=()=>lines.reduce((a,l)=>a+Math.max(0,l.length-1),0);
 const lineHas=(l,k)=>l.some(i=>st[i].k===k);
 g.update=()=>{t++;const k=A.in(0),h=A.hit(0);cur.x=cl(cur.x+ax(k)*2.4,4,W-4);cur.y=cl(cur.y+ay(k)*2.4,16,H-4);if(h.b){sel=(sel+1)%3;S('blip');}
  if(h.a){const i=st.findIndex(s=>hyp(s.x-cur.x,s.y-cur.y)<10);const L=lines[sel];
   if(i>=0){if(L.includes(i)){if(L[L.length-1]===i&&L.length>1){L.pop();S('blip');}}else if(L.length&&used()>=track){fx.pop(cur.x,cur.y-12,'NO TRACK LEFT','#ff8a7a');S('hit');}
    else{L.push(i);S('pick');if(L.length===2&&!trains[sel])trains[sel]={p:0,dir:1,seg:0,f:0,load:[]};}}}
  if(t%720===0)addSt();if(t%1200===0){track+=2;fx.pop(160,30,'+2 TRACK','#9fe8a8');}
  const rate=Math.max(50,170-t/40);if(t%Math.round(rate)===0&&st.length){const s=st[ri(st.length)];let w=ri(3);if(w===s.k)w=(w+1)%3;s.q.push(w);}
  for(let li=0;li<3;li++){const L=lines[li],tr=trains[li];if(!tr||L.length<2)continue;if(tr.seg>=L.length-1){tr.seg=L.length-2;tr.f=1;}
   const a=st[L[tr.seg]],b=st[L[tr.seg+1]],len=hyp(b.x-a.x,b.y-a.y);if(tr.wait>0){tr.wait--;continue;}tr.f+=tr.dir*1.1/len;
   if(tr.f>=1||tr.f<=0){const idx=tr.f>=1?tr.seg+1:tr.seg;tr.f=cl(tr.f,0,1);const s=st[L[idx]];
    // at a station: drop off, then pick up anyone whose shape this line can reach
    const n0=tr.load.length;tr.load=tr.load.filter(w=>w!==s.k);const off=n0-tr.load.length;if(off){g.score+=off*10;fx.pop(s.x,s.y-14,'+'+off*10,LC[li]);S('coin');}
    for(let q=s.q.length-1;q>=0&&tr.load.length<6;q--)if(lineHas(L,s.q[q])){tr.load.push(s.q[q]);s.q.splice(q,1);}
    tr.wait=12;if(tr.f>=1){if(tr.seg+1>=L.length-1){tr.dir=-1;}else{tr.seg++;tr.f=0;}}else{if(tr.seg===0){tr.dir=1;}else{tr.seg--;tr.f=1;}}}}
  for(const s of st){if(s.q.length>8){s.over++;if(s.over>600){g.over='STATION OVERCROWDED';S('lose');return;}}else s.over=Math.max(0,s.over-2);}};
 g.draw=()=>{const c=A.c;X.cache('ml_bg',()=>{const c=A.c;c.fillStyle='#f2efe6';c.fillRect(0,0,W,H);c.strokeStyle='rgba(120,160,200,.35)';c.lineWidth=10;c.beginPath();c.moveTo(0,170);c.bezierCurveTo(90,150,140,220,200,190);c.bezierCurveTo(260,160,290,200,W,180);c.stroke();c.fillStyle='rgba(0,0,0,.03)';for(let i=0;i<W;i+=16)c.fillRect(i,0,1,H);for(let j=0;j<H;j+=16)c.fillRect(0,j,W,1);});
  c.lineCap='round';c.lineJoin='round';lines.forEach((L,li)=>{if(L.length<2)return;c.strokeStyle=LC[li];c.lineWidth=5;c.beginPath();L.forEach((i,n)=>n?c.lineTo(st[i].x,st[i].y):c.moveTo(st[i].x,st[i].y));c.stroke();});
  if(lines[sel].length){const e=st[lines[sel][lines[sel].length-1]];c.setLineDash([3,3]);c.strokeStyle=LC[sel];c.lineWidth=2;c.beginPath();c.moveTo(e.x,e.y);c.lineTo(cur.x,cur.y);c.stroke();c.setLineDash([]);}
  trains.forEach((tr,li)=>{const L=lines[li];if(!tr||L.length<2)return;const a=st[L[Math.min(tr.seg,L.length-2)]],b=st[L[Math.min(tr.seg+1,L.length-1)]],x=a.x+(b.x-a.x)*tr.f,y=a.y+(b.y-a.y)*tr.f,an=Math.atan2(b.y-a.y,b.x-a.x);
   c.save();c.translate(x,y);c.rotate(an);X.rr(-8,-4,16,8,2,'#2a2a30');X.rr(-7,-3,14,6,1.5,LC[li]);tr.load.forEach((w,j)=>shape(w,-5+(j%3)*4,-1.4+(j>2?3:0),1.2,'#fff'));c.restore();});
  for(const s of st){if(s.over){c.strokeStyle=`rgba(230,60,50,${.4+.4*Math.sin(t*.3)})`;c.lineWidth=2;c.beginPath();c.arc(s.x,s.y,12,-Math.PI/2,-Math.PI/2+TAU*s.over/600);c.stroke();}
   shape(s.k,s.x,s.y,7,'#2a2a30');shape(s.k,s.x,s.y,5,'#fff');s.q.slice(0,10).forEach((w,j)=>shape(w,s.x+10+(j%5)*5,s.y-5+Math.floor(j/5)*6,1.8,'#2a2a30'));}
  c.strokeStyle=LC[sel];c.lineWidth=1.5;c.beginPath();c.arc(cur.x,cur.y,6,0,TAU);c.stroke();X.disc(cur.x,cur.y,1.5,LC[sel]);
  X.panel(4,4,150,14);T('LINE',10,8,'#fff',1);for(let i=0;i<3;i++)X.rr(32+i*14,7,10,7,2,i===sel?LC[i]:'rgba(255,255,255,.25)');T('TRACK '+(track-used()),80,8,'#fff',1);T('RIDERS '+g.score/10,W-6,8,'#2a2a30',1,'r');fx.draw();};
 return g;}});

/* ================= GLASSBLOWER ================= */
// blow a glass bubble on the pipe: keep it turning, keep it hot, and shape it to the drawn piece
A.add({id:'glassblower',name:'GLASSBLOWER',cat:'CLASSICS',time:180,tags:'glass blowing craft furnace vase rhythm shaping',how:'TAP LEFT AND RIGHT IN TURN TO SPIN, HOLD A TO BLOW, UP/DOWN SHAPE, HOLD B TO REHEAT.',make(){
 const g={over:null,score:0},fx=X.fx();let piece=0,vol,asp,sag,heat,spin,lastLR,tgt,t=0,res=0,resT=0,made=0,broke=0;
 const next=()=>{piece++;vol=.12;asp=1;sag=0;heat=1;spin=.6;lastLR='';tgt={v:.6+rnd(.35),a:.6+rnd(1)};};next();
 g.update=()=>{t++;const k=A.in(0),h=A.hit(0);if(resT){resT--;if(!resT)next();return;}
  const lr=h.l?'l':h.r?'r':'';if(lr){if(lr!==lastLR){spin=Math.min(1,spin+.14);S('tick');}else spin*=.8;lastLR=lr;}spin*=.993;
  if(spin<.35)sag+=(.35-spin)*.012;else sag=Math.max(0,sag-.002);
  if(k.b){heat=Math.min(1,heat+.012);}else heat=Math.max(0,heat-.0022);
  if(k.a&&!k.b){if(heat<.25){fx.spark(160,120,'#ffb04a',20);S('boom');A.shake=4;broke++;res=0;resT=80;fx.pop(160,90,'CRACKED - TOO COLD','#ff6a6a');return;}vol+=.004*heat;}
  asp=cl(asp+ay(k)*.01*heat,.4,1.9);
  if(vol>=tgt.v){const e=Math.abs(asp-tgt.a)/tgt.a;res=Math.max(0,Math.round(100-e*120-sag*160));const pts=res*5;g.score+=pts;made++;resT=110;S(res>70?'win':'coin');fx.pop(160,80,(res>85?'MASTERPIECE ':res>60?'FINE PIECE ':'ROUGH PIECE ')+res+'%','#ffe07a');fx.spark(205,120,'#fff6c8',16);}};
 const bulb=(x,y,v,a,sg,col,glow)=>{const c=A.c,r=10+v*34,rx=r/Math.sqrt(a),ry=r*Math.sqrt(a)*.5+r*.5;c.save();c.translate(x+rx,y+sg*40);c.rotate(sg*.6);
  if(glow)X.glow(0,0,rx*1.6,'#ff8a2a',.3*glow);c.fillStyle=col;c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.fill();c.globalAlpha=.5;c.fillStyle='#fff';c.beginPath();c.ellipse(-rx*.35,-ry*.4,rx*.25,ry*.15,-.4,0,TAU);c.fill();c.globalAlpha=1;c.restore();};
 g.draw=()=>{const c=A.c;X.cache('gb_bg',()=>{const c=A.c;X.vg(0,0,W,H,['#1a1210','#2a1a14','#120c0a']);X.rr(8,140,70,90,6,'#3a2a24');X.disc(43,170,20,'#120806');X.vg(0,H-24,W,24,['#3a2a20','#1a120c']);for(let i=0;i<8;i++)X.rr(240+i*9,190-i%3*6,6,24+i%3*6,2,'rgba(140,200,220,.25)');});
  const fl=.6+.4*Math.sin(t*.4);X.glow(43,170,40,'#ff7a1a',.5*fl);X.disc(43,170,14,'#ffb04a');X.disc(43,170,8,'#fff0b0');
  c.save();c.globalAlpha=.25;bulb(200,60,tgt.v,tgt.a,0,'#8ad8ff',0);c.restore();T('ORDER',214,24,'#8ad8ff',1,'c');
  c.strokeStyle='#8a8a90';c.lineWidth=3;c.beginPath();c.moveTo(70,124);c.lineTo(168,124);c.stroke();X.rr(60,121,14,6,2,'#5a4030');
  const hc=heat>.66?'#ffcf6a':heat>.33?'#ff8a3a':'#b84a2a';bulb(166,124,vol,asp,sag,hc,heat);
  for(let i=0;i<3;i++){const a=t*spin*.3+i*2.1;c.globalAlpha=.4;X.disc(166+Math.cos(a)*4,124+Math.sin(a)*2,1,'#fff');c.globalAlpha=1;}
  X.meter(8,8,70,5,heat,heat<.3?'#ff4a3a':'#ffb04a');T('HEAT',82,7,'#fff',1);X.meter(8,18,70,5,spin,spin<.35?'#ff4a3a':'#8ad8ff');T('SPIN',82,17,'#fff',1);X.meter(8,28,70,5,Math.min(1,vol/tgt.v),'#9fe8a8');T('SIZE',82,27,'#fff',1);
  T('PIECE '+piece+'  MADE '+made+'  SCORE '+g.score,W-6,H-12,'#ffe07a',1,'r');if(heat<.3&&t%30<15)T('REHEAT! HOLD B',160,150,'#ff6a4a',1,'c');if(spin<.35&&t%30>=15)T('KEEP IT TURNING',160,160,'#8ad8ff',1,'c');fx.draw();};
 return g;}});

/* ================= CANAL LOCKS ================= */
// boats wait below and above the lock: open gates only when the water levels match, fill or drain the chamber between
A.add({id:'canallocks',name:'CANAL LOCKS',cat:'PUZZLE',time:240,tags:'canal lock gates water levels boats barge sluice',how:'A WORKS THE LOW GATE, B THE HIGH GATE, UP FILLS, DOWN DRAINS. LEVEL THE WATER FIRST.',make(){
 const g={over:null,score:0},fx=X.fx(),LO=150,HI=100,CX0=120,CX1=200;let lvl=LO,low=false,high=false,boats=[],t=0,strikes=0,cool=0;
 const spawn=()=>{const up=Math.random()<.5;boats.push({x:up?-30:W+30,dir:up?1:-1,state:'wait',pat:0,col:['#c83a3a','#3a6ac8','#3aa86a','#e8a23a'][ri(4)],len:22+ri(8)});};spawn();
 const waterAt=x=>x<CX0?LO:x>CX1?HI:lvl;
 g.update=()=>{t++;const k=A.in(0),h=A.hit(0);if(cool)cool--;
  if(h.a){if(!low&&Math.abs(lvl-LO)>1){if(!cool){fx.pop(CX0,lvl-26,'LEVELS DIFFER','#ff8a7a');S('hit');cool=30;}}else if(!low||!boats.some(b=>b.x>CX0-b.len/2&&b.x<CX0+b.len/2)){low=!low;S('blip');}}
  if(h.b){if(!high&&Math.abs(lvl-HI)>1){if(!cool){fx.pop(CX1,lvl-26,'LEVELS DIFFER','#ff8a7a');S('hit');cool=30;}}else if(!high||!boats.some(b=>b.x>CX1-b.len/2&&b.x<CX1+b.len/2)){high=!high;S('blip');}}
  if(!low&&!high){if(k.u)lvl=Math.max(HI,lvl-.35);if(k.d)lvl=Math.min(LO,lvl+.35);}
  if(t%Math.max(140,330-t/20|0)===0&&boats.length<6)spawn();
  for(const b of boats){const tx=b.x+b.dir*1;let can=true;
   // upstream boats (dir +1) go low -> chamber -> high; downstream the reverse
   const gateA=b.dir>0?CX0:CX1,gateB=b.dir>0?CX1:CX0,openA=b.dir>0?low:high,openB=b.dir>0?high:low,front=tx+b.dir*b.len/2;
   if((front-gateA)*b.dir>0&&(b.x+b.dir*b.len/2-gateA)*b.dir<=0&&!openA)can=false;
   if((front-gateB)*b.dir>0&&(b.x+b.dir*b.len/2-gateB)*b.dir<=0&&!openB)can=false;
   for(const o of boats)if(o!==b&&o.dir===b.dir&&(o.x-b.x)*b.dir>0&&Math.abs(o.x-b.x)<(o.len+b.len)/2+4)can=false;
   if(can){b.x=tx;b.pat=Math.max(0,b.pat-1);}else b.pat++;
   if(b.pat>900){b.gone=1;strikes++;S('lose');fx.pop(cl(b.x,30,W-30),120,'GAVE UP','#ff6a6a');if(strikes>=3){g.over='CANAL CLOSED';return;}}
   if((b.dir>0&&b.x>W+20)||(b.dir<0&&b.x<-20)){b.gone=1;g.score+=50;fx.pop(b.dir>0?W-40:40,80,'+50','#ffe07a');S('coin');}}
  boats=boats.filter(b=>!b.gone);};
 g.draw=()=>{const c=A.c;X.cache('cl_bg',()=>{X.sky(['#8ac0e8','#d8ecf8'],90);X.hills(80,12,'#7aa85a',0,.03,8);});
  // banks and lock walls
  c.fillStyle='#6a5a4a';c.fillRect(0,LO+8,CX0,H);c.fillRect(CX0,LO+8,CX1-CX0,H);c.fillRect(CX1,HI+8,W-CX1,H);X.vg(CX1,HI+8,W-CX1,LO-HI,['#7a6a5a','#5a4a3a']);
  X.water(0,LO-10,CX0,18,'#2a5a8a','#3a7ab0',t);X.water(CX1,HI-10,W-CX1,18,'#2a5a8a','#3a7ab0',t);X.water(CX0,lvl-10,CX1-CX0,LO+8-lvl+10,'#2a5a8a','#3a7ab0',t);
  for(let i=0;i<5;i++){c.fillStyle='rgba(0,0,0,.15)';c.fillRect(CX0,LO+12+i*14,CX1-CX0,1);}
  X.block(CX0-4,HI-30,8,LO-HI+40,'#8a8a92',1);X.block(CX1-4,HI-30,8,LO-HI+40,'#8a8a92',1);
  const gate=(x,open)=>{X.rr(x-3,open?HI-40:HI-20,6,LO-HI+28,1,open?'rgba(90,60,40,.4)':'#6a4a2a');X.rr(x-7,HI-34,14,4,1,'#3a3a40');};gate(CX0,low);gate(CX1,high);
  if(Math.abs(lvl-LO)<=1)T('LEVEL',CX0,LO+14,'#9fe8a8',1,'c');if(Math.abs(lvl-HI)<=1)T('LEVEL',CX1,HI+14,'#9fe8a8',1,'c');
  for(const b of boats){const y=waterAt(b.x)-6;c.save();c.translate(b.x,y);c.scale(b.dir,1);X.shadow(0,6,b.len/2,2,.3);X.poly([[-b.len/2,0],[b.len/2-5,0],[b.len/2,4],[-b.len/2+2,6]],b.col);X.rr(-b.len/2+3,-6,b.len*.45,6,1,'#e8e0d0');X.rr(-b.len/2+5,-4,4,3,0,'#8ad8ff');c.restore();
   if(b.pat>500&&t%20<10)T('!',b.x,y-16,'#ff6a4a',1,'c');}
  T('THROUGH '+g.score/50,6,6,'#123',1);for(let i=0;i<3;i++)X.rr(W-40+i*12,4,9,8,2,i<strikes?'#ff4a3a':'rgba(0,0,0,.2)');T('UP FILL · DOWN DRAIN',160,H-10,'#fff',1,'c');fx.draw();};
 return g;}});

/* ================= LOOM ================= */
// lift the warp threads that should show the weft colour, throw the shuttle, and weave the pattern row by row
A.add({id:'loom',name:'LOOM',cat:'PUZZLE',time:300,tags:'weaving loom textile pattern warp weft shuttle craft',how:'LEFT/RIGHT PICK A THREAD, A LIFTS IT, DOWN THROWS THE SHUTTLE. MATCH THE PATTERN ROW.',make(){
 const g={over:null,score:0},fx=X.fx(),N=10,R=10;let pat,row,lift,cur=0,cloth=[],t=0,cloths=0,flaw=0,throwT=0;
 const COLS=[['#c83a3a','#f2e6c8'],['#2a5a9a','#f2c84a'],['#2a7a4a','#f2e6c8'],['#5a2a7a','#f2b0c8']];let pal;
 const makePat=()=>{pal=COLS[cloths%4];const kind=cloths%4;pat=[];for(let r=0;r<R;r++){const rowp=[];for(let i=0;i<N;i++){let v;if(kind===0)v=(i+r)%4<2;else if(kind===1)v=Math.abs(i-4.5)+Math.abs(r-4.5)<4;else if(kind===2)v=(i%5===r%5)||((N-1-i)%5===r%5);else v=hash(i+cloths*13,r)<.45;rowp.push(v);}pat.push(rowp);}row=0;cloth=[];lift=Array(N).fill(false);};makePat();
 g.update=()=>{t++;const h=A.hit(0);if(throwT){throwT--;if(throwT===0){const ok=lift.every((v,i)=>v===pat[row][i]);const errs=lift.filter((v,i)=>v!==pat[row][i]).length;cloth.push(lift.slice());
    if(ok){g.score+=20;fx.pop(160,120,'+20','#ffe07a');S('coin');}else{flaw+=errs;fx.pop(160,120,errs+' FLAW'+(errs>1?'S':''),'#ff8a7a');S('hit');}
    row++;lift=Array(N).fill(false);if(row>=R){cloths++;const bonus=Math.max(0,150-flaw*15);g.score+=bonus;fx.pop(160,90,'CLOTH DONE +'+bonus,'#9fe8a8');S('win');flaw=0;makePat();}}return;}
  if(h.l)cur=(cur+N-1)%N;if(h.r)cur=(cur+1)%N;if(h.a||h.u){lift[cur]=!lift[cur];S('blip');}if(h.d){throwT=24;S('pick');}};
 g.draw=()=>{const c=A.c;X.cache('lm_bg',()=>{X.vg(0,0,W,H,['#3a2a1e','#2a1e14']);X.wood(20,10,200,12,'#8a5a32');X.wood(20,214,200,12,'#8a5a32');X.wood(14,10,8,216,'#6a4426',true);X.wood(218,10,8,216,'#6a4426',true);});
  const x0=40,cw=16,y0=30;
  // woven cloth at the bottom: each cell shows the weft (pattern colour) where the warp was lifted
  cloth.forEach((rw,r)=>{const y=200-(cloth.length-r)*10;rw.forEach((v,i)=>{const x=x0+i*cw;X.rr(x+1,y,cw-2,9,1.5,v?pal[0]:pal[1]);c.fillStyle='rgba(0,0,0,.12)';c.fillRect(x+1,y+(v?0:6),cw-2,2);});});
  for(let i=0;i<N;i++){const x=x0+i*cw+cw/2,up=lift[i];c.strokeStyle=pal[1];c.lineWidth=2;c.beginPath();c.moveTo(x,22);c.lineTo(x+(up?0:0),up?80:96);c.lineTo(x,200-cloth.length*10);c.stroke();
   X.rr(x-3,up?74:90,6,8,1,up?'#e8c88a':'#8a6a4a');if(i===cur){c.strokeStyle='#ffe07a';c.lineWidth=1;c.strokeRect(x-6,70,12,30);}}
  const sx=throwT?x0-20+(24-throwT)/24*(N*cw+40):x0-20;X.rr(sx-10,104,22,7,3,'#b8884a');X.rr(sx-8,106,18,3,1,pal[0]);
  // the pattern card
  X.panel(236,18,78,120);T('PATTERN',275,22,'#fff',1,'c');pat.forEach((rw,r)=>rw.forEach((v,i)=>{const x=244+i*6,y=36+(R-1-r)*8;X.rr(x,y,5,7,1,v?pal[0]:pal[1]);if(r===row){c.strokeStyle='#ffe07a';c.lineWidth=.8;c.strokeRect(243,y-1,62,9);}}));
  T('ROW '+(row+1)+'/'+R,275,122,'#ffe07a',1,'c');T('CLOTHS '+cloths,275,150,'#fff',1,'c');T('SCORE '+g.score,275,162,'#ffe07a',1,'c');fx.draw();};
 return g;}});

/* ================= TETHERBALL ================= */
// a ball on a rope round a pole: P1 winds it clockwise, P2 the other way. Wind it all the way round your side to win
A.add({id:'tetherball',name:'TETHERBALL',cat:'VERSUS',vs:1,time:120,tags:'tetherball pole rope playground versus timing',how:'LEFT/RIGHT MOVE, A HITS WHEN THE BALL PASSES. WIND THE ROPE ALL THE WAY ROUND YOUR WAY.',make(){
 const g={over:null,score:0},fx=X.fx(),PX=160,PY=60,GY=200;let th,om,wind,rounds=[0,0],P=[{x:110,cool:0,swing:0},{x:210,cool:0,swing:0}],pause=0,t=0;
 const reset=()=>{th=Math.PI/2;om=0;wind=0;pause=50;};reset();
 const ball=()=>{const L=70-Math.abs(wind)*8,cx=PX+Math.cos(th)*L,depth=Math.sin(th);return{x:cx,y:GY-60-(70-L)*.9+depth*8,d:depth,L};};
 g.update=()=>{t++;if(pause){pause--;return;}const B=ball();
  if(A.cpu){const q=P[1],o={};const want=B.x+(Math.random()-.5)*20*(1-A.ai);if(Math.abs(want-q.x)>6)o[want>q.x?'r':'l']=1;if(Math.abs(B.x-q.x)<14&&B.d>0&&Math.random()<.2+A.ai*.6)o.a=1;A.bot(o);}
  for(let i=0;i<2;i++){const p=P[i],k=A.in(i),h=A.hit(i);if(p.cool)p.cool--;if(p.swing)p.swing--;p.x=cl(p.x+ax(k)*1.8,i?PX+8:24,i?W-24:PX-8);
   if(h.a&&!p.cool){p.swing=10;p.cool=24;if(Math.abs(B.x-p.x)<16&&B.d>-.2){const dir=i?-1:1;om=cl(om+dir*.09,-.22,.22);S('hit');fx.ring(B.x,B.y,'#fff',14);}}}
  om*=.996;th+=om;wind+=om/TAU;
  if(Math.abs(wind)>=3){const w=wind>0?0:1;rounds[w]++;fx.pop(160,40,(w?A.cpu?'CPU':'P2':'P1')+' WRAPS IT!','#ffe07a');S(w===0?'win':'lose');if(rounds[w]>=3){g.over=A.win(w);return;}reset();}
  g.score=rounds[0]*100;};
 const kid=(x,col,sw,face)=>{X.shadow(x,GY+2,8,2,.3);X.rr(x-5,GY-26,10,16,3,col);X.rr(x-4,GY-10,3,10,1,'#3a3a4a');X.rr(x+1,GY-10,3,10,1,'#3a3a4a');X.disc(x,GY-32,6,'#f2c29a');X.rr(x-6,GY-38,12,4,2,'#4a2a1a');
  const c=A.c;c.strokeStyle='#f2c29a';c.lineWidth=2.5;c.beginPath();c.moveTo(x+face*3,GY-22);c.lineTo(x+face*(6+sw*.8),GY-34-sw);c.stroke();};
 g.draw=()=>{const c=A.c;X.cache('tb_bg',()=>{X.sky(['#7ab8e8','#c8e4f6'],120);X.hills(110,12,'#8ac06a',0,.03,2);X.vg(0,120,W,H-120,['#9ac87a','#7aa85a']);X.ell(PX,GY+4,120,18,'#c8a878');X.ell(PX,GY+4,116,16,'#d8b888');});
  const B=ball();const ropeTop=[PX,PY];c.strokeStyle='#8a8a92';c.lineWidth=4;c.beginPath();c.moveTo(PX,PY-4);c.lineTo(PX,GY);c.stroke();X.disc(PX,PY-4,3,'#ccc');
  const wraps=Math.min(3,Math.abs(wind));c.strokeStyle='#e8e0c8';c.lineWidth=1;for(let i=0;i<wraps*4;i++){c.beginPath();c.moveTo(PX-3,PY+4+i*2);c.lineTo(PX+3,PY+5+i*2);c.stroke();}
  const draw=front=>{if((B.d>0)!==front)return;c.strokeStyle='#e8e0c8';c.lineWidth=1.2;c.beginPath();c.moveTo(ropeTop[0],ropeTop[1]+wraps*8);c.lineTo(B.x,B.y);c.stroke();X.shadow(B.x,GY+2+B.d*6,7,2,.25);X.orb(B.x,B.y,7+B.d*1.5,'#ffcf3a');};
  draw(false);kid(P[0].x,'#d83a3a',P[0].swing,1);kid(P[1].x,'#3a6ad8',P[1].swing,-1);draw(true);
  T('P1 '+rounds[0],8,8,'#d83a3a',2);T((A.cpu?'CPU ':'P2 ')+rounds[1],W-8,8,'#3a6ad8',2,'r');X.meter(110,226,100,5,.5+cl(wind/6,-.5,.5),wind>0?'#d83a3a':'#3a6ad8');c.fillStyle='#fff';c.fillRect(159,224,2,9);fx.draw();};
 g.timeUp=()=>tu(rounds[0]*10+(wind>0?wind:0),rounds[1]*10+(wind<0?-wind:0));
 return g;}});

/* ================= ZIPLINE ================= */
// slide down a chain of zip lines through a canyon: let go, fly, and grab the next cable; pick up coins on the way
A.add({id:'zipline',name:'ZIPLINE',cat:'ACTION',time:180,tags:'zip line canyon jump grab cable swing adventure',how:'HOLD A TO HANG ON, LET GO TO FLY, HOLD A AGAIN TO GRAB THE NEXT CABLE. B BRAKES. 3 LIVES.',make(){
 const g={over:null,score:0},fx=X.fx();let cables=[],coins=[],p,cam=0,lives=3,t=0,dist=0,rideOn=null;
 const add=x0=>{const y0=40+rnd(80),len=90+rnd(80),drop=20+rnd(50);cables.push({x0,y0,x1:x0+len,y1:y0+drop});for(let i=0;i<3;i++)coins.push({x:x0+len+18+i*14,y:y0+drop+10+Math.sin(i)*8});};
 const reset=()=>{cables=[];coins=[];let x=20;for(let i=0;i<6;i++){add(x);x+=150+rnd(50);}p={x:30,y:cables[0].y0+10,vx:1.2,vy:0,on:cables[0]};cam=0;};reset();
 const onY=(cb,x)=>cb.y0+(cb.y1-cb.y0)*(x-cb.x0)/(cb.x1-cb.x0);
 g.update=()=>{t++;const k=A.in(0);
  if(p.on){const cb=p.on,slope=(cb.y1-cb.y0)/(cb.x1-cb.x0);p.vx+=slope*.12-(k.b?.08:0);p.vx=cl(p.vx,.4,5);p.x+=p.vx;p.y=onY(cb,p.x)+10;p.vy=p.vx*slope;
   if(!k.a&&t>10||p.x>=cb.x1-2){p.on=null;if(p.x>=cb.x1-2){p.vx*=.4;fx.pop(p.x-cam,p.y-12,'END STOP!','#ff8a6a');S('hit');}else S('blip');}}
  else{p.vy+=.12;p.x+=p.vx;p.y+=p.vy;p.vx*=.998;if(k.a){for(const cb of cables){if(p.x>cb.x0+4&&p.x<cb.x1-10){const cy=onY(cb,p.x)+10;if(Math.abs(p.y-cy)<7&&cb!==rideOn){p.on=cb;rideOn=cb;S('pick');g.score+=25;fx.pop(p.x-cam,p.y-14,'GRAB +25','#9fe8a8');break;}}}}
   if(p.y>H+10){lives--;S('lose');A.shake=4;if(lives<=0){g.over='FELL INTO THE CANYON';return;}const cb=cables.find(c=>c.x1>p.x)||cables[cables.length-1];p={x:cb.x0+6,y:cb.y0+10,vx:1,vy:0,on:cb};rideOn=cb;}}
  if(p.on&&p.on!==rideOn)rideOn=p.on;
  for(const cn of coins)if(!cn.got&&hyp(cn.x-p.x,cn.y-p.y)<9){cn.got=1;g.score+=10;S('coin');fx.spark(cn.x-cam,cn.y,'#ffe07a',8);}
  cam+=(p.x-90-cam)*.1;dist=Math.max(dist,p.x);const last=cables[cables.length-1];if(last.x0-cam<W+60)add(last.x1+60+rnd(60));cables=cables.filter(c=>c.x1>cam-40);coins=coins.filter(c=>c.x>cam-40);};
 g.draw=()=>{const c=A.c;X.cache('zl_bg',()=>{X.sky(['#e88a4a','#f8c87a','#fbe2b0'],H);X.glow(240,150,90,'#fff0c0',.5);});
  c.fillStyle='#b8683a';c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=8){const wx=x+cam*.3;c.lineTo(x,150+Math.sin(wx*.02)*20+Math.sin(wx*.07)*8);}c.lineTo(W,H);c.fill();
  c.fillStyle='#7a3a22';c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=6){const wx=x+cam*.7;c.lineTo(x,200+Math.sin(wx*.03)*14+hash(Math.floor(wx/18),1)*10);}c.lineTo(W,H);c.fill();
  for(const cb of cables){const x0=cb.x0-cam,x1=cb.x1-cam;X.rr(x0-3,cb.y0-4,6,H-cb.y0+4,1,'#5a3a24');X.rr(x1-3,cb.y1-4,6,H-cb.y1+4,1,'#5a3a24');c.strokeStyle='#ddd';c.lineWidth=1;c.beginPath();c.moveTo(x0,cb.y0);c.lineTo(x1,cb.y1);c.stroke();X.rr(x1-6,cb.y1-3,4,6,1,'#c83a3a');}
  for(const cn of coins)if(!cn.got){X.orb(cn.x-cam,cn.y,3,'#ffcf3a');}
  const px=p.x-cam;if(p.on){c.strokeStyle='#888';c.beginPath();c.moveTo(px,p.y-10);c.lineTo(px,p.y-4);c.stroke();X.rr(px-3,p.y-12,6,3,1,'#444');}
  X.rr(px-3,p.y-4,6,10,2,'#2a7ad8');X.disc(px,p.y-7,3,'#f2c29a');X.rr(px-3,p.y-10,6,2,1,'#e8443a');c.strokeStyle='#2a3a4a';c.lineWidth=2;c.beginPath();c.moveTo(px-1,p.y+6);c.lineTo(px-3+(p.on?0:Math.sin(t*.3)*2),p.y+12);c.moveTo(px+1,p.y+6);c.lineTo(px+3,p.y+12);c.stroke();
  if(!p.on){c.strokeStyle='#f2c29a';c.beginPath();c.moveTo(px,p.y-2);c.lineTo(px+3,p.y-10);c.stroke();}
  hearts(lives,6,8);T(Math.round(dist/10)+' M',160,8,'#fff',1,'c');T('SCORE '+g.score,W-6,8,'#fff',1,'r');fx.draw();};
 return g;}});

/* ================= CARTOGRAPHER ================= */
// survey an unknown island: walk, ink in what you see, plant flags on landmarks and get back to the boat before supplies end
A.add({id:'cartographer',name:'CARTOGRAPHER',cat:'SIM',time:300,tags:'map making survey explore fog island parchment landmarks',how:'ARROWS WALK, A SURVEYS A LANDMARK. HILLS ARE SLOW, RIVERS NEED A FORD. RETURN TO THE BOAT.',make(){
 const g={over:null,score:0},fx=X.fx(),CW=8,NX=40,NY=28;let map,seen,p,sup,isle=0,t=0,flags=0,lm;
 const build=()=>{isle++;map=[];seen=[];const sd=isle*97;for(let j=0;j<NY;j++){map.push([]);seen.push([]);for(let i=0;i<NX;i++){const dx=(i-NX/2)/(NX/2),dy=(j-NY/2)/(NY/2),d=Math.hypot(dx,dy*1.15);
    const n=Math.sin(i*.31+sd)*Math.cos(j*.27+sd*.5)*.25+hash(i+sd,j)*.12;const e=1-d+n;map[j].push(e<.15?0:e<.3?1:e<.62?2:e<.78?3:4);seen[j].push(0);}}
  // a river from the high ground to the sea, with one ford
  let rx=NX/2+ri(6)-3,ry=NY/2;for(let s=0;s<40&&map[ry]&&map[ry][rx]>0;s++){map[ry][rx]=5;ry+=Math.random()<.6?1:0;rx+=Math.random()<.5?1:-1;rx=cl(rx,1,NX-2);ry=cl(ry,1,NY-2);if(s===12)map[ry][rx]=6;}
  lm=[];for(let k=0;k<40&&lm.length<4;k++){const i=ri(NX),j=ri(NY);if(map[j][i]>=2&&map[j][i]<5&&lm.every(l=>Math.abs(l.i-i)+Math.abs(l.j-j)>8))lm.push({i,j,k:lm.length%3,got:0});}
  let bi=0,bj=NY/2|0;while(bi<NX&&map[bj][bi]===0)bi++;p={x:(bi)*CW+4,y:bj*CW+4,bx:(bi-1)*CW+4,by:bj*CW+4};sup=1;};build();
 const tile=(x,y)=>{const i=Math.floor(x/CW),j=Math.floor(y/CW);return map[j]&&map[j][i]!==undefined?map[j][i]:0;};
 g.update=()=>{t++;const k=A.in(0),h=A.hit(0);const here=tile(p.x,p.y),sp=here===3?.45:here===4?.3:.8;
  const nx=p.x+ax(k)*sp,ny=p.y+ay(k)*sp,nt=tile(nx,ny);if(nt!==0&&nt!==5){p.x=cl(nx,2,NX*CW-2);p.y=cl(ny,2,NY*CW-2);}
  if(ax(k)||ay(k))sup-=.0006*(here>=3?2:1);
  const ci=Math.floor(p.x/CW),cj=Math.floor(p.y/CW),R=here===4?7:here===3?5:3;let newly=0;for(let j=cj-R;j<=cj+R;j++)for(let i=ci-R;i<=ci+R;i++)if(seen[j]&&seen[j][i]===0&&hyp(i-ci,j-cj)<=R){seen[j][i]=1;newly++;}if(newly){g.score+=newly;}
  if(h.a){const l=lm.find(l=>!l.got&&Math.abs(l.i-ci)<=1&&Math.abs(l.j-cj)<=1);if(l){l.got=1;flags++;g.score+=150;fx.pop(p.x,p.y-10,'LANDMARK +150','#c83a3a');S('coin');}}
  if(hyp(p.x-p.bx,p.y-p.by)<10&&t>60&&lm.some(l=>l.got)){const pct=seen.flat().filter(Boolean).length/(NX*NY);const bonus=Math.round(pct*500);g.score+=bonus;fx.pop(160,110,'MAP DELIVERED +'+bonus,'#ffe07a');S('win');t=0;build();return;}
  if(sup<=0){g.over='LOST AT SEA · '+(isle-1)+' MAPS';S('lose');}};
 const TC=['#5a8ab0','#e8d8a8','#9ab86a','#7a8a4a','#8a7a6a','#4a7ab0','#c8a878'];
 g.draw=()=>{const c=A.c;c.fillStyle='#e8dcc0';c.fillRect(0,0,W,H);
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){if(!seen[j][i])continue;const v=map[j][i],x=i*CW,y=j*CW+8;c.fillStyle=TC[v];c.fillRect(x,y,CW,CW);
   if(v===3){c.strokeStyle='rgba(60,40,20,.5)';c.beginPath();c.moveTo(x+1,y+6);c.lineTo(x+4,y+2);c.lineTo(x+7,y+6);c.stroke();}if(v===4){X.poly([[x,y+7],[x+4,y],[x+8,y+7]],'#6a5a4a');X.poly([[x+3,y+2],[x+4,y],[x+5,y+2]],'#fff');}
   if(v===0&&(i+j+(t>>4))%7===0){c.strokeStyle='rgba(255,255,255,.4)';c.beginPath();c.moveTo(x+1,y+4);c.lineTo(x+5,y+4);c.stroke();}}
  c.fillStyle='rgba(120,90,50,.12)';for(let i=0;i<60;i++)c.fillRect(hash(i,4)*W,hash(i,5)*H,2+hash(i,6)*8,1);
  for(const l of lm){const x=l.i*CW+4,y=l.j*CW+12;if(!seen[l.j][l.i])continue;if(l.got){c.strokeStyle='#4a2a1a';c.beginPath();c.moveTo(x,y);c.lineTo(x,y-10);c.stroke();X.poly([[x,y-10],[x+7,y-8],[x,y-6]],'#c83a3a');}else{X.glow(x,y-4,10,'#ffe07a',.5);T(['?','!','*'][l.k],x,y-8,'#4a2a1a',1,'c');}}
  X.rr(p.bx-6,p.by+4,12,6,2,'#6a4a2a');c.strokeStyle='#4a2a1a';c.beginPath();c.moveTo(p.bx,p.by+4);c.lineTo(p.bx,p.by-6);c.stroke();X.poly([[p.bx,p.by-6],[p.bx+6,p.by],[p.bx,p.by]],'#f2ead8');
  X.disc(p.x,p.y+8,3,'#2a2a3a');X.disc(p.x,p.y+5,2,'#f2c29a');
  c.strokeStyle='rgba(80,50,20,.6)';c.lineWidth=2;c.strokeRect(1,9,W-2,H-10);c.fillStyle='#d8c8a0';c.fillRect(0,0,W,9);T('ISLAND '+isle+'  FLAGS '+flags,4,2,'#4a2a1a',1);X.meter(150,2,60,5,sup,sup<.25?'#c83a3a':'#6a8a4a');T('SUPPLIES',214,2,'#4a2a1a',1);T(''+g.score,W-4,2,'#4a2a1a',1,'r');fx.draw();};
 return g;}});

/* ================= TELEGRAPH ================= */
// tap words out on a brass telegraph key: short press for a dot, long press for a dash
A.add({id:'telegraph',name:'TELEGRAPH',cat:'PARTY',time:120,tags:'morse code telegraph key typing rhythm dots dashes',how:'HOLD A: A TAP IS A DOT, A LONG PRESS A DASH. PAUSE TO END A LETTER. THE CODE IS SHOWN.',make(){
 const g={over:null,score:0},fx=X.fx(),MC={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..'};
 const WORDS=['SOS','HELLO','TRAIN','STORM','NORTH','RIVER','LIGHT','QUICK','HARBOR','SIGNAL','ORBIT','WIRE','FOX','DAWN','ZERO','JAZZ','VALVE','EXPRESS'];
 let word,pos,code,hold=0,gap=0,t=0,ok=0,miss=0,streak=0,keyDown=false,paper=[];
 const nextWord=()=>{word=WORDS[ri(WORDS.length)];pos=0;code='';};nextWord();
 g.update=()=>{t++;const k=A.in(0);const want=MC[word[pos]];
  if(k.a){if(!keyDown)S('tick');keyDown=true;hold++;gap=0;}else{if(keyDown){code+=hold>14?'-':'.';paper.push({c:hold>14?'-':'.',x:0});keyDown=false;hold=0;
    if(!want.startsWith(code)){miss++;streak=0;fx.pop(160,90,'WRONG '+word[pos]+' IS '+want,'#ff8a6a');S('hit');code='';}}gap++;
   if(code&&gap>22){if(code===want){ok++;streak++;g.score+=10+Math.min(20,streak*2);S('coin');pos++;if(pos>=word.length){g.score+=word.length*10;fx.pop(160,70,word+' SENT +'+word.length*10,'#9fe8a8');S('win');nextWord();}}else{miss++;streak=0;fx.pop(160,90,'INCOMPLETE','#ff8a6a');S('hit');}code='';}}
  for(const q of paper)q.x+=.6;paper=paper.filter(q=>q.x<300);};
 g.draw=()=>{const c=A.c;X.cache('tg_bg',()=>{X.vg(0,0,W,H,['#2a1e14','#3a2a1c','#1a120c']);X.wood(0,150,W,90,'#5a3a22');X.glow(160,0,160,'#ffd08a',.18);});
  X.panel(20,12,280,58);T('SEND',34,18,'#cdb',1);T(word,160,26,'#fff',3,'c');const wx=160-(word.length*12*1-3)/2;X.rr(wx+pos*12-1,50,10,2,1,'#ffe07a');
  T(word[pos]+'  '+MC[word[pos]],160,58,'#ffe07a',1,'c');
  // paper tape
  X.rr(0,86,W,18,0,'#f2ead8');for(const q of paper){const x=W-20-q.x;if(q.c==='.')X.disc(x,95,2,'#2a2a2a');else X.rr(x-5,93,10,4,1,'#2a2a2a');}
  c.fillStyle='#2a2a2a';T(code,160,112,'#fff',2,'c');
  // the key
  const dn=keyDown?3:0;X.rr(110,196,100,14,3,'#2a2a2a');X.rr(118,180+dn,84,8,3,'#c8963a');X.rr(118,180+dn,84,3,2,'#f2c86a');X.disc(206,184+dn,8,'#1a1a1a');X.disc(206,182+dn,6,'#3a3a3a');X.rr(150,188,8,10,1,'#8a6a2a');
  if(keyDown){X.glow(160,200,30,'#8ad8ff',.3);}X.meter(110,166,100,4,Math.min(1,hold/14),hold>14?'#ff8a3a':'#8ad8ff');T(hold>14?'DASH':'DOT',214,165,'#cdb',1);
  T('LETTERS '+ok,8,H-12,'#fff',1);T('MISSES '+miss,160,H-12,'#ff8a6a',1,'c');T('SCORE '+g.score,W-8,H-12,'#ffe07a',1,'r');fx.draw();};
 return g;}});

/* ================= AVALANCHE PATROL ================= */
// snow piles up on four slopes; set off small controlled slides while the runs below are clear, before it lets go by itself
A.add({id:'avalanchepatrol',name:'AVALANCHE PATROL',cat:'ACTION',time:180,tags:'avalanche ski patrol snow mountain explosive safety',how:'LEFT/RIGHT PICK A SLOPE, A THROWS A CHARGE. RELEASE SNOW ONLY WHEN NO SKIER IS BELOW.',make(){
 const g={over:null,score:0},fx=X.fx(),NZ=4;let zones=[],skiers=[],sel=0,t=0,lives=3,slides=[],charge=null;
 for(let i=0;i<NZ;i++)zones.push({x:30+i*75,snow:rnd(.4),rate:.0009+rnd(.0007)});
 const slide=(z,big)=>{slides.push({z,t:0,big});zones[z].snow=0;A.shake=big?8:3;S('boom');};
 g.update=()=>{t++;const h=A.hit(0);if(h.l)sel=(sel+NZ-1)%NZ;if(h.r)sel=(sel+1)%NZ;
  if(h.a&&!charge){charge={z:sel,t:0};S('blip');}
  if(charge){charge.t++;if(charge.t>30){const z=charge.z,zn=zones[z];const hitS=skiers.filter(s=>Math.abs(s.x-(zn.x+30))<30&&s.y>110);if(zn.snow>.25){slide(z,false);const pts=Math.round(zn.snow*40)+20;if(!hitS.length){g.score+=pts;fx.pop(zn.x+30,80,'SAFE RELEASE +'+pts,'#9fe8a8');}}else fx.pop(zn.x+30,80,'NOT ENOUGH SNOW','#cde');charge=null;}}
  for(const z of zones){z.snow+=z.rate*(1+t/6000);if(z.snow>=1){slide(zones.indexOf(z),true);fx.pop(z.x+30,70,'AVALANCHE!','#ff6a6a');}}
  if(t%Math.max(60,150-t/60|0)===0){const z=ri(NZ);skiers.push({x:zones[z].x+10+rnd(40),y:96,vx:(Math.random()-.5)*.6,col:['#e8443a','#3a8ae8','#f2b630','#9a4ae8'][ri(4)]});}
  for(const s of skiers){s.y+=.45;s.x+=s.vx+Math.sin(s.y*.1)*.4;if(s.y>H-14){s.done=1;g.score+=5;}}
  for(const sl of slides){sl.t++;const zx=zones[sl.z].x;for(const s of skiers){const front=96+sl.t*2.2;if(!s.done&&Math.abs(s.x-(zx+30))<(sl.big?38:26)&&Math.abs(s.y-front)<10){s.done=1;if(!s.saved){lives--;S('lose');fx.pop(s.x,s.y-10,'BURIED!','#ff6a6a');if(lives<=0){g.over='RESORT CLOSED';return;}}}}}
  slides=slides.filter(s=>s.t<70);skiers=skiers.filter(s=>!s.done);};
 g.draw=()=>{const c=A.c;X.cache('ap_bg',()=>{const c=A.c;X.sky(['#4a7ab8','#a8c8e8'],90);X.poly([[0,90],[60,30],[120,70],[180,20],[250,60],[W,30],[W,96],[0,96]],'#e8f0f8');X.poly([[60,30],[75,50],[50,50]],'#fff');X.poly([[180,20],[195,42],[168,42]],'#fff');
   X.vg(0,96,W,H-96,['#f4f8fc','#dce8f4','#c8d8e8']);for(let i=0;i<30;i++){const x=hash(i,1)*W,y=100+hash(i,2)*120;X.poly([[x,y-10],[x+5,y],[x-5,y]],'#2a4a3a');}c.fillStyle='#8a6a4a';c.fillRect(0,H-12,W,12);});
  zones.forEach((z,i)=>{const h=z.snow*30;c.fillStyle=z.snow>.8?`rgba(255,${200-z.snow*100},${200-z.snow*100},.95)`:'#ffffff';c.beginPath();c.moveTo(z.x,96);c.quadraticCurveTo(z.x+30,96-h*2,z.x+60,96);c.fill();c.strokeStyle='rgba(120,150,190,.6)';c.stroke();
   X.meter(z.x+8,100,44,3,z.snow,z.snow>.8?'#ff4a3a':'#8ab8e8');if(i===sel){X.poly([[z.x+30,10],[z.x+25,2],[z.x+35,2]],'#ffe07a');c.strokeStyle='#ffe07a';c.setLineDash([2,2]);c.strokeRect(z.x,20,60,82);c.setLineDash([]);}});
  for(const sl of slides){const zx=zones[sl.z].x,front=96+sl.t*2.2,w=sl.big?38:26;c.globalAlpha=.85*(1-sl.t/70);c.fillStyle='#fff';c.beginPath();c.ellipse(zx+30,front-10,w,16+sl.t*.2,0,0,TAU);c.fill();c.globalAlpha=1;for(let k=0;k<3;k++)X.disc(zx+30+rnd(w*2)-w,front+rnd(6),2,'#e8f0f8');}
  for(const s of skiers){X.rr(s.x-3,s.y,6,2,1,'#333');X.rr(s.x-2,s.y-7,4,6,1,s.col);X.disc(s.x,s.y-9,2,'#f2c29a');}
  if(charge){const z=zones[charge.z],f=charge.t/30;X.disc(160+(z.x+30-160)*f,200-(200-80)*f-Math.sin(f*Math.PI)*40,2.5,'#c83a3a');}
  X.rr(150,196,20,14,3,'#c83a3a');T('+',160,200,'#fff',1,'c');hearts(lives,6,8);T('SCORE '+g.score,W-6,8,'#123',1,'r');fx.draw();};
 return g;}});

/* ================= ICEBREAKER ================= */
// smash a channel through pack ice to each port; thick ice needs a run-up, and the channel freezes over behind you
A.add({id:'icebreaker',name:'ICEBREAKER',cat:'ACTION',time:240,tags:'ship ice arctic ramming navigation ports fuel',how:'UP THROTTLE, DOWN REVERSE, LEFT/RIGHT STEER. RAM THICK ICE WITH A RUN-UP. REACH THE PORT.',make(){
 const g={over:null,score:0},fx=X.fx(),C=10,NX=32,NY=22;let ice,s,port,fuel=1,t=0,ports=0,cans=[];
 const build=()=>{ice=[];for(let j=0;j<NY;j++){ice.push([]);for(let i=0;i<NX;i++)ice[j].push(Math.min(3,1+Math.floor(hash(i+ports*17,j)*2.2+(Math.sin(i*.4+ports)+Math.cos(j*.5))*.6)));}
  s={x:15,y:H/2,a:0,v:0};port={x:W-20,y:30+rnd(H-70)};for(let j=-2;j<=2;j++)for(let i=0;i<3;i++){const jj=Math.floor(s.y/C)+j;if(ice[jj])ice[jj][i]=0;}
  const pj=Math.floor(port.y/C);for(let j=pj-2;j<=pj+2;j++)for(let i=NX-3;i<NX;i++)if(ice[j])ice[j][i]=0;cans=[];for(let k=0;k<3;k++){const i=6+ri(NX-12),j=2+ri(NY-4);cans.push({x:i*C+5,y:j*C+5});}};build();
 g.update=()=>{t++;const k=A.in(0);s.a+=ax(k)*.04*(.3+Math.min(1,Math.abs(s.v)));const thr=k.u?.05:k.d?-.035:0;s.v=cl(s.v+thr-s.v*.01,-.6,1.8);if(thr)fuel-=.00045;
  const nx=s.x+Math.cos(s.a)*s.v,ny=s.y+Math.sin(s.a)*s.v,i=Math.floor((nx+Math.cos(s.a)*7)/C),j=Math.floor((ny+Math.sin(s.a)*7)/C);
  if(nx<4||nx>W-4||ny<4||ny>H-4){s.v*=-.3;}else{const th=ice[j]&&ice[j][i];if(th>0){if(s.v>th*.45){ice[j][i]--;s.v*=.55;g.score+=2;fx.debris(i*C+5,j*C+5,'#e8f4fc',5,1.4);S('hit');A.shake=2+th;}else{s.v=-s.v*.4;S('blip');}}else{s.x=nx;s.y=ny;}}
  if(t%30===0){const fi=ri(NX),fj=ri(NY);if(ice[fj][fi]===0&&hyp(fi*C+5-s.x,fj*C+5-s.y)>30)ice[fj][fi]=1;}
  for(const cn of cans)if(!cn.got&&hyp(cn.x-s.x,cn.y-s.y)<9){cn.got=1;fuel=Math.min(1,fuel+.3);fx.pop(cn.x,cn.y-10,'FUEL','#ffcf6a');S('pick');}
  if(hyp(s.x-port.x,s.y-port.y)<14){ports++;const pts=200+Math.round(fuel*100);g.score+=pts;fx.pop(160,100,'PORT REACHED +'+pts,'#ffe07a');S('win');fuel=Math.min(1,fuel+.4);build();}
  if(fuel<=0){g.over='OUT OF FUEL · '+ports+' PORTS';S('lose');}};
 g.draw=()=>{const c=A.c;X.water(0,0,W,H,'#0e2a44','#1a3e5e',t*.3);
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const v=ice[j][i];if(!v)continue;const x=i*C,y=j*C;c.fillStyle=['','#c8dcea','#e2eef6','#f8fcff'][v];c.fillRect(x,y,C,C);c.fillStyle=`rgba(90,130,170,${.25-v*.05})`;c.fillRect(x,y+C-1,C,1);c.fillRect(x+C-1,y,1,C);if(v===3&&(i+j)%3===0){c.fillStyle='rgba(255,255,255,.8)';c.fillRect(x+2,y+2,3,1);}}
  X.rr(port.x-12,port.y-10,24,20,3,'#5a4a3a');X.rr(port.x-8,port.y-16,6,8,1,'#c83a3a');X.glow(port.x,port.y,20,'#ffe07a',.3+.15*Math.sin(t*.1));T('PORT',port.x,port.y-2,'#fff',1,'c');
  for(const cn of cans)if(!cn.got){X.rr(cn.x-3,cn.y-4,6,8,1,'#e8a23a');X.rr(cn.x-2,cn.y-3,4,2,0,'#c83a3a');}
  c.save();c.translate(s.x,s.y);c.rotate(s.a);X.shadow(0,2,10,4,.3);X.poly([[-9,-4],[6,-4],[10,0],[6,4],[-9,4]],'#c83a3a');X.rr(-6,-3,8,6,1,'#f2f2f2');X.rr(-4,-2,2,4,0,'#2a2a2a');c.restore();
  if(s.v>.3&&t%3===0)fx.spark(s.x-Math.cos(s.a)*10,s.y-Math.sin(s.a)*10,'rgba(255,255,255,.6)',2,.6);
  X.meter(6,6,60,5,fuel,fuel<.25?'#ff4a3a':'#ffcf6a');T('FUEL',70,5,'#fff',1);X.meter(6,14,60,4,Math.abs(s.v)/1.8,'#8ad8ff');T('SPEED',70,13,'#fff',1);T('PORTS '+ports+'  SCORE '+g.score,W-6,6,'#fff',1,'r');fx.draw();};
 return g;}});
})();
