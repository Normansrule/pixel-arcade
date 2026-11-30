(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});const hi=()=>A.gfx==='high',lo=()=>A.gfx!=='off';
const mv=(h,c,w,hh)=>{if(h.l)c.x=(c.x+w-1)%w;if(h.r)c.x=(c.x+1)%w;if(h.u)c.y=(c.y+hh-1)%hh;if(h.d)c.y=(c.y+1)%hh;if(h.l||h.r||h.u||h.d)S('blip');};
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};const CO=['#ff4f6d','#ffcf3f','#2fd6c3','#ff4f9a','#3dff8b','#ff9838'];
const bg=(key,c1,c2,c3)=>X.cache(key,()=>{X.sky([c1,c2,c3]);const c=A.c;for(let i=0;i<14;i++){const x=(i*83)%W,y=(i*57)%H,s=10+(i%4)*8;c.save();c.translate(x,y);c.rotate(i);c.fillStyle='rgba(255,255,255,.035)';c.fillRect(-s/2,-s/2,s,s);c.restore();}X.glow(160,120,150,'#ffffff',.05);X.vignette(.5);});
const cursor=(x,y,w,h,col)=>{const p=.6+.4*Math.sin(A.t*.2);X.rrs(x+.5,y+.5,w-1,h-1,4,X.rgba(col||'#ffffff',p),2);};

A.add({id:'samegame',name:'SAME GAME',cat:'PUZZLE',how:'A REMOVES A GROUP OF 2+ SAME COLOURS. BIGGER GROUPS SCORE MORE.',make(){
 const g={over:null,score:0},NX=12,NY=9,fx=X.fx(),bp=bpop(),SC=['#ff4f6d','#ffcf3f','#2fd6c3','#c86dff'];let b=[],c={x:0,y:8},dy=[];for(let x=0;x<NX;x++){b.push([]);dy.push([]);for(let y=0;y<NY;y++){b[x].push(ri(4));dy[x].push(0);}}
 const grp=(x,y)=>{const v=b[x][y];if(v<0)return[];const s=new Set(),st=[[x,y]];while(st.length){const[i,j]=st.pop(),k=i+','+j;if(s.has(k)||i<0||j<0||i>=NX||j>=NY||b[i][j]!==v)continue;s.add(k);st.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);}return[...s].map(k=>k.split(',').map(Number));};
 const any=()=>{for(let x=0;x<NX;x++)for(let y=0;y<NY;y++)if(b[x][y]>=0&&grp(x,y).length>1)return true;return false;};
 g.update=()=>{for(let x=0;x<NX;x++)for(let y=0;y<NY;y++)if(dy[x][y]<0)dy[x][y]=Math.min(0,dy[x][y]+3);const h=A.hit(0);mv(h,c,NX,NY);if(h.a){const gg=grp(c.x,c.y);if(gg.length>1){const col=SC[b[c.x][c.y]],pts=(gg.length-1)**2;let mx=0,my=0;gg.forEach(([x,y])=>{const px=20+x*24+12,py=20+y*22+11;mx+=px;my+=py;fx.spark(px,py,col,4,1.8);fx.ring(px,py,X.lt(col,1.4),12,10);fx.debris(px,py,col,2,1.6);b[x][y]=-2;});mx/=gg.length;my/=gg.length;A.burst(20+c.x*24+12,20+c.y*22+11,col,8,2);g.score+=pts;S('coin');A.shake=Math.min(6,1+gg.length*.4);bp.add(mx,my-8,gg.length>=12?'HUGE +'+pts:gg.length>=7?'GREAT +'+pts:'+'+pts,gg.length>=7?'#ffcf3f':'#fff3d6');if(gg.length>=8){fx.flash(col,5);fx.ring(mx,my,'#ffffff',60,20);}
   for(let x=0;x<NX;x++){const keep=[];for(let y=0;y<NY;y++)if(b[x][y]>=0)keep.push(y);const col=keep.map(y=>b[x][y]);const nb=Array(NY-col.length).fill(-1).concat(col);const nd=Array(NY).fill(0);keep.forEach((oy,k)=>{const ny=NY-col.length+k;nd[ny]=(oy-ny)*22;});b[x]=nb;dy[x]=nd;}
   const order=b.map((col,i)=>i).filter(i=>b[i].some(v=>v>=0));const nb=order.map(i=>b[i]),nd=order.map(i=>dy[i]);while(nb.length<NX){nb.push(Array(NY).fill(-1));nd.push(Array(NY).fill(0));}b=nb;dy=nd;if(b.every(col=>col.every(v=>v<0))){g.score+=1000;g.over='BOARD CLEARED! WIN';A.confetti();}else if(!any())g.over='NO MOVES LEFT';}else{S('lose');A.shake=1.5;}}};
 g.draw=()=>{stg('p4_same3','#26144c','#140a2e','#06040e','#c86dff');const cc=A.c;X.shadow(160,224,150,6,.5);X.rr(13,16,294,206,10,X.lg(0,16,0,222,['#5a4a9a','#2e2462','#1a1440']));X.rr(17,19,286,200,8,'rgba(8,6,24,.82)');X.rrs(13.5,16.5,293,205,10,'rgba(200,170,255,.4)',1);cc.fillStyle='rgba(255,255,255,.22)';cc.fillRect(26,17,268,1);
  const gg=b[c.x]&&b[c.x][c.y]>=0?grp(c.x,c.y):[];const hs=new Set(gg.map(p=>p.join(',')));const pul=1+.08*Math.sin(A.t*.3),act=gg.length>1;let left=0;
  for(let x=0;x<NX;x++)for(let y=0;y<NY;y++){const v=b[x][y];if(v<0)continue;left++;const px=20+x*24+12,py=20+y*22+11+dy[x][y],on=act&&hs.has(x+','+y);if(act&&!on)cc.globalAlpha=.62;X.shadow(px+1,py+8,7,2,.35);if(on&&lo())X.glow(px,py,15,SC[v],.35);X.orb(px,py-(on?1.5:0),on?10*pul:9.4,SC[v]);cc.globalAlpha=1;}
  if(act)gg.forEach(([x,y])=>{const px=20+x*24,py=20+y*22,cl_=SC[b[x][y]];if(!hs.has((x-1)+','+y))X.stroke([[px,py],[px,py+22]],'#ffffff',1.2);if(!hs.has((x+1)+','+y))X.stroke([[px+24,py],[px+24,py+22]],'#ffffff',1.2);if(!hs.has(x+','+(y-1)))X.stroke([[px,py],[px+24,py]],'#ffffff',1.2);if(!hs.has(x+','+(y+1)))X.stroke([[px,py+22],[px+24,py+22]],'#ffffff',1.2);});
  cursor(20+c.x*24,20+c.y*22,24,22,'#ffffff');fx.draw();bp.draw();X.bar('SCORE '+g.score,act?'+'+(gg.length-1)**2:'','',K.y,'#fff3d6');X.meter(110,6,100,6,left/(NX*NY),'#c86dff');X.ot('LEFT '+left,160,226,'#8d86b8',1,'c');};
 return g;}});

/* themed stage backdrop (cached), hex mix, big score pops, strike hearts: shared by the games below */
const hm=(a,b,t)=>{const p=X.hx(a),q=X.hx(b);return'#'+p.map((v,i)=>('0'+Math.round(v+(q[i]-v)*t).toString(16)).slice(-2)).join('');};
const stg=(key,c1,c2,c3,acc)=>{X.cache(key,()=>{const c=A.c;X.sky([c1,c2,c3]);X.stars(70,key.length*13,0,0,160,.55);X.glow(160,-30,200,acc,.3);X.glow(30,210,120,'#ff4f9a',.08);X.glow(295,60,110,'#4dabff',.08);
 X.vg(0,170,W,70,[X.rgba(acc,0),X.rgba(acc,.14)]);X.grid(170,X.rgba(acc,.2),0,7);X.vg(0,168,W,4,[X.rgba(acc,0),X.rgba(acc,.4),X.rgba(acc,0)]);
 for(let i=0;i<10;i++){const x=(i*97+23)%W,y=24+(i*61)%140,s=8+(i%4)*7;c.save();c.translate(x,y);c.rotate(i*.7);X.rr(-s/2,-s/2,s,s,s/4,X.rgba(i%3?acc:'#ffffff',.045));X.rrs(-s/2,-s/2,s,s,s/4,X.rgba(acc,.09),1);c.restore();}X.vignette(.55);});
 if(hi())for(let i=0;i<5;i++){const x=(i*71+A.t*.12*(1+i%3))%(W+60)-30,y=40+(i*53)%120+Math.sin(A.t*.02+i)*6;X.glow(x,y,16+i%3*6,acc,.07);}};
