(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0);

/* ---- SPACE DEFENDER ---- */
A.add({id:'defender',name:'SPACE DEFENDER',cat:'CLASSICS',how:'FLY LEFT/RIGHT. A FIRES. B IS A SMART BOMB. SAVE THE PODS. GRAB FLOATING SUPPLIES.',make(){
 const g={over:null,score:0},fx=X.fx();let p={x:100,y:120,d:1,vx:0},en=[],bl=[],pods=[],lives=3,inv=0,t=0,cam=0,bombs=3,bt=0,cam0=0;
 /* supplies float in screen space and slide with the camera, so they stay put in the world */
 const sup=X.supplies({area:[40,40,280,180],vx:()=>-(cam-cam0),every:480,fx,kinds:{life:()=>{if(lives<5){lives++;return'+1 SHIP';}g.score+=100;return'+100';},bomb:()=>{if(bombs<5){bombs++;return'+1 SMART BOMB';}g.score+=100;return'+100';}},need:()=>({life:lives<=1?'now':false,bomb:bombs===0})});for(let i=0;i<6;i++)pods.push({x:rnd(1200),y:200,v:0});
 g.update=()=>{t++;const k=A.in(0);if(ax(k))p.d=ax(k);p.vx=(p.vx+ax(k)*.3)*.94;p.x+=p.vx;p.y=cl(p.y+ay(k)*2.5,30,200);if(inv>0)inv--;cam0=cam;cam+=(p.x-160+p.d*60-cam)*.2;sup.update(p.x-cam,p.y);
  if(A.fire(6)){bl.push({x:p.x+p.d*10,y:p.y,vx:p.d*7+p.vx,t:40});S('shoot');}if(t===30||t%Math.max(30,90-(t/100|0))===0)en.push({x:p.x+(Math.random()<.5?-400:400),y:30+rnd(100),vx:0,vy:0,c:0});
  // smart bomb: every lander and mutant on screen goes, and any pod they carried drops home
  if(bt>0)bt--;if(A.hit(0).b&&bombs>0){bombs--;bt=24;S('boom');fx.flash('#ffffff',12);A.shake=8;for(const e of en)if(Math.abs(e.x-cam-160)<180){e.dead=1;g.score+=50;if(e.c){e.c.v=2;}fx.spark(e.x-cam,e.y,e.mut?'#ff6aff':'#7dff6a',10,3);}}
  bl.forEach(b=>{b.x+=b.vx;b.t--;});bl=bl.filter(b=>b.t>0);
  for(const e of en){if(e.dead)continue;const tg=e.mut?null:pods.find(q=>q.v===0&&Math.abs(q.x-e.x)<200);if(tg&&!e.c){e.vx=(tg.x-e.x)*.01;e.vy=(tg.y-e.y)*.01;if(Math.abs(tg.x-e.x)<6&&Math.abs(tg.y-e.y)<8){e.c=tg;tg.v=1;}}else if(e.c){e.vy=-.8;e.c.x=e.x;e.c.y=e.y+8;if(e.y<0){e.dead=1;pods.splice(pods.indexOf(e.c),1);S('lose');fx.flash(K.r,6);en.push({x:e.x,y:24,vx:0,vy:0,c:0,mut:1});fx.pop(e.x-cam,30,'MUTANT!','#ff6aff');}}else if(e.mut){e.vx=cl((p.x-e.x)*.03,-2.4,2.4)+Math.sin(t*.2+e.y)*.6;e.vy=cl((p.y-e.y)*.04,-1.6,1.6)+Math.cos(t*.23+e.x)*.5;}else{e.vx=(p.x-e.x)*.005;e.vy=(p.y-e.y)*.01;}e.x+=e.vx;e.y+=e.vy;
   for(const b of bl)if(Math.abs(b.x-e.x)<8&&Math.abs(b.y-e.y)<8){e.dead=1;b.t=0;g.score+=e.c?150:e.mut?100:50;if(e.c){e.c.v=2;fx.pop(e.x-cam,e.y-10,'RESCUE!',K.g);}S('hit');fx.spark(e.x-cam,e.y,'#7dff6a',12,2.5);fx.ring(e.x-cam,e.y,'#bfffa0',16,12);}
   if(inv===0&&Math.abs(p.x-e.x)<10&&Math.abs(p.y-e.y)<8){e.dead=1;lives--;inv=90;S('boom');fx.flash(K.r,8);fx.spark(p.x-cam,p.y,K.c,18,3);if(lives<=0)g.over='DEFEATED';}}
  en=en.filter(e=>!e.dead);pods.forEach(q=>{if(q.v===2){q.y+=1.5;if(q.y>=200){q.y=200;q.v=0;g.score+=100;S('coin');fx.pop(q.x-cam,190,'+100',K.y);}}});if(!pods.length)g.over='PODS LOST';};
 g.draw=()=>{X.cache('defsky2',()=>{const c=A.c;X.sky(['#02010a','#0a0828','#1c0f3e','#3a1848'],H);X.glow(220,60,110,'#6a2aba',.28);X.glow(60,140,100,'#2a6aba',.2);X.glow(140,170,120,'#ff5a8a',.08);
   for(let i=0;i<5;i++){c.globalAlpha=.10;c.fillStyle=['#7a4aff','#3aa0ff','#ff4aa8','#4affd0','#a04aff'][i];c.beginPath();for(let x=0;x<=W;x+=8){const y=70+i*9+Math.sin(x*.025+i*1.7)*12+Math.sin(x*.06+i)*4;x?c.lineTo(x,y):c.moveTo(x,y);}for(let x=W;x>=0;x-=8){const y=86+i*9+Math.sin(x*.025+i*1.7)*12+Math.sin(x*.06+i)*4;c.lineTo(x,y);}c.fill();}c.globalAlpha=1;
   X.glow(256,52,40,'#ffb070',.25);c.strokeStyle='rgba(255,220,180,.3)';c.lineWidth=2;c.beginPath();c.ellipse(256,54,38,6,-.2,Math.PI,6.283);c.stroke();
   c.save();c.beginPath();c.arc(256,52,22,0,6.283);c.clip();X.disc(256,52,22,X.rg(248,44,2,256,52,22,['#ffd8b0','#d87a50','#6a2a3a']));c.globalAlpha=.3;for(let k=0;k<6;k++){c.fillStyle=k%2?'#ffe0c0':'#8a3a38';c.fillRect(230,36+k*5.5,52,2.2);}c.globalAlpha=1;X.disc(262,58,22,'rgba(20,0,30,.35)');c.restore();
   c.strokeStyle='rgba(255,225,190,.65)';c.lineWidth=2;c.beginPath();c.ellipse(256,54,38,6,-.2,0,Math.PI);c.stroke();});const c=A.c;X.stars(60,6,cam*.2,0,190,.9);X.stars(25,13,cam*.5,0,190,.6);
  X.hills(198,40,'#3a2060',cam*.2,.016,9);X.hills(206,34,'#2a1a4a',cam*.35,.02,2);X.hills(212,22,'#1a1036',cam*.7,.035,6);
  // a far city on the horizon, its windows lit
  for(let i=0;i<26;i++){const bw=10+(i*37)%14,bh=14+(i*53)%30,x=((i*41-cam*.55)%560+560)%560-120;if(x>W||x+bw<0)continue;c.fillStyle='#1c1238';c.fillRect(x,208-bh,bw,bh);c.fillStyle='rgba(255,210,120,.55)';for(let wy=208-bh+3;wy<205;wy+=4)for(let wx=x+2;wx<x+bw-2;wx+=3)if(((wx*7+wy*13+i)|0)%5===0)c.fillRect(wx,wy,1,1.5);}
  X.vg(0,208,W,32,['#2a1a50','#120a28']);c.fillStyle='rgba(255,200,120,.6)';for(let i=0;i<40;i++){const x=((i*53-cam)%640+640)%640-160;if(x>-2&&x<W)c.fillRect(x,212+(i*7)%10,1.5,1.5);}
  pods.forEach(q=>{const x=q.x-cam;if(x>-10&&x<W+10){X.glow(x,q.y-5,9,'#3dff8b',.35);X.rr(x-3.5,q.y-10,7,10,3,X.lg(0,q.y-10,0,q.y,['#c0ffd0','#3ddc84','#1a7a4a']));X.disc(x,q.y-12,2.6,'#f1c7a3');if(q.v===1&&A.t%10<5)X.ot('HELP',Math.max(10,Math.min(W-10,x)),q.y-24,K.y,1,'c');}});
  en.forEach(e=>{const x=e.x-cam;if(x<-20||x>W+20)return;if(e.mut){X.glow(x,e.y,13,'#ff4fd8',.4);X.ell(x,e.y,8,4,X.lg(0,e.y-4,0,e.y+4,['#ffc0f4','#d02ab0','#5a0a4a']));X.disc(x,e.y-2,3,'#ffe0ff');X.disc(x-3,e.y+1,1,'#fff');X.disc(x+3,e.y+1,1,'#fff');for(let i=0;i<4;i++)c.fillRect(x-6+i*4,e.y+3+((A.t>>2)+i)%2,1.2,3);return;}
   const tgp=!e.c&&pods.find(q=>q.v===0&&Math.abs(q.x-e.x)<14&&q.y-e.y<70);if(tgp||e.c){c.globalAlpha=.22+.1*Math.sin(A.t*.4);X.poly([[x-3,e.y+3],[x+3,e.y+3],[x+9,(e.c?e.c.y:tgp.y)+2],[x-9,(e.c?e.c.y:tgp.y)+2]],'#7dff9a');c.globalAlpha=1;}
   X.glow(x,e.y,12,'#7dff6a',.3);X.ell(x,e.y,9,3.5,X.lg(0,e.y-3,0,e.y+3,['#c8ffb0','#4ac040','#1a5a1a']));X.ell(x,e.y-3,4.5,3.5,'rgba(200,255,255,.8)');c.fillStyle='#1a3a1a';c.fillRect(x-7,e.y+2,1.2,4);c.fillRect(x+6,e.y+2,1.2,4);for(let i=-1;i<=1;i++)X.disc(x+i*4,e.y+.5,.9,(A.t>>2)%3===i+1?K.y:'#ff6060');if(e.c)X.stroke([[x,e.y+3],[x,e.y+8]],'rgba(120,255,160,.6)',2);});
  bl.forEach(b=>{const x=b.x-cam;X.glow(x,b.y,6,'#ffd060',.6);X.stroke([[x,b.y],[x-Math.sign(b.vx)*12,b.y]],'#fff0a0',1.6);});
  if(!g.tr)g.tr=[];g.tr.unshift([p.x,p.y,p.d]);if(g.tr.length>16)g.tr.pop();if(Math.abs(p.vx)>.6)g.tr.forEach((q,i)=>{if(i<2)return;c.globalAlpha=(1-i/16)*.5;X.rr(q[0]-cam-q[2]*10-1.5,q[1]-1,3,2,1,i<6?'#ffd080':'#ff6a3a');});c.globalAlpha=1;
  if(inv%8<5){const x=p.x-cam,d=p.d,y=p.y;if(Math.abs(p.vx)>.3){const fl=6+rnd(4)+Math.abs(p.vx)*2;X.glow(x-d*11,y,8,'#ff8030',.6);X.poly([[x-d*9,y-2],[x-d*(9+fl),y],[x-d*9,y+2]],'#ffb040');}
   X.poly([[x+d*13,y+1],[x-d*9,y-5],[x-d*6,y],[x-d*9,y+5]],X.lg(0,y-5,0,y+5,['#e8ffff','#4ad0e0','#1a6a8a']));X.poly([[x+d*2,y-2],[x+d*8,y],[x+d*2,y+1]],'#1a2a4a');X.poly([[x-d*4,y-3],[x-d*9,y-8],[x-d*7,y-3]],'#ff4f6d');}
  sup.draw();fx.draw();X.bar('SCORE '+g.score,'PODS '+pods.length);for(let i=0;i<bombs;i++)X.disc(W-120-i*8,9,2.6,'#ffcf3f');if(bt>0){c.globalAlpha=bt/24;A.ring(160,120,(24-bt)*10,'#ffffff');c.globalAlpha=1;}for(let i=0;i<lives;i++)X.heart(W-74-i*11,8,1,K.c);
  X.panel(98,222,124,12,K.c);pods.forEach(q=>{c.fillStyle='#3dff8b';c.fillRect(100+((q.x%1200+1200)%1200)/10,225,2,6);});en.forEach(e=>{c.fillStyle='#ff6060';c.fillRect(100+((e.x%1200+1200)%1200)/10,225,2,6);});c.fillStyle='#ffffff';c.fillRect(100+((p.x%1200+1200)%1200)/10,224,2,8);};
 return g;}});

