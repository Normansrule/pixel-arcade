(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});const hi=()=>A.gfx==='high',lo=()=>A.gfx!=='off';
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0),human=p=>A.two?p:0;
const mv=(h,c,w,hh)=>{if(h.l)c.x=(c.x+w-1)%w;if(h.r)c.x=(c.x+1)%w;if(h.u)c.y=(c.y+hh-1)%hh;if(h.d)c.y=(c.y+1)%hh;if(h.l||h.r||h.u||h.d)S('blip');};
const PC=['#2fd6c3','#ff4f9a'];
const neonBg=key=>X.cache(key,()=>{X.sky(['#1e1040','#140a2a','#0a0418']);X.glow(80,120,120,'#2fd6c3',.06);X.glow(240,120,120,'#ff4f9a',.06);X.vignette(.5);});

A.add({id:'hex',name:'HEX',cat:'BOARD',vs:1,how:'P1 JOINS LEFT TO RIGHT, P2 TOP TO BOTTOM. A PLACES A STONE. NO DRAWS.',make(){
 const g={over:null,score:0},N=9,fx=X.fx();let b=Array(N*N).fill(0),p=0,c={x:4,y:4},think=0,last=-1,pop=0,wp=null;const nb=i=>{const x=i%N,y=(i/N)|0;return[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]].map(d=>[x+d[0],y+d[1]]).filter(q=>q[0]>=0&&q[1]>=0&&q[0]<N&&q[1]<N).map(q=>q[1]*N+q[0]);};
 const dist=(pl)=>{const D=Array(N*N).fill(1e9),dq=[];for(let k=0;k<N;k++){const i=pl===1?k*N:k;if(b[i]===3-pl)continue;D[i]=b[i]===pl?0:1;dq.push(i);}while(dq.length){dq.sort((a,c)=>D[a]-D[c]);const cur=dq.shift();for(const n of nb(cur)){if(b[n]===3-pl)continue;const w=D[cur]+(b[n]===pl?0:1);if(w<D[n]){D[n]=w;dq.push(n);}}}let m=1e9;for(let k=0;k<N;k++){const i=pl===1?k*N+N-1:(N-1)*N+k;m=Math.min(m,D[i]);}return m;};
 const hx=i=>[48+(i%N)*20+((i/N)|0)*10,52+((i/N)|0)*18];
 const reach=(pl,fromStart)=>{const s_=new Set(),st=[];for(let k=0;k<N;k++){const i=pl===1?(fromStart?k*N:k*N+N-1):(fromStart?k:(N-1)*N+k);if(b[i]===pl){s_.add(i);st.push(i);}}while(st.length){const q=st.pop();for(const n of nb(q))if(b[n]===pl&&!s_.has(n)){s_.add(n);st.push(n);}}return s_;};
 const play=i=>{b[i]=p+1;last=i;pop=10;S('hit');const[x,y]=hx(i);fx.ring(x,y,PC[p],16,12);fx.spark(x,y,PC[p],5,1.5);A.shake=1.5;if(dist(p+1)===0){const r1=reach(p+1,true),r2=reach(p+1,false);wp=[...r1].filter(q=>r2.has(q));wp.forEach((q,k)=>{const[x_,y_]=hx(q);fx.ring(x_,y_,'#ffffff',18,14+k);fx.spark(x_,y_,PC[p],6,2);});A.shake=6;g.over=A.win(p);fx.flash(PC[p],10);return;}p=1-p;think=0;};
 g.update=()=>{if(pop)pop--;if(A.cpu&&p===1){if(++think>30){let best=1e9,mv_=-1;const cand=[...Array(N*N).keys()].filter(i=>!b[i]);const pool=A.lvl===0?cand.filter(()=>Math.random()<.4):cand;for(const i of (pool.length?pool:cand)){b[i]=2;const s=dist(2)-dist(1)*(A.lvl?1:.5)+rnd(.4);b[i]=0;if(s<best){best=s;mv_=i;}}play(mv_);}return;}const h=A.hit(human(p));mv(h,c,N,N);if(h.a){const i=c.y*N+c.x;if(!b[i])play(i);else S('lose');}};
 const hexP=(x,y,r)=>{const P=[];for(let k=0;k<6;k++){const a=k/6*6.283+.5236;P.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);}return P;};
 g.draw=()=>{X.cache('v4_hexboard3',()=>{const c0=A.c;
   // a study at night: a green leather desk under a brass lamp, an inlaid wooden Hex board with turquoise and rose edges
   X.vg(0,0,W,H,['#14281e','#0e1e16','#08140e']);c0.fillStyle='rgba(255,255,255,.025)';for(let i=0;i<300;i++)c0.fillRect((i*53)%W,(i*97)%H,1,1);X.rrs(6,6,W-12,H-12,6,'rgba(220,190,110,.35)',1);X.rrs(9,9,W-18,H-18,5,'rgba(220,190,110,.18)',1);
   X.glow(60,30,110,'#ffd890',.18);X.glow(160,130,150,'#ffe0a0',.12);
   X.shadow(282,214,22,5,.4);X.rr(270,196,24,16,2,'#e8e0cc');X.rr(272,198,20,12,1,'#f8f4e8');c0.fillStyle='rgba(60,40,20,.5)';for(let k=0;k<4;k++)c0.fillRect(274,200+k*2.5,14,.6);X.stroke([[300,190],[288,212]],'#c84a2a',1.6);
   X.shadow(32,214,14,4,.45);X.disc(32,208,11,'#2a1a10');X.disc(32,207,9,'#5a3418');X.ell(30,204,4,1.6,'rgba(255,255,255,.25)');
   const cc=A.c,[x0,y0]=hx(0),[x1,y1]=hx(N-1),[x2,y2]=hx(N*N-1),[x3,y3]=hx(N*(N-1)),TL=[x0-20,y0-14],TR=[x1+3,y1-14],BR=[x2+20,y2+14],BL=[x3-3,y3+14],M=[(TL[0]+BR[0])/2,(TL[1]+BR[1])/2];
   X.poly([[TL[0]+4,TL[1]+10],[TR[0]+4,TR[1]+10],[BR[0]+4,BR[1]+10],[BL[0]+4,BL[1]+10]],'rgba(0,0,0,.5)');
   X.poly([TL,TR,M],X.lg(0,TL[1],0,M[1],['#e87aa8','#8a2a5a']));X.poly([BL,BR,M],X.lg(0,BL[1],0,M[1],['#e87aa8','#8a2a5a']));X.poly([TL,BL,M],X.lg(TL[0],0,M[0],0,['#5ad8c8','#0f6a60']));X.poly([TR,BR,M],X.lg(TR[0],0,M[0],0,['#5ad8c8','#0f6a60']));
   const sh=(P,k)=>P.map(q=>[M[0]+(q[0]-M[0])*k,M[1]+(q[1]-M[1])*k]);X.poly(sh([TL,TR,BR,BL],.935),X.lg(TL[0],TL[1],BR[0],BR[1],['#6a3e1e','#4a2810','#5a341a']));X.polys([TL,TR,BR,BL],'rgba(255,240,200,.45)',1);
   for(let i=0;i<N*N;i++){const[x,y]=hx(i);X.poly(hexP(x,y+1.2,10.6),'rgba(20,8,0,.55)');X.poly(hexP(x,y,10.4),X.lg(x,y-10,x,y+10,['#e8cc98','#d0aa70','#b88a50']));X.poly(hexP(x,y,7.6),'rgba(120,70,20,.1)');X.stroke([[x-9,y-5.2],[x,y-10.4],[x+9,y-5.2]],'rgba(255,245,215,.6)',1);}X.vignette(.4);});

  const pul=.5+.5*Math.sin(A.t*.12);if(lo()&&!g.over){if(p===0){X.glow(34,96,36,'#2fd6c3',.12+.12*pul);X.glow(292,150,36,'#2fd6c3',.12+.12*pul);}else{X.glow(120,36,40,'#ff4f9a',.12+.12*pul);X.glow(210,212,40,'#ff4f9a',.12+.12*pul);}}
  const ws=wp?new Set(wp):null;for(let i=0;i<N*N;i++){if(!b[i])continue;const[x,y]=hx(i),k=i===last&&pop?pop/10:0,s=1+k*.35,dy=-k*6;X.shadow(x+1,y+6,7*(1-k*.3),2,.4);if(ws&&ws.has(i))X.glow(x,y,16,'#ffffff',.3+.2*Math.sin(A.t*.25+i));X.orb(x,y+dy,8*s,PC[b[i]-1]);}
  if(last>=0&&!pop){const[x,y]=hx(last);A.c.globalAlpha=.5+.3*Math.sin(A.t*.15);A.ring(x,y,10,'#ffffff');A.c.globalAlpha=1;}
  if(!g.over&&!(A.cpu&&p===1)){const i=c.y*N+c.x,[x,y]=hx(i);if(!b[i]){A.c.globalAlpha=.35;X.orb(x,y,7.5,PC[p],0);A.c.globalAlpha=1;}if(lo())X.glow(x,y,14,PC[p],.4);X.polys(hexP(x,y,11.5+Math.sin(A.t*.2)*.8),'#ffcf3f',1.8);}
  fx.draw();X.bar(A.nm(0)+' L-R','T-B '+A.nm(1),'',PC[0],PC[1]);if(!g.over){const tt=A.nm(p)+(p?' JOIN TOP-BOTTOM':' JOIN LEFT-RIGHT'),w=tt.length*6+16;X.panel(160-w/2,219,w,15,PC[p]);X.ot(tt,160,223,PC[p],1,'c');}};
 return g;}});

