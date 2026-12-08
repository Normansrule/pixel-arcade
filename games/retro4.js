(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx,E=A.emoji;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});const hi=()=>A.gfx==='high',lo=()=>A.gfx!=='off';
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0);const CO=[K.r,K.y,K.b,K.g,K.p,K.o];
const neon=(P,col,w)=>{if(lo())X.stroke(P,X.rgba(col,.22),(w||1)+3);X.stroke(P,col,w||1);};

/* ---- TUBE WARS (Tempest-style; round 37: perspective tubes that change shape, flippers, tankers, spikes, zapper, warp) ---- */
A.add({id:'tubewars',name:'TUBE WARS',cat:'CLASSICS',tags:'tempest tube vector shooter rim',story:'THE SIGNAL TUBE IS FAILING. HOLD THE RIM, VOLT, BEFORE THE STATIC CLIMBS OUT.',how:'LEFT/RIGHT CIRCLE THE RIM. HOLD A TO FIRE. B ZAPS THE TUBE ONCE A WAVE. MIND SPIKES.',make(){
 const g={over:null,score:0},N=16,fx=X.fx(),CX=160,CY=126,RAD=98,FAR=6;
 let seg=0,sh=[],en=[],t=0,lives=3,wave=1,inv=0,left=10,ws=90,zap=1,spk=new Array(N).fill(0),warp=0,mv=0,stars=[];
 for(let i=0;i<60;i++)stars.push({a:rnd(6.283),r:rnd(1),v:.004+rnd(.01)});
 const HUE=['#4dabff','#c86dff','#2fd6c3','#3dff8b','#ff9838','#ff4f9a'];
 const shape=(i,w)=>{const a=i/N*6.283-1.5708,k=(w-1)%5;let r=1,x=Math.cos(a),y=Math.sin(a);
  if(k===1){const m=Math.max(Math.abs(x),Math.abs(y));x/=m;y/=m;r=.86;}else if(k===2)r=i%2?.74:1;else if(k===3)r=.82+.18*Math.cos(a*4);else if(k===4){r=1;x=Math.cos(a)*1.15;y=Math.sin(a)*.8;}
  return[x*r*1.18,y*r];};
 const zoom=()=>warp>0?1+Math.pow(1-warp/110,2)*7:1;
 const pt=(i,d,w)=>{const s0=shape(((i%N)+N)%N,w||wave),z=1+(1-d)*(FAR-1),s=RAD/z*zoom();return[CX+s0[0]*s,CY+s0[1]*s];};
 const mid=(l,d)=>{const a=pt(l,d),b=pt(l+1,d);return[(a[0]+b[0])/2,(a[1]+b[1])/2];};
 const spawn=()=>{const r=Math.random(),k=wave>=4&&r<.14?'spiker':wave>=3&&r<.32?'tanker':wave>=2&&r<.6?'flipper':'grunt';en.push({l:ri(N),d:0,v:(.0032+wave*.00045)*(k==='tanker'?.75:1),k,rim:0,ft:0});};
 const kill=(e,pts,col)=>{e.dead=1;g.score+=pts;S('hit');const p=mid(e.l,e.d);fx.spark(p[0],p[1],col,12,2.6);fx.spark(p[0],p[1],'#ffffff',4,1.6);fx.ring(p[0],p[1],'#ffffff',8+e.d*16,12);
  if(e.k==='tanker')for(const o of[-1,1])en.push({l:(e.l+o+N)%N,d:e.d,v:e.v*1.2,k:'flipper',rim:0,ft:0});};
 g.update=()=>{t++;if(inv)inv--;if(ws)ws--;if(mv)mv--;const h=A.hit(0),k=A.in(0);
  // the claw steps lane to lane; holding a direction keeps stepping
  if(h.l||(k.l&&!mv)){seg=(seg+N-1)%N;mv=h.l?9:5;}if(h.r||(k.r&&!mv)){seg=(seg+1)%N;mv=h.r?9:5;}
  for(const s of stars){s.r+=s.v*(warp?6:1);if(s.r>1){s.r=0;s.a=rnd(6.283);}}
  if(warp>0){warp--;const pd=1-warp/110;if(spk[seg]>0&&1-pd<spk[seg]&&!inv&&pd<.95){lives--;inv=90;S('boom');A.shake=8;fx.flash('#ff2040',8);fx.pop(CX,CY,'SPIKED!','#ff8a8a');spk[seg]=0;if(lives<=0){g.over='SPIKED IN THE WARP · WAVE '+wave;return;}}
   if(warp===0){wave++;left=8+wave*3;zap=1;spk=spk.map(v=>v*.5);ws=80;S('power');}return;}
  if(A.fire(6)&&sh.length<8){sh.push({l:seg,d:1});S('shoot');}
  if(h.b&&zap){zap=0;S('boom');fx.flash('#ffffff',10);A.shake=6;for(const e of en)if(!e.dead)kill(e,50,'#ffffff');fx.pop(CX,CY-40,'SUPER ZAP!','#ffffff');}
  if(left>0&&t%Math.max(26,84-wave*7)===0){spawn();left--;}
  for(const s of sh){s.d-=.05;if(spk[s.l]>s.d&&s.d>0){spk[s.l]=Math.max(0,s.d-.04);s.d=-1;g.score+=3;const p=mid(s.l,s.d<0?spk[s.l]:s.d);fx.spark(p[0],p[1],'#3dff8b',4,1.2);}}
  for(const e of en){if(e.dead)continue;
   if(e.rim){// rim crawlers walk toward the claw
    if(++e.ft>22){e.ft=0;const dir=((seg-e.l+N)%N)<=N/2?1:-1;e.l=(e.l+dir+N)%N;}if(e.l===seg&&!inv){e.dead=1;lives--;inv=90;S('boom');A.shake=8;fx.flash('#ff2040',8);const p=mid(seg,1);fx.spark(p[0],p[1],'#ffcf3f',16,3);if(lives<=0){g.over='CAUGHT ON THE RIM · WAVE '+wave;return;}}}
   else{e.d+=e.v;if(e.k==='flipper'&&e.d>.25&&++e.ft>48){e.ft=0;e.l=(e.l+(Math.random()<.5?1:N-1))%N;}
    if(e.k==='spiker'){spk[e.l]=Math.max(spk[e.l],e.d);if(e.d>.62){e.v=-Math.abs(e.v);}if(e.d<0){e.dead=1;continue;}}
    if(e.d>=1){e.d=1;if(e.k==='flipper'||e.k==='tanker'){e.rim=1;e.k='flipper';}else{e.dead=1;if(e.l===seg&&!inv){lives--;inv=90;S('boom');A.shake=8;fx.flash('#ff2040',8);if(lives<=0){g.over='CAUGHT ON THE RIM · WAVE '+wave;return;}}else{const p=mid(e.l,1);fx.spark(p[0],p[1],'#ff4f6d',6,1.5);}}}}
   for(const s of sh)if(s.d>0&&s.l===e.l&&Math.abs(s.d-e.d)<.07){s.d=-1;kill(e,{grunt:100,flipper:150,tanker:200,spiker:50}[e.k]+(e.rim?100:0),{grunt:'#ff4f6d',flipper:'#ff4f9a',tanker:'#3dff8b',spiker:'#ffcf3f'}[e.k]);break;}}
  en=en.filter(e=>!e.dead);sh=sh.filter(s=>s.d>0);
  if(left===0&&!en.length&&!warp){warp=110;g.score+=wave*200;S('win');fx.pop(CX,CY-30,'WAVE CLEAR +'+wave*200,'#ffffff');}};
 // ---------- art ----------
 const bg=()=>{const c=A.c;X.sky(['#0a0626','#05030f','#000000']);X.stars(110,3,0,0,H,.7);
  c.save();c.globalCompositeOperation='lighter';X.disc(70,60,120,X.rg(70,60,0,70,60,120,['rgba(200,60,255,.16)','rgba(200,60,255,0)']));X.disc(270,200,130,X.rg(270,200,0,270,200,130,['rgba(40,140,255,.16)','rgba(40,140,255,0)']));X.disc(250,40,70,X.rg(250,40,0,250,40,70,['rgba(255,80,150,.1)','rgba(255,80,150,0)']));c.restore();
  for(let i=0;i<40;i++){const x=(i*97)%W,y=(i*61)%H;c.fillStyle='rgba(255,255,255,.05)';c.fillRect(x,y,30,1);}X.vignette(.5);};
 const neon=(P,col,w)=>{if(A.gfx!=='off')X.stroke(P,X.rgba(col,.22),(w||1)+3);X.stroke(P,col,w||1);};
 g.draw=()=>{X.cache('tw_r37',bg);const c=A.c,hue=HUE[(wave-1)%HUE.length],wf=warp>0?warp/110:1,al=warp>0?Math.min(1,wf*1.6):1;
  // star streaks rush out of the tube
  for(const s of stars){const r0=s.r*s.r*260,r1=r0*(warp?1.3:1.06)+1;c.strokeStyle='rgba(200,220,255,'+(s.r*.7).toFixed(2)+')';c.lineWidth=.5+s.r;c.beginPath();c.moveTo(CX+Math.cos(s.a)*r0*1.2,CY+Math.sin(s.a)*r0);c.lineTo(CX+Math.cos(s.a)*r1*1.2,CY+Math.sin(s.a)*r1);c.stroke();}
  c.globalAlpha=al;
  // tube walls: lit panels, depth rings, lane edges, rim
  X.glow(CX,CY,40*zoom(),hue,.35);
  for(let i=0;i<N;i++){const a=pt(i,1),b=pt(i+1,1),cc=pt(i,0),d=pt(i+1,0);X.poly([a,b,d,cc],X.lg(a[0],a[1],cc[0],cc[1],[X.rgba(hue,i===seg?.3:i%2?.16:.09),X.rgba(hue,0)]));}
  for(const dd of[.25,.5,.75]){const P=[];for(let i=0;i<=N;i++)P.push(pt(i,dd));c.globalAlpha=al*.35;X.stroke(P,hue,.6);c.globalAlpha=al;}
  for(let i=0;i<N;i++){const a=pt(i,1),cc=pt(i,0);c.strokeStyle=X.rgba(hue,.45);c.lineWidth=.8;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(cc[0],cc[1]);c.stroke();}
  {const P=[];for(let i=0;i<=N;i++)P.push(pt(i,0));X.stroke(P,X.rgba(hue,.7),1);}
  for(let i=0;i<N;i++)neon([pt(i,1),pt(i+1,1)],i===seg?'#ffcf3f':hue,i===seg?2.2:1.3);
  // spikes, enemies, shots
  for(let i=0;i<N;i++)if(spk[i]>0.01){const a=mid(i,0),b=mid(i,spk[i]);neon([a,b],'#3dff8b',1.4);X.disc(b[0],b[1],1.5,'#c8ffd8');}
  for(const e of en){const p=mid(e.l,e.d),s=2+e.d*7,a=pt(e.l,e.d),b=pt(e.l+1,e.d),dx=(b[0]-a[0])/2,dy=(b[1]-a[1])/2;
   if(e.k==='grunt'){if(A.gfx!=='off')X.glow(p[0],p[1],s*2,'#ff3a4f',.5);neon([[p[0]-dx,p[1]-dy],[p[0]+dx*.3-dy*.5,p[1]+dy*.3+dx*.5],[p[0]+dx,p[1]+dy],[p[0]-dx*.3+dy*.5,p[1]-dy*.3-dx*.5],[p[0]-dx,p[1]-dy]],'#ff4f6d',1.6);}
   else if(e.k==='flipper'){const f=Math.sin(A.t*.25)*.6;neon([[p[0]-dx,p[1]-dy],[p[0]+dy*f,p[1]-dx*f],[p[0]+dx,p[1]+dy],[p[0]-dy*f,p[1]+dx*f],[p[0]-dx,p[1]-dy]],e.rim?'#ffffff':'#ff4f9a',1.8);if(e.rim&&A.t%10<5)X.glow(p[0],p[1],10,'#ff4f9a',.6);}
   else if(e.k==='tanker'){neon([[p[0],p[1]-s],[p[0]+s,p[1]],[p[0],p[1]+s],[p[0]-s,p[1]],[p[0],p[1]-s]],'#3dff8b',1.8);X.disc(p[0],p[1],s*.35,'#c8ffd8');}
   else{const r=A.t*.3;for(let q=0;q<3;q++){const an=r+q*2.09;neon([[p[0],p[1]],[p[0]+Math.cos(an)*s,p[1]+Math.sin(an)*s]],'#ffcf3f',1.4);}}
   if(e.d>.1&&!e.rim){const q=mid(e.l,e.d-.08);X.stroke([q,p],X.rgba('#ff4f6d',.3),1+e.d*3);}}
  for(const s of sh){const p=mid(s.l,s.d),q=mid(s.l,Math.min(1,s.d+.09));if(A.gfx!=='off')X.glow(p[0],p[1],7,'#ffcf3f',.8);X.stroke([q,p],'#ffcf3f',2.4);X.disc(p[0],p[1],1.8,'#ffffff');}
  // Volt's claw on the rim
  {const a=pt(seg,1.03),b=pt(seg+1,1.03),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],ox=(m[0]-CX),oy=(m[1]-CY),ol=Math.hypot(ox,oy)||1,nx=ox/ol,ny=oy/ol,tip=[m[0]+nx*9,m[1]+ny*9],inn=[m[0]-nx*3,m[1]-ny*3];
   if(inv%8<5){if(A.gfx!=='off')X.glow(tip[0],tip[1],16,'#ffcf3f',.5);neon([a,tip,b,inn,a],'#ffcf3f',2.2);X.disc(tip[0],tip[1],1.6,'#ffffff');}}
  c.globalAlpha=1;fx.draw();
  X.panel(3,3,84,16,'#ffcf3f');X.ot(g.score,82,6,'#ffcf3f',1,'r');A.text('SCORE',8,8,'#fff3d6',1);
  X.panel(W-66,3,63,30,hue);X.ot('WAVE '+wave,W-8,6,'#fff3d6',1,'r');for(let i=0;i<3;i++)X.stroke([[W-54+i*14,27],[W-49+i*14,20],[W-44+i*14,27]],i<lives?'#ffcf3f':'rgba(255,255,255,.2)',2);
  X.meter(92,8,60,4,1-(left+en.length)/(8+wave*3),hue);X.panel(3,22,52,12,zap?'#ffffff':null);A.text(zap?'ZAP READY':'ZAP USED',29,25,zap?'#ffffff':'#6a6a80',1,'c');
  if(ws){c.globalAlpha=Math.min(1,ws/20);X.ot('WAVE '+wave,CX,CY-6,'#fff3d6',2,'c');c.globalAlpha=1;}
  if(warp>0)X.ot('WARP!',CX,200,'#ffffff',1,'c');if(spk[seg]>.3&&!warp&&A.t%40<24)X.ot('SPIKE IN YOUR LANE',CX,226,'#3dff8b',1,'c');};
 return g;}});