/* ---- BUBBLE POP ---- */
A.add({id:'bubbles',name:'BUBBLE POP',cat:'CLASSICS',how:'LEFT/RIGHT AIM. A SHOOTS. MATCH 3 TO POP.',make(){
 const g={over:null,score:0},CW=14,CO=['#ff4f6d','#ffcf3f','#3ddc84','#4dabff','#c86dff'],fx=X.fx();let grid={},ang=-1.57,sh=null,nxt=ri(5),shots=0,falls=[],kick=0;
 const key=(c,r)=>c+','+r;const pos=(c,r)=>[20+c*20+(r%2?10:0),20+r*17];
 for(let r=0;r<5;r++)for(let c=0;c<CW-(r%2);c++)grid[key(c,r)]=ri(5);
 const nb=(c,r)=>r%2?[[c-1,r],[c+1,r],[c,r-1],[c+1,r-1],[c,r+1],[c+1,r+1]]:[[c-1,r],[c+1,r],[c-1,r-1],[c,r-1],[c-1,r+1],[c,r+1]];
 const flood=(c,r,same)=>{const seen=new Set(),st=[[c,r]],col=grid[key(c,r)];while(st.length){const[x,y]=st.pop(),k=key(x,y);if(seen.has(k)||!(k in grid))continue;if(same&&grid[k]!==col)continue;seen.add(k);nb(x,y).forEach(n=>st.push(n));}return seen;};
 g.update=()=>{if(kick)kick--;falls.forEach(f=>{f.vy+=.25;f.x+=f.vx;f.y+=f.vy;});falls=falls.filter(f=>f.y<H+12);
  if(sh){sh.x+=sh.vx;sh.y+=sh.vy;if(sh.x<8||sh.x>W-8){sh.vx*=-1;S('blip');}let land=sh.y<24;for(const k in grid){const[c,r]=k.split(',').map(Number),[px,py]=pos(c,r);if(Math.hypot(px-sh.x,py-sh.y)<18){land=true;break;}}
   if(land){let r=Math.round((sh.y-20)/17);r=Math.max(0,r);let c=Math.round((sh.x-20-(r%2?10:0))/20);c=cl(c,0,CW-1-(r%2));while(key(c,r) in grid)r++;grid[key(c,r)]=sh.col;const grp=flood(c,r,true);
    if(grp.size>=3){grp.forEach(k=>{const[cc,rr]=k.split(',').map(Number),[px,py]=pos(cc,rr);fx.spark(px,py,CO[grid[k]],6,2.5);fx.ring(px,py,CO[grid[k]],12,12);delete grid[k];});g.score+=grp.size*10;S('score');fx.pop(sh.x,sh.y,'+'+grp.size*10,K.w);
     const anch=new Set();for(const k in grid)if(k.endsWith(',0'))flood(...k.split(',').map(Number),false).forEach(x=>anch.add(x));let dropped=0;for(const k in grid)if(!anch.has(k)){const[cc,rr]=k.split(',').map(Number),[px,py]=pos(cc,rr);falls.push({x:px,y:py,vx:rnd(2)-1,vy:-rnd(2),c:grid[k]});delete grid[k];g.score+=20;dropped++;}if(dropped)fx.pop(160,120,'DROP x'+dropped,K.y);}else S('hit');
    sh=null;shots++;if(shots%6===0){const ng={};for(const k in grid){const[c,r]=k.split(',').map(Number);ng[key(c,r+1)]=grid[k];}grid=ng;for(let c=0;c<CW;c++)grid[key(c,0)]=ri(5);A.shake=3;}
    if(Object.keys(grid).some(k=>+k.split(',')[1]>=11))g.over='OVERFLOW';if(!Object.keys(grid).length)g.over='BOARD CLEAR! WIN';}return;}
  const k=A.in(0);ang=cl(ang+ax(k)*.03,-2.9,-.25);if(A.hit(0).a){sh={x:160,y:222,vx:Math.cos(ang)*5,vy:Math.sin(ang)*5,col:nxt};nxt=ri(5);S('shoot');kick=8;}};
 const bub=(x,y,col,r)=>{r=r||9;X.disc(x,y+1.5,r,'rgba(0,0,0,.25)');X.disc(x,y,r,X.rg(x-r*.35,y-r*.4,1,x,y,r,[X.lt(col,1.6),col,X.lt(col,.55)]));X.ell(x-r*.35,y-r*.42,r*.35,r*.22,'rgba(255,255,255,.75)',-.6);A.c.strokeStyle=X.rgba(col,.9);A.c.lineWidth=.6;A.c.beginPath();A.c.arc(x,y,r-.3,0,6.2832);A.c.stroke();};
 g.draw=()=>{X.cache('bubbg',()=>{X.sky(['#1a2a5a','#2a1a4a','#100820']);X.glow(80,80,120,'#3a6aff',.18);X.glow(260,160,110,'#ff3a9a',.14);for(let i=0;i<24;i++)A.ring((i*67)%W,(i*41)%200,3+(i%4)*3,'rgba(160,200,255,.12)');X.vg(0,0,4,H,['#6a7ab0','#2a3060']);X.vg(W-4,0,4,H,['#6a7ab0','#2a3060']);});const c=A.c;
  const lim=20+10.5*17;c.fillStyle=X.rgba('#ff4f6d',.25+.15*Math.sin(A.t*.1));c.fillRect(4,lim,W-8,1);
  for(const k in grid){const[cc,r]=k.split(',').map(Number),[x,y]=pos(cc,r);bub(x,y,CO[grid[k]]);}falls.forEach(f=>bub(f.x,f.y,CO[f.c],8));
  if(!sh){let x=160,y=222,vx=Math.cos(ang),vy=Math.sin(ang);for(let i=1;i<26;i++){x+=vx*7;y+=vy*7;if(x<8||x>W-8)vx=-vx;if(y<20)break;c.globalAlpha=1-i/28;X.disc(x,y,1.3,'#ffffff');}c.globalAlpha=1;}
  X.disc(160,232,22,X.rg(160,226,2,160,232,22,['#8a9ad0','#3a4a80','#1a2040']));c.save();c.translate(160,222);c.rotate(ang+1.5708);c.fillStyle=X.lg(-5,0,5,0,['#5a6aa0','#c8d0f0','#5a6aa0']);c.fillRect(-5,-18+kick*.5,10,16);c.restore();bub(160,222,CO[sh?nxt:nxt]);if(sh)bub(sh.x,sh.y,CO[sh.col]);
  X.panel(4,224,96,14,K.y);T('SCORE '+g.score,10,229,K.y,1);X.panel(232,224,84,14,K.c);T('DROP IN '+(6-shots%6),240,229,K.c,1);fx.draw();};
 return g;}});