A.add({id:'uttt',name:'ULTIMATE TTT',cat:'BOARD',vs:1,how:'9 SMALL BOARDS. YOUR SQUARE CHOOSES YOUR RIVAL\'S NEXT BOARD. WIN 3 BOARDS IN A ROW.',make(){
 const g={over:null,score:0},LN=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],fx=X.fx();let b=Array(81).fill(0),big=Array(9).fill(0),bw=Array(9).fill(0),p=0,next=-1,c={x:4,y:4},think=0,last=-1,pop=0;
 const CS=22,OX=61,OY=22,cxy=i=>{const bb=i/9|0,cc=i%9;return[OX+(bb%3)*CS*3+(cc%3)*CS+CS/2,OY+((bb/3)|0)*CS*3+((cc/3)|0)*CS+CS/2];};
 const win=(arr,v)=>LN.some(l=>l.every(i=>arr[i]===v));const legal=()=>{const out=[];for(let i=0;i<81;i++){const bb=(i/9|0);if(!b[i]&&!big[bb]&&(next<0||next===bb))out.push(i);}return out;};const idx=(x,y)=>((y/3|0)*3+(x/3|0))*9+(y%3)*3+(x%3);
 const play=i=>{b[i]=p+1;last=i;pop=10;S('hit');const[x,y]=cxy(i);fx.spark(x,y,PC[p],5,1.5);const bb=i/9|0,sub=b.slice(bb*9,bb*9+9);if(win(sub,p+1)){big[bb]=p+1;S('score');const bx=OX+(bb%3)*CS*3+CS*1.5,by=OY+((bb/3)|0)*CS*3+CS*1.5;A.burst(bx,by,PC[p],14,2.2);fx.ring(bx,by,PC[p],36,16);fx.spark(bx,by,'#ffffff',10,2.4);fx.pop(bx,by-26,'BOARD!',PC[p]);A.shake=3;bw[bb]=16;}else if(sub.every(v=>v))big[bb]=3;if(win(big,p+1)){g.over=A.win(p);fx.flash(PC[p],10);return;}const cell=i%9;next=big[cell]?-1:cell;p=1-p;think=0;if(!legal().length)g.over='DRAW!';};
 g.update=()=>{if(pop)pop--;for(let k=0;k<9;k++)if(bw[k])bw[k]--;if(A.cpu&&p===1){if(++think>25){const L_=legal();let best=-1e9,m=L_[0];for(const i of L_){b[i]=2;const bb=i/9|0,sub=b.slice(bb*9,bb*9+9);let s=win(sub,2)?10:0;b[i]=1;if(win(b.slice(bb*9,bb*9+9),1))s+=6;b[i]=0;const nx=i%9;if(!big[nx]){const nsub=b.slice(nx*9,nx*9+9);if(LN.some(l=>l.filter(j=>nsub[j]===1).length===2&&l.some(j=>!nsub[j])))s-=5*A.ai;}s+=rnd(A.lvl===0?8:1);if(s>best){best=s;m=i;}}play(m);}return;}
  const h=A.hit(human(p));mv(h,c,9,9);if(h.a){const i=idx(c.x,c.y);if(legal().includes(i))play(i);else{S('lose');A.shake=1.5;}}};
 const xo=(x,y,v,r,w)=>{if(v===1){if(lo())X.glow(x,y,r*1.6,PC[0],.3);X.stroke([[x-r,y-r],[x+r,y+r]],PC[0],w);X.stroke([[x+r,y-r],[x-r,y+r]],PC[0],w);}else if(v===2){if(lo())X.glow(x,y,r*1.6,PC[1],.3);const c=A.c;c.strokeStyle=PC[1];c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,6.283);c.stroke();c.lineWidth=1;}};
 g.draw=()=>{X.cache('v4_utttbg2',()=>{X.sky(['#221248','#160c32','#0a0418']);X.stars(60,5,0,0,H,.5);X.glow(30,120,110,'#2fd6c3',.1);X.glow(290,120,110,'#ff4f9a',.1);X.grid(170,'rgba(160,120,255,.12)',0,8);X.rr(OX-9,OY-7,CS*9+18,CS*9+14,9,'rgba(0,0,0,.45)');X.rrs(OX-8.5,OY-6.5,CS*9+17,CS*9+13,9,'rgba(255,207,63,.25)',1);X.vignette(.5);});
  const cc=A.c,pu=.5+.5*Math.sin(A.t*.15),nb=[0,0];big.forEach(v=>{if(v===1||v===2)nb[v-1]++;});
  for(let bb=0;bb<9;bb++){const bx=OX+(bb%3)*CS*3,by=OY+((bb/3)|0)*CS*3,act=(next===bb||next<0)&&!big[bb]&&!g.over,w=big[bb]===1||big[bb]===2;X.rr(bx+2,by+2,CS*3-4,CS*3-4,4,w?X.lg(0,by,0,by+CS*3,[X.rgba(PC[big[bb]-1],.32),X.rgba(PC[big[bb]-1],.12)]):act?X.rgba(PC[p],.1+.08*pu):big[bb]===3?'rgba(0,0,0,.25)':'rgba(255,255,255,.04)');if(bw[bb]&&lo())X.glow(bx+CS*1.5,by+CS*1.5,CS*2.5,PC[big[bb]-1]||'#ffffff',bw[bb]/24);if(act){X.rrs(bx+2.5,by+2.5,CS*3-5,CS*3-5,4,X.rgba(PC[p],.55+.35*pu),1.5);}cc.fillStyle='rgba(255,255,255,.14)';for(let k=1;k<3;k++){cc.fillRect(bx+k*CS-.5,by+5,1,CS*3-10);cc.fillRect(bx+5,by+k*CS-.5,CS*3-10,1);}}
  for(let i=0;i<81;i++){if(!b[i])continue;const[x,y]=cxy(i),s=i===last&&pop?1+pop*.06:1,bb=i/9|0;cc.globalAlpha=big[bb]===1||big[bb]===2?.3:1;xo(x,y,b[i],6*s,2.4);cc.globalAlpha=1;}
  for(let bb=0;bb<9;bb++)if(big[bb]===1||big[bb]===2){const k=bw[bb]?1+bw[bb]*.03:1;xo(OX+(bb%3)*CS*3+CS*1.5,OY+((bb/3)|0)*CS*3+CS*1.5,big[bb],22*k,5.5);}
  for(let k=1;k<3;k++){if(lo()){X.glow(OX+k*CS*3,OY+CS*4.5,8,'#ffcf3f',.12);}X.rr(OX+k*CS*3-1.5,OY,3,CS*9,1.5,X.lg(0,OY,0,OY+CS*9,['#ffe680','#ffcf3f','#ff9838']));X.rr(OX,OY+k*CS*3-1.5,CS*9,3,1.5,X.lg(OX,0,OX+CS*9,0,['#ffe680','#ffcf3f','#ff9838']));}
  const wl=LN.find(l=>big[l[0]]&&big[l[0]]<3&&l.every(i=>big[i]===big[l[0]]));if(wl){const P=i=>[OX+(i%3)*CS*3+CS*1.5,OY+((i/3)|0)*CS*3+CS*1.5];X.stroke([P(wl[0]),P(wl[2])],'#ffffff',4);X.stroke([P(wl[0]),P(wl[2])],PC[big[wl[0]]-1],2);}
  if(!g.over&&!(A.cpu&&p===1)){const ok=legal().includes(idx(c.x,c.y)),col=ok?PC[p]:'#ff4f6d',x0=OX+c.x*CS,y0=OY+c.y*CS;if(lo())X.glow(x0+CS/2,y0+CS/2,CS*.9,col,.25);X.rrs(x0+.5-pu,y0+.5-pu,CS-1+2*pu,CS-1+2*pu,4,col,2);if(ok){cc.globalAlpha=.35;xo(x0+CS/2,y0+CS/2,p+1,5,2);cc.globalAlpha=1;}}
  for(let i=0;i<2;i++){const x=i?290:30,on=p===i&&!g.over;X.panel(x-24,60,48,92,on?PC[i]:undefined);if(on&&lo())X.glow(x,92,26,PC[i],.2+.1*pu);xo(x,88,i+1,10,3.5);T('BOARDS',x,112,'#c8c0e8',1,'c',1);X.ot(nb[i],x,124,PC[i],2,'c');}
  fx.draw();X.bar();A.hud2(nb[0],nb[1]);X.ot(g.over?'':A.nm(p)+(A.cpu&&p===1?' THINKS...':' TO MOVE'),160,6,PC[p],1,'c');};
 return g;}});

A.add({id:'bumper',name:'BUMPER CARS',cat:'VERSUS',vs:1,how:'STEER AND RAM, A BOOSTS. KNOCK YOUR RIVAL INTO THE SPARKING WALL. FIRST TO 5.',make(){
 const g={over:null,score:0},fx=X.fx();let c,sc=[0,0],wait=40,msg='',mc=K.y;const reset=()=>{c=[{x:90,y:120,a:0,v:0,vx:0,vy:0,hit:0,tr:[],th:0,bc:0},{x:230,y:120,a:3.14,v:0,vx:0,vy:0,hit:0,tr:[],th:0,bc:0}];wait=40;};reset();
 g.update=()=>{c.forEach(q=>{if(q.hit)q.hit--;if(A.t%2===0){q.tr.push([q.x,q.y]);if(q.tr.length>22)q.tr.shift();}});if(wait>0){wait--;return;}if(A.cpu){const q=c[1],o=c[0];const want=Math.atan2(o.y-q.y,o.x-q.x);let da=want-q.a;while(da>3.14)da-=6.28;while(da<-3.14)da+=6.28;const nearWall=q.x<50||q.x>270||q.y<60||q.y>200;A.bot({l:da<-.1,r:da>.1,u:!nearWall||Math.random()<.5,d:nearWall&&Math.random()<.3*A.ai,a:Math.abs(da)<.25&&Math.hypot(o.x-q.x,o.y-q.y)<110&&A.t%20<10&&Math.random()<.3*A.ai});}
  for(let i=0;i<2;i++){const q=c[i],k=A.in(i);q.a+=ax(k)*.07;const th=-ay(k)*(i&&A.cpu?.12+.1*A.ai:.22);q.vx+=Math.cos(q.a)*th;q.vy+=Math.sin(q.a)*th;q.th=th;if(q.bc>0)q.bc--;if(A.hit(i).a&&!q.bc){q.vx+=Math.cos(q.a)*2.6;q.vy+=Math.sin(q.a)*2.6;q.bc=100;S('jump');fx.spark(q.x-Math.cos(q.a)*14,q.y-Math.sin(q.a)*14,'#ffcf3f',8,2.2);}q.vx*=.96;q.vy*=.96;q.x+=q.vx;q.y+=q.vy;
   if(q.x<22||q.x>298||q.y<42||q.y>218){const w=1-i;sc[w]++;msg=A.nm(w)+' SCORES';mc=PC[w];fx.ring(q.x,q.y,'#9ff8ff',40,18);fx.debris(q.x,q.y,PC[i],10,2.5);S('boom');A.burst(q.x,q.y,K.y,24,3);fx.spark(q.x,q.y,'#9ff8ff',16,3.5);fx.flash('#bfe8ff',8);A.shake=6;if(sc[w]>=5){g.over=A.win(w);return;}reset();wait=60;return;}}
  const dx=c[1].x-c[0].x,dy=c[1].y-c[0].y,d=Math.hypot(dx,dy);if(d<20&&d>0){const nx=dx/d,ny=dy/d,rv=(c[1].vx-c[0].vx)*nx+(c[1].vy-c[0].vy)*ny;if(rv<0){c[0].vx+=rv*nx*1.2;c[0].vy+=rv*ny*1.2;c[1].vx-=rv*nx*1.2;c[1].vy-=rv*ny*1.2;S('hit');const mx=(c[0].x+c[1].x)/2,my=(c[0].y+c[1].y)/2;A.burst(mx,my,K.w,6,2);fx.spark(mx,my,'#ffcf3f',8,2.5);fx.ring(mx,my,'#ffffff',14,10);c[0].hit=c[1].hit=8;if(rv<-2)A.shake=3;}const o=(20-d)/2;c[0].x-=nx*o;c[0].y-=ny*o;c[1].x+=nx*o;c[1].y+=ny*o;}};
 g.draw=()=>{X.cache('v4_bump3',()=>{const cc=A.c;
   // a fairground dodgem hall: the pole grid overhead, striped canopy valance, a rubber-bumpered rink with a polished steel floor
   X.sky(['#1a0c22','#100818','#06040a']);for(let x=-10;x<W+20;x+=20){X.poly([[x,0],[x+20,0],[x+20,14],[x+10,20],[x,14]],(x/20)%2?'#e8e0d0':'#d83a4a');}X.vg(0,0,W,20,['rgba(0,0,0,0)','rgba(0,0,0,.3)']);
   cc.strokeStyle='rgba(180,180,200,.35)';cc.lineWidth=.6;cc.beginPath();for(let x=0;x<=W;x+=12){cc.moveTo(x,20);cc.lineTo(x,30);}cc.moveTo(0,24);cc.lineTo(W,24);cc.stroke();
   X.rr(8,30,304,200,10,'rgba(0,0,0,.6)');
   // the bumper ring: thick rubber in alternating colours round a steel kerb
   X.rrs(10,32,300,196,9,'#ffcf3f',9);if(cc.setLineDash){cc.setLineDash([20,20]);X.rrs(10,32,300,196,9,'#2a2a32',9);cc.setLineDash([]);}X.rrs(14.5,36.5,291,187,6,'rgba(0,0,0,.4)',1);
   X.rrs(10,32,300,196,9,'rgba(255,255,255,.25)',1);X.rr(16,38,288,184,4,'#2a2e36');
   // steel floor plates with tread, polished in the middle
   for(let x=20;x<300;x+=40)for(let y=40;y<220;y+=30){X.rr(x,y,40,30,0,X.lg(x,y,x+40,y+30,['#5a6272','#3a404c']));cc.fillStyle='rgba(255,255,255,.08)';for(let q=0;q<6;q++)for(let r=0;r<4;r++){const tx=x+4+q*6+(r%2)*3,ty=y+4+r*7;cc.save();cc.translate(tx,ty);cc.rotate(r%2?.6:-.6);cc.fillRect(-2,-.5,4,1);cc.restore();}cc.fillStyle='rgba(0,0,0,.35)';cc.fillRect(x,y,40,.8);cc.fillRect(x,y,.8,30);}
   X.glow(160,130,140,'#bfe8ff',.16);cc.fillStyle=X.lg(0,40,0,220,['rgba(255,255,255,.12)','rgba(255,255,255,0)','rgba(0,0,0,.3)']);cc.fillRect(20,40,280,180);
   X.vignette(.4);});
  const cc=A.c,fl=A.t%8<4;if(lo()){cc.strokeStyle=X.rgba('#9ff8ff',.18+(fl?.1:0));cc.lineWidth=8;cc.strokeRect(19,39,282,182);}X.rrs(19,39,282,182,3,fl?'#bff8ff':'#6fd8ff',2);if(A.t%3===0)fx.spark([20,300][ri(2)],40+rnd(180),'#bfe8ff',2,1.2);if(A.t%3===1)fx.spark(20+rnd(280),[40,220][ri(2)],'#bfe8ff',2,1.2);
  c.forEach((q,i)=>{for(let k=1;k<q.tr.length;k++){cc.globalAlpha=k/q.tr.length*.35;X.stroke([q.tr[k-1],q.tr[k]],PC[i],3);}cc.globalAlpha=1;});
  c.forEach((q,i)=>{X.stroke([[q.x,q.y],[q.x-Math.cos(q.a)*8,12]],'rgba(200,200,220,.55)',1);if(A.t%6===i*3)X.glow(q.x-Math.cos(q.a)*8,12,7,'#9ff8ff',.9);X.shadow(q.x+2,q.y+8,16,6,.45);if(lo())X.glow(q.x,q.y,22,PC[i],.15);cc.save();cc.translate(q.x,q.y);cc.rotate(q.a);X.rr(-15,-12,30,24,11,X.lg(0,-12,0,12,['#3a3a3a','#101010']));X.rr(-12.5,-9.5,25,19,8,X.lg(-12,-9,12,9,[X.lt(PC[i],1.5),q.hit?'#ffffff':PC[i],X.lt(PC[i],.55)]));cc.fillStyle='rgba(255,255,255,.4)';cc.fillRect(-8,-8.5,14,2);X.rr(4,-7,6,14,2,X.lg(4,0,10,0,['#ffffff','#b8c8e0']));X.disc(13,-6,1.6,'#fff6b0');X.disc(13,6,1.6,'#fff6b0');if(q.th>0&&A.t%3===0)fx.spark(q.x-Math.cos(q.a)*15,q.y-Math.sin(q.a)*15,'#ffcf3f',1,1);cc.restore();A.person(q.x-Math.cos(q.a)*2,q.y+4-Math.sin(q.a)*2,{c:PC[i],s:.5,id:i+2,arm1:-1.4,arm2:-1.4});X.meter(q.x-10,q.y+16,20,3,1-q.bc/100,q.bc?'#8a8aa0':'#ffcf3f');if(q.bc>85&&lo())X.glow(q.x-Math.cos(q.a)*16,q.y-Math.sin(q.a)*16,14,'#ffcf3f',.6);});
  fx.draw();X.bar('','','FIRST TO 5');A.hud2(sc[0],sc[1]);for(let k=0;k<5;k++){X.disc(54+k*7,9,2.3,k<sc[0]?PC[0]:'rgba(255,255,255,.18)');X.disc(266-k*7,9,2.3,k<sc[1]?PC[1]:'rgba(255,255,255,.18)');}if(wait>0){if(msg&&wait>25){X.panel(100,100,120,28,mc);X.ot(msg,160,107,mc,2,'c');}else X.ot('BUMP!',160,120,'#ffcf3f',3,'c');}};
 return g;}});