/* ---- ROBO RIOT (twin-stick) ---- */
A.add({id:'roboriot',name:'ROBO RIOT',cat:'ACTION',mouse:1,how:'ARROWS MOVE, HOLD A TO FIRE (MOUSE AIMS). SAVE HUMANS, GRAB REPAIRS. CLEAR WAVES.',make(){
 const g={over:null,score:0},fx=X.fx();let p={x:160,y:120,fx:1,fy:0},bl=[],rb=[],hu=[],wave=0,lives=3,inv=0,mz=0,ws=0,rapid=0;
 const sup=X.supplies({area:[24,40,296,222],every:520,fx,kinds:{life:()=>{if(lives<5){lives++;return'+1 LIFE';}g.score+=150;return'+150';},power:()=>{rapid=480;return'RAPID FIRE';}},need:()=>({life:lives<=1?'now':false})});
 const nw=()=>{wave++;ws=60;rb=[];hu=[];for(let i=0;i<6+wave*3;i++){let x,y;do{x=rnd(W);y=24+rnd(H-24);}while(Math.hypot(x-160,y-120)<70);rb.push({x,y,k:i%5===4&&wave>1?1:0,fl:0});}for(let i=0;i<3;i++)hu.push({x:rnd(W),y:30+rnd(190),vx:rnd(1)-.5,vy:rnd(1)-.5});p.x=160;p.y=120;inv=60;};nw();
 g.update=()=>{if(inv)inv--;if(mz)mz--;if(ws)ws--;const k=A.in(0);const dx=ax(k),dy=ay(k);p.x=cl(p.x+dx*2.3,6,W-6);p.y=cl(p.y+dy*2.3,26,H-6);if(dx||dy){const m=Math.hypot(dx,dy);p.fx=dx/m;p.fy=dy/m;}if(A.mouse.t>0){const m=Math.hypot(A.mouse.x-p.x,A.mouse.y-p.y)||1;p.fx=(A.mouse.x-p.x)/m;p.fy=(A.mouse.y-p.y)/m;}
  if(rapid)rapid--;sup.update(p.x,p.y);if(A.fire(rapid?3:5)){bl.push({x:p.x+p.fx*6,y:p.y-4+p.fy*6,vx:p.fx*6,vy:p.fy*6});mz=3;S('shoot');}bl.forEach(b=>{b.x+=b.vx;b.y+=b.vy;});bl=bl.filter(b=>b.x>0&&b.x<W&&b.y>20&&b.y<H);
  for(const r of rb){if(r.fl)r.fl--;const d=Math.hypot(p.x-r.x,p.y-r.y)||1,sp=(.35+wave*.05)*(r.k?.6:1);r.x+=(p.x-r.x)/d*sp;r.y+=(p.y-r.y)/d*sp;for(const b of bl)if(Math.hypot(b.x-r.x,b.y-r.y)<7){if(r.k){r.hp=(r.hp||3)-1;b.x=-99;r.fl=5;fx.spark(r.x,r.y,'#ffffff',4,1.5);if(r.hp>0)continue;}r.dead=1;b.x=-99;g.score+=r.k?100:50;S('hit');A.burst(r.x,r.y,r.k?K.o:K.r,8);fx.debris(r.x,r.y,r.k?'#ff9838':'#c83a4a',8,2);fx.spark(r.x,r.y,'#ffcf3f',6,2);if(r.k)A.shake=3;}
   if(d<8&&inv===0){lives--;inv=90;S('boom');A.shake=6;fx.flash('#ff2040',8);if(lives<=0){g.over='OVERRUN ON WAVE '+wave;return;}}for(const h of hu)if(!h.dead&&Math.hypot(h.x-r.x,h.y-r.y)<7){h.dead=1;S('lose');fx.debris(h.x,h.y,'#3dff8b',6,1.5);}}rb=rb.filter(r=>!r.dead);
  hu.forEach(h=>{if(h.dead||h.saved)return;h.x=cl(h.x+h.vx,6,W-6);h.y=cl(h.y+h.vy,26,H-6);if(Math.random()<.02){h.vx=rnd(1)-.5;h.vy=rnd(1)-.5;}if(Math.hypot(h.x-p.x,h.y-p.y)<10){h.saved=1;g.score+=500;S('coin');A.burst(h.x,h.y,K.g,10);fx.ring(h.x,h.y,'#3dff8b',20,14);}});if(!rb.length){S('win');nw();}};
 g.draw=()=>{X.cache('rr_bg2',()=>{X.sky(['#1a0a2c','#0e0520','#07020e']);const c=A.c;for(let y=22;y<H-2;y+=16)for(let x=2;x<W-2;x+=16){const k=(((x*73856093)^(y*19349663))>>>0)%7;X.rr(x+.5,y+.5,15,15,1.5,X.lg(x,y,x+16,y+16,[k===0?'#2c1644':'#1f0f34','#120822']));c.fillStyle='rgba(255,255,255,.045)';c.fillRect(x+2,y+1.2,12,1);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(x+2,y+14.3,12,1);if(k===3){c.fillStyle='rgba(0,0,0,.4)';for(let v=0;v<4;v++)c.fillRect(x+4,y+4+v*2.5,8,1.2);}if(k===5)for(const[rx,ry]of[[3,3],[13,3],[3,13],[13,13]])X.disc(x+rx,y+ry,.7,'rgba(255,160,220,.2)');}
   c.strokeStyle='rgba(255,79,154,.13)';c.lineWidth=1;c.beginPath();for(let x=2;x<W;x+=16){c.moveTo(x,22);c.lineTo(x,H-2);}for(let y=22;y<H;y+=16){c.moveTo(2,y);c.lineTo(W-2,y);}c.stroke();
   c.strokeStyle='rgba(255,79,154,.2)';c.lineWidth=2;c.beginPath();c.arc(160,130,42,0,6.2832);c.stroke();c.lineWidth=1;c.beginPath();c.arc(160,130,28,0,6.2832);c.stroke();for(let i=0;i<8;i++){const a=i*.785;c.beginPath();c.moveTo(160+Math.cos(a)*30,130+Math.sin(a)*30);c.lineTo(160+Math.cos(a)*40,130+Math.sin(a)*40);c.stroke();}
   X.glow(160,130,150,'#ff4f9a',.1);X.glow(24,44,70,'#4dabff',.12);X.glow(296,216,70,'#4dabff',.12);X.glow(296,44,50,'#c86dff',.08);X.glow(24,216,50,'#c86dff',.08);
   X.rrs(2.5,22.5,W-5,H-25,3,'rgba(255,79,154,.25)',5);X.rrs(2.5,22.5,W-5,H-25,3,'#ff4f9a',1.2);for(const[cx,cy]of[[5,25],[W-5,25],[5,H-5],[W-5,H-5]]){X.glow(cx,cy,8,'#ff4f9a',.5);X.orb(cx,cy,2.8,'#ff4f9a');}X.vignette(.55);});
  const c=A.c;sup.draw();if(hi()){const sy=22+((A.t*1.1)%260);if(sy<H-2)X.vg(3,Math.max(23,sy-14),W-6,Math.min(14,sy-23),['rgba(255,79,154,0)','rgba(255,79,154,.07)']);}
  hu.forEach(h=>{if(!h.dead&&!h.saved){const pr=(A.t*.06+h.x*.01)%1;X.shadow(h.x,h.y+6,4,1.3,.4);c.strokeStyle=X.rgba('#3dff8b',.6*(1-pr));c.lineWidth=1;c.beginPath();c.ellipse(h.x,h.y+6,4+pr*8,1.5+pr*3,0,0,6.2832);c.stroke();if(lo())X.glow(h.x,h.y,11,'#3dff8b',.28);A.person(h.x,h.y+6,{c:'#3dff8b',s:.45,id:1,st:A.t*.3,arm1:Math.sin(A.t*.3)>0?-2.6:undefined});}});
  rb.forEach(r=>{const wk=Math.sin(A.t*.4+r.x)*1.5,s=r.k?1.3:1,col=r.fl?'#ffffff':r.k?'#ff9838':'#c83a4a';X.shadow(r.x+1,r.y+7*s,6.5*s,1.8,.5);c.fillStyle='#2a2a36';c.fillRect(r.x-4*s,r.y+3*s+(wk>0?-1:0),2.5*s,4*s);c.fillRect(r.x+1.5*s,r.y+3*s+(wk<0?-1:0),2.5*s,4*s);c.fillStyle='#5a5a6a';c.fillRect(r.x-4*s,r.y+6*s+(wk>0?-1:0),2.5*s,1);c.fillRect(r.x+1.5*s,r.y+6*s+(wk<0?-1:0),2.5*s,1);
   X.block(r.x-5*s,r.y-6*s,10*s,10*s,col,2);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(r.x-3*s,r.y+1.5*s,6*s,1);c.fillRect(r.x-3*s,r.y+2.8*s,6*s,.8);X.rr(r.x-3.5*s,r.y-3.5*s,7*s,3*s,1,'#1a0a10');if(lo())X.glow(r.x,r.y-2*s,6*s,'#ffcf3f',.6);c.fillStyle='#ffcf3f';c.fillRect(r.x-2.5*s,r.y-3*s,1.8*s,1.8*s);c.fillRect(r.x+.7*s,r.y-3*s,1.8*s,1.8*s);X.rr(r.x-7*s,r.y-3*s,2*s,6*s,1,X.lg(r.x-7*s,0,r.x-5*s,0,['#b0b0c0','#6a6a78']));X.rr(r.x+5*s,r.y-3*s,2*s,6*s,1,X.lg(r.x+5*s,0,r.x+7*s,0,['#b0b0c0','#6a6a78']));X.stroke([[r.x,r.y-6*s],[r.x,r.y-9*s]],'#8a8a98',1);const al=A.t%20<10;if(al&&lo())X.glow(r.x,r.y-9.5*s,4,'#ff4f6d',.6);X.disc(r.x,r.y-9.5*s,1.2,al?'#ff4f6d':'#5a1a20');});
  bl.forEach(b=>{if(lo())X.glow(b.x,b.y,6,'#78f0ff',.55);X.stroke([[b.x-b.vx*1.6,b.y-b.vy*1.6],[b.x,b.y]],'rgba(120,240,255,.55)',3);X.stroke([[b.x-b.vx*.8,b.y-b.vy*.8],[b.x,b.y]],'#e8ffff',1.2);X.disc(b.x,b.y,1.6,'#ffffff');});
  if(inv%8<5){X.shadow(p.x,p.y+6.5,5,1.6,.5);if(lo())X.glow(p.x,p.y-6,15,'#2fd6c3',.32);if(inv&&lo())A.ring(p.x,p.y-3,11,'rgba(47,214,195,.5)');A.person(p.x,p.y+6,{c:'#2fd6c3',pants:'#1a3a5a',s:.55,id:2,st:A.t*.3,d:p.fx<0?-1:1});X.stroke([[p.x,p.y-4],[p.x+p.fx*9,p.y-4+p.fy*9]],'#3a3a48',3.5);X.stroke([[p.x,p.y-4],[p.x+p.fx*9,p.y-4+p.fy*9]],'#d0d8e8',2);X.disc(p.x+p.fx*9,p.y-4+p.fy*9,1.2,'#2fd6c3');if(mz){X.glow(p.x+p.fx*11,p.y-4+p.fy*11,9,'#ffcf3f',.9);X.disc(p.x+p.fx*11,p.y-4+p.fy*11,2,'#fff6d0');}}
  fx.draw();X.bar('SCORE '+g.score,'','',K.y);X.ot('W'+wave,W-46,6,'#fff3d6',1);for(let i=0;i<3;i++)X.heart(W-30+i*11,8,.8,i<lives?'#ff4f6d':'rgba(255,255,255,.2)');if(ws){X.rr(104,104,112,20,4,'rgba(10,4,24,.7)');X.rrs(104.5,104.5,111,19,4,'rgba(255,79,154,.7)',1);X.ot('WAVE '+wave,160,110,'#fff3d6',2,'c');}};
 return g;}});

