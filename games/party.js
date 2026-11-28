(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0),human=p=>A.two?p:0;
const PC=['#2fd6c3','#ff4f9a'];
const tag=(txt,col,y)=>{const w=txt.length*4+12;X.panel(160-w/2,y-3,w,11,col);T(txt,160,y,col,1,'c');};
const powerBar=(x,y,f)=>{X.panel(x-3,y-3,16,106,'#ffffff');X.rr(x,y,10,100,4,'rgba(0,0,0,.4)');const h=f*96;X.rr(x+1,y+98-h,8,h,3,X.lg(0,y+98,0,y,['#3ddc84','#ffcf3f','#ff4f6d']));};

/* ---- POOL SHARK ---- */
A.add({id:'pool',name:'POOL SHARK',cat:'PARTY',vs:1,how:'LEFT/RIGHT AIM. HOLD A, RELEASE TO SHOOT. POT YOUR 3 BALLS THEN THE BLACK.',make(){
 const g={over:null,score:0},fx=X.fx(),RED='#e03040',YEL='#ffc020',BLK='#1a1a1a';let balls=[],p=0,ang=0,pow=0,chg=false,moving=false,potted=[[],[]],msg='',mt=0,think=0,aiPlan=null,strike=0;
 const cue=()=>balls.find(b=>b.id===0);
 const setup=()=>{balls=[{id:0,x:80,y:120,vx:0,vy:0,c:'#f8f4ec'}];const cols=[RED,YEL,RED,BLK,YEL,RED,YEL];let n=1;for(let r=0;r<3;r++)for(let j=0;j<=r;j++){balls.push({id:n,x:210+r*12,y:120+(j-r/2)*13,vx:0,vy:0,c:cols[n-1],t:cols[n-1]===RED?0:cols[n-1]===YEL?1:2});n++;}};setup();
 const POCK=[[14,24],[160,20],[306,24],[14,216],[160,220],[306,216]];
 g.update=()=>{if(mt>0)mt--;if(strike)strike--;if(moving){let any=false;for(const b of balls){b.x+=b.vx;b.y+=b.vy;b.vx*=.985;b.vy*=.985;if(Math.hypot(b.vx,b.vy)<.05){b.vx=b.vy=0;}else any=true;if(b.x<20){b.x=20;b.vx=Math.abs(b.vx);}if(b.x>W-20){b.x=W-20;b.vx=-Math.abs(b.vx);}if(b.y<28){b.y=28;b.vy=Math.abs(b.vy);}if(b.y>H-28){b.y=H-28;b.vy=-Math.abs(b.vy);}}
   for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){const a=balls[i],b=balls[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<12&&d>0){const nx=dx/d,ny=dy/d,rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){a.vx+=rv*nx;a.vy+=rv*ny;b.vx-=rv*nx;b.vy-=rv*ny;S('hit');if(rv<-1.5)fx.spark((a.x+b.x)/2,(a.y+b.y)/2,'#ffffff',3,1.2);}const o=(12-d)/2;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;}}
   for(const b of balls.slice()){const pk=POCK.find(q=>Math.hypot(q[0]-b.x,q[1]-b.y)<11);if(pk){balls.splice(balls.indexOf(b),1);S('score');fx.ring(pk[0],pk[1],'#ffffff',16,12);fx.spark(pk[0],pk[1],b.c==='#1a1a1a'?'#888':b.c,10,2);if(b.id===0){balls.push({id:0,x:80,y:120,vx:0,vy:0,c:'#f8f4ec'});msg='SCRATCH';mt=60;}else if(b.t===2){const mine=potted[p].length>=3;g.over=mine?A.win(p):A.win(1-p);return;}else{const own=b.t===p;potted[own?p:1-p].push(b);if(own){msg='POTTED!';g.again=true;}else msg='WRONG BALL';mt=60;}}}
   if(!any){moving=false;if(!g.again)p=1-p;g.again=false;think=0;aiPlan=null;}return;}
  const c=cue();if(!c)return;
  if(A.cpu&&p===1){if(++think<40)return;if(!aiPlan){const tg=balls.filter(b=>b.t===1).concat(potted[1].length>=3?balls.filter(b=>b.t===2):[])[0]||balls.find(b=>b.id!==0);let best=null,bs=1e9;for(const q of POCK){const dx=q[0]-tg.x,dy=q[1]-tg.y,d=Math.hypot(dx,dy),gx=tg.x-dx/d*12,gy=tg.y-dy/d*12,a=Math.atan2(gy-c.y,gx-c.x);const sc=d+Math.abs(Math.atan2(dy,dx)-a)*80;if(sc<bs){bs=sc;best={a:a+(rnd(.1)-.05)*(2-A.ai*1.5),pw:.55+rnd(.25)};}}aiPlan=best;}
   ang+=(aiPlan.a-ang)*.1;if(Math.abs(aiPlan.a-ang)<.01&&think>70){c.vx=Math.cos(aiPlan.a)*(2+aiPlan.pw*7);c.vy=Math.sin(aiPlan.a)*(2+aiPlan.pw*7);moving=true;strike=8;S('shoot');}return;}
  const k=A.in(human(p));ang+=ax(k)*(k.b?.008:.03);if(k.a){chg=true;pow=.5+.5*Math.sin(A.t*.08-1.57);}else if(chg){chg=false;c.vx=Math.cos(ang)*(2+pow*7);c.vy=Math.sin(ang)*(2+pow*7);moving=true;strike=8;S('shoot');fx.spark(c.x,c.y,'#ffffff',4,1.5);}};
 const bg=()=>{const c=A.c;X.sky(['#1a120a','#0a0604']);X.shadow(160,H-4,156,8,.6);X.rr(4,10,W-8,H-20,10,X.lg(0,10,0,H-10,['#b86a30','#7a4018','#4a2408']));
  c.fillStyle='rgba(0,0,0,.14)';for(let y=12;y<H-12;y+=3)c.fillRect(6,y,W-12,1);c.fillStyle='rgba(255,210,150,.06)';for(let i=0;i<40;i++)c.fillRect(8+(i*53)%(W-20),12+(i*29)%(H-26),18,1);
  c.fillStyle='rgba(255,230,190,.25)';c.fillRect(12,12,W-24,1.5);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(12,H-13,W-24,2);
  X.rr(12,20,W-24,H-40,4,'#0a4a24');X.rr(14,22,W-28,H-44,3,'#0e5a2e');
  X.rr(17,25,W-34,H-50,3,X.rg(160,110,10,160,120,175,['#36c06c','#22974e','#14683a']));
  c.fillStyle='rgba(255,255,255,.03)';for(let y=26;y<H-26;y+=2)c.fillRect(18,y,W-36,1);for(let i=0;i<300;i++){c.fillStyle=i%2?'rgba(255,255,255,.04)':'rgba(0,0,0,.06)';c.fillRect(18+(i*73)%(W-36),26+(i*37)%(H-52),1,1);}
  X.glow(110,110,100,'#fff6d0',.16);X.glow(210,110,100,'#fff6d0',.16);c.fillStyle=X.lg(0,25,0,33,['rgba(0,0,0,.35)','rgba(0,0,0,0)']);c.fillRect(17,25,W-34,8);c.fillStyle=X.lg(17,0,25,0,['rgba(0,0,0,.3)','rgba(0,0,0,0)']);c.fillRect(17,25,8,H-50);
  for(const x of[60,110,210,260])for(const y of[15,H-15])X.poly([[x,y-2],[x+1.6,y],[x,y+2],[x-1.6,y]],'#f4ecd8');for(const y of[70,120,170])for(const x of[8,W-8])X.poly([[x,y-2],[x+1.6,y],[x,y+2],[x-1.6,y]],'#f4ecd8');
  c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=1;c.beginPath();c.moveTo(80,25);c.lineTo(80,H-25);c.stroke();X.disc(80,120,1,'rgba(255,255,255,.4)');X.disc(240,120,1,'rgba(255,255,255,.4)');
  POCK.forEach(q=>{X.disc(q[0],q[1],11.5,'#1a1008');X.disc(q[0],q[1],10.2,X.lg(0,q[1]-10,0,q[1]+10,['#8a6a3a','#3a2a14']));X.disc(q[0],q[1],8.5,X.rg(q[0],q[1],1,q[0],q[1],8.5,['#000000','#0a0a0a','#2a2a2a']));c.fillStyle='rgba(255,240,200,.25)';c.fillRect(q[0]-4,q[1]-9.5,8,1);});X.vignette(.35);};
 g.draw=()=>{X.cache('pool_bg2',bg);const c=A.c;
  balls.forEach(b=>{X.shadow(b.x+1.5,b.y+2.5,6,4.5,.35);X.orb(b.x,b.y,6,b.c);if(b.id&&b.t!==2)X.disc(b.x,b.y,2.2,'#ffffff');if(b.t===2){X.disc(b.x,b.y,2.2,'#ffffff');T('8',b.x+.5,b.y-1.5,'#111',.6,'c',1);}});
  const cb=cue();if(cb&&!moving){let x=cb.x,y=cb.y,hit=null;for(let i=1;i<60&&!hit;i++){x=cb.x+Math.cos(ang)*i*4;y=cb.y+Math.sin(ang)*i*4;if(x<20||x>W-20||y<28||y>H-28)break;hit=balls.find(b=>b.id!==0&&Math.hypot(b.x-x,b.y-y)<12);if(i%2===0&&!hit)X.disc(x,y,.8,'rgba(255,255,255,.7)');}if(hit){A.ring(x,y,6,'rgba(255,255,255,.6)');}
   const back=8+(chg?pow*30:0);c.save();c.translate(cb.x,cb.y);c.rotate(ang);X.shadow(-back-55,5,50,2.5,.25);c.fillStyle=X.lg(0,-2,0,2,['#f0d090','#b07830','#6a4010']);c.beginPath();c.moveTo(-back,-1.2);c.lineTo(-back-110,-2.6);c.lineTo(-back-110,2.6);c.lineTo(-back,1.2);c.closePath();c.fill();c.fillStyle='#2a2a2a';c.fillRect(-back-110,-2.6,30,5.2);c.fillStyle='#4dabff';c.fillRect(-back-1.5,-1.2,2,2.4);c.restore();if(chg)powerBar(296,70,pow);}
  fx.draw();X.bar();T(A.nm(0),6,6,K.c,1);for(let i=0;i<3;i++)X.orb(28+i*10,8,3.6,i<potted[0].length?RED:'rgba(255,255,255,.12)');T(A.nm(1),W-6,6,K.p,1,'r');for(let i=0;i<3;i++)X.orb(W-30-i*10,8,3.6,i<potted[1].length?YEL:'rgba(255,255,255,.12)');T('RED',60,6,RED,1);T('YELLOW',W-62,6,YEL,1,'r');tag(A.nm(p)+(potted[p].length>=3?' ON BLACK':' TO SHOOT'),PC[p],226);if(mt>0)X.ot(msg,160,110,K.y,2,'c');};
 return g;}});