/* ---- KEY QUEST ---- */
A.add({id:'keyquest',name:'KEY QUEST',cat:'CLASSICS',how:'GRAB EVERY KEY, THEN THE DOOR. A JUMPS. SPIKES HURT.',make(){
 const g={over:null,score:0},fx=X.fx();let lvl=0,p,pl,keys,spikes,door,lives=3,coy=0,buf=0,face=1,run=0;
 const build=()=>{lvl++;pl=[{x:0,y:220,w:W},{x:20,y:170,w:80},{x:140,y:150,w:70},{x:240,y:170,w:70},{x:60,y:110,w:60},{x:180,y:100,w:90},{x:10,y:60,w:70},{x:220,y:50,w:80}];keys=[];for(let i=0;i<4+Math.min(3,lvl);i++){const q=pl[1+ri(pl.length-1)];keys.push({x:q.x+10+rnd(q.w-20),y:q.y-10});}spikes=[];for(let i=0;i<lvl+1;i++){const q=pl[ri(pl.length)];spikes.push({x:q.x+10+rnd(Math.max(1,q.w-30)),y:q.y});}door={x:260,y:50};p={x:20,y:220,vy:0};};build();
 g.update=()=>{const k=A.in(0);if(ax(k)){face=ax(k);run+=.3;}p.x=cl(p.x+ax(k)*2.2,6,W-6);if(A.hit(0).a)buf=8;else if(buf)buf--;const on=pl.find(q=>p.vy>=0&&Math.abs(p.y-q.y)<4&&p.x>=q.x&&p.x<=q.x+q.w);if(on){p.y=on.y;p.vy=0;coy=6;}else{p.vy+=.25;if(coy)coy--;}
  if(buf&&coy){p.vy=-5.4;S('jump');buf=0;coy=0;fx.spark(p.x,p.y,'#c8b8e8',4,1.2);}const oy=p.y;p.y+=p.vy;if(p.vy>0){const q=pl.find(q=>oy<=q.y&&p.y>=q.y&&p.x>=q.x&&p.x<=q.x+q.w);if(q){p.y=q.y;p.vy=0;}}
  keys=keys.filter(kk=>{if(Math.abs(kk.x-p.x)<9&&Math.abs(kk.y-(p.y-10))<12){g.score+=50;S('coin');fx.spark(kk.x,kk.y,K.y,10,2);fx.pop(kk.x,kk.y-10,'+50',K.y);if(keys.length===1)fx.ring(door.x,door.y-11,K.g,30);return false;}return true;});
  if(spikes.some(s=>Math.abs(s.x-p.x)<9&&Math.abs(s.y-p.y)<6)){lives--;S('boom');fx.flash(K.r,8);fx.debris(p.x,p.y-10,'#2fd6c3',8,2);if(lives<=0){g.over='GAME OVER';return;}p={x:20,y:220,vy:0};}
  if(!keys.length&&Math.abs(door.x-p.x)<12&&Math.abs(door.y-p.y)<6){g.score+=200;S('win');fx.flash('#ffffff',8);build();}};
 const bg=()=>{X.vg(0,0,W,H,['#2a1e48','#1a1230']);const c=A.c;for(let y=0;y<H;y+=10)for(let x=-(y/10%2)*10;x<W;x+=20){c.fillStyle=((x*7+y*3)%5)<2?'#2e2250':'#271c44';c.fillRect(x+1,y+1,18,8);}c.fillStyle='rgba(0,0,0,.25)';for(let y=0;y<H;y+=10)c.fillRect(0,y,W,1);X.vignette(.5);
  for(const tx of[120,300,40]){c.fillStyle='#5a4a3a';c.fillRect(tx-2,tx===40?118:tx===120?70:120,4,10);}};
 g.draw=()=>{X.cache('kqbg',bg);const c=A.c;for(const[tx,ty]of[[120,70],[300,120],[40,118]]){const f=Math.sin(A.t*.3+tx)*1.5;X.glow(tx,ty-4,34+f*3,'#ff9a30',.25);X.poly([[tx-3,ty],[tx,ty-9-f],[tx+3,ty]],X.lg(0,ty-9,0,ty,['#fff0a0','#ff8020']));}
  pl.forEach(q=>{X.shadow(q.x+q.w/2,q.y+10,q.w/2,3,.25);X.block(q.x,q.y,q.w,8,'#7a6aa8',2);c.fillStyle='rgba(0,0,0,.2)';for(let x=q.x+12;x<q.x+q.w;x+=14)c.fillRect(x,q.y+2,1,6);c.fillStyle='#5ab04a';for(let x=q.x+2;x<q.x+q.w-2;x+=5)c.fillRect(x,q.y,3,1.5+(x%3));});
  spikes.forEach(s=>{for(let i=0;i<3;i++)X.poly([[s.x-6+i*6,s.y],[s.x-3+i*6,s.y-8],[s.x+i*6,s.y]],X.lg(s.x-6+i*6,0,s.x+i*6,0,['#8a8aa0','#f0f0ff','#6a6a80']));X.glow(s.x+3,s.y-4,8,'#ff3040',.15);});
  keys.forEach((kk,i)=>{const b=Math.sin(A.t*.08+i)*2,y=kk.y+b;X.glow(kk.x,y,10,K.y,.35);A.c.strokeStyle='#ffcf3f';A.c.lineWidth=1.6;A.c.beginPath();A.c.arc(kk.x,y-4,2.6,0,6.2832);A.c.stroke();c.fillStyle='#ffcf3f';c.fillRect(kk.x-.8,y-2,1.8,8);c.fillRect(kk.x,y+3,3,1.6);c.fillRect(kk.x,y+5.5,2.4,1.4);if((A.t+i*20)%60<6){c.fillStyle='#fff';c.fillRect(kk.x-3,y-6,1,1);}});
  const open=!keys.length;X.rr(door.x-9,door.y-25,18,25,4,'#4a3a5a');X.rr(door.x-7,door.y-23,14,23,3,open?X.lg(0,door.y-23,0,door.y,['#c0ffd0','#3ddc84']):X.lg(0,door.y-23,0,door.y,['#9a6a3a','#5b3a1e']));if(open)X.glow(door.x,door.y-11,22,K.g,.4);else{c.fillStyle='rgba(0,0,0,.25)';c.fillRect(door.x-.5,door.y-23,1,23);}X.disc(door.x+4,door.y-11,1.4,K.y);
  const air=p.vy!==0;A.person(p.x,p.y,{s:.62,c:'#2fd6c3',pants:'#3a3a6a',st:air?1:run,d:face,arm1:air?-2.4:undefined,arm2:air?2.4:undefined,id:4});
  fx.draw();X.bar('SCORE '+g.score,'KEYS '+keys.length,'LEVEL '+lvl);for(let i=0;i<lives;i++)X.heart(W-74-i*11,8,1);};
 return g;}});