const bpop=()=>{const L=[];return{add:(x,y,s,col)=>L.push({x,y,s:String(s),c:col,t:40}),draw:()=>{for(const p of L){p.t--;p.y-=.45;A.c.globalAlpha=Math.max(0,Math.min(1,p.t/12));X.ot(p.s,p.x,p.y,p.c,p.t>34?3:2,'c');}A.c.globalAlpha=1;for(let i=L.length-1;i>=0;i--)if(L[i].t<=0)L.splice(i,1);}};};
const hearts=k=>{for(let i=0;i<3;i++)X.heart(W-12-i*14,8,1.2,i<3-k?'#ff4f6d':'rgba(255,255,255,.15)');};

A.add({id:'spotodd',name:'SPOT THE ODD',cat:'PUZZLE',how:'ONE TILE IS A SLIGHTLY DIFFERENT SHADE. FIND IT WITH A. 60 SEC.',make(){
 const g={over:null,score:0},fx=X.fx(),bp=bpop();let N=2,odd,base,c={x:0,y:0},time=3600,bad=-1,bt=0,pop=0,run=0;const gen=()=>{N=Math.min(8,2+(g.score/2|0));odd=ri(N*N);base=[ri(200)+30,ri(200)+30,ri(200)+30];c={x:0,y:0};pop=10;};gen();
 g.update=()=>{time--;if(bt)bt--;if(pop)pop--;if(time<=0){g.over='TIME UP';return;}const h=A.hit(0);mv(h,c,N,N);if(h.a){const CS=Math.floor(190/N),OX=160-N*CS/2,px=OX+c.x*CS+CS/2,py=30+c.y*CS+CS/2;if(c.y*N+c.x===odd){g.score++;run++;S('coin');A.burst(px,py,K.y,10);fx.ring(px,py,'#ffffff',CS,14);fx.spark(px,py,'#ffffff',8,2);fx.spark(px,py,'#2fd6c3',10,3);bp.add(px,py-6,run>2?'STREAK '+run:'+1','#3dff8b');if(run%5===0){fx.flash('#2fd6c3',5);A.shake=2;}gen();}else{run=0;time-=180;S('lose');A.shake=4;bad=c.y*N+c.x;bt=14;fx.debris(px,py,'#ff4f6d',8,2);bp.add(px,py-6,'-3S','#ff4f6d');}}};
 g.draw=()=>{const CS=Math.floor(190/N),OX=160-N*CS/2,OY=30,B=N*CS,d=Math.max(8,40-g.score*2),s=pop?1-pop*.03:1,cc=A.c;
  X.cache('p4_spot3',()=>{const c=A.c;
   // a little picture gallery after hours: damask wall, picture rail, spot-lit paintings, a parquet floor and a velvet rope
   X.vg(0,0,W,H,['#1e3a3c','#16302f','#0e2020']);c.fillStyle='rgba(255,240,200,.035)';for(let y=8;y<200;y+=22)for(let x=((y/22)%2)*14;x<W;x+=28){X.poly([[x,y-6],[x+5,y],[x,y+6],[x-5,y]],'rgba(255,240,200,.04)');X.disc(x,y,1.2,'rgba(255,240,200,.06)');}
   X.vg(0,0,W,12,['#3a2a1a','#2a1c10']);X.rr(0,12,W,3,0,X.lg(0,12,0,15,['#d8b060','#8a6a2a']));
   const art=(x,y,w,h,k)=>{const cx=x+w/2;X.poly([[cx-4,0],[cx+4,0],[cx+w*.9,y+h+16],[cx-w*.9,y+h+16]],'rgba(255,236,190,.05)');c.strokeStyle='rgba(200,170,90,.5)';c.lineWidth=.6;c.beginPath();c.moveTo(cx,14);c.lineTo(x+3,y);c.moveTo(cx,14);c.lineTo(x+w-3,y);c.stroke();X.shadow(cx+2,y+h+3,w*.5,3,.35);X.rr(x-3,y-3,w+6,h+6,1,X.lg(x,y,x+w,y+h,['#f0d080','#a07a30','#e0c070']));X.rr(x,y,w,h,0,'#1a1a1a');
    if(k===0){X.vg(x,y,w,h,['#f0a050','#e86a40','#5a3a6a']);X.disc(x+w*.65,y+h*.42,w*.16,'#ffe8a0');X.poly([[x,y+h],[x+w*.35,y+h*.55],[x+w*.6,y+h*.8],[x+w,y+h*.5],[x+w,y+h]],'#2a2040');}
    else if(k===1){X.vg(x,y,w,h,['#e8e0cc','#d8ccb0']);X.rr(x+3,y+3,w*.45,h*.55,0,'#c8382a');X.rr(x+w*.55,y+3,w*.4,h*.3,0,'#2a5ab0');X.rr(x+w*.55,y+h*.4,w*.4,h*.55,0,'#f0c830');c.fillStyle='#1a1a1a';c.fillRect(x+w*.5,y,1.5,h);c.fillRect(x,y+h*.62,w,1.5);}
    else if(k===2){X.vg(x,y,w,h,['#3a5a8a','#6a8ab0']);for(let i=0;i<6;i++)X.disc(x+4+i*w/6,y+h*.6+Math.sin(i)*4,w*.12,['#e86a8a','#f0c040','#ffffff'][i%3]);X.vg(x,y+h*.75,w,h*.25,['#3a6a3a','#2a4a2a']);}
    else{X.vg(x,y,w,h,['#2a2a3a','#1a1a2a']);X.ell(x+w/2,y+h*.45,w*.22,h*.28,'#c8a080');X.ell(x+w/2,y+h*.3,w*.24,h*.14,'#3a2a1a');X.poly([[x+w*.2,y+h],[x+w*.3,y+h*.7],[x+w*.7,y+h*.7],[x+w*.8,y+h]],'#4a2a4a');}
    c.fillStyle='rgba(255,255,255,.08)';c.fillRect(x,y,w,1);X.rr(cx-6,y+h+6,12,4,1,'#d8c8a0');};
   art(8,40,40,54,0);art(10,116,36,46,2);art(272,40,40,54,1);art(274,116,36,46,3);
   for(const sx of[28,292]){X.rr(sx-4,15,8,5,1,'#2a2a2a');X.glow(sx,22,26,'#ffe8b0',.25);}
   // parquet floor and skirting
   X.rr(0,196,W,4,0,'#2a1a10');X.vg(0,200,W,40,['#7a4a24','#5a361a']);for(let y=200;y<H;y+=8)for(let x=((y/8)%2)*12-12;x<W;x+=24){X.poly([[x,y],[x+12,y],[x+24,y+8],[x+12,y+8]],(x+y)%48?'rgba(255,210,150,.06)':'rgba(0,0,0,.08)');}c.fillStyle='rgba(0,0,0,.25)';for(let y=208;y<H;y+=8)c.fillRect(0,y,W,.6);
   for(const px of[20,300]){X.rr(px-2,192,4,32,1,X.lg(px-2,0,px+2,0,['#e0c070','#8a6a2a']));X.orb(px,190,3.5,'#f0d080');X.rr(px-6,222,12,4,2,'#8a6a2a');}c.strokeStyle='#8a1a2a';c.lineWidth=2.6;c.beginPath();c.moveTo(20,196);c.quadraticCurveTo(40,214,60,212);c.moveTo(300,196);c.quadraticCurveTo(280,214,260,212);c.stroke();
   X.glow(160,120,130,'#ffe8b0',.12);X.vignette(.5);});
  // the puzzle hangs as the gallery's centrepiece: an ornate gilt frame round a linen mat
  X.shadow(160,OY+B+11,B*.55,6,.55);X.rr(OX-10,OY-10,B+20,B+20,3,X.lg(OX-10,OY-10,OX+B+10,OY+B+10,['#fff0a8','#c89a40','#7a5a1a','#e8c868','#a07a30']));X.rrs(OX-6.5,OY-6.5,B+13,B+13,2,'rgba(80,50,10,.7)',1.2);X.rrs(OX-9.5,OY-9.5,B+19,B+19,3,'rgba(255,250,210,.55)',1);
  for(const[fx0,fy0]of[[OX-10,OY-10],[OX+B+10,OY-10],[OX-10,OY+B+10],[OX+B+10,OY+B+10]]){X.orb(fx0,fy0,4,'#f8e090');X.disc(fx0,fy0,1.4,'#8a6a20');}
  X.rr(OX-4,OY-4,B+8,B+8,1,'#ece4d2');cc.fillStyle='rgba(120,100,70,.12)';for(let k=0;k<B+8;k+=3){cc.fillRect(OX-4+k,OY-4,.6,B+8);}X.vg(OX-4,OY-4,B+8,6,['rgba(0,0,0,.25)','rgba(0,0,0,0)']);
  for(let i=0;i<N*N;i++){const v=i===odd?base.map(x=>Math.min(255,x+d)):base,col='#'+v.map(q=>('0'+(q|0).toString(16)).slice(-2)).join(''),x=OX+(i%N)*CS,y=OY+((i/N)|0)*CS,w=(CS-4)*s;X.block(x+CS/2-w/2,y+CS/2-w/2,w,w,col,Math.min(6,CS/5));if(i===bad&&bt){cc.globalAlpha=bt/14;X.rr(x+2,y+2,CS-4,CS-4,4,'#ff3040');cc.globalAlpha=1;}}
  const cx=OX+c.x*CS,cy=OY+c.y*CS;if(lo())X.glow(cx+CS/2,cy+CS/2,CS*.7,'#ffffff',.12);cursor(cx,cy,CS,CS,'#ffffff');fx.draw();bp.draw();const ts=Math.ceil(time/60);if(ts<=10)X.rrs(1.5,1.5,W-3,H-3,6,'rgba(255,64,90,'+(.35+.3*Math.sin(A.t*.25)).toFixed(2)+')',3);
  X.bar('FOUND '+g.score,ts,'',K.y,ts<=10?'#ff4f6d':'#fff3d6');X.meter(112,6,96,6,time/3600,ts<=10?'#ff4f6d':'#2fd6c3');};
 return g;}});