/* ---- SHUFFLEBOARD ---- */
A.add({id:'shuffle',name:'SHUFFLEBOARD',cat:'PARTY',vs:1,how:'LEFT/RIGHT AIM. A LOCKS POWER. 4 PUCKS EACH, HIGHEST ZONE SCORES.',make(){
 const g={over:null,score:0},fx=X.fx(),lo=()=>A.gfx!=='off';let pucks=[],p=0,n=0,live=null,t=0,aim=0,ph=0,sc=[0,0],rnd_=1,msg='',mt=0;
 g.update=()=>{t++;if(mt>0)mt--;if(live){live.y-=live.vy;live.x+=live.vx;live.vy*=.985;live.vx*=.985;for(const q of pucks){const dx=q.x-live.x,dy=q.y-live.y,d=Math.hypot(dx,dy);if(d<18&&d>0){const nx=dx/d,ny=dy/d,rv=(-live.vy)*ny+live.vx*nx;if(rv>0){q.vx=(q.vx||0)+rv*nx;q.vy=(q.vy||0)+rv*ny;live.vx-=rv*nx;live.vy+=rv*ny;S('hit');A.shake=2;fx.spark((q.x+live.x)/2,(q.y+live.y)/2,'#ffffff',8,2.2);fx.ring((q.x+live.x)/2,(q.y+live.y)/2,'#ffffff',14,10);}}}pucks.forEach(q=>{q.x+=q.vx||0;q.y+=q.vy||0;q.vx=(q.vx||0)*.97;q.vy=(q.vy||0)*.97;});
   if(Math.abs(live.vy)+Math.abs(live.vx)<.05){if(live.y>20&&live.x>40&&live.x<W-40)pucks.push(live);else fx.pop(live.x,Math.max(30,live.y),'OFF!',K.r);live=null;n++;p=1-p;ph=0;t=0;pucks=pucks.filter(q=>q.y>20);
    if(n>=8){const zone=q=>q.y<60?3:q.y<100?2:q.y<140?1:0;const s=[0,0];pucks.forEach(q=>s[q.o]+=zone(q));sc[0]+=s[0];sc[1]+=s[1];msg=A.nm(0)+' +'+s[0]+'   '+A.nm(1)+' +'+s[1];mt=90;pucks=[];n=0;rnd_++;S('score');if(rnd_>3)g.over=sc[0]===sc[1]?'DRAW!':A.win(sc[0]>sc[1]?0:1);}}return;}
  const cpu=A.cpu&&p===1,h=A.hit(human(p)),k=A.in(human(p));if(ph===0){if(cpu){if(t>40){aim=(rnd(.3)-.15)*(2-A.ai);ph=1;t=0;}}else{aim=cl(aim+ax(k)*.02,-.5,.5);if(h.a){ph=1;t=0;}}}
  else{const pw=.5+.5*Math.sin(t*.07);if(cpu?t>25+rnd(20):h.a){const P=cpu?.55+rnd(.2)*(2-A.ai):pw;live={x:160+Math.sin(aim)*40,y:225,vy:2+P*3.5,vx:Math.sin(aim)*(2+P*2),o:p};S('shoot');}}};
 const bg=()=>{X.vg(0,0,W,H,['#2a1830','#1a0e14','#0e0806']);const c=A.c;X.wood(0,150,34,90,'#2a160c',true);X.wood(286,150,34,90,'#2a160c',true);for(const lx of[16,304]){X.glow(lx,30,40,'#ffcf3f',.18);X.rr(lx-8,18,16,6,3,'#3a3a44');X.disc(lx,26,3,'#fff0c0');}c.fillStyle='rgba(255,255,255,.04)';for(let y=10;y<150;y+=22)c.fillRect(0,y,34,1),c.fillRect(286,y,34,1);X.shadow(160,H-6,140,10,.6);X.rr(30,14,260,H-16,8,X.lg(30,0,290,0,['#2a1408','#6a3a18','#8a5428','#6a3a18','#2a1408']));X.rr(36,18,248,H-26,4,'#1a0c04');X.rr(40,20,240,H-30,3,X.lg(0,20,0,H,['#f0d098','#dcae6c','#c48a4a']));c.fillStyle='rgba(120,70,20,.1)';for(let x=44;x<280;x+=9)c.fillRect(x,20,2,H-30);c.fillStyle='rgba(255,255,255,.08)';for(let x=48;x<280;x+=23)c.fillRect(x,20,1,H-30);
  [[20,60,3,'#ff4f6d'],[60,100,2,'#ffcf3f'],[100,140,1,'#4dabff']].forEach(z=>{c.fillStyle=X.rgba(z[3],.3);c.fillRect(40,z[0],240,z[1]-z[0]);X.vg(40,z[0],240,8,[X.rgba(z[3],.25),X.rgba(z[3],0)]);c.fillStyle=X.lt(z[3],.8);c.fillRect(40,z[1]-1.5,240,3);c.fillStyle='rgba(255,255,255,.5)';c.fillRect(40,z[1]-1.5,240,.8);X.ot(z[2],160,(z[0]+z[1])/2-7,X.lt(z[3],.9),3,'c');T(z[2],70,(z[0]+z[1])/2-3,X.rgba(z[3],.6),1,'c');T(z[2],250,(z[0]+z[1])/2-3,X.rgba(z[3],.6),1,'c');});c.fillStyle='#d02a3a';c.fillRect(40,20,240,3);c.fillStyle='rgba(40,20,10,.35)';c.fillRect(40,196,240,1.5);for(let x=44;x<280;x+=10)c.fillRect(x,199,5,1);X.vg(40,20,240,40,['rgba(255,255,255,.18)','rgba(255,255,255,0)']);X.hg(40,20,14,H-30,['rgba(0,0,0,.25)','rgba(0,0,0,0)']);X.hg(266,20,14,H-30,['rgba(0,0,0,0)','rgba(0,0,0,.25)']);X.vignette(.35);};
 const puck=(x,y,o)=>{X.shadow(x+2,y+3.5,9.5,6,.4);X.disc(x,y+2,9,'#5a5a68');X.disc(x,y,9,X.rg(x-3,y-4,1,x,y,9,['#ffffff','#c8ccd8','#7a7e8a']));X.disc(x,y,6,X.rg(x-1.5,y-2.5,0,x,y,6,[X.lt(PC[o],1.5),PC[o],X.lt(PC[o],.55)]));X.ell(x-2.5,y-3,2.6,1.4,'rgba(255,255,255,.7)',-.5);};
 g.draw=()=>{X.cache('shuffle_bg',bg);pucks.forEach(q=>puck(q.x,q.y,q.o));if(live){const v=Math.hypot(live.vx,live.vy);if(v>.4){A.c.globalAlpha=Math.min(.5,v*.12);X.stroke([[live.x,live.y],[live.x-live.vx*6,live.y+live.vy*6]],PC[live.o],10);A.c.globalAlpha=1;if(A.t%3===0)fx.spark(live.x,live.y+8,'rgba(255,240,210,.8)',1,.6);}if(lo())X.glow(live.x,live.y,16,PC[live.o],.25);puck(live.x,live.y,live.o);}
  if(!live){const sx=160+Math.sin(aim)*40;A.c.globalAlpha=.8;for(let i=1;i<10;i++)X.disc(sx+Math.sin(aim)*i*12,225-i*12*Math.cos(aim),1.6-i*.08,K.y);A.c.globalAlpha=1;puck(sx,225,p);if(ph===1)powerBar(12,60,.5+.5*Math.sin(t*.07));}
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);T('ROUND '+Math.min(rnd_,3)+'/3  PUCK '+(n+1)+'/8',160,6,K.w,1,'c');tag(A.nm(p)+' THROWS',PC[p],226);if(mt>0)X.ot(msg,160,180,K.y,1,'c');};
 return g;}});

/* ---- DODGEBALL ---- */
A.add({id:'dodgeball',name:'DODGEBALL',cat:'PARTY',vs:1,how:'MOVE ON YOUR HALF. A THROWS AT YOUR RIVAL. 3 HITS WINS.',make(){
 const g={over:null,score:0},fx=X.fx();let pl,balls=[],sc=[0,0],wait=40,hitF=[0,0];const reset=()=>{pl=[{x:70,y:120,fx:1,fy:0,cd:0,has:true,th:0},{x:250,y:120,fx:-1,fy:0,cd:0,has:true,th:0}];balls=[];wait=40;};reset();
 g.update=()=>{hitF=hitF.map(v=>v?v-1:0);pl.forEach(q=>{if(q.th)q.th--;});if(wait>0){wait--;return;}if(A.cpu){const q=pl[1],o=pl[0],inc=balls.find(b=>b.o===0&&b.vx>0&&Math.abs(b.y-q.y)<20),loose=balls.find(b=>b.loose&&b.x>160);let b={};if(inc){if(!q.dg||q.dgb!==inc){q.dgb=inc;q.dg=q.y>120?-1:1;if(q.y<70)q.dg=1;if(q.y>170)q.dg=-1;}b={u:q.dg<0,d:q.dg>0};}else q.dg=0;if(inc)b.a=false;else if(!q.has&&loose)b={l:q.x>loose.x+3,r:q.x<loose.x-3,u:q.y>loose.y+3,d:q.y<loose.y-3};else if(q.has)b={u:q.y>o.y+4,d:q.y<o.y-4,a:Math.abs(q.y-o.y)<22&&Math.random()<.1+.15*A.ai};else b={u:q.y>124,d:q.y<116};A.bot(b);}
  for(let i=0;i<2;i++){const q=pl[i],k=A.in(i),sp=i&&A.cpu?1.3+1.3*A.ai:2.6;q.mv=!!(ax(k)||ay(k));if(ax(k)||ay(k)){q.fx=ax(k);q.fy=ay(k);}q.x=cl(q.x+ax(k)*sp,i?172:14,i?W-14:148);q.y=cl(q.y+ay(k)*sp,34,H-14);if(q.cd>0)q.cd--;
   if(A.hit(i).a&&q.has&&q.cd===0){q.has=false;q.cd=20;q.th=10;const o=pl[1-i],dx=o.x-q.x,dy=o.y-q.y,d=Math.hypot(dx,dy);balls.push({x:q.x,y:q.y-14,vx:dx/d*5.5,vy:dy/d*5.5+(rnd(1)-.5),o:i,loose:false,tr:[]});S('shoot');}
   for(const b of balls){if(b.loose&&Math.hypot(b.x-q.x,b.y-(q.y-6))<14&&!q.has){q.has=true;b.dead=1;S('blip');}else if(!b.loose&&b.o!==i&&Math.hypot(b.x-q.x,b.y-(q.y-12))<12){b.dead=1;sc[1-i]++;S('boom');hitF[i]=20;fx.spark(q.x,q.y-14,'#ffffff',14,3);fx.ring(q.x,q.y-14,K.r,26);fx.pop(q.x,q.y-40,'OUT!',K.r);if(sc[1-i]>=3){g.over=A.win(1-i);return;}reset();return;}}}
  for(const b of balls){if(!b.loose){b.tr.unshift([b.x,b.y]);if(b.tr.length>6)b.tr.pop();}b.x+=b.vx;b.y+=b.vy;if(!b.loose){b.vx*=.995;}else{b.vx*=.95;b.vy*=.95;b.tr=[];}if(b.x<14||b.x>W-14){b.vx*=-.6;b.x=cl(b.x,14,W-14);b.loose=true;fx.spark(b.x,b.y,'#ffd0c0',4,1.2);}if(b.y<34||b.y>H-14){b.vy*=-.6;b.y=cl(b.y,34,H-14);b.loose=true;}if(!b.loose&&Math.abs(b.vx)<1)b.loose=true;}balls=balls.filter(b=>!b.dead);};
 const bg=()=>{const c=A.c;X.sky(['#3a2450','#1a1028'],30);for(let r=0;r<3;r++){X.vg(0,17+r*4.3,W,4.3,r%2?['#3a2a4a','#2a1e38']:['#4a3658','#322444']);for(let x=2+r*3;x<W;x+=6+((x*7+r)%3)){const hc=['#e8b890','#a87048','#f0d0a8','#6a4028'][(x*3+r)%4],sc=['#2fd6c3','#ff4f9a','#ffcf3f','#7a6aff','#e8e8f0'][(x*5+r*2)%5];c.fillStyle=sc;c.fillRect(x-1.5,18.5+r*4.3,3,2.5);X.disc(x,17.6+r*4.3,1.3,hc);}}c.fillStyle='rgba(0,0,0,.45)';c.fillRect(0,28,W,2);
  X.wood(0,30,W,H-30,'#c8945a',true);for(let x=0;x<W;x+=7){c.fillStyle='rgba('+((x*13)%3?'255,230,180':'90,50,20')+','+(.04+((x*7)%5)*.012).toFixed(3)+')';c.fillRect(x,30,7,H-30);for(let y=30+((x*37)%60);y<H;y+=70){c.fillStyle='rgba(60,30,10,.2)';c.fillRect(x,y,7,.6);}}
  c.fillStyle='#8a5a34';c.fillRect(0,30,10,H-30);c.fillRect(W-10,30,10,H-30);c.fillRect(0,H-10,W,10);X.vg(0,30,W,H-30,['rgba(255,240,200,.14)','rgba(0,0,0,.2)']);
  c.fillStyle='rgba(47,214,195,.13)';c.fillRect(11,31,148,H-42);c.fillStyle='rgba(255,79,154,.13)';c.fillRect(161,31,148,H-42);c.fillStyle='rgba(47,214,195,.12)';c.fillRect(11,31,40,H-42);c.fillStyle='rgba(255,79,154,.12)';c.fillRect(269,31,40,H-42);
  X.disc(160,120,20,'rgba(255,207,63,.18)');
  c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=1.5;c.strokeRect(10,30,W-20,H-40);c.beginPath();c.moveTo(160,30);c.lineTo(160,H-10);c.stroke();c.beginPath();c.arc(160,120,20,0,6.283);c.stroke();c.beginPath();c.arc(160,120,7,0,6.283);c.stroke();c.setLineDash&&c.setLineDash([4,3]);c.beginPath();c.moveTo(51,31);c.lineTo(51,H-11);c.moveTo(269,31);c.lineTo(269,H-11);c.stroke();c.setLineDash&&c.setLineDash([]);
  for(const[x,y]of[[70,40],[250,40],[160,60]]){X.ell(x,y+90,26,60,'rgba(255,250,230,.07)',0);X.ell(x,y+80,12,40,'rgba(255,255,240,.06)',0);}X.glow(160,0,180,'#fff4d0',.1);X.vignette(.38);};
 const rball=(x,y,r)=>{X.orb(x,y,r||5,'#e83a3a');A.c.strokeStyle='rgba(120,10,10,.5)';A.c.lineWidth=.6;A.c.beginPath();A.c.arc(x,y,(r||5)*.7,.3,2.6);A.c.stroke();};
 g.draw=()=>{X.cache('dodge_bg2',bg);
  balls.forEach(b=>{if(!b.loose&&b.tr.length){A.c.globalAlpha=.6;X.stroke([[b.x,b.y]].concat(b.tr),'rgba(255,140,120,.35)',8);A.c.globalAlpha=1;}b.tr.forEach((q,i)=>{A.c.globalAlpha=.3*(1-i/6);X.disc(q[0],q[1],4.5-i*.5,'#ff8080');});A.c.globalAlpha=1;X.shadow(b.x,b.loose?b.y+5:b.y+16,4.5,1.6,b.loose?.4:.25);if(!b.loose)X.glow(b.x,b.y,12,'#ff5040',.35);rball(b.x,b.y);if(!b.loose&&A.gfx!=='off'){X.ell(b.x,b.y+17,3,1,'rgba(255,255,255,.12)');}});
  pl.slice().sort((a,b)=>a.y-b.y).forEach(q=>{const i=pl.indexOf(q);X.ell(q.x,q.y+10,10,3.2,'rgba(0,0,0,.25)');if(q.has){A.c.strokeStyle=X.rgba(PC[i],.55+.25*Math.sin(A.t*.2));A.c.lineWidth=1.2;A.c.beginPath();A.c.ellipse(q.x,q.y+10,11,3.6,0,0,6.283);A.c.stroke();}if(hitF[i]&&hitF[i]%4<2)return;const d=i?-1:1;A.person(q.x,q.y+10,{c:PC[i],pants:'#2a2a3a',st:q.mv?(q.x+q.y)*.3:0,s:.85,id:i*5,d,arm1:q.th?(d>0?-2.4:2.4):undefined,arm2:q.has?(d>0?-1:1):undefined});if(q.has)rball(q.x+d*9,q.y-10,4.5);});
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);for(let i=0;i<3;i++){X.heart(118+i*10,8,.8,i<3-sc[1]?'#2fd6c3':'rgba(255,255,255,.15)');X.heart(202-i*10,8,.8,i<3-sc[0]?'#ff4f9a':'rgba(255,255,255,.15)');}if(wait>0){X.panel(124,54,72,20,K.y);X.ot('READY',160,60,K.y,2,'c');}};
 return g;}});