/* ---- PILL DOCTOR (Dr Mario-style) ---- */
A.add({id:'pilldoc',name:'PILL DOCTOR',cat:'PUZZLE',how:'MOVE, A ROTATES, DOWN DROPS. LINE UP 4 OF A COLOUR. CLEAR EVERY GERM.',make(){
 const g={over:null,score:0},GW=8,GH=16,CS=12,OX=112,OY=26,PC=['#ff4f6d','#ffcf3f','#4dabff'],fx=X.fx();let b,lvl=0,pc,drop=0,fall=0,clearing=0;
 const gen=()=>{lvl++;b=[...Array(GW*GH)].map(()=>null);let n=4*lvl+4;while(n>0){const x=ri(GW),y=6+ri(GH-6);if(!b[y*GW+x]){b[y*GW+x]={c:ri(3),germ:1};n--;}}spawn();};
 const spawn=()=>{pc={x:3,y:0,r:0,a:ri(3),b:ri(3)};if(b[3]||b[4])g.over='BOTTLE FULL';};
 const cells=p=>{const o=[[0,0],[1,0],[0,1],[-1,0],[0,-1]][p.r%2?2:1],sw=p.r>=2;return[[p.x,p.y,sw?p.b:p.a],[p.x+o[0],p.y+o[1],sw?p.a:p.b]];};const at=(x,y)=>x<0||x>=GW||y>=GH?{wall:1}:y<0?null:b[y*GW+x];
 const fits=p=>cells(p).every(([x,y])=>!at(x,y));
 const clear=()=>{const kill=new Set();for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const c=b[y*GW+x];if(!c)continue;for(const[dx,dy]of[[1,0],[0,1]]){let n=1;while(at(x+dx*n,y+dy*n)&&!at(x+dx*n,y+dy*n).wall&&at(x+dx*n,y+dy*n).c===c.c)n++;if(n>=4)for(let k=0;k<n;k++)kill.add((y+dy*k)*GW+x+dx*k);}}
  let lx=160,ly=120;kill.forEach(i=>{const px=OX+(i%GW)*CS+6,py=OY+((i/GW)|0)*CS+6;fx.spark(px,py,PC[b[i].c],4,1.6);fx.ring(px,py,'#ffffff',9,10);lx=px;ly=py;if(b[i].germ){g.score+=100*lvl;fx.debris(px,py,PC[b[i].c],4,1.4);}const pr=b[i].pair;if(pr!==undefined&&b[pr])delete b[pr].pair;b[i]=null;});if(kill.size){S('score');A.burst(lx,ly,K.w,kill.size*2);}return kill.size>0;};
 const gravity=()=>{let moved=false;for(let y=GH-2;y>=0;y--)for(let x=0;x<GW;x++){const i=y*GW+x,c=b[i];if(!c||c.germ)continue;if(c.pair!==undefined){const j=c.pair;if(j===i+1||j===i-1){const ox=j-i;if(!b[i+GW]&&!b[j+GW]&&y<GH-1&&ox===1){b[i+GW]=c;b[j+GW]=b[j];b[i]=null;b[j]=null;c.pair=j+GW;b[j+GW].pair=i+GW;moved=true;}continue;}if(j===i-GW){if(!b[i+GW]){b[i+GW]=c;b[j+GW]=b[j];b[j]=null;c.pair=j+GW;b[i].pair=i+GW;moved=true;}continue;}}if(!b[i+GW]){b[i+GW]=c;b[i]=null;moved=true;}}return moved;};
 gen();g._t=()=>({get b(){return b;},set b(v){b=v;},set pc(v){pc=v;},get pc(){return pc;}});
 g.update=()=>{if(g.over)return;if(clearing>0){clearing--;if(clearing===0){if(gravity())clearing=6;else if(clear())clearing=10;else{if(!b.some(c=>c&&c.germ)){g.score+=1000;S('win');A.confetti();fx.flash('#ffffff',8);if(lvl>=5)g.over='ALL CURED! WIN';else gen();}else spawn();}}return;}
  const h=A.hit(0);const tryM=(dx,dy,dr)=>{const n={...pc,x:pc.x+dx,y:pc.y+dy,r:(pc.r+dr)%4};if(fits(n)){pc=n;return true;}return false;};if(h.l)tryM(-1,0,0);if(h.r)tryM(1,0,0);if(h.a){if(!tryM(0,0,1))tryM(-1,0,1);S('blip');}
  if(++drop>=(A.in(0).d?2:Math.max(8,30-lvl*3))){drop=0;if(!tryM(0,1,0)){const cs=cells(pc);const i0=cs[0][1]*GW+cs[0][0],i1=cs[1][1]*GW+cs[1][0];b[i0]={c:cs[0][2],pair:i1};b[i1]={c:cs[1][2],pair:i0};S('hit');clearing=clear()?10:1;if(!clearing)spawn();}}};
 const half=(x,y,col,dx,dy)=>{const c=A.c;X.rr(x+1,y+1,CS-2,CS-2,5,X.lg(x,y,x+CS,y+CS,[X.lt(col,1.4),col,X.lt(col,.6)]));if(dx||dy){c.fillStyle=col;c.fillRect(x+1+(dx>0?CS/2-1:0),y+1+(dy>0?CS/2-1:0),dx?CS/2:CS-2,dy?CS/2:CS-2);c.fillStyle='rgba(0,0,0,.25)';if(dx>0)c.fillRect(x+CS-1.5,y+1,1,CS-2);if(dy>0)c.fillRect(x+1,y+CS-1.5,CS-2,1);}c.fillStyle='rgba(255,255,255,.55)';c.fillRect(x+3,y+2.5,3,1.5);};
 const germ=(x,y,col,i)=>{const w=Math.sin(A.t*.15+i)*.8,c=A.c;for(let k=0;k<6;k++){const a=k*1.047+A.t*.03;X.disc(x+6+Math.cos(a)*(5.5+w),y+6+Math.sin(a)*(5.5+w),1.3,X.lt(col,.7));}X.orb(x+6,y+6,4.6+w*.3,col);X.disc(x+4.2,y+5,1.4,'#fff');X.disc(x+7.8,y+5,1.4,'#fff');c.fillStyle='#000';c.fillRect(x+4,y+5,.9,1);c.fillRect(x+7.6,y+5,.9,1);X.stroke([[x+4.5,y+8.2],[x+6,y+7.4],[x+7.5,y+8.2]],'#1a0a10',.8);};
 g.draw=()=>{X.cache('pd_bg',()=>{X.sky(['#e8f4ff','#c8dcf0','#a8c0dc']);const c=A.c;for(let y=0;y<H;y+=16)for(let x=(y/16%2)*8;x<W;x+=16){c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x+1,y+1,14,14);}X.shadow(OX+GW*CS/2,OY+GH*CS+10,62,6,.3);
   X.rr(OX+GW*CS/2-14,OY-14,28,12,3,'rgba(220,240,255,.8)');X.rr(OX-6,OY-6,GW*CS+12,GH*CS+12,8,'rgba(220,240,255,.85)');X.rr(OX,OY,GW*CS,GH*CS,3,X.lg(OX,0,OX+GW*CS,0,['#101830','#0a0e1e','#141c34']));c.fillStyle='rgba(255,255,255,.06)';for(let x=0;x<GW;x++)c.fillRect(OX+x*CS,OY,1,GH*CS);c.fillStyle='rgba(255,255,255,.5)';c.fillRect(OX-3,OY+6,2,GH*CS-20);
   X.panel(16,30,72,80,'#ff4f6d');X.panel(232,30,72,40,'#ffcf3f');A.person(270,200,{c:'#ffffff',pants:'#4a5a8a',s:1.3,id:4,arm2:-2});X.vignette(.25);});
  const c=A.c;b.forEach((q,i)=>{if(!q)return;const x=OX+(i%GW)*CS,y=OY+((i/GW)|0)*CS;if(q.germ)germ(x,y,PC[q.c],i);else{const j=q.pair;let dx=0,dy=0;if(j!==undefined&&b[j]){dx=(j%GW)-(i%GW);dy=((j/GW)|0)-((i/GW)|0);}half(x,y,PC[q.c],dx,dy);}});
  if(!clearing&&pc){const cs=cells(pc);let gy=0;while(fits({...pc,y:pc.y+gy+1}))gy++;cs.forEach(([x,y])=>{if(y+gy>=0){X.rrs(OX+x*CS+1.5,OY+(y+gy)*CS+1.5,CS-3,CS-3,4,'rgba(255,255,255,.25)',1);}});cs.forEach(([x,y,col],k)=>{const o=cs[1-k];if(y>=0)half(OX+x*CS,OY+y*CS,PC[col],o[0]-x,o[1]-y);});}
  const gl=b.filter(q=>q&&q.germ).length;X.ot('LEVEL '+lvl+'/5',52,36,'#fff3d6',1,'c');X.ot('GERMS',52,58,'#fff3d6',1,'c');X.ot(gl,52,72,'#ff4f6d',3,'c');X.ot('SCORE',268,36,'#fff3d6',1,'c');X.ot(g.score,268,50,'#ffcf3f',1,'c');fx.draw();};
 return g;}});