A.add({id:'swordduel',name:'SWORD DUEL',cat:'VERSUS',vs:1,how:'UP/DOWN SETS YOUR GUARD HIGH OR LOW. A THRUSTS. HIT WHERE THEY DON\'T GUARD. FIRST TO 5.',make(){
 const g={over:null,score:0},fx=X.fx();let f,sc=[0,0],wait=40;const reset=()=>{f=[{x:110,g:0,th:0,cd:0,hit:0},{x:210,g:0,th:0,cd:0,hit:0}];wait=40;};reset();
 g.update=()=>{f.forEach(q=>{if(q.hit)q.hit--;});if(wait>0){wait--;return;}if(A.cpu){const q=f[1],o=f[0],d=q.x-o.x;const read=Math.random()<.4+A.ai*.4;A.bot({l:d>44,r:d<34,u:read?o.th>0&&o.g===-1||o.g===1&&Math.random()<.02:Math.random()<.02,d:read?o.th>0&&o.g===1:Math.random()<.02,a:d<48&&q.cd===0&&Math.random()<.05+.05*A.ai});}
  for(let i=0;i<2;i++){const q=f[i],k=A.in(i),h=A.hit(i),d=i?-1:1;if(h.u)q.g=-1;if(h.d)q.g=1;if(!k.u&&!k.d&&A.t%40===0)q.g=0;q.x=cl(q.x+ax(k)*1.8,20,300);if(q.cd>0)q.cd--;if(h.a&&q.cd===0){q.th=14;q.cd=30;S('shoot');}if(q.th>0){q.th--;if(q.th===7){const o=f[1-i];if(Math.abs(o.x-q.x)<52){const tgt=q.g;if(o.g===tgt&&tgt!==0||(tgt===0&&o.th===7)){S('hit');A.burst(q.x+d*30,150+tgt*14,K.w,8);fx.spark(q.x+d*30,156+tgt*14,'#ffcf3f',14,3);fx.ring(q.x+d*30,160+tgt*14,'#ffffff',16,10);fx.pop(q.x+d*30,140+tgt*14,'PARRY',K.y);q.x-=d*10;A.shake=3;}else{sc[i]++;S('score');A.burst(o.x,150+tgt*14,K.r,16,3);fx.spark(o.x,160+tgt*14,PC[i],16,3.5);fx.ring(o.x,160+tgt*14,PC[i],30,16);fx.pop(o.x,128,'TOUCH!',PC[i]);fx.flash(PC[i],8);o.hit=16;A.shake=5;if(sc[i]>=5){g.over=A.win(i);return;}reset();return;}}}}}
  if(f[0].x>f[1].x-24){const m=(f[0].x+f[1].x)/2;f[0].x=m-12;f[1].x=m+12;}};
 g.draw=()=>{X.cache('v4_sword2',()=>{X.sky(['#1e140e','#3a2818','#1a120c'],190);const cc=A.c;cc.fillStyle='rgba(0,0,0,.18)';for(let y=8;y<190;y+=12)for(let x=(y/12%2)*14;x<W;x+=28)cc.fillRect(x,y,27,1);for(let x=0;x<W;x+=80){X.vg(x+30,0,22,190,['#6a5a48','#4a3a2a','#2e2218']);cc.fillStyle='rgba(255,255,255,.08)';cc.fillRect(x+31,0,3,190);X.rr(x+26,0,30,8,1,'#7a6a58');X.rr(x+26,182,30,8,1,'#7a6a58');}
   for(const bx of[60,220]){const col=bx<160?'#1a7a7a':'#8a1a54';X.poly([[bx+2,22],[bx+42,22],[bx+42,82],[bx+22,72],[bx+2,82]],'rgba(0,0,0,.35)');X.poly([[bx,20],[bx+40,20],[bx+40,80],[bx+20,70],[bx,80]],X.lg(bx,0,bx+40,0,[X.lt(col,.7),col,X.lt(col,.6)]));X.rr(bx-3,17,46,4,2,'#c8a040');X.ell(bx+20,42,10,10,'rgba(255,207,63,.75)');X.poly([[bx+20,34],[bx+26,42],[bx+20,50],[bx+14,42]],X.lt(col,.6));for(let k=0;k<6;k++)cc.fillRect(bx+3+k*7,74-Math.abs(k-2.5)*2,1,4);}
   X.wood(0,190,W,50,'#6a4424',true);cc.fillStyle=X.lg(0,190,0,240,['rgba(255,200,120,.18)','rgba(0,0,0,.35)']);cc.fillRect(0,190,W,50);cc.fillStyle='rgba(255,255,255,.14)';cc.fillRect(0,190,W,1.5);for(const tx of[110,210])X.ell(tx,198,40,5,'rgba(255,170,80,.12)');X.vignette(.5);});
  const cc=A.c;for(const tx of[110,210]){const fl=Math.sin(A.t*.3+tx)*.5;if(lo()){X.glow(tx,104,34,'#ff9838',.28+fl*.06);for(let k=0;k<4;k++){const ph=(A.t*.4+k*40+tx)%160;cc.fillStyle='rgba(255,220,150,'+(.5*(1-ph/160)).toFixed(2)+')';cc.fillRect(tx-6+((k*13+tx)%12)+Math.sin(ph*.1)*3,96-ph*.4,1,1);}}X.ell(tx,104,3+fl,6,X.lg(0,98,0,110,['#fff6a0','#ff9838']));X.ell(tx,105,1.4,3,'#ffffff');X.rr(tx-2,110,4,10,1,'#4a3020');X.rr(tx-4,109,8,2,1,'#2a1a10');}
  f.forEach((q,i)=>{const d=i?-1:1,lunge=q.th>7?(14-q.th)*1.5:q.th*1.5;X.shadow(q.x+d*lunge,191,16,3.5,.45);if(lo()){cc.globalAlpha=.12;X.ell(q.x+d*lunge,205,8,14,PC[i]);cc.globalAlpha=1;}});
  f.forEach((q,i)=>{const d=i?-1:1,col=q.hit%4>1?'#ffffff':PC[i],gy=160+q.g*14,len=24+(q.th>7?(14-q.th)*3:q.th*3),lunge=q.th>7?(14-q.th)*1.5:q.th*1.5;A.person(q.x+d*lunge,190,{c:col,pants:'#2a2a3a',s:1.4,id:i+3,d,st:0,arm2:d>0?(q.g===-1?-2.2:q.g===1?-1.2:-1.6):(q.g===-1?2.2:q.g===1?1.2:1.6),arm1:d>0?.4:-.4});const sx=q.x+d*(8+lunge),sy=gy,tx=sx+d*len,ty=sy-q.g*2;
   if(q.th>4&&lo()){cc.globalAlpha=.35;X.poly([[sx,sy-3],[tx,ty-1],[tx,ty+1],[sx,sy+3]],PC[i]);cc.globalAlpha=1;}X.stroke([[sx,sy],[tx,ty]],'#e8e8f8',2.2);X.stroke([[sx+d*4,sy-.8],[tx,ty-.8]],'rgba(255,255,255,.85)',.6);X.rr(sx-2.5,sy-5,5,10,1.5,X.lg(0,sy-5,0,sy+5,['#ffe890','#c89020']));X.disc(sx-d*3,sy,1.8,'#ffcf3f');if(q.th>5&&q.th<10&&lo())X.glow(tx,ty,9,'#ffffff',.7);
   if(q.g&&lo()){const gx=q.x+d*16,gy2=q.g<0?140:178;X.glow(gx,gy2,10,PC[i],.3);X.poly([[gx,gy2-5],[gx+d*4,gy2],[gx,gy2+5]],X.rgba(PC[i],.8));}
   X.meter(q.x-12,222,24,4,1-q.cd/30,q.cd?'#8d86b8':PC[i]);});
  fx.draw();X.bar('','','FIRST TO 5');A.hud2(sc[0],sc[1]);for(let i=0;i<5;i++){X.disc(54+i*7,9,2.3,i<sc[0]?PC[0]:'rgba(255,255,255,.2)');X.disc(266-i*7,9,2.3,i<sc[1]?PC[1]:'rgba(255,255,255,.2)');}X.panel(92,228,136,11);T('UP HIGH  DOWN LOW  A THRUST',160,231,'#e8d8c0',1,'c');if(wait>0){X.panel(104,70,112,26,K.y);X.ot('EN GARDE',160,77,'#fff3d6',2,'c');}};
 return g;}});

