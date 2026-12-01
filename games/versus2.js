(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]}),lo=()=>A.gfx!=='off';
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0),human=p=>A.two?p:0;
const mvCur=(h,c,w,hh)=>{if(h.l)c.x=(c.x+w-1)%w;if(h.r)c.x=(c.x+1)%w;if(h.u)c.y=(c.y+hh-1)%hh;if(h.d)c.y=(c.y+1)%hh;if(h.l||h.r||h.u||h.d)S('blip');};
const PC=['#2fd6c3','#ff4f9a'];
const turnTag=(txt,col)=>{const w=txt.length*8+16;X.panel(160-w/2,1,w,16,col);T(txt,160,4,col,2,'c');};
const cursor=(x,y,w,h,col)=>{const p=1+Math.sin(A.t*.15)*.8;X.glow(x+w/2,y+h/2,Math.max(w,h)*.8,col||'#ffcf3f',.15);X.rrs(x-p,y-p,w+2*p,h+2*p,3,col||'#ffcf3f',1.5);};

/* ---- SNAKE DUEL ---- */
A.add({id:'snakeduel',name:'SNAKE DUEL',cat:'VERSUS',vs:1,tags:'snake duel tron garden two player',story:'TWO SNAKES, ONE GARDEN. ONLY ONE GETS THE APPLES.',how:'STEER. EAT APPLES TO GROW, GOLD ONES GROW 3. CRASH AND YOU LOSE THE ROUND. FIRST TO 3.',make(){
 /* 32x21 cells of 10px from y=20, one step every 6 frames; drawing slides between steps. Rocks appear from round 2.
    CPU: easy is greedy with noise; normal finds a path to the fruit (breadth-first) and refuses moves into pockets
    smaller than its body; hard also avoids the cells the rival's head can reach next and plays for space when ahead. */
 const g={over:null,score:0},CW=32,CH=21,fx=X.fx(),STEP=6;let s,ps,d,nd,f,gold=null,rocks=[],t=0,sc=[0,0],wait=40,eat=[0,0],grow=[0,0],msg='',mc=K.y,rnd_=0,bugs=[];
 for(let i=0;i<4;i++)bugs.push({x:rnd(W),y:30+rnd(190),p:rnd(6),k:i%2});
 const occ=(x,y)=>s[0].some(c=>c[0]===x&&c[1]===y)||s[1].some(c=>c[0]===x&&c[1]===y)||rocks.some(r=>r[0]===x&&r[1]===y);
 const bad=(x,y)=>x<0||y<0||x>=CW||y>=CH||occ(x,y);
 const place=()=>{let p;do p=[ri(CW),ri(CH)];while(occ(p[0],p[1])||(gold&&gold[0]===p[0]&&gold[1]===p[1]));return p;};
 const reset=()=>{rnd_++;s=[[[6,10],[5,10],[4,10]],[[25,10],[26,10],[27,10]]];ps=s.map(a=>a.map(c=>c.slice()));d=[[1,0],[-1,0]];nd=[[1,0],[-1,0]];grow=[0,0];rocks=[];
  if(rnd_>1)for(const[x,y]of[[10,4],[21,4],[10,16],[21,16],[15,8],[16,12]].slice(0,2+rnd_*2))rocks.push([x,y]);gold=null;f=place();wait=50;};reset();
 g.timeUp=()=>sc[0]>sc[1]?'TIME UP - '+A.win(0):sc[1]>sc[0]?'TIME UP - '+A.win(1):'TIME UP - DRAW';
 const room=(sx,sy,cap,extra)=>{const seen=new Set([sy*CW+sx]),q=[[sx,sy]];let n=0;while(n<q.length&&n<cap){const[x,y]=q[n++];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=ny*CW+nx;if(!seen.has(k)&&!bad(nx,ny)&&!(extra&&extra.has(k))){seen.add(k);q.push([nx,ny]);}}}return n;};
 const pathTo=(h,goal,ban)=>{const prev=new Map(),q=[h],k0=h[1]*CW+h[0];prev.set(k0,null);while(q.length){const[x,y]=q.shift();if(x===goal[0]&&y===goal[1]){let k=y*CW+x,last=k;while(prev.get(k)!==null){last=k;k=prev.get(k);}return[last%CW-h[0],((last/CW)|0)-h[1]];}
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=ny*CW+nx;if(!prev.has(k)&&!bad(nx,ny)&&!(ban&&ban.has(k))){prev.set(k,y*CW+x);q.push([nx,ny]);}}}return null;};
 const cpu=()=>{const h=s[1][0],o=s[0][0],lv=A.lvl||0,opts=[[1,0],[-1,0],[0,1],[0,-1]].filter(v=>!(v[0]===-d[1][0]&&v[1]===-d[1][1])&&!bad(h[0]+v[0],h[1]+v[1]));if(!opts.length)return;
  const ban=new Set();if(lv===2)for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])ban.add((o[1]+dy)*CW+o[0]+dx);
  if(lv===0){let best=opts[0],bs=-1e9;for(const v of opts){const nx=h[0]+v[0],ny=h[1]+v[1];const sc_=-Math.abs(nx-f[0])-Math.abs(ny-f[1])+rnd(5)+(room(nx,ny,12)<6?-20:0);if(sc_>bs){bs=sc_;best=v;}}nd[1]=best;return;}
  const len=s[1].length,goal=gold&&Math.abs(gold[0]-h[0])+Math.abs(gold[1]-h[1])<Math.abs(gold[0]-o[0])+Math.abs(gold[1]-o[1])+4?gold:f;let mv=pathTo(h,goal,ban);
  const safe=v=>{const nx=h[0]+v[0],ny=h[1]+v[1];return!ban.has(ny*CW+nx)&&room(nx,ny,len+8,ban)>=Math.min(len+4,60);};
  if(!mv||!safe(mv)){let best=null,br=-1;for(const v of opts){const r=room(h[0]+v[0],h[1]+v[1],200,ban)-(ban.has((h[1]+v[1])*CW+h[0]+v[0])?500:0);if(r>br){br=r;best=v;}}mv=best;}
  if(mv)nd[1]=mv;};
 g.update=()=>{eat=eat.map(v=>v?v-1:0);for(const b of bugs){b.p+=.05;b.x+=Math.cos(b.p*1.3)*.6;b.y+=Math.sin(b.p)*.4;if(b.x<0)b.x=W;if(b.x>W)b.x=0;}
  if(wait>0){wait--;if(!wait)msg='';return;}
  for(let i=0;i<(A.cpu?1:2);i++){const h=A.hit(i);if(h.l&&d[i][0]!==1)nd[i]=[-1,0];if(h.r&&d[i][0]!==-1)nd[i]=[1,0];if(h.u&&d[i][1]!==1)nd[i]=[0,-1];if(h.d&&d[i][1]!==-1)nd[i]=[0,1];}
  if(++t<STEP)return;t=0;if(A.cpu)cpu();ps=s.map(a=>a.map(c=>c.slice()));if(!gold&&Math.random()<.04)gold=place();
  const dead=[0,0];for(let i=0;i<2;i++){d[i]=nd[i];const n=[s[i][0][0]+d[i][0],s[i][0][1]+d[i][1]];if(bad(n[0],n[1])&&!(grow[i]===0&&n[0]===s[i][s[i].length-1][0]&&n[1]===s[i][s[i].length-1][1]))dead[i]=1;else{s[i].unshift(n);
    const px=n[0]*10+5,py=n[1]*10+25;if(n[0]===f[0]&&n[1]===f[1]){S('coin');fx.ring(px,py,PC[i],16);fx.spark(px,py,'#ffd0a0',8,2);fx.pop(px,py-11,'+1',PC[i]);eat[i]=10;grow[i]+=1;f=place();}
    else if(gold&&n[0]===gold[0]&&n[1]===gold[1]){S('score');fx.ring(px,py,'#ffd040',24);fx.spark(px,py,'#ffe080',14,2.6);fx.pop(px,py-11,'+3 GOLD','#ffd040');eat[i]=16;grow[i]+=3;gold=null;}
    if(grow[i]>0)grow[i]--;else s[i].pop();}}
  if(s[0][0][0]===s[1][0][0]&&s[0][0][1]===s[1][0][1])dead[0]=dead[1]=1;
  if(dead[0]||dead[1]){S('boom');s.forEach((sn,i)=>{if(dead[i])sn.forEach((c,j)=>{if(j%2===0)fx.debris(c[0]*10+5,c[1]*10+25,PC[i],2,1.5);});});fx.flash('#ffffff',6);A.shake=7;
   s.forEach((sn,i)=>{if(dead[i]){fx.ring(sn[0][0]*10+5,sn[0][1]*10+25,'#ffffff',30,16);fx.spark(sn[0][0]*10+5,sn[0][1]*10+25,PC[i],14,3);}});
   if(dead[0]!==dead[1]){const w=dead[0]?1:0;sc[w]++;msg=A.nm(w)+' SCORES';mc=PC[w];if(sc[w]>=3){g.over=A.win(w);return;}}else{msg='DOUBLE CRASH';mc=K.y;}reset();wait=70;}};
 // a walled cottage garden at golden hour: striped lawn, clover and daisies, dappled shade from the trees beyond the hedge,
 // a brick edging, and a hedge with a lit top and a shaded face (painted once, cached)
 const bg=()=>{const cc=A.c;X.vg(0,0,W,H,['#3f7a2c','#4a8a32','#3a7028']);
  for(let y=0;y<CH;y++)for(let x=0;x<CW;x++){const n=hs(x,y);cc.fillStyle=(x+y)%2?'rgba(150,220,100,'+(.08+n*.05).toFixed(3)+')':'rgba(30,80,30,'+(.08+n*.05).toFixed(3)+')';cc.fillRect(x*10,y*10+20,10,10);}
  for(let x=0;x<CW;x+=2){cc.fillStyle='rgba(255,255,210,.045)';cc.fillRect(x*10,20,10,210);}
  // dappled shade and warm light pools
  for(let i=0;i<16;i++){const x=hs(i,21)*W,y=24+hs(i,22)*206,r=14+hs(i,23)*26;X.ell(x,y,r,r*.6,'rgba(10,40,20,'+(.06+hs(i,24)*.06).toFixed(3)+')',hs(i,25)*3);}
  for(let i=0;i<6;i++){const x=hs(i,31)*W,y=30+hs(i,32)*190;X.glow(x,y,30+hs(i,33)*20,'#fff2b0',.07);}
  // clover patches, grass blades, daisies and buttercups
  for(let i=0;i<26;i++){const x=hs(i,41)*W,y=26+hs(i,42)*200;for(let k=0;k<5;k++){const a=k*1.26,px=x+Math.cos(a)*3,py=y+Math.sin(a)*2;X.disc(px,py,1.3,'rgba(40,110,40,.55)');X.disc(px-.3,py-.3,.6,'rgba(150,220,110,.4)');}}
  for(let i=0;i<260;i++){const x=hs(i,1)*W,y=20+hs(i,2)*210;cc.fillStyle=i%3?'rgba(30,80,20,.45)':'rgba(190,240,130,.38)';cc.fillRect(x,y,1,2);cc.fillRect(x+1.2,y-1,.8,2.5);}
  for(let i=0;i<30;i++){const x=hs(i,3)*W,y=26+hs(i,4)*198,col=['#ffffff','#ffe060','#ffffff','#ff9ac0'][i%4];X.disc(x+.5,y+.8,1.6,'rgba(0,0,0,.18)');for(let k=0;k<5;k++)X.disc(x+Math.cos(k*1.26)*1.3,y+Math.sin(k*1.26)*1.3,.9,col);X.disc(x,y,.7,'#ffbf2f');}
  // brick edging just inside the hedge
  const bricks=(x,y,w,h)=>{X.rr(x,y,w,h,1,'#9a5a3a');cc.fillStyle='rgba(255,220,180,.22)';cc.fillRect(x,y,w,.8);cc.fillStyle='rgba(40,16,8,.4)';if(w>h)for(let k=x;k<x+w;k+=6)cc.fillRect(k,y,.6,h);else for(let k=y;k<y+h;k+=6)cc.fillRect(x,k,w,.6);};
  bricks(3,22,W-6,2.5);bricks(3,227.5,W-6,2.5);bricks(3,22,2.5,208);bricks(W-5.5,22,2.5,208);
  // hedge: shaded face, lit leafy top, highlight clusters
  const hedge=(x,y,w,h)=>{X.rr(x,y,w,h,3,X.lg(0,y,0,y+h,['#4a9a3a','#2a6a26','#174a18']));for(let i=0;i<w*h/16;i++){const px=x+hs(i,x+y)*w,py=y+hs(y,i)*h,r=1.4+hs(i,7)*1.2;X.disc(px,py+.6,r,'rgba(10,40,10,.35)');X.disc(px,py,r,i%3?'#3e8a34':i%2?'#5aae44':'#2a6a28');if(i%4===0)X.disc(px-.5,py-.6,r*.45,'rgba(200,255,150,.35)');}};
  hedge(0,16,W,6);hedge(0,230,W,10);hedge(0,16,3,224);hedge(W-3,16,3,224);
  X.vg(0,22,W,12,['rgba(0,30,0,.3)','rgba(0,0,0,0)']);X.hg(3,22,10,208,['rgba(0,30,0,.2)','rgba(0,0,0,0)']);X.glow(30,20,160,'#ffe0a0',.1);X.vignette(.36);};
 const hs=(i,j)=>{let h=(i*374761393+j*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
 const fruit=(x,y,gold_)=>{const c=A.c,b=Math.sin(A.t*.15)*1.2;X.shadow(x+1,y+4,4,1.5,.4);if(lo())X.glow(x,y+b,12,gold_?'#ffd040':'#ff4040',.35);X.orb(x,y+b,4.4,gold_?'#ffc020':'#e8303a');X.ell(x+2,y+b-5,2.2,1,'#4ccf5a',-.6);c.fillStyle='#6a4020';c.fillRect(x-.4,y+b-6,1,2);if(gold_&&A.t%20<6)X.glow(x-1.5,y+b-1.5,4,'#ffffff',.9);};
 g.draw=()=>{X.cache('snakeduel_bg5',bg);const c=A.c,k=wait>0?1:t/STEP,lerp=(i,j)=>{const a=s[i][j],b=ps[i]&&ps[i][j]?ps[i][j]:a;return[(b[0]+(a[0]-b[0])*k)*10+5,(b[1]+(a[1]-b[1])*k)*10+25];};
  for(const r of rocks){const x=r[0]*10+5,y=r[1]*10+25;X.shadow(x+1,y+4,6,2,.4);X.disc(x,y,5.5,X.rg(x-2,y-2,.5,x,y,6,['#c8c4b8','#8a8678','#5a564a']));X.ell(x-1,y+3,3,1,'rgba(60,110,40,.6)');}
  fruit(f[0]*10+5,f[1]*10+25,0);if(gold)fruit(gold[0]*10+5,gold[1]*10+25,1);
  s.forEach((sn,i)=>{c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=8;c.lineCap='round';c.lineJoin='round';c.beginPath();sn.forEach((q,j)=>{const p=lerp(i,j);if(j)c.lineTo(p[0]+1.5,p[1]+3);else c.moveTo(p[0]+1.5,p[1]+3);});c.stroke();c.lineCap='butt';c.lineJoin='miter';});
  s.forEach((sn,i)=>{const n=sn.length,base=i?'#e83a8a':'#2ac0b0',dark=i?'#7a1040':'#0e6a62',light=i?'#ff9ad0':'#8ffff0';const P=sn.map((q,j)=>lerp(i,j));
   c.lineCap='round';c.lineJoin='round';c.strokeStyle=dark;c.lineWidth=8.5;c.beginPath();P.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.strokeStyle=base;c.lineWidth=6.5;c.stroke();c.strokeStyle=X.rgba(light,.55);c.lineWidth=2;c.beginPath();P.forEach((p,j)=>j?c.lineTo(p[0]-1,p[1]-1.5):c.moveTo(p[0]-1,p[1]-1.5));c.stroke();c.lineCap='butt';c.lineJoin='miter';
   for(let j=2;j<n;j+=2){const p=P[j];if(i)X.poly([[p[0],p[1]-2],[p[0]+2,p[1]],[p[0],p[1]+2],[p[0]-2,p[1]]],'rgba(255,230,120,.65)');else X.disc(p[0],p[1],1.6,'rgba(10,40,60,.55)');}
   const h=P[0],dd=d[i];if(lo())X.glow(h[0],h[1],16+eat[i],PC[i],.3);X.ell(h[0]+dd[0]*1.5,h[1]+dd[1]*1.5,5.6,5.6,X.rg(h[0]-2,h[1]-2,.5,h[0],h[1],6,[light,base,dark]));
   for(const sd of[-1,1]){const px=h[0]+dd[0]*2.5-dd[1]*sd*2.6,py=h[1]+dd[1]*2.5+dd[0]*sd*2.6;X.disc(px,py,1.8,'#fff');X.disc(px+dd[0]*.7,py+dd[1]*.7,.9,'#111');}
   if((A.t+i*20)%40<8){const tx=h[0]+dd[0]*6,ty=h[1]+dd[1]*6;X.stroke([[tx,ty],[tx+dd[0]*3-dd[1],ty+dd[1]*3+dd[0]],[tx+dd[0]*4,ty+dd[1]*4]],'#ff3050',1);}
   if(eat[i]>6){X.disc(h[0]+dd[0]*5,h[1]+dd[1]*5,1.6,'#3a1010');}});
  if(lo())for(const b of bugs){const fl=Math.abs(Math.sin(A.t*.5+b.p))*2.4;if(b.k){X.ell(b.x-1.5,b.y,fl,2,'#ffb0e0');X.ell(b.x+1.5,b.y,fl,2,'#ffb0e0');X.disc(b.x,b.y,.8,'#3a2a3a');}else{X.disc(b.x,b.y,1.4,'#ffd040');c.fillStyle='#1a1a1a';c.fillRect(b.x-.4,b.y-1.4,.8,2.8);X.ell(b.x,b.y-1.6,fl*.7,1,'rgba(255,255,255,.7)');}}
  fx.draw();X.bar('','','ROUND '+rnd_+'   FIRST TO 3');A.hud2(sc[0],sc[1]);for(let q=0;q<3;q++){X.disc(54+q*8,9,2.6,q<sc[0]?PC[0]:'rgba(255,255,255,.18)');X.disc(266-q*8,9,2.6,q<sc[1]?PC[1]:'rgba(255,255,255,.18)');}
  if(wait>0){if(msg&&wait>28){X.panel(100,96,120,30,mc);X.ot(msg,160,103,mc,2,'c');}else X.ot(wait>15?'READY':'GO!',160,110,K.y,2,'c');}};
 return g;}});