/* ---- BLOB DROP (Puyo-style) ---- */
A.add({id:'blobdrop',name:'BLOB DROP',cat:'PUZZLE',how:'MOVE, A ROTATES, DOWN DROPS. CONNECT 4 OF A COLOUR TO POP. CHAIN THEM.',make(){
 const g={over:null,score:0},GW=6,GH=12,CS=15,OX=115,OY=24,PC=['#ff4f6d','#3dff8b','#4dabff','#ffcf3f'],fx=X.fx();let b=Array(GW*GH).fill(-1),pc,drop=0,busy=0,chain=0,sq=Array(GW*GH).fill(0),ct=0;
 const spawn=()=>{pc={x:2,y:1,r:0,a:ri(4),b:ri(4)};if(b[2+GW]>=0)g.over='STACKED OUT';};spawn();const off=r=>[[0,-1],[1,0],[0,1],[-1,0]][r];
 const cells=p=>{const o=off(p.r);return[[p.x,p.y,p.a],[p.x+o[0],p.y+o[1],p.b]];};const free=(x,y)=>x>=0&&x<GW&&y<GH&&(y<0||b[y*GW+x]<0);const fits=p=>cells(p).every(([x,y])=>free(x,y));
 const settle=()=>{let m=false;for(let x=0;x<GW;x++){let w=GH-1;for(let y=GH-1;y>=0;y--){const v=b[y*GW+x];if(v>=0){if(w!==y){b[w*GW+x]=v;b[y*GW+x]=-1;sq[w*GW+x]=1;m=true;}w--;}}}return m;};
 const pop=()=>{const seen=new Set(),kill=[];for(let i=0;i<GW*GH;i++){if(b[i]<0||seen.has(i))continue;const grp=[],st=[i];while(st.length){const j=st.pop();if(seen.has(j)||b[j]!==b[i])continue;seen.add(j);grp.push(j);const x=j%GW,y=(j/GW)|0;if(x>0)st.push(j-1);if(x<GW-1)st.push(j+1);if(y>0)st.push(j-GW);if(y<GH-1)st.push(j+GW);}if(grp.length>=4)kill.push(...grp);}if(kill.length){chain++;ct=50;g.score+=kill.length*10*chain*chain;let lx=0,ly=0;kill.forEach(i=>{const px=OX+(i%GW)*CS+7,py=OY+((i/GW)|0)*CS+7;fx.spark(px,py,PC[b[i]],5,2);fx.ring(px,py,'#ffffff',12,12);lx=px;ly=py;b[i]=-1;});A.burst(lx,ly,K.w,8,2);if(chain>1){A.shake=2+chain;fx.flash('#ffffff',4);}S(chain>1?'score':'coin');}return kill.length>0;};
 g.update=()=>{for(let i=0;i<sq.length;i++)if(sq[i]>0)sq[i]=Math.max(0,sq[i]-.12);if(ct)ct--;if(g.over)return;if(busy>0){if(--busy===0){if(settle())busy=6;else if(pop())busy=14;else{chain=0;spawn();}}return;}const h=A.hit(0);const tr=n=>{if(fits(n)){pc=n;return true;}return false;};if(h.l)tr({...pc,x:pc.x-1});if(h.r)tr({...pc,x:pc.x+1});if(h.a){const n={...pc,r:(pc.r+1)%4};if(!tr(n)&&!tr({...n,x:n.x-1}))tr({...n,x:n.x+1});S('blip');}
  if(++drop>=(A.in(0).d?2:26)){drop=0;if(!tr({...pc,y:pc.y+1})){cells(pc).forEach(([x,y,c])=>{if(y>=0){b[y*GW+x]=c;sq[y*GW+x]=1;}});S('hit');busy=4;}}};
 const blob=(x,y,c,s)=>{const cc=A.c,w=1+s*.25,h=1-s*.2;X.ell(x+8.5,y+14,5.5*w,1.6,'rgba(0,0,0,.35)');cc.save();cc.translate(x+7.5,y+7.5+s*1.5);cc.scale(w,h);X.orb(0,0,7.2,PC[c]);X.ell(-2.2,-1,1.8,2.2,'#fff');X.ell(2.2,-1,1.8,2.2,'#fff');cc.strokeStyle='rgba(255,255,255,.35)';cc.lineWidth=.8;cc.beginPath();cc.arc(0,0,6.4,3.6,5.2);cc.stroke();cc.fillStyle='#1a1a24';cc.fillRect(-2.6,-.6,1.2,1.6);cc.fillRect(1.8,-.6,1.2,1.6);cc.restore();};
 g.draw=()=>{const BW=GW*CS,BH=GH*CS;X.cache('bd_bg3',()=>{const c=A.c;
   // a slime lab: tiled wall, shelves of glowing specimen jars, a steel bench, and the blobs' glass tank in the middle
   X.vg(0,0,W,H,['#12303a','#0e2430','#0a1820']);for(let y=0;y<200;y+=10)for(let x=((y/10)%2)*10-10;x<W;x+=20){X.rr(x+1,y+1,18,8,1.5,(x*7+y*3)%3?'rgba(120,200,210,.06)':'rgba(120,200,210,.1)');c.fillStyle='rgba(255,255,255,.04)';c.fillRect(x+2,y+1.5,16,.8);}
   const BK=['#ff4f6d','#3dff8b','#4dabff','#ffcf3f','#c86dff'];
   const jar=(x,y,w,h,col,k)=>{X.glow(x+w/2,y+h*.6,w,col,.18);X.rr(x,y,w,h,3,'rgba(200,240,255,.12)');X.rr(x+1.5,y+h*.35,w-3,h*.62,2,X.lg(0,y+h*.35,0,y+h,[X.rgba(col,.75),X.rgba(col,.45)]));for(let i=0;i<3;i++)X.disc(x+3+((k*5+i*7)%(w-6)),y+h*.5+((k*3+i*5)%(h*.4)),.9+i*.3,'rgba(255,255,255,.45)');X.rr(x-1,y-3,w+2,4,1.5,'#5a6470');X.rr(x+2,y+h*.15,w-4,5,1,'#e8e0c8');c.fillStyle='rgba(60,40,20,.6)';c.fillRect(x+4,y+h*.15+2,w-8,1);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(x+2,y+3,1.2,h-6);};
   const shelf=(x0,x1,y)=>{X.shadow((x0+x1)/2,y+6,(x1-x0)/2,3,.3);X.rr(x0,y,x1-x0,4,1,X.lg(0,y,0,y+4,['#8a6a48','#5a4028']));c.fillStyle='#3a2a1a';c.fillRect(x0+6,y+4,2,6);c.fillRect(x1-8,y+4,2,6);};
   shelf(6,104,128);jar(10,104,18,24,BK[0],1);jar(34,110,14,18,BK[1],2);jar(54,100,20,28,BK[2],3);jar(80,108,16,20,BK[3],4);
   shelf(6,104,176);jar(14,156,16,20,BK[4],5);jar(38,150,22,26,BK[1],6);jar(68,158,14,18,BK[0],7);jar(86,152,14,24,BK[2],8);
   shelf(214,316,62);jar(218,40,16,22,BK[3],9);jar(240,34,22,28,BK[0],10);jar(270,42,14,20,BK[2],11);jar(292,36,18,26,BK[1],12);
   shelf(214,316,124);jar(222,100,20,24,BK[4],13);jar(248,106,14,18,BK[3],14);jar(268,98,22,26,BK[1],15);jar(296,104,14,20,BK[0],16);
   // a chalk formula board on the right wall
   X.rr(220,140,92,48,3,'#5a4028');X.rr(223,143,86,42,2,'#1e3a2c');c.globalAlpha=.6;T('4 BLOBS',266,148,'#e8f0e0',1,'c');T('= POP!',266,160,'#e8f0e0',1,'c');X.stroke([[232,174],[244,170],[256,176],[270,168],[284,174],[298,170]],'#e8f0e0',.8);c.globalAlpha=1;
   // steel bench across the bottom
   X.vg(0,198,W,42,['#6a7480','#4a525c','#2a3038']);c.fillStyle='rgba(255,255,255,.25)';c.fillRect(0,198,W,1.2);c.fillStyle='rgba(0,0,0,.3)';for(let x=40;x<W;x+=80)c.fillRect(x,201,1,39);
   X.glow(OX+BW/2,OY+BH/2,120,'#7affc0',.12);X.shadow(OX+BW/2+3,OY+BH+10,62,7,.5);
   // the tank: riveted steel frame, green-tinted glass and a gloss streak
   X.rr(OX-8,OY-8,BW+16,BH+16,6,X.lg(OX-8,0,OX+BW+8,0,['#a8b4c0','#6a7480','#4a525c','#98a4b0']));X.rrs(OX-7.5,OY-7.5,BW+15,BH+15,6,'rgba(255,255,255,.4)',1);X.rr(OX-3,OY-3,BW+6,BH+6,4,'#08161a');
   for(let y=OY;y<OY+BH;y+=24)for(const bx of[OX-5.5,OX+BW+5.5])X.orb(bx,y+6,1.5,'#d8e0e8');for(const[bx,by]of[[OX-4,OY-4],[OX+BW+4,OY-4],[OX-4,OY+BH+4],[OX+BW+4,OY+BH+4]])X.orb(bx,by,2.4,'#e8f0f8');
   X.rr(OX,OY,BW,BH,3,X.lg(0,OY,0,OY+BH,['#0e2a2a','#0a2024','#061418']));for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)X.disc(OX+x*CS+7.5,OY+y*CS+7.5,5.5,'rgba(160,255,220,.03)');c.fillStyle='rgba(160,255,220,.035)';for(let x=1;x<GW;x++)c.fillRect(OX+x*CS,OY,1,BH);
   X.vg(OX,OY,BW,12,['rgba(0,0,0,.5)','rgba(0,0,0,0)']);X.poly([[OX+4,OY],[OX+24,OY],[OX+4,OY+70]],'rgba(255,255,255,.045)');X.vg(OX,OY+BH-24,BW,24,['rgba(120,255,190,0)','rgba(120,255,190,.12)']);
   X.rr(OX+BW/2-16,OY+BH+5,32,6,2,'#2a3038');X.disc(OX+BW/2-8,OY+BH+8,1.4,'#3dff8b');X.disc(OX+BW/2,OY+BH+8,1.4,'#ffcf3f');X.disc(OX+BW/2+8,OY+BH+8,1.4,'#ff4f6d');
   X.panel(20,30,80,60,'#3dff8b');X.vignette(.45);});
  const c=A.c;if(lo())for(let i=0;i<8;i++){const y=OY+BH-((A.t*(.4+(i%3)*.2)+i*37)%BH),x=OX+6+(i*29)%(BW-12)+Math.sin(A.t*.05+i)*2;X.disc(x,y,1+(i%2)*.6,'rgba(170,255,220,.18)');}if(lo())for(let i=0;i<12;i++){const x=(i*53+20)%W;if(x>OX-14&&x<OX+BW+14)continue;const y=H+10-((A.t*(.3+(i%3)*.15)+i*41)%(H+30)),r=1.5+(i%3),wx=x+Math.sin(A.t*.03+i)*4;X.disc(wx,y,r,'rgba(255,255,255,.07)');X.disc(wx-r*.35,y-r*.35,r*.35,'rgba(255,255,255,.3)');}
  if(b[2+GW*2]>=0||b[3+GW*2]>=0){const pu=.5+.5*Math.sin(A.t*.25);X.vg(OX,OY,BW,30,['rgba(255,40,80,'+(.3*pu).toFixed(2)+')','rgba(255,40,80,0)']);}
  for(let i=0;i<GW*GH;i++){if(b[i]<0)continue;const x=OX+(i%GW)*CS,y=OY+((i/GW)|0)*CS;if(i%GW<GW-1&&b[i+1]===b[i])X.rr(x+7,y+3,CS,9,3,PC[b[i]]);if(i+GW<GW*GH&&b[i+GW]===b[i])X.rr(x+3,y+7,9,CS,3,PC[b[i]]);}
  for(let i=0;i<GW*GH;i++)if(b[i]>=0)blob(OX+(i%GW)*CS,OY+((i/GW)|0)*CS,b[i],sq[i]);if(!busy&&pc)cells(pc).forEach(([x,y,cc])=>{if(y>=0){if(lo())X.glow(OX+x*CS+7.5,OY+y*CS+7.5,12,PC[cc],.3);blob(OX+x*CS,OY+y*CS,cc,0);}});
  X.ot('SCORE',60,38,'#fff3d6',1,'c');X.ot(g.score,60,52,'#ffcf3f',2,'c');if(chain>1||ct){const s=chain>1?chain:0;if(s){X.rr(8,94,104,20,4,'rgba(20,8,40,.75)');X.rrs(8.5,94.5,103,19,4,'rgba(255,79,154,.7)',1);X.ot(s+' CHAIN!',60,100,'#ff4f9a',2,'c');}}fx.draw();};
 return g;}});

