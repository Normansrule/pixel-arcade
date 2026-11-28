(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx,E=A.emoji;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});const hi=()=>A.gfx==='high',lo=()=>A.gfx!=='off';
const human=p=>A.two?p:0;const mv=(h,c,w,hh)=>{if(h.l)c.x=(c.x+w-1)%w;if(h.r)c.x=(c.x+1)%w;if(h.u)c.y=(c.y+hh-1)%hh;if(h.d)c.y=(c.y+1)%hh;if(h.l||h.r||h.u||h.d)S('blip');};
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const PC=['#2fd6c3','#ff4f9a'];
const felt=(key,col)=>X.cache(key,()=>{X.vg(0,0,W,H,[X.lt(col,1.25),col,X.lt(col,.7)]);const c=A.c;for(let i=0;i<500;i++){c.fillStyle=i%2?'rgba(255,255,255,.035)':'rgba(0,0,0,.05)';c.fillRect((i*137)%W,(i*71)%H,1,1);}X.vignette(.55);});

/* ---- CHESS ---- */
const GL={K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'},VAL={p:1,n:3,b:3.2,r:5,q:9,k:0};
A.add({id:'chess',name:'CHESS',cat:'BOARD',vs:1,how:'A PICKS A PIECE, A AGAIN MOVES IT (GREEN DOTS SHOW LEGAL MOVES). WHITE MOVES FIRST.',make(){
 const g={over:null,score:0},fx=X.fx();let b='rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'.split(''),turn=0,c={x:4,y:6},sel=-1,legal=[],think=0,last=null,msg='',anim=null,caps=[[],[]];
 const white=p=>p!=='.'&&p===p.toUpperCase(),own=(p,s)=>p!=='.'&&(s===0?white(p):!white(p));
 const gen=(bd,s,caps)=>{const out=[];for(let i=0;i<64;i++){const p=bd[i];if(!own(p,s))continue;const x=i%8,y=i>>3,t=p.toLowerCase();const add=(nx,ny)=>{if(nx<0||ny<0||nx>7||ny>7)return false;const j=ny*8+nx;if(own(bd[j],s))return false;out.push([i,j]);return bd[j]==='.';};
  if(t==='p'){const d=s===0?-1:1,ny=y+d;if(ny>=0&&ny<8&&bd[ny*8+x]==='.'){out.push([i,ny*8+x]);const sy=s===0?6:1;if(y===sy&&bd[(y+2*d)*8+x]==='.')out.push([i,(y+2*d)*8+x]);}for(const dx of[-1,1]){const nx=x+dx;if(nx>=0&&nx<8&&ny>=0&&ny<8&&bd[ny*8+nx]!=='.'&&!own(bd[ny*8+nx],s))out.push([i,ny*8+nx]);}}
  else if(t==='n')[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(d=>add(x+d[0],y+d[1]));else if(t==='k')[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].forEach(d=>add(x+d[0],y+d[1]));
  else{const dirs=t==='r'?[[1,0],[-1,0],[0,1],[0,-1]]:t==='b'?[[1,1],[1,-1],[-1,1],[-1,-1]]:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];for(const d of dirs){let k=1;while(add(x+d[0]*k,y+d[1]*k))k++;}}}return out;};
 const apply=(bd,m)=>{const n=bd.slice();let p=n[m[0]];if(p==='P'&&m[1]<8)p='Q';if(p==='p'&&m[1]>=56)p='q';n[m[1]]=p;n[m[0]]='.';return n;};
 const inCheck=(bd,s)=>{const k=bd.indexOf(s===0?'K':'k');return gen(bd,1-s).some(m=>m[1]===k);};
 const legalMoves=(bd,s)=>gen(bd,s).filter(m=>!inCheck(apply(bd,m),s));
 const evalB=bd=>{let v=0;for(let i=0;i<64;i++){const p=bd[i];if(p==='.')continue;const t=p.toLowerCase(),x=i%8,y=i>>3,center=(3.5-Math.abs(3.5-x)+3.5-Math.abs(3.5-y))*.04*(t==='n'||t==='p'?1:.4),adv=t==='p'?(white(p)?6-y:y-1)*.05:0;v+=(white(p)?-1:1)*(VAL[t]+center+adv);}return v;};
 const search=(bd,s,d,a,bt)=>{const ms=legalMoves(bd,s);if(!ms.length)return inCheck(bd,s)?(s===1?-999:999):0;if(d===0)return evalB(bd);if(s===1){let v=-1e9;for(const m of ms){v=Math.max(v,search(apply(bd,m),0,d-1,a,bt));a=Math.max(a,v);if(a>=bt)break;}return v;}let v=1e9;for(const m of ms){v=Math.min(v,search(apply(bd,m),1,d-1,a,bt));bt=Math.min(bt,v);if(a>=bt)break;}return v;};
 const curRef=()=>c,CS=27,OX=52,OY=12,cen=i=>[OX+(i%8)*CS+CS/2,OY+(i>>3)*CS+CS/2];
 const doMove=m=>{const cap=b[m[1]];anim={from:m[0],to:m[1],p:b[m[0]],t:0};b=apply(b,m);last=m;if(cap!=='.'){caps[turn].push(cap);const[x,y]=cen(m[1]);fx.spark(x,y,'#ffcf3f',10,2.2);fx.ring(x,y,'#ffffff',18,12);A.shake=2;}turn=1-turn;S(cap!=='.'?'hit':'blip');const ms=legalMoves(b,turn);if(!ms.length){g.over=inCheck(b,turn)?A.win(1-turn):'STALEMATE - DRAW!';S('win');}else{msg=inCheck(b,turn)?'CHECK!':'';if(msg)fx.flash('#ff4f6d',4);}};
 g.update=()=>{if(anim&&++anim.t>=8)anim=null;if(g.over)return;if(A.cpu&&turn===1){if(++think<20)return;think=0;const ms=shuf(legalMoves(b,1));const depth=A.lvl===0?1:2;let best=-1e9,bm=ms[0];for(const m of ms){let v=search(apply(b,m),0,depth-1,-1e9,1e9)+rnd(A.lvl===0?1.5:.08);if(v>best){best=v;bm=m;}}doMove(bm);return;}
  const h=A.hit(human(turn));mv(h,c,8,8);if(h.a){const i=c.y*8+c.x;if(sel>=0&&legal.some(m=>m[1]===i)){doMove([sel,i]);sel=-1;legal=[];return;}if(own(b[i],turn)){sel=i;legal=legalMoves(b,turn).filter(m=>m[0]===i);S('blip');}else{sel=-1;legal=[];}}if(h.b){sel=-1;legal=[];}};
 const piece=(p,x,y,sz,lift)=>{const cc=A.c;if(!cc.fillText)return;const gch=GL[p.toLowerCase()],w=white(p);cc.save();cc.font=sz+'px "Segoe UI Symbol","DejaVu Sans",serif';cc.textAlign='center';cc.textBaseline='middle';cc.fillStyle='rgba(0,0,0,.35)';cc.fillText(gch,x+1.5,y+2+lift*.5);cc.fillStyle=w?'#fff8ea':'#1a1410';cc.strokeStyle=w?'#3a2a1a':'#c8b8a0';cc.lineWidth=1.1;cc.strokeText(gch,x,y-lift);cc.fillText(gch,x,y-lift);cc.restore();};
 g.draw=()=>{const cur=curRef();X.cache('ch_bg',()=>{X.sky(['#3a2414','#2a1a0e','#1a1008']);const c=A.c;c.fillStyle='rgba(255,220,180,.04)';for(let y=0;y<H;y+=6)c.fillRect(0,y,W,2);X.shadow(OX+CS*4,OY+CS*8+8,CS*4.6,8,.5);X.rr(OX-7,OY-7,CS*8+14,CS*8+14,4,X.lg(OX,OY,OX+CS*8,OY+CS*8,['#7a4a28','#4a2a14','#6a3e20']));X.rrs(OX-6.5,OY-6.5,CS*8+13,CS*8+13,4,'rgba(255,220,160,.3)',1);
   for(let i=0;i<64;i++){const x=i%8,y=i>>3,px=OX+x*CS,py=OY+y*CS,d=(x+y)%2;X.vg(px,py,CS,CS,d?['#c08a5a','#a8744a']:['#f6e2c0','#e8cfa4']);}for(let i=0;i<8;i++){T('ABCDEFGH'[i],OX+i*CS+CS/2,OY+CS*8+1.5,'rgba(255,230,190,.55)',1,'c');T(8-i,OX-4,OY+i*CS+CS/2-2,'rgba(255,230,190,.55)',1,'c');}X.panel(272,10,44,60,'#ffcf3f');X.vignette(.45);});
  const c=A.c;if(last){for(const i of last){const px=OX+(i%8)*CS,py=OY+(i>>3)*CS;c.fillStyle='rgba(255,220,60,.32)';c.fillRect(px,py,CS,CS);}}if(sel>=0){const px=OX+(sel%8)*CS,py=OY+(sel>>3)*CS;c.fillStyle='rgba(47,232,208,.45)';c.fillRect(px,py,CS,CS);}
  if(msg){const k=b.indexOf(turn===0?'K':'k');if(k>=0){const[x,y]=cen(k);X.glow(x,y,20,'#ff3040',.6+.2*Math.sin(A.t*.3));}}
  for(let i=0;i<64;i++){const p=b[i];if(p==='.'||(anim&&i===anim.to))continue;const[x,y]=cen(i);piece(p,x,y+1,24,i===sel?2+Math.sin(A.t*.2):0);}
  if(anim){const[x0,y0]=cen(anim.from),[x1,y1]=cen(anim.to),f=anim.t/8,e=f*f*(3-2*f);piece(b[anim.to],x0+(x1-x0)*e,y0+(y1-y0)*e+1,24,Math.sin(f*Math.PI)*5);}
  legal.forEach(m=>{const[x,y]=cen(m[1]);if(b[m[1]]!=='.'){c.strokeStyle='rgba(60,200,80,.85)';c.lineWidth=2;c.beginPath();c.arc(x,y,11,0,6.283);c.stroke();}else X.disc(x,y,3.6,'rgba(40,160,60,.75)');});
  if(!(A.cpu&&turn===1)){const pc=.6+.4*Math.sin(A.t*.2);X.rrs(OX+cur.x*CS+.5,OY+cur.y*CS+.5,CS-1,CS-1,2,turn?X.rgba('#ff4f9a',pc):X.rgba('#2fd6c3',pc),2);}
  piece(turn?'k':'K',294,30,20,Math.sin(A.t*.1)*1.5);X.ot(turn?'BLACK':'WHITE',294,46,turn?'#ff4f9a':'#fff3d6',1,'c');T(A.cpu&&turn===1?'THINKING'+'.'.repeat((A.t/10|0)%4):'TO MOVE',294,56,'#8d86b8',1,'c');if(msg)X.ot(msg,294,80,'#ff4f6d',1,'c');
  for(let s=0;s<2;s++)caps[s].slice(0,12).forEach((p,i)=>piece(p,278+(i%4)*10,104+s*48+Math.floor(i/4)*14,11,0));if(A.cpu)T('YOU: WHITE',294,212,'#8d86b8',1,'c');fx.draw();};
 return g;}});

/* ---- SNAKES & LADDERS ---- */
A.add({id:'snakes',name:'SNAKES & LADDERS',cat:'BOARD',vs:1,how:'A ROLLS THE DIE. LADDERS CLIMB, SNAKES SLIDE. FIRST TO 100 WINS.',make(){
 const g={over:null,score:0},fx=X.fx(),JUMP={3:22,8:30,28:84,21:42,50:67,71:92,80:99,97:78,95:56,88:24,62:18,48:26,36:6,32:10};let pos=[1,1],p=0,roll=0,dv=1,anim=0,target=0,think=0,msg='',hop=[0,0],sl=null,mt=0;
 const xy=n=>{const r=Math.floor((n-1)/10),c=(n-1)%10,x=r%2?9-c:c;return[40+x*24+12,228-r*22-11];};
 const RC=['#ffd6d6','#ffe6c8','#fff4c0','#e0f6c8','#c8f0e0','#c8e6ff','#d8d8ff','#ecd0ff','#ffd0ec','#ffe0d0'];
 const endTurn=()=>{if(pos[p]===100){g.over=A.win(p);A.confetti();return;}if(dv!==6)p=1-p;else{msg='ROLL AGAIN';mt=60;}};
 g.update=()=>{hop=hop.map(v=>v?v-1:0);if(mt)mt--;if(sl){sl.t++;if(sl.t>=36){pos[sl.p]=sl.b;const[x,y]=xy(sl.b);fx.ring(x,y,sl.up?'#ffcf3f':'#3dff8b',20,14);sl=null;endTurn();}return;}
  if(roll>0){dv=1+ri(6);if(--roll===0){target=Math.min(100,pos[p]+dv);S('hit');if(pos[p]+dv>100){msg='NEED EXACT ROLL';mt=60;p=1-p;}else anim=1;}return;}
  if(anim){if(A.t%6===0){if(pos[p]<target){pos[p]++;hop[p]=6;S('blip');}else{anim=0;const j=JUMP[pos[p]];if(j){const up=j>pos[p];msg=up?'LADDER!':'SNAKE!';mt=60;S(up?'score':'lose');if(up){const[x,y]=xy(pos[p]);A.burst(x,y,K.y,10,2);}else A.shake=4;sl={p,a:pos[p],b:j,t:0,up};return;}endTurn();}}return;}
  const go=A.cpu&&p===1?++think>40:A.hit(human(p)).a;if(go){think=0;roll=16;msg='';S('blip');}};
 const snake=(a,b,k)=>{const[x1,y1]=xy(a),[x2,y2]=xy(b),c=A.c,cols=[['#3aa040','#1a6a20'],['#d04a3a','#8a2018'],['#7a4ad0','#4a2a8a'],['#e0a020','#9a6a10']][k%4],n=18,P=[];for(let i=0;i<=n;i++){const t=i/n,wx=Math.sin(t*10+k)*6*(1-t*.3);const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1;P.push([x1+dx*t-dy/l*wx,y1+dy*t+dx/l*wx]);}
  c.lineCap='round';c.lineJoin='round';c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=7;c.beginPath();P.forEach((q,i)=>i?c.lineTo(q[0]+1.5,q[1]+2):c.moveTo(q[0]+1.5,q[1]+2));c.stroke();for(let i=0;i<n;i++){c.strokeStyle=i%2?cols[0]:cols[1];c.lineWidth=6.5-i*.25;c.beginPath();c.moveTo(P[i][0],P[i][1]);c.lineTo(P[i+1][0],P[i+1][1]);c.stroke();}c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=1;c.beginPath();P.forEach((q,i)=>i?c.lineTo(q[0]-1,q[1]-1.5):c.moveTo(q[0]-1,q[1]-1.5));c.stroke();c.lineCap='butt';
  X.ell(x1,y1,5.5,4.5,cols[1]);X.ell(x1,y1-.5,4.5,3.5,cols[0]);X.disc(x1-2,y1-1.5,1.3,'#fff');X.disc(x1+2,y1-1.5,1.3,'#fff');c.fillStyle='#000';c.fillRect(x1-2.3,y1-1.8,.8,.9);c.fillRect(x1+1.7,y1-1.8,.8,.9);if(A.t%40<20)X.stroke([[x1,y1+3],[x1,y1+6],[x1-1,y1+7.5]],'#ff3040',.8);};
 const ladder=(a,b)=>{const[x1,y1]=xy(a),[x2,y2]=xy(b),dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,nx=-dy/l*4.5,ny=dx/l*4.5;X.stroke([[x1+nx+1,y1+ny+2],[x2+nx+1,y2+ny+2]],'rgba(0,0,0,.25)',3);X.stroke([[x1-nx+1,y1-ny+2],[x2-nx+1,y2-ny+2]],'rgba(0,0,0,.25)',3);const n=Math.max(3,Math.round(l/9));for(let k=1;k<n;k++){const t=k/n;X.stroke([[x1+dx*t+nx,y1+dy*t+ny],[x1+dx*t-nx,y1+dy*t-ny]],'#c08a4a',1.6);}X.stroke([[x1+nx,y1+ny],[x2+nx,y2+ny]],'#9a6230',2.4);X.stroke([[x1-nx,y1-ny],[x2-nx,y2-ny]],'#9a6230',2.4);X.stroke([[x1+nx-.6,y1+ny-.6],[x2+nx-.6,y2+ny-.6]],'#d8a060',.8);};
 const die=(x,y,v,rot)=>{const c=A.c;c.save();c.translate(x,y);c.rotate(rot);X.shadow(1,15,13,3,.35);X.rr(-13,-13,26,26,5,X.lg(-13,-13,13,13,['#ffffff','#e8e0d0']));X.rrs(-12.5,-12.5,25,25,5,'rgba(0,0,0,.25)',1);const P={1:[[0,0]],2:[[-6,-6],[6,6]],3:[[-6,-6],[0,0],[6,6]],4:[[-6,-6],[6,-6],[-6,6],[6,6]],5:[[-6,-6],[6,-6],[0,0],[-6,6],[6,6]],6:[[-6,-6],[6,-6],[-6,0],[6,0],[-6,6],[6,6]]}[v]||[];P.forEach(q=>X.disc(q[0],q[1],2.3,v===1?'#e8343c':'#1a1a24'));c.restore();};
 g.draw=()=>{X.cache('sn_bg',()=>{X.sky(['#2a1e58','#1a1238','#120c28']);X.shadow(160,232,130,6,.4);X.rr(36,4,248,228,4,'#5a3a20');for(let n=1;n<=100;n++){const[x,y]=xy(n),r=Math.floor((n-1)/10),d=(r+(n-1)%10)%2;X.vg(x-12,y-11,24,22,d?[RC[r],X.lt(RC[r],.88)]:[X.lt(RC[r],1.08),RC[r]]);T(n,x-10,y-9,'rgba(90,60,40,.6)',1);}
   X.panel(286,60,32,120,'#ffcf3f');Object.entries(JUMP).forEach(([a,b],k)=>{a=+a;if(b>a)ladder(a,b);});Object.entries(JUMP).forEach(([a,b],k)=>{a=+a;if(b<a)snake(a,b,k);});X.vignette(.35);});
  const[fx_,fy_]=xy(100);if(lo())X.glow(fx_,fy_,16,'#ffcf3f',.3+.15*Math.sin(A.t*.1));
  pos.forEach((n,i)=>{let[x,y]=xy(n);if(sl&&sl.p===i){const[x2,y2]=xy(sl.b),f=sl.t/36,e=f*f*(3-2*f);x+=(x2-x)*e;y+=(y2-y)*e-(sl.up?0:Math.sin(f*Math.PI*3)*2);}const hy=hop[i]?Math.sin(hop[i]/6*Math.PI)*6:0;x+=i?5:-5;X.shadow(x,y+8,5,1.6,.35);if(i===p&&lo())X.glow(x,y+2-hy,12,PC[i],.4);X.orb(x,y+2-hy,6,PC[i]);X.disc(x,y+2-hy,2.4,'rgba(255,255,255,.35)');});
  die(302,92,dv,roll?roll*.7:0);X.ot(A.nm(p),302,114,PC[p],1,'c');T(roll?'ROLLING':A.cpu&&p===1?'CPU':'PRESS A',302,126,'#8d86b8',1,'c');if(msg&&mt){A.c.globalAlpha=Math.min(1,mt/15);X.ot(msg,160,112,msg==='SNAKE!'?'#ff4f6d':'#ffcf3f',2,'c');A.c.globalAlpha=1;}for(let i=0;i<2;i++){X.orb(296,166+i*0,4,PC[i]);}T(pos[0],292,170,'#2fd6c3',1,'r');T(pos[1],312,170,'#ff4f9a',1,'r');fx.draw();};
 return g;}});

/* ---- HANGMAN ---- */
const HW='ASTRONAUT BICYCLE CAMERA DOLPHIN ELEPHANT FOOTBALL GALAXY HAMBURGER ISLAND JUNGLE KEYBOARD LIBRARY MOUNTAIN NOTEBOOK OCTOPUS PENGUIN PYRAMID QUARTERBACK RAINBOW SANDWICH TELESCOPE UMBRELLA VOLCANO WATERMELON XYLOPHONE YOGURT ZEPPELIN ARCADE JOYSTICK PIXEL DRAGON CASTLE WIZARD PIRATE ROCKET SUBMARINE TORNADO VAMPIRE LANTERN MARATHON'.split(' ');
A.add({id:'hangman',name:'HANGMAN',cat:'PUZZLE',typing:1,how:'TYPE OR PICK LETTERS (ARROWS + A). B BUYS A HINT FOR ONE MISS. SAVE THE STICK MAN.',make(){
 const g={over:null,score:0},AB='ABCDEFGHIJKLMNOPQRSTUVWXYZ',fx=X.fx();let word=HW[ri(HW.length)],got=new Set(),bad=new Set(),c=0,streak=0,wait=0,rev={},drawT=0,shk=0;
 const LX=i=>150+i*(160/word.length);
 const guess=ch=>{if(got.has(ch)||bad.has(ch)||!/[A-Z]/.test(ch))return;if(word.includes(ch)){got.add(ch);S('coin');[...word].forEach((x,i)=>{if(x===ch){rev[i]=0;fx.spark(LX(i)+5,104,'#ffffff',5,1.6);}});if([...word].every(x=>got.has(x))){streak++;g.score+=10*(7-bad.size);S('win');A.confetti();A.burst(230,100,K.y,16,2.5);wait=90;}}else{bad.add(ch);drawT=0;shk=10;S('lose');fx.debris(107,90,'#ffffff',5,1.4);if(bad.size>=6){wait=120;A.shake=5;}}};
 g.update=()=>{drawT++;if(shk)shk--;for(const k in rev)rev[k]++;if(wait>0){if(--wait===0){if(bad.size>=6){g.over='IT WAS '+word;return;}word=HW[ri(HW.length)];got=new Set();bad=new Set();rev={};}return;}while(A.typed.length)guess(A.typed.shift());const h=A.hit(0);if(h.l)c=(c+25)%26;if(h.r)c=(c+1)%26;if(h.u)c=(c+13)%26;if(h.d)c=(c+13)%26;if(h.a)guess(AB[c]);if(h.b&&bad.size<5){const hid=[...word].filter(x=>!got.has(x));if(hid.length>1){const ch=hid[ri(hid.length)];bad.add('#'+bad.size);drawT=0;shk=6;fx.pop(230,80,'HINT: '+ch,'#ffcf3f');guess(ch);}}};
 g.draw=()=>{X.cache('hm_bg2',()=>{const c=A.c;X.vg(0,0,W,H,['#c9c2a4','#b4ad8e','#8e876a']);for(let x=0;x<W;x+=24){c.fillStyle='rgba(90,80,50,.06)';c.fillRect(x,0,1,H);}X.glow(300,0,200,'#fff4d0',.35);
   X.rr(4,16,312,206,5,X.lg(0,16,0,222,['#8a5a30','#6a4020','#4a2a14']));for(let i=0;i<22;i++){c.fillStyle='rgba(40,20,8,.18)';c.fillRect(6,18+i*9.3,308,.6);}
   X.rr(10,22,300,188,3,X.lg(0,22,0,210,['#2e5a44','#24503c','#173d2c']));for(let i=0;i<300;i++){c.fillStyle='rgba(255,255,255,'+(.02+(i%5)*.006)+')';c.fillRect((i*131)%296+12,(i*53)%184+24,(i%7)+2,1);}
   for(let i=0;i<7;i++){const x=40+(i*97)%240,y=50+(i*61)%140;X.ell(x,y,34+(i%3)*10,10+(i%2)*6,'rgba(255,255,255,.035)');}
   c.globalAlpha=.08;X.ot('2+2=4',212,34,'#ffffff',1);X.ot('CAT',250,190,'#ffffff',1);X.ot('ABC',30,196,'#ffffff',1);c.globalAlpha=1;
   X.glow(260,30,140,'#fff6d8',.08);X.glow(110,90,120,'#ffffff',.05);
   X.rr(6,210,308,8,2,X.lg(0,210,0,218,['#a8743e','#7a4e24']));c.fillStyle='#f4f0e8';c.fillRect(40,211,12,3);c.fillStyle='#ff9ab0';c.fillRect(58,211,9,3);c.fillStyle='#bfe0ff';c.fillRect(72,212,7,2.5);X.rr(250,206,26,6,1.5,'#3a3a4a');X.rr(250,206,26,3,1.5,'#c0a070');
   const ch='rgba(240,240,230,.85)';X.stroke([[24,188],[96,188]],ch,3);X.stroke([[50,188],[50,44],[108,44],[108,56]],ch,3);X.stroke([[50,64],[70,44]],ch,2);});
  const c=A.c,n=bad.size,wd='rgba(250,250,240,.92)',sx=shk?Math.sin(shk*2)*2:0,f=Math.min(1,drawT/12),seg=(i,P)=>{if(n>i){const pts=i===n-1?[P[0],[P[0][0]+(P[1][0]-P[0][0])*f,P[0][1]+(P[1][1]-P[0][1])*f]]:P;X.stroke(pts.map(q=>[q[0]+sx,q[1]]),wd,2.5);}};
  if(n>0){const r=n===1?8*f:8;c.strokeStyle=wd;c.lineWidth=2.5;c.beginPath();c.arc(108+sx,66,Math.max(.5,r),0,6.283);c.stroke();if(n>=6){X.stroke([[104+sx,63],[106+sx,65]],wd,1.2);X.stroke([[106+sx,63],[104+sx,65]],wd,1.2);X.stroke([[110+sx,63],[112+sx,65]],wd,1.2);X.stroke([[112+sx,63],[110+sx,65]],wd,1.2);}else{X.disc(105+sx,64,1,wd);X.disc(111+sx,64,1,wd);}}
  seg(1,[[108,74],[108,112]]);seg(2,[[108,84],[96,100]]);seg(3,[[108,84],[120,100]]);seg(4,[[108,112],[98,132]]);seg(5,[[108,112],[118,132]]);
  [...word].forEach((ch,i)=>{const x=LX(i),w=Math.min(14,150/word.length-3);X.rr(x,112,w,2,1,'rgba(240,240,230,.7)');const show=got.has(ch)||wait&&bad.size>=6;if(show){const t=rev[i]!==undefined?rev[i]:20;c.globalAlpha=Math.min(1,t/6);X.ot(ch,x+5,98-Math.max(0,6-t),got.has(ch)?'#fff3d6':'#ff6a80',2,'c');c.globalAlpha=1;}});
  [...AB].forEach((ch,i)=>{const x=150+(i%13)*12,y=150+Math.floor(i/13)*20,gd=got.has(ch),bd=bad.has(ch);if(i===c){X.rr(x-3.5,y-3.5,11,13,2,'rgba(255,207,63,.25)');X.rrs(x-3.5,y-3.5,11,13,2,'#ffcf3f',1);}T(ch,x,y,gd?'#7fffa0':bd?'rgba(255,120,140,.5)':'rgba(250,250,240,.9)',1);if(bd)X.stroke([[x-2,y+5],[x+5,y-1]],'rgba(255,120,140,.8)',1);});
  for(let i=0;i<6;i++)X.disc(24+i*9,32,3,i<n?'#ff6a80':'rgba(255,255,255,.2)');fx.draw();X.ot('STREAK '+streak,6,6,'#ffcf3f',1);X.ot('SCORE '+g.score,W-6,6,'#fff3d6',1,'r');};
 return g;}});

/* ---- BINGO ---- */
A.add({id:'bingo',name:'BINGO',cat:'PARTY',how:'NUMBERS ARE CALLED. A DAUBS THE CURSOR SQUARE. COMPLETE A LINE BEFORE 3 CPU PLAYERS.',make(){
 const g={over:null,score:0},fx=X.fx(),BC=['#4dabff','#ff4f6d','#3dff8b','#ffcf3f','#c86dff'];const card=()=>{const cols=[];for(let c=0;c<5;c++){cols.push(shuf([...Array(15)].map((_,i)=>c*15+i+1)).slice(0,5));}const cd=[];for(let r=0;r<5;r++)for(let c=0;c<5;c++)cd.push(cols[c][r]);cd[12]=0;return cd;};
 let me=card(),cpus=[card(),card(),card()],mark=new Set([12]),cpuM=cpus.map(()=>new Set([12])),calls=shuf([...Array(75)].map((_,i)=>i+1)),called=[],t=0,cur={x:0,y:0},msg='',mt=0,ball=0,dab={};
 const lines=[];for(let i=0;i<5;i++){lines.push([0,1,2,3,4].map(k=>i*5+k),[0,1,2,3,4].map(k=>k*5+i));}lines.push([0,6,12,18,24],[4,8,12,16,20]);const win=m=>lines.some(l=>l.every(i=>m.has(i)));
 g.update=()=>{t++;if(mt)mt--;if(ball)ball--;for(const k in dab)dab[k]++;if(t%150===0&&calls.length){const n=calls.pop();called.push(n);ball=24;S('blip');cpus.forEach((cd,k)=>{const i=cd.indexOf(n);if(i>=0&&Math.random()<.9)cpuM[k].add(i);});const w=cpuM.findIndex(win);if(w>=0){g.over='CPU '+(w+1)+' CALLED BINGO';S('lose');return;}}
  const h=A.hit(0);mv(h,cur,5,5);if(h.a){const i=cur.y*5+cur.x,x=70+cur.x*30+14,y=34+cur.y*30+14;if(called.includes(me[i])){if(!mark.has(i)){mark.add(i);dab[i]=0;S('coin');A.burst(x,y,K.p,8,1.8);fx.ring(x,y,'#ff4f9a',16,12);}if(win(mark)){g.score=100-called.length;g.over='BINGO! WIN';A.confetti();fx.flash('#ffffff',10);}}else{msg='NOT CALLED YET';mt=50;t=Math.max(0,t-40);S('lose');A.shake=3;}}};
 const bball=(x,y,r,n)=>{const L_='BINGO',k=Math.floor((n-1)/15);X.orb(x,y,r,BC[k]);X.disc(x,y,r*.62,'#fff8ec');if(r>12)T(L_[k],x,y-r*.5,'#3a2a1a',1,'c');X.ot(n,x,r>12?y-r*.12:y-2,'#1a1a2a',r>20?2:1,'c');};
 g.draw=()=>{X.cache('bg_bg',()=>{X.sky(['#1a3a8a','#12286a','#0a1640']);const c=A.c;for(let i=0;i<4;i++)X.poly([[40+i*80,0],[60+i*80,0],[100+i*60,H],[i*60-10,H]],'rgba(255,255,255,.035)');X.shadow(144,186,82,6,.4);X.rr(62,4,164,180,6,X.lg(0,4,0,184,['#ff5a7a','#d03050']));X.rr(66,30,156,150,4,'#fff3e0');for(let i=0;i<25;i++){const x=70+(i%5)*30,y=34+((i/5)|0)*30;X.rr(x,y,28,28,3,X.lg(0,y,0,y+28,['#ffffff','#f4ead8']));}
   X.panel(228,4,88,120,'#ffcf3f');X.panel(228,130,88,64,null);X.vignette(.4);});
  const c=A.c,L_='BINGO';for(let k=0;k<5;k++){X.orb(70+k*30+14,17,10,BC[k]);X.ot(L_[k],70+k*30+14,13,'#fff3d6',1,'c');}
  for(let i=0;i<25;i++){const x=70+(i%5)*30,y=34+((i/5)|0)*30,can=called.includes(me[i])&&!mark.has(i);if(can&&lo())X.glow(x+14,y+14,16,'#4dabff',.35+.15*Math.sin(A.t*.15));if(i===12){const P=[];for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,rr=j%2?3.5:8;P.push([x+14+Math.cos(a)*rr,y+13+Math.sin(a)*rr]);}X.poly(P,'#ffcf3f');}else T(me[i],x+14,y+10,can?'#2a6ab0':'#2a2a3a',1,'c');if(mark.has(i)){const d=dab[i]!==undefined?Math.min(1,dab[i]/6):1,r=12*(d<1?d*1.2:1);c.globalAlpha=.6;X.disc(x+14,y+14,r,'#ff3f8e');X.disc(x+10,y+19,r*.35,'#ff3f8e');c.globalAlpha=1;X.ell(x+10,y+9,r*.35,r*.2,'rgba(255,255,255,.5)',-.5);}}
  const pc=.6+.4*Math.sin(A.t*.25);X.rrs(70+cur.x*30-1.5,34+cur.y*30-1.5,31,31,4,X.rgba('#ff4f9a',pc),2.5);
  const last=called[called.length-1];if(last){const off=ball?ball*4:0;bball(272+Math.min(off,20),58,26,last);}else X.ot('READY',272,54,'#fff3d6',1,'c');called.slice(-5,-1).reverse().forEach((n,i)=>bball(244+i*19,104,8,n));X.meter(236,114,72,5,(t%150)/150,'#ffcf3f');T('CALLED '+called.length,272,90,'#fff3d6',1,'c');
  cpuM.forEach((m,k)=>{T('CPU '+(k+1),234,138+k*18,'#fff3d6',1);const best=Math.max(...lines.map(l=>l.filter(i=>m.has(i)).length));for(let j=0;j<5;j++)X.disc(268+j*9,141+k*18,3.2,j<best?(best>=4?'#ff4f6d':'#ff4f9a'):'rgba(255,255,255,.18)');});
  if(mt)X.ot(msg,144,192,'#ff4f6d',1,'c');fx.draw();};
 return g;}});

