(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx,E=A.emoji;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});const hi=()=>A.gfx==='high',lo=()=>A.gfx!=='off';
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0);const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const alpha=(a,f)=>{const c=A.c,o=c.globalAlpha;c.globalAlpha=o*a;f();c.globalAlpha=o;};

/* ---- DECK DUNGEON: card roguelike ---- */
const CARDS={STRIKE:{c:1,d:6,e:'⚔️',tx:'DEAL 6'},DEFEND:{c:1,b:5,e:'🛡️',tx:'BLOCK 5'},BASH:{c:2,d:8,v:2,e:'🔨',tx:'DEAL 8, WEAKEN 2'},FIREBALL:{c:2,d:14,e:'🔥',tx:'DEAL 14'},HEAL:{c:1,h:6,e:'💚',tx:'HEAL 6',x:1},CLEAVE:{c:1,d:4,n:2,e:'🌀',tx:'HIT TWICE FOR 4'},SHIELD:{c:2,b:12,e:'🔰',tx:'BLOCK 12'},FOCUS:{c:0,en:2,e:'⚡',tx:'+2 ENERGY',x:1},POISON:{c:1,p:4,e:'🧪',tx:'POISON 4'},RAGE:{c:1,d:3,s:2,e:'💢',tx:'DEAL 3, +2 STRENGTH'}};
const FOES=[['SLIME','🟢',24,[7,6]],['RAT KING','🐀',34,[9,6]],['SKELETON','💀',44,[11,8]],['GOBLIN','👺',54,[13,10]],['WRAITH','👻',64,[15,9]],['ORC','👹',78,[17,14]],['GOLEM','🗿',95,[19,18]],['DRAGON','🐉',130,[24,20]]];
A.add({id:'deckdungeon',name:'DECK DUNGEON',cat:'CARDS',how:'LEFT/RIGHT PICK A CARD, A PLAYS IT, B ENDS YOUR TURN. BEAT 8 FLOORS.',make(){
 const g={over:null,score:0},fx=X.fx();let hp=50,maxhp=50,deck=['STRIKE','STRIKE','STRIKE','STRIKE','DEFEND','DEFEND','DEFEND','BASH','FOCUS','CLEAVE'],draw=[],disc=[],hand=[],en,block=0,energy=3,sel=0,floor=0,ph='fight',rew=[],str=0,msg='',mt=0,shakeE=0,atk=0,eAtk=0,hurtP=0,deal=0;
 const newFoe=()=>{const f=FOES[floor];en={n:f[0],e:f[1],hp:f[2],max:f[2],pat:f[3],turn:0,block:0,weak:0,poison:0};str=0;draw=shuf(deck.slice());disc=[];hand=[];startTurn();};
 const intent=()=>en.turn%3===2?{b:en.pat[1]}:{d:en.pat[0]+Math.floor(en.turn/2)*2};
 const drawN=n=>{for(let i=0;i<n;i++){if(!draw.length){draw=shuf(disc);disc=[];}if(draw.length)hand.push(draw.pop());}};
 const startTurn=()=>{block=0;energy=3;disc.push(...hand);hand=[];drawN(5);sel=0;deal=12;};
 const win=()=>{floor++;g.score+=100*floor+hp;S('win');A.burst(230,95,K.y,24,3);A.confetti();if(floor>=FOES.length){g.over='DUNGEON CLEARED! WIN';return;}ph='reward';rew=shuf(Object.keys(CARDS)).slice(0,3);sel=0;};
 const play=i=>{const c=CARDS[hand[i]];if(c.c>energy){msg='NOT ENOUGH ENERGY';mt=40;S('lose');return;}energy-=c.c;if(c.d){let tot=0;for(let k=0;k<(c.n||1);k++){let d=c.d+str;if(en.weak>0)d=Math.ceil(d*1.5);const ab=Math.min(en.block,d);en.block-=ab;en.hp-=d-ab;tot+=d-ab;}shakeE=10;atk=14;S('hit');fx.spark(225,95,'#ffffff',10,3);fx.pop(230,60,'-'+tot,'#ff4f6d');A.shake=c.d>=10?4:2;}if(c.b){block+=c.b;fx.ring(70,110,'#2fd6c3',30,16);fx.pop(70,84,'+'+c.b+' BLOCK','#2fd6c3');}if(c.v)en.weak+=c.v;if(c.h){hp=Math.min(maxhp,hp+c.h);fx.pop(70,84,'+'+c.h+' HP','#3dff8b');fx.spark(70,110,'#3dff8b',8,2);}if(c.en){energy+=c.en;fx.spark(26,8,'#ffcf3f',8,2);}if(c.p){en.poison+=c.p;fx.spark(230,95,'#3dff8b',8,2);}if(c.s){str+=c.s;fx.pop(70,84,'+'+c.s+' STR','#ff9838');}if(c.b)S('blip');disc.push(hand.splice(i,1)[0]);sel=Math.min(sel,Math.max(0,hand.length-1));
  if(en.hp<=0)win();};
 const enemyTurn=()=>{if(en.poison>0){en.hp-=en.poison;fx.pop(230,60,'-'+en.poison,'#3dff8b');en.poison--;if(en.hp<=0){win();return;}}en.block=0;const it=intent();eAtk=14;if(it.d){const ab=Math.min(block,it.d);hp-=it.d-ab;S(it.d-ab>0?'boom':'hit');if(it.d-ab>0){A.shake=6;hurtP=12;fx.flash('#ff2040',6);fx.pop(70,80,'-'+(it.d-ab),'#ff4f6d');}else fx.ring(70,110,'#2fd6c3',26,12);}if(it.b)en.block+=it.b;if(en.weak>0)en.weak--;en.turn++;if(hp<=0){g.over='SLAIN ON FLOOR '+(floor+1);return;}startTurn();};
 newFoe();
 g.update=()=>{if(mt)mt--;if(shakeE)shakeE--;if(atk)atk--;if(eAtk)eAtk--;if(hurtP)hurtP--;if(deal)deal--;const h=A.hit(0);if(ph==='reward'){if(h.l)sel=(sel+2)%3;if(h.r)sel=(sel+1)%3;if(h.l||h.r)S('blip');if(h.a){deck.push(rew[sel]);maxhp+=4;hp=Math.min(maxhp,hp+12);ph='fight';newFoe();S('coin');}if(h.b){hp=Math.min(maxhp,hp+18);ph='fight';newFoe();}return;}
  if(h.l&&hand.length)sel=(sel+hand.length-1)%hand.length;if(h.r&&hand.length)sel=(sel+1)%hand.length;if(h.l||h.r)S('blip');if(h.a&&hand.length)play(sel);if(h.b)enemyTurn();};
 const bg=()=>{X.cache('dd_bg',()=>{X.sky(['#2c1c40','#1c1230','#120a1c'],150);const c=A.c;for(let y=0;y<150;y+=12)for(let x=(y/12%2)*14-14;x<W;x+=28){X.rr(x+1,y+1,26,10,2,X.lg(0,y,0,y+12,['#3c2e50','#281c3a']));c.fillStyle='rgba(255,255,255,.05)';c.fillRect(x+3,y+1.5,22,1);}
   X.vg(0,140,W,100,['#3a2a4a','#160e22']);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1;c.beginPath();for(let i=-10;i<=10;i++){c.moveTo(160+i*22,140);c.lineTo(160+i*70,H);}for(const yy of[148,160,178,204])c.moveTo(0,yy),c.lineTo(W,yy);c.stroke();
   for(const tx of[16,304]){X.rr(tx-3,50,6,16,1,'#5a3a20');X.rr(tx-6,48,12,4,1,'#7a5a30');}X.vignette(.55);});
  const c=A.c;for(const tx of[16,304]){const f=Math.sin(A.t*.3+tx)*.5+Math.sin(A.t*.71)*.5;if(lo())X.glow(tx,42,40+f*4,'#ff9838',.32);X.ell(tx,42,4+f*.6,8,X.lg(0,34,0,50,['#fff6a0','#ff9838','#d03010']));}};
 const card=(x,y,k,on,big)=>{const c=CARDS[k],s=big?1.5:1,w=48*s,h=56*s,tc=c.d?'#d04040':c.b?'#3a80d0':'#3ab070';X.shadow(x+w/2,y+h,w*.45,3,.35);if(on&&lo())X.glow(x+w/2,y+h/2,w,'#ffcf3f',.35);
  X.rr(x,y,w,h,4,X.lg(0,y,0,y+h,[X.lt(tc,1.35),tc,X.lt(tc,.5)]));X.rr(x+3,y+3,w-6,h-6,3,X.lg(0,y,0,y+h,['#fff6e2','#e2d0ac']));X.rr(x+6,y+11*s,w-12,21*s,2,X.lg(0,y+11*s,0,y+32*s,[X.lt(tc,.75),X.lt(tc,.35)]));E(c.e,x+w/2,y+22*s,15*s);
  X.orb(x+7*s,y+7*s,5.5*s,'#ffcf3f');T(c.c,x+7*s,y+5*s,'#3a2000',1,'c');T(k,x+w/2,y+36*s,'#3a2a1a',1,'c');if(big)T(c.tx,x+w/2,y+48*s,'#5a4a3a',1,'c');if(on)X.rrs(x+.5,y+.5,w-1,h-1,4,'#ffcf3f',1.5);};
 g.draw=()=>{bg();const c=A.c;
  if(ph==='reward'){X.panel(20,24,280,140,'#ffcf3f');X.ot('CHOOSE A CARD',160,34,'#ffcf3f',2,'c');T('B = REST AND HEAL 18 HP',160,50,'#8d86b8',1,'c');rew.forEach((k,i)=>card(36+i*88,62-(i===sel?4:0),k,i===sel,true));if(rew[sel])X.ot(CARDS[rew[sel]].tx,160,180,'#fff3d6',1,'c');fx.draw();return;}
  const sx=shakeE?(Math.random()-.5)*6:0,ex=230+sx-(eAtk>6?(14-eAtk)*3:eAtk*3*(eAtk<=6?1:0)),bob=Math.sin(A.t*.06)*3;X.shadow(230,134,30,6,.45);if(shakeE&&A.t%4<2&&lo())X.glow(ex,95+bob,40,'#ffffff',.5);if(en.poison&&lo())X.glow(ex,95+bob,34,'#3dff8b',.2);E(en.e,ex,95+bob,56);
  const it=intent();X.panel(200,28,60,15,it.d?'#ff4f6d':'#2fd6c3');E(it.d?'🗡️':'🛡️',210,35.5,9);X.ot(it.d?it.d:it.b,236,33,it.d?'#ff4f6d':'#2fd6c3',1,'c');
  X.ot(en.n,230,138,'#fff3d6',1,'c');X.meter(190,146,80,7,en.hp/en.max,'#ff4f6d');T(Math.max(0,en.hp)+'/'+en.max,230,156,'#fff3d6',1,'c');let st='';if(en.block)st+='BLK '+en.block+' ';if(en.weak)st+='WEAK '+en.weak+' ';if(en.poison)st+='PSN '+en.poison;if(st)X.ot(st.trim(),230,164,'#ffcf3f',1,'c');
  const px=70+(atk>7?(14-atk)*4:atk*4);if(block&&lo())X.glow(px,110,32,'#2fd6c3',.3);A.person(px+(hurtP?(Math.random()-.5)*4:0),140,{c:hurtP%4>1?'#ffffff':'#3a5ab0',pants:'#2a2a3a',st:0,s:1.6,id:2,arm2:atk?-2.4:-1,arm1:.3});X.stroke([[px+9,112-(atk?8:0)],[px+20,100-(atk?14:0)]],'#d8e0f0',2);
  X.meter(40,146,60,7,hp/maxhp,'#3dff8b');T('HP '+hp+'/'+maxhp,70,156,'#fff3d6',1,'c');let ps='';if(block)ps+='BLK '+block+' ';if(str)ps+='STR +'+str;if(ps)X.ot(ps.trim(),70,164,'#2fd6c3',1,'c');
  X.bar('','FLOOR '+(floor+1)+'/8','');for(let i=0;i<Math.max(3,energy);i++){const on=i<energy;if(on&&lo())X.glow(12+i*12,8,8,'#ffcf3f',.4);X.orb(12+i*12,8,4.5,on?'#ffcf3f':'#3a3a4a');}T('DECK '+draw.length+'  DISCARD '+disc.length,6,22,'#8d86b8',1);T('B ENDS TURN',W-6,22,'#8d86b8',1,'r');
  const n=hand.length,w=Math.min(56,280/Math.max(1,n));hand.forEach((k,i)=>{const dl=Math.max(0,deal-i*2)*4;card(160-n*w/2+i*w+w/2-24,176-(i===sel?10:0)+dl,k,i===sel);});if(hand[sel])X.ot(CARDS[hand[sel]].tx,160,166-12,'#fff3d6',1,'c');if(mt)X.ot(msg,160,70,'#ff4f6d',1,'c');fx.draw();};
 return g;}});