/* ---- JEWEL COLUMNS ---- */
A.add({id:'columns',name:'JEWEL COLUMNS',cat:'PUZZLE',how:'LEFT/RIGHT MOVE, A CYCLES THE 3 JEWELS, DOWN DROPS. 3 IN A ROW (ANY DIRECTION) CLEAR.',make(){
 const g={over:null,score:0},GW=6,GH=13,CS=14,OX=118,OY=22,JC=['#ff4f6d','#ffcf3f','#4dabff','#3dff8b','#ff4f9a','#ff9838'],fx=X.fx();let b=Array(GW*GH).fill(-1),pc,drop=0,busy=0,chain=0,lvl=1,cleared=0,lu=0,nx=[ri(5),ri(5),ri(5)],ld=0;
 const spawn=()=>{pc={x:2,y:-2,j:nx};nx=[ri(5),ri(5),ri(5)];if(b[2]>=0)g.over='COLUMN FULL';};spawn();const free=(x,y)=>x>=0&&x<GW&&y<GH&&(y<0||b[y*GW+x]<0);
 const settle=()=>{let m=false;for(let x=0;x<GW;x++){let w=GH-1;for(let y=GH-1;y>=0;y--){const v=b[y*GW+x];if(v>=0){if(w!==y){b[w*GW+x]=v;b[y*GW+x]=-1;m=true;}w--;}}}return m;};
 const match=()=>{const kill=new Set();for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const v=b[y*GW+x];if(v<0)continue;for(const[dx,dy]of[[1,0],[0,1],[1,1],[1,-1]]){let n=1;while(x+dx*n>=0&&x+dx*n<GW&&y+dy*n>=0&&y+dy*n<GH&&b[(y+dy*n)*GW+x+dx*n]===v)n++;if(n>=3)for(let k=0;k<n;k++)kill.add((y+dy*k)*GW+x+dx*k);}}if(kill.size){chain++;g.score+=kill.size*10*chain*lvl;cleared+=kill.size;let lx=0,ly=0;kill.forEach(i=>{const px=OX+(i%GW)*CS+7,py=OY+((i/GW)|0)*CS+7;fx.spark(px,py,JC[b[i]],5,2);fx.ring(px,py,'#ffffff',10,10);lx=px;ly=py;b[i]=-1;});A.burst(lx,ly,K.w,8,2);S('score');if(chain>1)A.shake=2+chain;if(cleared>=30*lvl){lvl++;lu=60;fx.flash('#ffcf3f',8);}}return kill.size>0;};
 g.update=()=>{if(lu)lu--;if(g.over)return;if(busy>0){if(--busy===0){if(settle())busy=5;else if(match())busy=12;else{chain=0;spawn();}}return;}const h=A.hit(0);if(h.l&&free(pc.x-1,pc.y+2))pc.x--;if(h.r&&free(pc.x+1,pc.y+2))pc.x++;if(h.a){pc.j.unshift(pc.j.pop());S('blip');}
  if(++drop>=(A.in(0).d?2:Math.max(6,28-lvl*3))){drop=0;if(free(pc.x,pc.y+3))pc.y++;else{if(pc.y<0){g.over='COLUMN FULL';return;}pc.j.forEach((j,k)=>b[(pc.y+k)*GW+pc.x]=j);S('hit');busy=3;ld=10;fx.spark(OX+pc.x*CS+7,OY+(pc.y+3)*CS,'#ffffff',6,1.5);}}if(ld)ld--;};
 const gem=(x,y,c,gl)=>{if(gl&&lo())X.glow(x+7,y+7,9,JC[c],.25);X.gem(x+7,y+7,13,JC[c]);if((x*3+y*7+A.t)%120<3)X.glow(x+5,y+4,4,'#ffffff',.9);};
 g.draw=()=>{const BW=GW*CS,BH=GH*CS;X.cache('jc_bg3',()=>{const c=A.c;
   // a torch-lit treasure vault: sandstone block walls, carved columns, sconces, and heaps of gold and gems on the floor
   X.vg(0,0,W,H,['#3a2614','#2a1a0c','#1a1006']);for(let y=0;y<212;y+=16)for(let x=((y/16)%2)*16-16;x<W;x+=32){const k=((x*13+y*7)>>3)&3;X.rr(x+1,y+1,30,14,1.5,X.lg(0,y,0,y+16,[['#7a5a34','#6a4a28','#84643a','#70502c'][k],'#4a3218']));c.fillStyle='rgba(255,220,160,.1)';c.fillRect(x+2,y+1.5,28,.8);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+3,y+5+(k*3)%7,2+k,1);}
   // carved frieze band
   X.vg(0,12,W,8,['#a07a44','#6a4a24']);for(let x=4;x<W;x+=12){X.poly([[x,13],[x+5,19],[x+10,13]],'rgba(40,20,0,.45)');}
   for(const px of[8,312]){X.shadow(px+4,232,18,3,.4);X.vg(px-12,30,24,196,['#c8a468','#9a7840','#6a4c24']);X.hg(px-12,30,24,196,['rgba(0,0,0,.35)','rgba(255,240,200,.12)','rgba(0,0,0,.4)']);c.fillStyle='rgba(60,30,0,.25)';for(let k=-8;k<=8;k+=4)c.fillRect(px+k,30,1.2,196);for(const yy of[60,120,180]){X.rr(px-13,yy,26,4,1,'#d8b878');X.gem(px,yy+2,4,'#2fd6c3');}X.rr(px-16,24,32,9,1,X.lg(0,24,0,33,['#e8c888','#a07a44']));X.rr(px-16,224,32,8,1,X.lg(0,224,0,232,['#e8c888','#a07a44']));X.gem(px,28,6,'#ff4f9a');}
   // sconces (flames are drawn live)
   for(const[tx,ty]of[[60,150],[264,128]]){X.rr(tx-3,ty,6,14,1,X.lg(tx-3,0,tx+3,0,['#c8a050','#6a4a1a']));X.rr(tx-6,ty-3,12,4,2,'#d8b060');X.glow(tx,ty-8,40,'#ff9a3a',.22);}
   // treasure floor
   X.vg(0,212,W,28,['#4a3018','#2a1a0a']);for(let i=0;i<140;i++){const x=(i*37+5)%W,y=214+(i*13)%24,big=i%9===0;if(big)X.gem(x,y,4,['#ff4f6d','#4dabff','#3dff8b','#ff4f9a'][i%4]);else{X.ell(x,y,2.6,1.2,i%3?'#e8b840':'#c89020');c.fillStyle='rgba(255,250,200,.55)';c.fillRect(x-1,y-.6,1.4,.6);}}
   X.glow(OX+BW/2,OY+BH/2,140,'#ffb050',.12);
   X.shadow(OX+BW/2+3,OY+BH+9,56,6,.5);X.glow(OX+BW/2,OY+BH/2,110,'#ffcf3f',.1);X.rr(OX-7,OY-7,BW+14,BH+14,5,X.lg(OX,0,OX+BW,0,['#fff0a0','#d8b050','#8a6a20','#f0d070']));X.rrs(OX-6.5,OY-6.5,BW+13,BH+13,5,'rgba(255,255,255,.5)',1);X.rr(OX-2.5,OY-2.5,BW+5,BH+5,3,'#5a4010');
   X.rr(OX,OY,BW,BH,2,X.lg(0,OY,0,OY+BH,['#180e2a','#0c0618','#06040c']));for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const cx=OX+x*CS+7,cy=OY+y*CS+7;X.poly([[cx,cy-4],[cx+4,cy],[cx,cy+4],[cx-4,cy]],'rgba(255,255,255,.03)');}c.fillStyle='rgba(255,255,255,.03)';for(let x=1;x<GW;x++)c.fillRect(OX+x*CS,OY,1,BH);X.vg(OX,OY,BW,12,['rgba(0,0,0,.55)','rgba(0,0,0,0)']);X.poly([[OX+3,OY],[OX+22,OY],[OX+3,OY+70]],'rgba(255,255,255,.035)');
   for(const[gx,gy]of[[OX-4,OY-4],[OX+BW+4,OY-4],[OX-4,OY+BH+4],[OX+BW+4,OY+BH+4]])X.gem(gx,gy,7,'#ff4f6d');
   X.panel(20,30,80,96,'#ffcf3f');X.panel(228,30,72,72,'#ff9838');X.rr(246,48,36,48,4,'rgba(0,0,0,.3)');X.vignette(.45);});
  const c=A.c;for(const[tx,ty,ph]of[[60,150,0],[264,128,2]]){const f=Math.sin(A.t*.3+ph)*1.2+Math.sin(A.t*.71+ph)*.8;if(lo())X.glow(tx,ty-8,26+f*2,'#ffb050',.2);X.poly([[tx-4,ty-2],[tx-2+f*.4,ty-12-f],[tx+.5,ty-17-f*1.5],[tx+2-f*.3,ty-10],[tx+4,ty-2]],'#ff7a20');X.poly([[tx-2,ty-2],[tx+f*.3,ty-10-f],[tx+2,ty-2]],'#ffd860');}
  if(lo())for(let i=0;i<14;i++){const x=(i*71)%W,y=H-((A.t*.3+i*53)%(H+20)),tw=.4+.6*Math.abs(Math.sin(A.t*.05+i));X.glow(x,y,4,JC[i%6],.25*tw);}
  for(let i=0;i<GW*GH;i++)if(b[i]>=0)gem(OX+(i%GW)*CS,OY+((i/GW)|0)*CS,b[i],false);if(!busy&&pc){let gy=0;while(free(pc.x,pc.y+3+gy))gy++;const cy0=OY+Math.max(0,pc.y)*CS,ch=(gy+3+Math.min(0,pc.y))*CS;X.vg(OX+pc.x*CS,cy0,CS,ch,['rgba(255,255,255,.1)','rgba(255,255,255,.03)']);c.fillStyle='rgba(255,220,140,.35)';c.fillRect(OX+pc.x*CS,OY+(pc.y+3+gy)*CS-1,CS,1);pc.j.forEach((j,k)=>{if(pc.y+k>=0)gem(OX+pc.x*CS,OY+(pc.y+k)*CS,j,true);});}
  X.ot('NEXT',264,38,'#fff3d6',1,'c');nx.forEach((j,k)=>gem(257,50+k*15,j,true));if(ld&&pc){A.c.globalAlpha=ld/10*.5;A.c.fillStyle='#ffffff';A.c.fillRect(OX,OY+GH*CS-2,GW*CS,2);A.c.globalAlpha=1;}X.ot('SCORE',60,38,'#fff3d6',1,'c');X.ot(g.score,60,52,'#ffcf3f',1,'c');X.ot('LEVEL '+lvl,60,74,'#fff3d6',1,'c');X.meter(30,88,60,5,(cleared-30*(lvl-1)*0)/(30*lvl),'#ffcf3f');if(chain>1)X.ot('CHAIN X'+chain,60,108,'#ff4f9a',1,'c');if(lu)X.ot('LEVEL UP!',60,140,'#ffcf3f',1,'c');fx.draw();};
 return g;}});