/* ---- DOMINOES ---- */
A.add({id:'dominoes',name:'DOMINOES',cat:'BOARD',vs:1,how:'LEFT/RIGHT PICK A TILE, A PLAYS IT ON A MATCHING END. B DRAWS. EMPTY YOUR HAND FIRST.',make(){
 const g={over:null,score:0},fx=X.fx();let set=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)set.push([a,b]);shuf(set);let hands=[set.splice(0,7),set.splice(0,7)],line=[],p=0,sel=0,think=0,msg='',mt=0,pl=0,side=1;
 const ends=()=>line.length?[line[0][0],line[line.length-1][1]]:null;const fits=t=>{const e=ends();return !e||t.includes(e[0])||t.includes(e[1]);};
 const play=(i)=>{const t=hands[p][i],e=ends();if(!e){line.push(t);side=1;}else if(t[1]===e[0]){line.unshift(t);side=0;}else if(t[0]===e[0]){line.unshift([t[1],t[0]]);side=0;}else if(t[0]===e[1]){line.push(t);side=1;}else if(t[1]===e[1]){line.push([t[1],t[0]]);side=1;}else return false;hands[p].splice(i,1);S('hit');pl=12;A.shake=2;if(!hands[p].length){g.over=A.win(p);return true;}p=1-p;think=0;sel=0;return true;};
 const blocked=()=>!set.length&&!hands[0].some(fits)&&!hands[1].some(fits);
 g.update=()=>{if(pl)pl--;if(mt)mt--;if(blocked()){const s=hands.map(h=>h.reduce((a,t)=>a+t[0]+t[1],0));g.over=s[0]===s[1]?'BLOCKED - DRAW!':A.win(s[0]<s[1]?0:1);return;}if(A.cpu&&p===1){if(++think<35)return;const opts=hands[1].map((t,i)=>[t,i]).filter(x=>fits(x[0])).sort((a,b)=>(b[0][0]+b[0][1])-(a[0][0]+a[0][1]));if(opts.length)play(opts[A.lvl===0?ri(opts.length):0][1]);else if(set.length){hands[1].push(set.pop());S('blip');}else{p=0;}return;}
  const h=A.hit(human(p)),hd=hands[p];if(h.l)sel=(sel+hd.length-1)%hd.length;if(h.r)sel=(sel+1)%hd.length;if(h.l||h.r)S('blip');if(h.a){if(!fits(hd[sel])||!play(sel)){msg='DOESN\'T FIT';mt=60;S('lose');}}if(h.b){if(hd.some(fits)){msg='YOU CAN PLAY';mt=60;S('lose');}else if(set.length){hd.push(set.pop());S('blip');}else{p=1-p;}}};
 const PIP={1:[[0,0]],2:[[-3,-3],[3,3]],3:[[-3,-3],[0,0],[3,3]],4:[[-3,-3],[3,-3],[-3,3],[3,3]],5:[[-3,-3],[3,-3],[0,0],[-3,3],[3,3]],6:[[-3,-3],[3,-3],[-3,0],[3,0],[-3,3],[3,3]]};
 const tile=(x,y,t,on,hz,dim)=>{const w=hz?30:15,hh=hz?15:30;X.rr(x+1.5,y+2.5,w,hh,3,'rgba(0,0,0,.35)');if(on&&lo())X.glow(x+w/2,y+hh/2,24,'#ffcf3f',.5);X.rr(x,y,w,hh,3,X.lg(x,y,x+w,y+hh,on?['#fffbe0','#fff0a0','#e8d080']:['#ffffff','#f4eedc','#d8d0b8']));X.rrs(x+.5,y+.5,w-1,hh-1,3,on?'#ffcf3f':'rgba(60,50,30,.5)',1);const c=A.c;c.fillStyle='rgba(60,50,30,.5)';if(hz)c.fillRect(x+14.5,y+2,1,11);else c.fillRect(x+2,y+14.5,11,1);X.disc(hz?x+15:x+7.5,hz?y+7.5:y+15,1,'#c8a040');const pip=(cx,cy,n)=>(PIP[n]||[]).forEach(q=>{X.disc(cx+q[0],cy+q[1],1.3,'#1a1a24');}); if(hz){pip(x+7.5,y+7.5,t[0]);pip(x+22.5,y+7.5,t[1]);}else{pip(x+7.5,y+7.5,t[0]);pip(x+7.5,y+22.5,t[1]);}if(dim){c.fillStyle='rgba(0,30,10,.35)';X.rr(x,y,w,hh,3,'rgba(0,30,10,.35)');}};
 const back=(x,y)=>{X.rr(x+1,y+2,15,30,3,'rgba(0,0,0,.35)');X.rr(x,y,15,30,3,X.lg(x,y,x+15,y+30,['#3a3a58','#22223a']));X.rrs(x+2.5,y+2.5,10,25,2,'rgba(255,207,63,.4)',1);X.disc(x+7.5,y+15,2,'rgba(255,207,63,.5)');};
 const hash=(i,j)=>{let h=(i*374761393+j*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
 g.draw=()=>{X.cache('dm_bg2',()=>{const c=A.c;X.vg(0,0,W,H,['#4a2a14','#2a160a']);
   for(let i=0;i<40;i++){c.fillStyle=i%2?'rgba(255,200,140,.05)':'rgba(0,0,0,.08)';c.fillRect(0,i*6+(i%3),W,1+(i%2));}
   X.rr(4,4,312,232,14,X.lg(0,4,0,236,['#7a4a22','#5a3416','#3a200c']));X.rrs(4.5,4.5,311,231,14,'rgba(255,220,170,.25)',1);
   X.rr(12,12,296,216,9,X.rg(160,104,10,160,120,200,['#24945a','#157a42','#0c5a2e','#073e1e']));
   for(let i=0;i<900;i++){c.fillStyle=i%3?'rgba(255,255,255,.035)':'rgba(0,0,0,.07)';c.fillRect(12+hash(i,1)*296,12+hash(i,2)*216,1,1);}
   c.setLineDash([3,3]);X.rrs(17.5,17.5,285,205,7,'rgba(255,240,200,.22)',1);c.setLineDash([]);
   X.glow(160,100,130,'#fff2b0',.10);
   for(const[x,y]of[[12,12],[308,12],[12,228],[308,228]]){X.disc(x,y,5,X.rg(x-1,y-1,0,x,y,5,['#ffe6a0','#c8902a','#6a4410']));X.disc(x-1.5,y-1.5,1.2,'rgba(255,255,255,.6)');}
   X.vignette(.45);});
  const c=A.c,n=line.length,PER=8,rows=Math.max(1,Math.ceil(n/PER)),y0=101-(rows-1)*11,e=ends();
  const ox=n<PER?(PER-n)*16:0,posOf=i=>{const r=i/PER|0,col=i%PER,cc=r%2?PER-1-col:col;return[24+ox+cc*32,y0+r*22-7.5,r%2];};
  line.forEach((t,i)=>{const[x,y,rev]=posOf(i),isNew=pl&&((side===1&&i===n-1)||(side===0&&i===0)),s=isNew?1+pl*.04:1;c.save();c.translate(x+15,y+7.5);c.scale(s,s);tile(-15,-7.5,rev?[t[1],t[0]]:t,false,true);c.restore();
   if(isNew&&pl===11)fx.spark(x+15,y+7.5,'#fff3d6',8,1.4);});
  if(e&&lo()){const a=.3+.2*Math.sin(A.t*.15),[x0,y0a,r0]=posOf(0),[x1,y1,r1]=posOf(n-1);X.glow(r0?x0+34:x0-4,y0a+7.5,11,'#ffcf3f',a);X.glow(r1?x1-4:x1+34,y1+7.5,11,'#ffcf3f',a);
   T(String(e[0]),r0?x0+34:x0-4,y0a+5,'#fff3d6',1,'c');T(String(e[1]),r1?x1-4:x1+34,y1+5,'#fff3d6',1,'c');}
  if(!n){c.globalAlpha=.5+.2*Math.sin(A.t*.08);X.rrs(144.5,93.5,31,15,3,'rgba(255,240,200,.6)',1);c.globalAlpha=1;T('LEAD ANY TILE',160,116,'#d8f0d8',1,'c');}
  const me=A.cpu?0:p,hd=hands[me],sp=Math.min(19,250/Math.max(1,hd.length));hd.forEach((t,i)=>{const on=i===sel&&(p===me||!A.cpu),ok=fits(t);tile(22+i*sp,188-(on?9:0),t,on,false,!ok&&p===me);});
  const oh=hands[1-me].length,osp=Math.min(19,250/Math.max(1,oh));for(let i=0;i<oh;i++)back(22+i*osp,20);
  for(let i=0;i<Math.min(6,set.length);i++)back(284+(i%2),150-i*2.2);T('YARD '+set.length,292,184,'#fff3d6',1,'c');
  const pips=hd.reduce((a,t)=>a+t[0]+t[1],0);T('HAND '+hd.length+' · PIPS '+pips,22,176,'#bfe8c8',1);
  X.ot(A.nm(p)+' TO PLAY',300,60,PC[p],1,'r');if(A.cpu&&p===1)T('THINKING'+'.'.repeat((A.t/10|0)%4),300,70,'#d8f0d8',1,'r');if(msg&&mt)X.ot(msg,160,154,'#ffcf3f',1,'c');fx.draw();};
 return g;}});
})();
