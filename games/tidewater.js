/* PIXEL ARCADE - tidewater pack (round 50, new games 21-30): a lifeguard, a coffee bar, a clock repair shop, a fire
   lookout, a carrier pigeon, a trapeze act, geysers, stone skipping, a timber block tower and a beachcomber's metal
   detector. Every one runs on the round clock and ends on the results screen; the versus ones have three CPU levels. */
(function(){'use strict';const A=window.A,{W,H}=A,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0),TAU=Math.PI*2,hyp=Math.hypot;
const tu=(a,b)=>a>b?'TIME UP - '+A.win(0):b>a?'TIME UP - '+A.win(1):'TIME UP - DRAW';
const hash=(i,j)=>{let h=(i*374761393+j*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
const T=(s,x,y,col,sc,al)=>X.ot(s,x,y,col,sc||1,al);
const hearts=(n,x,y=8)=>{for(let i=0;i<3;i++)X.heart(x+i*12,y,1,i<n?'#ff4f6d':'rgba(255,255,255,.2)');};
const person=(x,y,shirt,skin='#f2c29a',hair='#4a2a1a')=>{X.rr(x-3,y-9,6,8,2,shirt);X.disc(x,y-12,3,skin);X.rr(x-3,y-15,6,2,1,hair);};

/* ================= LIFEGUARD ================= */
// swimmers get into trouble; sprint down the sand, swim out against the rip, and tow them back to the beach
A.add({id:'lifeguard',name:'LIFEGUARD',cat:'ACTION',time:180,tags:'beach lifeguard rescue swimmers rip current sea',how:'ARROWS RUN AND SWIM, A GRABS A SWIMMER IN TROUBLE. TOW THEM TO THE SAND. MIND THE RIPS.',make(){
 const g={over:null,score:0},fx=X.fx(),SH=170;let p={x:160,y:200,tow:null},sw=[],rips=[],t=0,lives=3,jelly=[];
 for(let i=0;i<6;i++)sw.push({x:20+rnd(W-40),y:40+rnd(110),vx:0,vy:0,trouble:0,ph:rnd(6)});
 for(let i=0;i<2;i++)rips.push({x:60+i*170+rnd(40),w:26});for(let i=0;i<3;i++)jelly.push({x:rnd(W),y:30+rnd(120),ph:rnd(6)});
 g.update=()=>{t++;const k=A.in(0),h=A.hit(0),inSea=p.y<SH,sp=inSea?(p.tow?.55:.9):1.7;p.x=cl(p.x+ax(k)*sp,6,W-6);p.y=cl(p.y+ay(k)*sp,20,H-8);
  for(const r of rips)if(inSea&&Math.abs(p.x-r.x)<r.w)p.y-=.35;
  for(const j of jelly){j.x+=Math.sin(t*.01+j.ph)*.3;if(inSea&&hyp(j.x-p.x,j.y-p.y)<8&&t%20===0){fx.pop(p.x,p.y-12,'STING','#c88aff');S('hit');p.y+=3;}}
  if(t%Math.max(120,300-t/20|0)===0){const c=sw.filter(s=>!s.trouble);if(c.length){const s=c[ri(c.length)];s.trouble=1;s.left=600-Math.min(300,t/12);S('blip');}}
  for(const s of sw){if(s===p.tow){s.x=p.x;s.y=p.y-4;continue;}if(s.trouble){s.left--;for(const r of rips)if(Math.abs(s.x-r.x)<r.w)s.y=Math.max(24,s.y-.08);
    if(s.left<=0){lives--;s.trouble=0;s.x=20+rnd(W-40);s.y=60+rnd(80);fx.pop(160,40,'SWIMMER LOST','#ff6a6a');S('lose');A.shake=4;if(lives<=0){g.over='BEACH CLOSED';return;}}}
   else{s.x=cl(s.x+Math.sin(t*.01+s.ph)*.2,10,W-10);}}
  if(h.a&&!p.tow){const s=sw.find(s=>s.trouble&&hyp(s.x-p.x,s.y-p.y)<12);if(s){p.tow=s;S('pick');}}
  if(p.tow&&p.y>SH+6){const s=p.tow;const pts=50+Math.round(s.left/10);g.score+=pts;fx.pop(p.x,p.y-16,'SAVED +'+pts,'#9fe8a8');S('coin');s.trouble=0;s.x=20+rnd(W-40);s.y=50+rnd(90);p.tow=null;}};
 g.draw=()=>{const c=A.c;X.water(0,0,W,SH,'#1a6a9a','#2a8ac0',t*.6);c.fillStyle='rgba(255,255,255,.25)';for(let i=0;i<5;i++){const y=SH-6-i*30+Math.sin(t*.03+i)*3;c.fillRect(0,y,W,1);}
  X.cache('lg_sand',()=>{});X.vg(0,SH,W,H-SH,['#f2dca8','#e8c888','#d8b070']);c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.moveTo(0,SH);for(let x=0;x<=W;x+=10)c.lineTo(x,SH+Math.sin(x*.05+t*.05)*2-1);c.lineTo(W,SH+4);c.lineTo(0,SH+4);c.fill();
  for(const r of rips){c.fillStyle='rgba(10,40,70,.25)';c.fillRect(r.x-r.w,0,r.w*2,SH);T('RIP',r.x,SH-14,'rgba(255,255,255,.6)',1,'c');}
  for(const j of jelly){c.globalAlpha=.7;X.ell(j.x,j.y,4,3,'#d8a8ff');c.globalAlpha=1;}
  X.rr(270,SH+20,30,4,1,'#c83a3a');X.rr(274,SH+24,2,26,0,'#8a5a3a');X.rr(294,SH+24,2,26,0,'#8a5a3a');X.poly([[268,SH+20],[285,SH+8],[302,SH+20]],'#e8443a');
  for(const s of sw){if(s===p.tow)continue;X.disc(s.x,s.y,3,'#f2c29a');if(s.trouble){const f=s.left/600;c.strokeStyle=f<.3?'#ff4a3a':'#ffcf3a';c.lineWidth=2;c.beginPath();c.arc(s.x,s.y,7,-Math.PI/2,-Math.PI/2+TAU*f);c.stroke();
   c.strokeStyle='#f2c29a';c.lineWidth=1.5;const w=Math.sin(t*.4)*3;c.beginPath();c.moveTo(s.x-2,s.y);c.lineTo(s.x-5,s.y-5+w);c.moveTo(s.x+2,s.y);c.lineTo(s.x+5,s.y-5-w);c.stroke();if(t%30<15)T('HELP',s.x,s.y-16,'#fff',1,'c');}
   else{c.strokeStyle='rgba(255,255,255,.4)';c.beginPath();c.arc(s.x,s.y+1,5,0,Math.PI);c.stroke();}}
  if(p.y<SH){X.disc(p.x,p.y,3.4,'#c88a5a');X.rr(p.x-3,p.y-6,6,2,1,'#e8443a');if(p.tow){X.disc(p.x,p.y-5,3,'#f2c29a');X.rr(p.x-6,p.y+2,12,3,1,'#e8443a');}}else person(p.x,p.y,'#e8443a','#c88a5a');
  hearts(lives,6,8);T('SCORE '+g.score,W-6,8,'#fff',1,'r');fx.draw();};
 return g;}});

/* ================= BARISTA ================= */
// pull the shot, steam the milk, foam it and serve each customer the drink on their ticket before they lose patience
A.add({id:'barista',name:'BARISTA',cat:'SIM',time:180,tags:'coffee cafe espresso latte cappuccino orders timing',how:'LEFT/RIGHT PICK A STATION, HOLD A TO POUR (STOP IN THE GREEN), B SERVES. 3 WRONG DRINKS.',make(){
 const g={over:null,score:0},fx=X.fx(),ST=['SHOT','MILK','FOAM','COCOA'],SC=['#5a3a22','#f2ead8','#fff','#7a4a2a'],MENU=[['ESPRESSO',[0]],['LATTE',[0,1]],['CAPPUCCINO',[0,1,2]],['MOCHA',[3,0,1]],['FLAT WHITE',[0,1]],['HOT COCOA',[3,1,2]]];
 let sel=0,cup=[],pour=0,q=[],t=0,strikes=0,served=0,qual=[];
 const cust=()=>{const m=MENU[ri(MENU.length)];q.push({n:m[0],r:m[1],pat:1,col:['#e8443a','#3a8ae8','#f2b630','#4ab86a','#9a4ae8'][ri(5)]});};cust();
 g.update=()=>{t++;const k=A.in(0),h=A.hit(0);if(h.l)sel=(sel+3)%4;if(h.r)sel=(sel+1)%4;
  if(k.a){pour=Math.min(1.2,pour+.016);if(t%6===0)S('tick');}else if(pour>0){if(cup.length<3){const good=pour>.65&&pour<.9;cup.push(sel);qual.push(good?1:pour>.9?.4:.6);fx.pop(80+sel*55,120,good?'PERFECT':pour>.9?'OVERFLOW':'SHORT',good?'#9fe8a8':'#ff8a7a');S(good?'pick':'hit');}pour=0;}
  if(h.b&&q.length&&cup.length){const c=q[0],ok=c.r.length===cup.length&&c.r.every((v,i)=>v===cup[i]);q.shift();
   if(ok){const qv=qual.reduce((a,b)=>a+b,0)/qual.length;const pts=Math.round((20+c.pat*30)*qv);g.score+=pts;served++;fx.pop(60,60,'+'+pts+(qv>.95?' GREAT CUP':''),'#ffe07a');S('coin');}else{strikes++;fx.pop(60,60,'WRONG DRINK','#ff6a6a');S('lose');if(strikes>=3){g.over='CAFE CLOSED';return;}}cup=[];qual=[];}
  if(h.d){cup=[];qual=[];S('blip');}
  if(t%Math.max(120,280-t/25|0)===0&&q.length<5)cust();
  for(const c of q)c.pat-=.0009;if(q.length&&q[0].pat<=0){q.shift();strikes++;fx.pop(60,60,'WALKED OUT','#ff6a6a');S('lose');if(strikes>=3){g.over='CAFE CLOSED';return;}}};
 g.draw=()=>{const c=A.c;X.cache('ba_bg',()=>{const c=A.c;X.vg(0,0,W,H,['#3a2a20','#4a3628','#2a1e16']);for(let i=0;i<10;i++){X.rr(i*34,0,2,90,0,'rgba(0,0,0,.2)');}X.wood(0,140,W,100,'#6a4426');X.rr(0,138,W,6,1,'#8a5a32');
   X.glow(80,0,90,'#ffd08a',.25);X.glow(240,0,90,'#ffd08a',.25);});
  q.forEach((cu,i)=>{const x=40+i*56,y=110;c.save();c.translate(x,y+26);c.scale(2.2,2.2);X.shadow(0,1,6,2,.3);person(0,0,cu.col,['#f2c29a','#c88a5a','#8a5a3a'][i%3],['#4a2a1a','#1a1a1a','#c8a040'][(i+1)%3]);c.restore();X.panel(x-24,12,48,46);T(cu.n.split(' ')[0],x,16,'#fff',1,'c');cu.r.forEach((v,j)=>X.rr(x-18+j*13,28,10,10,2,SC[v]));X.meter(x-18,48,36,4,cu.pat,cu.pat<.3?'#ff4a3a':'#9fe8a8');});
  ST.forEach((s,i)=>{const x=80+i*55;X.block(x-20,150,40,40,'#8a8a92',4);X.rr(x-14,156,28,10,2,'#2a2a2e');T(s,x,158,i===sel?'#ffe07a':'#ccc',1,'c');X.rr(x-3,166,6,8,1,'#3a3a40');if(i===sel){c.strokeStyle='#ffe07a';c.lineWidth=1.5;c.strokeRect(x-22,148,44,44);}
   if(i===sel&&pour>0){c.fillStyle=SC[i];c.fillRect(x-1,174,2,14);X.meter(x-18,196,36,5,Math.min(1,pour),pour>.9?'#ff4a3a':pour>.65?'#9fe8a8':'#ffcf3a');c.fillStyle='rgba(255,255,255,.6)';c.fillRect(x-18+36*.65,194,1,9);c.fillRect(x-18+36*.9,194,1,9);}});
  // the cup on the counter
  const cx=280,cy=214;X.rr(cx-12,cy-20,24,22,4,'#f6f2ea');cup.forEach((v,i)=>X.rr(cx-10,cy-2-(i+1)*6,20,6,i===cup.length-1?2:0,SC[v]));X.rr(cx-12,cy-20,24,2,1,'#fff');c.strokeStyle='#f6f2ea';c.lineWidth=2;c.beginPath();c.arc(cx+13,cy-10,4,-1.4,1.4);c.stroke();
  T('DOWN EMPTIES',cx,cy+6,'#cdb',1,'c');T('SERVED '+served,6,H-10,'#fff',1);for(let i=0;i<3;i++)X.rr(W-40+i*12,H-12,9,8,2,i<strikes?'#ff4a3a':'rgba(255,255,255,.2)');T('SCORE '+g.score,160,H-10,'#ffe07a',1,'c');fx.draw();};
 return g;}});

/* ================= CLOCKMAKER ================= */
// set each clock in the repair shop to the time on its tag; the hour hand is geared to the minute hand like a real movement
A.add({id:'clockmaker',name:'CLOCKMAKER',cat:'PUZZLE',time:240,tags:'clock time telling analog hands roman numerals learning',how:'LEFT/RIGHT TURN THE MINUTE HAND (HOLD UP: FASTER), A CHECKS THE TIME.',make(){
 const g={over:null,score:0},fx=X.fx();let m,tgt,face,n=0,t=0,streak=0,tagTxt,wrong=0,ok=0;
 const W2=['ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN','ELEVEN','TWELVE'];
 const words=(hh,mm)=>{const h12=((hh+11)%12)+1,nx=(hh%12)+1;if(mm===0)return W2[h12-1]+" O'CLOCK";if(mm===15)return'QUARTER PAST '+W2[h12-1];if(mm===30)return'HALF PAST '+W2[h12-1];if(mm===45)return'QUARTER TO '+W2[nx-1];if(mm<30)return mm+' PAST '+W2[h12-1];return(60-mm)+' TO '+W2[nx-1];};
 const next=()=>{n++;const step=n<4?15:n<8?5:1;const hh=1+ri(12),mm=ri(60/step)*step;tgt=hh%12*60+mm;face=n<3?0:ri(3);m=ri(720);
  tagTxt=n<4||ri(2)?String(hh).padStart(2,' ')+':'+String(mm).padStart(2,'0'):words(hh,mm);};next();
 g.update=()=>{t++;const k=A.in(0),h=A.hit(0);const sp=k.u?6:1;if(k.r&&(t%2===0||k.u))m=(m+sp)%720;if(k.l&&(t%2===0||k.u))m=(m+720-sp)%720;if(h.r||h.l)S('tick');
  if(h.a){if(m===tgt){streak++;ok++;const pts=50+streak*10+(face?20:0);g.score+=pts;fx.pop(160,120,'TICK-TOCK +'+pts,'#9fe8a8');S('win');next();}else{streak=0;wrong++;const d=Math.min(Math.abs(m-tgt),720-Math.abs(m-tgt));fx.pop(160,120,d<6?'SO CLOSE':'NOT YET','#ff8a7a');S('hit');}}};
 g.draw=()=>{const c=A.c;X.cache('ck_bg',()=>{const c=A.c;X.vg(0,0,W,H,['#2a1e16','#3a2a1e','#1e140e']);X.wood(0,200,W,40,'#6a4426');for(let i=0;i<4;i++){X.disc(30+i*86,40,16,'#4a3a2a');X.disc(30+i*86,40,13,'#e8dcc0');}});
  for(let i=0;i<4;i++){const x=30+i*86,a=(t*.02+i)*TAU/12;c.strokeStyle='#2a2a2a';c.beginPath();c.moveTo(x,40);c.lineTo(x+Math.sin(a)*9,40-Math.cos(a)*9);c.stroke();}
  const cx=160,cy=128,R=58;X.glow(cx,cy,R+20,'#ffd08a',.15);X.disc(cx,cy,R+6,'#8a5a2a');X.disc(cx,cy,R+3,'#c8963a');X.disc(cx,cy,R,'#f6efdc');
  for(let i=0;i<60;i++){const a=i/60*TAU,r0=i%5?R-4:R-8;c.strokeStyle='#3a3a3a';c.lineWidth=i%5?1:2;c.beginPath();c.moveTo(cx+Math.sin(a)*r0,cy-Math.cos(a)*r0);c.lineTo(cx+Math.sin(a)*(R-1),cy-Math.cos(a)*(R-1));c.stroke();}
  const RO=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];if(face<2)for(let i=0;i<12;i++){const a=i/12*TAU;T(face===0?String(i||12):RO[i],cx+Math.sin(a)*(R-16),cy-Math.cos(a)*(R-16)-2,'#2a2a2a',1,'c');}
  const ma=(m%60)/60*TAU,ha=m/720*TAU;const hand=(a,l,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(cx-Math.sin(a)*6,cy+Math.cos(a)*6);c.lineTo(cx+Math.sin(a)*l,cy-Math.cos(a)*l);c.stroke();};
  hand(ha,R*.5,4,'#1a1a1a');hand(ma,R*.82,2.4,'#1a1a1a');X.disc(cx,cy,3,'#c8963a');
  // the tag
  X.rr(232,92,80,40,4,'#f2ead8');c.strokeStyle='#8a6a4a';c.beginPath();c.moveTo(232,100);c.lineTo(220,96);c.stroke();T('SET TO',272,98,'#6a4a2a',1,'c');const parts=tagTxt.split(' ');if(tagTxt.length>12){T(parts.slice(0,Math.ceil(parts.length/2)).join(' '),272,110,'#2a2a2a',1,'c');T(parts.slice(Math.ceil(parts.length/2)).join(' '),272,120,'#2a2a2a',1,'c');}else T(tagTxt,272,112,'#2a2a2a',2,'c');
  T('CLOCK '+n,8,72,'#ffe07a',1);T('FIXED '+ok,8,84,'#fff',1);T('SCORE '+g.score,8,96,'#ffe07a',1);if(streak>1)T('STREAK '+streak,8,108,'#9fe8a8',1);fx.draw();};
 return g;}});

/* ================= FIREWATCH ================= */
// from the lookout, spot the smoke and send the water bomber; wind spreads the fire through dry forest
A.add({id:'firewatch',name:'FIREWATCH',cat:'SIM',time:240,tags:'forest fire lookout water bomber wind smoke spread',how:'ARROWS AIM, A SENDS THE WATER BOMBER. DON\'T LET A FIFTH OF THE FOREST BURN.',make(){
 const g={over:null,score:0},fx=X.fx(),C=8,NX=40,NY=26,OY=24;let F=[],cur={x:160,y:120},planes=[],t=0,wind=[1,0],burnt=0,trees=0;
 for(let j=0;j<NY;j++){F.push([]);for(let i=0;i<NX;i++){const v=hash(i,j)<.82&&!(Math.abs(i-NX/2)<2&&j>NY-4)?1:0;F[j].push(v);trees+=v;}}// 1 tree, 2 burning, 3 ash, 4 wet
 const ignite=()=>{for(let k=0;k<20;k++){const i=ri(NX),j=ri(NY);if(F[j][i]===1){F[j][i]=2;return;}}};ignite();
 g.update=()=>{t++;const k=A.in(0),h=A.hit(0);cur.x=cl(cur.x+ax(k)*2.2,4,W-4);cur.y=cl(cur.y+ay(k)*2.2,OY,OY+NY*C);if(t%900===0){const a=rnd(TAU);wind=[Math.round(Math.cos(a)),Math.round(Math.sin(a))];fx.pop(160,30,'WIND SHIFT','#cde');}
  if(h.a&&planes.length<2){planes.push({tx:cur.x,ty:cur.y,x:160,y:H+10,t:0});S('blip');}
  for(const p of planes){p.t++;p.x+=(p.tx-p.x)*.03;p.y+=(p.ty-p.y)*.03;if(hyp(p.tx-p.x,p.ty-p.y)<3&&!p.drop){p.drop=1;S('hit');const ci=Math.floor(p.tx/C),cj=Math.floor((p.ty-OY)/C);let put=0;for(let j=cj-2;j<=cj+2;j++)for(let i=ci-2;i<=ci+2;i++)if(F[j]&&F[j][i]!==undefined&&hyp(i-ci,j-cj)<=2.3){if(F[j][i]===2){put++;}if(F[j][i]!==3)F[j][i]=4;}if(put){g.score+=put*15;fx.pop(p.tx,p.ty-10,'+'+put*15,'#8ad8ff');}fx.ring(p.tx,p.ty,'#8ad8ff',22);}}
  planes=planes.filter(p=>!p.drop||p.t<0);
  if(t%14===0){const N=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)if(F[j][i]===2){for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const ii=i+di,jj=j+dj;if(F[jj]&&F[jj][ii]===1){const wv=di===wind[0]&&dj===wind[1]?.5:.12;if(Math.random()<wv)N.push([ii,jj]);}}if(Math.random()<.08){F[j][i]=3;burnt++;}}for(const[i,j]of N)F[j][i]=2;}
  if(t%Math.max(200,520-t/10|0)===0)ignite();if(t%60===0)for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)if(F[j][i]===4&&Math.random()<.05)F[j][i]=1;
  if(burnt>trees*.2){g.over='FOREST LOST';S('lose');}};
 g.draw=()=>{const c=A.c;X.vg(0,0,W,OY,['#6a9ac8','#a8c8e0']);
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const v=F[j][i],x=i*C,y=OY+j*C;c.fillStyle=v===3?'#3a3430':v===4?'#3a6a5a':'#6a8a3a';c.fillRect(x,y,C,C);
   if(v===1||v===4){X.poly([[x+4,y],[x+8,y+7],[x,y+7]],v===4?'#2a5a4a':hash(i,j+9)<.5?'#2a5a2a':'#3a6a2a');}
   if(v===2){const f=.6+.4*Math.sin(t*.4+i*j);X.glow(x+4,y+4,9,'#ff6a1a',.5*f);X.poly([[x+4,y-2*f],[x+7,y+7],[x+1,y+7]],'#ffb03a');}}
  c.globalAlpha=.35;for(let j=0;j<NY;j+=2)for(let i=0;i<NX;i+=2)if(F[j][i]===2){const sx=i*C+4+((t*.5)%30)*wind[0],sy=OY+j*C-((t*.3)%20);X.disc(sx,sy,5,'#888');}c.globalAlpha=1;
  for(const p of planes){c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(p.ty-p.y,p.tx-p.x));X.rr(-7,-2,14,4,2,'#f2c83a');X.rr(-2,-8,4,16,1,'#e8b82a');c.restore();}
  c.strokeStyle='#fff';c.lineWidth=1;c.beginPath();c.arc(cur.x,cur.y,10,0,TAU);c.moveTo(cur.x-14,cur.y);c.lineTo(cur.x+14,cur.y);c.moveTo(cur.x,cur.y-14);c.lineTo(cur.x,cur.y+14);c.stroke();
  X.meter(6,6,80,6,burnt/(trees*.2),'#ff6a3a');T('BURNT',90,6,'#123',1);T('WIND '+['<<','',' >>'][wind[0]+1]+(wind[1]>0?' VV':wind[1]<0?' ^^':''),180,6,'#123',1,'c');T('SCORE '+g.score,W-6,6,'#123',1,'r');fx.draw();};
 return g;}});