/* ---- PAPER ROUTE (Paperboy-style) ---- */
A.add({id:'paperroute',name:'PAPER ROUTE',cat:'CLASSICS',how:'UP/DOWN STEER. A THROWS PAPERS AT GREEN MAILBOXES. DODGE CARS AND DOGS.',make(){
 const g={over:null,score:0},fx=X.fx();let y=150,d=0,papers=30,thrown=[],houses=[],haz=[],lives=3,inv=0,nh=40,nz=120;const HC=['#e8c8a0','#c8d8e8','#f0e0b0','#d8c0d8','#c8e0c0'];
 g.update=()=>{d+=2.2;if(inv)inv--;y=cl(y+ay(A.in(0))*2.2,110,210);if(A.hit(0).a&&papers>0){papers--;thrown.push({x:60,y,vx:2,vy:-2.8,a:0});S('shoot');}
  if((nh-=2.2)<=0){nh=60;houses.push({x:W+30,sub:Math.random()<.65,hit:false,c:ri(5)});}if((nz-=2.2)<=0){nz=70+rnd(90);haz.push({x:W+20,y:115+rnd(95),k:ri(3),v:ri(3)===0?-.8:0,c:ri(4)});}
  houses.forEach(h=>h.x-=2.2);haz.forEach(z=>{z.x-=2.2;z.y+=z.v;});thrown.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.12;p.a+=.4;});
  thrown=thrown.filter(p=>{for(const h of houses)if(!h.hit&&Math.abs(p.x-(h.x+26))<8&&p.y<96){h.hit=true;if(h.sub){g.score+=100;S('coin');A.burst(h.x+26,92,K.g,8);fx.ring(h.x+26,90,'#3dff8b',16,12);}else{g.score=Math.max(0,g.score-50);S('lose');fx.debris(h.x+26,90,'#ffffff',6,1.5);}return false;}if(p.y>=110&&p.vy>0)fx.debris(p.x,110,'#f0f0f0',3,1);return p.y<110||p.vy<0;});
  for(const z of haz)if(inv===0&&Math.abs(z.x-60)<12&&Math.abs(z.y-y)<10){lives--;inv=80;S('boom');A.shake=6;fx.flash('#ff2040',6);fx.debris(60,y,'#2a4ab0',8,2);if(lives<=0){g.over='CRASHED THE BIKE';return;}}houses=houses.filter(h=>h.x>-60);haz=haz.filter(z=>z.x>-20);if(papers===0&&!thrown.length)g.over='ROUTE DONE';if(A.t%30===0)g.score++;};
 g.draw=()=>{X.cache('pr_sky',()=>{X.sky(['#6ab8ff','#a8d8ff','#d8f0ff'],40);});const c=A.c;X.hills(40,14,'#8ac070',d*.2,.03,3);X.turf(0,38,W,68,'#6aa84a','#62a042',8,true);
  houses.forEach(h=>{const x=h.x,col=HC[h.c];X.shadow(x+26,92,32,4,.25);X.vg(x,44,52,48,[col,X.lt(col,.82)]);X.poly([[x-5,46],[x+26,20],[x+57,46]],h.sub?'#b0503a':'#5a5a6a');X.poly([[x-5,46],[x+26,20],[x+26,24],[x+1,46]],'rgba(255,255,255,.15)');c.fillStyle='rgba(0,0,0,.15)';c.fillRect(x,44,52,2);for(const wx of[x+6,x+38]){X.rr(wx,52,9,9,1,'#3a4a6a');c.fillStyle='rgba(255,255,255,.35)';c.fillRect(wx+1,53,3,7);c.fillStyle='#fff';c.fillRect(wx+4,52,1,9);}X.rr(x+20,64,12,28,1,'#6a3a1e');X.disc(x+29,78,1,'#ffcf3f');c.fillStyle='#d8d0c0';c.fillRect(x+22,92,8,12);X.rr(x+24,90,3,14,1,'#444');X.block(x+19,84,14,7,h.sub?'#3dcc6b':'#d84040',2);if(h.hit){X.rr(x+22,80,9,4,1,'#ffffff');}});
  X.vg(0,103,W,7,['#d8d8d8','#a8a8b0']);X.vg(0,108,W,112,['#5e5e68','#4a4a54']);for(let x=-(d%40);x<W;x+=40)X.rr(x,160,20,2,1,'#ffcf3f');c.fillStyle='rgba(0,0,0,.15)';for(let x=-(d%80);x<W;x+=80)c.fillRect(x+30,130,10,2);X.vg(0,218,W,22,['#6aa84a','#4a8a3a']);
  haz.forEach(z=>{X.shadow(z.x,z.y+6,12,2.5,.35);if(z.k===0){const col=['#e8343c','#4dabff','#ffcf3f','#3dcc6b'][z.c];X.block(z.x-13,z.y-6,26,11,col,3);X.rr(z.x-8,z.y-10,14,6,2,X.lt(col,.8));X.rr(z.x-6,z.y-9,5,4,1,'#bfe8ff');X.rr(z.x,z.y-9,5,4,1,'#bfe8ff');X.disc(z.x-8,z.y+5,2.6,'#1a1a1a');X.disc(z.x+8,z.y+5,2.6,'#1a1a1a');X.disc(z.x-13,z.y-1,1.2,'#ffffa0');}else if(z.k===1)E('🐕',z.x,z.y,16);else{X.ell(z.x,z.y,9,3,'rgba(30,40,60,.75)');X.ell(z.x-2,z.y-1,4,1,'rgba(255,255,255,.25)');}});
  thrown.forEach(p=>{c.save();c.translate(p.x,p.y);c.rotate(p.a);X.rr(-4,-2,8,4,1,'#f4f4f0');c.fillStyle='#888';c.fillRect(-3,-.5,6,.6);c.restore();});
  if(inv%8<5){X.shadow(60,y+10,12,2,.35);c.strokeStyle='#1a1a1a';c.lineWidth=1.6;c.beginPath();c.arc(52,y+6,4,0,6.283);c.moveTo(72,y+6);c.arc(68,y+6,4,0,6.283);c.stroke();X.stroke([[52,y+6],[58,y],[66,y],[68,y+6]],'#2a4ab0',1.5);A.person(60,y+2,{c:'#4dabff',cap:'#e8343c',st:d*.2,s:.6,id:2,arm2:-1.2});X.rr(62,y-10,6,5,1,'#e8e0c8');}
  fx.draw();X.bar('SCORE '+g.score,'','');for(let i=0;i<Math.min(15,papers);i++)X.rr(120+i*7,5,5,7,1,'#f4f4f0');if(papers>15)X.ot('+'+(papers-15),228,6,'#fff3d6',1);for(let i=0;i<3;i++)X.heart(W-34+i*12,8,.85,i<lives?'#ff4f6d':'rgba(255,255,255,.2)');};
 return g;}});

/* ---- SODA SLIDE (Tapper-style) ---- */
A.add({id:'sodaslide',name:'SODA SLIDE',cat:'CLASSICS',how:'UP/DOWN CHANGE COUNTER. A SLIDES A DRINK. CATCH EMPTY CUPS. DON\'T LET CUSTOMERS REACH YOU.',make(){
 const g={over:null,score:0},fx=X.fx();let lane=0,cust=[],drinks=[],empties=[],lives=3,t=0,lvl=1,served=0,pour=0;const LY=[60,110,160,210];
 const miss=(x,l)=>{lives--;S('boom');A.shake=5;fx.debris(x,LY[l]-6,'#c8e8ff',8,2);fx.flash('#ff2040',5);if(lives<=0)g.over='BAR CLOSED';};
 g.update=()=>{t++;if(pour)pour--;const h=A.hit(0);if(h.u)lane=(lane+3)%4;if(h.d)lane=(lane+1)%4;if(h.a){drinks.push({l:lane,x:270});pour=8;S('shoot');}if(t%Math.max(40,130-lvl*12)===0)cust.push({l:ri(4),x:10,back:0,id:ri(99)});
  cust.forEach(c=>{if(c.back>0){c.x-=2;c.back--;if(c.back===0)empties.push({l:c.l,x:c.x});}else c.x+=.25+lvl*.05;});drinks.forEach(d=>d.x-=3.5);empties.forEach(e=>e.x+=1.5);
  for(const d of drinks){const c=cust.filter(c=>c.l===d.l&&c.back===0).sort((a,b)=>b.x-a.x)[0];if(c&&d.x<c.x+10){d.done=1;c.back=40;served++;g.score+=50;S('coin');fx.pop(c.x+6,LY[d.l]-30,'+50',K.y);A.burst(c.x+6,LY[d.l]-14,K.y,6,1.4);fx.spark(c.x+6,LY[d.l]-8,'#ffffff',5,1.5);if(served%12===0)lvl++;}else if(d.x<0){d.done=1;miss(6,d.l);}}for(const e of empties){if(e.x>=268){e.done=1;if(e.l===lane){g.score+=20;S('hit');fx.ring(272,LY[e.l]-6,'#2fd6c3',12,10);}else miss(270,e.l);}}for(const c of cust)if(c.x>=262&&c.back===0){c.gone=1;miss(262,c.l);}
  cust=cust.filter(c=>!c.gone&&c.x>0);drinks=drinks.filter(d=>!d.done);empties=empties.filter(e=>!e.done);};
 const glass=(x,y,full)=>{X.rr(x-3.5,y-10,7,10,1.5,'rgba(220,240,255,.55)');if(full){X.rr(x-3,y-8,6,7.5,1,'#e07020');X.ell(x,y-8.5,3.5,1.6,'#fff8e8');}X.rrs(x-3.5,y-10,7,10,1.5,'rgba(255,255,255,.8)',.8);A.c.fillStyle='rgba(255,255,255,.6)';A.c.fillRect(x-2.5,y-9,1,7);};
 g.draw=()=>{X.cache('ss_bg',()=>{const c=A.c,FC=['#ff4f6d','#ffcf3f','#2fd6c3','#c86dff'],BC=['#3dff8b','#ff9838','#4dabff','#ff4f9a','#ffcf3f'];X.vg(0,0,W,H,['#3a1830','#2a1222','#1a0a14']);c.fillStyle='rgba(255,255,255,.035)';for(let x=0;x<W;x+=16)c.fillRect(x,0,8,H);for(let i=0;i<4;i++){X.glow(36+i*72,20,46,'#ffb050',.16);X.rr(30+i*72,0,12,4,2,'#2a2a30');X.disc(36+i*72,6,3,'#fff0c0');}
   LY.forEach((y,i)=>{X.vg(0,y-34,280,22,['rgba(160,200,255,.05)','rgba(160,200,255,.12)']);X.rr(0,y-12,280,2,0,'rgba(90,50,30,.8)');for(let x=8;x<270;x+=9+(x*7%5)){const bh=6+(x*13%5),bc=BC[(x+i*3)%5];X.rr(x,y-12-bh,4,bh,1.5,X.rgba(bc,.32));c.fillStyle=X.rgba(bc,.4);c.fillRect(x+1,y-14-bh,2,2);}
    X.shadow(140,y+15,150,4,.45);X.vg(0,y-2,280,10,['#e8aa66','#b0743e','#7a4a24']);X.rr(0,y-2,280,1.5,0,'rgba(255,240,200,.65)');X.vg(0,y+8,280,6,['#4a2a14','#2a160a']);X.rr(0,y+10,280,1.6,0,'#e0b050');c.fillStyle='rgba(255,255,255,.45)';c.fillRect(0,y+10,280,.6);
    X.shadow(298,y+12,18,3,.5);X.block(282,y-24,32,36,X.lt(FC[i],.75),4);X.rr(286,y-20,24,10,2,X.lg(0,y-20,0,y-10,['#2a2a34','#14141a']));T('SODA',298,y-18,FC[i],1,'c');X.glow(298,y-15,16,FC[i],.3);for(const nx of[290,300]){X.rr(nx,y-30,4,8,1,X.lg(nx,0,nx+4,0,['#f0f0f8','#9a9aa8']));X.rr(nx+.5,y-6,3,5,1,'#c8c8d0');}X.rr(284,y+2,28,4,1,'#3a3a44');});X.vignette(.45);});
  cust.forEach(c=>{if(!c.back&&c.x>200&&A.t%20<10)X.ot('!',c.x+2,LY[c.l]-36,'#ff4f6d',1,'c');A.person(c.x,LY[c.l],{c:['#ff4f9a','#ff9838','#3dff8b','#ffcf3f'][c.l],s:.8,id:c.id,st:c.back?0:A.t*.2,d:c.back?-1:1,cap:c.id%3===0?'#5a3a1a':undefined,arm2:c.back?-1.6:undefined});if(c.back)glass(c.x+6,LY[c.l]-14,c.back>20);});
  drinks.forEach(d=>{if(lo()){A.c.globalAlpha=.25;glass(d.x+5,LY[d.l]-1,true);glass(d.x+10,LY[d.l]-1,true);A.c.globalAlpha=1;A.c.fillStyle='rgba(255,255,255,.5)';A.c.fillRect(d.x+4,LY[d.l]-1,14,.8);}glass(d.x,LY[d.l]-1,true);if(A.t%4===0)fx.spark(d.x,LY[d.l]-10,'#fff8e8',1,.5);});empties.forEach(e=>glass(e.x,LY[e.l]-1,false));
  const by=LY[lane]+8;A.person(298,by,{c:'#ffffff',pants:'#222',s:.8,id:6,d:-1,arm1:pour?-1.8:undefined});X.rr(288,by-22,14,3,1,'#2a2a2a');if(pour)X.stroke([[292,LY[lane]-26],[292,LY[lane]-14]],'#e07020',2);
  fx.draw();X.bar('SCORE '+g.score,'','',K.y);X.ot('LV '+lvl,W-74,6,'#fff3d6',1,'r');for(let i=0;i<3;i++)X.heart(W-34+i*12,8,.85,i<lives?'#ff4f6d':'rgba(255,255,255,.2)');};
 return g;}});