/* ---- BALLOON BLITZ ---- */
A.add({id:'balloons',name:'BALLOON BLITZ',cat:'PARTY',vs:1,tags:'balloon pump mash race party',how:'PUMP A TO A STEADY BEAT FOR BIG PUFFS. MASHING POPS IT. FIRST TO 3 ROUNDS.',make(){
 // pump duel: timing beats mashing. each round has a twist; a pop empties your balloon and stuns you
 const g={over:null,score:0},fx=X.fx(),MODS=[['FIRST BALLOON',''],['LEAKY VALVES','AIR SLOWLY ESCAPES'],['HOT DAY','HEAT RISES FASTER'],['GOLDEN BEAT','ON THE BEAT = DOUBLE'],['FINAL ROUND','EVERYTHING AT ONCE']];
 let s=[0,0],heat=[0,0],t=-120,pop=[0,0],pump=[0,0],last=[-99,-99],beat=[0,0],wins=[0,0],round=0,end=0,cpuNext=20,conf=[],perf=[0,0];
 const mod=()=>round>=4?4:round;
 const newRound=()=>{s=[0,0];heat=[0,0];pop=[0,0];last=[-99,-99];beat=[0,0];perf=[0,0];t=-110;end=0;cpuNext=20;};
 const press=i=>{const gap=t-last[i];last[i]=t;pump[i]=6;const m=mod();let air=1,ht=.07*(m===2||m===4?1.35:1);
  if(gap>=11&&gap<=20){beat[i]++;air=beat[i]>=3?2.4:1.8;ht*=.35;perf[i]=14;if(m===3||m===4)air*=1.6;if(beat[i]%4===0)fx.pop(90+i*140,96,'ON THE BEAT!',K.y);}
  else{beat[i]=0;if(gap<11)ht*=1.6;}
  s[i]+=air;heat[i]+=ht;
  if(heat[i]>1){pop[i]=70;S('boom');A.shake=5;const x=90+i*140,r=10+s[i]*.5;fx.debris(x,150-r,PC[i],18,3.5);fx.ring(x,150-r,'#ffffff',r*2,16);fx.flash('#ffffff',6);fx.pop(x,90,'POP!','#ff6a6a');}else S('blip');};
 g._s=()=>({s,heat,wins,round,t,beat,pop});
 g.update=()=>{t++;pump=pump.map(v=>v?v-1:0);perf=perf.map(v=>v?v-1:0);
  conf.forEach(q=>{q.x+=q.vx;q.y+=q.vy;q.vy+=.08;q.a+=q.va;});conf=conf.filter(q=>q.y<H+10);
  if(end){end--;if(!end){if(wins[0]>=3||wins[1]>=3){g.over=A.cpu||A.two?A.win(wins[0]>=3?0:1):'DONE';return;}round++;newRound();}return;}
  if(t<0)return;
  for(let i=0;i<2;i++){
   if(pop[i]>0){pop[i]--;if(pop[i]===0){s[i]=0;heat[i]=0;beat[i]=0;}continue;}
   if(A.cpu&&i===1){if(t>=cpuNext){const sloppy=1-A.ai;press(1);let gap=14+ri(5);if(Math.random()<sloppy*.5)gap=5+ri(5);if(heat[1]>.7)gap+=10;cpuNext=t+gap;}}
   else if(A.hit(i).a)press(i);
   const m=mod();heat[i]=Math.max(0,heat[i]-.008);if((m===1||m===4)&&s[i]>0)s[i]=Math.max(0,s[i]-.05);
   if(s[i]>=100){wins[i]++;end=150;S('win');g.score=wins[0]*100+Math.round(s[0]);for(let k=0;k<50;k++)conf.push({x:90+i*140,y:60,vx:rnd(6)-3,vy:-rnd(4)-1,a:0,va:rnd(.4)-.2,c:['#ff4f6d','#ffcf3f','#4dabff','#3ddc84','#ff6ab0'][k%5]});fx.flash('#ffffff',8);break;}}};
 const bg=()=>{X.sky(['#ff9a6a','#ffd0a0','#a8e0ff'],200);X.disc(40,40,14,'rgba(255,255,255,.6)');const c=A.c;for(let i=0;i<10;i++){c.fillStyle=['#ff4f6d','#ffcf3f','#4dabff','#3ddc84'][i%4];X.poly([[i*34,0],[i*34+34,0],[i*34+17,14]],c.fillStyle);}X.hills(205,20,'#5ab050',0,.03,2);X.turf(0,200,W,40,'#3f8a3a','#4a9a44',10,true);
  for(let i=0;i<14;i++){const x=10+i*23,yy=186+(i%2)*4;X.disc(x,yy,6,['#3a6a8a','#6a3a8a','#8a6a3a'][i%3]);X.disc(x,yy-8,4,'#e8c8a0');}};
 g.draw=()=>{X.cache('balloon_bg2',bg);const c=A.c;
  [0,1].forEach(i=>{const x=90+i*140,r=10+Math.min(100,s[i])*.5,col=PC[i],wob=Math.sin(A.t*.1+i)*1.5,ph=pump[i]*.6;
   X.rr(x-12,190,24,14,3,X.lg(0,190,0,204,['#c8ccd8','#6a6e80']));c.fillStyle='#888';c.fillRect(x-1.5,172+ph,3,20-ph);X.rr(x-9,170+ph,18,4,2,'#ff4f6d');
   // beat ring: fills between pumps, green while you are on the beat window
   const gap=t-last[i],inWin=gap>=11&&gap<=20;if(t>=0&&!pop[i]&&!end){c.strokeStyle=inWin?'#3dff8b':gap<11?'#ff6a4a':'rgba(255,255,255,.5)';c.lineWidth=2.5;c.beginPath();c.arc(x,197,15,-1.57,-1.57+Math.min(1,gap/20)*6.283);c.stroke();}
   if(!pop[i]){const by=150-r;c.strokeStyle='rgba(60,60,60,.7)';c.lineWidth=.8;c.beginPath();c.moveTo(x,150);c.quadraticCurveTo(x+wob*3,160,x,190);c.stroke();X.poly([[x-3,151],[x+3,151],[x,147]],X.lt(col,.7));c.save();c.translate(x+wob,by);
    const gold=(mod()===3||mod()===4)&&beat[i]>=3;X.ell(0,0,r*.92,r*1.08,X.rg(-r*.35,-r*.4,1,0,0,r*1.1,[X.lt(gold?'#ffd040':col,1.6),gold?'#ffcf3f':col,X.lt(gold?'#c08a10':col,.55)]));X.ell(-r*.35,-r*.45,r*.2,r*.32,'rgba(255,255,255,.55)',-.4);c.restore();
    if(heat[i]>.75&&A.t%8<4)X.glow(x,by,r*1.4,'#ff2020',.3);if(perf[i])X.glow(x,by,r*1.3,'#3dff8b',perf[i]/30);}
   X.meter(x-30,212,60,7,Math.min(1,heat[i]),heat[i]>.8?'#ff4f6d':'#ffcf3f');T('HEAT',x-32,212,'#ffffff',1,'r');X.ot(A.nm(i)+' '+Math.min(100,Math.round(s[i]))+'%',x,224,col,1,'c');
   for(let k=0;k<3;k++)X.disc(x-12+k*12,30,4,k<wins[i]?col:'rgba(255,255,255,.35)');
   if(beat[i]>=3&&!pop[i])T('BEAT X'+beat[i],x,40,'#3dff8b',1,'c');});
  conf.forEach(q=>{c.save();c.translate(q.x,q.y);c.rotate(q.a);c.fillStyle=q.c;c.fillRect(-2,-1,4,2);c.restore();});
  fx.draw();const M=MODS[mod()];
  if(end)X.ot((s[0]>=100?A.nm(0):A.nm(1))+' TAKES IT!',160,60,K.w,2,'c');
  else if(t<0){X.ot('ROUND '+(round+1),160,52,K.w,3,'c');X.ot(M[0],160,76,K.y,2,'c');if(M[1])T(M[1],160,94,'#ffffff',1,'c');}
  else X.ot('PUMP!',160,16,K.w,2,'c');};
 return g;}});
/* ---- COLOR RUSH ---- */
A.add({id:'colorrush',name:'COLOR RUSH',cat:'PARTY',vs:1,how:'PRESS A WHEN THE RULE IS TRUE: MATCH, THEN MISMATCH, THEN GOLD INK. FIRST TO 10.',make(){
 const g={over:null,score:0},CO=[['RED','#ff4f6d'],['BLUE','#4dabff'],['GREEN','#3ddc84'],['PINK','#ff7fd0'],['GOLD','#ffcf3f']],fx=X.fx();let w=0,c=0,sc=[0,0],t=0,dur=80,fl=[0,0],cpuAt=999,pop=0,buz=[0,0],rule=0,rb=0;const RULES=[['WORD = COLOUR?','PRESS A ON A MATCH'],['WORD IS NOT ITS COLOUR?','PRESS A ON A MISMATCH'],['GOLD INK?','PRESS A WHEN THE INK IS GOLD']];const ok=()=>rule===0?w===c:rule===1?w!==c:c===4;
 const next=()=>{const nr=Math.max(rule,Math.min(2,(sc[0]+sc[1])/4|0));if(nr!==rule){rule=nr;rb=90;S('power');}w=ri(5);c=rule===2?(Math.random()<.4?4:ri(4)):(Math.random()<.4?w:ri(5));if(rule===1&&Math.random()<.3)c=w;t=0;pop=8;dur=Math.max(35,80-(sc[0]+sc[1])*3);cpuAt=ok()?20+ri(40)-A.ai*15:(Math.random()<.15*(2-A.ai*2)?30:999);};next();
 g._s=()=>({rule,sc,w,c});
 g.update=()=>{t++;if(pop)pop--;buz=buz.map(v=>v?v-1:0);fl=fl.map(v=>v>0?v-1:v<0?v+1:0);if(A.cpu)A.bot({a:t===cpuAt});for(let i=0;i<2;i++)if(A.hit(i).a){buz[i]=10;const bx=i?262:58;if(ok()){sc[i]++;fl[i]=15;S('coin');fx.spark(bx,190,PC[i],16,3);fx.ring(bx,192,PC[i],26,14);fx.pop(bx,166,'+1',PC[i]);fx.ring(160,112,CO[c][1],70,16);A.shake=3;}else{sc[i]=Math.max(0,sc[i]-1);fl[i]=-15;S('lose');fx.pop(bx,166,'-1',K.r);fx.spark(bx,190,K.r,10,2.2);A.shake=4;}if(sc[i]>=10){g.over=A.win(i);if(A.gfx!=='off')A.confetti();return;}next();return;}if(t>dur)next();};
 g.draw=()=>{X.cache('color_bg2',()=>{const cc=A.c;X.sky(['#24104a','#140a2e','#08041a']);for(const[x,col]of[[50,'#2fd6c3'],[270,'#ff4f9a']]){cc.fillStyle=X.lg(x,18,x,200,[X.rgba(col,.16),X.rgba(col,0)]);cc.beginPath();cc.moveTo(x-6,18);cc.lineTo(x+6,18);cc.lineTo(x+50,210);cc.lineTo(x-50,210);cc.closePath();cc.fill();}X.glow(160,110,120,'#7a4aff',.14);
   X.vg(0,176,W,64,['#2a1850','#160c30','#0a0618']);cc.strokeStyle='rgba(255,255,255,.05)';for(let i=-10;i<=10;i++){cc.beginPath();cc.moveTo(160+i*12,176);cc.lineTo(160+i*40,H);cc.stroke();}cc.fillStyle='rgba(255,255,255,.12)';cc.fillRect(0,176,W,1);
   for(const x of[58,262]){X.shadow(x,214,30,6,.5);X.block(x-28,196,56,20,'#3a3460',4);}X.block(46,26,228,150,'#4a3a7a',8);X.rr(54,34,212,134,5,X.lg(0,34,0,168,['#120c2a','#06040f']));X.vignette(.45);});const cc=A.c;
  [0,1].forEach(i=>{if(fl[i]){cc.fillStyle=fl[i]>0?'rgba(61,255,139,'+fl[i]/60+')':'rgba(255,79,109,'+(-fl[i]/50)+')';cc.fillRect(i?W/2:0,18,W/2,H);}});
  for(let k=0;k<26;k++){const per=k<9?[50+k*27.5,30]:k<13?[270,30+(k-8)*29]:k<22?[270-(k-12)*27.5,172]:[50,172-(k-21)*29],on=(k+(A.t/4|0))%3===0;X.disc(per[0],per[1],2.4,on?'#fff3c0':'#5a4a3a');if(on)X.glow(per[0],per[1],6,'#ffcf3f',.5);}
  const s=1+pop*.03,match=w===c;X.glow(160,100,80,CO[c][1],.28);cc.save();cc.translate(160,100);cc.scale(s,s);T(CO[w][0],2,-10,'rgba(0,0,0,.55)',5,'c');T(CO[w][0],0,-12,CO[c][1],5,'c');cc.restore();X.meter(72,146,176,8,1-t/dur,t/dur>.7?'#ff4f6d':'#ffffff');
  [0,1].forEach(i=>{const x=i?262:58,d=buz[i]?3:0,col=PC[i];X.rr(x-20,190+d*.3,40,8,4,'#1a1430');X.glow(x,188+d,buz[i]?26:16,col,buz[i]?.6:.25);X.ell(x,190+d,17,6,X.lt(col,.5));X.ell(x,186+d,17,6,X.lg(0,180,0,192,[X.lt(col,1.5),col]));X.ell(x-5,184+d,6,1.6,'rgba(255,255,255,.55)');for(let j=0;j<10;j++){const dx=i?x+27-j*6:x-27+j*6;X.disc(dx,225,2.4,j<sc[i]?col:'rgba(255,255,255,.14)');if(j<sc[i])X.glow(dx,225,5,col,.4);}X.ot(A.nm(i),x,206,'#ffffff',1,'c');});
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);X.ot(RULES[rule][0]+'  '+RULES[rule][1],160,156,rb&&A.t%10<5?K.y:K.w,1,'c');if(rb){rb--;X.panel(70,48,180,30,K.y);X.ot('NEW RULE!',160,52,K.y,2,'c');T(RULES[rule][1],160,68,'#ffffff',1,'c');}};
 return g;}});