/* ---- BLAST MAZE ---- */
A.add({id:'blast',name:'BLAST MAZE',cat:'VERSUS',vs:1,how:'MOVE. A DROPS A BOMB. BLOW UP CRATES AND YOUR RIVAL. FIRST TO 3.',make(){
 const g={over:null,score:0},GW=15,GH=11,CS=18,OX=25,OY=24,fx=X.fx();let m,p,bombs,fire,sc=[0,0],wait=40,step=[0,0];
 const reset=()=>{m=[];for(let y=0;y<GH;y++){m.push([]);for(let x=0;x<GW;x++)m[y].push(x===0||y===0||x===GW-1||y===GH-1||(x%2===0&&y%2===0)?1:Math.random()<.55?2:0);}[[1,1],[2,1],[1,2],[GW-2,GH-2],[GW-3,GH-2],[GW-2,GH-3]].forEach(c=>m[c[1]][c[0]]=0);p=[{x:1,y:1,fx:1,fy:1,mv:0,d:1},{x:GW-2,y:GH-2,fx:GW-2,fy:GH-2,mv:0,d:-1}];bombs=[];fire=[];wait=40;};reset();
 const dang=(x,y)=>bombs.some(b=>(b.x===x&&Math.abs(b.y-y)<=2)||(b.y===y&&Math.abs(b.x-x)<=2))||fire.some(f=>f.x===x&&f.y===y);
 g.update=()=>{if(wait>0){wait--;return;}
  if(A.cpu){const q=p[1],o=p[0];let o2={};const opts=[[1,0,'r'],[-1,0,'l'],[0,1,'d'],[0,-1,'u']].filter(v=>m[q.y+v[1]][q.x+v[0]]===0&&!bombs.some(b=>b.x===q.x+v[0]&&b.y===q.y+v[1]));
   if(dang(q.x,q.y)){const safe=opts.filter(v=>!dang(q.x+v[0],q.y+v[1]));const v=(safe.length?safe:opts)[0];if(v)o2[v[2]]=1;}
   else{const near=Math.abs(o.x-q.x)+Math.abs(o.y-q.y)<=2,crate=[[1,0],[-1,0],[0,1],[0,-1]].some(v=>m[q.y+v[1]][q.x+v[0]]===2);if((near||crate)&&Math.random()<.04+.06*A.ai&&!bombs.some(b=>b.o===1)&&opts.some(v=>!dang(q.x+v[0],q.y+v[1])))o2.a=1;else if(Math.random()<.5){let best=opts.filter(v=>!dang(q.x+v[0],q.y+v[1]));best.sort((a,b)=>(Math.abs(o.x-q.x-a[0])+Math.abs(o.y-q.y-a[1]))-(Math.abs(o.x-q.x-b[0])+Math.abs(o.y-q.y-b[1])));if(best.length){const v=Math.random()<A.ai?best[0]:best[ri(best.length)];o2[v[2]]=1;}}}A.bot(o2);}
  for(let i=0;i<2;i++){const q=p[i],k=A.in(i);if(q.mv>0){q.mv--;step[i]+=.4;q.fx+=(q.x-q.fx)*.35;q.fy+=(q.y-q.fy)*.35;}else{q.fx=q.x;q.fy=q.y;const dx=ax(k),dy=dx?0:ay(k);if(dx)q.d=dx;if((dx||dy)&&m[q.y+dy][q.x+dx]===0&&!bombs.some(b=>b.x===q.x+dx&&b.y===q.y+dy)){q.x+=dx;q.y+=dy;q.mv=i&&A.cpu?9-3*A.ai:6;}}
   if(A.hit(i).a&&!bombs.some(b=>b.x===q.x&&b.y===q.y)&&bombs.filter(b=>b.o===i).length<2){bombs.push({x:q.x,y:q.y,t:120,o:i});S('blip');}}
  for(const b of bombs){b.t--;if(b.t<=0){b.dead=1;S('boom');const bx=OX+b.x*CS+9,by=OY+b.y*CS+9;fx.ring(bx,by,'#ffd080',30,14);fire.push({x:b.x,y:b.y,t:20});for(const v of[[1,0],[-1,0],[0,1],[0,-1]])for(let n=1;n<=2;n++){const x=b.x+v[0]*n,y=b.y+v[1]*n;if(m[y][x]===1)break;fire.push({x,y,t:20});if(m[y][x]===2){m[y][x]=0;fx.debris(OX+x*CS+9,OY+y*CS+9,'#c8853a',7,2);break;}const ob=bombs.find(o=>o.x===x&&o.y===y&&!o.dead);if(ob)ob.t=1;}}}
  bombs=bombs.filter(b=>!b.dead);fire.forEach(f=>f.t--);fire=fire.filter(f=>f.t>0);const dead=p.map(q=>fire.some(f=>f.x===q.x&&f.y===q.y));
  if(dead[0]||dead[1]){p.forEach((q,i)=>{if(dead[i])fx.spark(OX+q.x*CS+9,OY+q.y*CS+9,PC[i],18,3);});fx.flash('#ffffff',8);if(dead[0]!==dead[1]){const w=dead[0]?1:0;sc[w]++;if(sc[w]>=3){g.over=A.win(w);return;}}reset();}};
 g.draw=()=>{const c=A.c;X.cache('blast_floor2',()=>{const c=A.c;
   // a castle courtyard ringed by a moat: lawn with tufts and daisies between the stone pillars
   X.vg(0,0,W,H,['#1e4a6a','#163a58','#0e2a44']);c.strokeStyle='rgba(180,220,255,.18)';c.lineWidth=.7;for(let i=0;i<40;i++){const x=(i*53)%W,y=(i*37)%H;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+5,y-2,x+10,y);c.stroke();}
   for(let i=0;i<8;i++){const x=i%2?W-8:8,y=20+i*28;X.ell(x,y,5,2.4,'#3a8a4a');X.disc(x+2,y-1,1.2,'#f0a0c0');}
   X.rr(OX-4,OY-4,GW*CS+8,GH*CS+8,3,'rgba(0,0,0,.45)');
   for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const X0=OX+x*CS,Y0=OY+y*CS,k=(x*7+y*11)%5;c.fillStyle=(x+y)%2?'#4a9a3e':'#52a444';c.fillRect(X0,Y0,CS,CS);c.fillStyle='rgba(30,70,20,.35)';for(let q=0;q<4;q++){const tx=X0+2+((k*5+q*7)%14),ty=Y0+3+((k*3+q*5)%13);c.fillRect(tx,ty,1,2.4);c.fillRect(tx+1.4,ty+.6,1,1.8);}if(k===2){X.disc(X0+12,Y0+6,1.2,'#ffffff');X.disc(X0+12,Y0+6,.5,'#ffd040');}c.fillStyle='rgba(255,255,200,.06)';c.fillRect(X0,Y0,CS,1);}
   X.vg(OX,OY,GW*CS,40,['rgba(255,240,200,.1)','rgba(255,240,200,0)']);});
  m.forEach((row,y)=>row.forEach((v,x)=>{const X0=OX+x*CS,Y0=OY+y*CS;if(v){c.fillStyle='rgba(0,0,0,.3)';c.fillRect(X0+3,Y0+4,CS,CS-2);}}));
  m.forEach((row,y)=>row.forEach((v,x)=>{const X0=OX+x*CS,Y0=OY+y*CS;if(v===1){const edge=x===0||y===0||x===GW-1||y===GH-1;X.rr(X0,Y0,CS,CS,1.5,X.lg(0,Y0,0,Y0+CS,edge?['#a89c8a','#7a705e','#5a5244']:['#9a9aa8','#6e6e80','#4e4e5e']));c.fillStyle='rgba(0,0,0,.28)';c.fillRect(X0,Y0+6,CS,.8);c.fillRect(X0,Y0+12,CS,.8);c.fillRect(X0+((x+y)%2?6:10),Y0,.8,6);c.fillRect(X0+((x+y)%2?12:4),Y0+6,.8,6);c.fillRect(X0+((x+y)%2?7:11),Y0+12,.8,6);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(X0+1,Y0+1,CS-2,1);if(!edge&&(x*3+y)%4===0){X.ell(X0+5,Y0+2,4,1.6,'rgba(90,150,60,.8)');}if(edge&&y===0&&x%2===0){X.rr(X0+3,Y0-3,CS-6,4,.5,'#b8ac98');}}else if(v===2){c.fillStyle=X.lg(0,Y0,0,Y0+CS,['#e8b070','#c8853a','#8a5a24']);c.fillRect(X0+1,Y0+1,CS-2,CS-2);c.strokeStyle='#5a3a14';c.lineWidth=1;c.strokeRect(X0+1.5,Y0+1.5,CS-3,CS-3);c.fillStyle='rgba(0,0,0,.18)';c.fillRect(X0+2,Y0+6,CS-4,1);c.fillRect(X0+2,Y0+11,CS-4,1);c.fillStyle='rgba(255,255,255,.2)';c.fillRect(X0+2,Y0+2,CS-4,1);}}));
  fire.forEach(f=>{const X0=OX+f.x*CS+9,Y0=OY+f.y*CS+9,k=f.t/20;X.glow(X0,Y0,16,'#ff8020',.6*k);X.rr(X0-8,Y0-8,16,16,6,X.rg(X0,Y0,0,X0,Y0,10,['#ffffff','#fff080','#ff9020','rgba(255,60,0,.5)']));});
  bombs.forEach(b=>{const X0=OX+b.x*CS+9,Y0=OY+b.y*CS+10,pu=b.t%20<10?1:0,r=6+pu*.8+(b.t<40?Math.sin(b.t)*1:0);X.shadow(X0,Y0+6,6,2,.35);X.orb(X0,Y0,r,b.t<40&&b.t%8<4?'#a02020':'#2a2a3a');c.fillStyle='#8a7a5a';c.fillRect(X0+2,Y0-r-2,2,3);X.glow(X0+3,Y0-r-3,5,'#ffd060',.8);X.disc(X0+3,Y0-r-3,1.2,'#fff');});
  p.forEach((q,i)=>{const X0=OX+q.fx*CS+9,Y0=OY+q.fy*CS+17;A.person(X0,Y0,{s:.5,c:PC[i],pants:i?'#5a1a3a':'#0a4a44',st:step[i],d:q.d,id:i*3+1,cap:i?'#ffcf3f':'#ffffff'});});
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);if(wait>0)X.ot('FIGHT!',160,110,K.y,3,'c');};
 return g;}});