/* ---- BOULDER DIG (Boulder Dash-style) ---- */
A.add({id:'boulderdig',name:'BOULDER DIG',cat:'CLASSICS',how:'DIG, COLLECT GEMS, THEN REACH THE EXIT. DON\'T GET CRUSHED BY BOULDERS.',make(){
 const g={over:null,score:0},GW=20,GH=13,CS=16,fx=X.fx();let m,p,need,got,mvT=0,lvl=0,tick=0,time,face=1,ox=0,oy=0;
 const gen=()=>{lvl++;m=[];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const edge=x===0||y===0||x===GW-1||y===GH-1;m.push(edge?'#':Math.random()<.12+lvl*.02?'o':Math.random()<.08?'*':Math.random()<.06?' ':'.');}p={x:1,y:1};m[GW+1]=' ';m[GW+2]='.';m[2*GW+1]='.';m[(GH-2)*GW+GW-2]='E';need=Math.min(m.filter(c=>c==='*').length,6+lvl*2);got=0;time=150*60;};gen();
 const at=(x,y)=>m[y*GW+x],set=(x,y,v)=>m[y*GW+x]=v;
 g.update=()=>{time--;if(time<=0){g.over='OUT OF TIME';return;}const k=A.in(0);if(mvT>0)mvT--;else{const dx=ax(k),dy=dx?0:ay(k);if(dx)face=dx;if(dx||dy){const nx=p.x+dx,ny=p.y+dy,c=at(nx,ny);if(c==='.'||c===' '||c==='*'){if(c==='*'){got++;g.score+=10;S('coin');A.burst(nx*CS+8-ox,ny*CS+8-oy,K.c,6,1.4);fx.spark(nx*CS+8-ox,ny*CS+8-oy,'#9ff8ff',6,1.8);if(got===need){fx.flash('#3dff8b',6);S('score');}}else if(c==='.')fx.debris(nx*CS+8-ox,ny*CS+8-oy,'#8a5a30',3,1);set(nx,ny,' ');p.x=nx;p.y=ny;mvT=5;}else if(c==='o'&&dy===0&&at(nx+dx,ny)===' '){set(nx+dx,ny,'o');set(nx,ny,' ');p.x=nx;mvT=8;S('hit');}else if(c==='E'&&got>=need){g.score+=Math.ceil(time/60)*2+200;S('win');A.confetti();if(lvl>=5)g.over='ALL CAVES CLEARED! WIN';else gen();return;}}}
  if(++tick%8===0){for(let y=GH-2;y>=1;y--)for(let x=1;x<GW-1;x++){const c=at(x,y);if(c!=='o'&&c!=='*'&&c!=='O'&&c!=='S')continue;const fallingNow=c==='O'||c==='S',base=c==='O'||c==='o'?'o':'*';const below=at(x,y+1);
   if(below===' '&&!(p.x===x&&p.y===y+1)){set(x,y+1,base==='o'?'O':'S');set(x,y,' ');}else if(p.x===x&&p.y===y+1&&fallingNow){g.over='CRUSHED';S('boom');A.shake=10;fx.flash('#ffffff',8);return;}else if((below==='o'||below==='*')&&!fallingNow){for(const dx of[-1,1])if(at(x+dx,y)===' '&&at(x+dx,y+1)===' '&&!(p.x===x+dx&&(p.y===y||p.y===y+1))){set(x+dx,y,base==='o'?'O':'S');set(x,y,' ');break;}}else if(fallingNow){set(x,y,base);if(base==='o'){fx.debris(x*CS+8-ox,y*CS+15-oy,'#8a8a98',3,1);if(Math.abs(x-p.x)<6)A.shake=Math.max(A.shake,1.5);}}}}};
 g.draw=()=>{A.cls('#0a0604');const c=A.c;ox+=(cl(p.x*CS-160,0,GW*CS-W)-ox)*.2;oy+=(cl(p.y*CS-120,-20,GH*CS-H+20)-oy)*.2;for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const ch=at(x,y),sx=Math.round(x*CS-ox),sy=Math.round(y*CS-oy);if(sx<-CS||sx>W||sy<-CS||sy>H)continue;const k=(x*7+y*13)%9;
  if(ch!=='#'&&ch!=='.'){c.fillStyle='#140c08';c.fillRect(sx,sy,CS,CS);}
  if(ch==='#'){X.block(sx,sy,CS,CS,'#6a6a7a',2);X.disc(sx+3,sy+3,.9,'#9a9aaa');X.disc(sx+13,sy+13,.9,'#9a9aaa');}else if(ch==='.'){X.vg(sx,sy,CS,CS,['#7a4a24','#5a3418']);c.fillStyle='#9a6a3a';c.fillRect(sx+2+k,sy+4,2,2);c.fillRect(sx+10-k%4,sy+10,2,2);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(sx+6,sy+7+k%5,2,1.5);}
  else if(ch==='o'||ch==='O'){X.shadow(sx+8,sy+15,6,1.4,.4);X.orb(sx+8,sy+8,7,'#8a8a98');X.stroke([[sx+5,sy+6],[sx+8,sy+9],[sx+7,sy+12]],'rgba(40,40,50,.5)',.8);}
  else if(ch==='*'||ch==='S'){if(lo())X.glow(sx+8,sy+8,10,'#2fd6c3',.25+.15*Math.sin(A.t*.1+x+y));X.gem(sx+8,sy+8,12,'#4ff0e0');if((A.t+k*13)%60<4)X.glow(sx+6,sy+5,4,'#ffffff',.9);}
  else if(ch==='E'){const open=got>=need;X.rr(sx+1,sy,CS-2,CS,2,open?'#2a8a3a':'#2a3a2a');X.rr(sx+3,sy+2,CS-6,CS-2,2,open?(A.t%20<10?'#3dff8b':'#2acc6a'):'#1a2a1a');if(open&&lo())X.glow(sx+8,sy+8,16,'#3dff8b',.4);}}
  const px=p.x*CS-ox+8,py=p.y*CS-oy+16;if(lo())X.glow(px+face*6,py-14,22,'#fff6c0',.18);A.person(px,py,{c:'#ff9838',cap:'#ffcf3f',s:.5,id:4,st:mvT?A.t*.5:0,d:face});X.disc(px+face*1.5,py-15.5,1,'#ffffff');
  X.vignette(.6);fx.draw();X.bar('','','');X.ot('GEMS '+got+'/'+need,6,5,got>=need?'#3dff8b':'#2fd6c3',1);T('CAVE '+lvl+'/5',96,5,'#fff3d6',1);const ts=Math.ceil(time/60);X.ot(ts,W-6,5,ts<20?'#ff4f6d':'#fff3d6',1,'r');X.meter(150,6,80,5,got/need,'#2fd6c3');};
 return g;}});