/* ---- BOMB PASS ---- */
A.add({id:'bombpass',name:'BOMB PASS',cat:'PARTY',vs:1,tags:'hot potato bomb pass typing reflex game show',story:'LIVE ON THE HOT SEAT SHOW. THE FUSE IS LIT. PASS IT, PASS IT, PASS IT.',how:'TYPE THE ARROWS (AND A) TO PASS THE BOMB. DON\'T HOLD IT AT ZERO. FIRST TO 3.',make(){
 /* the holder types a short key sequence to throw the bomb across; a wrong key restarts the sequence. Every pass makes
    the fuse burn a little faster and the next sequence a little longer. The CPU types at a speed set by A.lvl and
    sometimes fumbles a key. Keys: 0 left, 1 up, 2 right, 3 down, 4 A. */
 const g={over:null,score:0},KS=['l','u','r','d','a'],fx=X.fx(),lo=()=>A.gfx!=='off';let holder=0,seq=[],idx=0,fuse=0,fmax=1,burn=1,sc=[0,0],wait=60,cpuT=0,fly=0,bad=0,passes=0,round=0,boomT=0,lastBoom=0,cheer=0;
 const newSeq=()=>{seq=[];const n=Math.min(7,3+(passes>>2)+ri(2));for(let i=0;i<n;i++)seq.push(round>1&&Math.random()<.18?4:ri(4));idx=0;cpuT=cpuDelay()+10;};
 const cpuDelay=()=>[26,15,9][A.lvl||0]+ri([12,8,5][A.lvl||0]);
 const reset=()=>{round++;holder=ri(2);fuse=fmax=360+ri(240);burn=1;passes=0;newSeq();wait=60;};reset();
 g.timeUp=()=>sc[0]>sc[1]?'TIME UP - '+A.win(0):sc[1]>sc[0]?'TIME UP - '+A.win(1):'TIME UP - DRAW';
 const PX=[72,248],HY=96;
 const pass=()=>{holder=1-holder;passes++;burn=Math.min(2.2,burn+.08);newSeq();S('hit');fly=18;cheer=20;fx.ring(PX[1-holder],HY,PC[1-holder],22,12);fx.spark(PX[1-holder],HY,PC[1-holder],8,2);};
 g.update=()=>{if(fly)fly--;if(bad)bad--;if(cheer)cheer--;if(boomT){if(--boomT===0){if(sc[lastBoom]>=3){g.over=A.win(lastBoom);return;}reset();}return;}if(wait>0){wait--;if(wait===40||wait===20)S('blip');return;}
  fuse-=burn;if(fuse<=0){const w=1-holder;sc[w]++;lastBoom=w;S('boom');const x=PX[holder];fx.spark(x,HY,K.o,30,4.5);fx.spark(x,HY,'#ffffff',14,3);fx.debris(x,HY,'#333',16,3.4);fx.ring(x,HY,'#ffffff',70,22);fx.ring(x,HY,'#ff9838',44,18);fx.flash('#ffffff',12);A.shake=14;boomT=90;return;}
  if(fly)return;
  if(A.cpu&&holder===1){if(--cpuT<=0){cpuT=cpuDelay();if(Math.random()<[.12,.06,.025][A.lvl||0]){idx=0;bad=8;S('lose');}else{idx++;S('blip');if(idx>=seq.length)pass();}}return;}
  const h=A.hit(A.two?holder:0);for(let k=0;k<5;k++)if(h[KS[k]]){if(k===seq[idx]){idx++;S('blip');if(idx>=seq.length){pass();break;}}else{idx=0;bad=10;S('lose');break;}}};
 const key=(x,y,k,st)=>{const col=st===2?'#3ddc84':st===1?'#ffcf3f':'#5a5478',c=A.c,pr=st===2?2:0;if(st===1&&lo())X.glow(x,y,20,'#ffcf3f',.35+.15*Math.sin(A.t*.3));X.rr(x-12,y-9,24,21,5,'rgba(0,0,0,.45)');X.rr(x-12,y-12+pr,24,20,5,X.lg(0,y-12,0,y+8,[X.lt(col,1.45),col,X.lt(col,.75)]));c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x-8,y-11+pr,16,1.5);
  if(k===4){X.ot('A',x,y-5+pr,st?'#1a1a2a':'#e0d8ff',1,'c');return;}const rot=[Math.PI,-Math.PI/2,0,Math.PI/2][k];c.save();c.translate(x,y-2+pr);c.rotate(rot);c.scale(1.1,1.1);X.poly([[6,0],[-2,-6],[-2,6]],st?'#1a1a2a':'#e0d8ff');c.restore();};
 const bg=()=>{const cc=A.c;X.sky(['#120824','#22103a','#160a24'],176);
  // big screen backdrop with chasing bulbs
  X.rr(90,22,140,62,4,'#0a0612');X.rr(94,26,132,54,2,X.lg(0,26,0,80,['#2a1450','#160a30']));for(let i=0;i<34;i++){const t=i/34,x=i<17?90+t*2*140:230-(t*2-1)*140;X.disc(x,i<17?20:86,1.3,'#ffe080');}
  // audience rows
  for(let r=0;r<3;r++)for(let i=0;i<26;i++){const hx=i*13+(r%2)*6,hy=128+r*13;X.disc(hx,hy,5,['#2a1840','#34204c','#3e2858'][r]);cc.fillStyle=['#2a1840','#34204c','#3e2858'][r];cc.fillRect(hx-6.5,hy+3,13,12);}
  X.vg(0,118,W,58,['rgba(18,8,36,.7)','rgba(18,8,36,0)']);
  // stage floor
  X.vg(0,170,W,70,['#4a2c5a','#2a1838','#1a0e24']);cc.fillStyle='rgba(255,255,255,.06)';for(let x=-200;x<W+200;x+=24){cc.beginPath();cc.moveTo(160+(x-160)*.35,170);cc.lineTo(x,H);cc.lineTo(x+1.5,H);cc.lineTo(160+(x-160)*.35+.6,170);cc.fill();}cc.fillStyle='rgba(255,220,255,.25)';cc.fillRect(0,170,W,1.5);
  // curtains
  for(const s of[-1,1]){const x0=s<0?0:W;cc.fillStyle=X.lg(x0,0,x0-s*34,0,['#5a0a1a','#a01a30','#6a0a1a']);cc.beginPath();cc.moveTo(x0,0);cc.lineTo(x0-s*40,0);cc.quadraticCurveTo(x0-s*18,100,x0-s*26,176);cc.lineTo(x0,176);cc.closePath();cc.fill();cc.fillStyle='rgba(0,0,0,.25)';for(let j=1;j<4;j++)cc.fillRect(x0-s*j*9-1,0,1.5,176);}
  X.vg(0,0,W,14,['#8a1020','#5a0a1a']);for(let i=0;i<W;i+=16)X.disc(i+8,14,8,'#7a0c1c');
  // podiums
  for(let i=0;i<2;i++){const x=PX[i];X.poly([[x-30,206],[x+30,206],[x+26,184],[x-26,184]],X.lg(0,184,0,206,[X.lt(PC[i],1.2),X.lt(PC[i],.55)]));X.rr(x-28,182,56,4,2,X.lt(PC[i],1.5));X.rr(x-16,190,32,10,2,'rgba(10,6,24,.75)');}
  X.vignette(.35);};
 g.draw=()=>{X.cache('bomb_bg3',bg);const c=A.c,danger=fuse<fmax*.28;
  // live screen: shows the fuse fraction and a pulsing timer
  const f=cl(fuse/fmax,0,1);X.meter(100,64,120,8,f,danger?'#ff4f6d':'#ff9838');X.ot('ROUND '+round,160,32,'#c8b8ff',1,'c');X.ot(boomT?'BOOM!':danger&&A.t%20<10?'HURRY!':'PASS IT!',160,44,boomT?'#ff9838':danger?'#ff4f6d':'#ffe27a',2,'c');
  for(let i=0;i<34;i++){if((i+(A.t>>2))%4===0){const t=i/34,x=i<17?90+t*2*140:230-(t*2-1)*140;X.glow(x,i<17?20:86,4,'#ffe080',.8);}}
  if(cheer&&lo())for(let i=0;i<16;i++){const x=(i*41)%W,y=126+(i%3)*13,up=Math.sin(A.t*.6+i)*2;X.disc(x-3,y-6+up,1.5,'#f1c7a3');X.disc(x+3,y-6-up,1.5,'#f1c7a3');}
  for(let i=0;i<2;i++){const sx=PX[i],on=holder===i&&!fly;c.save();c.globalCompositeOperation='lighter';X.poly([[sx-6,0],[sx+6,0],[sx+36,184],[sx-36,184]],X.lg(0,0,0,184,[X.rgba(on?(danger?'#ff6040':'#fff2c0'):PC[i],on?.22:.07),X.rgba(on?(danger?'#ff6040':'#fff2c0'):PC[i],0)]));c.restore();X.ell(sx,184,32,5,X.rgba(on?'#fff2c0':PC[i],on?.18:.08));}
  if(danger&&A.t%20<10){c.fillStyle='rgba(255,40,40,.08)';c.fillRect(0,0,W,H);}
  const K2=A.kit;[0,1].forEach(i=>{const x=PX[i],has=holder===i&&!fly&&!boomT,burnt=boomT&&holder===i;
   if(K2)K2.hero(x,184,{s:2.1,d:i?-1:1,top:PC[i],bot:'#2a2a3a',style:i?2:1,hair:i?'#5a2a14':'#1a1a2a',seed:i*11,mood:burnt?'sad':has&&danger?'o':'happy',arm:has?-2.9:-.4,bob:has&&danger?Math.abs(Math.sin(A.t*.8))*1.5:undefined});
   if(burnt&&lo()){c.globalAlpha=.5;X.disc(x,120,22,'#1a1010');c.globalAlpha=1;}X.ot(A.nm(i),x,192,PC[i],1,'c');X.ot(String(sc[i]),x,200,'#fff3d6',1,'c');});
  if(!boomT){let bx=PX[holder]+(holder?-6:6),by=HY;if(fly){const k=1-fly/18,from=PX[1-holder];bx=from+(bx-from)*k;by=HY-Math.sin(k*Math.PI)*56;if(A.t%2===0)fx.spark(bx,by,'#ffb040',2,1);}
   const sh=danger?Math.sin(A.t*1.3)*1.5:0,fl=f,pul=danger?1+Math.sin(A.t*.6)*.07:1,rot=fly?(18-fly)*.35:0;if(danger&&lo())X.glow(bx+sh,by,36,'#ff3020',.25+.15*Math.sin(A.t*.6));
   c.save();c.translate(bx+sh,by);c.rotate(rot);X.orb(0,0,15*pul,danger&&A.t%10<5?'#7a1010':'#2a2a3a');c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=1;c.beginPath();c.arc(0,0,11*pul,.6,2.4);c.stroke();X.rr(-5,-18,10,6,1.5,X.lg(0,-18,0,-12,['#c8c8d8','#6a6a7a']));
   const fx1=2+fl*4,fy1=-19-fl*10;c.strokeStyle='#c8a060';c.lineWidth=1.6;c.beginPath();c.moveTo(0,-18);c.quadraticCurveTo(fl*6,-21-fl*6,fx1,fy1);c.stroke();X.glow(fx1,fy1,10,'#ffb040',.9);X.disc(fx1,fy1,1.6,'#ffffff');c.restore();
   if(A.t%2===0&&lo())fx.spark(bx+sh+fx1,by+fy1,'#ffe080',1,1.4);if(!wait)X.ot(Math.ceil(fuse/60/burn)+'',bx+sh,by-3,danger?'#ff6a5a':'#ffcf3f',danger?2:1,'c');}
  const ox=bad?Math.sin(bad*2)*3:0,kw=26,x0=160-seq.length*kw/2;X.rr(x0-6,212,seq.length*kw+12,27,8,'rgba(10,6,24,.7)');X.rrs(x0-6,212,seq.length*kw+12,27,8,X.rgba(PC[holder],.7),1);
  seq.forEach((k,i)=>key(x0+i*kw+kw/2+ox,226,k,i<idx?2:i===idx?1:0));if(bad)X.ot('MISS!',160+ox,203,'#ff4f6d',1,'c');
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);if(!boomT&&!fly)X.ot(A.nm(holder)+' HAS THE BOMB',160,8,PC[holder],1,'c');if(wait>0)X.ot(wait>20?'READY':'GO!',160,110,K.y,3,'c');if(boomT>40)X.ot(A.nm(lastBoom)+' SCORES',160,110,PC[lastBoom],2,'c');};
 return g;}});