/* ================= CARRIER PIGEON ================= */
// carry letters from tower to tower across the city; flap, glide, eat seeds for energy, and dodge the hawks
A.add({id:'carrierpigeon',name:'CARRIER PIGEON',cat:'ACTION',time:180,tags:'pigeon bird flying letters delivery hawk glide city',how:'A FLAPS, UP/DOWN TILT THE GLIDE. FLY INTO THE GLOWING WINDOW. SEEDS GIVE ENERGY.',make(){
 const g={over:null,score:0},fx=X.fx();let b={x:60,y:100,vy:0},cam=0,en=1,hawks=[],seeds=[],t=0,lives=3,goal,inv=0,del=0;
 const newGoal=()=>{goal={x:cam+380+rnd(160),y:60+rnd(100)};};newGoal();
 g.update=()=>{t++;if(inv)inv--;const k=A.in(0),h=A.hit(0);const sp=1.4+Math.min(1.2,t/3000);cam+=sp;b.x=cam+60;
  if(h.a&&en>.05){b.vy=-2.4;en-=.04;S('blip');}b.vy+=k.u?.05:k.d?.2:.1;b.vy=Math.min(b.vy,k.u?1:3);b.y+=b.vy;en=Math.max(0,en-.0005);
  if(b.y>H-24){b.y=H-24;b.vy=0;if(t%30===0&&!inv){fx.pop(60,b.y-12,'TOO LOW','#ff8a7a');}}if(b.y<10){b.y=10;b.vy=0;}
  if(t%110===0)seeds.push({x:cam+W+20,y:40+rnd(140)});if(t%Math.max(120,260-t/30|0)===0)hawks.push({x:cam+W+40,y:20+rnd(80),dive:0});
  for(const s of seeds)if(!s.got&&hyp(s.x-b.x,s.y-b.y)<9){s.got=1;en=Math.min(1,en+.25);S('pick');g.score+=5;}
  for(const hk of hawks){hk.x-=1.2;if(!hk.dive&&hk.x-b.x<90)hk.dive=1;if(hk.dive)hk.y+=(b.y-hk.y)*.04;if(!inv&&hyp(hk.x-b.x,hk.y-b.y)<9){lives--;inv=80;S('lose');A.shake=4;fx.pop(60,b.y-14,'FEATHERS!','#ff8a7a');if(lives<=0){g.over='GROUNDED · '+del+' LETTERS';return;}}}
  if(hyp(goal.x-b.x,goal.y-b.y)<12){del++;const pts=60+Math.round(en*40);g.score+=pts;fx.pop(60,b.y-16,'DELIVERED +'+pts,'#ffe07a');S('coin');newGoal();}
  else if(goal.x<cam-20){fx.pop(60,40,'MISSED THE WINDOW','#ff8a7a');S('hit');newGoal();}
  if(en<=0&&b.y>=H-24&&t%60===0){lives--;S('lose');if(lives<=0){g.over='TOO TIRED · '+del+' LETTERS';return;}en=.4;}
  seeds=seeds.filter(s=>s.x>cam-20&&!s.got);hawks=hawks.filter(hk=>hk.x>cam-30);};
 g.draw=()=>{const c=A.c;X.cache('cp_bg',()=>{X.sky(['#6a8ac8','#b8c8e8','#f2d8b8'],H);});
  X.skyline(H-60,'#8a9ab8',cam*.2,3,false);X.skyline(H-30,'#5a6a88',cam*.5,7,true);
  const gx=goal.x-cam;X.rr(gx-14,goal.y-6,28,H-goal.y+6,2,'#7a6a5a');X.glow(gx,goal.y+4,16,'#ffe07a',.5+.2*Math.sin(t*.2));X.rr(gx-5,goal.y,10,10,2,'#ffe9a0');X.poly([[gx-16,goal.y-6],[gx,goal.y-18],[gx+16,goal.y-6]],'#5a3a2a');
  if(gx>W){T('>>',W-10,goal.y,'#ffe07a',1,'r');}
  for(const s of seeds)X.disc(s.x-cam,s.y,2,'#e8c87a');
  for(const hk of hawks){const x=hk.x-cam,f=Math.sin(t*.3)*3;X.ell(x,hk.y,7,3,'#6a4a2a');X.poly([[x-2,hk.y],[x-10,hk.y-6-f],[x+4,hk.y-1]],'#4a3a2a');X.disc(x-6,hk.y-1,2,'#f2e8d8');X.poly([[x-8,hk.y-1],[x-11,hk.y],[x-8,hk.y+1]],'#ffcf3a');}
  if(!(inv&&t%6<3)){const x=60,y=b.y,f=Math.sin(t*.5)*4;X.ell(x,y,6,4,'#8a8a9a');X.disc(x+5,y-2,3,'#7a7a8a');X.disc(x+6,y-3,.8,'#ff8a3a');X.poly([[x-2,y-1],[x-6,y-8-f],[x+3,y-1]],'#9a9aaa');X.rr(x-3,y+1,6,4,1,'#f2ead8');}
  X.meter(6,18,60,5,en,en<.25?'#ff4a3a':'#9fe8a8');T('ENERGY',70,17,'#fff',1);hearts(lives,6,6);T('LETTERS '+del+'  SCORE '+g.score,W-6,6,'#fff',1,'r');fx.draw();};
 return g;}});