A.add({id:'heliduel',name:'HELI DUEL',cat:'VERSUS',vs:1,tags:'helicopter dogfight rockets canyon',story:'RED ROCK CANYON, LAST LIGHT. TWO CHOPPERS, ONE WAY HOME.',how:'FLY WITH ALL DIRECTIONS. A FIRES ROCKETS, B DODGES. GRAB CRATES. 5 HITS WINS.',make(){
 /* helicopters fly with inertia and always face each other. A rocket that hits takes one of five hit points; the
    victim blinks for a moment. The rock butte in the middle blocks rockets and helicopters. Crates drift down on
    parachutes: R repairs one point, X3 loads five triple volleys. The CPU leads its shots, keeps its distance,
    dodges (B) on hard and goes for crates; its reaction time, aim and fire rate follow A.lvl. */
 const g={over:null,score:0},fx=X.fx(),GY=212,BX=160,BT=164,BW=22;let h,sh=[],hp=[5,5],wait=60,smoke=[],crate=null,crT=360,birds=[],plan={tx:240,ty:110,t:0},end=0;
 h=[{x:60,y:110,vx:0,vy:0,d:1,cd:0,tilt:0,inv:0,dash:0,dcd:0,tri:0,flash:0},{x:260,y:110,vx:0,vy:0,d:-1,cd:0,tilt:0,inv:0,dash:0,dcd:0,tri:0,flash:0}];
 for(let i=0;i<5;i++)birds.push({x:rnd(W),y:40+rnd(40),v:.2+rnd(.3),p:rnd(6)});
 const butte=(x,y)=>y>BT+(Math.abs(x-BX)>BW-6?(Math.abs(x-BX)-BW+6)*2:0)&&Math.abs(x-BX)<BW+8;
 g.timeUp=()=>hp[0]>hp[1]?'TIME UP - '+A.win(0):hp[1]>hp[0]?'TIME UP - '+A.win(1):'TIME UP - DRAW';
 const fire=(q,i)=>{const n=q.tri>0?3:1;if(q.tri>0)q.tri--;for(let k=0;k<n;k++)sh.push({x:q.x+q.d*16,y:q.y+4,vx:q.d*4.6,vy:(k-(n-1)/2)*.7,o:i,t:0});q.cd=24;q.vx-=q.d*.6;S('shoot');fx.spark(q.x+q.d*16,q.y+4,'#ffcf3f',5,1.6);};
 const cpu=()=>{const q=h[1],o=h[0],lv=A.lvl||0;const react=[26,12,4][lv],tol=[11,7,4][lv],rate=[.05,.14,.32][lv];
  if(--plan.t<=0){plan.t=react;const side=q.x>o.x?1:-1;let tx=cl(o.x+side*(110+rnd(30)),30,290);if(Math.abs(tx-BX)<BW+16)tx=BX+side*(BW+20);if(crate&&Math.hypot(crate.x-q.x,crate.y-q.y)<Math.hypot(crate.x-o.x,crate.y-o.y)+30){tx=crate.x;plan.ty=crate.y;}else{const lead=lv?o.vy*Math.abs(q.x-o.x)/4.6*(lv===2?1:.5):0;plan.ty=cl(o.y+lead+(lv===0?rnd(30)-15:0),34,BT-12);}plan.tx=tx;}
  let ty=plan.ty;const inc=sh.find(s=>s.o===0&&(q.x-s.x)*s.vx>0&&Math.abs(q.x-s.x)<70&&Math.abs(s.y-q.y)<12);let b=false;
  if(inc){ty=q.y+(q.y>100?-40:40);if(lv===2&&q.dcd===0)b=true;else if(lv===1&&q.dcd===0&&Math.random()<.3)b=true;}
  if(Math.abs(q.x-BX)<BW+14&&q.y>BT-20)ty=BT-30;
  const clear=!(Math.min(q.x,o.x)<BX&&Math.max(q.x,o.x)>BX&&q.y>BT-4);
  A.bot({l:q.x>plan.tx+6,r:q.x<plan.tx-6,u:q.y>ty+3,d:q.y<ty-3,a:clear&&Math.abs(q.y-o.y-(lv?o.vy*8:0))<tol&&q.cd===0&&Math.random()<rate,b});};
 const hit=(q,i,s)=>{hp[i]--;q.inv=50;q.flash=8;q.vx+=s.vx*.4;S('boom');A.shake=7;boomAt(q.x,q.y,PC[i]);fx.pop(q.x,q.y-20,hp[i]>0?hp[i]+' LEFT':'DOWN!',hp[i]>1?'#ffcf3f':'#ff4f6d');
  if(hp[i]<=0){end=90;g._w=1-i;for(let k=0;k<20;k++)smoke.push({x:q.x+rnd(30)-15,y:q.y+rnd(20)-10,t:80+ri(40),big:1});A.shake=14;fx.flash('#ffffff',10);}};
 const boomAt=(x,y,col)=>{A.burst(x,y,K.o,18,3);for(let k=0;k<10;k++)smoke.push({x:x+rnd(16)-8,y:y+rnd(10)-5,t:60+ri(30),big:1});fx.debris(x,y,col||'#5a5a64',10,2.4);fx.ring(x,y,'#ffcf3f',26,16);fx.ring(x,y,'#ffffff',14,10);fx.flash('#ff9838',4);};
 g.update=()=>{smoke.forEach(s=>{s.t--;s.y-=s.big?.3:.15;s.x+=.1;});smoke=smoke.filter(s=>s.t>0);if(smoke.length>260)smoke.splice(0,smoke.length-260);for(const b of birds){b.x+=b.v;if(b.x>W+10)b.x=-10;}
  if(end){if(--end===0)g.over=A.win(g._w);h[1-g._w].vy+=.15;h[1-g._w].y+=h[1-g._w].vy;h[1-g._w].tilt+=.05;if(A.t%3===0)smoke.push({x:h[1-g._w].x,y:h[1-g._w].y,t:50,dk:1});return;}
  if(wait>0){wait--;if(wait===40||wait===20)S('blip');if(wait===0)S('coin');return;}
  if(A.cpu)cpu();
  for(let i=0;i<2;i++){const q=h[i],k=A.in(i);q.vx=(q.vx+ax(k)*.28)*.9;q.vy=(q.vy+ay(k)*.28)*.9;if(A.hit(i).b&&q.dcd===0){q.dash=12;q.dcd=100;q.inv=Math.max(q.inv,14);q.vy=(ay(k)||(q.y>100?-1:1))*5;S('jump');fx.ring(q.x,q.y,'#ffffff',18,10);}
   q.x=cl(q.x+q.vx,18,302);q.y=cl(q.y+q.vy,30,GY-14);if(butte(q.x,q.y+8)){q.y-=Math.max(1,q.vy);q.vy=-1;q.vx+=(q.x<BX?-1:1)*.8;}
   q.tilt+=(q.vx*.12-q.tilt)*.2;q.d=h[1-i].x>q.x?1:-1;if(q.cd>0)q.cd--;if(q.inv>0)q.inv--;if(q.dash>0)q.dash--;if(q.dcd>0)q.dcd--;if(q.flash>0)q.flash--;
   if(A.hit(i).a&&q.cd===0)fire(q,i);if(hp[i]<=2&&A.t%(hp[i]<=1?3:6)===0)smoke.push({x:q.x-q.d*10,y:q.y-2,t:40,dk:1});
   if(crate&&Math.abs(crate.x-q.x)<16&&Math.abs(crate.y-q.y)<14){if(crate.k==='R'){hp[i]=Math.min(5,hp[i]+1);fx.pop(q.x,q.y-22,'REPAIR +1','#3dff8b');}else{q.tri=5;fx.pop(q.x,q.y-22,'TRIPLE ROCKETS','#ffcf3f');}S('coin');fx.ring(crate.x,crate.y,'#ffffff',20,12);crate=null;crT=420+ri(240);}}
  if(crate){crate.y+=.35;crate.sw+=.05;crate.x+=Math.sin(crate.sw)*.3;if(crate.y>GY-6||butte(crate.x,crate.y+6)){fx.debris(crate.x,crate.y,'#a07040',6,1.5);crate=null;crT=300;}}else if(--crT<=0){crate={x:60+rnd(200),y:-10,k:Math.random()<.5?'R':'X3',sw:0};if(Math.abs(crate.x-BX)<30)crate.x+=60;}
  for(const s of sh){s.x+=s.vx;s.y+=s.vy;s.t++;if(lo()&&A.t%2===0)smoke.push({x:s.x-s.vx*1.5,y:s.y,t:26});const o=h[1-s.o];
   if(butte(s.x,s.y)||s.y>GY){s.dead=1;boomAt(s.x,s.y,'#a0583a');S('hit');continue;}
   if(o.inv===0&&Math.abs(s.x-o.x)<15&&Math.abs(s.y-o.y)<8){s.dead=1;hit(o,1-s.o,s);if(end)return;}}
  sh=sh.filter(s=>!s.dead&&s.x>-10&&s.x<W+10&&s.y>20);};
 const heli=(q,i)=>{const cc=A.c,col=PC[i];if(q.inv>0&&q.inv%6<3&&!q.dash)return;X.shadow(q.x,GY+4,14-(GY-q.y)*.04,2.2,.25);cc.save();cc.translate(q.x,q.y);cc.rotate(q.tilt*q.d*.5+(q.dash?q.dash*.5:0));cc.scale(q.d*1.45,1.45);
  if(lo())X.glow(-2,0,16,col,.15);const body=q.flash?['#ffffff','#ffffff','#ffd0d0']:[X.lt(col,1.5),col,X.lt(col,.5)];
  X.rr(-24,-2,16,3,1.5,X.lg(0,-2,0,1,[X.lt(col,1.2),X.lt(col,.6)]));X.poly([[-25,-2],[-28,-9],[-22,-2]],col);X.rr(-16,-1,6,1.2,.5,'rgba(255,255,255,.4)');
  X.ell(-2,0,11,6.5,X.lg(0,-6,0,6,body));X.ell(-5,-3,5,1.4,'rgba(255,255,255,.35)');cc.fillStyle='rgba(0,0,0,.25)';cc.fillRect(-10,2,14,1);
  X.ell(4,-1,5.5,4.2,X.lg(0,-5,0,3,['#e8fbff','#5a8ab0','#2a4a70']));X.disc(2.5,-1.5,1.7,'#f1c7a3');X.rr(1,-3.6,3,1.4,.5,i?'#ff4f9a':'#2fd6c3');X.ell(5.5,-2.8,2,1,'rgba(255,255,255,.8)');
  X.rr(-6,4,8,2.6,1,'#3a3a44');X.disc(2,5.3,1.1,'#ffcf3f');
  X.stroke([[-10,8],[9,8]],'#2a2a34',1.4);X.stroke([[9,8],[11,6.5]],'#2a2a34',1.2);X.stroke([[-5,5],[-5,8]],'#2a2a34',1);X.stroke([[5,5],[5,8]],'#2a2a34',1);X.stroke([[-2,-6],[-2,-8.5]],'#2a2a34',1.5);X.disc(-2,-9,1.4,'#3a3a44');
  const ph=A.t*.9;if(lo()){cc.globalAlpha=.22;X.ell(-2,-9,18,1.8,'#f0f0ff');}cc.globalAlpha=.85;X.stroke([[-2-17*Math.cos(ph),-9],[-2+17*Math.cos(ph),-9]],'#e8e8f0',1.2);cc.globalAlpha=.6;X.disc(-25,-2,3.4,'rgba(230,230,240,.3)');X.stroke([[-25+3*Math.cos(ph*1.5),-2-3*Math.sin(ph*1.5)],[-25-3*Math.cos(ph*1.5),-2+3*Math.sin(ph*1.5)]],'#e8e8f0',1);cc.globalAlpha=1;
  if(q.cd>18)X.glow(14,4,7,'#ffcf3f',.9);if(q.tri>0)X.disc(8,6,1.2,A.t%10<5?'#ffcf3f':'#ff9838');cc.restore();};
 const bg=()=>{const cc=A.c;X.sky(['#2a1e5a','#7a3a7a','#e8706a','#ffc080']);X.disc(236,128,22,X.lg(0,106,0,150,['#fff6d0','#ffb060']));X.glow(236,128,90,'#ffd080',.5);
  X.hills(150,30,'rgba(120,60,100,.65)',0,.012,2);
  const mesa=(x,w,top,col)=>{X.poly([[x-w/2-8,GY],[x-w/2,top+4],[x-w/2+4,top],[x+w/2-4,top],[x+w/2,top+4],[x+w/2+8,GY]],X.lg(0,top,0,GY,[X.lt(col,1.25),col,X.lt(col,.6)]));cc.fillStyle='rgba(0,0,0,.12)';for(let y=top+8;y<GY;y+=7)cc.fillRect(x-w/2-2,y,w+4,1.5);cc.fillStyle='rgba(255,220,180,.15)';cc.fillRect(x-w/2+2,top+1,w-4,2);};
  mesa(40,50,140,'#a0503a');mesa(110,36,158,'#b86040');mesa(275,60,132,'#984838');mesa(210,30,166,'#b0583c');X.vg(0,120,W,GY-120,['rgba(150,80,140,.45)','rgba(200,110,130,.35)']);
  // canyon walls left and right
  X.poly([[0,40],[16,52],[22,90],[14,140],[26,180],[20,GY],[0,GY]],X.lg(0,0,26,0,['#4a2018','#7a3a24']));X.poly([[W,30],[W-14,60],[W-24,110],[W-14,150],[W-28,190],[W-20,GY],[W,GY]],X.lg(W,0,W-28,0,['#4a2018','#7a3a24']));
  // butte in the middle
  X.poly([[BX-BW-10,GY],[BX-BW,BT+6],[BX-BW+4,BT],[BX+BW-4,BT],[BX+BW,BT+6],[BX+BW+10,GY]],X.lg(BX-BW,0,BX+BW,0,['#c87048','#9a4a30','#6a2e1e']));cc.fillStyle='rgba(0,0,0,.2)';for(let y=BT+7;y<GY;y+=6)cc.fillRect(BX-BW-4,y,BW*2+8,1.5);X.poly([[BX+6,BT+2],[BX+BW-4,BT],[BX+BW+10,GY],[BX+12,GY]],'rgba(40,10,20,.35)');X.shadow(BX+8,GY+2,BW+16,3,.4);X.rr(BX-BW+3,BT,BW*2-6,2.5,1,'rgba(255,220,170,.35)');
  X.vg(0,GY,W,H-GY,['#6a3a24','#3a1e14']);X.vg(40,GY+8,240,12,['#4a8ab0','#2a5a80']);cc.fillStyle='rgba(255,220,170,.25)';for(let i=0;i<16;i++)cc.fillRect(50+i*14,GY+11+(i%3)*3,6,1);
  for(let i=0;i<18;i++){const x=(i*41)%W;X.ell(x,GY+2,3+(i%3),1.5,'#4a6a2a');}X.vignette(.4);};
 g.draw=()=>{X.cache('v4_heli4',bg);const cc=A.c;
  if(lo()){for(let k=0;k<4;k++){const x=((k*97-A.t*(.12+k%3*.07))%(W+80)+W+80)%(W+80)-40,y=36+k*22;cc.globalAlpha=.16;X.ell(x,y,30+k*4,4,'#ffe0d0');X.ell(x+12,y-3,16,3.5,'#ffffff');}cc.globalAlpha=1;
   for(const b of birds){const f=Math.sin(A.t*.3+b.p)*2;X.stroke([[b.x-3,b.y-f],[b.x,b.y],[b.x+3,b.y-f]],'rgba(40,20,40,.6)',.8);}}
  smoke.forEach(s=>{const m=s.big?100:s.dk?40:26;cc.globalAlpha=(s.big?.55:s.dk?.45:.35)*s.t/m;X.disc(s.x,s.y,(s.big?4:1.2)+(m-s.t)*(s.big?.16:.12),s.big?(s.t>m-14?'#ffb040':'#3a2a30'):s.dk?'#2a2228':'#e8dcd8');});cc.globalAlpha=1;
  if(crate){const x=crate.x,y=crate.y;X.stroke([[x-7,y-4],[x,y-16]],'rgba(255,255,255,.6)',.6);X.stroke([[x+7,y-4],[x,y-16]],'rgba(255,255,255,.6)',.6);cc.save();cc.translate(x,y-18);X.ell(0,0,11,6,X.lg(0,-6,0,0,crate.k==='R'?['#7dff9a','#2a8a4a']:['#ffe080','#c88a10']));cc.restore();X.block(x-7,y-5,14,11,'#a07040',2);X.ot(crate.k,x,y-2,'#fff3d6',1,'c');if(lo())X.glow(x,y,14,crate.k==='R'?'#3dff8b':'#ffcf3f',.3);}
  h.forEach(heli);
  sh.forEach(s=>{const d=Math.sign(s.vx);if(lo()){X.glow(s.x-d*6,s.y,9,'#ff9838',.8);X.stroke([[s.x-d*4,s.y],[s.x-d*18,s.y-s.vy*3]],'rgba(255,180,90,.35)',3);}X.rr(s.x-5,s.y-1.6,10,3.2,1.6,X.lg(0,s.y-2,0,s.y+2,['#ffffff','#a8a8b8']));X.disc(s.x+d*5,s.y,1.6,'#ff4f6d');X.poly([[s.x-d*5,s.y-1.5],[s.x-d*7,s.y-3],[s.x-d*6,s.y]],'#ff4f6d');});
  fx.draw();X.bar();X.ot(A.nm(0),6,5,PC[0],1);X.ot(A.nm(1),W-6,5,PC[1],1,'r');for(let i=0;i<2;i++)for(let k=0;k<5;k++){const x=i?W-14-A.nm(1).length*4-k*10:14+A.nm(0).length*4+k*10;X.heart(x,8,.7,k<hp[i]?PC[i]:'rgba(255,255,255,.14)');}
  for(let i=0;i<2;i++){const q=h[i];X.meter(i?W-40:6,20,34,3,1-q.dcd/100,q.dcd?'#8a8aa0':'#ffffff');}
  if(wait>0){const z=wait>40?4:3;X.ot(wait>20?'GET READY':'FIGHT!',160,100-z*2.5,wait>20?'#fff3d6':'#ffcf3f',z===4?3:4,'c');}};
 return g;}});