/* ---- TUG OF WAR ---- */
A.add({id:'tug',name:'TUG OF WAR',cat:'VERSUS',vs:1,how:'TAP LEFT/RIGHT FAST. PULL THE FLAG OVER YOUR LINE.',make(){
 const g={over:null,score:0},fx=X.fx();let pos=0,last=['',''],t=-90,yank=[0,0];
 g.update=()=>{t++;yank=yank.map(v=>v?v-1:0);if(t<0)return;for(let i=0;i<2;i++){if(A.cpu&&i===1){pos+=(.28+.32*A.ai)*(Math.random()<.9?1:0);if(A.t%10===0)yank[1]=5;continue;}const h=A.hit(i);for(const n of['l','r'])if(h[n]&&last[i]!==n){last[i]=n;pos+=i?1.6:-1.6;yank[i]=5;if(Math.random()<.3)fx.spark(i?250+pos:70+pos,186,'#c8a070',2,1.2);}}pos*=.995;if(Math.abs(pos)>=60){g.over=A.win(pos<0?0:1);S('win');A.shake=6;fx.debris(160+pos,190,'#6a4a2a',16,3);A.confetti&&A.confetti();}};
 const bg=()=>{const c=A.c;X.sky(['#3a7ad8','#7ab8f0','#d8f0ff'],150);X.glow(270,30,90,'#fff6c0',.5);X.disc(270,30,14,'#fffbe0');X.hills(128,26,'#8ab8d8',0,.015,7);
  X.rr(-4,106,328,48,2,X.lg(0,106,0,154,['#6a6a88','#4a4a64']));for(let r=0;r<5;r++){const y=112+r*8;c.fillStyle='rgba(0,0,0,.25)';c.fillRect(0,y+5,W,2);for(let x=3+(r%2)*3;x<W;x+=7){const k=(x*31+r*17)%11;c.fillStyle=['#ff4f6d','#4dabff','#ffcf3f','#2fd6c3','#ff4f9a','#ffffff','#3ddc84'][k%7];c.fillRect(x-2,y+1,5,4);c.fillStyle=['#f2c8a0','#c8905a','#8a5a3a','#f0d8c0'][k%4];X.disc(x+.5,y,2,c.fillStyle);if(k===3){c.fillStyle='#ffcf3f';c.fillRect(x-3,y-5,1.5,4);}}}
  for(let i=0;i<12;i++){const x=i*28+6;X.stroke([[x,100],[x+28,100]],'rgba(255,255,255,.6)',.6);X.poly([[x+4,100],[x+12,100],[x+8,108]],i%2?'#ff4f9a':'#2fd6c3');}
  X.turf(0,150,W,90,'#3a9a3a','#45a845',16,true);X.vg(0,150,W,10,['rgba(0,0,0,.25)','rgba(0,0,0,0)']);X.ell(160,194,46,11,X.lg(0,183,0,205,['#7a5430','#4a3018','#3a2410']));X.ell(150,191,14,3,'rgba(255,255,255,.14)');X.ell(172,197,8,2,'rgba(255,255,255,.08)');
  c.fillStyle='rgba(255,255,255,.85)';c.fillRect(99,160,3,56);c.fillRect(218,160,3,56);X.poly([[100,156],[112,159],[100,162]],'#2fd6c3');X.poly([[220,156],[208,159],[220,162]],'#ff4f9a');X.vignette(.35);};
 g.draw=()=>{X.cache('tug_bg2',bg);const c=A.c,fxp=160+pos,y0=176,str=Math.min(1,Math.abs(pos)/60);
  for(let i=0;i<3;i++){const x=((A.t*.15+i*130)%(W+80))-40,y=26+i*14;X.ell(x,y,22,6,'rgba(255,255,255,.75)');X.ell(x+12,y-4,12,6,'rgba(255,255,255,.8)');}
  const sg=Math.sin(A.t*.5)*(yank[0]||yank[1]?1:.3);c.strokeStyle='#a8743a';c.lineWidth=3.2;c.beginPath();c.moveTo(20+pos,y0);c.quadraticCurveTo(160+pos,y0+3+sg,300+pos,y0);c.stroke();c.strokeStyle='rgba(60,30,10,.5)';c.lineWidth=1;for(let x=24;x<300;x+=6){c.beginPath();c.moveTo(x+pos,y0-1.5);c.lineTo(x+3+pos,y0+1.5);c.stroke();}c.strokeStyle='rgba(255,230,180,.35)';c.beginPath();c.moveTo(20+pos,y0-1);c.quadraticCurveTo(160+pos,y0+2+sg,300+pos,y0-1);c.stroke();
  X.shadow(fxp,y0+3,6,1.5,.4);c.fillStyle='#ddd';c.fillRect(fxp-1,y0-34,2,36);const w=Math.sin(A.t*.2)*2;if(lo())X.glow(fxp+9,y0-29,14,'#ffcf3f',.3);X.poly([[fxp+1,y0-34],[fxp+18,y0-30+w],[fxp+1,y0-24]],X.lg(fxp,0,fxp+18,0,['#ffe680','#ffb020']));
  [0,1].forEach(i=>{const d=i?-1:1;for(let j=0;j<3;j++){const x=(i?236+j*22:84-j*22)+pos-(yank[i]?d*2:0);X.shadow(x,203,8,2,.35);c.save();c.translate(x,200);c.rotate(-d*(.3+(yank[i]?.08:0)));A.person(0,0,{s:.85,c:PC[i],pants:'#2a2a3a',st:yank[i]?1:0,d,id:i*3+j,arm1:d>0?-1.3:1.85,arm2:d>0?-1.85:1.3,cap:j===0?(i?'#ffcf3f':'#ffffff'):undefined});c.restore();if(yank[i]===5&&j===2&&lo())fx.spark(x-d*4,204,'#c8a070',2,1);}});
  fx.draw();X.bar();A.hud2('','');const bw=160,bx=160-bw/2,f=.5-pos/120;X.rr(bx-2,18,bw+4,12,6,'rgba(0,0,0,.55)');X.rr(bx,20,bw*f,8,4,X.lg(0,20,0,28,['#9ffff0','#2fd6c3','#14907f']));X.rr(bx+bw*f,20,bw*(1-f),8,4,X.lg(0,20,0,28,['#ffb0d8','#ff4f9a','#a02060']));c.fillStyle='rgba(255,255,255,.7)';c.fillRect(159,17,2,14);X.poly([[bx+bw*f,16],[bx+bw*f+7,19],[bx+bw*f,22]],'#ffcf3f');c.fillStyle='#ffffff';c.fillRect(bx+bw*f-.5,15,1.2,16);
  if(str>.6&&t>=0)X.rrs(1.5,1.5,W-3,H-3,6,X.rgba(pos<0?'#2fd6c3':'#ff4f9a',(str-.6)*1.5*(.6+.4*Math.sin(A.t*.3))),3);
  const rd=t<0;X.ot(rd?(t<-60?'READY...':t<-30?'SET...':'GO!'):'PULL!',160,40,rd?'#ffffff':K.y,3,'c');};
 return g;}});