/* ================= TRAPEZE ================= */
// swing, let go at the top of the arc and fly to the catcher; flip in the air for points, but finish before the catch
A.add({id:'trapeze',name:'TRAPEZE',cat:'CLASSICS',time:180,tags:'circus trapeze acrobat swing flip timing catcher',how:'A LETS GO OF THE BAR, B FLIPS. FINISH THE FLIP BEFORE THE CATCHER GRABS YOU.',make(){
 const g={over:null,score:0},fx=X.fx(),L=60;let a=-1,va=0,state='swing',p={x:0,y:0,vx:0,vy:0,rot:0,flips:0},cA=0,lives=3,t=0,round=1,bar={x:90,y:40},catcher={x:230,y:30};
 const reset=()=>{state='swing';a=-1.1;va=0;p.rot=0;p.flips=0;};reset();
 g.update=()=>{t++;const h=A.hit(0);cA=Math.sin(t*.035+round)*.9;
  if(state==='swing'){va+=-Math.sin(a)*.006;va*=.999;if(Math.abs(va)<.03&&Math.abs(a)<.2)va+=.01*Math.sign(va||1);a+=va;p.x=bar.x+Math.sin(a)*L;p.y=bar.y+Math.cos(a)*L;
   if(h.a){state='fly';p.vx=Math.cos(a)*va*L;p.vy=-Math.sin(a)*va*L;S('blip');}}
  else if(state==='fly'){p.vy+=.12;p.x+=p.vx;p.y+=p.vy;if(h.b&&!p.spin){p.spin=1;S('tick');}if(p.spin){p.rot+=.25;if(p.rot>=TAU*(p.flips+1)){p.flips++;p.spin=0;fx.pop(p.x,p.y-14,'FLIP!','#ffe07a');}}
   const hx=catcher.x+Math.sin(cA)*L*.9,hy=catcher.y+Math.cos(cA)*L*.9+10;if(hyp(p.x-hx,p.y-hy)<12){if(!p.spin){state='caught';const pts=100*round+p.flips*80;g.score+=pts;fx.pop(hx,hy-20,'CAUGHT +'+pts,'#9fe8a8');S('win');p.ct=60;}else{fx.pop(hx,hy-20,'MID-FLIP!','#ff8a7a');}}
   if(p.y>H-20){state='net';p.ct=60;lives--;S('lose');fx.pop(p.x,H-40,'INTO THE NET','#ff8a7a');if(lives<=0){g.over='SHOW OVER · '+(round-1)+' CATCHES';return;}}}
  else{p.ct--;if(state==='caught'){p.x=catcher.x+Math.sin(cA)*L*.9;p.y=catcher.y+Math.cos(cA)*L*.9+14;}if(p.ct<=0){if(state==='caught'){round++;catcher.x=200+rnd(80);catcher.y=24+rnd(20);}reset();}}};
 g.draw=()=>{const c=A.c;X.cache('tz_bg',()=>{const c=A.c;X.vg(0,0,W,H,['#2a0a2a','#4a1a3a','#1a0a1a']);for(let i=0;i<12;i++){c.fillStyle=i%2?'#a82a3a':'#f2e6d8';c.beginPath();c.moveTo(160,-20);c.lineTo(i*30-20,H);c.lineTo(i*30+10,H);c.fill();}
   X.vg(0,0,W,H,['rgba(20,0,20,.6)','rgba(20,0,20,.75)']);c.strokeStyle='rgba(255,255,255,.3)';for(let x=0;x<W;x+=8){c.beginPath();c.moveTo(x,H-20);c.lineTo(x+4,H-12);c.lineTo(x+8,H-20);c.stroke();}});
  c.save();c.globalCompositeOperation='lighter';X.glow(p.x,p.y,40,'#fff0c0',.25);c.restore();
  const rope=(ox,oy,ang,l,col)=>{const ex=ox+Math.sin(ang)*l,ey=oy+Math.cos(ang)*l;c.strokeStyle='#ccc';c.lineWidth=1;c.beginPath();c.moveTo(ox-6,oy);c.lineTo(ex-6,ey);c.moveTo(ox+6,oy);c.lineTo(ex+6,ey);c.stroke();X.rr(ex-8,ey-1,16,3,1,col);return[ex,ey];};
  rope(bar.x,bar.y,state==='swing'?a:Math.sin(t*.03)*.6,L,'#ffcf3a');const[hx,hy]=rope(catcher.x,catcher.y,cA,L*.9,'#ccc');
  X.rr(hx-3,hy+2,6,10,2,'#3a6ad8');X.disc(hx,hy+15,3,'#f2c29a');
  c.save();c.translate(p.x,p.y);c.rotate(state==='swing'?-a:p.rot);X.rr(-3,0,6,11,2,'#e8443a');X.disc(0,14,3,'#f2c29a');c.strokeStyle='#f2c29a';c.lineWidth=2;c.beginPath();c.moveTo(-2,1);c.lineTo(-3,-4);c.moveTo(2,1);c.lineTo(3,-4);c.stroke();c.restore();
  hearts(lives,6,8);T('ACT '+round,160,8,'#ffe07a',1,'c');T('SCORE '+g.score,W-6,8,'#fff',1,'r');fx.draw();};
 return g;}});