/* ---- CASTLE DEFENSE: tower defence ---- */
A.add({id:'castletd',name:'CASTLE DEFENSE',cat:'ACTION',how:'MOVE THE CURSOR. A BUILDS, B CHANGES TOWER. STOP 15 WAVES REACHING THE CASTLE.',make(){
 const g={over:null,score:0},GW=16,GH=11,CS=20,OY=20,fx=X.fx();const PATH=[[0,2],[5,2],[5,7],[10,7],[10,3],[14,3],[14,9],[15,9]];const path=[];for(let i=0;i<PATH.length-1;i++){const[a,b]=[PATH[i],PATH[i+1]];const dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]);let x=a[0],y=a[1];while(x!==b[0]||y!==b[1]){path.push([x,y]);x+=dx;y+=dy;}}path.push(PATH[PATH.length-1]);
 const onPath=new Set(path.map(p=>p.join(',')));const TT=[{n:'ARROW',c:25,r:52,rate:22,d:4,col:'#ffcf3f',e:'🏹'},{n:'CANNON',c:60,r:44,rate:60,d:12,sp:24,col:'#ff9838',e:'💣'},{n:'FROST',c:45,r:46,rate:40,d:1,slow:90,col:'#7ff0ff',e:'❄️'}];
 let towers=[],mobs=[],shots=[],gold=80,lives=20,wave=0,toSpawn=0,spT=0,cur={x:3,y:5},type=0,brk=180,hurt=0;
 const wp=i=>[path[i][0]*CS+CS/2,OY+path[i][1]*CS+CS/2];
 g.update=()=>{const h=A.hit(0);if(h.l)cur.x=Math.max(0,cur.x-1);if(h.r)cur.x=Math.min(GW-1,cur.x+1);if(h.u)cur.y=Math.max(0,cur.y-1);if(h.d)cur.y=Math.min(GH-1,cur.y+1);if(A.mouse.t>0){cur.x=cl(Math.floor(A.mouse.x/CS),0,GW-1);cur.y=cl(Math.floor((A.mouse.y-OY)/CS),0,GH-1);}if(h.b){type=(type+1)%3;S('blip');}if(hurt)hurt--;
  if(h.a){const k=cur.x+','+cur.y,ex=towers.find(t=>t.x===cur.x&&t.y===cur.y),cx=cur.x*CS+CS/2,cy=OY+cur.y*CS+CS/2;if(ex){if(gold>=TT[ex.k].c&&ex.lv<3){gold-=TT[ex.k].c;ex.lv++;S('coin');fx.ring(cx,cy,'#ffcf3f',18,14);fx.spark(cx,cy,'#ffcf3f',8,2);}else S('lose');}else if(!onPath.has(k)&&gold>=TT[type].c){gold-=TT[type].c;towers.push({x:cur.x,y:cur.y,k:type,cd:0,lv:1,ang:-1.57,rc:0,bn:10});S('hit');fx.debris(cx,cy+6,'#8a7a5a',8,1.5);}else S('lose');}
  if(toSpawn===0&&!mobs.length){if(brk>0)brk--;else{wave++;if(wave>15){g.over='CASTLE SAVED! WIN';A.confetti();return;}toSpawn=6+wave*2;spT=0;brk=240;}}
  if(toSpawn>0&&--spT<=0){spT=Math.max(14,40-wave*2);toSpawn--;const boss=wave%5===0&&toSpawn===0;mobs.push({i:0,f:0,hp:(8+wave*6)*(boss?8:1),max:(8+wave*6)*(boss?8:1),sp:boss?.35:.5+wave*.02,slow:0,boss,x:CS/2,y:OY+2*CS+CS/2,fl:0});}
  for(const m of mobs){const s=m.sp*(m.slow>0?.45:1);if(m.slow>0)m.slow--;if(m.fl)m.fl--;m.f+=s/CS;while(m.f>=1&&m.i<path.length-1){m.f-=1;m.i++;}if(m.i>=path.length-1){m.gone=1;lives-=m.boss?5:1;S('lose');hurt=16;A.shake=4;fx.flash('#ff2040',5);if(lives<=0){g.over='CASTLE FELL ON WAVE '+wave;return;}}const a=wp(m.i),b=wp(Math.min(path.length-1,m.i+1));m.x=a[0]+(b[0]-a[0])*m.f;m.y=a[1]+(b[1]-a[1])*m.f;m.dx=Math.sign(b[0]-a[0])||m.dx||1;}
  for(const t of towers){if(t.rc>0)t.rc--;if(t.bn>0)t.bn--;if(t.cd>0){t.cd--;continue;}const T_=TT[t.k],tx=t.x*CS+CS/2,ty=OY+t.y*CS+CS/2,rng=T_.r+t.lv*6;const tgt=mobs.filter(m=>!m.gone&&m.hp>0&&Math.hypot(m.x-tx,m.y-ty)<rng).sort((a,b)=>(b.i+b.f)-(a.i+a.f))[0];if(tgt){t.cd=T_.rate;t.ang=Math.atan2(tgt.y-ty,tgt.x-tx);t.rc=5;shots.push({x:tx+Math.cos(t.ang)*8,y:ty-3+Math.sin(t.ang)*8,m:tgt,k:t.k,d:T_.d*t.lv,vx:0,vy:0});S(t.k===1?'boom':'shoot');}}
  for(const s of shots){const dx=s.m.x-s.x,dy=s.m.y-s.y,d=Math.hypot(dx,dy);if(d<5||s.m.gone){if(!s.m.gone){const hitList=s.k===1?mobs.filter(m=>Math.hypot(m.x-s.m.x,m.y-s.m.y)<TT[1].sp):[s.m];hitList.forEach(m=>{m.hp-=s.d;m.fl=5;if(s.k===2)m.slow=TT[2].slow;});if(s.k===1){A.burst(s.m.x,s.m.y,K.o,10,2);fx.ring(s.m.x,s.m.y,'#ffcf3f',TT[1].sp,14);fx.debris(s.m.x,s.m.y,'#5a4a3a',5,1.5);}else if(s.k===2)fx.spark(s.m.x,s.m.y,'#bff8ff',6,1.6);else fx.spark(s.m.x,s.m.y,'#ffffff',3,1.2);}s.done=1;continue;}s.vx=dx/d*5;s.vy=dy/d*5;s.x+=s.vx;s.y+=s.vy;}shots=shots.filter(s=>!s.done);
  mobs.forEach(m=>{if(m.hp<=0&&!m.gone){m.gone=1;gold+=m.boss?40:4+(wave/3|0);g.score+=m.boss?100:10;A.burst(m.x,m.y,m.boss?K.o:'#7ad050',m.boss?20:8,1.6);fx.debris(m.x,m.y,m.boss?'#c03030':'#4a8a30',m.boss?10:4,1.4);if(m.boss)A.shake=6;}});mobs=mobs.filter(m=>!m.gone);};
 const bgd=()=>X.cache('ctd_bg',()=>{const c=A.c;for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const px=x*CS,py=OY+y*CS,k=(x*7+y*13)%11;if(onPath.has(x+','+y)){X.vg(px,py,CS,CS,['#d8b878','#b8925a']);c.fillStyle='rgba(90,60,30,.35)';c.fillRect(px+(k*3)%16+1,py+(k*5)%15+2,2,2);c.fillRect(px+(k*7)%15+2,py+(k*2)%14+3,1.5,1.5);const ed='rgba(60,40,15,.45)';if(!onPath.has(x+','+(y-1)))c.fillStyle=ed,c.fillRect(px,py,CS,2);if(!onPath.has(x+','+(y+1)))c.fillStyle=ed,c.fillRect(px,py+CS-2,CS,2);if(!onPath.has((x-1)+','+y)&&x>0)c.fillStyle=ed,c.fillRect(px,py,2,CS);if(!onPath.has((x+1)+','+y)&&x<GW-1)c.fillStyle=ed,c.fillRect(px+CS-2,py,2,CS);}
   else{X.vg(px,py,CS,CS,(x+y)%2?['#5aa448','#4a9038']:['#62ac50','#529a40']);c.fillStyle='rgba(30,80,20,.5)';c.fillRect(px+(k*3)%17,py+(k*5)%16+2,1,3);c.fillRect(px+(k*7)%16+1,py+(k*4)%15+3,1,2);if(k===3)X.disc(px+6,py+8,1.5,'#ffe060');if(k===7)X.disc(px+13,py+12,1.5,'#ff80b0');}}
  X.ell(10,OY+2*CS+10,10,11,'#1a120a');X.ell(10,OY+2*CS+12,7,8,'#000');X.block(0,OY+2*CS-4,4,26,'#6a6a78',1);
  const cx=15*CS-4,cy=OY+9*CS;X.shadow(cx+10,cy+18,16,4,.4);X.block(cx-2,cy-6,24,24,'#a8a8b8',2);X.block(cx-6,cy-16,10,30,'#9898a8',2);X.block(cx+14,cy-16,10,30,'#9898a8',2);for(const tx of[cx-6,cx+14])for(let i=0;i<3;i++)X.rr(tx+i*4-.5,cy-20,3,4,.5,'#9898a8');X.rr(cx+6,cy+6,8,12,3,'#3a2414');X.stroke([[cx-1,cy-20],[cx-1,cy-30]],'#5a3a20',1);X.poly([[cx-1,cy-30],[cx+7,cy-27],[cx-1,cy-24]],'#ff3a4f');X.stroke([[cx+19,cy-20],[cx+19,cy-30]],'#5a3a20',1);X.poly([[cx+19,cy-30],[cx+27,cy-27],[cx+19,cy-24]],'#4dabff');});
 const tw=t=>{const x=t.x*CS+CS/2,y=OY+t.y*CS+CS/2,c=A.c,bn=t.bn/10,s=1+bn*.4;c.save();c.translate(x,y);c.scale(s,1/s);X.shadow(0,7,9,2.5,.4);X.block(-8,-3,16,11,t.k===2?'#7a8aa8':'#8a8a98',2);c.restore();const ca=Math.cos(t.ang),sa=Math.sin(t.ang),rc=t.rc*.6;
  if(t.k===0){X.disc(x,y-3,4,'#7a5030');X.stroke([[x-sa*7-ca*2,y-3+ca*7-sa*2],[x+ca*3,y-3+sa*3],[x+sa*7-ca*2,y-3-ca*7-sa*2]],'#c08040',2);X.stroke([[x-ca*(3+rc),y-3-sa*(3+rc)],[x+ca*8,y-3+sa*8]],'#e8d8b0',1.2);}
  else if(t.k===1){X.stroke([[x,y-3],[x+ca*(9-rc),y-3+sa*(9-rc)]],'#2a2a30',5,'butt');X.orb(x,y-3,5.5,'#4a4a56');if(t.rc>3)X.glow(x+ca*10,y-3+sa*10,6,'#ffcf3f',.8);}
  else{if(lo())X.glow(x,y-6,12,'#7ff0ff',.35+.15*Math.sin(A.t*.1+x));X.gem(x,y-6,12,'#7ff0ff');}
  for(let i=0;i<t.lv;i++)X.disc(x-5+i*5,y+6,1.6,'#ffcf3f');};
 g.draw=()=>{bgd();const c=A.c;towers.forEach(tw);
  mobs.forEach(m=>{const r=m.boss?9:5.5,b=Math.abs(Math.sin(A.t*.25+m.i*1.3))*1.6,col=m.fl?'#ffffff':m.boss?'#c83030':m.slow>0?'#8ad0e0':'#5aa040';X.shadow(m.x,m.y+r*.9,r,2,.35);c.fillStyle='#2a1a10';c.fillRect(m.x-r*.5+Math.sin(A.t*.3)*1,m.y+r*.4-b,2,3);c.fillRect(m.x+r*.3-Math.sin(A.t*.3)*1,m.y+r*.4-b,2,3);X.orb(m.x,m.y-b,r,col);X.disc(m.x+m.dx*r*.35,m.y-b-r*.2,r*.28,'#fff');X.disc(m.x+m.dx*r*.45,m.y-b-r*.2,r*.13,'#000');if(m.boss){X.poly([[m.x-6,m.y-b-7],[m.x-3,m.y-b-14],[m.x-1,m.y-b-8]],'#ffe0a0');X.poly([[m.x+6,m.y-b-7],[m.x+3,m.y-b-14],[m.x+1,m.y-b-8]],'#ffe0a0');}if(m.hp<m.max){X.rr(m.x-8,m.y-r-6,16,3,1,'rgba(0,0,0,.6)');X.rr(m.x-8,m.y-r-6,16*Math.max(0,m.hp)/m.max,3,1,m.slow>0?'#7ff0ff':'#ff4f6d');}});
  shots.forEach(s=>{if(s.k===0)X.stroke([[s.x-s.vx*1.4,s.y-s.vy*1.4],[s.x,s.y]],'#fff3d6',1.3);else if(s.k===1){X.shadow(s.x,s.y+5,3,1,.3);X.orb(s.x,s.y,3,'#3a3a44');}else{if(lo())X.glow(s.x,s.y,7,'#7ff0ff',.7);X.disc(s.x,s.y,2,'#ffffff');}});
  const ct=towers.find(t=>t.x===cur.x&&t.y===cur.y),ok=ct?ct.lv<3&&gold>=TT[ct.k].c:!onPath.has(cur.x+','+cur.y)&&gold>=TT[type].c,ccx=cur.x*CS+CS/2,ccy=OY+cur.y*CS+CS/2,rr=ct?TT[ct.k].r+ct.lv*6:TT[type].r+6;c.globalAlpha=.12;X.disc(ccx,ccy,rr,ok?'#ffffff':'#ff4f6d');c.globalAlpha=1;A.ring(ccx,ccy,rr,'rgba(255,255,255,.35)');const pc=.5+.5*Math.sin(A.t*.2);X.rrs(cur.x*CS+.5,OY+cur.y*CS+.5,CS-1,CS-1,3,ok?'rgba(255,255,255,'+(.6+pc*.4)+')':'#ff4f6d',1.5);if(!ct&&ok&&!onPath.has(cur.x+','+cur.y)){c.globalAlpha=.6;E(TT[type].e,ccx,ccy,12);c.globalAlpha=1;}
  if(toSpawn===0&&!mobs.length&&brk>0&&wave<15)X.ot('WAVE '+(wave+1)+' IN '+Math.ceil(brk/60),160,130,'#fff3d6',2,'c');
  fx.draw();X.bar('','','');X.orb(9,8,4,'#ffcf3f');X.ot(gold,16,4,'#ffcf3f',2);X.heart(66,7,1,hurt%4>1?'#ffffff':'#ff4f6d');X.ot(lives,74,4,'#ff4f6d',2);T('WAVE '+Math.max(1,wave)+'/15',104,7,'#fff3d6',1);const tt=TT[ct?ct.k:type];E(tt.e,W-58-(ct?28:0),8,10);T((ct?'UPGRADE ':'')+tt.n+' '+tt.c,W-6,7,gold>=tt.c?'#2fd6c3':'#8d86b8',1,'r');};
 return g;}});