/* ---- LASER PAINT ---- */
A.add({id:'paint',name:'LASER PAINT',cat:'VERSUS',vs:1,how:'MOVE TO PAINT TILES. A FIRES A LASER THAT PAINTS A LINE. MOST TILES IN 45 SEC.',make(){
 const g={over:null,score:0},GW=20,GH=13,CS=14,OX=20,OY=26,fx=X.fx();let gr=new Uint8Array(GW*GH),age=new Uint8Array(GW*GH),p=[{x:2,y:6,fx:1,fy:0,cd:0},{x:17,y:6,fx:-1,fy:0,cd:0}],time=2700,t=0,lasers=[];
 const paint=(i,v)=>{if(gr[i]!==v){if(gr[i]&&A.gfx!=='off')fx.spark(OX+(i%GW)*CS+7,OY+((i/GW)|0)*CS+7,PC[v-1],3,1.3);gr[i]=v;age[i]=10;}};
 g.update=()=>{time--;t++;for(let i=0;i<age.length;i++)if(age[i])age[i]--;if(A.cpu){const q=p[1];let best=null,bs=-1;for(const v of[[1,0,'r'],[-1,0,'l'],[0,1,'d'],[0,-1,'u']]){let n=0,x=q.x,y=q.y;for(let k=0;k<6;k++){x+=v[0];y+=v[1];if(x<0||y<0||x>=GW||y>=GH)break;if(gr[y*GW+x]!==2)n++;}n+=rnd(A.ai<.6?4:1);if(n>bs){bs=n;best=v;}}A.bot({[best[2]]:t%2===0,a:bs>3&&Math.random()<.08*A.ai});}
  for(let i=0;i<2;i++){const q=p[i],k=A.in(i);if(q.cd>0)q.cd--;if(t%(i&&A.cpu?7-2*A.ai:5)===0){const dx=ax(k),dy=dx?0:ay(k);if(dx||dy){q.fx=dx;q.fy=dy;const nx=q.x+dx,ny=q.y+dy;if(nx>=0&&ny>=0&&nx<GW&&ny<GH&&!p.some((o,j)=>j!==i&&o.x===nx&&o.y===ny)){q.x=nx;q.y=ny;}}}paint(q.y*GW+q.x,i+1);
   if(A.hit(i).a&&q.cd===0){q.cd=60;let x=q.x,y=q.y;const cells=[];for(let n=0;n<8;n++){x+=q.fx;y+=q.fy;if(x<0||y<0||x>=GW||y>=GH)break;paint(y*GW+x,i+1);cells.push([x,y]);}lasers.push({c:cells,t:12,i,x0:q.x,y0:q.y});S('shoot');A.shake=Math.max(A.shake||0,1.5);fx.ring(OX+q.x*CS+7,OY+q.y*CS+7,PC[i],14,10);if(cells.length){const e=cells[cells.length-1];fx.spark(OX+e[0]*CS+7,OY+e[1]*CS+7,PC[i],8,2);}}}
  lasers.forEach(l=>l.t--);lasers=lasers.filter(l=>l.t>0);if(time<=0){let a=0,b=0;for(const v of gr){if(v===1)a++;if(v===2)b++;}g.over=a===b?'DRAW!':A.win(a>b?0:1);}};
 g.draw=()=>{X.cache('paint_bg4',()=>{const c=A.c;
   // a nightclub light floor: speaker stacks and a crowd at the sides, a chrome rail, and dark glass LED panels waiting to be lit
   X.sky(['#140a2a','#0c0618','#05030c']);for(const[x,col]of[[0,'#2fd6c3'],[W,'#ff4f9a']]){X.glow(x,120,110,col,.16);}
   for(const sx of[0,302]){X.rr(sx,30,18,176,2,'#16121e');for(let k=0;k<4;k++){const cy=48+k*42;X.disc(sx+9,cy,7,'#08060c');X.disc(sx+9,cy,5,X.rg(sx+7,cy-2,1,sx+9,cy,5,['#5a5a6a','#2a2a34']));X.disc(sx+9,cy,1.8,'#0a0a10');}}
   for(let i=0;i<18;i++){const x=(i*37)%W,hh=10+(i*7)%8;X.ell(x,H-4,7,hh,'rgba(10,6,20,.9)');X.disc(x,H-6-hh,4.5,'rgba(10,6,20,.9)');}
   X.rr(OX-8,OY-8,GW*CS+15,GH*CS+15,6,'rgba(0,0,0,.55)');X.rr(OX-6,OY-6,GW*CS+11,GH*CS+11,5,X.lg(0,OY-6,0,OY+GH*CS+6,['#d8dce8','#7a8094','#3a3e4c','#9aa0b4']));X.rr(OX-2,OY-2,GW*CS+3,GH*CS+3,3,'#050308');
   for(let i=0;i<GW*GH;i++){const x=OX+(i%GW)*CS,y=OY+((i/GW)|0)*CS;X.rr(x,y,CS-1,CS-1,1.5,X.lg(x,y,x+CS,y+CS,['#1e1a2e','#120e1e']));c.strokeStyle='rgba(255,255,255,.06)';c.lineWidth=.5;c.strokeRect(x+2,y+2,CS-5,CS-5);c.fillStyle='rgba(255,255,255,.07)';c.fillRect(x+1,y+1,CS-3,.8);}
   c.fillStyle='rgba(255,255,255,.03)';X.poly([[OX,OY],[OX+90,OY],[OX+30,OY+GH*CS],[OX,OY+GH*CS]],'rgba(255,255,255,.025)');X.vignette(.4);});
  // rail bulbs chase round the floor, and coloured beams sweep down from the rig
  {const c=A.c,n=40,per=2*(GW*CS+GH*CS);for(let k=0;k<n;k++){let d=k/n*per,x,y;const w=GW*CS+4,h=GH*CS+4;if(d<w){x=OX-4+d;y=OY-4;}else if(d<w+h){x=OX+GW*CS;y=OY-4+d-w;}else if(d<2*w+h){x=OX+GW*CS-(d-w-h);y=OY+GH*CS;}else{x=OX-4;y=OY+GH*CS-(d-2*w-h);}const on=((k+(A.t>>2))%5)===0;X.disc(x,y,1.1,on?'#fff6c0':'rgba(255,240,200,.25)');if(on&&A.gfx!=='off')X.glow(x,y,5,'#ffe9a0',.5);}
   if(A.gfx==='high')for(let k=0;k<3;k++){const a=Math.sin(A.t*.013+k*2.1)*.5,x0=60+k*100,col=['#2fd6c3','#c86dff','#ff4f9a'][k];X.poly([[x0-3,0],[x0+3,0],[x0+Math.sin(a)*220+22,H],[x0+Math.sin(a)*220-22,H]],X.rgba(col,.05));}}const c=A.c;let a=0,b=0;
  for(let i=0;i<GW*GH;i++){const v=gr[i];if(!v)continue;if(v===1)a++;else b++;const x=OX+(i%GW)*CS,y=OY+((i/GW)|0)*CS,s=age[i]?1+age[i]*.05:1,col=v===1?'#1fb8a8':'#d83a84';if(age[i]>5&&A.gfx!=='off')X.glow(x+6.5,y+6.5,12,PC[v-1],age[i]*.04);X.rr(x+6.5-6.5*s,y+6.5-6.5*s,13*s,13*s,1.5,X.lt(col,.75));X.rr(x+2,y+2,9,9,1.5,col);X.rr(x+4,y+4,5,5,1.5,X.lt(col,1.45));c.fillStyle='rgba(255,255,255,.3)';c.fillRect(x+1.5,y+1.2,10,.8);if(A.gfx!=='off'){const sw=((i%GW)+((i/GW)|0)-A.t*.25)%40;if(sw>-2&&sw<0||sw>38){c.fillStyle='rgba(255,255,255,.28)';c.fillRect(x+1,y+1,11,11);}}if(i%3===0){c.fillStyle='rgba(255,255,255,.18)';c.fillRect(x+3,y+4,2,2);}}
  lasers.forEach(l=>{if(!l.c.length)return;const e=l.c[l.c.length-1],k=l.t/12,P0=[OX+l.x0*CS+7,OY+l.y0*CS+7],P1=[OX+e[0]*CS+7,OY+e[1]*CS+7];c.globalAlpha=k;X.glow(P1[0],P1[1],18,PC[l.i],.7);X.glow(P0[0],P0[1],12,'#ffffff',.5);X.stroke([P0,P1],X.rgba(PC[l.i],.4),9*k+2);X.stroke([P0,P1],PC[l.i],5);X.stroke([P0,P1],'#ffffff',2);c.globalAlpha=1;});
  p.forEach((q,i)=>{const X0=OX+q.x*CS+6.5,Y0=OY+q.y*CS+6.5,bob=Math.sin(A.t*.2+i*3)*.8;X.glow(X0,Y0,15,PC[i],.4);X.shadow(X0,Y0+6,7,2.2,.45);X.ell(X0,Y0+5.5,4+Math.sin(A.t*.4)*.6,1.4,X.rgba(PC[i],.7));c.strokeStyle=X.rgba(PC[i],.8);c.lineWidth=1.2;c.beginPath();c.arc(X0,Y0+bob,8.5,A.t*.1,A.t*.1+4.4);c.stroke();X.orb(X0,Y0+bob-1,6,PC[i]);X.stroke([[X0,Y0+bob-1],[X0+q.fx*8,Y0+bob-1+q.fy*8]],'#ffffff',2.4);X.disc(X0+q.fx*8,Y0+bob-1+q.fy*8,1.6,'#ffffff');if(q.cd>0){c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1.5;c.beginPath();c.arc(X0,Y0+bob,10.5,-1.57,-1.57+6.283*(1-q.cd/60));c.stroke();}else A.ring(X0,Y0+bob,10.5,'rgba(255,255,255,.6)');});
  fx.draw();X.bar();A.hud2(a,b);const ts=Math.ceil(time/60),low=ts<=10;X.panel(138,1,44,16,low?'#ff4f6d':K.c);T(ts,160,4,low&&(A.t>>3)%2?'#ff4f6d':K.w,2,'c');const tot=Math.max(1,a+b);X.panel(16,222,288,14);X.meter(20,226,280,6,a/tot,'#2fd6c3','rgba(255,79,154,.85)');const sx=20+280*a/tot;X.disc(sx,229,3,'#ffffff');};
 return g;}});