const SUITS=['♥','♦','♣','♠'],RK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];const dk=()=>{const d=[];for(let s=0;s<4;s++)for(let r=0;r<13;r++)d.push({s,r});for(let i=d.length-1;i>0;i--){const j=ri(i+1);[d[i],d[j]]=[d[j],d[i]];}return d;};
const card=(x,y,c,sc,back)=>{sc=sc||1;const w=24*sc,h=32*sc,cc=A.c;X.rr(x+1.5,y+2.5,w,h,3*sc,'rgba(0,0,0,.35)');if(back||!c){X.rr(x,y,w,h,3*sc,X.lg(x,y,x+w,y+h,['#4a6ae0','#2a4ab0','#1a3088']));X.rrs(x+3,y+3,w-6,h-6,2*sc,'rgba(255,255,255,.45)',1);return;}X.rr(x,y,w,h,3*sc,X.lg(x,y,x,y+h,['#ffffff','#f4ecd8']));X.rrs(x+.5,y+.5,w-1,h-1,3*sc,'rgba(60,50,30,.45)',1);const col=c.s<2?'#d02040':'#1a1a24';T(RK[c.r],x+3,y+3,col,sc);if(cc.fillText){cc.save();cc.font=Math.round(9*sc)+'px "Segoe UI Symbol","DejaVu Sans",sans-serif';cc.fillStyle=col;cc.textAlign='center';cc.textBaseline='middle';cc.fillText(SUITS[c.s],x+w/2,y+h/2+2*sc);cc.font=Math.round(5*sc)+'px "Segoe UI Symbol","DejaVu Sans",sans-serif';cc.fillText(SUITS[c.s],x+w-4*sc,y+h-5*sc);cc.restore();}};
const felt=key=>X.cache(key,()=>{const c=A.c;X.sky(['#1a0e0a','#0e0806']);X.glow(160,120,170,'#ffd890',.08);X.rr(4,20,312,216,40,X.lg(0,20,0,236,['#8a5228','#5a3014','#2a1406']));X.rrs(4.5,20.5,311,215,40,'rgba(255,220,160,.35)',1);X.rr(10,26,300,204,34,'#1a0a04');X.rr(13,29,294,198,32,X.rg(160,110,10,160,128,190,['#23934e','#167a3c','#0a4a22']));
 for(let i=0;i<900;i++){c.fillStyle=i%2?'rgba(255,255,255,.035)':'rgba(0,0,0,.07)';c.fillRect(13+(i*137)%294,29+(i*71)%198,1,1);}c.strokeStyle='rgba(255,230,160,.22)';c.lineWidth=1;X.rrs(24,40,272,176,24,'rgba(255,230,160,.18)',1);c.beginPath();c.arc(160,120,46,0,6.283);c.stroke();c.setLineDash&&c.setLineDash([2,3]);c.beginPath();c.arc(160,120,50,0,6.283);c.stroke();c.setLineDash&&c.setLineDash([]);
 X.vg(13,29,294,30,['rgba(0,0,0,.35)','rgba(0,0,0,0)']);X.vignette(.5);});

A.add({id:'snap',name:'SNAP',cat:'CARDS',vs:1,how:'PRESS A WHEN THE TOP TWO CARDS MATCH. WRONG SNAPS COST A POINT. FIRST TO 10.',make(){
 const g={over:null,score:0},fx=X.fx();let d=dk(),pile=[],sc=[0,0],t=0,cpuAt=-1,msg='',mt=0,drop=0,col='#ffcf3f';
 g.update=()=>{if(drop)drop--;if(mt>0){mt--;return;}t++;if(t%Math.max(24,48-(sc[0]+sc[1])*2)===0){if(!d.length)d=dk();const c_=d.pop();c_.rot=rnd(.5)-.25;c_.ox=rnd(10)-5;pile.push(c_);drop=6;S('blip');const m=pile.length>1&&pile[pile.length-1].r===pile[pile.length-2].r;cpuAt=m?t+Math.round(30-A.ai*18+rnd(10)):(Math.random()<.04*(1-A.ai)?t+10:-1);}
  const match=pile.length>1&&pile[pile.length-1].r===pile[pile.length-2].r;if(A.cpu)A.bot({a:t===cpuAt});if(g.wt>0)g.wt--;for(let i=0;i<2;i++)if(A.hit(i).a){if(match){sc[i]++;msg=A.nm(i)+' SNAP!';col=PC[i];S('score');A.burst(160,120,i?K.p:K.c,20,3);fx.ring(160,120,'#ffffff',60,18);fx.ring(160,120,PC[i],40,14);fx.debris(160,120,'#f4ecd8',8+pile.length*2,3.2);fx.spark(160,120,'#ffcf3f',14,3);fx.flash(PC[i],8);A.shake=5;pile=[];mt=30;}else{sc[i]=Math.max(0,sc[i]-1);msg=A.nm(i)+' WRONG';col='#ff4f6d';S('lose');A.shake=4;g.wt=30;fx.pop(i?262:58,138,'-1','#ff4f6d');fx.spark(i?262:58,160,'#ff4f6d',8,2);}if(sc[i]>=10)g.over=A.win(i);break;}};
 /* visual-only snap helpers: lit casino table, premium cards, chip stacks */
 const table=()=>X.cache('v4_snap_table3',()=>{const c=A.c;X.sky(['#1c0e0a','#0a0504']);X.glow(160,0,220,'#ffd890',.12);
  X.shadow(160,232,160,10,.6);X.rr(4,20,312,216,40,X.lg(0,20,0,236,['#b0723a','#7a4220','#4a2410','#200c04']));for(let i=0;i<26;i++){c.strokeStyle=i%2?'rgba(0,0,0,.12)':'rgba(255,220,170,.06)';c.lineWidth=1;const o=i*1.4;X.rrs(5+o*.0+(i%3),21+(i%5),310-2*(i%3),214-2*(i%5),40,c.strokeStyle,.6);}
  X.rrs(4.5,20.5,311,215,40,'rgba(255,225,170,.55)',1);X.vg(4,20,312,10,['rgba(255,230,190,.18)','rgba(255,230,190,0)']);X.rr(10,26,300,204,34,'#140804');X.rrs(11.5,27.5,297,201,33,'rgba(255,200,120,.25)',1);
  X.rr(13,29,294,198,32,X.rg(160,100,10,160,128,200,['#2aa85a','#178040','#0c5a2a','#063418']));
  for(let i=0;i<1400;i++){c.fillStyle=i%2?'rgba(255,255,255,.035)':'rgba(0,0,0,.08)';c.fillRect(13+(i*137)%294,29+(i*71)%198,1,1);}
  X.rrs(24,40,272,176,24,'rgba(255,230,160,.22)',1);X.rrs(27,43,266,170,22,'rgba(255,230,160,.08)',1);c.strokeStyle='rgba(255,230,160,.28)';c.lineWidth=1;c.beginPath();c.arc(160,120,46,0,6.283);c.stroke();c.setLineDash&&c.setLineDash([2,3]);c.beginPath();c.arc(160,120,51,0,6.283);c.stroke();c.setLineDash&&c.setLineDash([]);
  for(const[x,y]of[[58,128],[262,128]]){X.rr(x-22,y-4,44,58,6,'rgba(0,0,0,.18)');X.rrs(x-21.5,y-3.5,43,57,6,'rgba(255,230,160,.18)',1);}
  /* chip stacks */
  for(const[x,y,col]of[[34,206,'#ff4f6d'],[44,210,'#4dabff'],[286,206,'#ffcf3f'],[276,210,'#2fd6c3']]){X.shadow(x,y+3,8,3,.45);for(let k=0;k<4;k++){const yy=y-k*2.2;X.ell(x,yy+1,7,3,X.lt(col,.5));X.ell(x,yy,7,3,col);c.strokeStyle='rgba(255,255,255,.7)';c.setLineDash&&c.setLineDash([1.5,2]);c.lineWidth=1;c.beginPath();c.ellipse(x,yy,5.5,2.2,0,0,6.283);c.stroke();c.setLineDash&&c.setLineDash([]);}}
  X.vg(13,29,294,34,['rgba(0,0,0,.4)','rgba(0,0,0,0)']);X.vg(13,190,294,37,['rgba(0,0,0,0)','rgba(0,0,0,.3)']);X.vignette(.55);});
 const pc_=(x,y,c_,sc,lift)=>{const w=24*sc,h=32*sc,cc=A.c;X.rr(x+2+lift*.5,y+3+lift*.9,w,h,3*sc,'rgba(0,0,0,'+(.35-lift*.01).toFixed(2)+')');
  X.rr(x,y,w,h,3*sc,X.lg(x,y,x+w*.4,y+h,['#ffffff','#fbf6ea','#ece2c8']));X.rrs(x+.5,y+.5,w-1,h-1,3*sc,'rgba(60,50,30,.5)',1);X.rrs(x+2.5,y+2.5,w-5,h-5,2*sc,c_.s<2?'rgba(208,32,64,.22)':'rgba(26,26,36,.2)',1);
  const col=c_.s<2?'#d02040':'#1a1a24';T(RK[c_.r],x+3,y+3,col,sc);
  if(cc.fillText){cc.save();cc.fillStyle=col;cc.textAlign='center';cc.textBaseline='middle';cc.font=Math.round(5*sc)+'px "Segoe UI Symbol","DejaVu Sans",sans-serif';cc.fillText(SUITS[c_.s],x+4.5*sc,y+12*sc);cc.fillText(SUITS[c_.s],x+w-4*sc,y+h-5*sc);
   if(c_.r>=10){X.rr(x+6*sc,y+8*sc,w-12*sc,h-14*sc,2,c_.s<2?'rgba(208,32,64,.1)':'rgba(40,40,80,.1)');X.rrs(x+6*sc,y+8*sc,w-12*sc,h-14*sc,2,col,.8);}
   cc.font=Math.round((c_.r>=10?8:10)*sc)+'px "Segoe UI Symbol","DejaVu Sans",sans-serif';cc.fillText(SUITS[c_.s],x+w/2,y+h/2+2*sc);cc.restore();}
  cc.fillStyle=X.lg(x,y,x+w,y+h*.6,['rgba(255,255,255,.35)','rgba(255,255,255,0)']);cc.fillRect(x+1,y+1,w*.6,h*.4);};
 const back_=(x,y,sc,col)=>{const w=24*sc,h=32*sc,cc=A.c;X.rr(x+1.5,y+2.5,w,h,3*sc,'rgba(0,0,0,.4)');X.rr(x,y,w,h,3*sc,'#f4ecd8');X.rr(x+1.5,y+1.5,w-3,h-3,2.4*sc,X.lg(x,y,x+w,y+h,[X.lt(col,1.2),col,X.lt(col,.45)]));
  cc.save();X.rr(x+3,y+3,w-6,h-6,2*sc,'rgba(0,0,0,0)');cc.clip();cc.strokeStyle='rgba(255,255,255,.18)';cc.lineWidth=.8;cc.beginPath();for(let k=-h;k<w+h;k+=4){cc.moveTo(x+k,y);cc.lineTo(x+k+h,y+h);cc.moveTo(x+k+h,y);cc.lineTo(x+k,y+h);}cc.stroke();cc.restore();
  X.rrs(x+3,y+3,w-6,h-6,2*sc,'rgba(255,255,255,.55)',1);X.gem(x+w/2,y+h/2,8*sc,'#ffcf3f');};
 g.draw=()=>{table();const cc=A.c;const match=pile.length>1&&pile[pile.length-1].r===pile[pile.length-2].r;
  if(lo()){const o=cc.globalCompositeOperation;cc.globalCompositeOperation='lighter';X.ell(160,122,70,58,X.rg(160,110,4,160,122,70,['rgba(255,236,190,.14)','rgba(255,236,190,0)']));cc.globalCompositeOperation=o;}
  if(match&&lo()){const p=.5+.5*Math.sin(A.t*.5);X.glow(160,120,62,'#ffcf3f',.22+.14*p);cc.strokeStyle=X.rgba('#ffcf3f',.4+.4*p);cc.lineWidth=2;cc.beginPath();cc.arc(160,120,48+p*3,0,6.283);cc.stroke();}
  pile.slice(-5).forEach((c_,i,a)=>{const top=i===a.length-1,lift=top&&drop?drop*3:0;pc_(141+c_.ox+i*2,94-lift+c_.rot*8,c_,1.6,lift);});
  if(pile.length){X.rr(136,157,48,11,5,'rgba(0,0,0,.45)');X.ot('PILE '+pile.length,160,160,'#fff3d6',1,'c');}
  [0,1].forEach(i=>{const x=i?262:58,flash=g.wt>0&&msg.startsWith(A.nm(i))?g.wt/30:0;X.glow(x,160,30,PC[i],.16+flash*.3);for(let k=0;k<3;k++)back_(x-14.4-k*.6,146-k*1.4,1.2,i?'#a0205a':'#1a6a8a');X.rr(x-20,187,40,13,6,'rgba(0,0,0,.55)');X.rrs(x-19.5,187.5,39,12,6,X.rgba(PC[i],.7),1);X.ot(A.nm(i),x,190,PC[i],1,'c');});
  cc.fillStyle='rgba(0,0,0,.55)';cc.fillRect(0,0,W,19);A.hud2(sc[0],sc[1]);X.rr(22,38,82,12,6,'rgba(0,0,0,.4)');X.rr(216,38,82,12,6,'rgba(0,0,0,.4)');
  for(let i=0;i<10;i++){const a=i<sc[0],b=i<sc[1];if(a)X.glow(30+i*8,44,6,PC[0],.45);a?X.orb(30+i*8,44,2.8,PC[0],0):X.disc(30+i*8,44,2.4,'rgba(255,255,255,.12)');if(b)X.glow(290-i*8,44,6,PC[1],.45);b?X.orb(290-i*8,44,2.8,PC[1],0):X.disc(290-i*8,44,2.4,'rgba(255,255,255,.12)');}
  if(mt||g.wt){const s=mt>20?1+(mt-20)*.08:1;cc.save();cc.translate(160,206);cc.scale(s,s);cc.translate(-160,-206);const w=msg.length*8+20;X.rr(160-w/2,200,w,20,6,'rgba(8,6,24,.75)');X.rrs(160.5-w/2,200.5,w-1,19,6,X.rgba(col,.8),1);X.ot(msg,160,204,col,2,'c');cc.restore();}fx.draw();};
 return g;}});