A.add({id:'sortit',name:'SORT IT',cat:'PUZZLE',low:1,how:'A PICKS A BAR, A AGAIN SWAPS. SORT SHORT TO TALL. MATCH PAR SWAPS FOR A BONUS.',make(){
 const g={over:null,score:0},fx=X.fx(),bp=bpop();let n=6,bars,sel=-1,c=0,lvl=0,dx={},sw=0,par=0,tot=0;const cyc=a=>{const seen=Array(a.length).fill(0);let k=0;for(let i=0;i<a.length;i++){if(seen[i])continue;k++;let j=i;while(!seen[j]){seen[j]=1;j=a[j]-1;}}return a.length-k;};const bh=v=>10+v*150/n;const gen=()=>{lvl++;n=Math.min(10,5+lvl);bars=shuf([...Array(n).keys()].map(i=>i+1));if(bars.every((v,i)=>v===i+1))[bars[0],bars[1]]=[bars[1],bars[0]];sel=-1;c=0;dx={};sw=0;par=cyc(bars);bars.forEach((v,i)=>dx[v]=i);};gen();
 g._s=()=>({bars,sel,c,sw,par,lvl});
 g.update=()=>{bars.forEach((v,i)=>{dx[v]+=(i-dx[v])*.25;});const h=A.hit(0);if(h.l)c=(c+n-1)%n;if(h.r)c=(c+1)%n;if(h.l||h.r)S('blip');if(h.a){if(sel<0){sel=c;S('blip');}else{if(sel!==c){[bars[sel],bars[c]]=[bars[c],bars[sel]];sw++;tot++;S('hit');A.shake=1;const w=260/n;[sel,c].forEach(i=>{const bx=30+i*w+w/2;fx.ring(bx,212,'#ffffff',w*.6,12);if(bars[i]===i+1)fx.spark(bx,210-bh(bars[i]),'#3dff8b',8,1.8);});}sel=-1;if(bars.every((v,i)=>v===i+1)){S('win');A.confetti();fx.flash('#3dff8b',6);const w=260/n;for(let i=0;i<n;i++)fx.spark(30+i*w+w/2,210-bh(i+1),'#3dff8b',4,1.6);const pts=Math.max(20,100+n*10-(sw-par)*20)+(sw===par?50:0);g.score+=pts;bp.add(160,100,(sw===par?'PERFECT! +':'SORTED +')+pts,sw===par?'#ffcf3f':'#3dff8b');if(lvl>=5)g.over='SORTED IN '+tot+' SWAPS! WIN';else gen();}}}};
 g.draw=()=>{stg('p4_sort2','#28184f','#160e34','#08061a','#ff4f9a');const c2=A.c,w=260/n;X.rr(30+c*w+2,24,w-4,186,6,'rgba(255,255,255,.05)');
  X.rr(18,210,284,8,3,X.lg(0,210,0,218,['#7a6ab8','#3a2c70','#1a1238']));c2.fillStyle='rgba(255,255,255,.4)';c2.fillRect(22,210,276,1);
  bars.forEach((v,i)=>{const x=30+dx[v]*w,hh=bh(v),ok=v===i+1,col=i===sel?'#ffcf3f':ok?'#3dff8b':hm('#ff3f8e','#2fe8d0',v/n),lift=i===sel?10+2*Math.sin(A.t*.2):0,y=210-hh-lift;
   X.shadow(x+w/2,211,w*.42,2.5,lift?.25:.45);if((ok||i===sel)&&lo())X.glow(x+w/2,y+hh/2,w*.8,col,.18);
   X.rr(x+3,y,w-6,hh,4,X.lg(x+3,0,x+w-3,0,[X.lt(col,1.3),col,col,X.lt(col,.5)]));X.rr(x+3,y,w-6,6,3,X.lt(col,1.55));c2.fillStyle='rgba(255,255,255,.35)';c2.fillRect(x+6,y+8,2,Math.max(0,hh-12));c2.fillStyle='rgba(0,0,0,.18)';for(let k=y+16;k<y+hh-4;k+=12)c2.fillRect(x+9,k,w-15,1);
   X.ot(v,x+w/2,y-14,ok?'#3dff8b':'#fff3d6',2,'c');c2.globalAlpha=.18;X.rr(x+3,219,w-6,Math.min(14,hh*.15),3,X.lg(0,219,0,233,[col,X.rgba(col,0)]));c2.globalAlpha=1;});
  const ax=30+c*w+w/2,ay=224+Math.sin(A.t*.2)*1.5;X.poly([[ax,ay],[ax-6,ay+8],[ax+6,ay+8]],sel>=0?'#ffcf3f':'#ffffff');
  fx.draw();bp.draw();X.bar('LEVEL '+lvl+'/5','SWAPS '+sw+' / PAR '+par,sel>=0?'PICK A BAR TO SWAP':'SCORE '+g.score,K.y,sw>par?'#ff9a6a':'#ffcf3f');};
 return g;}});