/* ---- ARENA BLAST ---- */
A.add({id:'arena',name:'ARENA BLAST',cat:'VERSUS',vs:1,how:'MOVE. A FIRES WHERE YOU FACE. 5 HITS WINS.',make(){
 const g={over:null,score:0},PIL=[[80,70],[240,70],[80,170],[240,170],[160,120]],fx=X.fx();let p,sh=[],sc=[0,0],wait=30,hitF=[0,0];
 const blk=(x,y)=>x<12||x>W-12||y<28||y>H-12||PIL.some(c=>Math.hypot(c[0]-x,c[1]-y)<14);
 const reset=()=>{p=[{x:40,y:120,fx:1,fy:0,cd:0},{x:280,y:120,fx:-1,fy:0,cd:0}];sh=[];wait=30;};reset();
 g.update=()=>{hitF=hitF.map(v=>v?v-1:0);if(wait>0){wait--;return;}if(A.cpu){const q=p[1],o=p[0],dx=o.x-q.x,dy=o.y-q.y,al=Math.abs(dx)<8,alY=Math.abs(dy)<8;const rowBlk=PIL.some(c=>Math.abs(c.y-o.y)<16&&(c.x-q.x)*(c.x-o.x)<0),colBlk=PIL.some(c=>Math.abs(c.x-o.x)<16&&(c.y-q.y)*(c.y-o.y)<0);
   const near=sh.find(s=>s.o===0&&Math.hypot(s.x-q.x,s.y-q.y)<90&&(Math.abs(s.vx)>1?Math.abs(s.y-q.y)<14&&(s.x-q.x)*s.vx<0:Math.abs(s.x-q.x)<14&&(s.y-q.y)*s.vy<0));let o2={};
   if(near&&A.ai>.55){o2[Math.abs(near.vx)>Math.abs(near.vy)?(q.y<120?'d':'u'):(q.x<160?'r':'l')]=1;}
   else if((alY&&!rowBlk)||(al&&!colBlk)){o2={l:alY&&dx<0,r:alY&&dx>0,u:al&&dy<0,d:al&&dy>0,a:q.cd===0&&Math.random()<.15+.25*A.ai};}
   else{let mx=0,my=0;if(!rowBlk&&!alY)my=dy<0?-1:1;else if(!colBlk&&!al)mx=dx<0?-1:1;else{const lane=q.y<120?40:200;if(Math.abs(q.y-lane)>6)my=lane<q.y?-1:1;else mx=dx<0?-1:1;}
    if(mx&&blk(q.x+mx*22,q.y)){my=q.y<120?-1:1;mx=0;}else if(my&&blk(q.x,q.y+my*22)){mx=q.x<160?-1:1;my=0;}o2={l:mx<0,r:mx>0,u:my<0,d:my>0};if(Math.random()<.15-.12*A.ai)o2={[['l','r','u','d'][ri(4)]]:1};}A.bot(o2);}
  for(let i=0;i<2;i++){const q=p[i],k=A.in(i),sp=i&&A.cpu?1.2+1.2*A.ai:2.4,dx=ax(k),dy=ay(k);if(dx||dy){q.fx=dx;q.fy=dy;if(!blk(q.x+dx*sp,q.y))q.x+=dx*sp;if(!blk(q.x,q.y+dy*sp))q.y+=dy*sp;}if(q.cd>0)q.cd--;
   if(A.hit(i).a&&q.cd===0){q.cd=25;const m=Math.hypot(q.fx,q.fy)||1;sh.push({x:q.x+q.fx/m*10,y:q.y+q.fy/m*10,vx:q.fx/m*5,vy:q.fy/m*5,o:i});S('shoot');fx.spark(q.x+q.fx/m*12,q.y+q.fy/m*12,PC[i],4,1.5);}}
  for(const s of sh){s.x+=s.vx;s.y+=s.vy;if(blk(s.x,s.y)){s.dead=1;fx.spark(s.x,s.y,PC[s.o],5,1.8);}const o=p[1-s.o];if(Math.hypot(s.x-o.x,s.y-o.y)<8){s.dead=1;sc[s.o]++;S('boom');hitF[1-s.o]=20;fx.spark(o.x,o.y,'#ffffff',16,3);fx.ring(o.x,o.y,PC[1-s.o],30);fx.flash(PC[s.o],6);if(sc[s.o]>=5){g.over=A.win(s.o);return;}reset();return;}}sh=sh.filter(s=>!s.dead);};
 const bg=()=>{X.sky(['#1a1c2e','#101220']);const c=A.c;X.vg(0,18,W,10,['#2a2e48','#14162a']);for(let i=0;i<W;i+=16){c.fillStyle='rgba(255,255,255,.05)';c.fillRect(i,19,14,8);}
  for(let x=12;x<W-12;x+=24)for(let y=28;y<H-12;y+=24){X.vg(x,y,23,23,(x/24+y/24)%2<1?['#30354f','#262a42']:['#2a2e48','#222538']);c.fillStyle='rgba(150,170,255,.1)';c.fillRect(x,y,23,1);c.fillRect(x,y,1,23);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x,y+22,23,1);c.fillRect(x+22,y,1,23);for(const[rx,ry]of[[2,2],[20,2],[2,20],[20,20]]){c.fillStyle='rgba(0,0,0,.35)';c.fillRect(x+rx,y+ry+.6,1.2,1.2);c.fillStyle='rgba(200,210,255,.25)';c.fillRect(x+rx,y+ry,1.2,1.2);}
   if((x*7+y*3)%11===0){c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=.6;c.beginPath();c.moveTo(x+5,y+4);c.lineTo(x+11,y+12);c.lineTo(x+9,y+18);c.stroke();}}
  c.save();c.beginPath();c.rect(6,22,W-12,H-28);c.rect(12,28,W-24,H-40);c.clip('evenodd');for(let k=-20;k<W+H;k+=10){c.fillStyle=(k/10)%2?'#d8b030':'#1a1a20';X.poly([[k,22],[k+5,22],[k+5-(H),H],[k-(H),H]],c.fillStyle);}c.fillStyle='rgba(0,0,0,.3)';c.fillRect(0,0,W,H);c.restore();X.rrs(6.5,22.5,W-13,H-29,2,'rgba(0,0,0,.6)',1);
  c.strokeStyle='rgba(120,200,255,.35)';c.lineWidth=1;c.strokeRect(12,28,W-24,H-40);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(12,28,W-24,3);
  for(const[x,col]of[[40,'#2fd6c3'],[280,'#ff4f9a']]){X.glow(x,120,60,col,.14);X.ell(x,120,16,10,'rgba(0,0,0,.3)');c.strokeStyle=X.rgba(col,.55);c.lineWidth=1.2;c.beginPath();c.ellipse(x,120,15,9,0,0,6.283);c.stroke();c.strokeStyle=X.rgba(col,.25);c.beginPath();c.ellipse(x,120,10,6,0,0,6.283);c.stroke();}
  PIL.forEach(q=>{X.shadow(q[0]+4,q[1]+6,15,10,.45);X.disc(q[0],q[1]+3,12.5,'#2a2640');X.disc(q[0],q[1],12,X.lg(q[0]-12,0,q[0]+12,0,['#5a5684','#a8a4d4','#6a6698','#3a3660']));X.disc(q[0],q[1]-1,9,X.rg(q[0]-3,q[1]-4,0,q[0],q[1]-1,9,['#e0dcff','#8a86b8','#4a4670']));X.disc(q[0],q[1]-1,5,'#1a1630');for(let k=0;k<6;k++){const a=k*1.047;c.fillStyle='rgba(30,24,60,.6)';c.fillRect(q[0]+Math.cos(a)*10.5-.6,q[1]+Math.sin(a)*10.5-.6,1.2,1.2);}});X.vignette(.4);};
 g.draw=()=>{X.cache('arena_bg2',bg);const c=A.c;PIL.forEach((q,k)=>{const pu=.5+.5*Math.sin(A.t*.1+k);X.glow(q[0],q[1]-1,14,'#9a8aff',.18+.12*pu);X.orb(q[0],q[1]-1,3+pu*.8,'#b8a8ff');});
  sh.forEach(s=>{for(let k=1;k<4;k++){c.globalAlpha=.4*(1-k/4);X.disc(s.x-s.vx*k*.9,s.y-s.vy*k*.9,2.4-k*.4,PC[s.o]);}c.globalAlpha=1;X.glow(s.x,s.y,10,PC[s.o],.75);X.stroke([[s.x,s.y],[s.x-s.vx*2,s.y-s.vy*2]],'#ffffff',2);X.disc(s.x,s.y,1.4,'#ffffff');});
  p.forEach((q,i)=>{const m=Math.hypot(q.fx,q.fy)||1,a=Math.atan2(q.fy/m,q.fx/m);X.shadow(q.x+1,q.y+6,9,3.2,.45);X.glow(q.x,q.y,16,PC[i],.25);c.strokeStyle=X.rgba(PC[i],.5+.2*Math.sin(A.t*.2));c.lineWidth=1;c.beginPath();c.ellipse(q.x,q.y+5,9,3,0,0,6.283);c.stroke();if(hitF[i]&&hitF[i]%4<2)return;c.save();c.translate(q.x,q.y);X.orb(0,0,8,PC[i]);c.rotate(a);c.fillStyle='#e8e8f0';c.fillRect(3,-1.8,9,3.6);c.fillStyle='#555';c.fillRect(10,-2,2,4);X.disc(0,0,3.5,'#1a1a2a');X.disc(1,0,1.4,q.cd===0?'#3dff8b':'#ff4040');c.restore();});
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);for(let i=0;i<5;i++){X.disc(110+i*7,9,2,i<sc[0]?'#2fd6c3':'rgba(255,255,255,.15)');X.disc(210-i*7,9,2,i<sc[1]?'#ff4f9a':'rgba(255,255,255,.15)');}};
 return g;}});

