(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0);
const crowd=(y0,y1,seed)=>{const c=A.c;for(let y=y0;y<y1;y+=5)for(let x=(y/5%2)*3;x<W;x+=6){const k=((x|0)*31+(y|0)*17+seed)%7;c.fillStyle=['#ff4f6d','#4dabff','#ffcf3f','#e8e0d0','#3ddc84','#c86dff','#ff9838'][k];c.globalAlpha=.55;c.fillRect(x,y+1,4,4);c.fillStyle=['#f1c7a3','#c68a5e','#6e4428'][k%3];c.fillRect(x+1,y-1,2,2);}c.globalAlpha=1;};

/* ---- PADDLE DUEL (round 37: tilted arena table, spin, smash pips, predictive CPU) ---- */
A.add({id:'pong',name:'PADDLE DUEL',cat:'SPORTS',vs:1,tags:'pong paddle tennis table arcade classic',story:'THE PADDLE LEAGUE FINAL. VEGA HAS NEVER DROPPED A SET. UNTIL TONIGHT?',how:'UP/DOWN MOVES. MOVE AS YOU HIT FOR SPIN. HOLD A ON CONTACT TO SMASH. FIRST TO 7.',make(){
 const g={over:null,score:0},fx=X.fx(),PK=['#2fd6c3','#ff4f9a'],FU=300,FV=180,PL=38,BR=3.6;
 const PJ=(u,v,h)=>{const t=v/FV,s=.78+.22*t;return[160+(u-150)*s,48+v-(h||0)*s,s];};
 let p=[FV/2,FV/2],pv=[0,0],sc=[0,0],b,serve,tr=[],hit=[0,0],gf=[0,0],scp=[0,0],rally=0,lh=-1,pip=[1,1],face=[0,0],faceT=[0,0],cpuT=FV/2,cpuR=0,best=0;
 const reset=d=>{b={u:150,v:FV/2,vu:d*2.3,vv:rnd(2)-1,spin:0,h:0,smash:0};serve=60;tr=[];rally=0;lh=-1;cpuR=0;};reset(1);
 const mood=(i,m)=>{face[i]=m;faceT[i]=90;};
 // CPU looks ahead along the ball path (walls and spin included) and aims at where it will arrive
 const predict=()=>{let u=b.u,v=b.v,vu=b.vu,vv=b.vv,sp=b.spin;for(let k=0;k<400;k++){vv+=sp*.06;sp*=.985;u+=vu;v+=vv;if(v<BR||v>FV-BR){vv*=-1;v=cl(v,BR,FV-BR);}if(u>=FU-14)return v;}return FV/2;};
 g.update=()=>{hit=hit.map(v=>v?v-1:0);gf=gf.map(v=>v?v-1:0);scp=scp.map(v=>v?v-1:0);for(let i=0;i<2;i++)if(faceT[i]>0&&--faceT[i]===0)face[i]=0;
  if(A.cpu){if(--cpuR<=0){cpuR=Math.round(14-10*A.ai);const err=(1-A.ai)*34;cpuT=b.vu>0?predict()+(rnd(2)-1)*err*.5+(A.ai>.9?(p[0]<FV/2?8:-8):0):FV/2+(b.v-FV/2)*.3;}const c=p[1];A.bot({u:c>cpuT+3,d:c<cpuT-3,a:pip[1]>0&&b.vu>0&&b.u>FU-60&&Math.random()<A.ai*.5});}
  for(let i=0;i<2;i++){const sp=i&&A.cpu?1.5+1.9*A.ai:3.3,o=p[i];p[i]=cl(p[i]+ay(A.in(i))*sp,PL/2,FV-PL/2);pv[i]=p[i]-o;}
  if(serve>0){serve--;if(serve===24)fx.ring(...PJ(150,FV/2).slice(0,2),'#ffffff',26,16);return;}
  tr.unshift([b.u,b.v,b.smash]);if(tr.length>12)tr.pop();b.vv+=b.spin*.06;b.spin*=.985;b.u+=b.vu;b.v+=b.vv;b.h=2+Math.abs(Math.sin(b.u*.03))*2;
  if(b.v<BR||b.v>FV-BR){b.vv*=-1;b.v=cl(b.v,BR,FV-BR);b.spin*=-.6;S('blip');const q=PJ(b.u,b.v);fx.spark(q[0],q[1],'#ffffff',6,1.6);fx.ring(q[0],q[1],'#bfe0ff',8,8);}
  for(let i=0;i<2;i++){const pu=i?FU-10:10;if((i?b.vu>0:b.vu<0)&&Math.abs(b.u-pu)<4+Math.abs(b.vu)*.6&&b.v>p[i]-PL/2-BR&&b.v<p[i]+PL/2+BR){
    const off=(b.v-p[i])/(PL/2),smash=A.in(i).a&&pip[i]>0,base=Math.min(6.2,Math.abs(b.vu)*1.05+.05);b.vu=(i?-1:1)*(smash?Math.min(8.5,base*1.5):base);b.vv=off*3.2+pv[i]*.4;b.spin=pv[i]*.35;b.u=i?pu-4:pu+4;b.smash=smash?1:0;
    if(smash){pip[i]--;A.shake=6;S('boom');fx.flash(PK[i],5);}else S('hit');hit[i]=10;lh=i;rally++;best=Math.max(best,rally);if(rally%3===0)pip[i]=Math.min(3,pip[i]+1);
    const q=PJ(b.u,b.v,b.h);fx.spark(q[0],q[1],smash?'#ffb347':(i?'#ff7fc0':'#7ff0e0'),smash?22:12,smash?3.6:2.6);fx.spark(q[0],q[1],'#ffffff',4,1.6);fx.ring(q[0],q[1],'#ffffff',smash?26:14,10);
    if(Math.abs(b.spin)>.6)fx.pop(q[0]+(i?-20:20),q[1]-14,'SPIN!','#bfe0ff');if(smash)fx.pop(q[0]+(i?-22:22),q[1]-14,'SMASH!','#ffb347');else if(rally>=4&&rally%2===0)fx.pop(i?270:50,cl(q[1]-14,54,H-20),'RALLY '+rally,K.y);}}
  if(b.u<-6||b.u>FU+6){const w=b.u<0?1:0,s=1-w;sc[w]++;S('score');fx.flash(PK[w],7);const q=PJ(s?FU:0,b.v);fx.ring(q[0],q[1],'#ffffff',60,20);fx.ring(q[0],q[1],PK[w],36,16);fx.spark(q[0],q[1],PK[w],22,3.8);fx.pop(q[0]+(s?-30:30),cl(q[1]-10,60,H-30),'POINT!',PK[w]);
   gf[s]=34;scp[w]=26;A.shake=7;mood(w,1);mood(s,-1);if(sc[w]>=7)g.over=A.win(w);else reset(w?-1:1);}g.score=sc[0];};
 g.timeUp=()=>sc[0]===sc[1]?'TIME UP · DRAW':A.win(sc[0]>sc[1]?0:1);
 // ---------- art ----------
 const bg=()=>{const c=A.c;X.vg(0,0,W,H,['#04060e','#0a1028','#05070f']);
  // stands: tiers of fans under the arena roof, the big screen in the middle
  for(let r=0;r<5;r++){const y=18+r*6;c.fillStyle=r%2?'#0e1430':'#121a3a';c.fillRect(0,y,W,6);for(let x=(r%2)*3;x<W;x+=6){const k=((x*31+r*17)%9+9)%9;if(k>6)continue;c.fillStyle=['#2fd6c3','#ff4f9a','#e8e0d0','#4dabff','#ffcf3f','#c86dff','#2fd6c3'][k];c.globalAlpha=.45;c.fillRect(x,y+2,4,4);c.globalAlpha=.6;c.fillStyle=['#f1c7a3','#c68a5e','#6e4428'][k%3];c.fillRect(x+1,y,2,2);c.globalAlpha=1;}}
  X.vg(0,18,W,30,['rgba(4,6,14,.2)','rgba(4,6,14,.7)']);
  // floor around the table
  X.vg(0,44,W,H-44,['#0a0e20','#141a36','#0a0e1c']);for(let i=0;i<14;i++){const x=i*24;c.fillStyle='rgba(120,160,255,.04)';c.fillRect(x,44,1,H);}
  // table body: tilted glass top with rails
  const q=(u,v,h)=>{const p=PJ(u,v,h);return[p[0],p[1]];};
  X.poly([q(-8,-6),q(FU+8,-6),q(FU+8,FV+8),q(-8,FV+8)],'#05060c');X.poly([q(-8,FV+8),q(FU+8,FV+8),[PJ(FU+8,FV+8)[0],240],[PJ(-8,FV+8)[0],240]],X.lg(0,228,0,240,['#1a2240','#080a14']));
  X.poly([q(-6,-4),q(FU+6,-4),q(FU+6,FV+4),q(-6,FV+4)],X.lg(0,44,0,232,['#8a94b4','#3a4466','#1a2040']));
  X.poly([q(0,0),q(FU,0),q(FU,FV),q(0,FV)],X.lg(0,48,0,228,['#123a8a','#1c52b8','#2a66c8','#1a4aa8']));
  for(let i=0;i<=10;i++){const a=q(i*30,0),bb=q(i*30,FV);c.strokeStyle='rgba(255,255,255,.035)';c.lineWidth=1;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(bb[0],bb[1]);c.stroke();}
  for(let j=0;j<=6;j++){const a=q(0,j*30),bb=q(FU,j*30);c.strokeStyle='rgba(255,255,255,.03)';c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(bb[0],bb[1]);c.stroke();}
  // end-zone tints, centre line and circle
  PK.forEach((col,s)=>{const u0=s?FU-40:0,u1=s?FU:40;X.poly([q(u0,0),q(u1,0),q(u1,FV),q(u0,FV)],X.lg(PJ(u0,90)[0],0,PJ(u1,90)[0],0,s?[X.rgba(col,0),X.rgba(col,.28)]:[X.rgba(col,.28),X.rgba(col,0)]));});
  c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=1.2;X.polys([q(2,2),q(FU-2,2),q(FU-2,FV-2),q(2,FV-2)],'rgba(255,255,255,.7)',1.2);X.stroke([q(150,2),q(150,FV-2)],'rgba(255,255,255,.55)',1.2);
  c.beginPath();for(let a=0;a<=32;a++){const pp=q(150+Math.cos(a/32*6.283)*26,90+Math.sin(a/32*6.283)*26);a?c.lineTo(pp[0],pp[1]):c.moveTo(pp[0],pp[1]);}c.strokeStyle='rgba(255,255,255,.55)';c.stroke();
  // glossy reflections of the roof lights
  for(const u of[70,150,230]){const m=PJ(u,40);X.ell(m[0],m[1],30*m[2],6*m[2],'rgba(255,255,255,.06)');X.ell(m[0],m[1],12*m[2],2.4*m[2],'rgba(255,255,255,.1)');}
  // front rail lights
  for(let u=0;u<=FU;u+=15){const m=PJ(u,FV+5);X.disc(m[0],m[1],1,'#ffe9a0');X.glow(m[0],m[1],5,'#ffe9a0',.4);}
  // big screen frame
  X.rr(116,20,88,24,3,'#05060c');X.rrs(116.5,20.5,87,23,3,'rgba(120,180,255,.5)',1);
  X.vignette(.4);};
 const paddle=i=>{const c=A.c,col=PK[i],u0=i?FU-13:7,u1=u0+6,v0=p[i]-PL/2,v1=p[i]+PL/2,H3=8,sq=hit[i]*.4;
  const q=(u,v,h)=>{const pp=PJ(u,v,h);return[pp[0],pp[1]];};
  {const o=(pp)=>[pp[0]+4,pp[1]+3];X.poly([o(q(u0,v0)),o(q(u1,v0)),o(q(u1,v1)),o(q(u0,v1))],'rgba(0,0,10,.4)');}
  X.glow(PJ(u0+2,p[i],4)[0],PJ(u0+2,p[i],4)[1],28,col,.3+hit[i]*.04);
  X.poly([q(i?u0:u1,v0),q(i?u0:u1,v1),q(i?u0:u1,v1,H3+sq),q(i?u0:u1,v0,H3+sq)],X.lt(col,.55));
  X.poly([q(u0,v1),q(u1,v1),q(u1,v1,H3+sq),q(u0,v1,H3+sq)],X.lt(col,.4));
  X.poly([q(u0,v0,H3+sq),q(u1,v0,H3+sq),q(u1,v1,H3+sq),q(u0,v1,H3+sq)],X.lg(0,PJ(0,v0)[1],0,PJ(0,v1)[1],[X.lt(col,1.7),col,X.lt(col,.8)]));
  X.stroke([q(u0+2,v0+3,H3+sq),q(u0+2,v1-3,H3+sq)],'rgba(255,255,255,.75)',1);for(let k=0;k<pip[i];k++){const m=PJ(u0+2,v0+8+k*8,H3+sq);X.disc(m[0],m[1],1.6,'#ffb347');}};
 const portrait=(x,i)=>{const c=A.c,m=face[i],col=PK[i],y=31;X.rr(x-13,y-11,26,22,4,'rgba(0,0,0,.6)');X.rrs(x-12.5,y-10.5,25,21,4,X.rgba(col,.8),1);
  if(i===0){X.disc(x,y+1,7,'#e0a57c');X.ell(x,y-5,7.5,3.5,'#2a1a10');X.rr(x-8,y-6,16,2.4,1,col);}
  else{X.rr(x-7,y-6,14,13,4,X.lg(0,y-6,0,y+7,['#e8ecf4','#9aa4b8']));X.rr(x-5,y-3,10,5,2,'#101828');c.fillStyle='#c0c8d8';c.fillRect(x-.5,y-10,1,4);X.disc(x,y-10,1.4,col);}
  const ey=i?y-.5:y;if(i){X.glow(x,ey,8,col,.4);c.fillStyle=col;if(m<0){c.fillRect(x-4,ey,3,1);c.fillRect(x+1,ey,3,1);}else{c.fillRect(x-4,ey-1,2,2.4);c.fillRect(x+2,ey-1,2,2.4);}}
  else{c.fillStyle='#1a0c04';c.fillRect(x-3.5,ey,1.6,1.8);c.fillRect(x+2,ey,1.6,1.8);}
  c.fillStyle=i?col:'#5a1a10';if(m>0){X.ell(x,y+4.5,2.6,1.5,i?col:'#5a1a10');}else if(m<0){c.fillRect(x-2,y+5,4,.8);c.fillRect(x-3,y+5.6,1,.8);c.fillRect(x+2,y+5.6,1,.8);}else c.fillRect(x-2,y+4.6,4,.8);};
 g.draw=()=>{X.cache('pong_r37',bg);const c=A.c;
  // camera flashes in the crowd
  for(let k=0;k<3;k++){const s=(A.t*7+k*131)%997;if(s%11<2){const x=(s*13)%W,y=20+(s%26);X.glow(x,y,6,'#ffffff',.6);}}
  // the big screen
  c.save();c.beginPath();c.rect(118,22,84,20);c.clip();X.vg(118,22,84,20,['#0a1430','#101e48']);T(sc[0],136,26,PK[0],3,'c');T(sc[1],184,26,PK[1],3,'c');T('-',160,28,'#ffffff',2,'c');c.fillStyle='rgba(255,255,255,.05)';for(let y=22;y<42;y+=2)c.fillRect(118,y,84,1);c.restore();
  portrait(100,0);portrait(220,1);X.ot(A.two?'P1':'YOU',84,28,PK[0],1,'r');X.ot(A.cpu?'VEGA':'P2',236,28,PK[1],1);
  gf.forEach((v,s)=>{if(v>0){const col=PK[1-s],m=PJ(s?FU:0,FV/2);X.glow(m[0],m[1],110,col,v/34*.55);}});
  // ball shadow, trail and body
  const bs=PJ(b.u,b.v);X.ell(bs[0]+2,bs[1]+2,BR*bs[2]*1.1,BR*bs[2]*.55,'rgba(0,0,10,.5)');
  paddle(0);paddle(1);
  const hot=b.smash||Math.abs(b.vu)>5.4,tc=b.smash?'#ffb347':hot?'#ffd27a':lh<0?'#ffffff':PK[lh],o=c.globalCompositeOperation;c.globalCompositeOperation='lighter';let q0=PJ(b.u,b.v,b.h);tr.forEach((q,k)=>{const qq=PJ(q[0],q[1],b.h);c.globalAlpha=.55*(1-k/12);X.stroke([[q0[0],q0[1]],[qq[0],qq[1]]],tc,Math.max(.6,(b.smash?7:5)-k*.45));q0=qq;});c.globalAlpha=1;c.globalCompositeOperation=o||'source-over';
  if(b.smash&&A.t%2===0){const m=PJ(b.u,b.v,b.h);fx.spark(m[0],m[1],'#ff7a30',2,1.4);}
  const bp=PJ(b.u,b.v,b.h),r=BR*bp[2];X.glow(bp[0],bp[1],hot?18:13,b.smash?'#ff9838':'#ffffff',.55);X.orb(bp[0],bp[1],r,b.smash?'#fff0d0':'#f4f4ff');
  if(Math.abs(b.spin)>.25){c.strokeStyle='rgba(191,224,255,.7)';c.lineWidth=.8;c.beginPath();const a0=A.t*b.spin*.5;c.arc(bp[0],bp[1],r+2,a0,a0+2.2);c.stroke();}
  fx.draw();
  [0,1].forEach(i=>{if(scp[i]>0){const s=1+scp[i]/26*.6;c.globalAlpha=Math.min(1,scp[i]/10);c.save();c.translate(i?220:100,70);c.scale(s,s);T(sc[i],0,-8,PK[i],4,'c');c.restore();c.globalAlpha=1;}});
  X.bar();A.hud2(sc[0],sc[1]);
  if(rally>=3&&serve<=0)X.ot('RALLY '+rally,160,H-10,rally>=8?'#ff9838':K.y,1,'c');if(serve>0&&serve<46){const m=PJ(150,FV/2);X.ot('SERVE',m[0],m[1]-24,K.y,1,'c');}};
 return g;}});