A.add({id:'symmetry',name:'SYMMETRY',cat:'PUZZLE',how:'MIRROR THE LEFT PATTERN ONTO THE RIGHT GRID. A TOGGLES A CELL.',make(){
 const g={over:null,score:0},N=5,fx=X.fx(),bp=bpop();let L_,Rg,c={x:0,y:0},lvl=0,t=0,pop=Array(25).fill(0);const gen=()=>{lvl++;L_=[];for(let i=0;i<N*N;i++)L_.push(Math.random()<.35+lvl*.03?1:0);Rg=Array(N*N).fill(0);t=0;};gen();
 const done=()=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(L_[y*N+x]!==Rg[y*N+(N-1-x)])return false;return true;};
 g.update=()=>{t++;pop=pop.map(v=>v?v-1:0);const h=A.hit(0);mv(h,c,N,N);if(h.a){const i=c.y*N+c.x;Rg[i]^=1;pop[i]=8;S('blip');if(Rg[i])fx.spark(170+c.x*24+11,50+c.y*24+11,'#2fd6c3',4,1.4);if(done()){const p=Math.max(20,200-(t/30|0));g.score+=p;S('win');A.burst(230,110,K.c,20);fx.ring(159,110,'#ffcf3f',80,20);fx.flash('#2fd6c3',6);A.shake=2;bp.add(160,100,'MIRRORED +'+p,'#ffcf3f');if(lvl>=8)g.over='PERFECT MIRROR! WIN';else gen();}}};
 g.draw=()=>{X.cache('p4_sym3',()=>{const c=A.c;
   // a mirror lake at dawn: peaks and pines above, their perfect reflection below, and a mirror post down the middle
   const HZ=150;X.vg(0,0,W,HZ,['#2a2a5a','#6a4a8a','#e8889a','#ffc8a0']);X.stars(30,4,0,0,60,.5);X.glow(160,HZ,90,'#ffd8a8',.45);X.disc(160,HZ-4,16,'rgba(255,236,200,.9)');
   const ridge=(amp,base,col,seed,f)=>{const pts=[];for(let x=0;x<=W;x+=6){const k=x/W;pts.push([x,base-amp*(.5+.5*Math.sin(k*f+seed))*(.6+.4*Math.cos(k*f*2.3+seed*2))]);}return pts;};
   const layers=[[46,HZ-8,'#6a5a9a',1.3,7],[34,HZ-2,'#4a3a7a',2.7,11],[18,HZ,'#2a2050',4.1,19]];
   for(const[amp,base,col,seed,f]of layers){const pts=ridge(amp,base,col,seed,f);X.poly([...pts,[W,HZ],[0,HZ]],col);c.save();c.globalAlpha=.62;X.poly([...pts.map(([x,y])=>[x,2*HZ-y]),[W,HZ],[0,HZ]],col);c.restore();}
   X.vg(0,HZ,W,H-HZ,['rgba(255,200,170,.25)','rgba(40,40,90,.35)','rgba(10,10,40,.6)']);
   c.fillStyle='rgba(255,230,210,.25)';for(let i=0;i<40;i++){const y=HZ+4+(i*7)%(H-HZ-6),x=(i*83)%W,w=10+(i%5)*8;c.fillRect(x,y,w,.7);}
   X.poly([[148,HZ+2],[172,HZ+2],[200,H],[120,H]],'rgba(255,220,180,.12)');
   // pines on the near shore at both edges, mirrored
   const pine=(x,y,h,col,sgn)=>{for(let k=0;k<3;k++){const yb=y-sgn*(h*.2+k*h*.24),w=h*(.3-k*.07);X.poly([[x-w,yb],[x,yb-sgn*h*.42],[x+w,yb]],col);}};
   for(const[x,h]of[[8,40],[22,30],[34,46],[290,44],[304,32],[316,38]]){pine(x,HZ+2,h,'#1a1430',1);c.globalAlpha=.5;pine(x,HZ+2,h,'#1a1430',-1);c.globalAlpha=1;}
   X.rr(0,HZ,W,1,0,'rgba(255,240,220,.5)');
   // the mirror post: a polished brass bar with a sun finial
   X.rr(157,30,6,160,2,X.lg(157,0,163,0,['#8a6a20','#ffe9a0','#a07a30']));X.orb(160,28,5,'#ffe08a');X.vignette(.42);});
  const CS=24;X.shadow(88,176,70,5,.4);X.shadow(228,176,70,5,.4);
  for(const[px,col]of[[24,'#ff4f9a'],[164,'#2fd6c3']]){X.rr(px-3,41,134,134,7,X.lg(0,41,0,175,['#4a2a2a','#2a1414']));X.rrs(px-2.5,41.5,133,133,7,'rgba(255,220,170,.5)',1);X.rr(px,44,128,128,5,'rgba(16,12,40,.82)');X.rrs(px+.5,44.5,127,127,5,X.rgba(col,.55),1);}
  for(let i=0;i<N*N;i++){const x=(i%N),y=(i/N)|0;if(L_[i])X.block(30+x*CS,50+y*CS,CS-2,CS-2,'#ff4f9a',3);else X.rr(30+x*CS,50+y*CS,CS-2,CS-2,3,'rgba(255,255,255,.06)');const s=pop[i]?1+pop[i]*.04:1,w=(CS-2)*s,ox=(CS-2-w)/2;if(Rg[i])X.block(170+x*CS+ox,50+y*CS+ox,w,w,'#2fd6c3',3);else X.rr(170+x*CS,50+y*CS,CS-2,CS-2,3,'rgba(255,255,255,.06)');
   const mi=y*N+(N-1-x);if(!Rg[mi]&&L_[i]&&lo()){A.c.globalAlpha=.08;X.rr(170+(N-1-x)*CS,50+y*CS,CS-2,CS-2,3,'#2fd6c3');A.c.globalAlpha=1;}}
  const sy=36+((A.t*1.5)%148);if(lo()){X.glow(159,110,40,'#ffcf3f',.25);X.glow(159,sy,14,'#ffcf3f',.4);}X.rr(157,36,4,148,2,X.lg(0,36,0,184,['rgba(255,207,63,0)','#ffcf3f','rgba(255,207,63,0)']));cursor(170+c.x*CS-1,50+c.y*CS-1,CS+1,CS+1,'#ffffff');fx.draw();bp.draw();X.bar('LEVEL '+lvl+'/8','SCORE '+g.score,'',K.y,'#ffcf3f');X.ot('MIRROR',88,186,'#ff4f9a',1,'c');X.ot('YOUR SIDE',228,186,'#2fd6c3',1,'c');};
 return g;}});

A.add({id:'countdots',name:'COUNT FAST',cat:'PUZZLE',how:'DOTS FLASH BRIEFLY. LEFT/RIGHT PICK HOW MANY, A CONFIRMS. 3 STRIKES.',make(){
 const g={over:null,score:0},fx=X.fx(),bp=bpop();let dots,n,ph,t,guess,strikes=0,bump=0;const gen=()=>{n=3+ri(4+Math.min(10,g.score));dots=[];let k=0;while(dots.length<n&&k++<800){const p={x:46+rnd(228),y:46+rnd(140),c:CO[ri(6)],d:ri(8)};if(dots.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>22))dots.push(p);}n=dots.length;ph='show';t=0;guess=5;};gen();
 g.update=()=>{t++;if(bump)bump-=Math.sign(bump);if(ph==='show'){if(t>Math.max(25,90-g.score*4)){ph='ask';t=0;}return;}if(ph==='res'){if(t>50){if(strikes>=3)g.over='3 STRIKES';else gen();}return;}const h=A.hit(0);if(h.l){guess=Math.max(1,guess-1);bump=-6;S('blip');}if(h.r){guess=Math.min(30,guess+1);bump=6;S('blip');}if(h.a){if(guess===n){g.score++;S('coin');A.burst(160,120,K.g,14);fx.ring(160,114,'#3dff8b',40,16);fx.spark(160,114,'#ffcf3f',12,2.6);bp.add(160,150,'+1','#3dff8b');}else{strikes++;S('lose');A.shake=4;fx.flash('#ff2040',6);}ph='res';t=0;}};
 const lim=()=>Math.max(25,90-g.score*4);
 const tray=()=>X.cache('p4_count_tray3',()=>{const c=A.c;X.shadow(160,204,140,10,.5);X.rr(26,24,268,180,14,X.lg(0,24,0,204,['#ffe6a0','#c8902a','#6a4410','#3a2408']));X.rrs(26.5,24.5,267,179,14,'rgba(255,240,200,.55)',1);
  X.rr(31,29,258,170,11,'#120c24');X.rr(33,31,254,166,10,X.rg(160,70,10,160,110,190,['#3a2e86','#221a5a','#0e0a2a']));
  for(let y=40;y<194;y+=12)for(let x=42;x<284;x+=12){c.fillStyle='rgba(0,0,0,.22)';c.fillRect(x,y+.6,1.4,1.4);c.fillStyle='rgba(160,150,255,.12)';c.fillRect(x,y,1.2,1.2);}
  X.vg(33,31,254,26,['rgba(255,255,255,.08)','rgba(255,255,255,0)']);X.vg(33,170,254,27,['rgba(0,0,0,0)','rgba(0,0,0,.35)']);X.glow(160,40,120,'#ffcf3f',.08);
  for(const[x,y]of[[34,32],[278,32],[34,188],[278,188]]){X.orb(x+4,y+4,2.6,'#ffd870');}});
 g.draw=()=>{stg('p4_count2','#1c1644','#0e0a28','#05040c','#ffcf3f');tray();const c=A.c,sp=ph==='show'?.6+.4*Math.sin(A.t*.3):0;
  if(ph==='show'&&lo())X.rrs(29.5,27.5,261,173,13,X.rgba('#ffcf3f',.35+.4*sp),2);
  const sh=a=>dots.forEach((d,i)=>{const e=ph==='show'?(t-d.d)/5:9;const k=Math.min(1,e);if(k<=0)return;const r=8*(k<1?k*1.25:1+Math.max(0,.15-(e-1)*.05));A.c.globalAlpha=a;X.shadow(d.x+1.5,d.y+r*.95,r*.85,r*.32,.45);if(lo())X.glow(d.x,d.y,r*2.3,d.c,.38);X.orb(d.x,d.y,r,d.c);
   c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=.8;c.beginPath();c.arc(d.x,d.y,r-.6,2.2,3.6);c.stroke();if(ph==='show'&&e<4&&e>0){c.strokeStyle=X.rgba(d.c,1-e/4);c.lineWidth=1.5;c.beginPath();c.arc(d.x,d.y,r+e*3,0,6.2832);c.stroke();}
   if(ph==='res'){X.disc(d.x,d.y-.5,4.4,'rgba(10,6,24,.55)');T(i+1,d.x,d.y-2,'#ffffff',1,'c');}A.c.globalAlpha=1;});
  if(ph==='show'){sh(1);const f=1-t/lim();X.rr(104,203,112,11,5,'rgba(8,6,24,.8)');if(lo())X.glow(108+104*f,208.5,10,'#ffcf3f',.4);X.meter(108,206,104,5,f,'#ffcf3f');}
  if(ph==='ask'){X.rr(96,44,128,22,8,'rgba(8,6,24,.55)');X.ot('HOW MANY?',160,50,'#fff3d6',2,'c');
   X.shadow(160,150,46,5,.5);X.rr(118,78,84,68,12,X.lg(0,78,0,146,['#ffe6a0','#a8741e','#4a2c08']));X.rr(122,82,76,60,9,X.lg(0,82,0,142,['#1a1240','#0a0820']));
   if(lo())X.glow(160,112,34,'#ffcf3f',.18);c.fillStyle='rgba(255,207,63,.06)';for(let y=84;y<140;y+=3)c.fillRect(124,y,72,1);
   if(guess>1){c.globalAlpha=.25;T(guess-1,132,108,'#ffcf3f',2,'c');c.globalAlpha=1;}if(guess<30){c.globalAlpha=.25;T(guess+1,188,108,'#ffcf3f',2,'c');c.globalAlpha=1;}
   X.ot(guess,160+bump,98,'#ffcf3f',4,'c');X.vg(122,82,76,14,['rgba(255,255,255,.12)','rgba(255,255,255,0)']);
   const p=.6+.4*Math.sin(A.t*.2);for(const[x,dir,hl]of[[100,-1,bump<0],[220,1,bump>0]]){X.shadow(x,124,11,3,.4);if(lo())X.glow(x,112,16,'#ffcf3f',.22*p+(hl?.3:0));X.orb(x,112-(hl?1:0),10,hl?'#ffcf3f':'#c89a2a');X.poly([[x+dir*5,112],[x-dir*3,106],[x-dir*3,118]],'#2a1a06');}
   X.rr(110,156,100,12,6,'rgba(8,6,24,.7)');X.ot('A CONFIRMS',160,159,'#c8c0f0',1,'c');}
  if(ph==='res'){const ok=guess===n;X.shadow(160,136,100,6,.5);X.rr(56,92,208,40,10,X.lg(0,92,0,132,ok?['#1a5a38','#0a2a1a']:['#5a1a2a','#2a0a14']));X.rrs(56.5,92.5,207,39,10,ok?'#3dff8b':'#ff4f6d',1.5);if(lo())X.glow(160,112,60,ok?'#3dff8b':'#ff4f6d',.18);X.ot(ok?'CORRECT':'IT WAS '+n,160,103,ok?'#3dff8b':'#ff4f6d',3,'c');sh(.75);}
  fx.draw();bp.draw();X.bar('SCORE '+g.score,'');hearts(strikes);};
 return g;}});