/* ---- TUNNEL DIGGER ---- */
A.add({id:'digger',name:'TUNNEL DIGGER',cat:'CLASSICS',how:'DIG THROUGH DIRT. A INFLATES NEARBY MONSTERS. CLEAR THEM ALL.',make(){
 const g={over:null,score:0},GW=20,GH=12,CS=16,OX=0,OY=32,fx=X.fx();let m,p,mons,lives=3,lvl=0,fr=0,pump=0,pumpT=null;
 const build=()=>{lvl++;m=[];for(let y=0;y<GH;y++){m.push([]);for(let x=0;x<GW;x++)m[y].push(y===0?0:1);}p={x:10,y:0,mv:0,fx:1,fy:0,px:10,py:0};mons=[];for(let i=0;i<2+lvl;i++){const x=ri(GW),y=2+ri(GH-2);mons.push({x,y,mv:0,inf:0,px:x,py:y});for(let dx=-1;dx<=1;dx++)if(m[y][cl(x+dx,0,GW-1)])m[y][cl(x+dx,0,GW-1)]=0;}};build();
 g.update=()=>{if(fr>0)fr--;if(pump)pump--;const k=A.in(0);if(p.mv>0)p.mv--;else{p.px=p.x;p.py=p.y;const dx=ax(k),dy=dx?0:ay(k);if(dx||dy){p.fx=dx;p.fy=dy;const nx=p.x+dx,ny=p.y+dy;if(nx>=0&&ny>=0&&nx<GW&&ny<GH){p.x=nx;p.y=ny;p.mv=m[ny][nx]?8:5;if(m[ny][nx]){m[ny][nx]=0;g.score++;fx.debris(OX+nx*CS+8,OY+ny*CS+8,'#c88a4a',3,1.2);}}}}
  if(A.hit(0).a){pump=10;const t=mons.find(q=>q.x===p.x+p.fx&&q.y===p.y+p.fy||q.x===p.x+2*p.fx&&q.y===p.y+2*p.fy);pumpT=t||null;if(t){t.inf+=1;S('blip');if(t.inf>=4){mons.splice(mons.indexOf(t),1);g.score+=100;S('score');const cx=OX+t.x*CS+8,cy=OY+t.y*CS+8;fx.spark(cx,cy,K.r,16,3);fx.ring(cx,cy,'#ffffff',24);fx.pop(cx,cy-12,'+100',K.y);A.shake=4;pumpT=null;}}}
  for(const q of mons){if(q.inf>0){if(A.t%30===0)q.inf--;continue;}if(q.mv>0){q.mv--;continue;}q.mv=Math.max(6,14-lvl*2);q.px=q.x;q.py=q.y;const ds=[[1,0],[-1,0],[0,1],[0,-1]].filter(d=>{const x=q.x+d[0],y=q.y+d[1];return x>=0&&y>=0&&x<GW&&y<GH&&!m[y][x];});if(!ds.length)continue;ds.sort((a,b)=>Math.hypot(q.x+a[0]-p.x,q.y+a[1]-p.y)-Math.hypot(q.x+b[0]-p.x,q.y+b[1]-p.y));const d=Math.random()<.65?ds[0]:ds[ri(ds.length)];q.x+=d[0];q.y+=d[1];
   if(q.x===p.x&&q.y===p.y){lives--;S('boom');fx.flash(K.r,8);if(lives<=0){g.over='GAME OVER';return;}p={x:10,y:0,mv:0,fx:1,fy:0,px:10,py:0};fr=60;}}
  if(!mons.length){g.score+=500;S('win');fx.flash('#ffffff',8);build();}};
 const DC=['#c8823a','#b06a2a','#8a5226','#6a3e1e'];
 const dirt=()=>{const c=A.c;X.sky(['#2a64c8','#5aa2ec','#a8dcff'],OY);X.disc(280,14,9,'#fff3c0');X.glow(280,14,30,'#fff0a0',.45);X.hills(OY+2,14,'#5a9ad0',0,.035,2);X.hills(OY+2,9,'#3f8a46',40,.06,5);
  for(let i=0;i<4;i++){const x=30+i*80,y=12+(i%2)*6;X.disc(x,y+1,6,'#d0e4f4');X.disc(x+8,y-1,7,'#ffffff');X.disc(x+15,y+1,5,'#e8f2fc');X.disc(x+4,y-2,5,'#ffffff');}
  for(let L=0;L<4;L++){const col=DC[L];X.vg(0,OY+L*3*CS,W,3*CS,[X.lt(col,1.08),col,X.lt(col,.9)]);}
  for(let L=1;L<4;L++){const y=OY+L*3*CS;c.beginPath();c.moveTo(0,y);for(let x=0;x<=W;x+=8)c.lineTo(x,y+Math.sin(x*.07+L*2)*1.6);c.strokeStyle='rgba(0,0,0,.22)';c.lineWidth=1.4;c.stroke();c.beginPath();c.moveTo(0,y+1.5);for(let x=0;x<=W;x+=8)c.lineTo(x,y+1.5+Math.sin(x*.07+L*2)*1.6);c.strokeStyle='rgba(255,220,170,.08)';c.lineWidth=1;c.stroke();}
  for(let i=0;i<420;i++){const k=(Math.imul(i+1,2654435761)>>>8),x=k%W,y=OY+3+((k>>9)%(GH*CS-4)),r=.6+(k>>4)%3*.45;X.ell(x,y,r*1.3,r,i%3?'rgba(60,30,10,.32)':'rgba(255,225,180,.16)',(k%7)*.4);}
  for(let i=0;i<26;i++){const k=(Math.imul(i+91,2246822519)>>>7),x=k%W,y=OY+20+((k>>10)%(GH*CS-26)),r=1.8+(k>>3)%3;X.ell(x+.6,y+1,r*1.2,r*.8,'rgba(0,0,0,.25)');X.ell(x,y,r*1.2,r*.85,y>OY+110?'#6a6470':'#8a7a68');X.ell(x-r*.4,y-r*.35,r*.45,r*.25,'rgba(255,255,255,.35)');}
  for(let i=0;i<9;i++){const x=12+i*37+(i*13)%9;X.stroke([[x,OY],[x+2,OY+6+i%3*3],[x-1,OY+12+i%4*2]],'rgba(90,60,30,.55)',1);}
  X.stroke([[60,OY+150],[66,OY+148],[72,OY+151]],'rgba(240,230,200,.35)',1.4);X.disc(60,OY+150,1.2,'rgba(240,230,200,.35)');X.disc(72,OY+151,1.2,'rgba(240,230,200,.35)');X.ell(250,OY+168,5,3,'rgba(240,230,200,.18)');A.ring(250,OY+168,2.5,'rgba(240,230,200,.3)');
  X.vg(0,OY+CS*GH,W,H,['#3a200e','#1e0e06']);X.vg(0,OY-3,W,5,['#6ae05a','#3aa03a','#2a7a2a']);for(let x=1;x<W;x+=3){const h=2+(x*7)%4;X.stroke([[x,OY],[x+((x%5)-2)*.4,OY-h]],x%2?'#5ad04a':'#7ae86a',1);}};
 g.draw=()=>{X.cache('digdirt2',dirt);const c=A.c,tg=X.lg(0,OY,0,OY+GH*CS,['#2a160c','#1a0c06','#120804']),dd=(x,y)=>x>=0&&y>=0&&x<GW&&y<GH&&m[y][x];
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){if(m[y][x])continue;const X0=OX+x*CS,Y0=OY+y*CS;c.fillStyle=tg;c.fillRect(X0,Y0,CS,CS);
   if(y===0||dd(x,y-1)){c.fillStyle='rgba(0,0,0,.4)';c.fillRect(X0,Y0,CS,4);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(X0,Y0+4,CS,2);}if(dd(x-1,y)){c.fillStyle='rgba(0,0,0,.28)';c.fillRect(X0,Y0,3,CS);}if(dd(x+1,y)){c.fillStyle='rgba(0,0,0,.18)';c.fillRect(X0+CS-2,Y0,2,CS);}
   if(dd(x,y+1)){c.fillStyle='rgba(120,70,30,.5)';c.fillRect(X0,Y0+CS-2,CS,2);c.fillStyle='rgba(255,200,140,.18)';c.fillRect(X0,Y0+CS-2,CS,.8);}if(((x*7+y*13)%5)===0){c.fillStyle='rgba(255,200,140,.08)';c.fillRect(X0+5,Y0+CS-4,2,1);}}
  c.fillStyle='rgba(0,0,0,.25)';c.fillRect(0,OY,W,1);
  mons.forEach(q=>{const t=q.inf?1:1-q.mv/Math.max(6,14-lvl*2),x=OX+(q.px+(q.x-q.px)*t)*CS+8,y=OY+(q.py+(q.y-q.py)*t)*CS+8,s=6+q.inf*2.5+Math.sin(A.t*.3)*.4;X.shadow(x,y+s*.8,s*.8,1.5,.3);if(q.inf)X.glow(x,y,s*2,'#ff9a5a',.25+q.inf*.06);X.ell(x-s*.5,y+s*.8,s*.35,s*.22,'#8a1a1a');X.ell(x+s*.5,y+s*.8,s*.35,s*.22,'#8a1a1a');X.orb(x,y,s,q.inf?'#ff8a5a':'#e83a3a');X.rr(x-s*.75,y-s*.45,s*1.5,s*.6,s*.3,'#fff8e0');X.disc(x-s*.3,y-s*.15,s*.18,'#111');X.disc(x+s*.3,y-s*.15,s*.18,'#111');c.fillStyle='#1a1a1a';c.fillRect(x-s*.75,y-s*.48,s*1.5,.8);});
  const t=p.mv?1-p.mv/8:1,pxx=OX+(p.px+(p.x-p.px)*t)*CS+8,pyy=OY+(p.py+(p.y-p.py)*t)*CS+8;
  if(pump&&pumpT){const tx=OX+pumpT.x*CS+8,ty=OY+pumpT.y*CS+8;X.stroke([[pxx,pyy],[tx,ty]],'#2a2a3a',2.6);X.stroke([[pxx,pyy],[tx,ty]],'#c8d8ff',1.2);X.glow(tx,ty,8,'#c8e8ff',.5);}else if(pump){X.stroke([[pxx,pyy],[pxx+p.fx*22,pyy+p.fy*22]],'rgba(255,255,255,.7)',1.2);}
  if(fr%8<5){c.save();c.translate(pxx,pyy);if(p.fx<0)c.scale(-1,1);X.shadow(0,7,6,1.5,.3);X.rr(-5,-3,10,10,3,X.lg(0,-3,0,7,['#ffffff','#c8d8ff']));X.disc(0,-4,4,'#f1c7a3');X.ell(0,-6,4.6,2.8,'#4dabff');c.fillStyle='#ffcf3f';c.fillRect(-1,-9,2,2);X.disc(1.8,-4,.8,'#111');c.fillStyle='#888';c.fillRect(4,0,5,2);c.restore();if(A.gfx!=='off')X.glow(pxx,pyy-9,14,'#ffe08a',.3);}
  fx.draw();X.bar('SCORE '+g.score,'LV '+lvl);for(let i=0;i<lives;i++)X.heart(W-48-i*11,8,1);};
 return g;}});