/* ---- COURT TENNIS (pseudo-3D) ---- */
A.add({id:'tennis',name:'COURT TENNIS',cat:'SPORTS',vs:1,how:'MOVE. A SWINGS. HOLD SIDE TO AIM. FIRST TO 7.',make(){
 const g={over:null,score:0},GR=.0012,fx=X.fx();let pl,b,sc=[0,0],wait=0,srv=0,msg='';
 const pr=(x,y,z)=>{const s=1/(1+y*.5);return[160+x*125*s,218-(y/(1+y*.5))*150-(z||0)*70*s,s];};
 const shoot=(i,tx,ty,t)=>{b.vx=(tx-b.x)/t;b.vy=(ty-b.y)/t;b.vz=(.5*GR*t*t-b.z)/t;b.last=i;b.bn=0;S('hit');const p=pr(b.x,b.y,b.z);fx.spark(p[0],p[1],'#ffffa0',6,1.8);};
 const serve=()=>{pl=[{x:0,y:.15,sw:0},{x:0,y:1.85,sw:0}];b={x:0,y:srv?1.8:.2,z:.4,vx:0,vy:0,vz:0,last:srv,bn:0};shoot(srv,rnd(.8)-.4,srv?.55:1.45,62);wait=0;};
 const point=(w,m)=>{sc[w]++;msg=m;wait=70;srv=w;S('score');if(sc[w]>=7)g.over=A.win(w);};serve();
 g.update=()=>{if(wait>0){if(--wait===0)serve();return;}
  if(A.cpu){const q=pl[1];let tx=0,ty=1.7;if(b.last===0){const t=Math.max(0,(1.6-b.y)/(b.vy||.01));tx=b.x+b.vx*Math.min(t,80);ty=cl(b.y>1?b.y+.1:1.6,1.2,1.9);}
   const near=Math.abs(b.x-q.x)<.2&&Math.abs(b.y-q.y)<.22;A.bot({l:q.x>tx+.05,r:q.x<tx-.05,u:q.y<ty-.05,d:q.y>ty+.05,a:near&&b.last===0&&A.t%3===0});}
  for(let i=0;i<2;i++){const q=pl[i],k=A.in(i),sp=(i&&A.cpu?.011+.012*A.ai:.024);q.x=cl(q.x+ax(k)*sp,-1.25,1.25);q.y=cl(q.y-ay(k)*sp,i?1.12:-.15,i?2.15:.88);
   if(q.sw>0)q.sw--;if(A.hit(i).a&&q.sw===0){q.sw=18;if(b.last!==i&&Math.abs(b.x-q.x)<.27&&Math.abs(b.y-q.y)<.27&&b.z<.85){const aim=ax(k)*.7+rnd(.3)-.15;shoot(i,cl(aim,-.92,.92),i?.35+rnd(.4):1.65-rnd(.4),50+rnd(12));}}}
  const oy=b.y;b.x+=b.vx;b.y+=b.vy;b.z+=b.vz;b.vz-=GR;
  if((oy-1)*(b.y-1)<=0&&oy!==b.y&&b.z<.13){point(1-b.last,'NET!');return;}
  if(b.z<0){b.z=0;b.vz*=-.72;b.bn++;const p=pr(b.x,b.y);fx.spark(p[0],p[1],'#e8d8b0',4,1.2);const inb=Math.abs(b.x)<=1.02&&(b.last===0?b.y>1&&b.y<=2.03:b.y<1&&b.y>=-.03);
   if(b.bn===1&&!inb)point(1-b.last,'OUT!');else if(b.bn===2)point(b.last,'POINT!');else S('blip');}};
 g.draw=()=>{X.cache('tennisbg2',()=>{const cc=A.c;X.sky(['#3a7ad0','#8ac4f0','#d8ecf8'],40);X.glow(270,10,60,'#fff4c0',.4);
   // stadium roof rim and tiered stands
   X.vg(0,14,W,8,['#d8dce4','#9098a8']);for(let x=0;x<W;x+=16)cc.fillRect&&(cc.fillStyle='rgba(0,0,0,.18)',cc.fillRect(x,14,1,8));
   X.vg(0,22,W,46,['#2a3040','#3a4458']);
   for(let r=0;r<6;r++){const y=24+r*7;cc.fillStyle='rgba(0,0,0,.25)';cc.fillRect(0,y+6,W,1);for(let x=(r%2)*3;x<W;x+=6){const k=((x*31+r*17)%9+9)%9;if(k===8)continue;cc.fillStyle=['#ff4f6d','#4dabff','#ffcf3f','#e8e0d0','#3ddc84','#c86dff','#ff9838','#ffffff'][k];cc.fillRect(x,y+2,4,4);cc.fillStyle='rgba(0,0,0,.25)';cc.fillRect(x,y+5,4,1);cc.fillStyle=['#f1c7a3','#c68a5e','#6e4428','#e8b890'][k%4];cc.fillRect(x+1,y,2.2,2.2);}}
   cc.fillStyle='rgba(20,30,40,.35)';cc.fillRect(0,22,W,10);
   // sponsor boards (fictional) on the back wall
   X.vg(0,66,W,10,['#1e4a34','#163a28']);[['ACE COLA',40,'#ff4f6d'],['VOLLEY TIME',120,'#ffcf3f'],['NETSPRING',200,'#4dabff'],['ACE COLA',280,'#ff4f6d']].forEach(b=>{X.rr(b[1]-34,67,68,8,1,'#0e2a1c');X.ot(b[0],b[1],69,b[2],1,'c');});
   X.vg(0,76,W,H-76,['#2a7a4a','#2f8a52','#1e6a3e']);cc.fillStyle='rgba(255,255,255,.035)';for(let y=80;y<H;y+=12)cc.fillRect(0,y,W,6);
   const q=(x,y)=>pr(x,y);X.poly([q(-1.25,-.15),q(1.25,-.15),q(1.25,2.15),q(-1.25,2.15)],'#2a8a5a');X.poly([q(-1,0),q(1,0),q(1,2),q(-1,2)],X.lg(0,70,0,218,['#3a7ad0','#2a6ab8']));
   for(let i=0;i<500;i++){const u=-1+((i*73)%200)/100,v=((i*131)%200)/100,pp=q(u,v);cc.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(0,0,40,.07)';cc.fillRect(pp[0],pp[1],1,1);}
   for(const v of[0,2]){const a=q(-.3,v),b2=q(.3,v);X.ell((a[0]+b2[0])/2,a[1]+(v?2:-2),(b2[0]-a[0])/2,3*(v?.6:1),'rgba(140,170,220,.18)');}
   // umpire chair at the net post
   const np=q(1.18,1);X.rr(np[0]+4,np[1]-26,3,26,0,'#e8e8f0');X.rr(np[0]+9,np[1]-26,3,26,0,'#e8e8f0');X.rr(np[0]+2,np[1]-30,12,5,1,'#2a5a3a');X.rr(np[0]+4,np[1]-38,8,8,2,'#1a3a6a');X.disc(np[0]+8,np[1]-41,2.4,'#f1c7a3');X.rr(np[0]+5,np[1]-44,6,2,1,'#ffffff');
   X.glow(270,0,140,'#fff6d0',.12);X.vignette(.3);
   [[-1,0,1,0],[-1,2,1,2],[-1,0,-1,2],[1,0,1,2],[-.75,0,-.75,2],[.75,0,.75,2],[-.75,.5,.75,.5],[-.75,1.5,.75,1.5],[0,.5,0,1.5]].forEach(l=>{const a=q(l[0],l[1]),c=q(l[2],l[3]);L(a[0],a[1],c[0],c[1],'rgba(255,255,255,.9)',1.2);});});
  const ents=[{y:pl[1].y,f:()=>man(1)},{y:1,f:()=>{const a=pr(-1.1,1),c=pr(1.1,1),t=pr(-1.1,1,.13),cx=A.c;cx.fillStyle='rgba(20,20,30,.35)';cx.fillRect(a[0],t[1],c[0]-a[0],a[1]-t[1]);cx.strokeStyle='rgba(255,255,255,.25)';cx.lineWidth=.5;cx.beginPath();for(let x=a[0];x<c[0];x+=3){cx.moveTo(x,t[1]);cx.lineTo(x,a[1]);}for(let y=t[1];y<a[1];y+=2){cx.moveTo(a[0],y);cx.lineTo(c[0],y);}cx.stroke();L(a[0],t[1],c[0],t[1],'#ffffff',1.5);X.vg(a[0]-2,t[1]-2,2,a[1]-t[1]+2,['#ddd','#888']);X.vg(c[0],t[1]-2,2,a[1]-t[1]+2,['#ddd','#888']);}},
   {y:b.y,f:()=>{const s=pr(b.x,b.y),p=pr(b.x,b.y,b.z);X.shadow(s[0],s[1],3*s[2]+.6,1.4*s[2]+.3,.35);X.glow(p[0],p[1],7*p[2]+2,'#e8ff60',.35);X.orb(p[0],p[1],2.8*p[2]+.8,'#e0ff40');}},{y:pl[0].y,f:()=>man(0)}];
  function man(i){const m=pl[i],p=pr(m.x,m.y),s=p[2]*1.05,sw=m.sw>8,a=sw?-2.2:-.6;A.person(p[0],p[1],{c:i?K.p:K.c,pants:'#f2f2f2',st:(m.x+m.y)*.4,s,id:i*3+2,cap:i?null:'#ffffff',arm2:a});const sx=p[0]+5*s,sy=p[1]-21*s,hx=sx-Math.sin(a)*10*s,hy=sy+Math.cos(a)*10*s,rx=hx-Math.sin(a)*6*s,ry=hy+Math.cos(a)*6*s;X.stroke([[hx,hy],[rx,ry]],'#333',1.2);A.c.strokeStyle='#ffcf3f';A.c.lineWidth=1.2;A.c.beginPath();if(A.c.ellipse)A.c.ellipse(rx-Math.sin(a)*3*s,ry+Math.cos(a)*3*s,3*s+.5,4*s+.5,a,0,6.283);A.c.stroke();}
  ents.sort((a,c)=>c.y-a.y).forEach(e=>e.f());fx.draw();X.bar();A.hud2(sc[0],sc[1]);if(wait>0)X.ot(msg,160,60,K.y,3,'c');};
 return g;}});

/* ---- BEACH VOLLEY ---- */
A.add({id:'volley',name:'BEACH VOLLEY',cat:'SPORTS',vs:1,how:'MOVE. UP JUMPS. FIRST TO 7.',make(){
 const g={over:null,score:0},GY=212,fx=X.fx();let pl,b,sc=[0,0],wait=40,spin=0,sq=[0,0];
 const reset=s=>{pl=[{x:80,y:GY,vy:0},{x:240,y:GY,vy:0}];b={x:s?232:88,y:90,vx:0,vy:0};wait=40;};reset(0);
 g.update=()=>{spin+=b.vx*.05;sq=sq.map(v=>v?v-1:0);if(wait>0){wait--;return;}
  if(A.cpu){const q=pl[1];let tx=240;if(b.x>150){let x=b.x,y=b.y,vx=b.vx,vy=b.vy,n=0;while(y<GY-22&&n++<120){vy+=.16;x+=vx;y+=vy;if(x>W-7||x<167)vx=-vx;}tx=x+8;}
   A.bot({l:q.x>tx+4,r:q.x<tx-4,u:b.x>160&&Math.abs(b.x-q.x)<30&&b.y>GY-95&&b.y<GY-40&&Math.random()<A.ai});}
  for(let i=0;i<2;i++){const q=pl[i],k=A.in(i),sp=i&&A.cpu?1.5+1.6*A.ai:3;q.x=cl(q.x+ax(k)*sp,i?180:16,i?W-16:140);if((k.u||k.a)&&q.y>=GY){q.vy=-5.2;S('jump');fx.spark(q.x,GY,'#f0d8a0',5,1.5);}q.vy+=.26;q.y+=q.vy;if(q.y>GY){if(q.vy>3)sq[i]=8;q.y=GY;q.vy=0;}
   const dx=b.x-q.x,dy=b.y-(q.y-2),d=Math.hypot(dx,dy);if(d<24&&dy<6){const nx=dx/(d||1),ny=dy/(d||1);b.x=q.x+nx*24;b.y=q.y-2+ny*24;const sp2=Math.max(4.2,Math.hypot(b.vx,b.vy)*.9);b.vx=nx*sp2+ax(k)*.8;b.vy=ny*sp2-1+q.vy*.4;S('hit');sq[i]=6;fx.ring(b.x,b.y,'#ffffff',12,10);fx.spark(b.x,b.y,'#fff8d0',5,1.8);}}
  b.vy+=.16;b.x+=b.vx;b.y+=b.vy;b.vx=cl(b.vx,-6,6);b.vy=cl(b.vy,-8,8);
  if(b.x<7){b.x=7;b.vx=Math.abs(b.vx);}if(b.x>W-7){b.x=W-7;b.vx=-Math.abs(b.vx);}if(b.y<7){b.y=7;b.vy=Math.abs(b.vy);}
  if(b.y>GY-62&&Math.abs(b.x-160)<10){if(b.y<GY-56&&b.vy>0){b.vy=-Math.abs(b.vy)*.8;b.y=GY-63;}else{b.vx=(b.x<160?-1:1)*Math.max(1.5,Math.abs(b.vx));b.x=160+(b.x<160?-10:10);}}
  if(b.y>GY-7){const w=b.x<160?1:0;sc[w]++;S('score');fx.debris(b.x,GY,'#f0d090',14,2.5);fx.ring(b.x,GY,'#ffffff',24);if(sc[w]>=7)g.over=A.win(w);else reset(w);}};
 const bg=()=>{X.sky(['#2a7ad8','#7ac0f0','#ffe0b0'],150);X.disc(262,52,18,X.rg(262,52,0,262,52,18,['#fffbe0','#ffe070','#ffb040']));X.glow(262,52,60,'#ffd070',.35);for(let i=0;i<3;i++){X.disc(40+i*90,40+(i%2)*14,7,'rgba(255,255,255,.85)');X.disc(50+i*90,36+(i%2)*14,9,'rgba(255,255,255,.85)');X.disc(62+i*90,41+(i%2)*14,6,'rgba(255,255,255,.85)');}
  X.vg(0,150,W,62,['#1a8ab8','#2ab0c8','#6ad8d0']);const c=A.c;c.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<30;i++)c.fillRect((i*47)%W,156+(i*13)%46,8+(i%3)*4,1);
  const palm=(x,h,f)=>{c.strokeStyle='#7a5a3a';c.lineWidth=3;c.beginPath();c.moveTo(x,GY);c.quadraticCurveTo(x+f*10,GY-h/2,x+f*4,GY-h);c.stroke();for(let i=0;i<6;i++){const a=i*1.05;X.stroke([[x+f*4,GY-h],[x+f*4+Math.cos(a)*16,GY-h+Math.sin(a)*6+4]],'#2a8a3a',2.5);}X.disc(x+f*4,GY-h+2,2.5,'#6a4a2a');};palm(18,70,1);palm(300,60,-1);
  X.vg(0,GY,W,28,['#f8e0a8','#e8c07a','#c89a58']);for(let i=0;i<80;i++){c.fillStyle=i%2?'rgba(160,110,50,.25)':'rgba(255,255,255,.25)';c.fillRect((i*37)%W,GY+3+(i*11)%24,1.5,1);}
  c.fillStyle='#ddd';c.fillRect(158,GY-58,4,58);c.fillStyle='rgba(255,255,255,.25)';c.fillRect(150,GY-58,20,1);};
 const slime=(q,i)=>{const col=i?'#ff4f9a':'#2fd6c3',s=sq[i]*.04,c=A.c;X.shadow(q.x,GY+1,16-(GY-q.y)*.06,3,.3);c.save();c.translate(q.x,q.y);c.scale(1+s,1-s);c.fillStyle=X.lg(0,-17,0,0,[X.lt(col,1.5),col,X.lt(col,.6)]);c.beginPath();c.arc(0,0,17,Math.PI,0);c.fill();X.ell(-6,-11,5,2.5,'rgba(255,255,255,.45)',-.4);
  const ex=i?-6:6,ea=Math.atan2(b.y-(q.y-8),b.x-(q.x+ex));X.disc(ex,-8,4,'#ffffff');X.disc(ex+Math.cos(ea)*1.8,-8+Math.sin(ea)*1.8,1.9,'#111');c.fillStyle=i?'#ffcf3f':'#ff9838';c.fillRect(-12,-15,24,2.5);c.restore();};
 g.draw=()=>{X.cache('volleybg',bg);const c=A.c;c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=.6;c.beginPath();for(let y=GY-56;y<GY-30;y+=4){c.moveTo(152,y);c.lineTo(168,y);}for(let x=152;x<=168;x+=4){c.moveTo(x,GY-56);c.lineTo(x,GY-30);}c.stroke();c.fillStyle='#fff';c.fillRect(150,GY-58,20,2);
  pl.forEach(slime);X.shadow(b.x,GY+2,6*(1-(GY-b.y)/300),1.6,.25);c.save();c.translate(b.x,b.y);X.orb(0,0,7,'#ffffff');c.rotate(spin);c.strokeStyle='#4dabff';c.lineWidth=1.4;c.beginPath();c.arc(0,0,6,0,1.6);c.stroke();c.strokeStyle='#ffcf3f';c.beginPath();c.arc(0,0,6,2.1,3.7);c.stroke();c.strokeStyle='#ff4f6d';c.beginPath();c.arc(0,0,6,4.2,5.8);c.stroke();c.restore();
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);};
 return g;}});