A.add({id:'patterncopy',name:'PATTERN COPY',cat:'PUZZLE',how:'COPY THE TARGET: A CYCLES A CELL\'S COLOUR. FEWER PRESSES = MORE POINTS.',make(){
 const g={over:null,score:0},N=4,fx=X.fx(),bp=bpop();let tgt,b,c={x:0,y:0},lvl=0,pr=0,pop=Array(16).fill(0);const gen=()=>{lvl++;const k=Math.min(4,2+(lvl/2|0));tgt=[...Array(N*N)].map(()=>ri(k));b=Array(N*N).fill(0);pr=0;};gen();
 g.update=()=>{pop=pop.map(v=>v?v-1:0);const h=A.hit(0);mv(h,c,N,N);if(h.a){const k=Math.min(4,2+(lvl/2|0));const i=c.y*N+c.x;b[i]=(b[i]+1)%k;pr++;pop[i]=8;S('blip');if(b[i]===tgt[i])fx.spark(130+c.x*30+13,40+c.y*30+13,'#ffffff',4,1.4);if(b.every((v,j)=>v===tgt[j])){const p=Math.max(10,100-pr*2);g.score+=p;S('win');A.confetti();fx.flash('#ffffff',6);A.shake=2;for(let j=0;j<16;j++)fx.spark(130+(j%N)*30+13,40+((j/N)|0)*30+13,CO[b[j]],3,1.6);bp.add(188,96,'COPIED +'+p,'#ffcf3f');if(lvl>=8)g.over='ALL COPIED! WIN';else gen();}}};
 g.draw=()=>{stg('p4_pat2','#2a1450','#140a2a','#0a0418','#ffcf3f');const CS=30;X.shadow(54,128,36,4,.4);X.shadow(188,168,64,5,.45);X.panel(16,40,76,84,'#ffcf3f');X.panel(122,32,132,132,null);let ok=0;
  for(let i=0;i<N*N;i++){const x=i%N,y=(i/N)|0;X.block(24+x*CS/2,60+y*CS/2,CS/2-2,CS/2-2,CO[tgt[i]],2);const s=pop[i]?1+pop[i]*.03:1,w=(CS-3)*s,o=(CS-3-w)/2;X.block(130+x*CS+o,40+y*CS+o,w,w,CO[b[i]],4);if(b[i]===tgt[i]){ok++;X.stroke([[130+x*CS+9,40+y*CS+14],[130+x*CS+12,40+y*CS+18],[130+x*CS+19,40+y*CS+9]],'rgba(255,255,255,.9)',2);}}
  X.ot('TARGET',54,46,'#ffcf3f',1,'c');X.rrs(23.5+c.x*15,59.5+c.y*15,14,14,3,X.rgba('#ffffff',.6+.4*Math.sin(A.t*.2)),1);if(lo())X.glow(130+c.x*CS+13,40+c.y*CS+13,24,'#ffffff',.12);cursor(130+c.x*CS-1,40+c.y*CS-1,CS+1,CS+1,'#ffffff');X.meter(130,172,116,6,ok/16,'#3dff8b');X.ot(ok+'/16 MATCH',188,182,'#fff3d6',1,'c');X.ot('PRESSES '+pr,54,132,'#8d86b8',1,'c');fx.draw();bp.draw();X.bar('LEVEL '+lvl+'/8','SCORE '+g.score,'',K.y,'#ffcf3f');};
 return g;}});