/* ---- JELLY MATCH: match-3 with power-ups ---- */
const JC=['🍬','🍭','🍫','🍩','🍪','🧁'],JCOL=['#ff5a8a','#ff8ad0','#b0683a','#ffa070','#e0b070','#ff80c0'];
A.add({id:'jellymatch',name:'JELLY MATCH',cat:'PUZZLE',how:'A PICKS A SWEET, AN ARROW SWAPS IT. MATCH 3+. 4 = STRIPED, 5 = COLOUR BOMB. 25 MOVES.',make(){
 const g={over:null,score:0},N=8,CS=26,OX=56,OY=16,fx=X.fx();let b=[],c={x:3,y:3},held=false,moves=25,target=3000,busy=0,level=1,wig=0,chainT=0,chainN=0,prevT=0;
 const cell=()=>({k:ri(6),sp:0,dy:0,ox:0,oy:0});for(let i=0;i<N*N;i++)b.push(cell());const at=(x,y)=>x>=0&&y>=0&&x<N&&y<N?b[y*N+x]:null;
 const findRuns=()=>{const hit=new Set(),specials=[];for(let y=0;y<N;y++)for(let x=0;x<N;){let l=1;while(x+l<N&&at(x+l,y).k===at(x,y).k&&at(x,y).k>=0)l++;if(l>=3){for(let i=0;i<l;i++)hit.add(y*N+x+i);if(l>=4)specials.push({i:y*N+x+1,sp:l>=5?3:1,k:at(x,y).k});}x+=l;}
  for(let x=0;x<N;x++)for(let y=0;y<N;){let l=1;while(y+l<N&&at(x,y+l).k===at(x,y).k&&at(x,y).k>=0)l++;if(l>=3){for(let i=0;i<l;i++)hit.add((y+i)*N+x);if(l>=4)specials.push({i:(y+1)*N+x,sp:l>=5?3:2,k:at(x,y).k});}y+=l;}return{hit,specials};};
 while(findRuns().hit.size){findRuns().hit.forEach(i=>b[i]=cell());}
 const blast=(set)=>{let more=true;while(more){more=false;[...set].forEach(i=>{const s=b[i];if(s.sp===1){s.sp=0;fx.flash('#ffffff',4);for(let x=0;x<N;x++)if(!set.has((i/N|0)*N+x)){set.add((i/N|0)*N+x);more=true;}}if(s.sp===2){s.sp=0;fx.flash('#ffffff',4);for(let y=0;y<N;y++)if(!set.has(y*N+i%N)){set.add(y*N+i%N);more=true;}}});}};
 const pop=(set)=>{let lx=160,ly=120;set.forEach(i=>{const q=b[i],px=OX+(i%N)*CS+CS/2,py=OY+((i/N)|0)*CS+CS/2;if(q.k>=0&&q.k<6)fx.spark(px,py,JCOL[q.k],4,1.8);fx.ring(px,py,'#ffffff',10,10);lx=px;ly=py;});A.burst(lx,ly,K.p,6,1.5);};
 const resolve=(chain)=>{const{hit,specials}=findRuns();if(!hit.size)return false;blast(hit);g.score+=hit.size*20*chain;S(chain>1?'score':'coin');pop(hit);if(chain>1){chainN++;chainT=40;}const keep=specials.filter(s=>hit.has(s.i));hit.forEach(i=>b[i].k=-1);keep.forEach(s=>{b[s.i]={k:s.sp===3?6:s.k,sp:s.sp,dy:0,ox:0,oy:0};});
  for(let x=0;x<N;x++){const col=[];for(let y=N-1;y>=0;y--)if(b[y*N+x].k!==-1)col.push(b[y*N+x]);let y=N-1;for(const q of col){b[y*N+x]=q;y--;}const gap=y+1;for(;y>=0;y--){const n=cell();n.dy=-(gap)*CS;b[y*N+x]=n;}for(let yy=0;yy<N;yy++){const q=b[yy*N+x];q.dy=Math.min(q.dy,0);}}return true;};
 g.update=()=>{b.forEach(q=>{if(q.dy<0)q.dy=Math.min(0,q.dy+6);q.ox*=.6;q.oy*=.6;if(Math.abs(q.ox)<.3)q.ox=0;if(Math.abs(q.oy)<.3)q.oy=0;});if(wig)wig--;if(chainT)chainT--;else chainN=0;if(busy>0){busy--;if(busy===0){let ch=2;if(resolve(ch)){busy=14;}else if(g.score>=target){S('win');A.confetti();fx.flash('#ffd6e8',10);level++;prevT=target;target+=3000+level*1000;moves+=20;}else if(moves<=0)g.over=g.score>=target?'SWEET! WIN':'OUT OF MOVES';}return;}
  const h=A.hit(0);if(!held){if(h.l)c.x=Math.max(0,c.x-1);if(h.r)c.x=Math.min(N-1,c.x+1);if(h.u)c.y=Math.max(0,c.y-1);if(h.d)c.y=Math.min(N-1,c.y+1);if(h.a){held=true;S('blip');}return;}
  const d=h.l?[-1,0]:h.r?[1,0]:h.u?[0,-1]:h.d?[0,1]:null;if(h.a||h.b){held=false;return;}if(!d)return;const nx=c.x+d[0],ny=c.y+d[1];if(!at(nx,ny)){held=false;return;}const i=c.y*N+c.x,j=ny*N+nx;held=false;
  if(b[i].sp===3||b[j].sp===3){const bomb=b[i].sp===3?i:j,other=bomb===i?j:i,kk=b[other].k;const set=new Set([bomb]);b.forEach((q,k)=>{if(q.k===kk)set.add(k);});blast(set);g.score+=set.size*40;pop(set);set.forEach(k=>b[k].k=-1);S('boom');A.shake=6;fx.flash('#ffffff',10);moves--;
   for(let x=0;x<N;x++){const col=[];for(let y=N-1;y>=0;y--)if(b[y*N+x].k!==-1)col.push(b[y*N+x]);let y=N-1;for(const q of col){b[y*N+x]=q;y--;}for(;y>=0;y--){const n=cell();n.dy=-CS*2;b[y*N+x]=n;}}busy=14;return;}
  [b[i],b[j]]=[b[j],b[i]];if(findRuns().hit.size){moves--;b[i].ox=d[0]*CS;b[i].oy=d[1]*CS;b[j].ox=-d[0]*CS;b[j].oy=-d[1]*CS;c.x=nx;c.y=ny;resolve(1);busy=14;}else{[b[i],b[j]]=[b[j],b[i]];S('lose');wig=14;}};
 g.draw=()=>{X.cache('jm_bg',()=>{X.sky(['#ffd0e6','#ffb8d8','#f8a0c8']);const c=A.c;c.fillStyle='rgba(255,255,255,.18)';for(let i=-30;i<40;i++)X.poly([[i*16,0],[i*16+8,0],[i*16+8-H*.5,H],[i*16-H*.5,H]],'rgba(255,255,255,.12)');for(let i=0;i<30;i++)X.disc((i*97)%W,(i*61)%H,2+(i%3),'rgba(255,255,255,.35)');
   X.shadow(OX+N*CS/2,OY+N*CS+6,N*CS*.55,6,.25);X.rr(OX-6,OY-6,N*CS+12,N*CS+12,8,X.lg(0,OY,0,OY+N*CS,['#ffffff','#ffe6f2']));X.rrs(OX-6.5,OY-6.5,N*CS+13,N*CS+13,8,'#e06aa0',1.5);for(let y=0;y<N;y++)for(let x=0;x<N;x++)X.rr(OX+x*CS+1,OY+y*CS+1,CS-2,CS-2,4,(x+y)%2?'rgba(255,170,210,.32)':'rgba(255,215,235,.4)');
   X.panel(266,14,50,104,'#ff4f9a');X.panel(4,14,48,104,'#ff4f9a');X.vignette(.25);});
  const cc=A.c;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=b[y*N+x];if(q.k<0)continue;const sel=x===c.x&&y===c.y,wx=sel&&wig?Math.sin(wig*1.6)*3:0,px=OX+x*CS+CS/2+q.ox+wx,py=OY+y*CS+CS/2+q.dy+q.oy+(sel&&held?Math.sin(A.t*.4)*1.5:0);if(py<OY-CS)continue;
   if(q.sp===3){if(lo())X.glow(px,py,16,'#ffffff',.5);X.orb(px,py,10,'#3a2a48');for(let k=0;k<6;k++)X.disc(px+Math.cos(k+A.t*.1)*6,py+Math.sin(k+A.t*.1)*6,2,['#ff4f6d','#ffcf3f','#3dff8b','#2fd6c3','#ff4f9a','#ff9838'][k]);continue;}
   X.disc(px,py+2,10,X.rgba(JCOL[q.k],.25));E(JC[q.k],px,py,20);if(q.sp===1||q.sp===2){const v=q.sp===1;cc.save();cc.beginPath();cc.arc(px,py,10,0,6.283);if(cc.clip)cc.clip();for(let k=-3;k<=3;k++){const o=k*5+((A.t*.4)%5);v?X.rr(px-11,py+o-1,22,2,1,'rgba(255,255,255,.85)'):X.rr(px+o-1,py-11,2,22,1,'rgba(255,255,255,.85)');}cc.restore();if(lo())X.glow(px,py,14,'#ffffff',.3);}}
  const pc=.5+.5*Math.sin(A.t*.2);X.rrs(OX+c.x*CS+.5,OY+c.y*CS+.5,CS-1,CS-1,5,held?'#ff3a6a':'rgba(140,40,100,'+(.5+pc*.5)+')',held?2.5:1.5);if(held)for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const ex=c.x+dx,ey=c.y+dy;if(at(ex,ey)){const tx=OX+c.x*CS+CS/2+dx*CS*.62,ty=OY+c.y*CS+CS/2+dy*CS*.62;X.disc(tx,ty,2,'#ff3a6a');}}
  X.ot('SCORE',291,20,'#ffd6e8',1,'c');X.ot(g.score,291,32,'#fff3d6',1,'c');X.ot('TARGET',291,52,'#ffd6e8',1,'c');X.ot(target,291,64,'#ffcf3f',1,'c');X.meter(272,78,38,7,(g.score-prevT)/(target-prevT),'#ff4f9a');X.ot('LV '+level,291,96,'#2fd6c3',1,'c');
  X.ot('MOVES',28,20,'#ffd6e8',1,'c');X.ot(moves,28,36,moves<5?'#ff4f6d':'#fff3d6',3,'c');if(moves<5&&A.t%30<15&&lo())X.glow(28,44,20,'#ff4f6d',.3);if(chainN>0)X.ot('X'+(chainN+1),28,80,'#ffcf3f',2,'c');
  fx.draw();};
 return g;}});