/* ---- GOLD DIGGER (Lode Runner-style) ---- */
const LR=['                    ','  $     H    $      ','#####   H  ######## ','        H         H ','   $    H   $     H ','  ######H########-H-','        H         H ','  $     H    $    H ','#########H##########','         H          ','  $  E   H    $  E  ','####################'];
A.add({id:'golddigger',name:'GOLD DIGGER',cat:'CLASSICS',how:'ARROWS RUN AND CLIMB. A DIGS LEFT, B DIGS RIGHT. TRAP GUARDS IN HOLES. GRAB ALL GOLD.',make(){
 const g={over:null,score:0},GW=20,GH=12,CS=16,OY=48,fx=X.fx();let m,p,guards,holes=[],gold,mvT=0,lives=3,face=1,inv=0;
 const load=()=>{m=LR.map(r=>r.padEnd(GW).split(''));guards=[];m.forEach((r,y)=>r.forEach((c,x)=>{if(c==='E'){guards.push({x,y,mv:0,stuck:0,f:1});r[x]=' ';}}));p={x:1,y:1};gold=m.flat().filter(c=>c==='$').length;holes=[];};load();
 const at=(x,y)=>x<0||x>=GW||y<0||y>=GH?'#':m[y][x];const solid=(x,y)=>{const c=at(x,y);return c==='#'&&!holes.some(h=>h.x===x&&h.y===y);};const standable=(x,y)=>solid(x,y+1)||at(x,y+1)==='H'||at(x,y)==='H'||at(x,y)==='-'||guards.some(gd=>gd.stuck&&gd.x===x&&gd.y===y+1);
 const step=(e,dx,dy)=>{const nx=e.x+dx,ny=e.y+dy;if(solid(nx,ny))return false;if(dy<0&&at(e.x,e.y)!=='H')return false;if(dx)e.f=dx;e.x=nx;e.y=ny;return true;};
 const sxy=(x,y)=>[x*CS+8,OY+y*CS-40+8];
 const dig=(x,y)=>{holes.push({x,y,t:300});S('hit');const[a,b]=sxy(x,y);fx.debris(a,b-4,'#c0603a',8,1.8);};
 g.update=()=>{if(inv)inv--;holes.forEach(h=>h.t--);holes=holes.filter(h=>{if(h.t<=0){if(p.x===h.x&&p.y===h.y){die();}guards.forEach(gd=>{if(gd.x===h.x&&gd.y===h.y){const[a,b]=sxy(gd.x,gd.y);fx.spark(a,b,'#ff4f6d',8,2);gd.x=1+ri(18);gd.y=1;gd.stuck=0;g.score+=75;A.burst(a,b,K.r,6);}});return false;}return true;});
  if(mvT>0)mvT--;else{const k=A.in(0),h=A.hit(0);if(!standable(p.x,p.y)){p.y++;mvT=3;}else{if(h.a&&solid(p.x-1,p.y+1)&&at(p.x-1,p.y)===' '){dig(p.x-1,p.y+1);face=-1;}else if(h.b&&solid(p.x+1,p.y+1)&&at(p.x+1,p.y)===' '){dig(p.x+1,p.y+1);face=1;}else if(k.l){step(p,-1,0);face=-1;mvT=5;}else if(k.r){step(p,1,0);face=1;mvT=5;}else if(k.u&&at(p.x,p.y)==='H')step(p,0,-1),mvT=5;else if(k.d&&(at(p.x,p.y+1)==='H'||!solid(p.x,p.y+1)))step(p,0,1),mvT=5;}
   if(at(p.x,p.y)==='$'){m[p.y][p.x]=' ';gold--;g.score+=100;S('coin');const[a,b]=sxy(p.x,p.y);A.burst(a,b,K.y,8);fx.spark(a,b,'#fff6a0',8,2);if(gold===0){fx.flash('#ffcf3f',8);for(let y=0;y<GH;y++)if(m[y][9]===' '||m[y][9]==='#')m[y][9]='H';}}if(gold===0&&p.y===0){g.score+=1000;S('win');A.confetti();g.over='ALL GOLD ESCAPED! WIN';}}
  for(const gd of guards){if(gd.stuck){if(--gd.stuck===0)gd.y--;continue;}if(++gd.mv<14)continue;gd.mv=0;if(holes.some(h=>h.x===gd.x&&h.y===gd.y)){gd.stuck=180;continue;}if(!standable(gd.x,gd.y)){gd.y++;continue;}if(gd.y>p.y&&at(gd.x,gd.y)==='H')step(gd,0,-1);else if(gd.y<p.y&&(at(gd.x,gd.y+1)==='H'||!solid(gd.x,gd.y+1)))step(gd,0,1);else step(gd,Math.sign(p.x-gd.x)||1,0);if(gd.x===p.x&&gd.y===p.y)die();}};
 const die=()=>{lives--;S('boom');A.shake=6;fx.flash('#ff2040',8);if(lives<=0){g.over='CAUGHT';return;}const s=g.score;load();g.score=s;inv=60;};
 g.draw=()=>{X.cache('gd_bg',()=>{X.sky(['#0c0a24','#141038','#1a1440']);X.stars(50,9,0,0,200,.6);X.glow(280,24,30,'#fff6c0',.3);X.disc(280,24,8,'#fff6d8');X.skyline(205,'#0a0818',0,4,'rgba(255,207,63,.4)');});const c=A.c;
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const ch=m[y][x],sx=x*CS,sy=OY+y*CS-40;const hole=holes.find(h=>h.x===x&&h.y===y);if(ch==='#'){if(!hole){X.vg(sx,sy,CS,CS,['#c06040','#8a3a24']);c.fillStyle='rgba(60,20,10,.6)';c.fillRect(sx,sy+7,CS,1);c.fillRect(sx+((y%2)?3:11),sy,1,7);c.fillRect(sx+((y%2)?11:3),sy+8,1,8);c.fillStyle='rgba(255,200,160,.18)';c.fillRect(sx,sy,CS,1);}else{const f=hole.t<40?1-hole.t/40:0;X.rr(sx,sy,CS,CS,1,'#0a0606');if(f>0)X.vg(sx,sy+CS*(1-f),CS,CS*f,['#c06040','#8a3a24']);}}
   if(ch==='H'){X.rr(sx+2,sy,2,CS,1,'#d8d8e8');X.rr(sx+12,sy,2,CS,1,'#d8d8e8');c.fillStyle='#a8a8b8';for(let k=2;k<CS;k+=5)c.fillRect(sx+2,sy+k,12,1.4);}if(ch==='-'){X.rr(sx,sy+2,CS,2,1,'#d8d8e8');}if(ch==='$'){if(lo())X.glow(sx+8,sy+11,10,'#ffcf3f',.3);X.rr(sx+2,sy+10,12,5,1,X.lg(0,sy+10,0,sy+15,['#fff3a0','#e0a020']));X.rr(sx+4,sy+6,8,5,1,X.lg(0,sy+6,0,sy+11,['#fff8c0','#f0b830']));}}
  guards.forEach(gd=>{const[a,b]=sxy(gd.x,gd.y);if(gd.stuck&&A.t%10<5)X.glow(a,b,10,'#ff4f6d',.4);A.person(a,b+8,{c:'#e8343c',pants:'#3a1a1a',cap:'#1a1a1a',s:.5,id:3,st:A.t*.2,d:gd.f});});
  if(inv%8<5){const[a,b]=sxy(p.x,p.y);const climb=at(p.x,p.y)==='H';A.person(a,b+8,{c:'#2fd6c3',s:.5,id:1,st:mvT?A.t*.4:0,d:face,arm1:climb?-2.8:undefined,arm2:climb?2.8:undefined});}
  fx.draw();X.ot('GOLD LEFT '+gold,6,202,'#ffcf3f',1);for(let i=0;i<3;i++)X.heart(W-34+i*12,205,.85,i<lives?'#ff4f6d':'rgba(255,255,255,.2)');if(gold===0)X.ot('LADDER UP APPEARED - CLIMB TO THE TOP',160,212,'#3dff8b',1,'c');};
 return g;}});

/* ---- BOMB CATCHER (Kaboom-style) ---- */
A.add({id:'bombcatch',name:'BOMB CATCHER',cat:'CLASSICS',how:'LEFT/RIGHT MOVE THE BUCKETS. CATCH EVERY BOMB THE BOMBER DROPS. EACH MISS COSTS A BUCKET.',make(){
 const g={over:null,score:0},fx=X.fx();let x=160,bx=160,bv=2,bombs=[],buckets=3,t=0,wave=1,dropped=0,spl=[0,0,0],ws=0,booms=[],emb=[];
 g.update=()=>{t++;if(ws)ws--;booms.forEach(b=>b.t--);booms=booms.filter(b=>b.t>0);emb.forEach(e=>{e.x+=e.vx;e.y+=e.vy;e.vy+=.05;e.t--;});emb=emb.filter(e=>e.t>0);if(A.gfx!=='off')bombs.forEach(b=>{if(Math.random()<.5)emb.push({x:b.x+Math.cos(b.a)*2,y:b.y-10,vx:(Math.random()-.5)*.8,vy:-.4-Math.random()*.6,t:10});});spl=spl.map(v=>v?v-1:0);x=cl(x+ax(A.in(0))*5.5,20,W-20);if(A.mouse.t>0)x=cl(A.mouse.x,20,W-20);bx+=bv;if(bx<30||bx>W-30||Math.random()<.02+wave*.004)bv=-bv*(1+rnd(.1));bv=cl(bv,-2-wave*.6,2+wave*.6);
  if(t%Math.max(10,34-wave*3)===0){bombs.push({x:bx,y:44,v:1.2+wave*.25,a:rnd(6)});dropped++;if(dropped>=20+wave*5){wave++;dropped=0;ws=60;S('win');}}
  for(const b of bombs){b.y+=b.v;b.a+=.1;for(let k=0;k<buckets;k++){const by=184+k*11;if(Math.abs(b.y-by)<5&&Math.abs(b.x-x)<18){b.caught=1;g.score+=wave;spl[k]=10;S('coin');A.burst(b.x,by,K.c,4);fx.spark(b.x,by-2,'#bfe8ff',8,2);fx.ring(b.x,by-3,'#bfe8ff',14,10);break;}}if(b.y>H&&!b.caught){buckets--;S('boom');A.shake=9;fx.flash('#ff9838',6);bombs.forEach(q=>{q.caught=1;booms.push({x:q.x,y:Math.min(q.y,H-24),t:22});fx.spark(q.x,Math.min(q.y,H-24),'#ff9838',10,3);fx.debris(q.x,Math.min(q.y,H-24),'#2a2a2a',5,2);});if(buckets<=0){g.over='OUT OF BUCKETS';return;}break;}}bombs=bombs.filter(b=>!b.caught&&b.y<H+10);};
 g.draw=()=>{X.cache('bc_bg',()=>{X.sky(['#0e2a4a','#1a4a6a','#2a6a8a']);X.stars(30,5,0,0,120,.5);X.skyline(220,'#0e2238',0,7,'rgba(255,207,63,.5)');X.vg(0,0,W,42,['#6a3a2a','#4a2418']);const c=A.c;for(let y=0;y<42;y+=7)for(let x=(y/7%2)*7-7;x<W;x+=14){c.fillStyle='rgba(0,0,0,.3)';c.fillRect(x,y+6,14,1);c.fillRect(x+13,y,1,7);}X.rr(0,38,W,5,0,'#8a8a98');c.fillStyle='rgba(255,255,255,.35)';c.fillRect(0,38,W,1);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(0,43,W,2);X.glow(60,40,40,'#ffd080',.15);X.glow(260,40,40,'#ffd080',.15);X.vg(0,222,W,18,['#2a3440','#141a22']);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(0,222,W,1);for(let i=0;i<8;i++){c.fillStyle='#3a4450';c.fillRect(14+i*42,214,10,8);c.fillStyle='#222830';c.fillRect(13+i*42,212,12,2);}X.vignette(.35);});
  const c=A.c;A.person(bx,40,{c:'#2a2a2a',pants:'#1a1a1a',cap:'#111111',s:.9,id:0,st:A.t*.3,arm1:-2.6,arm2:t%Math.max(10,34-wave*3)<6?-2.8:-.8});X.rr(bx-4,9,8,4,1,'#000');c.fillStyle='#fff';c.fillRect(bx-3,10,2,1.5);c.fillRect(bx+1,10,2,1.5);
  emb.forEach(e=>{c.globalAlpha=e.t/10;c.fillStyle=e.t>5?'#fff6a0':'#ff9838';c.fillRect(e.x,e.y,1.2,1.2);});c.globalAlpha=1;bombs.forEach(b=>{const fl=A.t%6<3;if(b.y>150&&A.gfx!=='off')X.glow(b.x,b.y,12,'#ff4030',.25+.2*Math.sin(A.t*.5));X.shadow(b.x,b.y+7,4,1,.25);X.orb(b.x,b.y,5.5,'#2a2a34');c.fillStyle='#8a8a9a';c.fillRect(b.x-1.5,b.y-7,3,2);X.stroke([[b.x,b.y-7],[b.x+Math.cos(b.a)*2,b.y-10]],'#c8a060',1);X.glow(b.x+Math.cos(b.a)*2,b.y-10,4,'#ffcf3f',fl?1:.6);});
  booms.forEach(b=>{const f=b.t/22,r=6+(1-f)*22;X.glow(b.x,b.y,r*1.8,'#ff8a30',.7*f);X.disc(b.x,b.y,r*.6,X.rgba('#ffcf3f',.85*f));X.disc(b.x,b.y,r*.3,X.rgba('#ffffff',.9*f));});for(let k=0;k<buckets;k++){const by=184+k*11,s=spl[k]/10;X.poly([[x-17,by-4],[x+17,by-4],[x+13,by+6],[x-13,by+6]],X.lg(x-17,0,x+17,0,['#5aaaf0','#2a7ad0','#1a5aa8']));X.ell(x,by-4,17,2.6,'#1a4a8a');X.ell(x,by-3.5+Math.sin(A.t*.3+k)*.3,15,1.8,X.lg(0,by-5,0,by-2,['#8ad8ff','#4aa8e8']));A.c.fillStyle='rgba(255,255,255,.35)';A.c.fillRect(x-12,by-2,2,7);X.rr(x-17,by-5,34,1.5,1,'#c8e8ff');if(s>0)for(let i=0;i<5;i++)X.disc(x-10+i*5,by-6-s*6*Math.sin(i+1),1.4,'#bfe8ff');}
  fx.draw();X.panel(4,47,74,22,'#ffcf3f');X.ot('SCORE '+g.score,8,51,'#ffcf3f',1);X.meter(8,61,66,4,dropped/(20+wave*5),'#2fd6c3');X.panel(W-62,47,58,22,'#2fd6c3');X.ot('WAVE '+wave,W-8,51,'#fff3d6',1,'r');for(let k=0;k<3;k++)X.rr(W-56+k*16,60,13,5,2,k<buckets?'#4aa8e8':'rgba(255,255,255,.12)');if(ws){const a=Math.min(1,ws/15);c.globalAlpha=a;X.rr(90,96,140,32,8,'rgba(8,10,30,.75)');X.rrs(90.5,96.5,139,31,8,'#2fd6c3',1.5);X.ot('WAVE '+wave,160,104,'#fff3d6',3,'c');c.globalAlpha=1;}};
 return g;}});
})();