/* ---- CHECKERS ---- */
A.add({id:'checkers',name:'CHECKERS',cat:'BOARD',vs:1,how:'PICK A PIECE, PICK A SQUARE. JUMPS CAPTURE. KINGS GO BACK.',make(){
 const g={over:null,score:0},fx=X.fx();let b=Array(64).fill(0),p=0,c={x:0,y:5},sel=-1,think=0,last=null;for(let i=0;i<64;i++){const x=i%8,y=(i/8)|0;if((x+y)%2){if(y<3)b[i]=2;if(y>4)b[i]=1;}}
 const own=(v,pl)=>v&&((v===1||v===3)?pl===0:pl===1);
 const moves=(bd,pl)=>{const out=[],caps=[];for(let i=0;i<64;i++){const v=bd[i];if(!own(v,pl))continue;const x=i%8,y=(i/8)|0,dirs=v>2?[[1,1],[-1,1],[1,-1],[-1,-1]]:pl===0?[[1,-1],[-1,-1]]:[[1,1],[-1,1]];
   for(const d of dirs){const nx=x+d[0],ny=y+d[1];if(nx<0||ny<0||nx>7||ny>7)continue;const t=ny*8+nx;if(!bd[t])out.push([i,t,-1]);else if(!own(bd[t],pl)){const jx=nx+d[0],jy=ny+d[1];if(jx>=0&&jy>=0&&jx<8&&jy<8&&!bd[jy*8+jx])caps.push([i,jy*8+jx,t]);}}}return caps.length?caps:out;};
 const apply=(bd,m)=>{let v=bd[m[0]];bd[m[0]]=0;if(m[2]>=0)bd[m[2]]=0;const y=(m[1]/8)|0;if(v===1&&y===0)v=3;if(v===2&&y===7)v=4;bd[m[1]]=v;};
 const ev=bd=>{let s=0;for(const v of bd)s+=v===2?1:v===4?2:v===1?-1:v===3?-2:0;return s;};
 const mm=(bd,pl,dp)=>{const ms=moves(bd,pl);if(!ms.length)return pl===1?-99:99;if(dp===0)return ev(bd);let best=pl===1?-1e9:1e9;for(const m of ms){const nb=bd.slice();apply(nb,m);const v=mm(nb,1-pl,dp-1);best=pl===1?Math.max(best,v):Math.min(best,v);}return best;};
 const sq=i=>[76+(i%8)*21+10.5,36+((i/8)|0)*21+10.5];
 const play=m=>{const was=b[m[0]];apply(b,m);last={f:m[0],t:m[1],k:0};S('hit');if(m[2]>=0){const[x,y]=sq(m[2]);fx.debris(x,y,(b[m[1]]%2)?'#ff4f9a':'#2fd6c3',8,2);fx.ring(x,y,'#ffffff',16,12);}if(b[m[1]]>2&&was<=2){const[x,y]=sq(m[1]);fx.pop(x,y-12,'KING!',K.y);fx.ring(x,y,K.y,20);}p=1-p;sel=-1;think=0;if(!moves(b,p).length){g.over=A.win(1-p);}};
 g.update=()=>{if(last&&last.k<1)last.k+=.15;if(A.cpu&&p===1){if(++think>35){const ms=moves(b,1);let best=-1e9,mv=ms[0];for(const m of ms){const nb=b.slice();apply(nb,m);const v=mm(nb,0,[0,1,3][A.lvl])+rnd(A.lvl?.3:3);if(v>best){best=v;mv=m;}}play(mv);}return;}
  const h=A.hit(human(p));mvCur(h,c,8,8);if(h.a){const i=c.y*8+c.x,ms=moves(b,p);if(sel>=0){const m=ms.find(m=>m[0]===sel&&m[1]===i);if(m)play(m);else if(own(b[i],p))sel=i;else S('lose');}else if(ms.some(m=>m[0]===i)){sel=i;S('blip');}else S('lose');}};
 const piece=(x,y,v,lift)=>{const col=v%2?'#2fd6c3':'#ff4f9a';X.shadow(x+1,y+3,8,4,.4);y-=lift||0;X.disc(x,y+1.6,8,X.lt(col,.45));X.disc(x,y,8,X.rg(x-3,y-3,1,x,y,8,[X.lt(col,1.4),col,X.lt(col,.7)]));A.c.strokeStyle=X.lt(col,.6);A.c.lineWidth=.8;A.c.beginPath();A.c.arc(x,y,5.5,0,6.283);A.c.stroke();if(v>2){X.poly([[x-4,y+2],[x-4,y-2],[x-2,y],[x,y-3.5],[x+2,y],[x+4,y-2],[x+4,y+2]],'#ffcf3f');}};
 g.draw=()=>{X.cache('checkers_bg2',()=>{const c=A.c;X.vg(0,0,W,H,['#3a2416','#2a180c','#160c06']);for(let y=0;y<H;y+=26){c.fillStyle='rgba(0,0,0,.25)';c.fillRect(0,y,W,1.2);for(let k=0;k<5;k++){c.fillStyle='rgba(255,200,140,'+(.02+k%2*.015)+')';c.fillRect(0,y+4+k*4.5,W,.8);}const o=(y*37)%120;c.fillStyle='rgba(0,0,0,.2)';c.fillRect(o,y,1,26);c.fillRect(o+170,y,1,26);}
   X.glow(160,120,210,'#ffd8a0',.22);X.shadow(164,218,104,10,.55);
   X.rr(64,24,192,192,8,X.lg(0,24,0,216,['#a8743e','#7a4e24','#4e2e12']));X.rr(68,28,184,184,6,X.lg(0,28,0,212,['#6a4020','#4a2a12']));X.rr(64,24,192,3,2,'rgba(255,230,190,.35)');
   for(let i=0;i<64;i++){const x=76+(i%8)*21,y=36+((i/8)|0)*21,dk=(i%8+((i/8)|0))%2;c.fillStyle=dk?X.lg(x,y,x+21,y+21,['#6e3c1c','#5a2e14','#663618']):X.lg(x,y,x+21,y+21,['#f8e2aa','#ead090','#f2d89c']);c.fillRect(x,y,21,21);for(let k=0;k<3;k++){c.fillStyle=dk?'rgba(30,12,4,.18)':'rgba(140,90,40,.12)';c.fillRect(x+1,y+3+k*6+((i*7)%4),19,.7);}}
   c.strokeStyle='rgba(30,14,4,.6)';c.lineWidth=1;c.strokeRect(75.5,35.5,169,169);X.glow(110,60,90,'#fff2d0',.12);
   X.shadow(290,196,16,5,.45);X.disc(290,184,13,'#e8e0d4');X.disc(290,184,10,'#7a4a24');X.disc(287,181,3,'rgba(255,255,255,.25)');X.rr(301,180,7,8,3,'#e8e0d4');
   X.rr(14,40,40,150,5,X.lg(0,40,0,190,['#5a3418','#3a200c']));X.rr(266,40,40,128,5,X.lg(0,40,0,168,['#5a3418','#3a200c']));X.vignette(.45);});
  const ms=moves(b,p),mine=!(A.cpu&&p===1);if(last){[last.f,last.t].forEach(i=>{const[x,y]=sq(i);A.c.fillStyle='rgba(255,230,120,.18)';A.c.fillRect(x-10.5,y-10.5,21,21);});}
  if(mine&&sel<0)ms.forEach(m=>{const[x,y]=sq(m[0]);X.glow(x,y,10,'#ffffff',.12);});
  for(let i=0;i<64;i++){const v=b[i],[x,y]=sq(i);if(sel>=0&&ms.some(m=>m[0]===sel&&m[1]===i)){X.disc(x,y,3+Math.sin(A.t*.2),'rgba(255,207,63,.8)');}if(v)piece(x,y,v,i===sel?3:0);}
  if(mine)cursor(76+c.x*21,36+c.y*21,21,21,sel===c.y*8+c.x?'#3ddc84':'#ffcf3f');fx.draw();X.bar();A.hud2('','');turnTag(A.nm(p)+' TO MOVE',PC[p]);};
 return g;}});

/* ---- NIM STICKS ---- */
A.add({id:'nim',name:'NIM STICKS',cat:'BOARD',vs:1,how:'PICK A ROW, TAKE 1+ STICKS. TAKE THE LAST STICK TO WIN.',make(){
 const g={over:null,score:0},fx=X.fx();let rows=[1,3,5,7],p=0,row=0,take=1,think=0,gone=[];
 const N0=[1,3,5,7],sx=(r,i)=>160-(N0[r]-1)*13+i*26;const play=(r,n)=>{const y=50+r*40,cnt=rows[r];for(let i=cnt-n;i<cnt;i++){const x=sx(r,i);gone.push({x,y,vx:rnd(2)-1,vy:-2-rnd(2),r:0,vr:rnd(.3)-.15,f:1});fx.spark(x,y+2,'#ffb030',6,1.8);A.burst(x,y+2,'#ff7a20',4,1.2);}fx.ring(sx(r,cnt-1),y+14,PC[p],22,12);fx.pop(sx(r,cnt-n/2-.5),y-8,'-'+n,'#ffffff');A.shake=Math.max(A.shake,1+n/2);rows[r]-=n;S('hit');if(rows.every(v=>!v)){fx.flash(PC[p],8);A.confetti&&A.confetti();}if(rows.every(v=>!v)){g.over=A.win(p);return;}p=1-p;row=rows.findIndex(v=>v);take=1;think=0;};
 g.update=()=>{gone.forEach(q=>{q.vy+=.25;q.x+=q.vx;q.y+=q.vy;q.r+=q.vr;});gone=gone.filter(q=>q.y<H+40);if(A.cpu&&p===1){if(++think>40){let x=rows.reduce((a,v)=>a^v,0),mv=null;if(x&&Math.random()<[.4,.8,1][A.lvl])for(let r=0;r<4;r++){const t=rows[r]^x;if(t<rows[r]){mv=[r,rows[r]-t];break;}}if(!mv){const rs=rows.map((v,i)=>i).filter(i=>rows[i]);const r=rs[ri(rs.length)];mv=[r,1+ri(rows[r])];}play(mv[0],mv[1]);}return;}
  const h=A.hit(human(p));if(h.u||h.d){do{row=(row+(h.u?3:1))%4;}while(!rows[row]);take=1;S('blip');}if(h.l){take=Math.max(1,take-1);S('blip');}if(h.r){take=Math.min(rows[row],take+1);S('blip');}if(h.a)play(row,take);};
 const stick=(x,y,hi,rot,fl)=>{const c=A.c;c.save();c.translate(x,y+15);if(rot)c.rotate(rot);if(!rot)X.shadow(3,17,5,1.6,.4);c.fillStyle=X.lg(-3,0,3,0,hi?['#fff0a0','#ffd060','#c89020']:['#f6dcb0','#dcae70','#a07034']);c.fillRect(-2.5,-13,5,30);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(-1.6,-12,1,28);X.ell(0,-14,3.8,4.8,X.rg(-1,-16,0,0,-14,4.8,hi?['#ffffff','#ff6a6a','#c01020']:['#ff9a9a','#d02a3a','#801020']));if(fl){X.glow(0,-20,10,'#ff9a30',.6);X.ell(0,-21,2.2,4.5+Math.random()*1.5,'#ffcf3f');X.ell(0,-20,1.2,2.5,'#ffffff');}if(hi&&lo())X.glow(0,0,16,'#ffcf3f',.25);c.restore();};
 g.draw=()=>{X.cache('nim_bg2',()=>{X.wood(0,0,W,H,'#4a2c16');X.glow(160,110,170,'#ffd890',.14);X.rr(34,32,262,186,14,'rgba(0,0,0,.4)');X.rr(30,26,262,186,14,X.lg(0,26,0,212,['#7a4a24','#5a3418','#3a200c']));X.rr(36,32,250,174,10,X.rg(160,100,10,160,116,160,['#1e7a4c','#12583a','#0a3a26']));
   const c=A.c;c.setLineDash&&c.setLineDash([3,3]);X.rrs(40.5,36.5,241,165,8,'rgba(255,240,200,.28)',1);c.setLineDash&&c.setLineDash([]);c.fillStyle='rgba(255,255,255,.025)';for(let i=0;i<400;i++)c.fillRect(40+(i*73)%240,36+(i*131)%164,1,1);
   N0.forEach((n,r)=>{const y=50+r*40;for(let i=0;i<n;i++){const x=sx(r,i);X.ell(x,y+32,6,2,'rgba(0,0,0,.3)');}X.rr(46,y+6,18,18,9,'rgba(0,0,0,.3)');});X.vignette(.5);});const mine=!(A.cpu&&p===1);
  rows.forEach((n,r)=>{const y=50+r*40,on=r===row&&mine;if(on){X.rr(72,y-8,176,42,8,X.rgba(PC[p],.1));X.rrs(72.5,y-7.5,175,41,8,X.rgba(PC[p],.35+.2*Math.sin(A.t*.15)),1);}X.orb(55,y+15,8,n?(on?PC[p]:'#8a6a4a'):'#3a2a1a');X.ot(n,55,y+11,'#ffffff',1,'c');for(let i=0;i<n;i++){const x=sx(r,i),hi=on&&i>=n-take;stick(x,y-(hi?4+Math.sin(A.t*.2):0),hi);}});
  gone.forEach(q=>stick(q.x,q.y,false,q.r,q.f));fx.draw();X.bar();A.hud2('','');turnTag(A.nm(p)+(A.cpu&&p===1?' THINKS':' TAKES '+take),PC[p]);X.ot('UP/DOWN ROW  LEFT/RIGHT AMOUNT  A TAKE',160,226,K.gr,1,'c');};
 return g;}});