/* ---- WORM ARENA: slither-style ---- */
A.add({id:'wormarena',name:'WORM ARENA',cat:'ACTION',mouse:1,how:'STEER WITH LEFT/RIGHT OR THE MOUSE, HOLD A TO BOOST. EAT ORBS, CUT OFF WORMS. 3 LIVES.',make(){
 const g={over:null,score:0},AR=420,fx=X.fx();let worms=[],food=[],t=0,lives=3,inv=0,kills=0;const FC=['#ff4f6d','#ffcf3f','#2fd6c3','#ff4f9a','#3dff8b'];const mkW=(x,y,col,ai)=>({pts:Array.from({length:14},()=>({x,y})),a:rnd(6.28),len:14,col,ai,dead:false,boost:false});
 worms.push(mkW(0,0,'#2fd6c3',false));for(let i=0;i<6;i++)worms.push(mkW(rnd(600)-300,rnd(600)-300,['#ff4f9a','#ff9838','#3dff8b','#ffcf3f','#b070ff','#ff4f6d'][i],true));for(let i=0;i<160;i++)food.push({x:rnd(800)-400,y:rnd(800)-400,v:1,c:FC[ri(5)],ph:rnd(6)});
 const me=()=>worms[0];
 g._s=()=>({lives,inv,kills,len:me().len});
 g.update=()=>{t++;if(inv)inv--;const camx=me().pts[0].x-160,camy=me().pts[0].y-120;for(const w of worms){if(w.dead)continue;const hd=w.pts[0];if(w.ai){let tgt=null,bd=1e9;for(const f of food){const d=(f.x-hd.x)**2+(f.y-hd.y)**2;if(d<bd){bd=d;tgt=f;}}let want=tgt?Math.atan2(tgt.y-hd.y,tgt.x-hd.x):w.a;for(const o of worms){if(o===w||o.dead)continue;for(const p of o.pts){if((p.x-hd.x)**2+(p.y-hd.y)**2<900){want=Math.atan2(hd.y-p.y,hd.x-p.x);break;}}}if(Math.hypot(hd.x,hd.y)>AR-40)want=Math.atan2(-hd.y,-hd.x);let da=want-w.a;while(da>3.14)da-=6.28;while(da<-3.14)da+=6.28;w.a+=cl(da,-.08,.08);w.boost=false;}
   else{const k=A.in(0);if(A.mouse.t>0){const want=Math.atan2(A.mouse.y-120,A.mouse.x-160);let da=want-w.a;while(da>3.14)da-=6.28;while(da<-3.14)da+=6.28;w.a+=cl(da,-.1,.1);}else w.a+=ax(k)*.085;w.boost=(k.a||A.mouse.down)&&w.len>12;}
   const sp=w.boost?3.2:1.9;const nh={x:hd.x+Math.cos(w.a)*sp,y:hd.y+Math.sin(w.a)*sp};w.pts.unshift(nh);while(w.pts.length>w.len)w.pts.pop();if(w.boost&&t%8===0){w.len--;const tl=w.pts[w.pts.length-1];food.push({x:tl.x,y:tl.y,v:1,c:w.col,ph:0});}
   food=food.filter(f=>{if((f.x-nh.x)**2+(f.y-nh.y)**2<70){w.len+=f.v;if(!w.ai){g.score+=f.v;if(f.v>1||t%3===0)fx.spark(nh.x-camx,nh.y-camy,f.c,3,1.4);}return false;}return true;});if(Math.hypot(nh.x,nh.y)>AR){if(!w.ai&&inv){w.a=Math.atan2(-nh.y,-nh.x);}else kill(w,camx,camy);}
   for(const o of worms){if(o===w||o.dead)continue;for(let i=2;i<o.pts.length;i+=2){const p=o.pts[i];if((p.x-nh.x)**2+(p.y-nh.y)**2<40){if(!w.ai&&inv)break;if(w.ai&&o===worms[0]){kills++;g.score+=10;fx.pop(nh.x-camx,nh.y-camy-14,'CUT OFF +10',K.y);}kill(w,camx,camy);break;}}if(w.dead)break;}}
  while(food.length<160)food.push({x:rnd(800)-400,y:rnd(800)-400,v:1,c:FC[ri(5)],ph:rnd(6)});worms.forEach((w,i)=>{if(w.dead&&w.ai&&(w.respawn=(w.respawn||0)+1)>180)worms[i]=mkW(rnd(600)-300,rnd(600)-300,w.col,true);});};
 const kill=(w,cx,cy)=>{w.dead=true;w.pts.forEach((p,i)=>{if(i%2===0)food.push({x:p.x+rnd(6)-3,y:p.y+rnd(6)-3,v:2,c:w.col,ph:rnd(6)});});const h=w.pts[0];fx.spark(h.x-cx,h.y-cy,w.col,14,3);fx.ring(h.x-cx,h.y-cy,'#ffffff',30,16);if(w===worms[0]){S('boom');A.shake=8;lives--;if(lives<=0)g.over='LENGTH '+w.len;else{const nw=mkW(rnd(300)-150,rnd(300)-150,w.col,false);nw.len=Math.max(14,w.len>>1);worms[0]=nw;inv=120;fx.pop(160,90,lives===1?'LAST LIFE!':'RESPAWN - '+lives+' LIVES','#ff6a6a');}}else{S('hit');if(Math.hypot(h.x-cx-160,h.y-cy-120)<200)A.shake=3;}};
 g.draw=()=>{X.cache('wa_bg2',()=>{X.sky(['#0c0a1c','#08081a','#04040c']);X.glow(70,60,120,'#5a2a9a',.18);X.glow(260,190,140,'#1a6a8a',.16);X.stars(90,4,0,0,H,.5);});
  const c=A.c,hd=me().pts[0],cx=hd.x-160,cy=hd.y-120;
  // parallax: far nebula clouds and stars drift at a fraction of the camera speed, so the arena reads as deep space
  for(let i=0;i<7;i++){const px=(((i*173-cx*.25)%520)+520)%520-100,py=(((i*97-cy*.25)%420)+420)%420-90;X.glow(px,py,60+(i%3)*24,['#5a2ab0','#1a7aa0','#2a4ab0'][i%3],.09);}
  X.stars(40,9,cx*.5,cy*.5,H,.8);
  // hex floor: one stroked lattice path plus glowing nodes, scrolled with the world
  {const hw=22,hh=19,ox=((-cx%(hw*3))+hw*3)%(hw*3)-hw*3,oy=((-cy%(hh*2))+hh*2)%(hh*2)-hh*2;c.strokeStyle='rgba(130,120,240,.17)';c.lineWidth=.8;c.beginPath();
   for(let y=oy;y<H+hh*2;y+=hh*2)for(let x=ox;x<W+hw*3;x+=hw*3)for(const[dx,dy]of[[0,0],[hw*1.5,hh]]){const X0=x+dx,Y0=y+dy;c.moveTo(X0-hw/2,Y0-hh);c.lineTo(X0+hw/2,Y0-hh);c.lineTo(X0+hw,Y0);c.lineTo(X0+hw/2,Y0+hh);}c.stroke();
   c.fillStyle='rgba(170,160,255,.22)';for(let y=oy;y<H+hh*2;y+=hh*2)for(let x=ox;x<W+hw*3;x+=hw*3){c.fillRect(x+hw-.6,y-.6,1.2,1.2);c.fillRect(x+hw*1.5+hw-.6,y+hh-.6,1.2,1.2);}}
  // outside the arena: a dim red haze, and an energy fence with running pulses
  c.fillStyle='rgba(60,0,16,.45)';c.beginPath();c.rect(0,0,W,H);c.arc(-cx,-cy,AR,0,6.283,true);c.fill();
  c.lineWidth=12;c.strokeStyle='rgba(255,60,90,.12)';c.beginPath();c.arc(-cx,-cy,AR+4,0,6.283);c.stroke();c.lineWidth=3;c.strokeStyle='#ff4f6d';c.beginPath();c.arc(-cx,-cy,AR,0,6.283);c.stroke();
  if(c.setLineDash){c.setLineDash([6,18]);c.lineDashOffset=-A.t*.8;c.lineWidth=2;c.strokeStyle='#ffd0dc';c.beginPath();c.arc(-cx,-cy,AR,0,6.283);c.stroke();c.setLineDash([]);c.lineDashOffset=0;}c.lineWidth=1;
  food.forEach(f=>{const x=f.x-cx,y=f.y-cy;if(x>-6&&x<W+6&&y>-6&&y<H+6){const r=1.8+f.v+Math.sin(A.t*.1+f.ph)*.5;if(hi())X.glow(x,y,r*3,f.c,.35);X.disc(x,y,r,f.c);c.fillStyle='rgba(255,255,255,.7)';c.fillRect(x-r*.4,y-r*.4,1,1);}});
  worms.forEach(w=>{if(w.dead||(!w.ai&&inv&&A.t%8<4))return;const r=4+Math.min(6,w.len/30),dk=X.lt(w.col,.45);for(let i=w.pts.length-1;i>=0;i-=2){const p=w.pts[i],x=p.x-cx,y=p.y-cy;if(x<-12||x>W+12||y<-12||y>H+12)continue;if(w.boost&&lo())X.glow(x,y,r*2.2,w.col,.25);X.disc(x,y,r+1,dk);X.disc(x,y,r,(i>>1)%3===0?X.lt(w.col,1.2):w.col);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(x-r*.5,y-r*.6,r*.6,r*.35);}
   const h=w.pts[0],hx=h.x-cx,hy=h.y-cy;X.disc(hx,hy,r+2,dk);X.disc(hx,hy,r+1,w.col);for(const s of[.55,-.55]){const ex=hx+Math.cos(w.a+s)*r*.7,ey=hy+Math.sin(w.a+s)*r*.7;X.disc(ex,ey,2.4,'#fff');X.disc(ex+Math.cos(w.a)*1,ey+Math.sin(w.a)*1,1.2,'#000');}});
  fx.draw();X.bar('LENGTH '+me().len,'CUTS '+kills,'');for(let i=0;i<3;i++)X.heart(10+i*12,28,1.1,i<lives?'#ff4f6d':'rgba(255,255,255,.2)');const top=worms.filter(w=>!w.dead).sort((a,b)=>b.len-a.len).slice(0,3);X.panel(232,20,84,36,null);top.forEach((w,i)=>{X.disc(240,26+i*10+2,2.5,w.col);T((i+1)+'. '+(w.ai?'CPU':'YOU')+' '+w.len,246,25+i*10,w.ai?'#fff3d6':'#ffcf3f',1);});
  const mx=294,my=82,mr=20;X.disc(mx,my,mr+2,'rgba(10,8,30,.75)');A.ring(mx,my,mr,'rgba(255,79,109,.7)');worms.forEach(w=>{if(w.dead)return;const p=w.pts[0];X.disc(mx+p.x/AR*mr,my+p.y/AR*mr,w.ai?1.3:2,w.col);});};
 return g;}});