/* ---- HOOPS ONE ON ONE ---- */
A.add({id:'hoops',name:'HOOPS 1 ON 1',cat:'SPORTS',vs:1,how:'A SHOOTS / STEALS. UP BLOCKS. 60 SEC.',make(){
 const g={over:null,score:0},GY=205,HX=[296,24],HY=112,fx=X.fx();let pl,b,sc=[0,0],time=3600,clock=0,msg='',mt=0,net=[0,0];
 const give=i=>{pl=[{x:110,y:GY,vy:0,cd:0},{x:210,y:GY,vy:0,cd:0}];b={own:i,x:0,y:0,vx:0,vy:0,pts:2,by:i};clock=600;};give(0);
 g.update=()=>{if(mt>0)mt--;time--;net=net.map(v=>v?v-1:0);
  if(A.cpu){const q=pl[1],o=pl[0];let o2={};if(b.own===1){const d=q.x-HX[1];o2={l:d>95,a:d<=95+rnd(30)||clock<90||(Math.abs(q.x-o.x)<20&&Math.random()<.04)};}
   else if(b.own===0){const tx=o.x-10;o2={l:q.x>tx+4,r:q.x<tx-4,a:Math.abs(q.x-o.x)<18&&Math.random()<.05*A.ai};}
   else{const tx=b.own===-1?b.x:60;o2={l:q.x>tx+4,r:q.x<tx-4,u:b.own===-2&&b.by===0&&Math.abs(b.x-q.x)<26&&b.y>GY-90&&Math.random()<A.ai*.3};}A.bot(o2);}
  for(let i=0;i<2;i++){const q=pl[i],k=A.in(i),h=A.hit(i),sp=(b.own===i?2:2.4)*(i&&A.cpu?.6+.4*A.ai:1);q.x=cl(q.x+ax(k)*sp,14,W-14);if(q.cd>0)q.cd--;
   if(k.u&&q.y>=GY&&b.own!==i){q.vy=-4.6;}q.vy+=.25;q.y+=q.vy;if(q.y>GY){q.y=GY;q.vy=0;}
   if(h.a){if(b.own===i){const dx=HX[i]-q.x,dist=Math.abs(dx),t=38+dist*.12,def=Math.abs(pl[1-i].x-q.x)<26?1.8:1,err=(rnd(2)-1)*(dist*.011+.12)*def;b.x=q.x;b.y=q.y-30;b.vx=dx/t+err;b.vy=(HY-b.y-.5*.2*t*t)/t;b.own=-2;b.by=i;b.pts=dist>170?3:2;S('jump');}
    else if(b.own===1-i&&q.cd===0&&Math.abs(q.x-pl[1-i].x)<20){q.cd=40;if(Math.random()<.45){b.own=i;clock=600;S('coin');fx.pop(q.x,q.y-44,'STEAL!',K.y);}}}}
  if(b.own>=0){const q=pl[b.own];b.x=q.x+(b.own?-8:8);b.y=q.y-14-Math.abs(Math.sin(A.t*.25))*8;if(--clock<=0){msg='SHOT CLOCK!';mt=60;give(1-b.own);}}
  else{const oyb=b.y;b.vy+=.2;b.x+=b.vx;b.y+=b.vy;
   if(b.own===-2){const hx=HX[b.by];if(oyb<HY&&b.y>=HY&&Math.abs(b.x-hx)<9){sc[b.by]+=b.pts;msg=b.pts+' POINTS!';mt=60;S('score');net[b.by]=20;fx.spark(hx,HY+6,'#ffffff',12,2.5);fx.ring(hx,HY,K.y,24);give(1-b.by);return;}
    if(Math.abs(b.y-HY)<4&&Math.abs(Math.abs(b.x-hx)-11)<3){b.vx=-b.vx*.6;b.vy=-Math.abs(b.vy)*.5;S('blip');fx.spark(b.x,b.y,K.o,5,1.5);}
    const d=pl[1-b.by];if(Math.abs(b.x-d.x)<11&&Math.abs(b.y-(d.y-30))<12&&d.y<GY-6){b.vx=-b.vx*.4;b.vy=-2;b.own=-1;S('hit');fx.pop(d.x,d.y-46,'BLOCK!',K.c);fx.ring(b.x,b.y,'#ffffff',14,10);}}
   if(b.x<6||b.x>W-6){b.vx*=-.7;b.x=cl(b.x,6,W-6);}if(b.y>GY-4){b.y=GY-4;b.vy*=-.6;b.vx*=.85;b.own=-1;}
   if(b.own===-1||b.y>GY-45)for(let i=0;i<2;i++)if(b.own<0&&Math.abs(b.x-pl[i].x)<12&&b.y>pl[i].y-40&&(b.own===-1||i!==b.by)){b.own=i;clock=600;}}
  if(time<=0&&sc[0]!==sc[1])g.over=A.win(sc[0]>sc[1]?0:1);};
 const bg=()=>{X.sky(['#140c30','#2a1a50','#3a2050'],GY);crowd(60,130,7);X.glow(160,40,150,'#ffd890',.18);const c=A.c;for(const lx of[60,160,260]){X.glow(lx,22,30,'#fff0c0',.35);X.disc(lx,22,3,'#fffbe8');}
  X.vg(0,GY,W,H-GY,['#d89a5a','#b0703a','#7a4a24']);for(let x=0;x<W;x+=14){c.fillStyle='rgba(0,0,0,.12)';c.fillRect(x,GY,1,H-GY);}c.fillStyle='rgba(255,240,200,.18)';c.fillRect(0,GY+6,W,3);c.fillStyle='#fff';c.fillRect(0,GY,W,1.5);c.fillRect(159.5,GY,1,H-GY);
  c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1;c.beginPath();if(c.ellipse){c.ellipse(160,GY+16,26,8,0,0,6.283);}c.stroke();
  // painted keys and three-point arcs at both ends, the lights mirrored in the varnish, an LED ribbon board along the
  // front of the stands and a jumbotron hanging over centre court
  for(const s of[0,1]){const x0=s?W-58:0;c.fillStyle=s?'rgba(255,77,0,.42)':'rgba(36,67,255,.42)';c.fillRect(x0,GY+2,58,H-GY-2);c.strokeStyle='rgba(255,255,255,.85)';c.strokeRect(x0+.5,GY+2.5,57,H-GY-3);
   c.beginPath();if(c.ellipse)c.ellipse(s?W:0,GY+18,110,26,0,s?Math.PI*.5:-Math.PI*.5,s?Math.PI*1.5:Math.PI*.5,s);c.stroke();}
  for(const lx of[60,160,260]){c.globalAlpha=.5;X.ell(lx,GY+22,22,4,'rgba(255,240,200,.5)');c.globalAlpha=1;}
  const RB=131;X.vg(0,RB,W,12,['#10101c','#05050a']);c.fillStyle='#ff7a3d';for(let x=4;x<W;x+=2)for(let y=RB+2;y<RB+10;y+=2)if(((x*7+y*3)>>3)%5===0){c.globalAlpha=.25;c.fillRect(x,y,1,1);}c.globalAlpha=1;
  X.ot('PIXEL ARCADE  HOOPS  PIXEL ARCADE',160,RB+3,'#ffb347',1,'c');X.glow(160,RB+6,120,'#ff7a3d',.1);X.vg(0,RB+12,W,GY-RB-12,['#241a44','#3a2556']);
  for(let x=0;x<W;x+=40)X.vg(x,GY-14,38,14,['#2443ff','#14206a']);c.fillStyle='rgba(255,255,255,.2)';c.fillRect(0,GY-14,W,1);
  L(160,0,160,38,'#2a2a38');X.rr(128,38,64,24,3,X.lg(0,38,0,62,['#2c2f40','#14161f']));X.rr(132,42,26,15,1,'#0a1630');X.rr(162,42,26,15,1,'#300a0a');
  X.glow(145,49,16,'#4dabff',.3);X.glow(175,49,16,'#ff6a3a',.3);X.ot('P1',145,46,'#9fd0ff',1,'c');X.ot('CPU',175,46,'#ffb0a0',1,'c');c.fillStyle='rgba(255,255,255,.25)';c.fillRect(130,39,60,1);
  HX.forEach((hx,i)=>{const bx=i?4:W-8;X.vg(bx+1,HY+10,2,GY-HY-10,['#9aa0b0','#5a6070']);c.fillStyle='rgba(220,240,255,.35)';c.fillRect(bx-(i?0:2),HY-34,6,44);c.strokeStyle='#fff';c.lineWidth=1;c.strokeRect(bx-(i?0:2),HY-34,6,44);c.fillStyle='#ff6a3a';c.fillRect(bx+(i?4:-16),HY,16,2);});};
 g.draw=()=>{X.cache('hoopsbg',bg);const c=A.c;
  HX.forEach((hx,i)=>{const sw=net[i]?Math.sin(net[i]*.8)*2:0;c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=.7;c.beginPath();for(let n=0;n<4;n++){c.moveTo(hx-9+n*6,HY+2);c.lineTo(hx-6+n*4+sw,HY+14);}for(let y=HY+5;y<HY+14;y+=4){c.moveTo(hx-9+(y-HY)*.25,y);c.lineTo(hx+9-(y-HY)*.25+sw,y);}c.stroke();X.vg(hx-10,HY,20,2.5,['#ff9a5a','#d0401a']);});
  pl.forEach((q,i)=>{X.shadow(q.x,GY+1,9-(GY-q.y)*.05,2,.3);A.person(q.x,q.y,{c:i?K.p:K.c,pants:i?'#6a1a3a':'#0a4a44',num:i?7:23,st:q.y<GY?0:q.x*.25,d:i?-1:1,s:1.15,id:i*3+1,arm1:b.own===i&&i?-.4-Math.abs(Math.sin(A.t*.25)):q.y<GY?-2.8:undefined,arm2:b.own===i&&!i?.4+Math.abs(Math.sin(A.t*.25)):q.y<GY?2.8:undefined});});
  if(b.own<0)X.shadow(b.x,GY+1,4,1.2,.25);c.save();c.translate(b.x,b.y);X.orb(0,0,5,'#ff8a2a');c.rotate(b.x*.1);c.strokeStyle='rgba(60,20,0,.7)';c.lineWidth=.6;c.beginPath();c.moveTo(-5,0);c.lineTo(5,0);c.moveTo(0,-5);c.lineTo(0,5);c.stroke();c.restore();
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);X.panel(140,2,40,14,time<600?K.r:K.c);T(Math.max(0,Math.ceil(time/60)),160,4,time<0?K.r:K.w,2,'c');if(time<=0)X.ot('NEXT BASKET WINS',160,20,K.r,1,'c');
  if(b.own>=0)X.ot('SHOT '+Math.ceil(clock/60),160,28,clock<180?K.r:K.gr,1,'c');if(mt>0)X.ot(msg,160,70,K.y,3,'c');};
 return g;}});