/* ================= GEYSER HOP ================= */
// climb a steaming canyon: geysers erupt in turn and throw you up to the next ledge; hot water rises below
A.add({id:'geyserhop',name:'GEYSER HOP',cat:'ACTION',time:180,tags:'geyser climb platform jump steam volcanic canyon',how:'LEFT/RIGHT MOVE, A JUMPS. STAND ON A GEYSER AS IT ERUPTS TO RIDE IT UP. THE WATER RISES.',make(){
 const g={over:null,score:0},fx=X.fx();let L=[],p={x:160,y:200,vx:0,vy:0,on:null},cam=0,water=260,t=0,top=0;
 const add=y=>{const x=20+rnd(W-80),w=36+rnd(30);L.push({x,y,w,gey:Math.random()<.45,ph:rnd(300),per:200+ri(120)});};
 for(let y=220;y>-400;y-=44)add(y);L[0].x=130;L[0].w=60;L[0].gey=true;
 g.update=()=>{t++;const k=A.in(0),h=A.hit(0);p.vx=ax(k)*1.6;p.x=cl(p.x+p.vx,4,W-4);
  if(p.on&&h.a){p.vy=-3.6;p.on=null;S('blip');}
  if(!p.on){p.vy+=.15;p.y+=p.vy;if(p.vy>0)for(const l of L)if(p.x>l.x&&p.x<l.x+l.w&&p.y>=l.y&&p.y-p.vy<=l.y+1){p.y=l.y;p.vy=0;p.on=l;break;}}
  else{p.y=p.on.y;if(p.x<p.on.x||p.x>p.on.x+p.on.w)p.on=null;}
  for(const l of L)if(l.gey){const ph=(t+l.ph)%l.per;if(ph===l.per-60)S('tick');if(ph<30&&p.on===l&&Math.abs(p.x-(l.x+l.w/2))<12){p.vy=-7.2;p.on=null;fx.pop(p.x,p.y-cam-14,'WHOOSH','#cfeaff');S('pick');}}
  const hgt=Math.max(0,Math.round((220-p.y)/10));if(hgt>top){g.score+=(hgt-top)*5;top=hgt;}
  cam=Math.min(cam,p.y-150);water-=.18+Math.min(.4,t/8000);if(water>cam+H+20)water=cam+H+20;
  while(L[L.length-1].y>cam-60)add(L[L.length-1].y-40-rnd(12));L=L.filter(l=>l.y<cam+H+40);
  if(p.y>water-4){g.over='SCALDED · '+top+' M';S('lose');}};
 g.draw=()=>{const c=A.c;X.vg(0,0,W,H,['#3a2a3a','#6a4a4a','#a87a5a']);const sy=y=>y-cam;
  c.fillStyle='#5a3a30';c.beginPath();c.moveTo(0,0);for(let y=0;y<=H;y+=10)c.lineTo(14+Math.sin((y+cam)*.05)*8,y);c.lineTo(0,H);c.fill();c.beginPath();c.moveTo(W,0);for(let y=0;y<=H;y+=10)c.lineTo(W-14-Math.sin((y+cam)*.04+2)*8,y);c.lineTo(W,H);c.fill();
  for(const l of L){const y=sy(l.y);if(y<-20||y>H+20)continue;X.block(l.x,y,l.w,8,'#8a6a5a',3);X.rr(l.x,y,l.w,2,1,'#c8a888');
   if(l.gey){const ph=(t+l.ph)%l.per,cx=l.x+l.w/2;X.ell(cx,y+1,6,2,'#2a6a8a');if(ph>l.per-60){c.globalAlpha=.4;X.disc(cx+Math.sin(t*.5)*2,y-4,3,'#fff');c.globalAlpha=1;}
    if(ph<30){const hgt=90*Math.sin(ph/30*Math.PI);X.glow(cx,y-hgt/2,hgt*.5,'#cfeaff',.3);c.fillStyle='rgba(230,245,255,.75)';c.beginPath();c.moveTo(cx-5,y);c.quadraticCurveTo(cx-10,y-hgt*.6,cx,y-hgt);c.quadraticCurveTo(cx+10,y-hgt*.6,cx+5,y);c.fill();}}}
  const wy=sy(water);X.water(0,wy,W,H-wy+10,'#3a8ac8','#7ad8ff',t);X.glow(160,wy,140,'#7ad8ff',.15);
  const px=p.x,py=sy(p.y);X.rr(px-3,py-10,6,8,2,'#3a8a4a');X.disc(px,py-13,3,'#f2c29a');X.rr(px-3,py-17,6,2,1,'#c83a3a');c.strokeStyle='#2a2a3a';c.lineWidth=2;c.beginPath();c.moveTo(px-1,py-2);c.lineTo(px-2,py);c.moveTo(px+1,py-2);c.lineTo(px+2,py);c.stroke();
  T(top+' M',160,8,'#fff',2,'c');T('SCORE '+g.score,W-6,8,'#ffe07a',1,'r');fx.draw();};
 return g;}});