/* ---- TURF TAG ---- */
A.add({id:'tag',name:'TURF TAG',cat:'PARTY',vs:1,how:'TOUCH TO TAG. TAGGED PLAYER CHASES. LEAST TIME AS "IT" IN 60 SEC WINS.',make(){
 const g={over:null,score:0},WL=[[60,60,40,14],[220,60,40,14],[60,166,40,14],[220,166,40,14],[150,100,20,40]],fx=X.fx();let p=[{x:60,y:120,f:1,mv:0},{x:260,y:120,f:-1,mv:0}],it=0,itT=[0,0],time=3600,cd=0,dust=[],ban=0;const lo=()=>A.gfx!=='off';
 const blk=(x,y)=>x<12||x>W-12||y<30||y>H-12||WL.some(w=>x>w[0]-6&&x<w[0]+w[2]+6&&y>w[1]-6&&y<w[1]+w[3]+6);
 g.update=()=>{time--;if(cd>0)cd--;if(ban)ban--;dust.forEach(d=>{d.y-=.25;d.r+=.12;d.t--;});dust=dust.filter(d=>d.t>0);itT[it]++;if(A.cpu){const q=p[1],o=p[0],chase=it===1,dx=o.x-q.x,dy=o.y-q.y;let b={};const s=chase?1:-1;b={l:dx*s<-3,r:dx*s>3,u:dy*s<-3,d:dy*s>3};if(!chase&&(blk(q.x+(b.r?3:b.l?-3:0),q.y)||blk(q.x,q.y+(b.d?3:b.u?-3:0))))b={u:q.y>120,d:q.y<=120,l:q.x>160,r:q.x<=160};if(Math.random()<.02*(1-A.ai))b={[['l','r','u','d'][ri(4)]]:1};A.bot(b);}
  for(let i=0;i<2;i++){const q=p[i],k=A.in(i),sp=(i&&A.cpu?1.2+1.4*A.ai:2.6)*(it===i?1.1:1);if(ax(k))q.f=ax(k);q.mv=!!(ax(k)||ay(k));if(q.mv&&A.t%5===i*2)dust.push({x:q.x-q.f*4,y:q.y+8,r:1.5,t:16});if(!blk(q.x+ax(k)*sp,q.y))q.x+=ax(k)*sp;if(!blk(q.x,q.y+ay(k)*sp))q.y+=ay(k)*sp;}
  if(cd===0&&Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)<16){it=1-it;cd=60;ban=40;S('hit');A.shake=4;fx.flash('#ffcf3f',3);fx.debris((p[0].x+p[1].x)/2,(p[0].y+p[1].y)/2-8,'#ffffff',8,2);fx.ring((p[0].x+p[1].x)/2,(p[0].y+p[1].y)/2-8,'#ffcf3f',24);fx.spark((p[0].x+p[1].x)/2,(p[0].y+p[1].y)/2-8,'#ffffff',10,2.5);}if(time<=0)g.over=itT[0]===itT[1]?'DRAW!':A.win(itT[0]<itT[1]?0:1);};
 const bg=()=>{X.turf(0,18,W,H-18,'#3f9a3a','#48a844',20,true);const c=A.c;c.fillStyle=X.lg(0,18,W,H,['rgba(255,240,170,.16)','rgba(0,0,0,0)','rgba(0,30,10,.18)']);c.fillRect(0,18,W,H-18);for(let i=0;i<9;i++)X.ell((i*61+20)%W,40+(i*47)%180,30,12,'rgba(255,250,200,.06)');X.vg(0,18,W,14,['rgba(0,0,0,.25)','rgba(0,0,0,0)']);for(let i=0;i<70;i++){const x=(i*73)%W,y=22+(i*131)%(H-26);c.fillStyle=i%3?'rgba(20,80,20,.35)':'rgba(140,220,120,.3)';c.fillRect(x,y,1,2);c.fillRect(x+2,y+1,1,2);}
  c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=1.5;c.strokeRect(10,28,W-20,H-38);c.beginPath();c.arc(160,120+4,34,0,6.283);c.stroke();c.beginPath();c.moveTo(160,28);c.lineTo(160,100);c.moveTo(160,144);c.lineTo(160,H-10);c.stroke();
  [[10,28],[W-10,28],[10,H-10],[W-10,H-10]].forEach(([x,y],i)=>{c.fillStyle='#e8e8e8';c.fillRect(x-.5,y-10,1,10);X.poly([[x,y-10],[x+(i%2?-7:7),y-8],[x,y-6]],i<2?'#2fd6c3':'#ff4f9a');});
  for(let i=0;i<14;i++){const x=16+i*22,y=i%2?H-6:24;X.disc(x,y,1.6,['#ff6a8a','#ffe060','#ffffff','#c88aff'][i%4]);}
  WL.forEach(w=>{X.shadow(w[0]+w[2]/2+3,w[1]+w[3]+2,w[2]/2+4,4,.35);c.fillStyle='rgba(0,0,0,.28)';c.fillRect(w[0]+3,w[1]+5,w[2],w[3]);for(let x=w[0];x<w[0]+w[2];x+=7)for(let y=w[1];y<w[1]+w[3];y+=7)X.disc(x+3.5,y+3.5,5,'#2a7a2a');for(let x=w[0];x<w[0]+w[2];x+=7)for(let y=w[1];y<w[1]+w[3];y+=7){X.disc(x+3,y+2.6,4,(x*3+y)%14<7?'#3a9a36':'#44a83e');X.disc(x+1.8,y+1.4,1.6,'rgba(190,255,160,.35)');}for(let k=0;k<w[2]*w[3]/120;k++)X.disc(w[0]+((k*37)%w[2]),w[1]+((k*53)%w[3]),1.2,k%2?'#ff7aa0':'#fff070');});for(const[x,y,r]of[[0,18,30],[W,18,34],[0,H,28],[W,H,30],[160,H+8,22]]){X.ell(x+8,y+10,r+6,r*.6,'rgba(0,30,0,.3)');X.disc(x,y,r,'#2a6a2a');X.disc(x+(x?-1:1)*r*.3,y+(y>100?-1:1)*r*.2,r*.7,'#3a8a36');X.disc(x+(x?-1:1)*r*.45,y+(y>100?-1:1)*r*.35,r*.35,'#5aaa4a');}X.vignette(.3);};
 g.draw=()=>{X.cache('tag_bg3',bg);const c=A.c;dust.forEach(d=>{c.globalAlpha=d.t/16*.55;X.disc(d.x,d.y,d.r,'#d8efc0');});c.globalAlpha=1;
  p.slice().sort((a,b)=>a.y-b.y).forEach(q=>{const i=p.indexOf(q),isIt=it===i,pu=.5+.5*Math.sin(A.t*.25);X.shadow(q.x,q.y+9,9,3,.35);
   if(isIt){if(lo())X.glow(q.x,q.y-6,26,'#ff4f3f',.25+.15*pu);X.ell(q.x,q.y+9,13+pu*2,4.5+pu,X.rgba('#ff4f3f',.35));c.strokeStyle='#ff6a3f';c.lineWidth=1.5;c.beginPath();if(c.ellipse)c.ellipse(q.x,q.y+9,13+pu*2,4.5+pu,0,0,6.283);c.stroke();}
   else if(cd){c.globalAlpha=cd/60;X.ell(q.x,q.y-4,14,18,'rgba(160,230,255,.18)');c.strokeStyle='rgba(190,240,255,.8)';c.lineWidth=1;c.beginPath();if(c.ellipse)c.ellipse(q.x,q.y-4,14,18,0,0,6.283);c.stroke();c.globalAlpha=1;}
   A.person(q.x,q.y+9,{c:PC[i],pants:'#2a2a3a',s:.9,st:q.mv?(q.x+q.y)*.3:0,d:q.f,id:i*4+1});
   if(isIt){const b=Math.sin(A.t*.2)*2,y0=q.y-30+b;X.poly([[q.x-7,y0+6],[q.x-7,y0],[q.x-3.5,y0+3],[q.x,y0-2],[q.x+3.5,y0+3],[q.x+7,y0],[q.x+7,y0+6]],X.lg(0,y0-2,0,y0+6,['#fff3a0','#ffcf3f','#c88a10']));X.disc(q.x,y0+3.5,1.2,'#ff4f6d');X.ot('IT',q.x,y0-10,'#ff6a3f',1,'c');}});
  fx.draw();if(ban){const a=Math.min(1,ban/12),s=ban>32?3+(ban-32)*.15:3;c.globalAlpha=a;X.ot('TAG!',160,96-(40-ban)*.3,'#ffcf3f',Math.round(s),'c');X.ot(A.nm(it)+' IS IT',160,122-(40-ban)*.3,PC[it],1,'c');c.globalAlpha=1;}
  X.bar();T(A.nm(0)+' '+(itT[0]/60|0)+'S',6,4,K.c,2);T((itT[1]/60|0)+'S '+A.nm(1),W-6,4,K.p,2,'r');const tot=Math.max(1,itT[0]+itT[1]);X.meter(6,14,60,3,itT[0]/tot,'#ff6a3f');X.meter(W-66,14,60,3,itT[1]/tot,'#ff6a3f');X.panel(140,2,40,14,time<600?K.r:K.c);T(Math.ceil(time/60),160,4,time<600?K.r:K.w,2,'c');};
 return g;}});

/* ---- BASKET TOSS ---- */
A.add({id:'toss',name:'BASKET TOSS',cat:'PARTY',vs:1,how:'UP/DOWN AIM. A LOCKS POWER. 5 SHOTS EACH, HOOP MOVES. MOST BASKETS WINS.',make(){
 const g={over:null,score:0},fx=X.fx();let p=0,n=0,ang=.9,pw=0,ph=0,t=0,ball=null,sc=[0,0],hoop={x:240,y:100,d:1},msg='',mt=0,net=0;
 g.update=()=>{t++;if(mt>0)mt--;if(net)net--;hoop.y+=hoop.d*.6;if(hoop.y<60||hoop.y>160)hoop.d*=-1;
  if(ball){ball.vy+=.18;ball.x+=ball.vx;ball.y+=ball.vy;ball.r+=.15;if(ball.vy>0&&Math.abs(ball.x-hoop.x)<10&&Math.abs(ball.y-hoop.y)<6&&!ball.done){ball.done=1;sc[p]++;msg='SWISH!';mt=50;S('score');net=20;fx.spark(hoop.x,hoop.y+8,'#ffffff',12,2.5);fx.ring(hoop.x,hoop.y,K.y,24);}if(ball.y>220||ball.x>W+10){if(!ball.done){msg='MISS';mt=40;S('lose');}ball=null;n++;p=1-p;ph=0;t=0;if(n>=10)g.over=sc[0]===sc[1]?'DRAW!':A.win(sc[0]>sc[1]?0:1);}return;}
  const cpu=A.cpu&&p===1,h=A.hit(human(p)),k=A.in(human(p));if(ph===0){if(cpu){if(t>30){ang=.85+rnd(.2)-.1;ph=1;t=0;}}else{ang=cl(ang-ay(k)*.02,.4,1.3);if(h.a){ph=1;t=0;}}}
  else{pw=.5+.5*Math.sin(t*.08);if(cpu){if(!g.want){let best=0,bd=1e9;for(let w=0;w<=1;w+=.02){let x=60,y=200,vx=Math.cos(ang)*(3+w*6),vy=-Math.sin(ang)*(3+w*6),hy=hoop.y,hd=hoop.d,ok=1e9;for(let f=0;f<200;f++){vy+=.18;x+=vx;y+=vy;hy+=hd*.6;if(hy<60||hy>160)hd*=-1;if(vy>0&&Math.abs(x-hoop.x)<10){ok=Math.min(ok,Math.abs(y-hy));if(y>hy)break;}if(y>220)break;}if(ok<bd){bd=ok;best=w;}}g.want=cl(best+(rnd(.16)-.08)*(2-A.ai*1.6),0,1);}if(Math.abs(pw-g.want)<.03||t>140){ball={x:60,y:200,vx:Math.cos(ang)*(3+g.want*6),vy:-Math.sin(ang)*(3+g.want*6),r:0};g.want=null;S('shoot');}}else if(h.a){ball={x:60,y:200,vx:Math.cos(ang)*(3+pw*6),vy:-Math.sin(ang)*(3+pw*6),r:0};S('shoot');}}};
 const bg=()=>{const c=A.c;X.sky(['#0c0828','#24144a','#4a2058'],210);
   for(let i=0;i<60;i++){c.fillStyle='rgba(255,255,255,'+(.2+((i*37)%10)/20)+')';c.fillRect((i*97)%W,(i*53)%90,1,1);}
   c.save();c.translate(262,92);c.strokeStyle='rgba(255,200,120,.35)';c.lineWidth=1;c.beginPath();c.arc(0,0,58,0,6.283);c.stroke();for(let k=0;k<12;k++){const a=k/12*6.283;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*58,Math.sin(a)*58);c.stroke();X.rr(Math.cos(a)*58-4,Math.sin(a)*58,8,6,1,['#ff4f6d','#ffcf3f','#4dabff'][k%3]);X.disc(Math.cos(a)*58,Math.sin(a)*58,1.4,'#fff4c0');}c.restore();X.poly([[262,92],[236,170],[242,170]],'#3a2a50');X.poly([[262,92],[288,170],[282,170]],'#3a2a50');
   X.poly([[0,64],[60,30],[120,64]],'#c8304a');for(let k=0;k<6;k++)X.poly([[60,30],[k*20,64],[k*20+10,64]],k%2?'#f0e8d8':'#c8304a');X.rr(0,64,120,90,0,'#a82840');for(let k=0;k<6;k++)X.rr(k*20,64,10,90,0,'rgba(255,240,220,.85)');X.poly([[40,154],[60,96],[80,154]],'#1a0e20');
   c.strokeStyle='rgba(30,20,40,.9)';c.lineWidth=.8;c.beginPath();c.moveTo(0,40);c.quadraticCurveTo(160,74,W,36);c.stroke();for(let k=0;k<26;k++){const x=k*12.6,y=40+Math.sin(k/25*Math.PI)*28-(k/25)*4;X.glow(x,y+2,5,['#ffcf3f','#ff4f6d','#4dffb0','#4dabff'][k%4],.5);X.disc(x,y+2,1.2,['#fff0a0','#ffb0c0','#c0ffe0','#c0e0ff'][k%4]);}
   X.rr(0,150,W,60,0,'#3a1e14');X.rr(0,150,W,4,0,'#c89a40');for(let k=0;k<3;k++)X.rr(0,162+k*16,W,1,0,'rgba(255,220,160,.08)');
   const toy=(x,y,col)=>{X.disc(x,y,6,col);X.disc(x-4,y-5,2.6,col);X.disc(x+4,y-5,2.6,col);X.disc(x-2,y-1,.9,'#1a1a1a');X.disc(x+2,y-1,.9,'#1a1a1a');X.ell(x,y+2,2,1.4,X.lt(col,1.4));X.disc(x,y+9,5,col);};
   X.rr(146,118,96,4,1,'#8a5a2a');X.rr(146,140,96,4,1,'#8a5a2a');[[158,'#ff8ab0'],[178,'#8ad0ff'],[198,'#ffd060'],[218,'#b090ff'],[236,'#7dffb0']].forEach(([x,col],k)=>toy(x,k%2?122:104,col));
   X.vg(0,210,W,30,['#d89a5a','#a86a34','#7a4a24']);c.fillStyle='rgba(0,0,0,.14)';for(let x=0;x<W;x+=16)c.fillRect(x,210,1,30);c.fillStyle='rgba(255,240,200,.5)';c.fillRect(0,210,W,1.5);X.vignette(.35);};
 g.draw=()=>{X.cache('toss_bg2',bg);const c=A.c,hx=hoop.x,hy=hoop.y;c.fillStyle='rgba(220,240,255,.35)';c.fillRect(hx+11,hy-34,6,44);c.strokeStyle='#fff';c.lineWidth=1;c.strokeRect(hx+11,hy-34,6,44);X.vg(hx+13,hy+10,2,210-hy-10,['#9aa0b0','#5a6070']);
  const sw=net?Math.sin(net*.8)*2:0;c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=.7;c.beginPath();for(let i=0;i<4;i++){c.moveTo(hx-10+i*6,hy+3);c.lineTo(hx-6+i*4+sw,hy+16);}for(let y=hy+6;y<hy+16;y+=4){c.moveTo(hx-9+(y-hy)*.25,y);c.lineTo(hx+9-(y-hy)*.25+sw,y);}c.stroke();X.vg(hx-12,hy,24,3,['#ff9a5a','#d0401a']);
  A.person(60,210,{s:1.2,c:PC[p],pants:'#2a2a3a',d:1,id:p*3+2,arm1:ball&&!ball.done&&ball.y<190?-2.8:ph?-2.2:-1.2,arm2:ball&&ball.y<190?-2.8:ph?-2.2:-1.2});
  if(!ball){for(let i=1;i<8;i++){const x=60+Math.cos(ang)*i*12,y=200-Math.sin(ang)*i*12+.18*i*i*2;X.disc(x,y,1.6-i*.12,'rgba(255,255,255,.7)');}X.orb(64,170,5,'#ff8a2a');if(ph===1)powerBar(10,60,pw);}
  if(ball){X.shadow(ball.x,210,4,1.2,.25);c.save();c.translate(ball.x,ball.y);X.orb(0,0,6,'#ff8a2a');c.rotate(ball.r);c.strokeStyle='rgba(60,20,0,.7)';c.lineWidth=.6;c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.moveTo(0,-6);c.lineTo(0,6);c.stroke();c.restore();}
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);T('SHOT '+(n+1)+'/10',160,6,K.w,1,'c');tag(A.nm(p)+' SHOOTS',PC[p],226);if(mt>0)X.ot(msg,160,40,msg==='MISS'?K.r:K.y,3,'c');};
 return g;}});