/* ---- PIXEL SOCCER ---- */
A.add({id:'soccer',name:'PIXEL SOCCER',cat:'SPORTS',vs:1,how:'RUN INTO BALL. A KICKS. FIRST TO 5.',make(){
 const g={over:null,score:0},fx=X.fx();let pl,kp,b,sc=[0,0],time=5400,wait=50,spin=0,netS=[0,0];
 const reset=()=>{pl=[{x:100,y:125,fx:1,fy:0},{x:220,y:125,fx:-1,fy:0}];kp=[125,125];b={x:160,y:125,vx:0,vy:0};wait=50;};reset();
 g.update=()=>{netS=netS.map(v=>v?v-1:0);spin+=Math.hypot(b.vx,b.vy)*.15;if(wait>0){wait--;return;}time--;
  if(A.cpu){const q=pl[1],vx=b.x-14,vy=b.y-125,n=Math.hypot(vx,vy)||1,ux=vx/n,uy=vy/n,beh=(q.x-b.x)*ux+(q.y-b.y)*uy>2,dd=Math.hypot(q.x-b.x,q.y-b.y);let tx,ty;if(beh){tx=b.x+ux*2;ty=b.y+uy*2;}else{tx=b.x+ux*22;ty=b.y+uy*22+(q.y<b.y?-16:16);}
   A.bot({l:q.x>tx+1.5,r:q.x<tx-1.5,u:q.y>ty+1.5,d:q.y<ty-1.5,a:beh&&dd<9&&A.t%4===0&&(b.x<190||Math.random()<.3)});}
  for(let i=0;i<2;i++){const q=pl[i],k=A.in(i),dx=ax(k),dy=ay(k),sp=i&&A.cpu?1.1+.9*A.ai:1.9;q.mv=!!(dx||dy);if(dx||dy){const m=Math.hypot(dx,dy);q.fx=dx/m;q.fy=dy/m;q.x=cl(q.x+q.fx*sp,14,W-14);q.y=cl(q.y+q.fy*sp,30,H-14);}
   const ddx=b.x-q.x,ddy=b.y-q.y,d=Math.hypot(ddx,ddy);if(d<9){if(A.hit(i).a){b.vx=q.fx*5.5;b.vy=q.fy*5.5;S('hit');fx.ring(b.x,b.y,'#ffffff',12,10);fx.spark(b.x,b.y,'#c8ffc8',5,2);}else{b.vx=ddx/(d||1)*2.3+q.fx*.5;b.vy=ddy/(d||1)*2.3+q.fy*.5;}}
   const ty=cl(b.y,100,150),ks=.9+.5*(i&&A.cpu?A.ai:.7);kp[i]+=cl(ty-kp[i],-ks,ks);const kx=i?W-18:18;if(Math.abs(b.x-kx)<6&&Math.abs(b.y-kp[i])<10){b.vx=(i?-1:1)*(2.5+rnd(2));b.vy=rnd(4)-2;S('blip');fx.pop(kx,kp[i]-24,'SAVE!',K.c);}}
  b.x+=b.vx;b.y+=b.vy;b.vx*=.975;b.vy*=.975;if(Math.hypot(b.vx,b.vy)<.4&&(b.x<24||b.x>W-24||b.y<40||b.y>H-24)){b.vx+=(160-b.x)*.004;b.vy+=(125-b.y)*.004;}if(b.y<28||b.y>H-12){b.vy*=-1;b.y=cl(b.y,28,H-12);}
  const inG=b.y>95&&b.y<155;if(b.x<12||b.x>W-12){if(inG){const w=b.x<12?1:0;sc[w]++;S('score');netS[w?0:1]=24;fx.flash('#ffffff',8);fx.pop(160,80,'GOAL!',K.y);fx.debris(b.x,b.y,K.y,14,3);if(sc[w]>=5){g.over=A.win(w);return;}reset();}else{b.vx*=-1;b.x=cl(b.x,12,W-12);}}
  if(time<=0){if(sc[0]!==sc[1])g.over=A.win(sc[0]>sc[1]?0:1);else time=600;}};
 const bg=()=>{const c=A.c;X.vg(0,17,W,H-17,['#0c140e','#060a08']);
  /* pitch: mown stripes with sheen, cross-mow checks, blade noise */
  X.vg(0,24,W,H-30,['#2f9446','#25803c','#1f6e34']);for(let i=0;i<W;i+=20){X.hg(i,24,20,H-30,(i/20)%2?['rgba(255,255,255,.09)','rgba(255,255,255,.04)']:['rgba(0,0,0,.04)','rgba(0,0,0,.1)']);}
  for(let j=24,k=0;j<H-6;j+=22,k++)if(k%2){c.fillStyle='rgba(255,255,255,.04)';c.fillRect(0,j,W,22);}
  for(let i=0;i<1800;i++){const h=(i*2654435761)>>>0;c.fillStyle=i%3?'rgba(0,30,0,.16)':'rgba(190,255,170,.12)';c.fillRect(h%W,24+(h>>>11)%(H-30),.8,1.6);}
  /* floodlight pools */
  for(const[x,y]of[[0,24],[W,24],[0,H],[W,H]])X.disc(x,y,150,X.rg(x,y,0,x,y,150,['rgba(255,255,220,.16)','rgba(255,255,220,0)']));X.disc(160,125,90,X.rg(160,125,0,160,125,90,['rgba(255,255,240,.06)','rgba(255,255,240,0)']));
  /* painted lines: soft bleed then crisp */
  const lines=(lw,col)=>{c.strokeStyle=col;c.lineWidth=lw;c.strokeRect(10,26,W-20,H-36);c.beginPath();c.moveTo(160,26);c.lineTo(160,H-10);c.stroke();c.beginPath();c.arc(160,125,28,0,6.283);c.stroke();c.strokeRect(10,85,34,80);c.strokeRect(W-44,85,34,80);c.strokeRect(10,105,14,40);c.strokeRect(W-24,105,14,40);
   c.beginPath();c.arc(30,125,18,-.75,.75);c.stroke();c.beginPath();c.arc(W-30,125,18,3.14-.75,3.14+.75);c.stroke();for(const[x,y,a0]of[[10,26,0],[W-10,26,1.57],[W-10,H-10,3.14],[10,H-10,4.71]]){c.beginPath();c.arc(x,y,5,a0,a0+1.57);c.stroke();}};
  lines(3,'rgba(255,255,255,.12)');lines(1.2,'rgba(255,255,255,.88)');X.disc(160,125,1.6,'#fff');X.disc(30,125,1.2,'#fff');X.disc(W-30,125,1.2,'#fff');
  /* goal-mouth wear */
  for(const gx of[18,W-18])X.ell(gx,125,10,22,'rgba(120,90,40,.16)');X.ell(160,125,10,6,'rgba(120,90,40,.1)');
  /* LED ad boards top and bottom */
  const AD=['#d0304e','#1a5ab0','#e8a020','#1a8a5a','#7a3ac0','#0a8aa0'];for(let i=0;i<8;i++){for(const[y,h]of[[18,6],[H-6,6]]){const x=i*40;X.vg(x,y,40,h,[X.lt(AD[i%6],1.35),AD[i%6],X.lt(AD[i%6],.55)]);c.fillStyle='rgba(255,255,255,.55)';c.fillRect(x+6,y+h/2-.5,14+(i*5)%10,1);c.fillStyle='rgba(0,0,0,.45)';c.fillRect(x,y,1,h);}}
  X.vg(0,24,W,5,['rgba(0,0,0,.35)','rgba(0,0,0,0)']);X.vg(0,H-11,W,5,['rgba(0,0,0,0)','rgba(0,0,0,.3)']);X.vignette(.38);};
 const goal=(x,dir,s)=>{const c=A.c,sw=s?Math.sin(s*.6)*1.5:0,bx=x+dir*(9+sw);X.rr(x+(dir<0?1:-3),97,3,60,1,'rgba(0,0,0,.28)');X.poly([[x,95],[bx,98],[bx,152],[x,155]],'rgba(10,20,14,.4)');
  c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.5;c.beginPath();for(let y=96;y<=154;y+=3){c.moveTo(x,y);c.lineTo(bx,y+(125-y)*.05);}for(let i=3;i<=9;i+=3){const xx=x+dir*(i+sw*(i/9));c.moveTo(xx,95+i*.33);c.lineTo(xx,155-i*.33);}c.stroke();X.stroke([[x,95],[bx,98],[bx,152],[x,155]],'rgba(225,230,240,.85)',.8);
  c.fillStyle=X.lg(x-1.3,0,x+1.3,0,['#ffffff','#c8ccd8']);c.fillRect(x-1.3,94,2.6,62);X.shadow(x+2.4,96,2.4,1.2,.4);X.shadow(x+2.4,156.5,2.4,1.2,.4);X.orb(x,95,1.9,'#ffffff');X.orb(x,155,1.9,'#ffffff');};
 const pshad=(x,y,a)=>{X.shadow(x+2.5,y,5.4,1.7,a||.36);X.ell(x-3,y-.4,4.6,1.2,'rgba(0,0,0,.12)',-.2);X.ell(x+5,y-.6,4.6,1.2,'rgba(0,0,0,.1)',.2);};
 let btr=[];
 g.draw=()=>{X.cache('soccerbg2',bg);goal(11,-1,netS[0]);goal(W-11,1,netS[1]);const c=A.c;
  for(const[x,y,s]of[[10,26,1],[W-10,26,-1],[10,H-10,1],[W-10,H-10,-1]]){const f=Math.sin(A.t*.15+x)*1.2;X.ell(x+2,y+1,2,.8,'rgba(0,0,0,.35)');X.stroke([[x,y],[x,y-9]],'#e8e8f0',.8);X.poly([[x,y-9],[x+s*(5+f*.3),y-7.5+f*.4],[x,y-6]],'#ffcf3f');}
  kp.forEach((y,i)=>pshad(i?W-18:18,y+9,.3));pl.forEach(q=>pshad(q.x,q.y+7));
  kp.forEach((y,i)=>A.person((i?W-18:18),y+9,{c:i?'#ffb3d1':'#a8fff5',pants:'#222',s:.6,id:i*2+1,arm1:-2.4,arm2:2.4,d:i?-1:1}));pl.forEach((q,i)=>A.person(q.x,q.y+7,{c:i?K.p:K.c,pants:'#f2f2f2',num:i?9:10,st:q.mv?(q.x+q.y)*.3:0,d:q.fx<0?-1:1,s:.62,id:i*2}));
  const bs=Math.hypot(b.vx,b.vy);if(btr.length&&Math.hypot(btr[0][0]-b.x,btr[0][1]-b.y)>20)btr=[];btr.unshift([b.x,b.y]);if(btr.length>8)btr.pop();
  if(bs>1.6){const o=c.globalCompositeOperation;c.globalCompositeOperation='lighter';for(let i=1;i<btr.length;i++){c.globalAlpha=.4*(1-i/btr.length)*Math.min(1,bs/4);X.stroke([btr[i-1],btr[i]],'#e8fff0',Math.max(.6,3.4-i*.4));}c.globalAlpha=1;c.globalCompositeOperation=o||'source-over';}
  X.shadow(b.x+2,b.y+3,3.8,1.5,.38);c.save();c.translate(b.x,b.y);X.orb(0,0,3.6,'#ffffff');c.rotate(spin);c.fillStyle='#222';c.fillRect(-1,-1,2,2);c.fillRect(1.6,-2.6,1.2,1.2);c.fillRect(-2.8,1.2,1.2,1.2);c.restore();X.ell(b.x-1.2,b.y-1.5,1.2,.7,'rgba(255,255,255,.9)',-.5);
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);X.panel(140,2,40,14,K.c);T(Math.ceil(time/60),160,4,K.w,2,'c');if(wait>0)X.ot('KICK OFF',160,60,K.y,3,'c');};
 return g;}});