/* ---- MILLIPEDE ---- */
A.add({id:'millipede',name:'MILLIPEDE',cat:'CLASSICS',how:'MOVE. A FIRES. SHOOT THE CHAIN, IT SPLITS.',make(){
 const g={over:null,score:0},GW=32,GH=24,fx=X.fx();let mush=new Map(),segs=[],p={x:16,y:22},sh=null,lives=3,wave=0,t=0,ban=60;for(let i=0;i<30;i++)mush.set(ri(GW)+','+(1+ri(GH-6)),3);
 const spawn=()=>{wave++;for(let i=0;i<8+wave;i++)segs.push({x:i,y:0,d:1,h:i===0});};spawn();
 g.update=()=>{t++;const k=A.in(0);if(t%3===0){p.x=cl(p.x+ax(k),0,GW-1);p.y=cl(p.y+ay(k),GH-5,GH-1);}if(A.hit(0).a&&!sh){sh={x:p.x,y:p.y};S('shoot');}
  if(sh){sh.y--;const key=sh.x+','+sh.y;if(mush.has(key)){const hp=mush.get(key)-1;fx.spark(sh.x*10+5,sh.y*10+5,'#ffb0b0',4,1.5);if(hp<=0){mush.delete(key);g.score++;}else mush.set(key,hp);sh=null;}else{const i=segs.findIndex(s=>s.x===sh.x&&s.y===sh.y);if(i>=0){const sh_x=sh.x,sh_y=sh.y;mush.set(sh.x+','+sh.y,3);fx.spark(sh.x*10+5,sh.y*10+5,'#7dff6a',10,2.5);fx.ring(sh.x*10+5,sh.y*10+5,'#bfffa0',12,10);segs.splice(i,1);if(segs[i])segs[i].h=true;sh=null;g.score+=10;S('hit');A.shake=2;fx.pop(sh_x*10+5,Math.max(30,sh_y*10-4),'+10',K.y);}}if(sh&&sh.y<0)sh=null;}
  if(t%Math.max(2,6-wave)===0)for(const s of segs){let nx=s.x+s.d;if(nx<0||nx>=GW||mush.has(nx+','+s.y)){s.d*=-1;s.y++;if(s.y>=GH){s.y=GH-5;}}else s.x=nx;if(s.x===p.x&&s.y===p.y){lives--;S('boom');fx.flash(K.r,8);fx.spark(p.x*10+5,p.y*10+5,K.c,16,3);fx.debris(p.x*10+5,p.y*10+5,'#2fd6c3',10,2.5);A.shake=8;if(lives<=0){g.over='GAME OVER';return;}p={x:16,y:22};segs.forEach(q=>{q.y=Math.min(q.y,10);});}}
  if(!segs.length){fx.pop(160,120,'WAVE CLEAR',K.g);spawn();ban=60;S('win');}};
 const mbg=()=>{const c=A.c;X.vg(0,0,W,H,['#0c2414','#123a1e','#0e2a16']);for(let i=0;i<9;i++)X.ell((i*83)%W,(i*59+20)%180+10,30+(i%4)*10,12+(i%3)*5,i%2?'rgba(70,50,30,.25)':'rgba(30,80,40,.25)',i);
  for(let i=0;i<40;i++){const x=(i*71+13)%W,y=(i*47+7)%H,r=i*.7;X.ell(x,y,4+(i%3),1.8,['rgba(140,110,40,.35)','rgba(90,140,50,.35)','rgba(160,70,40,.3)'][i%3],r);c.fillStyle='rgba(0,0,0,.2)';c.fillRect(x-.3,y-1,.6,2.5);}
  for(let i=0;i<220;i++){c.fillStyle=i%3?'rgba(70,160,80,.28)':'rgba(140,220,110,.2)';const x=(i*61)%W,y=(i*37)%H;c.fillRect(x,y,1,3+(i%4));c.fillRect(x+2,y+1,1,2+(i%3));}
  c.save();c.globalCompositeOperation='lighter';for(let i=0;i<4;i++)X.poly([[40+i*80,0],[70+i*80,0],[30+i*86,H],[-10+i*86,H]],X.lg(0,0,0,H,['rgba(200,255,170,.07)','rgba(200,255,170,0)']));c.restore();
  X.vg(0,186,W,54,['rgba(40,30,80,0)','rgba(70,50,140,.35)']);c.fillStyle='rgba(180,160,255,.25)';for(let x=0;x<W;x+=6)c.fillRect(x,186,3,1);X.vignette(.5);};
 g.draw=()=>{X.cache('millbg2',mbg);const c=A.c;if(ban)ban--;
  mush.forEach((hp,k)=>{const[x,y]=k.split(',').map(Number),cx=x*10+5,cy=y*10+5,r=hp/3;X.shadow(cx+1,cy+4.5,4.5,1.4,.35);X.rr(cx-1.6,cy-.5,3.2,5,1.2,X.lg(cx-2,0,cx+2,0,['#fff4dc','#d8c8a4']));X.ell(cx,cy-.5,5,1.8+2.4*r,X.rg(cx-1.5,cy-3,.5,cx,cy,5.5,['#ff9a9a','#e8303f','#8a1020']));X.ell(cx,cy+.6,4.4,.9,'rgba(60,0,10,.35)');if(hp>1){X.disc(cx-2,cy-1.6*r,.95,'#fff');X.disc(cx+1.7,cy-2.2*r,.8,'#fff');X.disc(cx+.2,cy-.4,.6,'rgba(255,255,255,.8)');}else{c.strokeStyle='rgba(40,0,0,.6)';c.lineWidth=.5;c.beginPath();c.moveTo(cx-2,cy-1);c.lineTo(cx,cy);c.lineTo(cx+1.5,cy-1.4);c.stroke();}});
  for(let i=segs.length-1;i>=0;i--){const s=segs[i],n=segs[i+1],cx=s.x*10+5,cy=s.y*10+5;if(n&&!n.h&&Math.abs(n.x-s.x)+Math.abs(n.y-s.y)===1)X.stroke([[cx,cy],[n.x*10+5,n.y*10+5]],'#2a7a20',4);}
  segs.forEach((s,i)=>{const cx=s.x*10+5,cy=s.y*10+5,lg=Math.sin(A.t*.5+i)*1.6;c.strokeStyle='#1a4a10';c.lineWidth=.9;c.beginPath();c.moveTo(cx-2,cy+2);c.lineTo(cx-5,cy+4+lg);c.moveTo(cx+2,cy+2);c.lineTo(cx+5,cy+4-lg);c.moveTo(cx-2,cy-2);c.lineTo(cx-5,cy-3-lg);c.moveTo(cx+2,cy-2);c.lineTo(cx+5,cy-3+lg);c.stroke();
   if(s.h){X.glow(cx,cy,10,'#ffb040',.3);X.orb(cx,cy,5.4,'#ff9a30');X.stroke([[cx+s.d*3,cy+2],[cx+s.d*6,cy+3.5]],'#5a2a08',1);X.stroke([[cx+s.d*3,cy-1],[cx+s.d*6,cy-2.5]],'#5a2a08',1);X.disc(cx+s.d*1.5-1.4,cy-1.4,1.3,'#fff');X.disc(cx+s.d*1.5+1.4,cy-1.4,1.3,'#fff');X.disc(cx+s.d*2-1.2,cy-1.3,.6,'#111');X.disc(cx+s.d*2+1.6,cy-1.3,.6,'#111');X.stroke([[cx-1,cy-4.5],[cx-3,cy-8+lg*.4]],'#ffb040',.7);X.stroke([[cx+1,cy-4.5],[cx+3,cy-8-lg*.4]],'#ffb040',.7);}
   else{X.orb(cx,cy,5,i%2?'#4ad03a':'#6ae84a');c.fillStyle='rgba(20,60,10,.5)';c.fillRect(cx-.4,cy-4.5,.8,9);}});
  if(sh){const sx=sh.x*10+5,sy=sh.y*10;X.glow(sx,sy+4,8,'#7ff0ff',.7);X.vg(sx-1,sy,2,14,['#ffffff','rgba(127,240,255,0)']);}
  const px=p.x*10+5,py=p.y*10+5;X.glow(px,py,12,'#2fd6c3',.3);X.shadow(px,py+5,5,1.5,.4);X.poly([[px,py-7],[px+5.5,py+4.5],[px,py+2.5],[px-5.5,py+4.5]],X.lg(0,py-7,0,py+4,['#e0ffff','#2fd6c3','#0e6a66']));X.disc(px,py-1,1.6,'#ff4f9a');X.glow(px,py+4,5,'#ff9838',.5+.3*Math.sin(A.t*.6));
  fx.draw();X.bar('SCORE '+g.score,'WAVE '+wave);for(let i=0;i<lives;i++)X.heart(W-72-i*11,8,1,K.c);if(ban)X.ot('WAVE '+wave,160,96-(60-ban)*.2,ban%10<5?K.y:'#ffffff',3,'c');};
 return g;}});