/* ---- DOTS AND BOXES ---- */
A.add({id:'dots',name:'DOTS AND BOXES',cat:'BOARD',vs:1,how:'PICK AN EDGE, PRESS A. CLOSE A BOX TO SCORE AND GO AGAIN.',make(){
 const g={over:null,score:0},N=5,fx=X.fx();let hE=[],vE=[],box=[],bt=[],p=0,c={x:0,y:0,v:0},sc=[0,0],think=0,lastE=null;for(let i=0;i<N*(N-1);i++){hE.push(0);vE.push(0);}for(let i=0;i<(N-1)*(N-1);i++){box.push(0);bt.push(0);}
 const sides=(bx,by)=>(hE[by*(N-1)+bx]?1:0)+(hE[(by+1)*(N-1)+bx]?1:0)+(vE[by*N+bx]?1:0)+(vE[by*N+bx+1]?1:0);
 const place=(v,i)=>{(v?vE:hE)[i]=p+1;let got=0;for(let by=0;by<N-1;by++)for(let bx=0;bx<N-1;bx++)if(!box[by*(N-1)+bx]&&sides(bx,by)===4){box[by*(N-1)+bx]=p+1;bt[by*(N-1)+bx]=14;sc[p]++;got++;const qx=80+bx*40+20,qy=44+by*40+20;fx.spark(qx,qy,PC[p],12,2.4);fx.ring(qx,qy,PC[p],26,14);fx.pop(qx,qy-14,'+1',PC[p]);}if(got){A.shake=1.5+got;if(got>1)fx.pop(160,30,'DOUBLE!',K.y);}lastE=[v,i,10];S(got?'score':'blip');if(box.every(v=>v)){g.over=sc[0]===sc[1]?'DRAW!':A.win(sc[0]>sc[1]?0:1);return;}if(!got)p=1-p;think=0;};
 const gain=(v,i)=>{(v?vE:hE)[i]=1;let g_=0,bad=0;for(let by=0;by<N-1;by++)for(let bx=0;bx<N-1;bx++){const s=sides(bx,by);if(!box[by*(N-1)+bx]){if(s===4)g_++;if(s===3)bad++;}}(v?vE:hE)[i]=0;return[g_,bad];};
 g.update=()=>{bt=bt.map(v=>v?v-1:0);if(lastE&&lastE[2]>0)lastE[2]--;if(A.cpu&&p===1){if(++think>35){let best=-1e9,mv=null;for(let v=0;v<2;v++)for(let i=0;i<N*(N-1);i++){if((v?vE:hE)[i])continue;const[g_,bad]=gain(v,i);let s=g_*10-(A.lvl?bad*5:0)+rnd(A.lvl===2?.5:3);if(s>best){best=s;mv=[v,i];}}place(mv[0],mv[1]);}return;}
  const h=A.hit(human(p));if(h.b){c.v^=1;}if(h.l)c.x=(c.x+(c.v?N:N-1)-1)%(c.v?N:N-1);if(h.r)c.x=(c.x+1)%(c.v?N:N-1);if(h.u)c.y=(c.y+(c.v?N-1:N)-1)%(c.v?N-1:N);if(h.d)c.y=(c.y+1)%(c.v?N-1:N);if(c.v){c.x=Math.min(c.x,N-1);c.y=Math.min(c.y,N-2);}else{c.x=Math.min(c.x,N-2);c.y=Math.min(c.y,N-1);}if(h.a){const i=c.v?c.y*N+c.x:c.y*(N-1)+c.x;if(!(c.v?vE:hE)[i])place(c.v,i);else S('lose');}};
 g.draw=()=>{const S_=40,OX=80,OY=44,cx=A.c;X.cache('dots_bg2',()=>{X.wood(0,0,W,H,'#6a4428');X.vg(0,0,W,H,['rgba(0,0,0,.05)','rgba(0,0,0,.3)']);for(let i=1;i<5;i++)X.rr(46+i*.6,22+i*1.2,232,206,4,'rgba(0,0,0,.1)');X.rr(44,20,232,206,4,X.lg(0,20,0,226,['#fbf8ee','#f1ead6']));A.c.strokeStyle='rgba(80,120,200,.2)';A.c.lineWidth=1;for(let y=34;y<224;y+=10){A.c.beginPath();A.c.moveTo(46,y);A.c.lineTo(274,y);A.c.stroke();}A.c.strokeStyle='rgba(220,60,60,.35)';A.c.beginPath();A.c.moveTo(66,20);A.c.lineTo(66,226);A.c.stroke();for(let k=0;k<5;k++)X.disc(55,46+k*40,3.2,'#5a3a20');X.rr(285,40,22,150,3,'rgba(0,0,0,.25)');X.rr(283,36,20,150,3,X.lg(283,0,303,0,['#ffd84a','#f0b020','#c88a10']));X.poly([[283,186],[303,186],[293,204]],'#e8c8a0');X.poly([[290,198],[296,198],[293,204]],'#333');X.rr(283,30,20,8,2,'#ff8aa0');X.vignette(.45);});
  for(let i=0;i<(N-1)*N;i++){cx.globalAlpha=.18;if(!hE[i]){const x=OX+(i%(N-1))*S_,y=OY+((i/(N-1))|0)*S_;for(let k=6;k<S_-6;k+=6)cx.fillStyle='#3a3a5a',cx.fillRect(x+k,y-.5,3,1);}if(!vE[i]){const x=OX+(i%N)*S_,y=OY+((i/N)|0)*S_;for(let k=6;k<S_-6;k+=6)cx.fillStyle='#3a3a5a',cx.fillRect(x-.5,y+k,1,3);}cx.globalAlpha=1;}
  box.forEach((v,i)=>{if(!v)return;const x=OX+(i%(N-1))*S_,y=OY+((i/(N-1))|0)*S_,s=bt[i]?1+Math.sin(bt[i]*.45)*bt[i]*.025:1,col=PC[v-1],m=S_-8;cx.save();cx.translate(x+S_/2,y+S_/2);cx.scale(s,s);X.rr(-m/2,-m/2,m,m,4,X.lg(0,-m/2,0,m/2,[X.rgba(col,.55),X.rgba(col,.32)]));cx.save();cx.beginPath();cx.rect(-m/2+2,-m/2+2,m-4,m-4);cx.clip();cx.strokeStyle=X.rgba(X.lt(col,.7),.4);cx.lineWidth=1.3;cx.beginPath();for(let k=-m;k<m;k+=5){cx.moveTo(k-m/2,m/2);cx.lineTo(k+m/2,-m/2);}cx.stroke();cx.restore();X.ot(A.nm(v-1).slice(0,3),0,-4,X.lt(col,.75),1,'c');cx.restore();});
  const edge=(x1,y1,x2,y2,col,w,glow)=>{if(glow&&A.gfx!=='off')X.glow((x1+x2)/2,(y1+y2)/2,S_*.6,col,.3);X.stroke([[x1+.8,y1+1.2],[x2+.8,y2+1.2]],'rgba(0,0,0,.18)',w);X.stroke([[x1,y1],[x2,y2]],X.lt(col,.82),w);X.stroke([[x1,y1-.6],[x2,y2-.6]],X.rgba('#ffffff',.35),1);};
  hE.forEach((v,i)=>{if(v){const x=OX+(i%(N-1))*S_,y=OY+((i/(N-1))|0)*S_,nw=lastE&&lastE[0]===0&&lastE[1]===i&&lastE[2];edge(x,y,x+S_,y,PC[v-1],nw?3.6+lastE[2]*.25:3.6,nw);}});vE.forEach((v,i)=>{if(v){const x=OX+(i%N)*S_,y=OY+((i/N)|0)*S_,nw=lastE&&lastE[0]===1&&lastE[1]===i&&lastE[2];edge(x,y,x,y+S_,PC[v-1],nw?3.6+lastE[2]*.25:3.6,nw);}});
  if(!(A.cpu&&p===1)&&!g.over){const a=.55+.35*Math.sin(A.t*.2),x1=OX+c.x*S_,y1=OY+c.y*S_,x2=c.v?x1:x1+S_,y2=c.v?y1+S_:y1,taken=(c.v?vE[c.y*N+c.x]:hE[c.y*(N-1)+c.x]);cx.globalAlpha=a;X.glow((x1+x2)/2,(y1+y2)/2,S_*.6,taken?'#ff4f6d':PC[p],.35);X.stroke([[x1+(c.v?0:4),y1+(c.v?4:0)],[x2-(c.v?0:4),y2-(c.v?4:0)]],taken?'#ff4f6d':PC[p],5);cx.globalAlpha=1;}
  for(let i=0;i<N*N;i++){const x=OX+(i%N)*S_,y=OY+((i/N)|0)*S_;X.shadow(x+.6,y+1.6,4.2,2,.25);X.orb(x,y,4,'#34344e');}
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);turnTag(A.nm(p)+(A.cpu&&p===1?' THINKS':' TO MOVE'),PC[p]);X.ot('B FLIPS EDGE  '+(c.v?'|':'-'),160,230,'#5a4a3a',1,'c');};
 return g;}});

/* ---- MANCALA ---- */
A.add({id:'mancala',name:'MANCALA',cat:'BOARD',vs:1,how:'PICK A PIT, A SOWS COUNTER-CLOCKWISE. MOST IN YOUR STORE WINS.',make(){
 const g={over:null,score:0},fx=X.fx();let b=Array(14).fill(4),p=0,cur=0,think=0,pulse=Array(14).fill(0);b[6]=b[13]=0;
 const move=(bd,pl,pit)=>{let i=pl?7+pit:pit,n=bd[i];bd[i]=0;while(n>0){i=(i+1)%14;if(i===(pl?6:13))continue;bd[i]++;n--;}const own=pl?i>=7&&i<13:i<6;if(own&&bd[i]===1&&bd[12-i]>0){bd[pl?13:6]+=bd[12-i]+1;bd[i]=0;bd[12-i]=0;}return i===(pl?13:6);};
 const finish=()=>{for(let i=0;i<6;i++){b[6]+=b[i];b[i]=0;b[13]+=b[i+7];b[i+7]=0;}g.over=b[6]===b[13]?'DRAW!':A.win(b[6]>b[13]?0:1);};
 const pp=i=>i===6?[288,120]:i===13?[36,120]:i<6?[75+i*34,145]:[75+(12-i)*34,95];
 const play=pit=>{const before=b.slice(),again=move(b,p,pit);b.forEach((v,i)=>{if(v>before[i]){pulse[i]=12;const[x,y]=pp(i);fx.spark(x,y,'#ffe0a0',3,1.2);}else if(v<before[i]&&i!==(p?7+pit:pit)){const[x,y]=pp(i);fx.debris(x,y,GC[i%6],5,1.6);fx.pop(x,y-20,'CAPTURE!',PC[p]);A.shake=3;}});S('hit');const st=p?13:6;if(b[st]-before[st]>1){const[x,y]=pp(st);fx.spark(x,y,PC[p],8,2);fx.pop(x,y-50,'+'+(b[st]-before[st]),PC[p]);}if(again){const[x,y]=pp(st);fx.pop(x,y-30,'AGAIN!',K.y);fx.ring(x,y,K.y,30,14);}if(b.slice(0,6).every(v=>!v)||b.slice(7,13).every(v=>!v)){finish();return;}if(!again)p=1-p;think=0;cur=b.slice(p?7:0,p?13:6).findIndex(v=>v>0);if(cur<0)cur=0;};
 g.update=()=>{pulse=pulse.map(v=>v?v-1:0);if(A.cpu&&p===1){if(++think>40){let best=-1e9,mv=0;for(let i=0;i<6;i++){if(!b[7+i])continue;const nb=b.slice(),again=move(nb,1,i);let s=(nb[13]-b[13])*2+(again?4:0)+rnd(A.lvl===0?6:A.lvl===1?1.5:.2);if(A.lvl===2){let worst=0;for(let j=0;j<6;j++)if(nb[j]){const n2=nb.slice();move(n2,0,j);worst=Math.max(worst,n2[6]-nb[6]);}s-=worst*.7;}if(s>best){best=s;mv=i;}}play(mv);}return;}
  const h=A.hit(human(p)),has=i=>b[p?7+i:i]>0;if(h.l){let n=0;do{cur=(cur+5)%6;}while(!has(cur)&&++n<6);S('blip');}if(h.r){let n=0;do{cur=(cur+1)%6;}while(!has(cur)&&++n<6);S('blip');}if(!has(cur)){const f=[0,1,2,3,4,5].find(has);if(f!==undefined)cur=f;}if(h.a&&has(cur))play(cur);};
 const GC=['#ff4f6d','#4dabff','#ffcf3f','#3ddc84','#c86dff','#ff9838'];
 const stones=(x,y,n,s,tall)=>{for(let i=0;i<Math.min(n,tall?36:14);i++){const a=i*2.4,d=Math.sqrt(i)*(tall?3.3:3.4)*s;X.shadow(x+Math.cos(a)*d*(tall?.6:1)+.6,y+Math.sin(a)*d*(tall?1.6:.8)+1.8,2.4,1.1,.35);X.orb(x+Math.cos(a)*d*(tall?.6:1),y+Math.sin(a)*d*(tall?1.6:.8),2.7,GC[(i*7+n)%6]);}};
 g.draw=()=>{X.cache('mancala_bg4',()=>{X.wood(0,0,W,H,'#3a2414');X.glow(160,118,170,'#ffb060',.12);X.vignette(.5);X.rr(14,58,292,132,30,'rgba(0,0,0,.45)');X.rr(12,52,296,132,30,X.lg(0,52,0,184,['#d8995a','#a8662f','#6a3a18']));A.c.fillStyle='rgba(0,0,0,.08)';for(let y=58;y<182;y+=5)A.c.fillRect(20,y,280,1);X.rrs(16.5,56.5,287,123,26,'rgba(255,230,180,.25)',1);X.rr(40,55,240,2,1,'rgba(255,240,200,.35)');A.c.strokeStyle='rgba(60,30,10,.35)';A.c.lineWidth=1;A.c.beginPath();A.c.moveTo(58,120);A.c.lineTo(262,120);A.c.stroke();
   const pit=(x,y,rx,ry)=>{X.ell(x,y+1.5,rx+1.5,ry+1.5,'rgba(255,220,170,.3)');X.ell(x,y,rx,ry,ry<20?X.rg(x,y-ry*.35,1,x,y,rx,['#1e1006','#3e220e','#6a3a18']):X.lg(x-rx,0,x+rx,0,['#5a3014','#2a1508','#1e1006','#3e220e','#6a3a18']));if(ry<20)X.ell(x,y-ry*.62,rx*.62,ry*.2,'rgba(0,0,0,.22)');};for(let i=0;i<6;i++){pit(75+i*34,145,15,14);pit(75+i*34,95,15,14);}pit(36,120,15,42);pit(288,120,15,42);
   X.panel(4,192,96,16,'#ff4f9a');X.panel(220,192,96,16,'#2fd6c3');});
  const mine=!(A.cpu&&p===1),pu=.5+.5*Math.sin(A.t*.15);const[sx,sy]=pp(p?13:6);if(A.gfx!=='off')X.glow(sx,sy,30,PC[p],.08+.07*pu);
  for(let i=0;i<6;i++){const sel0=p===0&&cur===i&&mine,sel1=p===1&&cur===i&&mine;if(sel0){X.glow(75+i*34,145,22,'#2fd6c3',.35);A.ring(75+i*34,145,16+pu,'#7ff0e0');}if(sel1){X.glow(75+(5-i)*34,95,22,'#ff4f9a',.35);A.ring(75+(5-i)*34,95,16+pu,'#ff9ad0');}}
  for(let i=0;i<14;i++){const[x,y]=pp(i),tall=i===6||i===13,s=pulse[i]?1+pulse[i]*.03:1;stones(x,y,b[i],s,tall);const ly=y+(tall?50:20),col=i===6?'#2fd6c3':i===13?'#ff4f9a':'#fff3d6';X.rr(x-8,ly-3,16,11,5.5,'rgba(30,14,4,.6)');X.ot(b[i],x,ly-1,col,1,'c');}
  T(A.nm(1)+' STORE '+b[13],52,197,'#ff9ad0',1,'c',1);T(A.nm(0)+' STORE '+b[6],268,197,'#7ff0e0',1,'c',1);
  fx.draw();X.bar();A.hud2(b[6],b[13]);turnTag(A.nm(p)+(mine?' TO SOW':' THINKS'),PC[p]);X.ot('P1 BOTTOM ROW, STORE RIGHT   P2 TOP ROW, STORE LEFT',160,220,'#e8c8a0',1,'c');};
 return g;}});