/* ---- RHYTHM DUEL ---- */
A.add({id:'rhythmduel',name:'RHYTHM DUEL',cat:'PARTY',vs:1,how:'HIT YOUR ARROWS ON THE LINE. P1 LEFT LANES, P2 RIGHT. MOST POINTS WINS.',make(){
 const g={over:null,score:0},KS=['l','d','u','r'],COL=['#ff4f9a','#2fd6c3','#3ddc84','#ffcf3f'],fx=X.fx();let notes=[],t=0,sc=[0,0],combo=[0,0],flash={},jd=['',''],jt=[0,0],jc=['#fff','#fff'],beat=0;
 for(let i=0;i<120;i++){const k=ri(4);notes.push({k,t:120+i*36,ok:[0,0]});}
 const judge=(p,txt,col)=>{jd[p]=txt;jc[p]=col;jt[p]=24;};
 g.update=()=>{t++;if(beat)beat--;if(t>=120&&(t-120)%36===0)beat=10;for(let p=0;p<2;p++)if(jt[p])jt[p]--;for(const kk in flash)if(flash[kk]>0)flash[kk]--;if(A.cpu){const n=notes.find(n=>!n.ok[1]&&Math.abs(n.t-t)<=3);A.bot({[n&&Math.random()<.5+.45*A.ai?KS[n.k]:'x']:!!n});}
  for(let p=0;p<2;p++){const h=A.hit(p);for(const n of notes){if(n.ok[p])continue;const dy=n.t-t;if(dy<-14){n.ok[p]=2;if(combo[p]>4)fx.pop((p?190:30)+45,150,'BREAK','#ff4f6d');combo[p]=0;judge(p,'MISS','#ff4f6d');}else if(Math.abs(dy)<=14&&h[KS[n.k]]){n.ok[p]=1;combo[p]++;const pf=Math.abs(dy)<5;sc[p]+=(pf?3:1)*Math.min(combo[p],10);flash[p+''+n.k]=8;S(p?'coin':'blip');const x=(p?190:30)+n.k*30;fx.ring(x,190,COL[n.k],pf?22:16,12);fx.spark(x,190,COL[n.k],pf?10:4,pf?2.6:1.6);judge(p,pf?'PERFECT':'GOOD',pf?'#ffcf3f':'#9affb0');if(combo[p]%10===0){fx.pop(x,170,combo[p]+' COMBO','#ffffff');A.shake=Math.max(A.shake,3);}h[KS[n.k]]=false;}}}
  if(t>notes[notes.length-1].t+30)g.over=sc[0]===sc[1]?'DRAW!':A.win(sc[0]>sc[1]?0:1);};
 const arrow=(x,y,k,col,s)=>{const rot=[Math.PI,Math.PI/2,-Math.PI/2,0][k],c=A.c;c.save();c.translate(x,y);c.rotate(rot);c.scale(s||1,s||1);X.poly([[9,0],[0,-9],[0,-4],[-8,-4],[-8,4],[0,4],[0,9]],X.lg(-8,-9,8,9,[X.lt(col,1.5),col,X.lt(col,.55)]));X.polys([[9,0],[0,-9],[0,-4],[-8,-4],[-8,4],[0,4],[0,9]],'rgba(0,0,0,.45)',1);c.restore();};
 g.draw=()=>{const c=A.c;X.cache('rduel_bg2',()=>{const c=A.c;X.sky(['#1a0c3a','#0e0624','#060312']);X.glow(160,240,170,'#7a3aff',.2);
   [0,1].forEach(p=>{const X0=p?190:30,col=PC[p];X.rr(X0-15,20,120,H-24,6,X.lg(0,20,0,H,[X.rgba(col,.22),'rgba(10,6,24,.85)','rgba(10,6,24,.95)']));X.rrs(X0-14.5,20.5,119,H-25,6,X.rgba(col,.35),1);for(let i=1;i<4;i++){c.fillStyle='rgba(255,255,255,.05)';c.fillRect(X0-15+i*30,22,1,H-28);}for(let i=0;i<4;i++){c.fillStyle=X.lg(0,22,0,H,[X.rgba(COL[i],0),X.rgba(COL[i],.06)]);c.fillRect(X0-14+i*30,22,28,H-28);}});
   c.fillStyle=X.lg(0,20,0,H,['rgba(255,255,255,0)','rgba(255,255,255,.12)','rgba(255,255,255,0)']);c.fillRect(159.5,24,1,H-30);X.vignette(.4);});
  const bp=beat/10;X.glow(160,236,60+bp*30,'#ff4f9a',.08+bp*.15);for(let i=0;i<5;i++){const h=4+Math.abs(Math.sin(A.t*.13+i*1.7))*20*(.4+bp*.6);X.rr(151+i*4,232-h,3,h,1,X.lg(0,232-h,0,232,['#ff4f9a','#7a3aff']));}
  [0,1].forEach(p=>{const X0=p?190:30;c.fillStyle=X.rgba(PC[p],.18+bp*.25);c.fillRect(X0-12,183,114,14);X.glow(X0+45,190,60,PC[p],.06+bp*.12);c.fillStyle='rgba(255,255,255,.6)';c.fillRect(X0-12,189,114,2);
   for(let i=0;i<4;i++){const f=flash[p+''+i];if(f){X.glow(X0+i*30,190,22,COL[i],.7*f/8);c.fillStyle=X.lg(0,190,0,40,[X.rgba(COL[i],.35*f/8),X.rgba(COL[i],0)]);c.fillRect(X0+i*30-13,40,26,150);}arrow(X0+i*30,190,i,f?'#ffffff':'#5a5488',f?1.2:1);}
   notes.forEach(n=>{if(n.ok[p])return;const y=190-(n.t-t)*1.5;if(y>-10&&y<H){c.fillStyle=X.lg(0,y-22,0,y,[X.rgba(COL[n.k],0),X.rgba(COL[n.k],.25)]);c.fillRect(X0+n.k*30-4,y-22,8,22);X.glow(X0+n.k*30,y,13,COL[n.k],.3);arrow(X0+n.k*30,y,n.k,COL[n.k]);}});
   if(combo[p]>4)X.ot('X'+combo[p],X0+45,28,K.w,2,'c');if(jt[p]){const s=1+Math.max(0,jt[p]-18)*.06;c.save();c.translate(X0+45,212);c.scale(s,s);c.translate(-X0-45,-212);c.globalAlpha=Math.min(1,jt[p]/8);X.ot(jd[p],X0+45,212,jc[p],2,'c');c.restore();c.globalAlpha=1;}});
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);};
 return g;}});