A.add({id:'war',name:'CARD WAR',cat:'CARDS',vs:1,tags:'war card game battle hand',how:'YOU SEE BOTH HANDS. LEFT/RIGHT PICK, A PLAYS. HIGHER CARD TAKES ALL. TIES = WAR.',make(){
 // war with a choice: both players hold their top 3 cards face up and play one at the same time, so you read the rival's hand
 const g={over:null,score:0},fx=X.fx();let d=dk(),hands=[d.slice(0,26),d.slice(26)],table=[],cur=null,t=0,flips=0,msg='CHOOSE A CARD',ft=0,mc='#ffcf3f',lw=-1,sel=[1,1],lock=[-1,-1],show=0,war=0;
 const V=c=>(c.r+12)%13,hand=p=>hands[p].slice(0,3);
 const cpuPick=()=>{const my=hand(1),op=hand(0);if(Math.random()<A.ai){const top=Math.max(...op.map(V));let best=-1;my.forEach((c,i)=>{if(V(c)>top&&(best<0||V(c)<V(my[best])))best=i;});if(best>=0)return best;
   const mid=op.map(V).sort((x,y)=>x-y)[Math.floor(op.length/2)];my.forEach((c,i)=>{if(V(c)>mid&&(best<0||V(c)<V(my[best])))best=i;});if(best>=0&&Math.random()<.6)return best;let lo=0;my.forEach((c,i)=>{if(V(c)<V(my[lo]))lo=i;});return lo;}return ri(my.length);};
 const end=()=>{const n=[hands[0].length+(table.length/2|0),hands[1].length+(table.length/2|0)];g.score=hands[0].length;g.over=n[0]===n[1]?'DRAW!':A.win(n[0]>n[1]?0:1);};
 const play=()=>{const a=hands[0].splice(Math.min(lock[0],hands[0].length-1),1)[0],b=hands[1].splice(Math.min(lock[1],hands[1].length-1),1)[0];table.push(a,b);cur=[a,b];ft=10;show=60;flips++;lock=[-1,-1];
  const va=V(a),vb=V(b);if(va===vb){lw=-1;war++;msg='WAR! 2 CARDS EACH DOWN';mc='#ff4f6d';fx.ring(181,102,'#ff4f6d',70,18);fx.spark(181,102,'#ffcf3f',16,3);S('boom');A.shake=5;fx.flash('#ff4f6d',8);for(let i=0;i<2;i++)for(let k=0;k<2&&hands[i].length>1;k++)table.push(hands[i].splice(3<hands[i].length?3:hands[i].length-1,1)[0]);}
  else{const w=va>vb?0:1;lw=w;war=0;const gain=table.length;if(gain>2){A.fx.push({txt:'+'+gain+' CARDS',x:w?262:58,y:120,vx:0,vy:-.4,t:44,c:PC[w],g:0,pop:1});A.shake=4;}fx.ring(w?229:133,102,PC[w],34,14);hands[w].push(...table);table=[];msg=A.nm(w)+' TAKES '+gain;mc=PC[w];S(w?'lose':'coin');fx.spark(w?218:122,102,PC[w],10,2.2);}};
 g._s=()=>({hands:hands.map(h=>h.length),sel,lock,flips,show,h0:hand(0).map(V),h1:hand(1).map(V)});
 g.update=()=>{t++;if(ft)ft--;
  if(show){show--;if(!show){if(!hands[0].length||!hands[1].length||(flips>=26&&!table.length))end();else msg='CHOOSE A CARD';}return;}
  for(let p=0;p<2;p++){if(lock[p]>=0)continue;if(A.cpu&&p===1){if(lock[0]>=0)lock[1]=cpuPick();continue;}const h=A.hit(p),n=Math.min(3,hands[p].length);if(h.l)sel[p]=(sel[p]+n-1)%n,S('blip');if(h.r)sel[p]=(sel[p]+1)%n,S('blip');sel[p]=Math.min(sel[p],n-1);if(h.a){lock[p]=sel[p];S('hit');}}
  if(lock[0]>=0&&lock[1]>=0)play();};
 g.draw=()=>{felt('v4_felt');const cc=A.c;[0,1].forEach(p=>{const x=p?262:58,n=Math.min(8,Math.ceil(hands[p].length/4));X.glow(x,128,30,PC[p],.12);for(let i=0;i<n;i++)card(x-13.2+(p?i:-i)*.8,112-i*1.5,null,1.1,true);X.ot(hands[p].length+'',x,150,'#fff3d6',1,'c');});
  if(cur&&show){[0,1].forEach(k=>{const cx=k?229:133;if(ft>5){const s=Math.max(.05,(ft-5)/5);cc.save();cc.translate(cx,92);cc.scale(s,1);card(-21.6,-28.8,null,1.8,true);cc.restore();}else{if(lw===k)X.glow(cx,92,44,PC[k],.35+.15*Math.sin(A.t*.3));card(cx-21.6,92-28.8,cur[k],1.8);if(lw===1-k)X.rr(cx-21.6,92-28.8,43.2,57.6,5,'rgba(0,0,0,.28)');}});}
  if(table.length)for(let i=0;i<Math.min(6,table.length);i++)card(150.4+i*1.5,120-i*2,null,.8,true);
  [0,1].forEach(p=>{const hd=hand(p),bx=p?232:8;hd.forEach((c,i)=>{const x=bx+i*27,up=(!show&&(lock[p]===i||(lock[p]<0&&sel[p]===i&&!(A.cpu&&p===1))))?6:0,y=200-up;
    if(A.two&&lock[p]>=0&&lock[1-p]<0){card(x,y,null,.9,true);return;}card(x,y,c,.9);if(up)X.rrs(x-1,y-1,23.6,30.8,3,lock[p]===i?'#ffffff':PC[p],1.4);});
   if(lock[p]>=0&&!show)T('READY',bx+38,192,PC[p],1,'c');});
  cc.fillStyle='rgba(0,0,0,.45)';cc.fillRect(0,0,W,19);X.ot(A.nm(0)+' '+hands[0].length,8,5,PC[0],2);X.ot(hands[1].length+' '+A.nm(1),W-8,5,PC[1],2,'r');const tot=Math.max(1,hands[0].length+hands[1].length),f=hands[0].length/tot;X.rr(60,26,200,7,3.5,'rgba(0,0,0,.45)');X.rr(61,27,198*f,5,2.5,X.lg(0,27,0,32,['#9ffff0',PC[0]]));X.rr(61+198*f,27,198*(1-f),5,2.5,X.lg(0,27,0,32,['#ffc0e0',PC[1]]));X.disc(61+198*f,29.5,3.2,'#ffffff');
  const ms=ft>5?1+(ft-5)*.08:1;cc.save();cc.translate(160,166);cc.scale(ms,ms);cc.translate(-160,-166);X.ot(msg,160,166,mc,1,'c');cc.restore();X.ot('PLAY '+flips+'/26',160,178,'#fff3d6',1,'c');fx.draw();};
 return g;}});