/* ---- GOMOKU ---- */
A.add({id:'gomoku',name:'GOMOKU',cat:'BOARD',vs:1,how:'PLACE STONES. FIVE IN A ROW WINS.',make(){
 const g={over:null,score:0},N=11,fx=X.fx();let b=Array(N*N).fill(0),p=0,c={x:5,y:5},CU=c,think=0,winL=null,lastI=-1,dropT=0,cnt=[0,0],lng=[0,0];
 const run=(i,v)=>{let m=1;const x=i%N,y=(i/N)|0;for(const d of[[1,0],[0,1],[1,1],[1,-1]]){let n=1;for(const sg of[1,-1]){let nx=x+d[0]*sg,ny=y+d[1]*sg;while(nx>=0&&ny>=0&&nx<N&&ny<N&&b[ny*N+nx]===v){n++;nx+=d[0]*sg;ny+=d[1]*sg;}}m=Math.max(m,n);}return m;};
 const line=(bd,i,v)=>{const x=i%N,y=(i/N)|0;for(const d of[[1,0],[0,1],[1,1],[1,-1]]){const cells=[i];for(const s of[1,-1]){let nx=x+d[0]*s,ny=y+d[1]*s;while(nx>=0&&ny>=0&&nx<N&&ny<N&&bd[ny*N+nx]===v){cells.push(ny*N+nx);nx+=d[0]*s;ny+=d[1]*s;}}if(cells.length>=5)return cells;}return null;};
 const score=(bd,i,v)=>{let s=0;const x=i%N,y=(i/N)|0;for(const d of[[1,0],[0,1],[1,1],[1,-1]]){let n=1,open=0;for(const sg of[1,-1]){let nx=x+d[0]*sg,ny=y+d[1]*sg;while(nx>=0&&ny>=0&&nx<N&&ny<N&&bd[ny*N+nx]===v){n++;nx+=d[0]*sg;ny+=d[1]*sg;}if(nx>=0&&ny>=0&&nx<N&&ny<N&&!bd[ny*N+nx])open++;}s+=n>=5?1e6:n===4?(open===2?1e4:open?1e3:0):n===3?(open===2?500:open?50:0):n===2?open*8:1;}return s;};
 const play=i=>{b[i]=p+1;lastI=i;dropT=10;cnt[p]++;lng[p]=Math.max(lng[p],run(i,p+1));S('hit');fx.ring(70+(i%N)*18,32+((i/N)|0)*18,PC[p],12,10);const w=line(b,i,p+1);if(w){winL=w;g.over=A.win(p);A.shake=6;fx.flash(PC[p],8);w.forEach(j=>fx.spark(70+(j%N)*18,32+((j/N)|0)*18,PC[p],8,2.5));}else if(score(b,i,p+1)>=1e3){fx.pop(70+(i%N)*18,20+((i/N)|0)*18,'FOUR!',PC[p]);A.shake=2;}else if(b.every(v=>v))g.over='DRAW!';else p=1-p;think=0;};
 g.update=()=>{if(dropT)dropT--;if(A.cpu&&p===1){if(++think>30){let best=-1,mv=60;for(let i=0;i<N*N;i++){if(b[i])continue;const s=score(b,i,2)+score(b,i,1)*(A.lvl?.9:.3)+rnd(A.lvl===2?2:A.lvl===1?30:200);if(s>best){best=s;mv=i;}}play(mv);}return;}
  const h=A.hit(human(p));mvCur(h,c,N,N);if(h.a){const i=c.y*N+c.x;if(!b[i])play(i);else S('lose');}};
 g.draw=()=>{X.cache('gomoku_bg2',()=>{X.vg(0,0,W,H,['#2a1c14','#1a120c','#0c0806']);const cc=A.c;cc.fillStyle='rgba(255,220,160,.04)';for(let i=0;i<W;i+=16)cc.fillRect(i,0,1,H);X.glow(160,120,170,'#ffb060',.12);X.rr(58,21,208,208,6,'rgba(0,0,0,.5)');X.rr(52,14,212,212,7,'#6a4020');X.rr(54,16,208,208,6,X.lg(54,16,262,224,['#f4d090','#dcaa60','#b8843a']));cc.fillStyle='rgba(120,70,20,.1)';for(let i=0;i<30;i++)cc.fillRect(58,20+i*7+(i%3),200,1+(i%2));cc.fillStyle='rgba(255,255,255,.25)';cc.fillRect(58,17,200,1);cc.strokeStyle='rgba(70,40,15,.85)';cc.lineWidth=1;cc.beginPath();for(let i=0;i<N;i++){cc.moveTo(70+i*18,32);cc.lineTo(70+i*18,212);cc.moveTo(70,32+i*18);cc.lineTo(250,32+i*18);}cc.stroke();cc.strokeStyle='rgba(70,40,15,.9)';cc.lineWidth=1.6;cc.strokeRect(70,32,180,180);for(const[x,y]of[[2,2],[8,2],[5,5],[2,8],[8,8]])X.disc(70+x*18,32+y*18,2,'#5a3010');
   for(const[x,col]of[[4,PC[0]],[268,PC[1]]]){X.rr(x+2,46,46,110,5,'rgba(0,0,0,.35)');X.rr(x,44,46,110,5,X.lg(0,44,0,154,['#3a2a1e','#20160e']));X.rrs(x+.5,44.5,45,109,5,X.rgba(col,.5),1);X.ell(x+23,142,18,7,'rgba(0,0,0,.4)');X.ell(x+23,140,18,7,X.lg(x,0,x+46,0,['#7a5030','#5a3820','#7a5030']));X.ell(x+23,139,14,4,'rgba(0,0,0,.35)');}X.vignette(.45);});
  const st=(x,y,v,r)=>{X.shadow(x+1.5,y+2,r,r*.85,.35);X.disc(x,y,r,X.rg(x-2.5,y-3,.5,x,y,r,v===1?['#e0ffff','#2fd6c3','#0a5a52']:['#ffd0e8','#ff4f9a','#7a1040']));X.ell(x-r*.3,y-r*.39,r*.33,r*.2,'rgba(255,255,255,.6)',-.5);};
  [0,1].forEach(i=>{const x=i?268:4,on=!g.over&&p===i;if(on&&lo())X.glow(x+23,90,40,PC[i],.18);if(on)X.rrs(x-.5,43.5,47,111,5,PC[i],1.5);X.ot(A.nm(i),x+23,50,PC[i],1,'c');st(x+23,74,i+1,9);T('STONES',x+23,90,'#c8b8a0',1,'c');X.ot(''+cnt[i],x+23,99,'#fff3d6',1,'c');T('BEST LINE',x+23,111,'#c8b8a0',1,'c');for(let k=0;k<5;k++)X.disc(x+9+k*7,123,2.4,k<lng[i]?PC[i]:'rgba(255,255,255,.15)');[[-8,1],[0,2],[8,1],[-4,-2],[4,-2],[0,-4]].slice(0,Math.max(1,6-(cnt[i]/10|0))).forEach(q=>st(x+23+q[0],138+q[1],i+1,4.2));if(on&&A.cpu&&i===1)for(let d=0;d<3;d++)X.disc(x+15+d*8,151-3,((A.t>>3)-d)%3===0?2.2:1.4,PC[1]);});
  b.forEach((v,i)=>{if(!v)return;const x=70+(i%N)*18,y=32+((i/N)|0)*18,dt=i===lastI?dropT:0;st(x,y-dt*.8,v,7.2+dt*.25);if(i===lastI&&!dt){X.disc(x,y,1.5,'#ffffff');}});
  if(winL){const xs=winL.map(i=>[70+(i%N)*18,32+((i/N)|0)*18]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(lo())X.stroke([xs[0],xs[xs.length-1]],X.rgba('#ffffff',.35),9);X.stroke([xs[0],xs[xs.length-1]],A.t%20<10?K.w:K.y,2.5);winL.forEach(i=>{const x=70+(i%N)*18,y=32+((i/N)|0)*18;X.glow(x,y,14,'#ffffff',.4);A.ring(x,y,8,A.t%20<10?K.w:K.y);});}
  if(!g.over&&!(A.cpu&&p===1)){const x=70+CU.x*18,y=32+CU.y*18;A.c.globalAlpha=.45;X.disc(x,y,7,PC[p]);A.c.globalAlpha=1;cursor(x-9,y-9,18,18,PC[p]);}fx.draw();X.bar();A.hud2('','');turnTag(g.over?g.over:A.nm(p)+' TO MOVE',PC[p]);};
 return g;}});
})();