/* ---- CUBE HOP ---- */
A.add({id:'cubehop',name:'CUBE HOP',cat:'CLASSICS',tags:'cube hop pyramid isometric qbert hop',how:'ARROWS HOP DIAGONALLY (SEE THE COMPASS). PAINT EVERY CUBE. DODGE BALLS AND THE COIL.',make(){
 // pyramid painter: from level 2 cubes need two hops; a coiled chaser follows you; green orbs freeze the enemies
 const g={over:null,score:0},N=7,fx=X.fx();let cubes={},fl={},p,balls=[],lives=3,lvl=0,mv=0,t=0,pp={r:0,c:0},inv=0,freeze=0,coil=null,need=1,banner=0,lt=0;
 const key=(r,c)=>r+','+c;
 const build=()=>{lvl++;cubes={};for(let r=0;r<N;r++)for(let c=0;c<=r;c++)cubes[key(r,c)]=0;need=lvl>=2?2:1;p={r:0,c:0};pp={r:0,c:0};balls=[];coil=null;lt=0;banner=100;inv=60;};build();
 const px=(r,c)=>[160+(c-r/2)*32,40+r*24];
 const reset=()=>{p={r:0,c:0};pp={r:0,c:0};balls=[];coil=null;lt=0;inv=90;};
 const hurt=(why,x,y)=>{if(inv)return;lives--;S('boom');fx.spark(x,y,K.r,14,3);fx.debris(x,y,'#ff9838',8,2);fx.flash(K.r,6);A.shake=8;if(lives<=0){g.over=why;return;}fx.pop(160,110,lives===1?'LAST LIFE!':why,'#ff6a6a');reset();};
 const DIRS={u:[-1,0],l:[-1,-1],d:[1,0],r:[1,1]};
 g._s=()=>({p,lives,lvl,need,left:Object.values(cubes).filter(v=>v<need).length,balls,coil,inv,freeze});g._c=()=>cubes;
 g.update=()=>{t++;lt++;if(mv>0)mv--;if(inv)inv--;if(banner)banner--;if(freeze)freeze--;const h=A.hit(0);
  if(mv===0){let d=null;for(const k of['u','l','d','r'])if(h[k]){d=DIRS[k];break;}
   if(d){const nr=p.r+d[0],nc=p.c+d[1];
    if(!(key(nr,nc) in cubes)){const[x,y]=px(p.r,p.c);inv=0;hurt('FELL OFF',x+d[1]*10,y);return;}
    pp={r:p.r,c:p.c};p.r=nr;p.c=nc;S('jump');mv=8;const k=key(nr,nc),[x,y]=px(nr,nc);
    if(cubes[k]<need){cubes[k]++;const done=cubes[k]===need;g.score+=done?25:10;fl[k]=12;fx.ring(x,y+8,done?'#7ff0ff':'#ffe060',14,12);fx.spark(x,y+8,done?'#bffff8':'#fff3a0',6,1.6);fx.pop(x,y-14,done?'+25':'+10',done?K.c:K.y);}
    else fx.spark(x,y+8,'#ffffff',3,1);
    if(Object.values(cubes).every(v=>v>=need)){const tb=Math.max(0,600-lt)|0;g.score+=500+tb;S('win');fx.flash('#ffffff',10);fx.pop(160,100,'PYRAMID +'+(500+tb),K.y);A.confetti();A.shake=5;build();return;}}}
  // red balls bounce down; green orb freezes everything
  if(lt>40&&t%Math.max(55,150-lvl*15)===0)balls.push({r:0,c:0,mv:0,pr:0,pc:0,g:Math.random()<.18});
  if(!freeze)for(const b of balls){if(++b.mv>Math.max(10,22-lvl*2)){b.mv=0;b.pr=b.r;b.pc=b.c;b.r++;b.c+=ri(2);if(b.r>=N)b.dead=1;}}
  for(const b of balls){if(!b.dead&&b.r===p.r&&b.c===p.c&&b.mv>2){const[x,y]=px(p.r,p.c);if(b.g){b.dead=1;freeze=180;g.score+=100;S('power');fx.pop(x,y-20,'FREEZE +100',K.g);fx.ring(x,y,'#3dff8b',40,16);}else{b.dead=1;hurt('SQUASHED',x,y);if(g.over)return;}}}
  balls=balls.filter(b=>!b.dead);
  // the coil chaser arrives from level 2 and always hops to the cube nearest you
  if(lvl>=2&&!coil&&lt>240)coil={r:0,c:0,pr:0,pc:0,mv:0};
  if(coil&&!freeze&&++coil.mv>Math.max(16,34-lvl*3)){coil.mv=0;coil.pr=coil.r;coil.pc=coil.c;let best=null,bd=1e9;for(const k in DIRS){const d=DIRS[k],nr=coil.r+d[0],nc=coil.c+d[1];if(!(key(nr,nc) in cubes))continue;const[a,b]=px(nr,nc),[q,w]=px(p.r,p.c),dd=Math.hypot(a-q,b-w)+Math.random()*6;if(dd<bd){bd=dd;best=[nr,nc];}}if(best){coil.r=best[0];coil.c=best[1];}}
  if(coil&&coil.r===p.r&&coil.c===p.c&&coil.mv>3){const[x,y]=px(p.r,p.c);hurt('CAUGHT',x,y);}};
 const COLS=[['#ffa040','#c0601a','#8a4010','#7a3a10','#4a2008'],['#ffe060','#c0a020','#8a7010','#7a6010','#4a3a08'],['#3ff0e0','#1a8a80','#126a62','#0e5a52','#083a36']];
 g.draw=()=>{X.cache('cubebg2',()=>{X.sky(['#07041a','#1a1040','#3a0a3a']);X.glow(60,70,120,'#3a5aff',.22);X.glow(270,170,130,'#ff3a9a',.2);X.glow(160,110,160,'#7a3aca',.22);X.stars(110,3,0,0,H,.85);X.orb(274,52,20,'#6a4ab0');X.ell(274,52,32,5,'rgba(255,200,255,.25)',-.25);X.disc(40,190,3,'#ffe0a0');X.glow(40,190,14,'#ffc060',.4);const c0=A.c;c0.save();c0.globalAlpha=.35;X.grid(200,'#ff4fd8',0,6);c0.restore();X.vg(0,200,W,40,['rgba(10,4,30,0)','rgba(10,4,30,.6)']);X.vignette(.45);});const c=A.c;
  if(freeze){c.fillStyle='rgba(60,255,140,.07)';c.fillRect(0,0,W,H);}
  for(let r=0;r<N;r++)for(let cc=0;cc<=r;cc++){const[x,y]=px(r,cc),v=cubes[key(r,cc)],st=v>=need?2:v,P=COLS[st],ff=fl[key(r,cc)]||0,top=ff>0&&ff%4<2?'#ffffff':P[0];if(ff>0)fl[key(r,cc)]--;
   X.poly([[x-16,y+8],[x,y+16],[x,y+30],[x-16,y+22]],X.lg(x-16,0,x,0,[P[1],P[2]]));X.poly([[x,y+16],[x+16,y+8],[x+16,y+22],[x,y+30]],X.lg(x,0,x+16,0,[P[3],P[4]]));X.poly([[x,y],[x+16,y+8],[x,y+16],[x-16,y+8]],X.lg(x,y,x,y+16,[X.lt(top,1.35),top,X.lt(top,.8)]));X.polys([[x,y],[x+16,y+8],[x,y+16],[x-16,y+8]],'rgba(255,255,255,.35)',.6);
   if(st===2){X.glow(x,y+8,12,'#3ff0e0',.15);if((A.t+r*9+cc*5)%90<3)X.disc(x-6+((A.t+r*9+cc*5)%90)*4,y+6,1.2,'rgba(255,255,255,.8)');}}
  const arc=(r0,c0,r1,c1,f,hgt)=>{const[a1,b1]=px(r0,c0),[a2,b2]=px(r1,c1);return[a1+(a2-a1)*f,b1+(b2-b1)*f-Math.sin(f*3.1416)*(hgt||12)];};
  balls.forEach(b=>{const f=Math.min(1,b.mv/6),[x,y]=b.r===0&&b.pr===0?px(0,0):arc(b.pr,b.pc,b.r,b.c,f),col=b.g?'#3dff8b':'#ff3a4a';X.shadow(x,y+8,5,2,.35);X.glow(x,y-2,13,col,.35);X.orb(x,y-2,6,col);if(freeze&&!b.g)X.disc(x,y-2,7,'rgba(180,255,220,.35)');});
  if(coil){const f=Math.min(1,coil.mv/8),[x,y]=arc(coil.pr,coil.pc,coil.r,coil.c,f,16);X.shadow(x,y+8,7,2.4,.4);c.save();c.translate(x,y);for(let i=3;i>=0;i--)X.disc(Math.sin(A.t*.2+i)*1.5,-2-i*4,5.5-i*.6,i%2?'#a040ff':'#c070ff');X.disc(-2,-16,1.8,'#fff');X.disc(2,-16,1.8,'#fff');X.disc(-2,-16,.8,'#000');X.disc(2,-16,.8,'#000');c.restore();if(freeze)X.disc(x,y-8,10,'rgba(180,255,220,.3)');}
  if(!inv||A.t%6<3){const f=mv?1-mv/8:1,[x,y]=arc(pp.r,pp.c,p.r,p.c,f),sq=mv>6?(mv-6)*.12:mv===0?Math.max(0,.15*Math.sin(A.t*.1)):0;X.shadow(x,y+8,6,2,.35);c.save();c.translate(x,y);c.scale(1+sq,1-sq);X.orb(0,-7,7,'#ff9838');X.rr(4,-8,7,4,2,'#ff7a28');X.disc(10,-6,1.6,'#3a1a08');X.disc(-1,-10,2.6,'#ffffff');X.disc(3,-10,2.6,'#ffffff');X.disc(0,-10,1.2,'#111');X.disc(4,-10,1.2,'#111');c.fillStyle='#ff9838';c.fillRect(-4,-1,2,4);c.fillRect(1,-1,2,4);c.restore();}
  fx.draw();X.bar('SCORE '+g.score,'LV '+lvl);for(let i=0;i<3;i++)X.heart(W-48+i*11,24,1,i<lives?'#ff4f6d':'rgba(255,255,255,.2)');
  T('GOAL',96,6,K.gr,1);X.poly([[124,4],[131,7.5],[124,11],[117,7.5]],'#3ff0e0');T(Object.values(cubes).filter(v=>v<need).length+' LEFT',136,6,K.c,1);
  // compass: which arrow goes where
  const cx=34,cy=206;X.disc(cx,cy,19,'rgba(10,6,30,.7)');[['u',1,-1],['l',-1,-1],['d',-1,1],['r',1,1]].forEach(([k,dx,dy])=>{const x=cx+dx*10,y=cy+dy*8;X.poly([[x+dx*5,y+dy*4],[x-dy*3,y+dx*3],[x+dy*3,y-dx*3]],'#ffcf3f');T({u:'U',l:'L',d:'D',r:'R'}[k],cx+dx*4,cy+dy*4-3,'#ffffff',1,'c');});
  if(freeze)X.ot('FROZEN '+Math.ceil(freeze/60),160,214,K.g,1,'c');
  if(banner){c.globalAlpha=Math.min(1,banner/20);X.ot('PYRAMID '+lvl,160,206,'#ffffff',2,'c');T(need>1?'TWO HOPS PER CUBE'+(lvl>=2?' - WATCH THE COIL':''):'ONE HOP PER CUBE',160,224,K.y,1,'c');c.globalAlpha=1;}};
 return g;}});