/* ================= STONE SKIPPER ================= */
// take turns skipping stones across the lake: stop the angle and power needles, then count the skips
A.add({id:'stoneskipper',name:'STONE SKIPPER',cat:'VERSUS',vs:1,time:180,tags:'stone skipping lake throw angle power turns',how:'A STOPS THE ANGLE, THEN A STOPS THE POWER. LOW AND FAST SKIPS MOST. FIVE THROWS EACH.',make(){
 const g={over:null,score:0},fx=X.fx();let turn=0,phase='angle',ang=0,pow=0,needle=0,tot=[0,0],throws=[0,0],stone=null,t=0,wait=0,ripples=[],ducks=[{x:200,y:150}];
 const throwIt=()=>{const a=(5+ang*40)*Math.PI/180,v=3+pow*4;stone={x:30,y:150,h:12,vx:Math.cos(a)*v,vh:Math.sin(a)*v,skips:0};S('blip');};
 g.update=()=>{t++;for(const r of ripples)r.t++;ripples=ripples.filter(r=>r.t<50);for(const d of ducks){d.x+=Math.sin(t*.01)*.2;}
  if(wait){wait--;if(!wait){turn=1-turn;if(turn===0&&throws[0]>=5&&throws[1]>=5){g.over=tot[0]===tot[1]?'DRAW':A.win(tot[0]>tot[1]?0:1);return;}phase='angle';}return;}
  if(stone){const s=stone;s.x+=s.vx;s.vh-=.25;s.h+=s.vh;
   if(s.h<=0){const steep=Math.abs(s.vh)>Math.abs(s.vx)*.9;if(!steep&&s.vx>.7){s.skips++;s.h=0;s.vh=Math.abs(s.vh)*.55;s.vx*=.76;ripples.push({x:s.x,y:150,t:0});S('tick');}else{ripples.push({x:s.x,y:150,t:0,big:1});S('hit');
    throws[turn]++;tot[turn]+=s.skips;fx.pop(s.x,120,s.skips+' SKIP'+(s.skips===1?'':'S'),turn?'#8ab8ff':'#ff8a6a');if(s.skips>=8){fx.pop(160,90,'AMAZING!','#ffe07a');S('win');}stone=null;wait=60;}}
   for(const d of ducks)if(stone&&Math.abs(s.x-d.x)<6&&s.h<4){fx.pop(d.x,d.y-12,'QUACK!','#fff');S('hit');throws[turn]++;tot[turn]+=s.skips;stone=null;wait=60;d.x=150+rnd(130);}
   if(stone&&s.x>W+10){throws[turn]++;tot[turn]+=s.skips;fx.pop(W-40,120,s.skips+' TO THE FAR BANK!','#ffe07a');stone=null;wait=60;}
   g.score=tot[0];return;}
  needle=(Math.sin(t*(phase==='angle'?.05:.08))+1)/2;const human=turn===0||!A.cpu;let press=human?A.hit(turn).a:false;
  if(!human){const goal=phase==='angle'?.15:.95;if(Math.abs(needle-goal)<.06+(1-A.ai)*.25&&Math.random()<.2+A.ai*.3)press=true;}
  if(press){if(phase==='angle'){ang=needle;phase='power';S('tick');}else{pow=needle;throwIt();}}};
 g.draw=()=>{const c=A.c;X.cache('ss_bg',()=>{const c=A.c;X.sky(['#e8a86a','#f8d8a8'],100);X.glow(240,100,80,'#fff0c0',.5);X.hills(100,14,'#5a7a5a',0,.02,4);X.hills(108,8,'#3a5a3a',10,.04,6);X.vg(0,110,W,H-110,['#4a7aa8','#2a5a88','#1a3a5a']);X.vg(0,H-30,70,30,['#8a7a5a','#6a5a3a']);});
  for(let i=0;i<6;i++){c.fillStyle='rgba(255,230,180,.12)';c.fillRect(200+Math.sin(t*.03+i)*20,116+i*8,60-i*6,1);}
  for(const r of ripples){c.strokeStyle=`rgba(255,255,255,${.6*(1-r.t/50)})`;c.lineWidth=1;c.beginPath();c.ellipse(r.x,r.y,r.t*.5*(r.big?1.6:1),r.t*.15,0,0,TAU);c.stroke();}
  for(const d of ducks){X.ell(d.x,d.y,5,3,'#f2ead8');X.disc(d.x-4,d.y-3,2,'#2a6a3a');X.poly([[d.x-6,d.y-3],[d.x-9,d.y-2],[d.x-6,d.y-2]],'#ffb03a');}
  if(stone){X.shadow(stone.x,150,3,1,.4);X.ell(stone.x,150-stone.h,3,1.6,'#6a6a72');}
  const who=turn?'#4a8aff':'#ff6a4a';X.rr(18,H-56,6,10,2,who);X.disc(21,H-60,3,'#f2c29a');
  if(!stone&&!wait){X.panel(80,180,160,46);T((turn?A.cpu?'CPU':'P2':'P1')+' - '+(phase==='angle'?'ANGLE':'POWER'),160,184,who,1,'c');X.meter(90,198,140,6,needle,phase==='angle'?'#8ad8ff':'#ffcf3a');
   if(phase==='angle'){c.fillStyle='rgba(159,232,168,.6)';c.fillRect(90,206,140*.3,3);}else{c.fillStyle='rgba(159,232,168,.6)';c.fillRect(90+140*.75,206,140*.25,3);}T('GREEN IS BEST',160,214,'#cde',1,'c');}
  T('P1 '+tot[0]+' ('+throws[0]+'/5)',8,8,'#ff6a4a',1);T((A.cpu?'CPU ':'P2 ')+tot[1]+' ('+throws[1]+'/5)',W-8,8,'#4a8aff',1,'r');fx.draw();};
 g.timeUp=()=>tu(tot[0],tot[1]);
 return g;}});