A.add({id:'raceduel',name:'RACE DUEL',cat:'VERSUS',vs:1,how:'TOP-DOWN RACE. UP GAS, LEFT/RIGHT STEER. FIRST TO 3 LAPS.',make(){
 const g={over:null,score:0},TR=[[60,60],[260,60],[280,120],[260,180],[60,180],[40,120]],fx=X.fx();let c=[{x:60,y:170,a:0,v:0,lap:0,cp:0},{x:60,y:190,a:0,v:0,lap:0,cp:0}],skid=[];
 const onTrack=(x,y)=>{for(let i=0;i<TR.length;i++){const a=TR[i],b=TR[(i+1)%TR.length],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=cl(((x-a[0])*dx+(y-a[1])*dy)/l,0,1);if(Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)<24)return true;}return false;};
 g.update=()=>{if(A.cpu){const q=c[1],tg=TR[(q.cp+1)%TR.length];const want=Math.atan2(tg[1]-q.y,tg[0]-q.x);let da=want-q.a;while(da>3.14)da-=6.28;while(da<-3.14)da+=6.28;A.bot({l:da<-.08,r:da>.08,u:Math.abs(da)<1||Math.random()<.5});}
  for(let i=0;i<2;i++){const q=c[i],k=A.in(i);q.a+=ax(k)*.06*Math.min(1,q.v/1.5);const on=onTrack(q.x,q.y),mx=(i&&A.cpu?2.2+A.ai*.8:3)*(on?1:.45);q.v=cl(q.v+(k.u?.08:k.d?-.1:-.02),0,mx);q.x+=Math.cos(q.a)*q.v;q.y+=Math.sin(q.a)*q.v;q.x=cl(q.x,5,315);q.y=cl(q.y,25,235);if(!on&&q.v>1&&A.t%4===i*2)fx.debris(q.x,q.y,'#8a6a3a',2,1);if(ax(k)&&q.v>2&&A.t%3===0){skid.push({x:q.x,y:q.y,t:90});if(skid.length>80)skid.shift();}
   const nx=TR[(q.cp+1)%TR.length];if(Math.hypot(q.x-nx[0],q.y-nx[1])<30){q.cp=(q.cp+1)%TR.length;if(q.cp===0){q.lap++;S('coin');A.burst(q.x,q.y,i?K.p:K.c,10);fx.ring(q.x,q.y,PC[i],20,14);if(q.lap>=3){g.over=A.win(i);return;}}}}
  skid.forEach(s=>s.t--);skid=skid.filter(s=>s.t>0);const dx=c[1].x-c[0].x,dy=c[1].y-c[0].y,d=Math.hypot(dx,dy);if(d<10&&d>0){c[0].x-=dx/d*2;c[0].y-=dy/d*2;c[1].x+=dx/d*2;c[1].y+=dy/d*2;c[0].v*=.8;c[1].v*=.8;S('hit');fx.spark((c[0].x+c[1].x)/2,(c[0].y+c[1].y)/2,'#ffcf3f',6,2);A.shake=2;}};
 const kart=(x,y,a,col,v,i)=>{const cc=A.c;X.ell(x+2,y+3,11,7,'rgba(0,0,0,.35)',a);cc.save();cc.translate(x,y);cc.rotate(a);
  if(v>1.2&&lo()){for(let k=0;k<3;k++){cc.globalAlpha=.12*(3-k)*Math.min(1,v/3);X.disc(-11-k*4-rnd(2),(k%2?2:-2)+rnd(2)-1,1.8+k,'#d8d8e0');}cc.globalAlpha=1;}
  for(const[wx,wy]of[[-7,-8],[3,-8],[-7,5],[3,5]]){X.rr(wx,wy,5,3,1.2,'#141418');cc.fillStyle='rgba(255,255,255,.18)';cc.fillRect(wx+1,wy+.5,3,.7);}
  X.rr(-10,-4,3,8,1,X.lt(col,.5));X.rr(-9,-6,17,12,4,X.lg(0,-6,0,6,[X.lt(col,1.6),col,X.lt(col,.5)]));cc.fillStyle='rgba(255,255,255,.35)';cc.fillRect(-6,-5,11,1.2);
  X.rr(5,-3,4,6,1.5,X.lt(col,.7));X.rr(-1,-5,1.6,10,.6,'rgba(255,255,255,.7)');X.orb(-3,0,3,i?'#ffcf3f':'#ffffff');X.rr(-1.6,-1.6,2,3.2,.8,'#1a2a4a');
  X.disc(9,-3,1,'#fff6b0');X.disc(9,3,1,'#fff6b0');cc.restore();if(lo()&&v>.5){X.glow(x+Math.cos(a)*11,y+Math.sin(a)*11,6,'#fff6b0',.25);}};
 const scene=()=>X.cache('v4_race3',()=>{const cc=A.c;X.turf(0,0,W,H,'#3a8a36','#43963e',12);
  for(let i=0;i<1600;i++){cc.fillStyle=i%3?'rgba(0,40,0,.14)':'rgba(200,255,150,.08)';cc.fillRect((i*137)%W,(i*71+i*i%13)%H,1,1+(i%2));}
  const path=()=>{cc.beginPath();TR.forEach((p,i)=>i?cc.lineTo(p[0],p[1]):cc.moveTo(p[0],p[1]));cc.closePath();};cc.lineJoin='round';cc.lineCap='round';
  cc.save();cc.translate(3,5);cc.strokeStyle='rgba(0,0,0,.28)';cc.lineWidth=58;path();cc.stroke();cc.restore();
  cc.strokeStyle='#f4f4f4';cc.lineWidth=55;path();cc.stroke();cc.lineCap='butt';cc.setLineDash&&cc.setLineDash([7,7]);cc.strokeStyle='#e8343c';cc.stroke();cc.setLineDash&&cc.setLineDash([]);cc.lineCap='round';
  cc.strokeStyle='#2a2a32';cc.lineWidth=47;path();cc.stroke();cc.strokeStyle=X.lg(0,40,0,200,['#5a5a68','#44444f','#383842']);cc.lineWidth=45;path();cc.stroke();
  for(let i=0;i<2600;i++){const x=(i*173)%W,y=(i*97+((i*i)%17))%H;if(!onTrack(x,y))continue;cc.fillStyle=i%2?'rgba(255,255,255,.07)':'rgba(0,0,0,.14)';cc.fillRect(x,y,1,1);}
  cc.strokeStyle='rgba(0,0,0,.14)';cc.lineWidth=12;path();cc.stroke();cc.strokeStyle='rgba(255,255,255,.55)';cc.lineWidth=1;cc.setLineDash&&cc.setLineDash([6,6]);path();cc.stroke();cc.setLineDash&&cc.setLineDash([]);
  /* infield: mowed stripes, pit building, flower beds */
  cc.save();cc.beginPath();cc.rect(86,86,148,68);cc.clip();for(let k=-80;k<240;k+=14){cc.fillStyle='rgba(255,255,255,.05)';cc.beginPath();cc.moveTo(86+k,86);cc.lineTo(93+k,86);cc.lineTo(93+k-68,154);cc.lineTo(86+k-68,154);cc.fill();}cc.restore();
  X.shadow(162,128,36,5,.35);X.block(126,104,72,22,'#d8d8e8',3);X.rr(126,100,72,6,2,X.lg(0,100,0,106,['#ff6a6a','#c8283a']));for(let k=0;k<6;k++){X.rr(131+k*11,110,8,10,1,X.lg(0,110,0,120,['#9ad8ff','#2a6ab8']));cc.fillStyle='rgba(255,255,255,.45)';cc.fillRect(132+k*11,111,2,4);}
  X.rr(150,92,24,9,2,'#1a1a28');X.ot('VS',162,94,'#ffcf3f',1,'c');
  for(const[fx_,fy_]of[[104,140],[220,140],[104,98],[220,98]]){X.shadow(fx_+1,fy_+5,7,2.5,.35);for(let k=0;k<5;k++)X.orb(fx_-4+k*2,fy_+((k%2)*2),2,['#ff4f6d','#ffcf3f','#ff4f9a','#ffffff','#ff9838'][k],0);}
  /* trees + tyre stacks outside */
  for(const[tx,ty,r]of[[12,30,9],[300,26,10],[6,206,8],[312,214,9],[160,22,0],[18,120,0]]){if(!r)continue;X.shadow(tx+4,ty+8,r,r*.45,.4);X.disc(tx,ty,r,X.rg(tx-r*.3,ty-r*.4,1,tx,ty,r,['#7ad06a','#3a8a34','#1a4a1a']));X.disc(tx-r*.3,ty-r*.35,r*.45,'rgba(180,255,140,.18)');}
  for(const[tx,ty]of[[96,28],[110,28],[124,28],[196,28],[210,28],[224,28],[296,120],[296,132],[22,140],[22,100]])for(let k=0;k<1;k++){X.shadow(tx+1,ty+3,5,2,.4);X.disc(tx,ty,4.6,'#1a1a1e');X.disc(tx,ty,2.4,'#3a3a40');X.disc(tx-1,ty-1,1,'rgba(255,255,255,.25)');}
  /* grandstand */
  X.rr(84,212,152,28,3,X.lg(0,212,0,240,['#5a5a6a','#2a2a34']));for(let r_=0;r_<3;r_++)for(let k=0;k<36;k++){const cx=88+k*4.1+(r_%2)*2,cy=218+r_*6;X.disc(cx,cy,1.6,['#ff4f6d','#ffcf3f','#4dabff','#fff3d6','#2fd6c3','#ff4f9a'][(k*7+r_*3)%6]);X.disc(cx,cy-2,1.1,['#f1c7a3','#c68a5e','#e0a57c'][(k+r_)%3]);}
  X.vg(84,212,152,4,['rgba(255,255,255,.25)','rgba(255,255,255,0)']);
  for(let i=0;i<12;i++)for(let j=0;j<2;j++){cc.fillStyle=(i+j)%2?'#111':'#fff';cc.fillRect(48+j*4,158+i*4,4,4);}cc.lineCap='butt';
  X.rr(40,152,3,60,1,'#8a8a9a');X.rr(64,152,3,60,1,'#8a8a9a');X.vignette(.35);});
 g.draw=()=>{scene();const cc=A.c;skid.forEach(s=>{cc.globalAlpha=s.t/150;X.disc(s.x,s.y,1.5,'#18181c');});cc.globalAlpha=1;
  X.rr(38,150,32,7,2,X.lg(0,150,0,157,['#3a3a4a','#1a1a24']));for(let k=0;k<3;k++){const on=A.t%60>k*15;X.disc(46+k*8,153.5,2,on?'#3dff8b':'#2a3a2a');if(on&&lo())X.glow(46+k*8,153.5,5,'#3dff8b',.4);}
  c.forEach((q,i)=>{if(lo())X.glow(q.x,q.y,16,PC[i],.14);kart(q.x,q.y,q.a,PC[i],q.v,i);});fx.draw();X.bar('','','');
  for(let i=0;i<2;i++){const lp=Math.min(3,c[i].lap+1);X.ot(A.nm(i)+' LAP '+lp+'/3',i?W-6:6,5,PC[i],1,i?'r':undefined);for(let k=0;k<3;k++){const x=i?W-80-k*7:76+k*7;X.disc(x,8,2.3,k<c[i].lap?PC[i]:'rgba(255,255,255,.18)');}}};
 return g;}});