/* ---- GALAXY WAVE ---- */
A.add({id:'galaxy',name:'GALAXY WAVE',cat:'CLASSICS',how:'MOVE, A FIRES. SHOOT DIVERS FOR CAPSULES: D DOUBLE SHOT, S SHIELD, L EXTRA SHIP.',make(){
 const g={over:null,score:0},fx=X.fx(),EC=['#ffcf3f','#ff4f6d','#4dabff','#4dabff'];let px=160,en=[],bl=[],eb=[],lives=3,inv=0,t=0,wave=0,msg=0,caps=[],dbl=0,shield=0;
 const spawn=()=>{wave++;msg=90;en=[];for(let r=0;r<4;r++)for(let c=0;c<8;c++)en.push({hx:60+c*28,hy:40+r*18,x:60+c*28,y:-20-r*18,st:0,r,dt:0,tr:[],hp:r===0?2:1});};spawn();
 const hurt=()=>{if(shield){shield=0;inv=60;S('hit');fx.ring(px,210,'#7ff0ff',30,16);fx.pop(px,190,'SHIELD!','#7ff0ff');return;}lives--;inv=90;S('boom');fx.flash(K.r,8);fx.spark(px,212,K.c,18,3);if(lives<=0)g.over='GAME OVER';};
 g._s=()=>({lives,wave,dbl,shield,n:en.length,caps:caps.length});
 g.update=()=>{t++;if(msg)msg--;px=cl(px+ax(A.in(0))*3,10,W-10);if(inv>0)inv--;if(dbl)dbl--;if(A.fire(8)&&bl.length<(dbl?14:8)){if(dbl){bl.push({x:px-5,y:206},{x:px+5,y:206});}else bl.push({x:px,y:206});S('shoot');}bl.forEach(b=>b.y-=6);bl=bl.filter(b=>b.y>0);
  for(const e of en){if(e.st===0){e.x+=(e.hx+Math.sin(t*.03)*10-e.x)*.05;e.y+=(e.hy-e.y)*.05;if(Math.random()<.0015*wave&&t>120){e.st=1;e.dt=0;}}else{e.dt++;e.x=e.hx+Math.sin(e.dt*.05)*(px-e.hx)*1.2;e.y=e.hy+e.dt*2.2;if(A.t%3===0){e.tr.unshift([e.x,e.y]);if(e.tr.length>5)e.tr.pop();}if(e.dt%40===20)eb.push({x:e.x,y:e.y});if(e.y>H+10){e.y=-20;e.st=0;e.tr=[];}}
   for(const b of bl)if(!e.dead&&Math.abs(b.x-e.x)<8&&Math.abs(b.y-e.y)<8){b.y=-9;if(--e.hp>0){S('hit');fx.spark(e.x,e.y,'#ffffff',6,1.6);continue;}e.dead=1;if(e.st&&Math.random()<.3)caps.push({x:e.x,y:e.y,k:Math.random()<.15?'L':['D','S'][ri(2)]});const pts=e.st?80:(4-e.r)*10+10;g.score+=pts;S('hit');fx.spark(e.x,e.y,EC[e.r],12,2.5);fx.ring(e.x,e.y,'#ffffff',14,12);if(e.st)fx.pop(e.x,e.y-8,'+'+pts,K.y);}
   if(inv===0&&Math.abs(px-e.x)<10&&Math.abs(210-e.y)<10){e.dead=1;hurt();}}
  en=en.filter(e=>!e.dead);for(const b of eb){b.y+=3;if(inv===0&&Math.abs(b.x-px)<6&&Math.abs(b.y-212)<8){b.y=999;hurt();}}eb=eb.filter(b=>b.y<H);for(const q of caps){q.y+=1.4;if(Math.abs(q.x-px)<12&&Math.abs(q.y-210)<10){q.y=999;S('power');if(q.k==='D'){dbl=600;fx.pop(px,186,'DOUBLE SHOT',K.y);}else if(q.k==='S'){shield=1;fx.pop(px,186,'SHIELD',K.c);}else{lives=Math.min(5,lives+1);fx.pop(px,186,'+1 SHIP',K.g);}}}caps=caps.filter(q=>q.y<H);if(!en.length){g.score+=200;S('win');spawn();}};
 const bug=(e)=>{const c=A.c,fl=(A.t>>3)%2,x=e.x,y=e.y,col=EC[e.r];c.save();c.translate(x,y);if(e.st)c.rotate(Math.sin(e.dt*.05)*.6);
  const wy=fl?-1:1;X.ell(-6,wy*.5,5,3,X.rgba(e.r===0?'#4dabff':'#ffffff',.75),fl?-.5:.3);X.ell(6,wy*.5,5,3,X.rgba(e.r===0?'#4dabff':'#ffffff',.75),fl?.5:-.3);
  X.ell(0,0,3.5,6,X.lg(0,-6,0,6,[X.lt(col,1.4),col,X.lt(col,.55)]));if(e.r===0){X.disc(0,-5,3,e.hp>1?'#4dff8b':'#ff9a4a');}c.fillStyle='#111';c.fillRect(-2,-4,1.4,1.4);c.fillRect(.6,-4,1.4,1.4);c.fillStyle=X.lt(col,.6);c.fillRect(-3,1,6,1);c.fillRect(-3,3,6,1);c.restore();};
 g.draw=()=>{X.cache('galbg2',()=>{const c=A.c;X.sky(['#02010a','#080420','#100630']);
   // deep-space backdrop: layered nebula wisps, a dust lane, a ringed gas giant and a faint far galaxy
   c.save();c.globalCompositeOperation='lighter';for(let i=0;i<40;i++){const a=i*.37,x=230+Math.cos(a)*(30+i*2.2)+Math.sin(i*3.1)*14,y=60+Math.sin(a*1.3)*(20+i)+Math.cos(i*1.7)*10,r=16+(i*7%13);X.disc(x,y,r,X.rg(x,y,0,x,y,r,[['rgba(170,60,200,.09)','rgba(60,90,220,.08)','rgba(220,80,140,.07)'][i%3],'rgba(0,0,0,0)']));}
   for(let i=0;i<26;i++){const x=40+i*4+Math.sin(i)*12,y=150+Math.cos(i*.7)*20+i*1.5,r=14+(i*5%9);X.disc(x,y,r,X.rg(x,y,0,x,y,r,['rgba(40,140,220,.08)','rgba(0,0,0,0)']));}c.restore();
   for(let i=0;i<14;i++)X.ell(200+i*7,72+Math.sin(i*.8)*8,10,2.4,'rgba(2,1,10,.25)');
   for(let i=0;i<260;i++){const h=Math.sin(i*91.7)*43758.5,u=h-Math.floor(h),h2=Math.sin(i*17.3)*24634.6,v=h2-Math.floor(h2);c.fillStyle='rgba(220,220,255,'+(.15+v*.45).toFixed(2)+')';c.fillRect(u*W,v*H,u>.97?1.4:.8,u>.97?1.4:.8);}
   X.glow(54,46,26,'#c8b0ff',.25);c.save();c.translate(54,46);c.rotate(-.5);X.ell(0,0,16,3,'rgba(220,200,255,.25)');X.ell(0,0,5,1.6,'rgba(255,240,255,.6)');c.restore();
   const px=272,py=196;X.glow(px,py,60,'#ff9a5a',.12);X.disc(px,py,30,X.rg(px-12,py-12,2,px,py,30,['#ffd0a0','#c87048','#5a2440','#1a0a20']));for(let k=0;k<5;k++)X.ell(px,py-16+k*8,28-Math.abs(k-2)*4,1.4,'rgba(255,220,180,.12)');
   c.strokeStyle='rgba(255,220,190,.45)';c.lineWidth=2;c.beginPath();c.ellipse(px,py,50,9,-.25,Math.PI*1.02,Math.PI*1.98,true);c.stroke();c.strokeStyle='rgba(255,220,190,.25)';c.lineWidth=1;c.beginPath();c.ellipse(px,py,56,11,-.25,Math.PI*1.02,Math.PI*1.98,true);c.stroke();
   X.disc(px+8,py+8,30,'rgba(2,1,10,.0)');});const c=A.c;for(let i=0;i<60;i++){const sp=(i%3+1)*.6,y=((i*53)+t*sp)%H;c.fillStyle=i%4?'rgba(160,160,220,.7)':'#ffffff';c.fillRect((i*97)%W,y,1,i%3===2?2.5:1);}
  en.forEach(e=>{e.tr.forEach((q,i)=>{c.globalAlpha=.25*(1-i/5);X.disc(q[0],q[1],4-i*.6,EC[e.r]);});c.globalAlpha=1;bug(e);});
  bl.forEach(b=>{X.glow(b.x,b.y+3,6,'#7ff0ff',.7);c.fillStyle='#e8ffff';c.fillRect(b.x-.8,b.y,1.6,6);});eb.forEach(b=>{X.glow(b.x,b.y+2,5,'#ff4040',.7);X.disc(b.x,b.y+2,1.5,'#ffd0d0');});
  if(inv%8<5){const fl=4+rnd(3);X.glow(px-4,220,5,'#ff8030',.6);X.glow(px+4,220,5,'#ff8030',.6);c.fillStyle='#ffb040';c.fillRect(px-5,218,2,fl);c.fillRect(px+3,218,2,fl);X.poly([[px,203],[px+3,210],[px+9,215],[px+9,219],[px-9,219],[px-9,215],[px-3,210]],X.lg(0,203,0,219,['#ffffff','#c8d0e8','#6a7090']));X.poly([[px-9,215],[px-9,210],[px-6,214]],'#ff4f6d');X.poly([[px+9,215],[px+9,210],[px+6,214]],'#ff4f6d');X.disc(px,210,1.8,'#4dabff');}
  caps.forEach(q=>{X.glow(q.x,q.y,10,q.k==='D'?K.y:q.k==='S'?'#7ff0ff':K.g,.5);X.rr(q.x-6,q.y-5,12,10,3,q.k==='D'?'#ffcf3f':q.k==='S'?'#4dd8ff':'#3ddc84');T(q.k,q.x,q.y-3,'#1a1430',1,'c');});if(shield)A.ring(px,211,13,'rgba(127,240,255,'+(.5+.3*Math.sin(A.t*.3)).toFixed(2)+')');fx.draw();X.bar('SCORE '+g.score,'WAVE '+wave);if(dbl)X.meter(6,24,40,4,dbl/600,K.y);for(let i=0;i<lives;i++)X.heart(W-72-i*11,8,1,K.c);if(msg&&msg<80)X.ot('STAGE '+wave,160,110,K.y,3,'c');};
 return g;}});