/* ================= TIMBER TOWER ================= */
// take turns sliding a block out of the tower and stacking it on top; pull steadily, the one who topples it loses
A.add({id:'timbertower',name:'TIMBER TOWER',cat:'VERSUS',vs:1,time:180,tags:'block tower stacking pull wobble steady hands turns',how:'UP/DOWN/LEFT/RIGHT PICK A BLOCK, HOLD A TO PULL, LEFT/RIGHT FIGHT THE WOBBLE.',make(){
 const g={over:null,score:0},fx=X.fx(),BW=14,BH=8,X0=139,Y0=212;let tower=[],turn=0,selL=2,selB=1,pull=0,wob=0,wv=0,state='pick',t=0,fallT=0,loser=-1,moves=0,top=[];
 for(let i=0;i<14;i++)tower.push([1,1,1]);
 const stable=()=>tower.every((L,i)=>i>=tower.length-1||L[1]||(L[0]&&L[2]));
 const risk=(li,bi)=>{const L=tower[li];if(li>=tower.length-1)return 1;const left=L.filter(Boolean).length;if(left<2)return 1;if(bi===1)return L[0]&&L[2]?.25:1;return L[1]?.35:1;};
 g.update=()=>{t++;if(fallT){fallT++;if(fallT>90){g.over=A.win(1-loser);}return;}
  const human=turn===0||!A.cpu,k=human?A.in(turn):{},h=human?A.hit(turn):{};
  if(state==='pick'){if(human){if(h.u)selL=Math.min(tower.length-2,selL+1);if(h.d)selL=Math.max(0,selL-1);if(h.l)selB=Math.max(0,selB-1);if(h.r)selB=Math.min(2,selB+1);
    if(k.a&&tower[selL][selB]){state='pull';pull=0;wob=0;wv=0;}}
   else{let best=null,br=9;for(let li=0;li<tower.length-1;li++)for(let bi=0;bi<3;bi++)if(tower[li][bi]){const r=risk(li,bi)+Math.random()*(1-A.ai)*.8;if(r<br){br=r;best=[li,bi];}}selL=best[0];selB=best[1];state='pull';pull=0;wob=0;wv=0;}}
  else if(state==='pull'){const hold=human?k.a:true;if(!hold){state='pick';return;}
   let corr=human?ax(k):(wob>.05?-1:wob<-.05?1:0)*(Math.random()<.5+A.ai*.45?1:0);
   wv+=(Math.random()-.5)*.02*(1+risk(selL,selB)*3)-corr*.006;wv*=.96;wob+=wv;pull+=.006;
   if(Math.abs(wob)>1){tower[selL][selB]=0;fallT=1;loser=turn;S('boom');A.shake=10;fx.pop(160,60,'TIMBER!','#ff6a4a');return;}
   if(pull>=1){tower[selL][selB]=0;moves++;g.score=moves*10;S('pick');
    if(!stable()){fallT=1;loser=turn;S('boom');A.shake=10;fx.pop(160,60,'TIMBER!','#ff6a4a');return;}
    top.push(1);if(top.length===3){tower.push([1,1,1]);top=[];}fx.pop(160,Y0-tower.length*BH-14,'STEADY','#9fe8a8');turn=1-turn;state='pick';selL=Math.min(selL,tower.length-2);}}};
 g.draw=()=>{const c=A.c;X.cache('tt_bg',()=>{X.vg(0,0,W,H,['#2a3a4a','#3a4a5a','#1a2a3a']);X.wood(60,214,200,26,'#6a4426');});
  const tilt=fallT?Math.min(1.2,fallT*.015)*(loser?1:-1):wob*.03;c.save();c.translate(160,Y0);c.rotate(tilt);
  tower.forEach((L,i)=>{const y=-(i+1)*BH,alt=i%2;L.forEach((v,b)=>{if(!v)return;const sel=i===selL&&b===selB&&!fallT;const off=sel&&state==='pull'?pull*26:0;const x=-21+b*BW+off;
    X.block(x,y,BW-1,BH-1,sel?'#f2c86a':alt?'#d8a86a':['#c8985a','#d0a062','#b8884a'][b],1);
    if(alt){c.strokeStyle='rgba(90,50,20,.35)';c.lineWidth=.6;c.beginPath();c.ellipse(x+BW/2-.5,y+BH/2-.5,3,2,0,0,TAU);c.stroke();}else{c.fillStyle='rgba(90,50,20,.2)';c.fillRect(x+1,y+3,BW-3,1);}});});
  top.forEach((v,b)=>X.block(-21+b*BW,-(tower.length+1)*BH,BW-1,BH-1,'#e8b87a',1));c.restore();
  if(state==='pull'&&!fallT){X.meter(110,10,100,6,.5+wob/2,Math.abs(wob)>.6?'#ff4a3a':'#9fe8a8');c.fillStyle='#fff';c.fillRect(159,8,2,10);X.meter(110,22,100,4,pull,'#ffcf3a');T('WOBBLE',214,10,'#fff',1);T('PULL',214,21,'#fff',1);}
  const who=turn?(A.cpu?'CPU':'P2'):'P1';T(who+"'S TURN",160,H-14,turn?'#8ab8ff':'#ff8a6a',1,'c');T('MOVES '+moves,8,8,'#fff',1);T('LAYERS '+tower.length,W-8,8,'#fff',1,'r');fx.draw();};
 g.timeUp=()=>'TIME UP - DRAW';
 return g;}});