/* ---- QUAD PONG ---- */
A.add({id:'quadpong',name:'QUAD PONG',cat:'PARTY',vs:1,how:'GUARD TWO WALLS. LEFT/RIGHT = BOTTOM, UP/DOWN = SIDE. FIRST TO 5.',make(){
 const g={over:null,score:0},fx=X.fx(),TC=['#221038','#0e2240','#2c0e32','#0c2a2e'],lo=()=>A.gfx!=='off';let pad=[{h:160,v:120},{h:160,v:120}],b,sc=[0,0],wait=40,tr=[],hp=[0,0],wf={b:0,l:0,t:0,r:0},scp=[0,0],lh=-1;const reset=()=>{const a=rnd(6.28);b={x:160,y:120,vx:Math.cos(a)*2.5,vy:Math.sin(a)*2.5};wait=40;tr=[];lh=-1;};reset();
 const hit=(i)=>{S('hit');fx.spark(b.x,b.y,PC[i],12,2.6);fx.spark(b.x,b.y,'#ffffff',4,1.6);fx.ring(b.x,b.y,'#ffffff',14,10);hp[i]=10;lh=i;if(Math.hypot(b.vx,b.vy)>5)A.shake=3;};const miss=(w,s)=>{sc[w]++;S('score');fx.flash(PC[w],8);fx.ring(b.x,b.y,PC[1-w],40,16);fx.ring(b.x,b.y,'#ffffff',24,12);fx.spark(b.x,b.y,PC[w],16,3.2);fx.pop(cl(b.x,40,280),cl(b.y,44,H-24),'+1 '+A.nm(w),PC[w]);wf[s]=32;scp[w]=24;A.shake=6;if(lo())A.confetti();};
 g.update=()=>{hp=hp.map(v=>v?v-1:0);scp=scp.map(v=>v?v-1:0);for(const k in wf)if(wf[k])wf[k]--;if(wait>0){wait--;return;}if(A.cpu){const q=pad[1];A.bot({l:q.h>b.x+4,r:q.h<b.x-4,u:q.v>b.y+4,d:q.v<b.y-4});}
  for(let i=0;i<2;i++){const q=pad[i],k=A.in(i),sp=i&&A.cpu?1.5+1.7*A.ai:3.2;q.h=cl(q.h+ax(k)*sp,40,W-40);q.v=cl(q.v+ay(k)*sp,60,H-40);}
  tr.unshift([b.x,b.y]);if(tr.length>10)tr.pop();b.x+=b.vx;b.y+=b.vy;const P0=pad[0],P1=pad[1];
  if(b.y>H-14&&b.vy>0){if(Math.abs(b.x-P0.h)<26){b.vy=-Math.abs(b.vy)*1.04;b.vx+=(b.x-P0.h)*.08;hit(0);}else{miss(1,'b');if(sc[1]>=5)g.over=A.win(1);else reset();return;}}
  if(b.x<14&&b.vx<0){if(Math.abs(b.y-P0.v)<26){b.vx=Math.abs(b.vx)*1.04;b.vy+=(b.y-P0.v)*.08;hit(0);}else{miss(1,'l');if(sc[1]>=5)g.over=A.win(1);else reset();return;}}
  if(b.y<34&&b.vy<0){if(Math.abs(b.x-P1.h)<26){b.vy=Math.abs(b.vy)*1.04;b.vx+=(b.x-P1.h)*.08;hit(1);}else{miss(0,'t');if(sc[0]>=5)g.over=A.win(0);else reset();return;}}
  if(b.x>W-14&&b.vx>0){if(Math.abs(b.y-P1.v)<26){b.vx=-Math.abs(b.vx)*1.04;b.vy+=(b.y-P1.v)*.08;hit(1);}else{miss(0,'r');if(sc[0]>=5)g.over=A.win(0);else reset();return;}}
  const sp=Math.hypot(b.vx,b.vy);if(sp>7){b.vx*=7/sp;b.vy*=7/sp;}};
 g.draw=()=>{X.cache('quad_club',()=>{X.sky(['#0a0316','#1c0a34','#0a0316']);const c=A.c;
   for(let j=0;j<12;j++)for(let i=0;i<19;i++){const x=8+i*16,y=28+j*17,col=TC[(i+j*2)%4];X.rr(x+.5,y+.5,15,16,2,X.lg(0,y,0,y+17,[X.lt(col,1.25),col,X.lt(col,.55)]));c.fillStyle='rgba(255,255,255,.07)';c.fillRect(x+2.5,y+1.5,11,1);}
   c.fillStyle='rgba(6,2,18,.3)';c.fillRect(8,28,W-16,H-36);X.glow(160,130,150,'#ff3ad0',.1);X.glow(160,130,70,'#ffffff',.05);
   c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=.6;c.beginPath();for(let x=8;x<W;x+=12){const y=22+Math.sin(x*.07)*1.5;c.lineTo(x,y);}c.stroke();for(let x=8,n=0;x<W;x+=12,n++)X.disc(x,22+Math.sin(x*.07)*1.5+1,1.3,['#ffcf3f','#2fd6c3','#ff4f9a','#9a7bff'][n%4]);
   const tube=(x,y,w,h,col)=>{X.rr(x-2,y-2,w+4,h+4,2,X.rgba(col,.28));X.rr(x,y,w,h,1,col);c.fillStyle='rgba(255,255,255,.75)';if(w>h)c.fillRect(x+2,y+.3,w-4,.6);else c.fillRect(x+.3,y+2,.6,h-4);};
   tube(8,H-8,W-16,1.6,PC[0]);tube(6.5,28,1.6,H-36,PC[0]);tube(8,26.5,W-16,1.6,PC[1]);tube(W-8,28,1.6,H-36,PC[1]);
   [[8,28],[W-8,28],[8,H-8],[W-8,H-8]].forEach(q=>X.orb(q[0],q[1],3.6,'#d8d0f0'));X.vignette(.3);});
  const c=A.c,o=c.globalCompositeOperation;
  if(lo()){c.globalCompositeOperation='lighter';for(let j=0;j<12;j++)for(let i=0;i<19;i++){const v=Math.sin((i-j*.7)*.5-A.t*.08)+Math.sin((i+j)*.3+A.t*.05)*.4;if(v>1.15){c.fillStyle=X.rgba(['#ff4fd0','#4fb0ff','#ffcf3f','#2fffd0'][(i+j*2)%4],Math.min(.42,(v-1.15)*1.4));c.fillRect(8+i*16+1,28+j*17+1,14,15);}}
   const ti=Math.floor((b.x-8)/16),tj=Math.floor((b.y-28)/17);if(ti>=0&&ti<19&&tj>=0&&tj<12){c.fillStyle='rgba(255,255,255,.22)';c.fillRect(8+ti*16+1,28+tj*17+1,14,15);}
   [[34,18,1],[286,18,-1]].forEach(s=>{const a=Math.PI/2+s[2]*(.45+.35*Math.sin(A.t*.025+s[2])),L_=260,x1=s[0]+Math.cos(a-.12)*L_,y1=s[1]+Math.sin(a-.12)*L_,x2=s[0]+Math.cos(a+.12)*L_,y2=s[1]+Math.sin(a+.12)*L_;X.poly([[s[0],s[1]],[x1,y1],[x2,y2]],X.lg(s[0],s[1],(x1+x2)/2,(y1+y2)/2,['rgba(255,230,255,.2)','rgba(255,230,255,0)']));});
   c.globalCompositeOperation=o||'source-over';}
  const W_={b:[8,H-12,W-16,8,PC[1]],l:[6,28,10,H-36,PC[1]],t:[8,25,W-16,8,PC[0]],r:[W-16,28,10,H-36,PC[0]]};for(const k in wf)if(wf[k]){const q=W_[k],a=wf[k]/32;c.globalAlpha=a;X.rr(q[0],q[1],q[2],q[3],3,X.rgba(q[4],.8));c.globalAlpha=1;X.glow(q[0]+q[2]/2,q[1]+q[3]/2,Math.max(q[2],q[3])*.45,q[4],a*.6);}
  const pd=(x,y,w,h,col,hv)=>{const sq=hv*.25,ww=w>h?w+sq*2:w+sq,hh=w>h?h+sq:h+sq*2,xx=x-(ww-w)/2,yy=y-(hh-h)/2;X.rr(xx+2,yy+3,ww,hh,2.5,'rgba(0,0,8,.45)');if(lo())X.glow(x+w/2,y+h/2,Math.max(w,h)*.62,col,.3+hv*.04);X.rr(xx-.6,yy-.6,ww+1.2,hh+1.2,3,X.lt(col,.35));X.rr(xx,yy,ww,hh,2.5,X.lg(xx,yy,xx+(w>h?0:ww),yy+(w>h?hh:0),[X.lt(col,1.6),col,X.lt(col,.6)]));c.fillStyle=hv?'#ffffff':'rgba(255,255,255,.65)';if(w>h)c.fillRect(xx+4,yy+1,ww-8,1);else c.fillRect(xx+1,yy+4,1,hh-8);c.fillStyle='rgba(0,0,0,.25)';for(let k=1;k<4;k++)if(w>h)c.fillRect(xx+ww*k/4,yy+1,.8,hh-2);else c.fillRect(xx+1,yy+hh*k/4,ww-2,.8);};
  pd(pad[0].h-24,H-12,48,5,PC[0],hp[0]);pd(8,pad[0].v-24,5,48,PC[0],hp[0]);pd(pad[1].h-24,28,48,5,PC[1],hp[1]);pd(W-13,pad[1].v-24,5,48,PC[1],hp[1]);
  const tc=lh<0?'#ffffff':PC[lh];X.shadow(b.x+2,b.y+4,3.6,2,.45);c.globalCompositeOperation='lighter';let q0=[b.x,b.y];tr.forEach((q,k)=>{c.globalAlpha=.6*(1-k/10);X.stroke([q0,q],tc,Math.max(.5,5.5-k*.5));q0=q;});c.globalAlpha=1;c.globalCompositeOperation=o||'source-over';
  X.glow(b.x,b.y,13,tc,.55);X.orb(b.x,b.y,3.6,'#e8e8ff');const sa=A.t*.15;c.fillStyle='rgba(255,255,255,.9)';c.fillRect(b.x+Math.cos(sa)*2-.5,b.y+Math.sin(sa)*2-.5,1,1);c.fillRect(b.x+Math.cos(sa+2.5)*2.2-.5,b.y+Math.sin(sa+2.5)*2.2-.5,1,1);
  fx.draw();X.bar();scp.forEach((v,i)=>{if(v>0&&lo())X.glow(i?W-34:34,9,30,PC[i],v/24*.7);});A.hud2(sc[0],sc[1]);if(wait>0){A.ring(160,120,6+(wait%20),X.rgba('#ffffff',(wait%20)/20));X.ot('READY',160,100,K.y,2,'c');}};
 return g;}});