/* ---- WORD GUESS ---- */
const WORDS='APPLE BEACH BRAIN BREAD BRUSH CHAIR CHEST CHORD CLICK CLOCK CLOUD DANCE DIARY DRINK EARTH FEAST FIELD FLAME FRUIT GHOST GLASS GRAPE GREEN HEART HOUSE JUICE LASER LEMON LIGHT MAGIC MONEY MUSIC NIGHT OCEAN PAINT PARTY PHONE PIANO PIXEL PLANE PLANT PLATE QUEEN RADIO RIVER ROBOT SCALE SHEEP SHIRT SMILE SNAKE SPACE SPOON STAGE STONE STORM SUGAR TABLE TIGER TOAST TOWER TRAIN TRUCK WATER WHALE WORLD ZEBRA BLAZE CRANE DRIFT EAGLE FROST GLOBE HONEY IVORY JOKER KNIFE LUNAR MANGO NOBLE OLIVE PEARL QUEST RANCH SOLAR THUMB ULTRA VIVID WALTZ YACHT ARENA BONUS CANDY DELTA EMBER FLUTE GIANT HABIT INDEX JELLY KOALA LLAMA METRO NINJA ORBIT PANDA QUILT RHINO SALSA TANGO UNITY VAPOR WHEAT'.split(' ');
A.add({id:'wordguess',name:'WORD GUESS',cat:'PUZZLE',typing:1,tags:'wordle word guess five letter code cipher',story:'A SPY TELEGRAM, SCRAMBLED. CRACK EACH CODE WORD BEFORE THE RADIO GOES QUIET.',how:'TYPE A 5-LETTER WORD, ENTER. GREEN = RIGHT SPOT, YELLOW = IN THE WORD. 6 TRIES.',make(){
 /* round 37: a radio operator's desk at night, brass cipher board, typewriter keys, Morse the cat, time bonus and streak multiplier */
 const g={over:null,score:0},KB=['QWERTYUIOP','ASDFGHJKL>','ZXCVBNM<'],fx=X.fx();let ans=WORDS[ri(WORDS.length)],rows=[],curW='',kc={x:0,y:0},used={},round=1,msg='',mt=0,streak=0,rt=99,shk=0,typ=0,kp=null,wt=0,cat={mood:0,t:0,jump:0},solvedT=0,lastPts=0;
 const TC=['#4a4a58','#d8a838','#3caa58'],TX=110,TY=8,TS=21,BX=96,BW=128;
 const mark=w=>{const res=Array(5).fill(0),a=ans.split('');for(let i=0;i<5;i++)if(w[i]===a[i]){res[i]=2;a[i]='';}for(let i=0;i<5;i++)if(!res[i]){const j=a.indexOf(w[i]);if(j>=0){res[i]=1;a[j]='';}}return res;};
 const mood=(m,t)=>{cat.mood=m;cat.t=t||70;};
 const key=ch=>{kp={ch,t:8};if(ch==='<'){curW=curW.slice(0,-1);S('blip');return;}
  if(ch==='>'){if(curW.length<5){msg='NEED 5 LETTERS';mt=40;shk=14;S('lose');mood(-1,40);return;}const r=mark(curW);rows.push({w:curW,r});rt=0;curW.split('').forEach((c,i)=>used[c]=Math.max(used[c]||0,r[i]+1));S(r.every(v=>v===2)?'win':'hit');
   if(r.every(v=>v===2)){streak++;const base=(7-rows.length)*100,tb=Math.max(0,200-Math.floor(wt/30)*5),mul=1+(streak-1)*.25;lastPts=Math.round((base+tb)*mul);g.score+=lastPts;msg='DECODED IN '+rows.length;mt=110;solvedT=110;A.confetti();cat.jump=24;mood(1,110);
    for(let i=0;i<5;i++)fx.spark(TX+i*TS+9.5,TY+(rows.length-1)*23+10,'#7dffa0',10,2.4);fx.ring(160,TY+(rows.length-1)*23+10,'#ffffff',60,22);fx.flash('#3caa58',6);}
   else if(rows.length>=6){msg='IT WAS '+ans;mt=130;g.fail=1;shk=14;mood(-2,130);A.shake=5;S('lose');}
   else{const n=r.filter(v=>v===2).length,y=r.filter(v=>v===1).length,pts=n*5+y*2;if(pts){g.score+=pts;fx.pop(160,TY+(rows.length-1)*23+10,'INTEL +'+pts,'#ffcf3f');}mood(n>=3?1:n?0:-1,50);}curW='';return;}
  if(curW.length<5){curW+=ch;typ=6;S('blip');}};
 g.update=()=>{rt++;wt++;if(shk)shk--;if(typ)typ--;if(cat.t>0&&--cat.t===0)cat.mood=0;if(cat.jump>0)cat.jump--;if(solvedT>0)solvedT--;if(kp&&--kp.t<=0)kp=null;
  if(mt>0){if(--mt===0&&(g.fail||rows.length&&rows[rows.length-1].r.every(v=>v===2))){if(g.fail){g.over='STREAK '+streak+' · '+g.score+' PTS';return;}round++;ans=WORDS[ri(WORDS.length)];rows=[];used={};wt=0;}if(rows.length&&rows[rows.length-1].r.every(v=>v===2)||g.fail)return;}
  if(A.mouse.t>=239){KB.forEach((row,y)=>[...row].forEach((ch,x)=>{const p=kpos(x,y);if(Math.abs(A.mouse.x-p[0])<p[2]/2+1&&Math.abs(A.mouse.y-p[1])<11)kc={x,y};}));}
  while(A.typed.length)key(A.typed.shift());const h=A.hit(0);if(h.l)kc.x=(kc.x+KB[kc.y].length-1)%KB[kc.y].length;if(h.r)kc.x=(kc.x+1)%KB[kc.y].length;if(h.u){kc.y=(kc.y+2)%3;kc.x=Math.min(kc.x,KB[kc.y].length-1);}if(h.d){kc.y=(kc.y+1)%3;kc.x=Math.min(kc.x,KB[kc.y].length-1);}if(h.a){const ch=KB[kc.y][kc.x];key(ch);if(ch!=='<'&&ch!=='>'&&curW.length===5)kc={x:9,y:1};}if(h.b)key('<');};
 const kpos=(x,y)=>{const ch=KB[y][x],wide=ch==='>'||ch==='<';return[24+x*28+(y===1?7:y===2?21:0)+(wide?6:0),166+y*24,wide?34:22];};
 // ---------- art ----------
 const bg=()=>{const c=A.c;
  // wall: deep teal paper with stripes and a picture rail
  X.vg(0,0,W,130,['#0e2a2c','#163a3a','#0c2224']);for(let x=0;x<W;x+=8){c.fillStyle=(x/8)%2?'rgba(255,255,255,.025)':'rgba(0,0,0,.08)';c.fillRect(x,0,8,124);}for(let i=0;i<120;i++){c.fillStyle='rgba(200,255,240,.04)';c.fillRect((i*37)%W+2,(i*53)%118,2,2);}
  X.vg(0,14,W,3,['#5a3a22','#2a180c']);
  // window at right: rain, harbour lights, lighthouse
  X.rr(232,24,82,74,3,'#2a180c');X.vg(236,28,74,66,['#0a1022','#16244a','#2a3a64']);c.save();c.beginPath();c.rect(236,28,74,66);c.clip();X.stars(20,4,0,0,60,.5);X.hills(78,6,'#0c1428',0,.05,2);
  c.fillStyle='#101830';c.fillRect(236,78,74,16);for(let i=0;i<14;i++){const lx=238+i*5.3,col=i%3?'#ffcf7a':'#ff8a5a';X.glow(lx,79,4,col,.5);c.fillStyle=X.rgba(col,.35);c.fillRect(lx,81,1,10);}
  c.fillStyle='#0a0e1a';c.fillRect(292,52,6,26);X.poly([[291,52],[299,52],[297,46],[293,46]],'#1a2238');X.disc(295,46,2,'#fff6c8');c.restore();
  c.fillStyle='#3a2414';c.fillRect(272,28,2,66);c.fillRect(236,60,74,2);X.vg(228,96,90,5,['#6a4428','#2a180c']);
  // radio set at left with a dial
  X.shadow(48,112,44,4,.5);X.rr(8,62,80,48,5,X.lg(0,62,0,110,['#6a3a1c','#4a2410','#2a1408']));X.rrs(8.5,62.5,79,47,5,'rgba(255,220,160,.25)',1);
  X.rr(14,68,46,22,3,'#1a0e06');X.rr(16,70,42,18,2,X.lg(0,70,0,88,['#ffe8a8','#e8b060']));c.fillStyle='rgba(90,50,10,.6)';for(let i=0;i<9;i++)c.fillRect(19+i*4.5,74,.8,i%2?3:5);T('AM  FM',37,82,'rgba(90,50,10,.8)',1,'c');
  for(let i=0;i<6;i++){c.fillStyle='rgba(0,0,0,.5)';c.fillRect(64,68+i*3.4,18,1.6);}X.disc(70,98,5,X.rg(68,96,0,70,98,5,['#d8c8a8','#6a5a40']));X.disc(82,98,4,X.rg(80,96,0,82,98,4,['#d8c8a8','#6a5a40']));X.rr(14,94,46,10,2,'#2a1408');T('OPERATOR',37,96,'#c89860',1,'c');
  c.strokeStyle='#2a1a10';c.lineWidth=1.2;c.beginPath();c.moveTo(78,62);c.lineTo(90,26);c.stroke();X.disc(90,26,1.8,'#c8c8d0');
  // desk lamp glow
  X.glow(160,60,150,'#ffc070',.12);
  // desk
  X.vg(0,112,W,H-112,['#5a3418','#3e220e','#24120a']);X.wood(0,114,W,40,'rgba(90,50,22,0)');c.fillStyle='rgba(255,220,170,.22)';c.fillRect(0,112,W,1.2);c.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<14;i++)c.fillRect(0,118+i*9,W,.6);
  // brass cipher board frame
  X.shadow(160,150,72,6,.55);X.rr(BX,1,BW,146,9,X.lg(BX,0,BX+BW,0,['#6a4a1a','#d8a850','#f8d890','#b88838','#5a3a12']));X.rr(BX+4,4,BW-8,140,6,X.lg(0,4,0,144,['#1a1c2a','#121420','#0a0c14']));
  for(const yy of[6,140])for(const xx of[BX+6,BX+BW-6])X.disc(xx,yy,1.6,'#f8e0a0');
  for(let r=0;r<6;r++){X.disc(BX+8,TY+r*23+10,1.4,'rgba(255,220,140,.25)');}
  // typewriter base for the keyboard
  X.shadow(160,236,150,6,.5);X.rr(6,150,308,88,10,X.lg(0,150,0,238,['#3a3e48','#24272e','#14161a']));X.rrs(6.5,150.5,307,87,10,'rgba(255,255,255,.14)',1);X.rr(12,153,296,2,1,'rgba(255,255,255,.12)');
  X.rr(268,222,40,10,2,'#c8a050');T('CIPHER-5',288,224,'#2a1a0a',1,'c');
  X.vignette(.45);};
 const drawCat=(x,y)=>{const c=A.c,m=cat.mood,j=cat.jump>0?Math.sin(cat.jump/24*Math.PI)*12:0,by=y-j,tail=Math.sin(A.t*(m<0?.25:.07))*(m<0?6:4);
  X.shadow(x,y+1,14,2.5,.4);
  c.strokeStyle='#14141c';c.lineWidth=3.2;c.lineCap='round';c.beginPath();c.moveTo(x+9,by-3);c.quadraticCurveTo(x+22,by-6,x+20+tail,by-20);c.stroke();c.lineCap='butt';
  X.ell(x,by-8,11,9,X.rg(x-3,by-12,1,x,by-8,12,['#3a3a4a','#1a1a24','#0c0c12']));X.ell(x,by-6,5,5,'#e8e4dc');
  c.fillStyle='#14141c';c.fillRect(x-7,by-2,4,3);c.fillRect(x+3,by-2,4,3);
  const hy=by-20+(m<0?2:0);X.disc(x,hy,8,X.rg(x-2,hy-3,1,x,hy,8,['#3a3a4a','#1a1a24']));const ear=m<0?3:0;X.poly([[x-7,hy-3+ear],[x-6,hy-11+ear*1.5],[x-2,hy-6]],'#1a1a24');X.poly([[x+7,hy-3+ear],[x+6,hy-11+ear*1.5],[x+2,hy-6]],'#1a1a24');X.poly([[x-6,hy-4+ear],[x-5.5,hy-9+ear*1.5],[x-3,hy-6]],'#ff9ab0');X.poly([[x+6,hy-4+ear],[x+5.5,hy-9+ear*1.5],[x+3,hy-6]],'#ff9ab0');
  // eyes follow the cursor tile
  const fx_=rows.length<6?TX+Math.min(4,curW.length)*TS:160,fy=TY+Math.min(5,rows.length)*23,dx=cl((fx_-x)/80,-1,1)*1.2,dy=cl((fy-hy)/80,-1,1)*.8;
  if(m>0){c.strokeStyle='#ffd23a';c.lineWidth=1.2;c.beginPath();c.arc(x-3,hy,1.8,Math.PI,0);c.stroke();c.beginPath();c.arc(x+3,hy,1.8,Math.PI,0);c.stroke();}
  else if(A.t%200<6){c.fillStyle='#ffd23a';c.fillRect(x-5,hy,4,1);c.fillRect(x+1,hy,4,1);}
  else{X.ell(x-3,hy,2.2,2.6,'#ffd23a');X.ell(x+3,hy,2.2,2.6,'#ffd23a');const pw=m<0?1.4:.7;X.ell(x-3+dx,hy+dy,pw,2,'#0a0a0a');X.ell(x+3+dx,hy+dy,pw,2,'#0a0a0a');c.fillStyle='rgba(255,255,255,.8)';c.fillRect(x-3.6,hy-1.4,.8,.8);c.fillRect(x+2.4,hy-1.4,.8,.8);}
  X.poly([[x-1,hy+3],[x+1,hy+3],[x,hy+4]],'#ff9ab0');c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=.5;for(const s of[-1,1]){c.beginPath();c.moveTo(x+s*2,hy+3.6);c.lineTo(x+s*9,hy+2.6);c.moveTo(x+s*2,hy+4.2);c.lineTo(x+s*9,hy+5);c.stroke();}
  if(m<-1){c.fillStyle='#ffffff';c.fillRect(x-1.5,hy+5,1,1.5);c.fillRect(x+.5,hy+5,1,1.5);}
  if(cat.t>20&&m!==0){const txt=m>1?'PURRR':m>0?'MEW!':m<-1?'HSSS':'MRRP?';const w=txt.length*4+8,bx=x+6,byy=hy-26;X.rr(bx,byy,w,11,4,'#f4f2ec');X.poly([[bx+3,byy+10],[bx+9,byy+10],[bx+2,byy+15]],'#f4f2ec');T(txt,bx+w/2,byy+3,'#1a1a1a',1,'c');}
  if(m>0&&cat.jump>0&&A.t%6===0)fx.spark(x,hy-6,'#ff9ab0',2,1);
  T('MORSE',x,y+4,'#8ac8c0',1,'c');};
 g.draw=()=>{X.cache('wg_r37',bg);const c=A.c,last=rows.length-1;
  // rain on the window
  c.save();c.beginPath();c.rect(236,28,74,66);c.clip();c.strokeStyle='rgba(180,210,255,.35)';c.lineWidth=.6;c.beginPath();for(let i=0;i<22;i++){const x=236+((i*41+A.t*1.5)%86)-6,y=28+((i*67+A.t*4.5)%80)-8;c.moveTo(x,y);c.lineTo(x-1.5,y+6);}c.stroke();
   const bm=Math.sin(A.t*.02);c.globalCompositeOperation='lighter';X.poly([[295,46],[295+70*bm,30],[295+70*bm,44]],'rgba(255,246,200,.12)');c.globalCompositeOperation='source-over';c.restore();
  // radio dial needle wobbles while a word is live
  {const nx=20+((wt*.15)%36);c.fillStyle='#c02818';c.fillRect(nx,71,1,16);X.glow(37,79,26,'#ffcf7a',.18+.06*Math.sin(A.t*.1));}
  // telegram card: score, streak, time bonus
  {X.rr(236,100,76,46,3,'#efe6cf');c.fillStyle='rgba(120,90,40,.25)';for(let y=112;y<144;y+=6)c.fillRect(240,y,68,.6);X.rr(236,100,76,9,3,'#c84a2a');T('TELEGRAM',274,102,'#fff3e0',1,'c');
   T('WORD '+round,240,113,'#4a3a20',1);T(String(g.score),308,113,'#2a2010',1,'r');T('STREAK',240,124,'#4a3a20',1);T((streak?'x'+(1+streak*.25).toFixed(2):'-'),308,124,streak>1?'#c84a2a':'#2a2010',1,'r');
   const tb=Math.max(0,200-Math.floor(wt/30)*5);T('BONUS',240,135,'#4a3a20',1);X.meter(266,135,42,6,tb/200,'#3caa58','rgba(60,40,10,.25)');}
  drawCat(48,140);
  // board tiles
  for(let r=0;r<6;r++){const row=rows[r],cur=r===rows.length&&!row&&!g.fail,sx=cur&&shk?Math.sin(shk*1.8)*4:0;
   if(cur){X.rr(TX-4,TY+r*23-1,TS*5+6,23,4,'rgba(255,207,63,.07)');}
   for(let i=0;i<5;i++){const x=TX+i*TS+sx,y=TY+r*23,ch=row?row.w[i]:cur?curW[i]:'';
    let rev=row?1:0,fl=1;if(row&&r===last){const k=rt-i*7;rev=k>=6?1:0;fl=k<0?1:k<12?Math.abs(1-k/6):1;}const bounce=row&&r===last&&row.r.every(v=>v===2)&&rt>40?Math.max(0,Math.sin((rt-40-i*5)*.25))*4*(rt<90?1:0):0;
    const pop=cur&&i===curW.length-1&&typ?1+typ*.03:1;c.save();c.translate(x+9.5,y+10.5-bounce);c.scale(pop,fl*pop);
    if(row&&rev){const col=TC[row.r[i]];X.rr(-9.5,-9.5,19,21,3,X.lt(col,.45));X.rr(-9.5,-10.5,19,20,3,X.lg(0,-10,0,10,[X.lt(col,1.35),col,X.lt(col,.75)]));c.fillStyle='rgba(255,255,255,.3)';c.fillRect(-7,-9,14,1.5);if(row.r[i]===2&&A.gfx!=='off')X.glow(0,0,15,col,.2);}
    else{X.rr(-9.5,-10.5,19,21,3,ch?'#2a2c3e':'#14161f');c.fillStyle='rgba(0,0,0,.45)';c.fillRect(-8,-9.5,16,1.5);X.rrs(-9,-10,18,20,3,ch?'#e8c880':cur?'#5a5878':'#2a2c3c',1.2);if(cur&&i===curW.length&&A.t%40<24)X.rr(-4,6,8,1.5,.7,'#ffcf3f');}
    if(ch&&fl>.25)T(ch,0,-3,row&&rev?'#ffffff':'#fff3d6',1,'c');c.restore();}}
  // solved banner
  if(solvedT>0){const a=Math.min(1,solvedT/20),y=60+(1-Math.min(1,(110-solvedT)/10))*-20;c.globalAlpha=a;X.rr(104,y,112,28,4,'rgba(10,30,16,.92)');X.rrs(104.5,y+.5,111,27,4,'#7dffa0',1);X.ot(msg,160,y+5,'#7dffa0',1,'c');X.ot('+'+lastPts,160,y+16,'#ffcf3f',1,'c');c.globalAlpha=1;}
  else if(mt&&!g.fail)X.ot(msg,160,140,'#ff8a8a',1,'c');
  if(g.fail&&mt){X.rr(104,58,112,22,4,'rgba(40,8,12,.92)');X.rrs(104.5,58.5,111,21,4,'#ff4f6d',1);X.ot(msg,160,66,'#ff8a9a',1,'c');}
  // typewriter keys
  KB.forEach((row,y)=>[...row].forEach((ch,x)=>{const p=kpos(x,y),u=used[ch],sel=kc.x===x&&kc.y===y,pr=kp&&kp.ch===ch?2:0,wide=p[2]>22,col=u?TC[u-1]:null,kx=p[0],ky=p[1];
   c.fillStyle='#0c0d10';c.fillRect(kx-1,ky,2,14);
   if(wide){X.rr(kx-17,ky-9+2,34,20,9,'rgba(0,0,0,.5)');X.rr(kx-17,ky-10+pr,34,20,9,X.lg(0,ky-10,0,ky+10,['#e8e8ee','#9aa0ac','#5a5e6a']));X.rr(kx-15,ky-8+pr,30,16,7,X.lg(0,ky-8,0,ky+8,ch==='>'?['#ffd27a','#e89a2a']:['#f4f2ec','#c8c2b4']));T(ch==='>'?'ENTER':'DEL',kx,ky-2+pr,'#2a1a0a',1,'c');}
   else{X.disc(kx,ky+2,11,'rgba(0,0,0,.5)');X.disc(kx,ky+pr,11,X.rg(kx-3,ky-4+pr,1,kx,ky+pr,11,['#ffffff','#a8acb8','#4a4e5a']));X.disc(kx,ky+pr,8.6,X.rg(kx-2,ky-3+pr,0,kx,ky+pr,9,col?[X.lt(col,1.5),col,X.lt(col,.7)]:['#fbf8ee','#e4dcc8','#b8ae98']));X.ell(kx-2.5,ky-4+pr,3,1.4,'rgba(255,255,255,.65)');T(ch,kx,ky-2+pr,col?'#ffffff':'#2a1a0a',1,'c');}
   if(sel){X.glow(kx,ky,16,'#ffcf3f',.35);if(wide)X.rrs(kx-18,ky-11+pr,36,22,10,'#ffcf3f',1.5);else A.ring(kx,ky+pr,12,'#ffcf3f');}}));
  fx.draw();X.ot('WORD '+round,6,4,'#8ac8c0',1);X.ot(g.score+' PTS',W-6,4,'#ffcf3f',1,'r');};
 return g;}});
})();