/* ================= BEACHCOMBER ================= */
// sweep the metal detector along the beach before the tide comes in: the beeps quicken as you get close, then dig
A.add({id:'beachcomber',name:'BEACHCOMBER',cat:'CLASSICS',time:180,tags:'metal detector treasure beach tide digging coins',how:'ARROWS WALK, FOLLOW THE BEEPS, HOLD A TO DIG. BEAT THE TIDE TO EACH FIND.',make(){
 const g={over:null,score:0},fx=X.fx();let p={x:160,y:180},finds=[],tide=0,t=0,dig=0,holes=[],beep=0,lost=0,got=0;
 const KIND=[['BOTTLE CAP',5,'#c8c8c8'],['OLD COIN',25,'#e8b84a'],['RING',60,'#ffe07a'],['POCKET WATCH',90,'#d8d8e8'],['DOUBLOON',150,'#ffcf3a']];
 const add=()=>{const r=Math.random(),k=r<.35?0:r<.65?1:r<.85?2:r<.95?3:4;finds.push({x:12+rnd(W-24),y:70+rnd(150),k});};for(let i=0;i<5;i++)add();
 g.update=()=>{t++;const k=A.in(0);tide=40+Math.sin(t*.004)*30+Math.min(60,t/90);if(!k.a){p.x=cl(p.x+ax(k)*1.2,6,W-6);p.y=cl(p.y+ay(k)*1.2,tide+10,H-8);dig=0;}
  let near=null,nd=99;for(const f of finds){const d=hyp(f.x-p.x,f.y-p.y);if(d<nd){nd=d;near=f;}}
  const rate=nd<6?4:nd<14?8:nd<28?16:nd<45?30:0;if(rate&&t%rate===0){beep=6;S('tick');}if(beep)beep--;
  if(k.a){dig++;if(dig%8===0)fx.debris(p.x,p.y,'#d8b070',3,1);if(dig>50){dig=0;holes.push({x:p.x,y:p.y});if(near&&nd<7){const K=KIND[near.k];g.score+=K[1];got++;fx.pop(p.x,p.y-14,K[0]+' +'+K[1],K[2]);S(near.k>=3?'win':'coin');finds.splice(finds.indexOf(near),1);add();}else{fx.pop(p.x,p.y-14,'JUST SAND','#cdb');S('blip');}}}
  for(const f of finds)if(f.y<tide){f.gone=1;lost++;}finds=finds.filter(f=>!f.gone);while(finds.length<5)add();for(const f of finds)if(f.y<tide+6)f.y=tide+10+rnd(60);
  holes=holes.filter(h=>h.y>tide);if(p.y<tide+10)p.y=tide+10;};
 g.draw=()=>{const c=A.c;X.vg(0,0,W,H,['#f2dca8','#e8c888','#d8b070']);for(let i=0;i<120;i++){c.fillStyle='rgba(160,120,70,.25)';c.fillRect(hash(i,1)*W,hash(i,2)*H,2,1);}
  for(const h of holes){X.ell(h.x,h.y,6,3,'#a8804a');X.ell(h.x,h.y-1,5,2,'#8a6a3a');}
  X.water(0,0,W,tide,'#2a7aa8','#4aa8d0',t);c.fillStyle='rgba(255,255,255,.7)';c.beginPath();c.moveTo(0,tide);for(let x=0;x<=W;x+=8)c.lineTo(x,tide+Math.sin(x*.06+t*.06)*2.5);c.lineTo(W,tide+5);c.lineTo(0,tide+5);c.fill();
  X.shadow(p.x,p.y+3,5,2,.3);person(p.x,p.y,'#3a8a6a');c.strokeStyle='#3a3a3a';c.lineWidth=1.5;c.beginPath();c.moveTo(p.x+2,p.y-7);c.lineTo(p.x+9,p.y+2);c.stroke();X.ell(p.x+10,p.y+3,4,1.6,'#2a2a2a');
  if(beep){X.glow(p.x+10,p.y+3,10,'#8affa8',.6);X.disc(p.x+4,p.y-12,1.5,'#8affa8');}if(dig)X.meter(p.x-10,p.y+8,20,3,dig/50,'#e8b84a');
  T('FINDS '+got,6,H-12,'#4a2a1a',1);T('SCORE '+g.score,W-6,H-12,'#4a2a1a',1,'r');T('WASHED AWAY '+lost,160,H-12,'#4a2a1a',1,'c');fx.draw();};
 return g;}});
})();