/* ---- GOLF DUEL (rebuilt round 23: three themed mini-golf holes with sand, water and bumpers) ---- */
A.add({id:'golfduel',name:'GOLF DUEL',cat:'PARTY',vs:1,tags:'mini golf putt putt',how:'LEFT/RIGHT AIM, HOLD A FOR POWER, RELEASE TO PUTT. WATER COSTS A STROKE. 3 HOLES.',make(){
 const g={over:null,score:0},fx=X.fx(),lo=()=>A.gfx!=='off';
 const HO=[{n:'MEADOW',par:2,s:[40,125],c:[280,125],w:[[150,70,20,110]],sand:[[228,92,22,12]],water:[[86,44,30,11]],bump:[[110,160,7]]},
  {n:'CANYON',par:3,s:[40,200],c:[280,50],w:[[100,24,16,130],[200,100,16,130]],sand:[[150,190,26,14],[256,92,20,12]],water:[],bump:[[160,70,7],[60,90,7],[250,170,7]]},
  {n:'LANTERN POND',par:3,s:[40,50],c:[280,200],w:[[90,90,140,16],[90,150,16,80]],sand:[[262,124,18,10]],water:[[168,182,40,22]],bump:[[250,60,7],[140,140,7]]}];
 let hi=0,b=[null,null],ang=[0,0],pow=0,chg=false,st=[[0,0,0],[0,0,0]],ht,p=0,done=[false,false],wait=0,think=0,last=[null,null],trail=[],ripple=[];
 const load=()=>{ht=HO[hi];b=[{x:ht.s[0],y:ht.s[1]-6,vx:0,vy:0},{x:ht.s[0],y:ht.s[1]+6,vx:0,vy:0}];ang=b.map(q=>Math.atan2(ht.c[1]-q.y,ht.c[0]-q.x));done=[false,false];p=0;think=0;trail=[];};load();
 const inW=(x,y)=>x<15||x>W-15||y<29||y>H-15||ht.w.some(w=>x>w[0]-3&&x<w[0]+w[2]+3&&y>w[1]-3&&y<w[1]+w[3]+3);
 const see=(x0,y0,x1,y1)=>{const n=Math.hypot(x1-x0,y1-y0)/4|0;for(let i=1;i<n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;if(inW(x,y)||ht.water.some(e=>inE(x,y,e)))return false;}return true;};
 const inE=(x,y,e)=>((x-e[0])/e[2])**2+((y-e[1])/e[3])**2<1;
 g._h=()=>({get b(){return b;},get ht(){return ht;},get p(){return p;},get st(){return st;},set hi(v){hi=v;load();}});
 g.update=()=>{ripple.forEach(r=>r.r+=.4);ripple=ripple.filter(r=>r.r<14);if(wait>0){if(--wait===0){hi++;if(hi>=3){const a=st[0].reduce((x,y)=>x+y),c=st[1].reduce((x,y)=>x+y);g.score=Math.max(0,30-a)*10;g.over=a===c?'DRAW!':A.win(a<c?0:1);}else load();}return;}
  const q=b[p],mv=Math.hypot(q.vx,q.vy)>.05;if(mv){q.x+=q.vx;if(inW(q.x,q.y)){q.x-=q.vx;q.vx*=-.8;S('blip');fx.spark(q.x,q.y,'#ffffff',2,1);}q.y+=q.vy;if(inW(q.x,q.y)){q.y-=q.vy;q.vy*=-.8;S('blip');fx.spark(q.x,q.y,'#ffffff',2,1);}
   const sand=ht.sand.some(e=>inE(q.x,q.y,e));const fr=sand?.9:.982;q.vx*=fr;q.vy*=fr;if(sand&&A.t%4===0)fx.debris(q.x,q.y,'#e8d098',1,.8);
   for(const u of ht.bump){const dx=q.x-u[0],dy=q.y-u[1],d=Math.hypot(dx,dy);if(d<u[2]+3&&d>0){const nx=dx/d,ny=dy/d,dot=q.vx*nx+q.vy*ny;if(dot<0){q.vx=(q.vx-2*dot*nx)*1.15;q.vy=(q.vy-2*dot*ny)*1.15;}q.x=u[0]+nx*(u[2]+3.2);q.y=u[1]+ny*(u[2]+3.2);S('hit');fx.ring(u[0],u[1],'#ffcf3f',u[2]+8,10);u.hit=10;}}
   if(ht.water.some(e=>inE(q.x,q.y,e))){S('lose');fx.debris(q.x,q.y,'#9fd8ff',10,2);ripple.push({x:q.x,y:q.y,r:2});st[p][hi]++;const l=last[p]||{x:ht.s[0],y:ht.s[1]};q.x=l.x;q.y=l.y;q.vx=q.vy=0;fx.pop(q.x,q.y-14,'SPLASH +1','#9fd8ff');}
   if(A.t%2===0){trail.unshift([q.x,q.y]);if(trail.length>8)trail.pop();}
   const o=b[1-p];if(!done[1-p]&&Math.hypot(q.x-o.x,q.y-o.y)<6){o.vx+=q.vx*.5;o.vy+=q.vy*.5;q.vx*=.5;q.vy*=.5;S('hit');}
   if(Math.hypot(q.x-ht.c[0],q.y-ht.c[1])<6&&Math.hypot(q.vx,q.vy)<3.2){done[p]=true;q.x=ht.c[0];q.y=ht.c[1];q.vx=q.vy=0;S('score');fx.ring(ht.c[0],ht.c[1],'#ffffff',20);fx.spark(ht.c[0],ht.c[1],PC[p],12,2.2);const s=st[p][hi],d=s-ht.par;fx.pop(ht.c[0],ht.c[1]-30,s===1?'HOLE IN ONE!':d<=-1?'BIRDIE!':d===0?'PAR':'IN!',K.y);if(s===1){A.confetti();S('win');}}
   if(Math.hypot(q.vx,q.vy)<=.05||done[p]){q.vx=q.vy=0;trail=[];if(done[0]&&done[1]){wait=70;return;}p=1-p;if(done[p])p=1-p;think=0;ang[p]=Math.atan2(ht.c[1]-b[p].y,ht.c[0]-b[p].x);}return;}
  const o=b[1-p];o.x+=o.vx;o.y+=o.vy;o.vx*=.95;o.vy*=.95;if(inW(o.x,o.y)){o.x-=o.vx;o.y-=o.vy;o.vx=o.vy=0;}
  const shoot=pw=>{last[p]={x:q.x,y:q.y};q.vx=Math.cos(ang[p])*(1+pw*6);q.vy=Math.sin(ang[p])*(1+pw*6);st[p][hi]++;S('hit');fx.spark(q.x,q.y,'#ffffff',5,1.5);if(st[p][hi]>=8)done[p]=true;};
  if(A.cpu&&p===1){if(++think===1){let tx=ht.c[0],ty=ht.c[1];if(!see(q.x,q.y,tx,ty)){let best=1e9;for(let x=24;x<W-20;x+=12)for(let y=36;y<H-20;y+=12)if(!inW(x,y)&&see(q.x,q.y,x,y)&&see(x,y,ht.c[0],ht.c[1])){const d=Math.hypot(x-q.x,y-q.y)+Math.hypot(ht.c[0]-x,ht.c[1]-y);if(d<best){best=d;tx=x;ty=y;}}q.tg=[tx,ty,best<1e9];}else q.tg=[tx,ty,false];ang[1]=Math.atan2(ty-q.y,tx-q.x);}
   if(think>40){const d=Math.hypot(q.tg[0]-q.x,q.tg[1]-q.y)*(q.tg[2]?.8:1);ang[1]+=(rnd(.1)-.05)*(2-A.ai*1.5);shoot(cl(d/220,.15,1)+(rnd(.2)-.1)*(2-A.ai*1.5));}return;}
  const k=A.in(human(p));ang[p]+=ax(k)*.035;if(k.a){chg=true;pow=.5+.5*Math.sin(A.t*.08-1.57);}else if(chg){chg=false;shoot(pow);}};
 const bg=()=>{const c=A.c,th=hi;
  if(th===0){X.vg(0,0,W,H,['#4a8a3a','#3a7a2e']);for(let i=0;i<60;i++){c.fillStyle=i%3?'rgba(255,255,255,.5)':'rgba(255,220,90,.6)';c.fillRect((i*67)%W,(i*41)%H,1.5,1.5);}}
  else if(th===1){X.vg(0,0,W,H,['#d89a5a','#b8743a']);c.fillStyle='rgba(120,60,20,.2)';for(let i=0;i<90;i++)c.fillRect((i*53)%W,(i*29)%H,3,1);}
  else{X.vg(0,0,W,H,['#16283a','#0e1a28']);for(let i=0;i<40;i++){c.fillStyle='rgba(120,200,160,.18)';c.fillRect((i*47)%W,(i*31)%H,2,1);}}
  X.shadow(163,130,150,104,.35);X.rr(9,23,W-18,H-30,8,X.lg(0,22,0,H,th===2?['#6a4a3a','#3a2418']:th===1?['#b8805a','#7a4a2a']:['#a8743a','#6a4018']));X.rrs(9.5,23.5,W-19,H-31,8,'rgba(255,255,255,.25)',1);
  X.rr(13,27,W-26,H-38,5,'#1a3a1a');const gc=th===2?['#2a7a4a','#277346']:th===1?['#46a85e','#42a058']:['#3aae5e','#36a659'];for(let i=0;i<10;i++){c.fillStyle=gc[i%2];c.fillRect(15+i*29,29,29,H-42);}c.fillStyle='rgba(255,255,255,.04)';for(let i=0;i<300;i++)c.fillRect(15+(i*37)%(W-30),29+(i*53)%(H-44),1,1);
  X.vg(15,29,W-30,6,['rgba(0,0,0,.35)','rgba(0,0,0,0)']);c.fillStyle=X.lg(15,0,21,0,['rgba(0,0,0,.3)','rgba(0,0,0,0)']);c.fillRect(15,29,6,H-44);
  ht.sand.forEach(e=>{X.ell(e[0]+1,e[1]+1,e[2]+1.5,e[3]+1.5,'rgba(0,0,0,.2)');X.ell(e[0],e[1],e[2],e[3],X.rg(e[0]-e[2]*.3,e[1]-e[3]*.3,1,e[0],e[1],e[2],['#fff0c0','#e8d098','#c8a868']));c.fillStyle='rgba(150,110,50,.35)';for(let k=0;k<14;k++){const a=k*2.4,r=(k%5)/6;c.fillRect(e[0]+Math.cos(a)*e[2]*r,e[1]+Math.sin(a)*e[3]*r,1.5,1);}});
  ht.water.forEach(e=>{X.ell(e[0],e[1],e[2]+3,e[3]+3,'#6a5a3a');X.ell(e[0],e[1],e[2],e[3],X.rg(e[0],e[1],1,e[0],e[1],e[2],['#4ab8e8','#1a78b8','#0e4a7a']));if(th===2)for(const[lx,ly]of[[-.5,-.2],[.4,.35],[.2,-.5]]){X.ell(e[0]+lx*e[2],e[1]+ly*e[3],4,2.4,'#3aa84a');X.disc(e[0]+lx*e[2]+1,e[1]+ly*e[3]-1,1.2,'#ff8ab8');}});
  ht.w.forEach(w=>{const hgt=5;c.fillStyle='rgba(0,0,0,.35)';c.fillRect(w[0]+3,w[1]+3,w[2],w[3]);const top=th===1?['#d8a070','#b07a48']:th===2?['#9a9aa8','#6a6a7a']:['#c89058','#9a6430'];c.fillStyle=X.lg(0,w[1]+w[3]-hgt,0,w[1]+w[3],th===2?['#5a5a6a','#3a3a48']:['#7a4a22','#4a2a12']);c.fillRect(w[0],w[1]+w[3]-hgt,w[2],hgt);X.rr(w[0],w[1]-1,w[2],w[3]-hgt+1,1.5,X.lg(w[0],w[1],w[0]+w[2],w[1]+w[3],top));c.fillStyle='rgba(255,255,255,.28)';c.fillRect(w[0]+1,w[1],w[2]-2,1);
   c.fillStyle='rgba(0,0,0,.18)';if(th===2){for(let y=w[1]+4;y<w[1]+w[3]-hgt;y+=6)for(let x=w[0]+((y/6)%2?3:0);x<w[0]+w[2];x+=7)c.fillRect(x,y,1,4);for(let y=w[1]+5;y<w[1]+w[3]-hgt;y+=6)c.fillRect(w[0],y,w[2],.8);}else if(w[2]>w[3])for(let x=w[0]+10;x<w[0]+w[2];x+=10)c.fillRect(x,w[1]+1,1,w[3]-hgt-1);else for(let y=w[1]+10;y<w[1]+w[3]-hgt;y+=10)c.fillRect(w[0]+1,y,w[2]-2,1);});
  X.rr(ht.s[0]-11,ht.s[1]-14,22,28,3,'rgba(30,80,40,.6)');X.rrs(ht.s[0]-10.5,ht.s[1]-13.5,21,27,3,'rgba(255,255,255,.35)',1);
  X.disc(ht.c[0],ht.c[1],20,'rgba(140,240,160,.18)');X.disc(ht.c[0],ht.c[1],12,'rgba(140,240,160,.15)');X.disc(ht.c[0],ht.c[1],6.5,'#e8e8e0');X.disc(ht.c[0],ht.c[1],5.5,'#0a0a0a');X.ell(ht.c[0],ht.c[1]+1.5,4.5,2.4,'#1e1e1e');
  if(th===0){for(const[x,y,r]of[[6,34,11],[314,36,12],[314,224,11],[6,222,10]]){X.shadow(x+4,y+6,r,r*.5,.35);X.disc(x,y,r,X.rg(x-r*.3,y-r*.3,1,x,y,r,['#7ad860','#3a9a3a','#1e5a24']));}}
  if(th===1){for(const[x,y]of[[7,48],[313,214],[313,44],[7,210]]){X.shadow(x+3,y+8,6,2,.35);X.rr(x-2.5,y-12,5,20,2.5,'#3a8a4a');X.rr(x-7,y-6,3,8,1.5,'#3a8a4a');X.rr(x+4,y-9,3,7,1.5,'#3a8a4a');c.fillStyle='rgba(255,255,255,.2)';c.fillRect(x-1.5,y-11,1,18);}}
  X.vignette(.35);};
 const lanterns=[[6,38],[314,38],[6,218],[314,218],[160,25]];
 g.draw=()=>{const c=A.c;X.cache('gd_r23_'+hi,bg);
  if(hi===2&&lo())lanterns.forEach(([x,y],i)=>{const f=.6+.2*Math.sin(A.t*.1+i*2);X.glow(x,y,26,'#ffb050',.4*f);X.stroke([[x,y-9],[x,y-5]],'#2a2a30',1);X.rr(x-3,y-5,6,8,2,'#ff9838');X.rr(x-2,y-4,4,6,1.5,'#ffe0a0');});
  ht.water.forEach(e=>{c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=.8;for(let k=0;k<3;k++){const ph=(A.t*.02+k/3)%1;c.globalAlpha=1-ph;c.beginPath();c.ellipse(e[0]+Math.sin(k*2)*e[2]*.3,e[1]+Math.cos(k*3)*e[3]*.3,2+ph*7,1+ph*3,0,0,6.283);c.stroke();}c.globalAlpha=1;});
  ripple.forEach(r=>{c.strokeStyle='rgba(200,240,255,'+(1-r.r/14).toFixed(2)+')';c.lineWidth=1;c.beginPath();c.ellipse(r.x,r.y,r.r,r.r*.5,0,0,6.283);c.stroke();});
  ht.bump.forEach(u=>{if(u.hit)u.hit--;const r=u[2]+(u.hit?1.5:0);X.shadow(u[0]+2,u[1]+3,r,r*.6,.4);X.disc(u[0],u[1],r,X.rg(u[0]-2,u[1]-2,1,u[0],u[1],r,['#ffe890','#ff9838','#a04a10']));X.disc(u[0],u[1],r*.45,u.hit?'#ffffff':'#ffcf3f');if(lo()&&u.hit)X.glow(u[0],u[1],r*2.4,'#ffcf3f',.6);});
  const fw=Math.sin(A.t*.15),cx=ht.c[0],cy=ht.c[1];X.stroke([[cx,cy],[cx+10,cy+4]],'rgba(0,0,0,.25)',1.4);X.stroke([[cx,cy],[cx,cy-24]],'#f0f0f0',1.4);X.poly([[cx+.8,cy-24],[cx+13,cy-20+fw],[cx+.8,cy-15]],X.lg(cx,0,cx+13,0,[PC[p],X.lt(PC[p],.7)]));T(String(hi+1),cx+6,cy-22,'#ffffff',1,'c');
  trail.forEach((t,i)=>{c.globalAlpha=.35*(1-i/8);X.disc(t[0],t[1],2.6-i*.25,'#ffffff');});c.globalAlpha=1;
  b.forEach((q,i)=>{if(done[i])return;X.shadow(q.x+1.5,q.y+2.5,3.6,2,.45);X.orb(q.x,q.y,3.3,'#ffffff');c.fillStyle='rgba(0,0,0,.12)';c.fillRect(q.x-1,q.y,1,1);c.fillRect(q.x+1,q.y+1,1,1);c.strokeStyle=PC[i];c.lineWidth=1.2;c.beginPath();c.arc(q.x,q.y,4.6,0,6.283);c.stroke();if(i===p&&!wait&&lo())X.glow(q.x,q.y,10,PC[i],.35);});
  const q=b[p];if(Math.hypot(q.vx,q.vy)<=.05&&!wait&&!done[p]){const L_=chg?20+pow*36:46;for(let i=1;i<=7;i++){const r=i*L_/7;X.disc(q.x+Math.cos(ang[p])*r,q.y+Math.sin(ang[p])*r,1.6-i*.13,X.rgba(i%2?'#ffffff':PC[p],.9));}const tx=q.x+Math.cos(ang[p])*(L_+5),ty=q.y+Math.sin(ang[p])*(L_+5),a=ang[p];X.poly([[tx+Math.cos(a)*4,ty+Math.sin(a)*4],[tx+Math.cos(a+2.4)*4,ty+Math.sin(a+2.4)*4],[tx+Math.cos(a-2.4)*4,ty+Math.sin(a-2.4)*4]],PC[p]);
   if(chg){c.lineWidth=3.5;c.strokeStyle='rgba(0,0,0,.5)';c.beginPath();c.arc(q.x,q.y,10,-1.57,4.71);c.stroke();c.strokeStyle=pow>.8?'#ff4f6d':pow>.45?'#ffcf3f':'#3ddc84';c.lineWidth=2.4;c.beginPath();c.arc(q.x,q.y,10,-1.57,-1.57+pow*6.283);c.stroke();}}
  fx.draw();const tot=i=>st[i].reduce((a,cc)=>a+cc);X.bar();X.ot(A.nm(0)+' '+tot(0),6,5,PC[0],1);X.ot(tot(1)+' '+A.nm(1),W-6,5,PC[1],1,'r');X.ot('HOLE '+(hi+1)+'/3  '+ht.n+'  PAR '+ht.par,160,5,'#fff3d6',1,'c');
  for(let h=0;h<3;h++)for(let i=0;i<2;i++){const x=58+h*14+(i?166:0);X.rr(x-5,12,10,8,2,h===hi?'rgba(255,255,255,.18)':'rgba(0,0,0,.3)');T(h<hi||(h===hi&&st[i][h])?String(st[i][h]):'-',x,13,h<hi?(st[i][h]<HO[h].par?'#3ddc84':st[i][h]>HO[h].par?'#ff9a9a':'#fff3d6'):'#c8c8d8',1,'c');}
  if(!wait)tag(A.nm(p)+' TO PUTT',PC[p],224);if(wait){X.rr(100,100,120,26,5,'rgba(8,20,12,.8)');X.rrs(100.5,100.5,119,25,5,'#3ddc84',1);X.ot('HOLE '+(hi+1)+' DONE',160,108,'#ffcf3f',2,'c');}};
 return g;}});
})();