/* ---- AIR HOCKEY ---- */
A.add({id:'airhockey',name:'AIR HOCKEY',cat:'SPORTS',vs:1,how:'SLIDE MALLET. SCORE 7.',make(){
 const g={over:null,score:0},fx=X.fx();let m,b,sc=[0,0],wait=40,tr=[];
 const reset=s=>{m=[{x:50,y:125,vx:0,vy:0},{x:270,y:125,vx:0,vy:0}];b={x:s?190:130,y:125,vx:0,vy:0};wait=40;tr=[];};reset(0);
 g.update=()=>{if(wait>0){wait--;return;}
  if(A.cpu){const q=m[1],gy=m[0].y<125?150:100,gx=6,dx=gx-b.x,dy=gy-b.y,dl=Math.hypot(dx,dy)||1,ux=dx/dl,uy=dy/dl;let tx=278,ty=cl(b.y,90,160);
   if(b.x>162){const bx=b.x-ux*16,by=b.y-uy*16,behind=(q.x-b.x)*-ux+(q.y-b.y)*-uy>6;if(behind){tx=b.x+ux*6;ty=b.y+uy*6;}else{tx=bx+(q.y<b.y?0:0);ty=by+(Math.abs(q.y-by)<12?(q.y<by?-14:14):0);}if(b.vx>2.5&&b.x>q.x-30){tx=278;ty=cl(b.y+b.vy*8,95,155);}}
   A.bot({l:q.x>tx+2,r:q.x<tx-2,u:q.y>ty+2,d:q.y<ty-2});}
  for(let i=0;i<2;i++){const q=m[i],k=A.in(i),acc=i&&A.cpu?.35+.45*A.ai:.8;q.vx=(q.vx+ax(k)*acc)*.86;q.vy=(q.vy+ay(k)*acc)*.86;q.x=cl(q.x+q.vx,i?172:22,i?W-22:148);q.y=cl(q.y+q.vy,40,H-24);
   const dx=b.x-q.x,dy=b.y-q.y,d=Math.hypot(dx,dy);if(d<17){const nx=dx/(d||1),ny=dy/(d||1);b.x=q.x+nx*17;b.y=q.y+ny*17;const rv=(b.vx-q.vx)*nx+(b.vy-q.vy)*ny;if(rv<0){b.vx-=1.9*rv*nx;b.vy-=1.9*rv*ny;S('hit');fx.spark(b.x-nx*6,b.y-ny*6,'#ffffff',6,2);if(rv<-3){fx.ring(b.x,b.y,'#ffe060',16,10);A.shake=2;}}}}
  const sp=Math.hypot(b.vx,b.vy);if(sp>7){b.vx*=7/sp;b.vy*=7/sp;}if(sp<.3){g.st=(g.st||0)+1;if(g.st>240){b.vx=(b.x<160?1:-1)*1.2;b.vy=A.rnd(1)-.5;g.st=0;}}else g.st=0;tr.unshift([b.x,b.y]);if(tr.length>8)tr.pop();b.x+=b.vx;b.y+=b.vy;b.vx*=.994;b.vy*=.994;
  if(b.y<35||b.y>H-19){b.vy*=-1;b.y=cl(b.y,35,H-19);S('blip');fx.spark(b.x,b.y<100?30:H-14,'#9fd0ff',4,1.5);}
  if(b.x<17||b.x>W-17){if(b.y>95&&b.y<155){if(b.x<6||b.x>W-6){const w=b.x<17?1:0;sc[w]++;S('score');fx.flash(w?'#ff4f9a':'#2fd6c3',10);fx.spark(b.x<160?8:W-8,b.y,K.y,18,3);fx.pop(160,80,'GOAL!',K.y);if(sc[w]>=7)g.over=A.win(w);else reset(w?0:1);}}else{b.vx*=-1;b.x=cl(b.x,17,W-17);S('blip');}}};
 const bg=()=>{const c=A.c;X.sky(['#140c2a','#0a0818','#05040c']);
  /* arcade hall: spotlight cone, neon wall strips */
  X.poly([[120,0],[200,0],[300,H],[20,H]],X.lg(0,0,0,H,['rgba(200,220,255,.10)','rgba(200,220,255,0)']));for(const[x,col]of[[0,'#2fd6c3'],[W-3,'#ff4f9a']]){X.rr(x,20,3,H-24,1.5,col);X.glow(x+1.5,125,30,col,.25);}
  /* table body: drop shadow, chrome rail, blue skirt */
  X.rr(8,28,W-10,H-26,12,'rgba(0,0,0,.55)');X.rr(4,22,W-8,H-28,11,X.lg(0,22,0,H-6,['#2a4aa8','#18307a','#0c1a48']));X.rr(5,23,W-10,H-30,10,X.lg(0,23,0,H-7,['#f0f4ff','#9aa4c0','#5a6480','#c8d0e4']));
  c.fillStyle='rgba(255,255,255,.65)';c.fillRect(16,24,W-32,1);X.rr(9,27,W-18,H-38,8,'#3a4260');
  /* playfield: cool white with lamp reflections and air-hole grid */
  X.rr(10,28,W-20,H-40,7,X.rg(160,125,10,160,125,190,['#ffffff','#eef4fc','#cfdcec']));c.save();X.rr(10,28,W-20,H-40,7,'rgba(0,0,0,0)');c.clip();
  for(const lx of[80,160,240]){X.ell(lx,60,34,10,'rgba(255,255,255,.55)');X.ell(lx,60,20,4,'rgba(255,255,255,.7)');}X.hg(10,28,W-20,H-40,['rgba(47,214,195,.08)','rgba(0,0,0,0)','rgba(0,0,0,0)','rgba(255,79,154,.08)']);
  for(let y=34;y<H-14;y+=7)for(let x=16+((y/7|0)%2)*3.5;x<W-14;x+=7){c.fillStyle='rgba(70,90,130,.32)';c.fillRect(x,y,1.1,1.1);c.fillStyle='rgba(255,255,255,.7)';c.fillRect(x+.5,y+1.1,.8,.5);}
  c.restore();X.vg(10,28,W-20,6,['rgba(0,0,40,.18)','rgba(0,0,40,0)']);
  /* markings */
  c.strokeStyle='rgba(255,79,109,.85)';c.lineWidth=2;c.beginPath();c.moveTo(160,28);c.lineTo(160,H-12);c.stroke();c.beginPath();c.arc(160,125,26,0,6.283);c.stroke();X.disc(160,125,26,'rgba(255,79,109,.05)');X.disc(160,125,4,'rgba(255,79,109,.8)');
  for(const[x,a0,col]of[[10,-1.57,'#2fd6c3'],[W-10,1.57,'#ff4f9a']]){X.disc(x,125,34,X.rgba(col,.07));c.strokeStyle=X.rgba(col,.8);c.lineWidth=1.5;c.beginPath();c.arc(x,125,34,a0,a0+3.14);c.stroke();}
  c.strokeStyle='rgba(77,171,255,.45)';c.lineWidth=1;for(const x of[100,220]){c.beginPath();c.moveTo(x,30);c.lineTo(x,H-14);c.stroke();}
  A.text('AIR',160,118,'rgba(40,60,110,.18)',2,'c',1);A.text('PRO',160,128,'rgba(40,60,110,.18)',1,'c');
  /* goal slots with depth */
  for(const x of[4,W-12]){X.rr(x,93,8,64,2,'#05060a');X.vg(x,93,8,64,['#000000','#1a1e2a','#000000']);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x+1,93,6,1);}
  for(const[x0,col]of[[0,'#2fd6c3'],[160,'#ff4f9a']]){c.save();c.beginPath();c.rect(x0,0,160,H);c.clip();X.rrs(7,25,W-14,H-34,9,X.rgba(col,.35),3);X.rrs(7,25,W-14,H-34,9,col,1);c.restore();}
  X.vignette(.4);};
 const mallet=(q,i)=>{const col=i?'#ff4f9a':'#2fd6c3';X.shadow(q.x+3,q.y+4,12.5,9.5,.3);X.glow(q.x,q.y,22,col,.18);X.disc(q.x,q.y,11.5,X.rg(q.x-4,q.y-4,1,q.x,q.y,11.5,[X.lt(col,1.4),col,X.lt(col,.45)]));A.ring(q.x,q.y,11,X.rgba('#ffffff',.35));X.disc(q.x,q.y,7.5,X.lt(col,.6));X.disc(q.x,q.y+1,6.4,'rgba(0,0,0,.3)');X.orb(q.x,q.y-1,5.4,col);X.ell(q.x-4,q.y-6,4,1.6,'rgba(255,255,255,.55)',-.3);};
 g.draw=()=>{X.cache('ahbg2',bg);const c=A.c,sp=Math.hypot(b.vx,b.vy);
  /* mirror-like reflections of mallets and puck on the glossy surface */
  c.globalAlpha=.12;m.forEach((q,i)=>X.ell(q.x,q.y+14,9,4,i?'#ff4f9a':'#2fd6c3'));X.ell(b.x,b.y+8,5,2,'#ffcf3f');c.globalAlpha=1;
  if(sp>1){const o=c.globalCompositeOperation;c.globalCompositeOperation='lighter';for(let i=1;i<tr.length;i++){c.globalAlpha=.5*(1-i/tr.length)*Math.min(1,sp/4);X.stroke([tr[i-1],tr[i]],'#ffcf3f',Math.max(1,9-i*1.1));}c.globalAlpha=1;c.globalCompositeOperation=o||'source-over';}
  m.forEach(mallet);X.shadow(b.x+2,b.y+3,7,5,.35);X.disc(b.x,b.y+1,6.4,'#0a0a0a');X.disc(b.x,b.y,6.4,'#1a1a1a');X.disc(b.x,b.y,5,X.rg(b.x-1,b.y-2,0,b.x,b.y,5,['#fff090','#ffcf3f','#c89010']));A.ring(b.x,b.y,3,'rgba(160,100,0,.5)');X.ell(b.x-1.6,b.y-2.2,1.8,.9,'rgba(255,255,255,.8)',-.4);X.glow(b.x,b.y,12,'#ffcf3f',.25+Math.min(.4,sp*.05));
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);};
 return g;}});
})();