A.add({id:'magicsquare',name:'MAGIC SQUARE',cat:'PUZZLE',how:'FILL 1-9 SO EVERY ROW, COLUMN AND DIAGONAL SUMS TO 15. A CYCLES A NUMBER.',make(){
 const g={over:null,score:0},fx=X.fx();const sols=[[2,7,6,9,5,1,4,3,8]];let s=sols[0].slice();for(let k=ri(4);k>0;k--)s=[s[6],s[3],s[0],s[7],s[4],s[1],s[8],s[5],s[2]];if(Math.random()<.5)s=[s[2],s[1],s[0],s[5],s[4],s[3],s[8],s[7],s[6]];
 let giv=[0,1,2,3,4,5,6,7,8].map(()=>false);shuf([0,1,2,3,4,5,6,7,8]).slice(0,3).forEach(i=>giv[i]=true);let b=s.map((v,i)=>giv[i]?v:0),c={x:0,y:0},t=0,pop=Array(9).fill(0);
 const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],cen=i=>[100+(i%3)*40+19,40+((i/3)|0)*40+19],full=l=>l.every(j=>b[j])&&l.reduce((a,j)=>a+b[j],0)===15;
 g.update=()=>{t++;pop=pop.map(v=>v?v-1:0);const h=A.hit(0);mv(h,c,3,3);const i=c.y*3+c.x;if(h.a&&!giv[i]){b[i]=b[i]%9+1;pop[i]=8;S('blip');lines.forEach(l=>{if(l.includes(i)&&full(l)){const a=cen(l[0]),e=cen(l[2]);for(let q=0;q<3;q++)fx.spark(a[0]+(e[0]-a[0])*q/2,a[1]+(e[1]-a[1])*q/2,'#3dff8b',4,1.4);}});if(lines.every(l=>l.reduce((a,j)=>a+b[j],0)===15)&&new Set(b).size===9){g.score=Math.max(50,1000-(t/6|0));S('win');A.confetti();fx.flash('#ffcf3f',10);A.shake=3;g.over='MAGIC! WIN';}}};
 g.draw=()=>{stg('p4_magic2','#2c1a50','#170e34','#08061a','#c86dff');const cnt={};b.forEach(v=>{if(v)cnt[v]=(cnt[v]||0)+1;});const ci=c.y*3+c.x;let dup=0;
  X.shadow(160,172,78,7,.45);X.rr(92,32,136,136,9,X.lg(92,32,228,168,['#5a4a8a','#3a2a6a','#2a1a50']));X.rrs(92.5,32.5,135,135,9,'rgba(255,207,63,.45)',1);
  for(let i=0;i<9;i++){const x=100+(i%3)*40,y=40+((i/3)|0)*40,dp=b[i]&&cnt[b[i]]>1,on=i===ci,ly=on?2:0;if(dp)dup=b[i];if(on&&lo())X.glow(x+19,y+19,30,'#ffcf3f',.18);X.block(x,y-ly,38,38,giv[i]?'#4a3a7a':dp?'#7a2448':b[i]?'#34307e':'#241c4c',4);if(b[i])X.ot(b[i],x+19,y+11-ly-(pop[i]?pop[i]*.5:0),giv[i]?'#c8c0e8':dp?'#ff9fb8':'#fff3d6',3,'c');else{A.c.fillStyle='rgba(255,255,255,.1)';A.c.fillRect(x+15,y+27-ly,8,2);}if(giv[i])X.disc(x+33,y+5,1.6,'rgba(255,207,63,.8)');}
  lines.forEach(l=>{if(full(l)){const p=[cen(l[0]),cen(l[2])];if(lo())X.stroke(p,'rgba(61,255,139,.16)',8);X.stroke(p,'rgba(61,255,139,.55)',1.5);}});
  cursor(100+c.x*40-1,40+c.y*40-3,40,40,'#ffcf3f');
  lines.forEach((l,k)=>{const s_=l.reduce((a,j)=>a+b[j],0),col=s_===15?'#3dff8b':s_>15?'#ff4f6d':'#c8c0e8',hot=l.includes(ci);let bx,by;if(k<3){bx=246;by=59+k*40;}else if(k<6){bx=119+(k-3)*40;by=182;}else{bx=k===6?246:74;by=182;}if(s_===15&&lo())X.glow(bx,by,16,'#3dff8b',.35);X.rr(bx-13,by-9,26,18,6,s_===15?'rgba(20,80,45,.9)':'rgba(0,0,0,.55)');X.rrs(bx-12.5,by-8.5,25,17,6,hot?'rgba(255,207,63,.85)':s_===15?'rgba(61,255,139,.6)':'rgba(255,255,255,.14)',1);X.ot(s_,bx,by-5,col,2,'c');});
  fx.draw();X.bar('BONUS '+Math.max(50,1000-(t/6|0)),'','',K.y);X.ot('EVERY LINE = 15',W-6,6,'#ffcf3f',1,'r');if(dup)X.ot('TWO '+dup+'S!',160,204,A.t%30<20?'#ff4f6d':'#ff9fb8',2,'c');else X.ot('GOLD DOT = GIVEN',160,206,'#8d86b8',1,'c');};
 return g;}});

A.add({id:'sequence',name:'NEXT NUMBER',cat:'PUZZLE',how:'FIND THE PATTERN. LEFT/RIGHT PICK THE NEXT NUMBER, A CONFIRMS. 3 STRIKES.',make(){
 const g={over:null,score:0},fx=X.fx(),bp=bpop();let seq,ans,opts,sel,strikes=0,fl=0,msg='',it=0;const gen=()=>{const k=ri(Math.min(5,2+g.score/3|0)),a=1+ri(9),d=1+ri(6);seq=[];for(let i=0;i<5;i++)seq.push(k===0?a+d*i:k===1?a*Math.pow(2,i):k===2?(i+1)*(i+1)+a:k===3?[1,1,2,3,5,8,13,21][i]+a:a+d*i*(i%2?-1:1));const nx=k===0?a+d*5:k===1?a*32:k===2?36+a:k===3?13+a:a-d*5;ans=nx;const o=new Set([ans]);while(o.size<4)o.add(ans+ri(11)-5);opts=shuf([...o]);sel=0;it=0;};gen();
 g.update=()=>{it++;if(fl>0){if(--fl===0){if(strikes>=3)g.over='3 STRIKES';else gen();}return;}const h=A.hit(0);if(h.l)sel=(sel+3)%4;if(h.r)sel=(sel+1)%4;if(h.l||h.r)S('blip');if(h.a){const x=67+sel*62;if(opts[sel]===ans){g.score++;msg='CORRECT';S('coin');A.burst(x,145,K.g,12);fx.ring(x,145,'#3dff8b',30,14);fx.spark(x,145,'#ffcf3f',10,2.4);bp.add(x,118,'+1','#3dff8b');}else{strikes++;msg='IT WAS '+ans;S('lose');A.shake=4;fx.flash('#ff2040',5);fx.debris(x,145,'#ff4f6d',8,2);}fl=45;}};
 g.draw=()=>{stg('p4_seq2','#1c1644','#0e0a28','#05040c','#4dabff');const items=seq.concat([fl?ans:'?']),tw=items.map(v=>String(v).length*8+14),tot=tw.reduce((a,b)=>a+b+6,0)-6;let x=160-tot/2;X.ot('WHAT COMES NEXT?',160,36,'#8d86b8',1,'c');
  items.forEach((v,i)=>{const k=Math.min(1,Math.max(0,(it-i*4)/6)),y=54+(1-k)*-10,q=i===5,qc=fl?(msg==='CORRECT'?'#3dff8b':'#ff4f6d'):'#ffcf3f';A.c.globalAlpha=k;X.shadow(x+tw[i]/2,y+32,tw[i]*.45,2.5,.35);if(q&&lo())X.glow(x+tw[i]/2,y+14,24+4*Math.sin(A.t*.15),qc,.3);X.block(x,y,tw[i],28,q?qc:'#3a3080',5);if(q)T(v,x+tw[i]/2,y+8,'#1a1430',2,'c');else X.ot(v,x+tw[i]/2,y+8,'#fff3d6',2,'c');A.c.globalAlpha=1;x+=tw[i]+6;});
  opts.forEach((o,i)=>{const on=i===sel,ok=fl&&o===ans,bad=fl&&on&&o!==ans,col=ok?'#3dff8b':bad?'#ff4f6d':on?'#ffcf3f':'#2b2257',ox=40+i*62,oy=128-(on&&!fl?3+Math.sin(A.t*.2):0),sc=String(o).length>5?1:2,ty=oy+(sc===2?11:13);A.c.globalAlpha=fl&&!ok&&!bad?.45:1;if((on||ok)&&lo())X.glow(ox+27,oy+16,32,col,.3);X.shadow(ox+27,165,24,3,.35);X.block(ox,oy,54,32,col,6);if(col==='#2b2257')X.ot(o,ox+27,ty,'#fff3d6',sc,'c');else T(o,ox+27,ty,'#1a1430',sc,'c');A.c.globalAlpha=1;});
  if(!fl){const ax=67+sel*62;X.poly([[ax,170],[ax-5,177],[ax+5,177]],'#ffcf3f');}if(fl)X.ot(msg,160,190,msg==='CORRECT'?'#3dff8b':'#ff4f6d',2,'c');fx.draw();bp.draw();X.bar('SCORE '+g.score,'');hearts(strikes);};
 return g;}});