A.add({id:'triplepong',name:'TRIPLE PONG',cat:'VERSUS',vs:1,how:'THREE BALLS AT ONCE. UP/DOWN MOVE. HIT THE STAR FOR A BIG PADDLE. FIRST TO 11.',make(){
 const g={over:null,score:0},fx=X.fx(),BC=['#fff3d6','#ffcf3f','#ff9838'];let ph=[40,40],big=[0,0],star=null,stT=300,p=[100,100],balls=[],sc=[0,0],hit=[0,0],pt=[[],[]],gf=[0,0],scp=[0,0];const nb=d=>({x:160,y:60+rnd(120),vx:d*(2+rnd(1)),vy:rnd(2)-1,tr:[]});for(let i=0;i<3;i++)balls.push(nb(i%2?1:-1));
 g.update=()=>{hit=hit.map(v=>v?v-1:0);for(let i=0;i<2;i++){if(big[i]>0)big[i]--;ph[i]+=((big[i]?58:40)-ph[i])*.15;}if(!star&&--stT<=0)star={x:160,y:50+rnd(140),t:0};if(star)star.t++;gf=gf.map(v=>v?v-1:0);scp=scp.map(v=>v?v-1:0);if(A.cpu){const inc=balls.filter(b=>b.vx>0).sort((a,b)=>b.x-a.x)[0];const ty=inc?inc.y:120,c_=p[1]+ph[1]/2;A.bot({u:c_>ty+4,d:c_<ty-4});}for(let i=0;i<2;i++){p[i]=cl(p[i]+ay(A.in(i))*(i&&A.cpu?1.6+1.6*A.ai:3.4),24,H-4-ph[i]);pt[i].unshift(p[i]);if(pt[i].length>6)pt[i].pop();}
  for(const b of balls){b.tr.unshift([b.x,b.y]);if(b.tr.length>9)b.tr.pop();b.x+=b.vx;b.y+=b.vy;if(b.y<22||b.y>H-4){b.vy*=-1;b.y=cl(b.y,22,H-4);fx.spark(b.x,b.y,'#c8b8ff',3,1.3);}for(let i=0;i<2;i++){const px=i?304:16;if((i?b.vx>0:b.vx<0)&&Math.abs(b.x-px)<5&&b.y>p[i]-3&&b.y<p[i]+ph[i]+3){b.lh=i;b.vx=cl(-b.vx*1.05,-6,6);b.vy=(b.y-p[i]-ph[i]/2)/6*(40/ph[i]);S('hit');hit[i]=8;fx.spark(b.x,b.y,PC[i],9,2.4);fx.ring(b.x,b.y,PC[i],13,10);if(Math.abs(b.vx)>4.8)A.shake=2;}}if(star&&b.lh!==undefined&&Math.hypot(b.x-star.x,b.y-star.y)<9){big[b.lh]=420;S('coin');fx.ring(star.x,star.y,PC[b.lh],30,14);fx.pop(star.x,star.y-14,'BIG PADDLE',PC[b.lh]);star=null;stT=480+ri(240);}if(b.x<-5||b.x>W+5){const w=b.x<0?1:0,s=b.x<0?0:1;sc[w]++;S('score');fx.ring(s?W:0,b.y,PC[w],40,16);fx.flash(PC[w],4);fx.spark(s?W-2:2,cl(b.y,24,H-6),PC[w],16,3.2);fx.pop(s?286:34,cl(b.y-8,34,H-20),'+1',PC[w]);gf[s]=24;scp[w]=22;A.shake=5;Object.assign(b,nb(w?-1:1));if(sc[w]>=11){g.over=A.win(w);return;}}}};
 g.draw=()=>{X.cache('v4_tpong2',()=>{X.sky(['#04020c','#100628','#04020c']);X.stars(90,11,0,0,H,.75);X.glow(66,70,120,'#6a2cff',.24);X.glow(262,192,130,'#ff2f8a',.17);X.glow(160,130,70,'#2fd6c3',.07);const cc=A.c;
   X.rr(3,21,W-6,H-22,4,'rgba(16,8,44,.5)');cc.strokeStyle='rgba(150,120,255,.08)';cc.lineWidth=1;cc.beginPath();for(let y=34;y<H;y+=16){cc.moveTo(4,y);cc.lineTo(W-4,y);}for(let i=0;i<=16;i++){const x=4+i*(W-8)/16;cc.moveTo(x,22);cc.lineTo(160+(x-160)*1.3,H);}cc.stroke();
   X.hg(0,21,40,H-21,[X.rgba(PC[0],.26),X.rgba(PC[0],0)]);X.hg(W-40,21,40,H-21,[X.rgba(PC[1],0),X.rgba(PC[1],.26)]);
   [20,H-1].forEach(y=>{X.vg(0,y-3,W,7,['rgba(170,130,255,0)','rgba(170,130,255,.45)','rgba(170,130,255,0)']);cc.fillStyle='#ece4ff';cc.fillRect(0,y,W,1);});
   A.ring(160,130,36,'rgba(190,170,255,.2)');A.ring(160,130,24,'rgba(190,170,255,.12)');X.disc(160,130,24,'rgba(150,120,255,.05)');
   [[6,24,1,1],[W-6,24,-1,1],[6,H-4,1,-1],[W-6,H-4,-1,-1]].forEach(q=>{cc.fillStyle='rgba(220,210,255,.5)';cc.fillRect(q[0]-(q[2]<0?10:0),q[1]-(q[3]<0?1:0),10,1);cc.fillRect(q[0]-(q[2]<0?1:0),q[1]-(q[3]<0?10:0),1,10);});X.vignette(.4);});
  const cc=A.c,o=cc.globalCompositeOperation;for(let y=22;y<H;y+=8){cc.fillStyle='rgba(190,175,255,'+(.22+.2*Math.sin(A.t*.12+y*.15)).toFixed(2)+')';cc.fillRect(159,y,2,5);}if(lo()){const py=22+(A.t*2.2)%(H-22);X.glow(160,py,12,'#b8a8ff',.4);X.glow(160,H+22-py,12,'#b8a8ff',.3);}
  gf.forEach((v,s)=>{if(v>0){const col=PC[1-s],a=v/24;X.hg(s?W-56:0,20,56,H-20,s?[X.rgba(col,0),X.rgba(col,a*.55)]:[X.rgba(col,a*.55),X.rgba(col,0)]);cc.fillStyle=X.rgba('#ffffff',a);cc.fillRect(s?W-2:0,20,2,H-20);}});
  scp.forEach((v,i)=>{if(v>0&&lo())X.glow(i?W-34:34,9,30,PC[i],v/22*.7);});
  cc.globalCompositeOperation='lighter';balls.forEach((b,i)=>{let q0=[b.x,b.y];b.tr.forEach((q,k)=>{cc.globalAlpha=.6*(1-k/9);X.stroke([q0,q],BC[i],Math.max(.5,5.5-k*.6));q0=q;});});cc.globalAlpha=1;cc.globalCompositeOperation=o||'source-over';
  balls.forEach((b,i)=>{if(lo())X.glow(b.x,b.y,11,BC[i],.55);X.orb(b.x,b.y,3.4,BC[i]);});
  for(let i=0;i<2;i++){const x=i?304:12,col=PC[i],h=hit[i];const L=ph[i];pt[i].forEach((y,k)=>{if(k&&Math.abs(y-p[i])>1.5){cc.globalAlpha=.22*(1-k/6);X.rr(x,y,4,L,2,col);}});cc.globalAlpha=1;
   if(lo())X.glow(x+2,p[i]+L/2,26+h+(L-40)*.5,col,.32+h*.05);X.rr(x-1-h*.2,p[i]-h*.2,6+h*.4,L+h*.4,3,X.rgba(col,.35));X.rr(x,p[i],4,L,2,X.lg(x,0,x+4,0,[X.lt(col,1.6),col,X.lt(col,.65)]));cc.fillStyle=h?'#ffffff':'rgba(255,255,255,.75)';cc.fillRect(x+1.5,p[i]+4,1,L-8);X.orb(x+2,p[i],2.3,'#cfc8e8');X.orb(x+2,p[i]+L,2.3,'#cfc8e8');}
  if(star){const a=Math.min(1,star.t/20),r=6+Math.sin(A.t*.2);cc.globalAlpha=a;if(lo())X.glow(star.x,star.y,20,'#ffcf3f',.5);const pts=[];for(let k=0;k<10;k++){const an=k*Math.PI/5+A.t*.03,rr=k%2?r*.45:r;pts.push([star.x+Math.cos(an)*rr,star.y+Math.sin(an)*rr]);}X.poly(pts,'#ffe070');cc.globalAlpha=1;}
  fx.draw();X.bar();A.hud2(sc[0],sc[1]);if(Math.max(sc[0],sc[1])===10&&(A.t>>4)%2)X.ot('MATCH POINT',160,H-14,K.y,1,'c');};
 return g;}});

A.add({id:'ctf',name:'CAPTURE FLAG',cat:'VERSUS',vs:1,how:'GRAB THEIR FLAG, BRING IT HOME. RUN INTO A CARRIER ON YOUR SIDE TO TAG. FIRST TO 3.',make(){
 const g={over:null,score:0},fx=X.fx();let p,flags,sc=[0,0],wait=40,msg='',mc=K.y;const home=[[30,120],[290,120]];const reset=()=>{p=[{x:40,y:120,has:false,f:1},{x:280,y:120,has:false,f:-1}];flags=[{x:30,y:120,held:-1},{x:290,y:120,held:-1}];wait=40;};reset();
 g.update=()=>{if(wait>0){wait--;return;}if(A.cpu){const q=p[1],o=p[0];let tx,ty;if(q.has){[tx,ty]=home[1];}else if(o.has&&o.x>160){tx=o.x;ty=o.y;}else{tx=flags[0].x;ty=flags[0].y;}A.bot({l:q.x>tx+3,r:q.x<tx-3,u:q.y>ty+3,d:q.y<ty-3});}
  for(let i=0;i<2;i++){const q=p[i],k=A.in(i),sp=(i&&A.cpu?1.3+1*A.ai:2.2)*(q.has?.8:1);q.moving=!!(ax(k)||ay(k));if(ax(k))q.f=ax(k);q.x=cl(q.x+ax(k)*sp,10,310);q.y=cl(q.y+ay(k)*sp,30,230);const ef=flags[1-i];if(!q.has&&ef.held<0&&Math.hypot(q.x-ef.x,q.y-ef.y)<10){q.has=true;ef.held=i;S('coin');fx.spark(q.x,q.y-10,PC[1-i],8,2);}if(q.has){ef.x=q.x;ef.y=q.y-10;if(Math.hypot(q.x-home[i][0],q.y-home[i][1])<16){sc[i]++;S('score');A.confetti();fx.ring(home[i][0],home[i][1],PC[i],40,18);fx.flash(PC[i],8);msg=A.nm(i)+' CAPTURES!';mc=PC[i];A.shake=5;if(sc[i]>=3){g.over=A.win(i);return;}reset();wait=70;return;}}}
  const[a,b]=p;if(Math.hypot(a.x-b.x,a.y-b.y)<12){const side=a.x<160?0:1;const carrier=side===0?b:a,def=carrier===a?b:a;if(carrier.has&&def.moving){const ci=p.indexOf(carrier);carrier.has=false;flags[1-ci].held=-1;flags[1-ci].x=home[1-ci][0];flags[1-ci].y=home[1-ci][1];fx.ring(carrier.x,carrier.y,'#ffffff',20,14);fx.spark(carrier.x,carrier.y,'#ffcf3f',10,2.5);A.shake=4;fx.pop(carrier.x,carrier.y-22,'TAGGED!',PC[1-ci]);carrier.x=home[ci][0]+(ci?-10:10);carrier.y=120;S('boom');A.burst(a.x,a.y,K.w,14);}}};
 g.draw=()=>{X.cache('v4_ctf2',()=>{X.turf(0,17,W,H,'#3f8a3a','#47963f',16,true);const cc=A.c;cc.fillStyle=X.lg(0,0,W,0,['rgba(47,214,195,.16)','rgba(47,214,195,0)','rgba(255,79,154,0)','rgba(255,79,154,.16)']);cc.fillRect(0,17,W,H);cc.fillStyle=X.lg(0,17,0,H,['rgba(255,255,220,.1)','rgba(0,0,0,0)','rgba(0,0,0,.18)']);cc.fillRect(0,17,W,H);for(let i=0;i<260;i++){cc.fillStyle=i%2?'rgba(20,60,20,.35)':'rgba(140,200,90,.25)';cc.fillRect((i*97)%W,18+(i*61)%220,1,2);}
   X.ell(160,130,46,12,'rgba(120,90,50,.18)');X.rr(158,17,4,H,0,'rgba(255,255,255,.85)');cc.strokeStyle='rgba(255,255,255,.55)';cc.lineWidth=1.2;cc.beginPath();cc.arc(160,130,30,0,6.283);cc.stroke();X.disc(160,130,2.5,'#ffffff');
   for(const[hx,col,ex]of[[30,PC[0],0],[290,PC[1],W-10]]){X.disc(hx,122,24,'rgba(110,80,40,.35)');X.disc(hx,120,20,X.rg(hx-5,115,2,hx,120,20,['#a8a8b0','#6a6a74','#3a3a44']));X.disc(hx,120,15,X.rgba(col,.35));cc.strokeStyle=col;cc.lineWidth=2;cc.beginPath();cc.arc(hx,120,16,0,6.283);cc.stroke();cc.strokeStyle='rgba(255,255,255,.4)';cc.lineWidth=1;cc.beginPath();cc.arc(hx,120,19.5,0,6.283);cc.stroke();X.vg(ex,17,10,H,[X.lt(col,.55),X.lt(col,.3)]);for(let y=22;y<H;y+=10)X.rr(ex+1,y,8,8,1,X.lt(col,.7));}
   for(let x=10;x<310;x+=6){X.rr(x,18,4,5,1,'#7a5a30');X.rr(x,234,4,6,1,'#7a5a30');}cc.fillStyle='#5a3a1a';cc.fillRect(10,20,300,1);cc.fillRect(10,236,300,1);
   for(let i=0;i<6;i++){const tx=[80,240,100,220,60,260][i],ty=[50,50,210,210,170,80][i];X.shadow(tx+4,ty+8,10,4,.35);X.disc(tx,ty,9,'#245a24');X.disc(tx-3,ty-1,6,'#2f7a2f');X.disc(tx+3,ty-3,5.5,'#3a8a34');X.disc(tx-1,ty-4,4,'#5aaa44');X.disc(tx-2,ty-5,1.6,'rgba(255,255,255,.25)');}X.vignette(.35);});
  const cc=A.c;flags.forEach((f,i)=>{const w=Math.sin(A.t*.2+i)*1.6,w2=Math.sin(A.t*.2+i+1.2)*1.6;if(f.held<0&&lo())X.glow(f.x+6,f.y-9,14,PC[i],.4);if(f.held<0)X.shadow(f.x+1,f.y+4,4,1.5,.4);X.stroke([[f.x,f.y+4],[f.x,f.y-14]],'#f0f0f8',1.6);X.disc(f.x,f.y-14.5,1.4,'#ffcf3f');X.poly([[f.x+.8,f.y-14],[f.x+7,f.y-13+w2],[f.x+14,f.y-11+w],[f.x+7,f.y-8+w2],[f.x+.8,f.y-7]],X.lg(f.x,0,f.x+14,0,[X.lt(PC[i],1.3),PC[i],X.lt(PC[i],.7)]));});
  p.forEach((q,i)=>{if(q.has){if(lo())X.glow(q.x,q.y-6,18,PC[1-i],.4);if(A.t%3===0)fx.spark(q.x,q.y,PC[1-i],1,.8);const hx=home[i][0],a=Math.atan2(home[i][1]-q.y,hx-q.x),ax_=q.x+Math.cos(a)*18,ay_=q.y-4+Math.sin(a)*18;X.poly([[ax_+Math.cos(a)*5,ay_+Math.sin(a)*5],[ax_+Math.cos(a+2.3)*4,ay_+Math.sin(a+2.3)*4],[ax_+Math.cos(a-2.3)*4,ay_+Math.sin(a-2.3)*4]],PC[i]);}X.shadow(q.x,q.y+8,6,2,.4);A.person(q.x,q.y+8,{c:PC[i],pants:'#2a2a3a',s:.8,id:i+2,st:q.moving?A.t*.4:0,d:q.f,arm2:q.has?-2.6:undefined});});
  fx.draw();X.bar('','','FIRST TO 3');A.hud2(sc[0],sc[1]);for(let k=0;k<3;k++){X.disc(54+k*8,9,2.6,k<sc[0]?PC[0]:'rgba(255,255,255,.18)');X.disc(266-k*8,9,2.6,k<sc[1]?PC[1]:'rgba(255,255,255,.18)');}if(wait>0){if(msg&&wait>25){X.panel(88,96,144,28,mc);X.ot(msg,160,103,mc,2,'c');}else{X.panel(96,96,128,18,K.y);X.ot('CAPTURE THE FLAG',160,101,'#fff3d6',1,'c');}}};
 return g;}});
})();