/* ---- ASTRO MINER ---- */
A.add({id:'miner',name:'ASTRO MINER',cat:'CLASSICS',how:'DIG DOWN, GRAB GEMS, SELL AT THE SURFACE BEFORE FUEL RUNS OUT.',make(){
 const g={score:0,over:null},GW=20,CS=16,fx=X.fx();let m=[],p={x:10,y:0,mv:0,px:10,py:0},fuel=300,cargo=0,cam=-44,depthMax=0;
 const row=y=>{const r=[];for(let x=0;x<GW;x++){const v=Math.random();r.push(y<1?0:v<.08?3:v<.14?2:v<.2?0:1);}return r;};for(let i=0;i<60;i++)m.push(row(i));
 g.update=()=>{if(p.mv>0){p.mv--;return;}p.px=p.x;p.py=p.y;const k=A.in(0),dx=ax(k),dy=dx?0:ay(k);if(dx||dy){p.f=dx?(dx>0?0:Math.PI):(dy>0?Math.PI/2:-Math.PI/2);const nx=cl(p.x+dx,0,GW-1),ny=Math.max(0,p.y+dy);if(ny>=m.length)m.push(row(ny));const v=m[ny][nx];if(dy<0&&m[ny][nx]===1){}else{p.x=nx;p.y=ny;p.mv=v?7:4;fuel-=v?2:1;const sy=ny*CS+30-cam+8;if(v===2){cargo+=10;S('coin');fx.spark(nx*CS+8,sy,'#2fd6c3',8,2);fx.pop(nx*CS+8,sy-10,'+10',K.c);}if(v===3){cargo+=50;S('coin');A.shake=3;fx.ring(nx*CS+8,sy,K.y,16,12);fx.spark(nx*CS+8,sy,K.y,12,2.5);fx.pop(nx*CS+8,sy-10,'+50',K.y);}m[ny][nx]=0;if(v===1){S('blip');fx.debris(nx*CS+8,sy,'#b07040',3,1.2);}}depthMax=Math.max(depthMax,p.y);
   if(p.y===0&&cargo){g.score+=cargo;fx.pop(cl(p.x*CS+8,30,290),40,'SOLD +'+cargo,K.g);fx.ring(p.x*CS+8,38-cam,'#ffcf3f',30,20);fx.spark(p.x*CS+8,38-cam,K.y,16,2.6);sf=40;fuel=Math.min(300,fuel+cargo);cargo=0;S('score');}}if(fuel<=0){g.score+=cargo;g.over='OUT OF FUEL';}};
 const DC=[['#c8823a','#a86a2e','#e0a060'],['#9a5a2a','#7a4420','#b87440'],['#6a3e22','#4a2a18','#8a5432'],['#4a3a4a','#2a2030','#6a5470']],sell=[];let sf=0;
 const sky=()=>{X.sky(['#ff8a5a','#ffc890','#9ad0ff'],120);X.glow(70,58,60,'#fff0a0',.5);X.disc(70,58,13,X.rg(66,54,1,70,58,13,['#ffffff','#fff0b0','#ffc060']));X.hills(108,40,'#b48ab8',0,.018,4);X.hills(114,26,'#8a6a9a',70,.03,9);X.hills(118,12,'#6a8a50',20,.05,2);};
 g.draw=()=>{const tc=p.y*CS-100;cam+=(Math.max(-44,tc)-cam)*.2;const c=A.c,gy=46-cam,dl=cl((p.y-2)/28,0,.72);if(sf)sf--;
  if(gy>0){c.save();c.beginPath();c.rect(0,0,W,gy);c.clip();c.translate(0,gy-120);X.cache('miner_sky',sky);c.restore();
   const sx=232,sb=gy;X.shadow(sx+20,sb,30,3,.3);X.block(sx,sb-24,40,24,'#6a5a8a',2);X.poly([[sx-5,sb-24],[sx+20,sb-37],[sx+45,sb-24]],X.lg(0,sb-37,0,sb-24,['#ff7a8a','#d02a4a']));X.rr(sx+15,sb-15,10,15,1,'#3a2a4a');X.rr(sx+4,sb-19,8,7,1,'#ffe08a');X.glow(sx+8,sb-15,10,'#ffd060',.4);X.rr(sx+28,sb-19,8,7,1,'#ffe08a');X.panel(sx+4,sb-48,32,10,'#ffcf3f');T('SHOP',sx+20,sb-45,sf&&A.t%6<3?K.w:K.y,1,'c');
   X.block(196,sb-16,9,16,'#e04050',2);c.fillStyle='#ffe08a';c.fillRect(198,sb-13,5,4);X.stroke([[205,sb-12],[209,sb-8],[209,sb-2]],'#333',1);}
  for(let y=0;y<m.length;y++){const sy=y*CS+30-cam;if(sy<-CS||sy>H)continue;const dc=DC[Math.min(3,y/12|0)];for(let x=0;x<GW;x++){const v=m[y][x],X0=x*CS;if(y===0&&!v)continue;
    if(v){const h=(x*7+y*13)%5;c.fillStyle=v===1?dc[h===0?1:0]:X.lt(dc[1],.8);c.fillRect(X0,sy,CS,CS);c.fillStyle='rgba(255,235,200,.16)';c.fillRect(X0,sy,CS,1.2);c.fillRect(X0,sy,1,CS);c.fillStyle='rgba(0,0,0,.22)';c.fillRect(X0,sy+CS-1.2,CS,1.2);c.fillRect(X0+CS-1,sy,1,CS);
     const k=x*31+y*17;X.ell(X0+3+k%9,sy+4+(k>>2)%8,1.8,1.1,dc[2]);X.ell(X0+5+(k>>3)%7,sy+10+(k>>1)%4,1.4,.9,'rgba(0,0,0,.28)');if(h===3)X.disc(X0+11,sy+6,1.6,X.lt(dc[0],.7));}
    else{c.fillStyle=X.lt(dc[1],.22);c.fillRect(X0,sy,CS,CS);c.fillStyle='rgba(255,200,150,.05)';c.fillRect(X0+((x*5+y*3)%10),sy+((x*3+y*7)%11),3,2);if(y>0&&m[y-1][x])X.vg(X0,sy,CS,5,['rgba(0,0,0,.55)','rgba(0,0,0,0)']);if(x>0&&m[y][x-1]){c.fillStyle='rgba(0,0,0,.3)';c.fillRect(X0,sy,2,CS);}if(x<GW-1&&m[y][x+1]){c.fillStyle='rgba(0,0,0,.3)';c.fillRect(X0+CS-2,sy,2,CS);}if(y<m.length-1&&m[y+1][x]){c.fillStyle=X.lt(dc[0],.5);c.fillRect(X0,sy+CS-2,CS,2);}}
    if(v===2){X.glow(X0+8,sy+8,9,'#2fd6c3',.3);X.gem(X0+8,sy+8,10,'#2fd6c3');}if(v===3){X.glow(X0+8,sy+8,12,K.y,.4);X.gem(X0+8,sy+8,12,'#ffcf3f');const tw=(A.t+x*7+y*13)%60;if(tw<8){const r=tw<4?tw:8-tw;c.fillStyle='#fff';c.fillRect(X0+11-r/2,sy+4,r,.8);c.fillRect(X0+10.6,sy+4.4-r/2,.8,r);}}}}
  if(gy>-6){X.vg(0,gy-2,W,4,['#7ae05a','#2a8a2a']);c.fillStyle='#4ab03a';for(let i=0;i<W;i+=5)c.fillRect(i+(i%3),gy-3-(i%4?0:1.5),1,2+(i%3));}
  const t=p.mv?1-p.mv/7:1,px=(p.px+(p.x-p.px)*t)*CS,py=(p.py+(p.y-p.py)*t)*CS+30-cam,cx=px+8,cy=py+8,dig=p.mv>0,jt=dig?(A.t%2)-.5:0,f=p.f||Math.PI/2;
  if(dl>0)fr2(cx,cy,dl);X.glow(cx+Math.cos(f)*14,cy+Math.sin(f)*14,22,'#fff0a0',.22+dl*.25);
  c.save();c.translate(cx+jt,cy);c.save();c.rotate(f);const sp=A.t*(dig?.9:.25);X.poly([[6,-5],[6,5],[16,0]],X.lg(6,-5,6,5,['#f0f0ff','#9a9ab0','#5a5a70']));c.strokeStyle='rgba(40,40,60,.7)';c.lineWidth=.8;for(let i=0;i<3;i++){const o=((sp+i*3.3)%10);c.beginPath();c.moveTo(6+o,-5+o/2);c.lineTo(7+o,5-o/2);c.stroke();}c.restore();
   X.shadow(0,7,8,1.6,.35);X.rr(-7,4,14,4,2,'#2a2a34');c.fillStyle='#8a8a9a';for(let i=0;i<5;i++)c.fillRect(-6+((i*3+(dig?A.t:0))%13),5,1.4,2);X.rr(-7,-3,14,8,3,X.lg(0,-3,0,5,['#ffd890','#ff9838','#a04a10']));c.fillStyle='rgba(255,255,255,.35)';c.fillRect(-5,-2,10,1);X.rr(-4,-8,8,6,3,X.lg(0,-8,0,-2,['#e8f8ff','#8ad0ff','#3a7ab0']));X.ell(-1.5,-6.3,1.6,.9,'rgba(255,255,255,.8)');X.disc(5,-4,1.2,fuel<60&&A.t%10<5?'#ff3040':'#5aff8a');c.restore();
  if(dig&&A.t%3===0)fx.spark(cx+Math.cos(f)*12,cy+Math.sin(f)*12,X.lt(DC[Math.min(3,p.y/12|0)][0],1.3),1,1.2);
  fx.draw();X.bar('','');X.ot('CASH '+g.score,6,4,K.y,2);X.gem(116,8,7,'#2fd6c3');T(''+cargo,122,3,K.c,1);T(p.y+'M',122,10,K.gr,1);const lf=fuel<60;X.meter(W-86,5,80,7,fuel/300,lf?'#ff4f6d':'#ffcf3f');T('FUEL',W-110,6,lf?K.r:K.w,1);if(lf&&A.t%30<18)X.ot('LOW FUEL! HEAD UP',160,226,K.r,1,'c');if(cargo&&p.y>0)X.ot('CARGO '+cargo+' - SELL UP TOP',160,lf?216:226,'#bfe8ff',1,'c');};
 const fr2=(x,y,a)=>{const c=A.c;c.fillStyle=X.rg(x,y,18,x,y,150,['rgba(0,0,0,0)','rgba(6,2,10,'+(a*.6).toFixed(2)+')','rgba(6,2,10,'+a.toFixed(2)+')']);c.fillRect(0,0,W,H);};
 return g;}});
})();