A.add({id:'shiftgrid',name:'SHIFT GRID',cat:'PUZZLE',low:1,how:'UP/DOWN PICK A ROW, LEFT/RIGHT SLIDES IT. B SWITCHES TO COLUMNS. MATCH THE TARGET.',make(){
 const g={over:null,score:0},N=4,fx=X.fx(),bp=bpop();let tgt,b,row=0,col=false,lvl=0,an=null,okp=Array(16).fill(0);
 const gen=()=>{lvl++;tgt=[...Array(N*N)].map((_,i)=>CO[(i%N+((i/N)|0))%4]);b=tgt.slice();for(let k=0;k<2+lvl*2;k++){const r=ri(N),d=Math.random()<.5?1:-1;shift(ri(2)===1,r,d);}if(b.every((v,i)=>v===tgt[i]))shift(false,0,1);g.score_=0;an=null;};
 const shift=(isCol,r,d)=>{const idx=[...Array(N).keys()].map(k=>isCol?k*N+r:r*N+k);const vals=idx.map(i=>b[i]);idx.forEach((ix,k)=>b[ix]=vals[(k-d+N)%N]);};gen();
 g.update=()=>{if(an&&--an.t<=0)an=null;okp=okp.map(v=>v?v-1:0);const pre=b.map((v,i)=>v===tgt[i]);const h=A.hit(0);if(h.b){col=!col;S('blip');}if(col){if(h.l)row=(row+N-1)%N;if(h.r)row=(row+1)%N;if(h.u||h.d){shift(true,row,h.d?1:-1);an={c:true,r:row,d:h.d?1:-1,t:6};g.score++;S('hit');}}else{if(h.u)row=(row+N-1)%N;if(h.d)row=(row+1)%N;if(h.l||h.r){shift(false,row,h.r?1:-1);an={c:false,r:row,d:h.r?1:-1,t:6};g.score++;S('hit');}}
  if(an&&an.t===6){A.shake=1;b.forEach((v,i)=>{if(v===tgt[i]&&!pre[i]){okp[i]=12;fx.spark(120+(i%N)*36+16,40+((i/N)|0)*36+16,'#ffffff',4,1.4);}});}
  if(b.every((v,i)=>v===tgt[i])){S('win');A.confetti();fx.flash('#ffffff',8);fx.ring(190,104,'#ffcf3f',80,20);fx.ring(190,104,'#ffffff',50,14);for(let i=0;i<16;i++)fx.spark(120+(i%N)*36+16,40+((i/N)|0)*36+16,b[i],4,2);A.shake=4;bp.add(190,96,'ALIGNED!','#3dff8b');if(lvl>=6)g.over='ALIGNED IN '+g.score+' MOVES! WIN';else gen();}};
 g.draw=()=>{stg('p4_shift2','#241a4d','#140e30','#06040e','#ffcf3f');const CS=36,c=A.c;let ok=0;b.forEach((v,i)=>{if(v===tgt[i])ok++;});
  X.shadow(56,148,46,5,.45);X.panel(12,40,88,100,'#ffcf3f');X.shadow(190,196,82,7,.55);X.rr(110,30,N*CS+17,N*CS+17,10,X.lg(0,30,0,N*CS+47,['#6a5aa8','#3a2e70','#221a48']));X.rr(114,34,N*CS+9,N*CS+9,7,'rgba(6,4,20,.85)');X.rrs(110.5,30.5,N*CS+16,N*CS+16,10,'rgba(255,220,140,.4)',1);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(120,31,N*CS-4,1);
  if(col){X.rr(118+row*CS-1,38,CS+1,N*CS+1,5,'rgba(255,255,255,.08)');}else X.rr(118,38+row*CS-1,N*CS+1,CS+1,5,'rgba(255,255,255,.08)');
  c.save();c.beginPath();c.rect(118,38,N*CS+1,N*CS+1);if(c.clip)c.clip();
  for(let i=0;i<N*N;i++){const x=i%N,y=(i/N)|0;let ox=0,oy=0;if(an){const f=an.t/6*CS*an.d;if(an.c&&x===an.r)oy=-f;if(!an.c&&y===an.r)ox=-f;}const okc=b[i]===tgt[i],bx=120+x*CS+ox,by=40+y*CS+oy;
   const draw1=(dx,dy)=>{X.rr(bx+dx+1,by+dy+3,CS-3,CS-3,6,'rgba(0,0,0,.35)');X.block(bx+dx,by+dy,CS-3,CS-3,b[i],6);};draw1(0,0);if(an){if(an.c&&x===an.r)draw1(0,oy>0?-N*CS:N*CS);if(!an.c&&y===an.r)draw1(ox>0?-N*CS:N*CS,0);}
   if(okc){if(okp[i]&&lo())X.glow(bx+16,by+16,22,'#ffffff',okp[i]/24);X.disc(bx+CS/2-1.5,by+CS/2-1.5,2.4+(okp[i]?okp[i]*.15:0),'rgba(255,255,255,.8)');}}c.restore();
  for(let i=0;i<N*N;i++){const x=i%N,y=(i/N)|0;X.block(20+x*18,60+y*18,16,16,tgt[i],3);if(b[i]===tgt[i])X.disc(28+x*18,68+y*18,1.5,'rgba(255,255,255,.75)');}X.ot('TARGET',56,46,'#ffcf3f',1,'c');X.meter(20,134,72,5,ok/16,'#3dff8b');
  const bob=Math.sin(A.t*.2)*2;if(col){cursor(120+row*CS-2,38,CS+1,N*CS+2,'#ffffff');X.poly([[120+row*CS+CS/2-5,30-bob],[120+row*CS+CS/2+5,30-bob],[120+row*CS+CS/2,23-bob]],'#ffffff');X.poly([[120+row*CS+CS/2-5,N*CS+46+bob],[120+row*CS+CS/2+5,N*CS+46+bob],[120+row*CS+CS/2,N*CS+53+bob]],'#ffffff');}else{cursor(118,40+row*CS-2,N*CS+2,CS+1,'#ffffff');X.poly([[108-bob,40+row*CS+CS/2-5],[108-bob,40+row*CS+CS/2+5],[101-bob,40+row*CS+CS/2]],'#ffffff');X.poly([[N*CS+128+bob,40+row*CS+CS/2-5],[N*CS+128+bob,40+row*CS+CS/2+5],[N*CS+135+bob,40+row*CS+CS/2]],'#ffffff');}
  fx.draw();bp.draw();X.bar('LEVEL '+lvl+'/6','MOVES '+g.score,'',K.y,'#ffcf3f');X.ot(ok+'/16 IN PLACE',56,146,'#fff3d6',1,'c');X.ot(col?'COLUMN MODE (B)':'ROW MODE (B)',190,212,'#8d86b8',1,'c');};
 return g;}});

A.add({id:'pathlink',name:'PATH LINK',cat:'PUZZLE',how:'A ROTATES A ROAD TILE. CONNECT THE HOUSE TO THE SHOP BEFORE TIME RUNS OUT.',make(){
 const g={over:null,score:0},N=6,fx=X.fx();let van=null,b,c={x:0,y:0},lvl=0,time=0,sr,er,path=[],maxT=1,rot=Array(36).fill(0);
 const conn=t=>{let s=t.k===0?[[1,0],[-1,0]]:t.k===1?[[1,0],[0,1]]:[[1,0],[-1,0],[0,1]];for(let i=0;i<t.r;i++)s=s.map(d=>[-d[1],d[0]]);return s;};
 const gen=()=>{lvl++;b=[];for(let i=0;i<N*N;i++)b.push({k:ri(3),r:ri(4)});sr=ri(N);er=ri(N);let x=0,y=sr,prev=[-1,0];const route=[[x,y]];while(x<N-1||y!==er){let nx=x,ny=y;if(x<N-1&&(y===er||Math.random()<.5))nx++;else ny+=er>y?1:-1;route.push([nx,ny]);x=nx;y=ny;}route.forEach((p,i)=>{const pr=i?route[i-1]:[p[0]-1,p[1]],nx=route[i+1]||[p[0]+1,p[1]];const a=[pr[0]-p[0],pr[1]-p[1]],bb=[nx[0]-p[0],nx[1]-p[1]];b[p[1]*N+p[0]]={k:a[0]===-bb[0]&&a[1]===-bb[1]?0:1,r:ri(4)};});time=Math.max(20,60-lvl*4)*60;maxT=time;check();};
 const check=()=>{let x=0,y=sr,from=[-1,0];path=[];for(let s=0;s<60;s++){if(x<0||y<0||x>=N||y>=N)return false;const cs=conn(b[y*N+x]),inD=[-from[0],-from[1]];if(!cs.some(d=>d[0]===inD[0]&&d[1]===inD[1]))return false;path.push(y*N+x);if(x===N-1&&y===er&&cs.some(d=>d[0]===1&&d[1]===0))return true;const out=cs.find(d=>!(d[0]===inD[0]&&d[1]===inD[1])&&!(x+d[0]<0));if(!out)return false;x+=out[0];y+=out[1];from=out;}return false;};gen();
 g.update=()=>{time--;rot=rot.map(v=>v*.6);if(time<=0){g.over='TOO SLOW';return;}const h=A.hit(0);mv(h,c,N,N);if(h.a){const i=c.y*N+c.x,t=b[i];t.r=(t.r+1)%4;rot[i]=-1.5708;S('blip');const pl=path.length;if(check()){g.score+=Math.ceil(time/60)*5;S('win');A.burst(290,40+er*30,K.g,20);path.forEach((j,k)=>fx.spark(70+(j%N)*30+15,36+((j/N)|0)*30+15,'#ffcf3f',3,1.4));fx.flash('#ffffff',6);van={t:0,L:70,p:path.slice()};if(lvl>=6)g.over='TOWN CONNECTED! WIN';else gen();}else if(path.length>pl)fx.spark(70+c.x*30+15,36+c.y*30+15,'#ffcf3f',4,1.4);}};
 const _upd=g.update;g.update=()=>{_upd();if(van){van.t++;if(van.t>van.L)van=null;}};
 const tree=(x,y,r,k)=>{X.shadow(x+3,y+r*.8,r*.9,r*.35,.32);X.disc(x,y,r,k?'#2f6b2a':'#2a5e30');X.disc(x-r*.25,y-r*.25,r*.72,k?'#43913a':'#3c8346');X.disc(x-r*.4,y-r*.45,r*.36,k?'#6cbc52':'#62ad5c');};
 const house=(x,y,rc,wc)=>{X.shadow(x+2,y+9,12,3,.3);X.rr(x-9,y-3,18,12,1,wc);A.c.fillStyle='rgba(0,0,0,.18)';A.c.fillRect(x-9,y+6,18,3);X.poly([[x-12,y-2],[x,y-12],[x+12,y-2]],rc);X.poly([[x,y-12],[x+12,y-2],[x+6,y-2]],X.lt(rc,.75));X.rr(x-2,y+2,5,7,1,'#5a341c');X.rr(x+4,y,4,4,1,'#ffe8a0');X.rr(x-8,y,4,4,1,'#ffe8a0');};
 g.draw=()=>{const CS=30,OX=70,OY=36,cc=A.c;X.cache('p4_path2',()=>{const cc=A.c;X.sky(['#6cb04e','#5e9f44','#4f8c3a']);
   for(let i=0;i<260;i++){const x=(i*97)%W,y=(i*61+i*i)%H;cc.fillStyle=i%3?'rgba(30,80,20,.28)':'rgba(170,220,110,.22)';cc.fillRect(x,y,1,2+i%3);}
   for(let i=0;i<10;i++){const x=(i*71+13)%W,y=(i*53+30)%H;X.ell(x,y,18+i%3*6,8+i%2*4,'rgba(120,170,70,.35)');}
   // river on the right bottom
   cc.beginPath();cc.moveTo(262,240);cc.bezierCurveTo(270,212,320,206,320,186);cc.lineTo(320,240);cc.closePath();cc.fillStyle='#d9c48a';cc.fill();
   cc.beginPath();cc.moveTo(270,240);cc.bezierCurveTo(278,218,320,214,320,196);cc.lineTo(320,240);cc.closePath();cc.fillStyle=X.lg(0,196,0,240,['#4aa8d8','#2a78b0']);cc.fill();
   // fields on left
   for(let r=0;r<5;r++){cc.fillStyle=r%2?'#b7a24c':'#8fae3e';cc.fillRect(2,150+r*9,40,8);cc.fillStyle='rgba(0,0,0,.12)';for(let x=4;x<42;x+=4)cc.fillRect(x,150+r*9,1,8);}
   X.rr(2,148,40,1,0,'#7a5a30');
   // flower beds
   const fl=['#ff6f91','#ffd84a','#ffffff','#b48cff'];for(let i=0;i<60;i++){const x=(i*37+5)%W,y=(i*29+7)%H;if(x>OX-8&&x<OX+N*CS+8&&y>OY-8&&y<OY+N*CS+8)continue;cc.fillStyle=fl[i%4];cc.fillRect(x,y,1.4,1.4);}
   // fences
   cc.fillStyle='#e8dcc0';for(let x=4;x<60;x+=6)cc.fillRect(x,20,1.5,7);cc.fillRect(4,22,56,1);cc.fillRect(4,25,56,1);
   [[22,46,10],[300,34,9],[296,104,11],[18,118,9],[160,16,8],[40,226,9],[150,228,7],[256,226,8],[310,140,7],[10,80,7],[300,72,6],[52,8,6]].forEach((t,i)=>tree(t[0],t[1],t[2],i%2));
   house(26,214,'#3e6fb8','#efe2c4');house(298,16,'#a04a8a','#f4e9d8');
   // board plinth: paved plaza
   X.shadow(OX+N*CS/2,OY+N*CS+6,N*CS/2+10,8,.35);X.rr(OX-6,OY-6,N*CS+11,N*CS+11,6,'#8f8a7c');X.rr(OX-4,OY-4,N*CS+7,N*CS+7,5,'#c9c1a8');
   for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=OX+i*CS,y=OY+j*CS;X.rr(x,y,CS-1,CS-1,2,(i+j)%2?'#5c9c3e':'#62a442');cc.fillStyle='rgba(255,255,255,.06)';cc.fillRect(x+1,y+1,CS-3,2);cc.fillStyle='rgba(0,0,0,.08)';for(let k=0;k<6;k++)cc.fillRect(x+3+(k*11+i*5)%24,y+4+(k*7+j*3)%22,1,2);}
   X.vignette(.32);});
  const hx=OX-16,hy=OY+sr*CS+15;X.rr(hx+8,hy-2,10,6,0,'#77736a');house(hx,hy,'#c0503a','#f0d8b0');
  const sx=OX+N*CS+16,sy=OY+er*CS+15;X.rr(sx-18,sy-2,10,6,0,'#77736a');X.shadow(sx,sy+10,14,3,.3);X.rr(sx-12,sy-6,24,16,1,'#e8e8f0');for(let i=0;i<4;i++)X.rr(sx-12+i*6,sy-10,6,5,0,i%2?'#ffffff':'#e2453c');X.rr(sx-4,sy+1,8,9,1,'#4a6a9a');X.rr(sx-10,sy-1,5,5,1,'#bfe3ff');X.rr(sx+5,sy-1,5,5,1,'#bfe3ff');X.ot('SHOP',sx,sy-20,'#fff3d6',1,'c');
  b.forEach((t,i)=>{const x=OX+(i%N)*CS,y=OY+((i/N)|0)*CS,on=path.includes(i),cs=conn(t);cc.save();cc.translate(x+CS/2,y+CS/2);cc.rotate(rot[i]);
   const seg=(d,w,col)=>X.rr(-w/2+Math.min(0,d[0])*(15-w/2),-w/2+Math.min(0,d[1])*(15-w/2),w+Math.abs(d[0])*(15-w/2),w+Math.abs(d[1])*(15-w/2),1,col);
   cs.forEach(d=>seg(d,14,'#d8d0b8'));X.disc(0,0,7,'#d8d0b8');cs.forEach(d=>seg(d,11,on?'#5c5f6e':'#4a4c58'));X.disc(0,0,5.5,on?'#5c5f6e':'#4a4c58');
   cc.fillStyle=on?'#ffcf3f':'rgba(255,255,255,.55)';cs.forEach(d=>{for(let k=3;k<14;k+=5)cc.fillRect(d[0]*k-(d[0]?1.5:.5),d[1]*k-(d[1]?1.5:.5),d[0]?3:1,d[1]?3:1);});
   cc.restore();if(on&&lo())X.glow(x+CS/2,y+CS/2,13,'#ffcf3f',.14);});
  if(van){const p=van.p,k=Math.min(p.length-1,van.t/van.L*p.length),i0=Math.floor(k),f=k-i0,a=p[i0],b2=p[Math.min(p.length-1,i0+1)],ax=OX+(a%N)*CS+15,ay=OY+((a/N)|0)*CS+15,bx=OX+(b2%N)*CS+15,by=OY+((b2/N)|0)*CS+15,vx=ax+(bx-ax)*f,vy=ay+(by-ay)*f,ang=Math.atan2(by-ay,bx-ax);cc.save();cc.translate(vx,vy);cc.rotate(i0===p.length-1?0:ang);X.shadow(1,3,7,3,.35);X.rr(-7,-4,14,8,2,'#ff9838');X.rr(1,-3,4,6,1,'#bfe3ff');cc.fillStyle='#fff';cc.fillRect(6,-3,1,1.5);cc.fillRect(6,1.5,1,1.5);cc.restore();if(lo())X.glow(vx,vy,10,'#ffcf3f',.2);}
  cursor(OX+c.x*CS,OY+c.y*CS,CS,CS,'#ffcf3f');fx.draw();X.panel(2,2,64,14,'#ffcf3f');X.ot('TOWN '+lvl+'/6',8,6,'#fff3d6',1);X.meter(80,7,120,6,time/maxT,time<600?'#ff4f6d':'#ffcf3f');X.ot(Math.ceil(time/60),W-6,6,'#fff3d6',2,'r');};
 return g;}});
})();
