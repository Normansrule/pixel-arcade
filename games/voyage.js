/* PIXEL ARCADE - voyage pack (round 30): twenty cabinets set around the world - deserts, jungles, fjords, carnivals and
   snowy passes - with the frontier pack's character kit (A.kit, from games/frontier.js) for the people and animals. */
(function(){'use strict';const A=window.A,{W,H}=A,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});const lo=()=>A.gfx!=='off';
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0),TAU=Math.PI*2,hyp=Math.hypot;
const tu=(a,b)=>a>b?'TIME UP - '+A.win(0):b>a?'TIME UP - '+A.win(1):'TIME UP - DRAW';
const hash=(i,j)=>{let h=(i*374761393+j*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
const K=A.kit,{hero,critter,tree,pine,cottage,cloud,ink}=K;
const T=(s,x,y,col,sc,al)=>X.ot(s,x,y,col,sc||1,al);
const hearts=(n,x)=>{for(let i=0;i<3;i++)X.heart(x+i*12,8,1,i<n?'#ff4f6d':'rgba(255,255,255,.2)');};
const LOOKS=[['#c84a3a','#2a2a3a','cap','#2a6ac8',0],['#3a8ad8','#2a2a3a','straw','#c84a3a',2],['#f0b040','#3a3a5a','beanie','#c83a8a',1],['#4aa86a','#3a2a2a',null,null,3],['#8a4ad8','#2a2a3a','hood','#5a2a8a',4],['#e86a8a','#2a3a5a',null,null,2]];
const crowd=(y,n,s,seed)=>{for(let i=0;i<n;i++){const L=LOOKS[(i+seed)%6];hero(8+i*(W-16)/(n-1),y+Math.abs(Math.sin(A.t*.12+i))*1.5,{s,top:L[0],bot:L[1],hat:L[2],hatC:L[3],style:L[4],seed:i+seed,bob:0,arm:(i+seed)%3===0?-2.6:undefined,skin:['#f2c29a','#c68a5e','#8a5a3a','#f6d2b8'][i%4],mood:'happy'});}};

/* ================= CAMEL CARAVAN ================= */
A.add({id:'camelcaravan',name:'CAMEL CARAVAN',cat:'CLASSICS',tags:'desert camel dunes oasis',how:'A OR UP HOPS THE LEAD CAMEL OVER CACTI. GRAB WATER. SANDSTORMS HIDE THE ROAD. 3 LIVES.',make(){
 const g={over:null,score:0},fx=X.fx(),GY=196;let x=0,py=0,vy=0,ob=[],t=0,lives=3,inv=0,water=1,storm=0,trail=[];
 g.update=()=>{t++;if(inv)inv--;const sp=2+t/2500;x+=sp;water-=.0005;if(water<=0){water=.5;lives--;S('lose');fx.pop(160,90,'THIRSTY!','#ff8a5a');if(lives<=0){g.over='DRIED OUT';return;}}const h=A.hit(0);if((h.a||h.u)&&py===0){vy=-4.4;S('jump');}vy+=.24;py=Math.min(0,py+vy);if(py===0)vy=0;
  if(t%Math.max(50,110-t/40|0)===0)ob.push(Math.random()<.3?{k:'w',x:x+W+20,y:GY-30-rnd(30)}:{k:'c',x:x+W+20,h:14+ri(12)});if(t%900===400)storm=300;if(storm)storm--;
  for(const o of ob){if(o.k==='c'&&!o.hit&&!inv&&Math.abs(o.x-x-80)<10&&py>-o.h){o.hit=1;lives--;inv=80;S('hit');A.shake=5;fx.pop(80,GY-50,'PRICKLY!','#ff6a5a');if(lives<=0)g.over='CARAVAN STOPPED';}if(o.k==='w'&&!o.got&&hyp(o.x-x-80,o.y-(GY-26+py))<14){o.got=1;water=Math.min(1,water+.35);g.score+=15;S('coin');fx.pop(80,GY-60,'+15 WATER','#7ae8ff');}}ob=ob.filter(o=>o.x>x-40&&!o.got);if(t%15===0)g.score++;trail.unshift(py);if(trail.length>60)trail.pop();};
 const camel=(cx,cy,ph,rider)=>{const c=A.c;c.save();c.translate(cx,cy);X.shadow(0,2,16,3,.3);for(let l=0;l<4;l++){c.save();c.translate(-9+l*6,-14);c.rotate(Math.sin(ph+l*1.6)*.4);ink(c=>c.rect(-1.4,0,2.8,14),'#c8945a',.6);c.restore();}
  ink(c=>{c.moveTo(-14,-14);c.quadraticCurveTo(-12,-24,-6,-22);c.quadraticCurveTo(-2,-32,4,-22);c.quadraticCurveTo(10,-22,12,-16);c.lineTo(12,-12);c.lineTo(-14,-12);c.closePath();},X.lg(0,-32,0,-12,['#e8b878','#c8945a','#a07040']));
  ink(c=>{c.moveTo(10,-18);c.quadraticCurveTo(16,-22,16,-30);c.lineTo(22,-31);c.lineTo(22,-27);c.lineTo(19,-27);c.quadraticCurveTo(19,-18,12,-13);c.closePath();},'#d8a468');X.disc(19,-29.5,.8,'#1a1010');X.rr(-6,-28,12,5,2,'#c83a3a');X.rr(-6,-25,12,1.2,0,'#ffd04a');
  if(rider)hero(0,-24,{s:.8,top:'#f4ead4',bot:'#4a3a2a',hat:'hood',hatC:'#2a6ac8',style:0,seed:3,bob:0});c.restore();};
 g.draw=()=>{const c=A.c,s=storm?Math.min(1,Math.min(storm,300-storm)/60):0;X.cache('vy_desert2',()=>{const c=A.c;X.sky(['#d86a3a','#f09a50','#f8c47a','#ffe6b0'],150);X.glow(70,60,90,'#fff0c0',.55);X.disc(70,60,18,'#fff4d0');
   c.fillStyle='#b8705a';c.beginPath();c.moveTo(150,150);c.lineTo(160,112);c.lineTo(196,108);c.lineTo(204,150);c.fill();c.fillStyle='#a06050';c.fillRect(160,112,36,4);c.beginPath();c.moveTo(232,150);c.lineTo(240,124);c.lineTo(262,122);c.lineTo(270,150);c.fill();c.fillStyle='rgba(255,220,180,.25)';c.fillRect(160,118,36,1);c.fillRect(240,128,22,1);
   const dune=(y,a,f,lit,dark)=>{c.fillStyle=lit;c.beginPath();c.moveTo(0,H);const P=[];for(let x=0;x<=W;x+=4){const yy=y-Math.sin(x*f+a)*10-Math.sin(x*f*2.3+a)*4;P.push([x,yy]);c.lineTo(x,yy);}c.lineTo(W,H);c.fill();c.fillStyle=dark;for(let k=1;k<P.length;k++){const[x0,y0]=P[k-1],[x1,y1]=P[k];if(y1>y0){c.fillRect(x0,y0+1,4,(H-y0)*.08+3);}}};
   dune(150,1,.012,'#eaa860','rgba(170,90,40,.25)');dune(168,3,.02,'#dc9850','rgba(150,80,40,.22)');
   X.vg(0,180,W,60,['#ecbc7c','#d8a060','#b8803e']);c.strokeStyle='rgba(140,80,30,.22)';c.lineWidth=.7;for(let y=184;y<H;y+=5){c.beginPath();for(let x=0;x<=W;x+=8)c.lineTo(x,y+Math.sin(x*.08+y)*1.4);c.stroke();}
   for(let i=0;i<80;i++){c.fillStyle=i%2?'rgba(110,60,20,.35)':'rgba(255,240,200,.35)';c.fillRect(hash(i,1)*W,182+hash(i,2)*56,1+(i%3===0?1:0),1);}});
  {const o2=x*.12;c.fillStyle='rgba(200,120,60,.35)';for(let k=Math.floor(o2/90)-1;k<Math.floor(o2/90)+5;k++){const px=k*90-o2;c.beginPath();c.moveTo(px,176);c.quadraticCurveTo(px+30,160-hash(k,5)*10,px+90,176);c.fill();}}
  if(lo()){c.globalAlpha=.12;for(let k=0;k<4;k++){c.fillStyle='#fff8e0';c.fillRect(0,170+k*3+Math.sin(A.t*.1+k)*1.5,W,1);}c.globalAlpha=1;}
  const o1=x*.3;for(let k=Math.floor(o1/160)-1;k<Math.floor(o1/160)+3;k++){if(hash(k,3)<.5)continue;const px=k*160-o1;X.rr(px+20,140,24,20,1,'#d8b888');X.poly([[px+18,140],[px+32,128],[px+46,140]],'#c8a070');X.rr(px+4,136,8,24,1,'#c8a878');X.disc(px+8,134,5,'#e8c890');}
  for(const o of ob){const ox=o.x-x;if(o.k==='c'){X.rr(ox-2.5,GY-o.h,5,o.h,2.5,X.lg(ox-2.5,0,ox+2.5,0,['#5aa84a','#3a7a2a']));X.rr(ox-8,GY-o.h*.6,5,3,1.5,'#4a9a3a');X.rr(ox-8,GY-o.h*.6-6,3,8,1.5,'#4a9a3a');X.rr(ox+3,GY-o.h*.75,5,3,1.5,'#4a9a3a');X.rr(ox+5,GY-o.h*.75-5,3,7,1.5,'#4a9a3a');X.disc(ox,GY-o.h,1.4,'#ff6ab8');}
   else{if(lo())X.glow(ox,o.y,10,'#7ae8ff',.4);ink(c=>{c.moveTo(ox,o.y-6);c.quadraticCurveTo(ox+5,o.y,ox,o.y+4);c.quadraticCurveTo(ox-5,o.y,ox,o.y-6);},X.lg(ox-4,0,ox+4,0,['#c8f4ff','#3aa8e8']),.6);}}
  for(let i=2;i>=0;i--){const q=trail[i*14]||0;if(i&&!(inv&&A.t%6<3)||!i&&!(inv&&A.t%6<3))camel(80-i*42,GY+(i?q:py),A.t*.3+i,i===0);}
  if(s>0){c.globalAlpha=s*.75;c.fillStyle='#d8a868';c.fillRect(0,0,W,H);c.globalAlpha=s*.6;for(let i=0;i<60;i++){c.fillStyle='#f4d8a8';c.fillRect((i*53-A.t*8)%W+W%W,(i*37)%H,14,1);}c.globalAlpha=1;}
  fx.draw();X.bar('WATER',String(g.score),'','#7ae8ff','#ffe27a');X.meter(70,7,60,5,water,water<.25?'#ff5a4a':'#7ae8ff');hearts(lives,150);};
 return g;}});

/* ================= RICKSHAW RUN ================= */
A.add({id:'rickshaw',name:'RICKSHAW RUN',cat:'ACTION',tags:'city taxi pedal passengers',how:'UP/DOWN CHANGE LANE, RIGHT PEDALS FASTER. PICK UP WAVING PEOPLE, DROP THEM AT THE STAR.',make(){
 const g={over:null,score:0},fx=X.fx(),LN=[150,176,202];let lane=1,ly=176,x=0,v=1.6,ob=[],t=0,lives=3,inv=0,rider=null,mv=0;
 g.update=()=>{t++;if(inv)inv--;if(mv)mv--;const k=A.in(0);v=cl(v+(k.r?.04:-.02)+(k.l?-.05:0),1,3.6);x+=v;if(!mv&&ay(k)){lane=cl(lane+ay(k),0,2);mv=10;}ly+=(LN[lane]-ly)*.25;
  if(t%Math.max(40,90-t/50|0)===0){const r=Math.random();ob.push(r<.55?{k:'car',x:x+W+30,l:ri(3),v:.4+rnd(.8),c:['#c84a3a','#3a6ac8','#f0b040','#4aa86a'][ri(4)]}:r<.85&&!rider?{k:'fare',x:x+W+30,l:ri(3),look:ri(6)}:rider?{k:'drop',x:x+W+30,l:ri(3)}:{k:'cone',x:x+W+30,l:ri(3)});}
  for(const o of ob){if(o.k==='car')o.x+=o.v;const hit=Math.abs(o.x-x-80)<16&&o.l===lane;if(!hit||o.done)continue;if(o.k==='fare'&&!rider){rider=o.look;o.done=1;S('blip');fx.pop(80,ly-40,'HOP IN!','#7dff9a');}else if(o.k==='drop'&&rider!==null){o.done=1;rider=null;const v2=20+Math.round(v*5);g.score+=v2;S('coin');fx.pop(80,ly-40,'+'+v2,'#ffe27a');fx.spark(80,ly-20,'#ffe27a',12,2);}else if((o.k==='car'||o.k==='cone')&&!inv){o.done=1;lives--;inv=80;v=1;S('hit');A.shake=6;fx.pop(80,ly-40,'CRASH!','#ff6a5a');if(rider!==null){rider=null;fx.pop(80,ly-52,'FARE LOST','#ff8a7a');}if(lives<=0)g.over='RICKSHAW WRECKED';}}ob=ob.filter(o=>o.x>x-40&&!(o.done&&o.k!=='car'));};
 g.draw=()=>{const c=A.c;X.cache('vy_city',()=>{const c=A.c;X.sky(['#ffb07a','#ffd8a8','#fff0d8'],140);X.glow(240,50,70,'#fff4d0',.6);});
  const o1=x*.3;for(let k=Math.floor(o1/40)-1;k<Math.floor(o1/40)+10;k++){const bx=k*40-o1,h=50+hash(k,1)*50,col=['#e8a878','#d88a8a','#f0c890','#c8a0b0'][Math.floor(hash(k,2)*4)];X.rr(bx,140-h,38,h,1,X.lg(bx,0,bx+38,0,[X.lt(col,1.1),X.lt(col,.8)]));for(let r=0;r<Math.floor(h/16);r++)for(let q=0;q<3;q++)X.rr(bx+5+q*11,148-h+r*16,6,8,1,hash(k*3+q,r)<.3?'#ffe0a0':'#5a4a5a');if(hash(k,5)<.4){X.rr(bx+2,124,34,4,1,['#c83a3a','#3a8a5a','#e8b030'][k&1+1]);for(let s2=0;s2<5;s2++)X.poly([[bx+2+s2*7,128],[bx+9+s2*7,128],[bx+5.5+s2*7,132]],s2%2?'#fff':'#c83a3a');}}
  c.strokeStyle='rgba(40,30,30,.7)';c.lineWidth=.6;for(let k=0;k<3;k++){c.beginPath();const ox=-((x*.6+k*120)%360);c.moveTo(ox,90+k*8);c.quadraticCurveTo(ox+180,110+k*8,ox+360,90+k*8);c.stroke();for(let f=0;f<9;f++){const fx2=ox+f*40;X.poly([[fx2,92+k*8+Math.sin(f/8*Math.PI)*16],[fx2+6,92+k*8+Math.sin(f/8*Math.PI)*16],[fx2+3,100+k*8+Math.sin(f/8*Math.PI)*16]],['#ff4a6a','#ffd04a','#4ad8ff','#7dff6a'][f%4]);}}
  X.vg(0,138,W,102,['#6a6a72','#5a5a62','#4a4a52']);c.fillStyle='#c8b8a0';c.fillRect(0,136,W,6);c.fillStyle='#fff';for(const y of[163,189])for(let i=0;i<10;i++)c.fillRect(((i*40-x)%W+W)%W,y,18,1.6);
  const items=[];for(const o of ob)items.push({y:LN[o.l],f:()=>{const ox=o.x-x,oy=LN[o.l];if(o.k==='car'){X.shadow(ox,oy+2,20,3,.35);X.rr(ox-20,oy-12,40,12,4,X.lg(0,oy-12,0,oy,[X.lt(o.c,1.3),o.c,X.lt(o.c,.6)]));X.rr(ox-12,oy-20,22,9,3,X.lg(0,oy-20,0,oy-11,[X.lt(o.c,1.2),X.lt(o.c,.8)]));X.rr(ox-9,oy-18,8,6,1,'#9ad8f0');X.rr(ox+1,oy-18,7,6,1,'#9ad8f0');for(const w of[-12,12]){X.disc(ox+w,oy,4,'#1a1a1e');X.disc(ox+w,oy,1.5,'#9a9aa0');}}
   else if(o.k==='cone'){X.poly([[ox-5,oy],[ox,oy-12],[ox+5,oy]],'#ff7a2a');X.rr(ox-3,oy-7,6,2,0,'#fff');}else if(o.k==='fare'){const L=LOOKS[o.look];hero(ox,oy,{top:L[0],bot:L[1],hat:L[2],hatC:L[3],style:L[4],seed:o.look,bob:0,d:-1,arm:-2.8+Math.sin(A.t*.3)*.3,mood:'happy'});}else{X.rr(ox-1,oy-34,2,34,0,'#ddd');T('*',ox,oy-44,'#ffe27a',2,'c');if(lo())X.glow(ox,oy-40,12,'#ffe27a',.5);}}});
  items.push({y:ly+.5,f:()=>{if(inv&&A.t%6<3)return;c.save();c.translate(80,ly);X.shadow(-8,2,22,3,.35);for(const w of[-20,6]){X.disc(w,-6,6,'#2a2a2e');c.strokeStyle='#9a9aa0';c.lineWidth=.6;for(let s2=0;s2<4;s2++){const a=s2*.8+x*.1;c.beginPath();c.moveTo(w,-6);c.lineTo(w+Math.cos(a)*5,-6+Math.sin(a)*5);c.stroke();}}
   X.rr(-30,-26,20,16,3,X.lg(0,-26,0,-10,['#e84a3a','#a82a24']));ink(c=>{c.moveTo(-32,-26);c.quadraticCurveTo(-26,-40,-12,-36);c.lineTo(-12,-26);c.closePath();},'#ffd04a');X.stroke([[-10,-14],[8,-10]],'#3a3a3a',1.4);
   if(rider!==null){const L=LOOKS[rider];hero(-21,-14,{s:.75,top:L[0],bot:L[1],hat:L[2],hatC:L[3],style:L[4],seed:rider,bob:0,mood:'happy'});}
   hero(4,-6,{s:.85,top:'#f4f4f4',bot:'#2a3a5a',hat:'cap',hatC:'#c83a3a',style:0,seed:70,st:x*.15,arm:-.9});c.restore();}});
  items.sort((a,b)=>a.y-b.y).forEach(o=>o.f());
  fx.draw();X.bar(rider!==null?'TO THE STAR':'FIND A FARE',String(g.score),'','#7dff9a','#ffe27a');hearts(lives,140);};
 return g;}});

/* ================= PANDA CLIMB ================= */
A.add({id:'pandaclimb',name:'PANDA CLIMB',cat:'CLASSICS',tags:'bamboo panda climb leaves',how:'A OR UP CLIMBS. LEFT/RIGHT SWAP STALKS. DODGE FALLING COCONUTS, MUNCH LEAVES.',make(){
 const g={over:null,score:0},fx=X.fx(),SX=[90,160,230];let s=1,px=160,alt=0,ob=[],lf=[],t=0,lives=3,inv=0,climb=0,hun=1;
 g.update=()=>{t++;if(inv)inv--;const h=A.hit(0),k=A.in(0);if(h.l)s=Math.max(0,s-1);if(h.r)s=Math.min(2,s+1);if(h.l||h.r)S('blip');px+=(SX[s]-px)*.3;let up=0;if(h.a||h.u){up=10;climb+=1;S('jump');}else if(k.a||k.u)up=.6;alt+=up;hun-=.0009;if(hun<=0){hun=.6;lives--;S('lose');fx.pop(px,100,'HUNGRY!','#ff8a5a');if(lives<=0){g.over='TOO HUNGRY';return;}}
  if(t%Math.max(40,90-t/60|0)===0)ob.push({s:ri(3),y:-10,v:1.6+rnd(1)+t/4000});if(t%70===0)lf.push({s:ri(3),y:-10});
  for(const o of ob){o.y+=o.v+up*.4;if(!inv&&!o.done&&o.s===s&&Math.abs(o.y-150)<12){o.done=1;lives--;inv=80;S('hit');A.shake=5;fx.pop(px,120,'BONK!','#ff6a5a');if(lives<=0)g.over='KNOCKED DOWN';}}ob=ob.filter(o=>o.y<H+10&&!o.done);
  for(const l of lf){l.y+=up*.8+.2;if(!l.done&&l.s===s&&Math.abs(l.y-140)<14){l.done=1;hun=Math.min(1,hun+.3);g.score+=10;S('coin');fx.pop(px,120,'+10','#7dff6a');}}lf=lf.filter(l=>l.y<H+10&&!l.done);g.score=Math.max(g.score,0);if(up)g.score+=up>5?1:0;};
 g.draw=()=>{const c=A.c,k2=cl(alt/8000,0,1);X.sky([A.mix?A.mix('#bfe8c8','#6ab0e8',k2):'#bfe8c8','#e8f4d8']);X.glow(260,40,60,'#fffbe0',.5);
  for(let i=0;i<5;i++){const y=((i*80+alt*.15)%400)-60;c.globalAlpha=.6;cloud(40+i*67%240,y,1.2);c.globalAlpha=1;}
  // misty karst peaks far below (they sink away as you climb), then two parallax layers of pale bamboo, then leafy sprays at the edges
  {const py=150+alt*.06;if(py<H+40){for(let i=0;i<7;i++){const x=i*52-10+hash(i,3)*20,hh=60+hash(i,4)*70;X.poly([[x-34,py+40],[x-14,py-hh*.6],[x-4,py-hh],[x+10,py-hh*.85],[x+22,py-hh*.4],[x+40,py+40]],A.mix?A.mix('#8ab8a8','#a8c8d8',k2):'#8ab8a8');}X.vg(0,py-40,W,90,['rgba(232,244,216,0)','rgba(232,244,216,.85)']);}}
  for(const[L,par,col,wd]of[[0,.18,'rgba(120,170,120,.28)',3],[1,.42,'rgba(80,140,80,.45)',5]]){for(let i=0;i<9;i++){const x=(i*41+L*19+hash(i,L+7)*20)%W;if(SX.some(sx=>Math.abs(sx-x)<14))continue;c.fillStyle=col;c.fillRect(x,0,wd,H);const o=(alt*par)%30;for(let y=-30+o;y<H;y+=30){c.fillStyle='rgba(40,90,40,.25)';c.fillRect(x-.5,y,wd+1,1.4);if(hash(i*7+L,Math.floor((y-alt*par)/30))<.35){X.ell(x+wd+5,y-2,6,1.6,col,-.5);X.ell(x-4,y+3,5,1.4,col,.5);}}}}
  X.vg(0,H*.55,W,H*.45,['rgba(232,244,216,0)','rgba(232,244,216,.22)']);
  for(let i=0;i<6;i++){const y=((i*70+alt*.55)%420)-60,side=i%2,bx=side?W+6:-6;for(let k=0;k<7;k++){const a=(side?Math.PI:0)+(k-3)*.28,len=22+hash(i,k)*20;X.ell(bx+Math.cos(a)*len*.6,y+k*5+Math.sin(a)*len*.3,len*.55,3.2,k%2?'#3f8a3a':'#5aa848',a+(side?-.3:.3));}X.stroke([[bx,y],[bx+(side?-30:30),y+30]],'#4a7a2a',2);}
  for(const sx of SX){X.rr(sx-5,0,10,H,3,X.lg(sx-5,0,sx+5,0,['#9ad85a','#5aa83a','#3a7a2a']));const o=alt%26;for(let y=-26+o;y<H;y+=26){X.rr(sx-6,y,12,2.4,1,'#3a7a2a');if(hash(sx,Math.floor((y-alt)/26))<.3)X.ell(sx+8,y-3,7,2.4,'#6ac04a',-.5);}}
  for(const l of lf){const lx=SX[l.s];X.ell(lx-9,l.y,8,3,'#7ae04a',.4);X.ell(lx+9,l.y,8,3,'#6ad03a',-.4);if(lo())X.glow(lx,l.y,10,'#bfff8a',.3);}
  for(const o of ob){const ox=SX[o.s];X.disc(ox,o.y,6,X.rg(ox-2,o.y-2,1,ox,o.y,6,['#a07040','#6a4424','#3a2410']));X.disc(ox-1.5,o.y-1,1,'#2a1a10');X.disc(ox+1.5,o.y-1,1,'#2a1a10');}
  if(!(inv&&A.t%6<3)){const y=150,sw=Math.sin(climb*1.2)*.6;c.save();c.translate(px,y);for(const sd of[-1,1]){c.save();c.translate(sd*6,-6);c.rotate(sd*(-.8+sw*sd));ink(c=>c.ellipse(0,-5,3,6,0,0,TAU),'#1a1a1e',.7);c.restore();}
   ink(c=>c.ellipse(0,4,10,12,0,0,TAU),X.rg(-3,0,1,0,4,12,['#ffffff','#f0f0f0','#c8c8d0']));for(const sd of[-1,1]){c.save();c.translate(sd*6,12);c.rotate(sd*(.4-sw*sd));ink(c=>c.ellipse(0,3,3.4,5,0,0,TAU),'#1a1a1e',.7);c.restore();}
   ink(c=>c.arc(0,-12,8,0,TAU),'#ffffff');for(const sd of[-1,1]){ink(c=>c.arc(sd*6,-18,3,0,TAU),'#1a1a1e',.6);X.ell(sd*3.2,-12,2.2,2.8,'#1a1a1e',sd*.4);X.disc(sd*3,-12.4,.9,'#fff');}X.ell(0,-8.6,1.6,1,'#1a1a1e');c.restore();}
  fx.draw();X.bar('HEIGHT '+(alt/10|0),String(g.score),'BAMBOO','#7dff6a','#ffe27a');X.meter(120,12,80,3,hun,hun<.25?'#ff5a4a':'#7dff6a');hearts(lives,210);};
 return g;}});

/* ================= DOG SLED ================= */
A.add({id:'dogsled',name:'DOG SLED DASH',cat:'VERSUS',vs:1,tags:'sled dogs race snow',how:'TAP A ON THE BEAT TO DRIVE THE DOGS. UP/DOWN DODGE ROCKS. FIRST TO THE FLAG WINS.',make(){
 const g={over:null,score:0},fx=X.fx(),GOAL=3000,LY=[110,190];let P=[{x:0,v:0,y:0,mv:0,ok:0,inv:0},{x:0,v:0,y:0,mv:0,ok:0,inv:0}],t=0,rocks=[[],[]];
 for(let i=0;i<2;i++)for(let d=300;d<GOAL;d+=160+ri(160))rocks[i].push({d,y:ri(2)?-10:10});
 g.timeUp=()=>tu(P[0].x,P[1].x);
 g.update=()=>{t++;const beat=t%30<8;if(A.cpu){const q=P[1],o={};const nx=rocks[1].find(r=>r.d>q.x&&r.d-q.x<70);if(nx&&Math.sign(nx.y)===Math.sign(q.y||-1)&&Math.random()<.2+A.ai*.4)o[nx.y<0?'d':'u']=1;if(beat&&Math.random()<.18+A.ai*.25)o.a=1;else if(!beat&&Math.random()<.05*(1-A.ai))o.a=1;A.bot(o);}
  for(let i=0;i<2;i++){const p=P[i],h=A.hit(i),k=A.in(i);if(p.inv)p.inv--;if(h.a){if(beat){p.v=Math.min(4.2,p.v+.6);p.ok=10;if(i===0)S('blip');}else{p.v*=.7;}}p.v*=.992;p.x+=p.v;p.y=cl(p.y+ay(k)*1.2,-12,12);
   for(const r of rocks[i])if(!p.inv&&Math.abs(r.d-p.x)<10&&Math.abs(r.y-p.y)<8){p.inv=50;p.v=.4;S('hit');A.shake=4;fx.pop(80,LY[i]-30,'THUMP','#ff8a7a');}if(p.ok)p.ok--;
   if(p.x>=GOAL){g.over=A.win(i);S('win');return;}}g.score=P[0].x/10|0;};
 g.draw=()=>{const c=A.c;X.cache('vy_snow',()=>{const c=A.c;X.sky(['#2a3a6a','#5a7aaa','#a8c0dc','#dce8f4'],80);X.hills(70,20,'#8aa0c0',0,.02,3);X.hills(80,14,'#c8d8e8',30,.03,5);for(let i=0;i<14;i++)pine(i*24,82,22+(i*7)%10,'#2a4a4a');X.vg(0,80,W,160,['#eef4fa','#dce8f4','#c8d8e8']);c.save();c.globalCompositeOperation='lighter';for(let i=0;i<3;i++)X.poly([[0,10+i*14],[W,24+i*10],[W,30+i*10],[0,14+i*14]],['rgba(80,255,180,.10)','rgba(120,180,255,.08)','rgba(200,120,255,.06)'][i]);c.restore();});
  for(let i=0;i<2;i++){const p=P[i],ly=LY[i],cam=p.x-120,lead=p.x-P[1-i].x;for(let k=0;k<9;k++){const x=((k*47-cam*.6)%423+423)%423-40;pine(x,ly-17,13+(k*5)%7,k%2?'#2a5a50':'#22504a');X.ell(x,ly-28-(k*5)%7*.6,2.5,1,'rgba(255,255,255,.9)');}
   X.vg(0,ly-15,W,30,['rgba(190,210,235,.55)','rgba(225,235,248,.7)','rgba(190,210,235,.55)']);c.fillStyle='rgba(120,150,190,.35)';c.fillRect(0,ly+14,W,1);c.fillRect(0,ly-15,W,1);
   c.fillStyle='rgba(110,135,175,.35)';for(let x=-((cam%10+10)%10);x<W;x+=10){c.fillRect(x,ly-4,6,1);c.fillRect(x+3,ly+5,6,1);}
   for(let k=0;k<12;k++){const x=((k*61-cam)%(W+40)+W+40)%(W+40)-20;X.ell(x,ly+18+(k%3)*4,6+(k%4)*2,1.2,'rgba(150,175,215,.3)');X.ell(x+3,ly-20-(k%2)*2,5,1,'rgba(255,255,255,.7)');}
   for(let d=Math.ceil(cam/250)*250;d<cam+W+20;d+=250){if(d<=0||d>=GOAL)continue;const x=d-cam;c.fillStyle='#4a3a2a';c.fillRect(x,ly-26,1.5,13);X.poly([[x+1.5,ly-26],[x+9,ly-23.5],[x+1.5,ly-21]],i?'#ff7a4a':'#4ab8ff');if(x>2&&x<W-26)T((d/10|0)+'M',x+2,ly-34,'#5a6a8a',1);}

   for(const r of rocks[i]){const rx=r.d-cam;if(rx<-20||rx>W+20)continue;X.disc(rx,ly+r.y,5,X.rg(rx-2,ly+r.y-2,1,rx,ly+r.y,5,['#9aa0aa','#6a7080','#4a5060']));X.ell(rx,ly+r.y-3,4,1.4,'#ffffff');}
   const fx2=GOAL-cam;if(fx2<W+20){X.rr(fx2,ly-30,2,40,0,'#3a3a3a');X.poly([[fx2+2,ly-30],[fx2+16,ly-25],[fx2+2,ly-20]],'#ff4a4a');}
   const sx=p.x-cam,sy=ly+p.y,run=p.x*.25;if(!(p.inv&&A.t%6<3)){for(let d=0;d<4;d++){const dx=sx+14+(d>>1)*12,dy=sy-3+(d&1)*6,b=Math.abs(Math.sin(run+d))*2;c.save();c.translate(dx,dy-b);ink(c=>c.ellipse(0,0,5,2.6,0,0,TAU),d%2?'#8a8a90':'#5a5a62',.5);ink(c=>c.ellipse(5,-2,2.4,2,0,0,TAU),d%2?'#9a9aa0':'#6a6a72',.5);X.poly([[4,-4],[5,-6],[6,-4]],'#3a3a40');X.disc(6,-2.4,.6,'#1a1a1a');c.restore();}
    X.stroke([[sx+2,sy],[sx+14,sy]],'#7a5430',.8);X.rr(sx-12,sy-4,14,6,2,i?'#c83a3a':'#2a6ac8');X.stroke([[sx-14,sy+3],[sx+4,sy+3],[sx+6,sy]],'#5a3a24',1);hero(sx-6,sy-2,{s:.75,top:i?'#e84a4a':'#3a8ad8',bot:'#2a2a3a',hat:'beanie',hatC:i?'#ffd04a':'#ff6a3a',style:i?2:0,seed:80+i,bob:0,arm:p.ok?-2.4:-1});}
   if(lo()){const sp=Math.min(1,p.v/3);for(let k=0;k<6;k++){c.globalAlpha=(.5-k*.07)*sp+.05;X.disc(sx-14-k*5+Math.sin(A.t*.7+k)*1.5,sy+3-Math.abs(Math.sin(A.t*.4+k*1.3))*4*sp,1.5+k*.5,'#ffffff');}c.fillStyle='rgba(120,140,180,.35)';c.globalAlpha=1;c.fillRect(0,sy+3,Math.max(0,sx-12),.8);c.fillRect(0,sy+1,Math.max(0,sx-12),.8);}c.globalAlpha=1;T(lead>=0?'+'+(lead/10|0)+'M':(lead/10|0)+'M',300,ly-26,lead>=0?'#7dff9a':'#ff8a7a',1,'r');}
  c.fillStyle=t%30<8?'#ffe27a':'rgba(255,255,255,.3)';X.rr(132,216,56,18,9,'rgba(20,30,60,.55)');c.fillStyle=t%30<8?'#ffe27a':'rgba(255,255,255,.3)';c.beginPath();c.arc(146,225,4+(t%30<8?2:0),0,TAU);c.fill();if(t%30<8&&lo())X.glow(146,225,10,'#ffe27a',.6);T('BEAT',168,223,'#fff',1,'c');
  for(let i=0;i<2;i++)X.meter(40,30+i*8,240,4,P[i].x/GOAL,i?'#ff4f9a':'#2fd6c3');fx.draw();X.bar();A.hud2(P[0].x/30|0,P[1].x/30|0);};
 return g;}});

/* ================= VOLCANO HOP ================= */
A.add({id:'volcanohop',name:'VOLCANO HOP',cat:'CLASSICS',tags:'lava stones island hop',how:'ARROWS HOP STONE TO STONE. STONES SINK INTO THE LAVA. GRAB TIKI GEMS. 3 LIVES.',make(){
 const g={over:null,score:0},fx=X.fx(),GW=8,GH=5,CS=34,OX=24,OY=58;let st=[],p={x:0,y:2,hop:0,fx:0,fy:2},t=0,lives=3,inv=0,gem=null,mv=0;
 for(let i=0;i<GW*GH;i++)st.push({h:Math.random()<.7?1:0,sink:0});st[2*GW].h=1;
 const placeGem=()=>{for(let n=0;n<40;n++){const i=ri(GW*GH);if(st[i].h>.5){gem=i;return;}}};placeGem();
 g.update=()=>{t++;if(inv)inv--;if(mv)mv--;const k=A.in(0);if(!mv&&(ax(k)||ay(k))){const nx=cl(p.x+ax(k),0,GW-1),ny=cl(p.y+(ax(k)?0:ay(k)),0,GH-1);if(nx!==p.x||ny!==p.y){p.fx=p.x;p.fy=p.y;p.x=nx;p.y=ny;p.hop=12;mv=13;S('jump');}}if(p.hop)p.hop--;
  const rate=.002+t/400000;for(let i=0;i<st.length;i++){const s=st[i];if(s.h>0&&i===p.y*GW+p.x&&!p.hop)s.h-=rate*3;else if(s.h<=0&&Math.random()<.003)s.h=1;else if(s.h>0&&Math.random()<.0006)s.h-=.01;if(s.h<1&&s.h>0&&i!==p.y*GW+p.x)s.h-=rate*.3;}
  const cur=st[p.y*GW+p.x];if(!p.hop&&cur.h<=.15&&!inv){lives--;inv=90;S('lose');A.shake=6;fx.spark(OX+p.x*CS+17,OY+p.y*CS+17,'#ff6a2a',16,2.4);fx.pop(160,40,'SCORCHED!','#ff6a5a');cur.h=1;if(lives<=0)g.over='TOASTED';}
  if(!p.hop&&gem===p.y*GW+p.x){g.score+=25;S('coin');fx.pop(OX+p.x*CS+17,OY+p.y*CS,'+25','#7ae8ff');placeGem();}if(t%30===0)g.score++;};
 g.draw=()=>{const c=A.c;X.cache('vy_volc',()=>{const c=A.c;X.sky(['#2a0a0a','#5a1a14','#a83a1a','#e86a2a'],60);X.poly([[90,60],[140,10],[180,10],[230,60]],X.lg(0,10,0,60,['#4a2a24','#2a1410']));X.glow(160,10,40,'#ff8a2a',.6);X.vg(0,56,W,H-56,['#ff6a1a','#d83a10','#8a1a08']);});
  const lt=A.t*.05;for(let i=0;i<30;i++){const x=(i*41+Math.sin(lt+i)*10+W)%W,y=60+(i*29)%180;c.globalAlpha=.3+.2*Math.sin(lt*2+i);X.ell(x,y,8,2,'#ffd04a');}c.globalAlpha=1;
  if(lo())for(let i=0;i<8;i++){const y=60-((A.t*.4+i*30)%80);c.globalAlpha=.3;X.disc(160+Math.sin(i+A.t*.02)*12,y,4+i%3*2,'#5a4a4a');}c.globalAlpha=1;
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const s=st[y*GW+x],px=OX+x*CS+17,py=OY+y*CS+17;if(s.h<=0)continue;const r=11*Math.min(1,s.h+.2),sk=(1-s.h)*6;X.ell(px,py+5,r+3,(r+3)*.45,'rgba(80,20,0,.5)');X.ell(px,py+sk,r,r*.62,X.rg(px-3,py-3+sk,1,px,py+sk,r,['#8a7a72','#5a4a44','#3a2a26']));if(s.h<.5&&lo())X.glow(px,py+sk,r+4,'#ff4a1a',.4*(1-s.h));if(gem===y*GW+x){if(lo())X.glow(px,py-8,10,'#7ae8ff',.5);X.gem(px,py-8+Math.sin(A.t*.1)*1.5,5,'#3ad8ff');}}
  const fx0=OX+p.fx*CS+17,fy0=OY+p.fy*CS+17,tx=OX+p.x*CS+17,ty=OY+p.y*CS+17,k=p.hop/12,hx=tx+(fx0-tx)*k,hy=ty+(fy0-ty)*k-Math.sin(k*Math.PI)*12;if(!(inv&&A.t%6<3))hero(hx,hy+4,{s:.95,d:p.x>=p.fx?1:-1,top:'#4ad8a8',bot:'#c86a3a',hat:'straw',hatC:'#ff4a8a',style:4,hair:'#2a1a10',skin:'#c68a5e',seed:90,bob:0,st:p.hop?2:0,mood:p.hop?'o':'happy'});
  fx.draw();X.bar('LIVES '+lives,String(g.score),'','#ffd04a','#ffe27a');};
 return g;}});

/* ================= SAND GLYPHS ================= */
A.add({id:'sandglyph',name:'SAND GLYPHS',cat:'PUZZLE',tags:'tomb tiles rotate glyph path pipe connect',story:'DR ADA SANDS FOUND A SEALED TOMB. ONLY SUNLIGHT IN THE OLD CHANNELS OPENS THE DOOR.',how:'MOVE THE CURSOR, A TURNS A STONE. LEAD THE SUNLIGHT TO THE DOOR. LIGHT GEMS FOR BONUS.',make(){
 /* round 37: carved sandstone chamber, stones that turn smoothly, light that flows down gold channels, gems, locked stones, a sliding door */
 const g={over:null,score:0},fx=X.fx(),N=6,CS=30,OX=68,OY=34;let b,cur={x:0,y:0},mv=0,lvl=1,wait=0,lit=new Uint8Array(N*N),dist=new Int16Array(N*N),moves=0,vr=new Float32Array(N*N),lock=new Uint8Array(N*N),gem=new Uint8Array(N*N),front=0,par=0,door=0,tt=0,sand=[],ever=new Uint8Array(N*N);
 for(let i=0;i<24;i++)sand.push({x:rnd(W),y:rnd(H),v:.2+rnd(.4)});
 // each stone is a channel: bitmask of open sides (1 up,2 right,4 down,8 left)
 const rot=m=>((m<<1)|(m>>3))&15;
 const make=()=>{b=new Uint8Array(N*N);lock.fill(0);gem.fill(0);vr.fill(0);let x=0,y=0;const path=[[0,0]];const seen=new Set(['0,0']);while(!(x===N-1&&y===N-1)){const opts=[];if(x<N-1)opts.push([1,0]);if(y<N-1)opts.push([0,1]);if(x>0&&Math.random()<.2)opts.push([-1,0]);if(y>0&&Math.random()<.12)opts.push([0,-1]);const ok=opts.filter(o=>!seen.has((x+o[0])+','+(y+o[1])));const o=(ok.length?ok:opts)[ri((ok.length?ok:opts).length)];x+=o[0];y+=o[1];seen.add(x+','+y);path.push([x,y]);if(path.length>40)break;}
  const dir=(a,b2)=>b2[0]>a[0]?2:b2[0]<a[0]?8:b2[1]>a[1]?4:1,opp=d=>d===1?4:d===4?1:d===2?8:2;
  for(let i=0;i<path.length;i++){const[px,py]=path[i];let m=b[py*N+px];if(i===0)m|=8;if(i>0)m|=opp(dir(path[i-1],path[i]));if(i<path.length-1)m|=dir(path[i],path[i+1]);else m|=2;b[py*N+px]=m;}
  const onPath=new Set(path.map(p=>p[1]*N+p[0]));
  if(lvl>=2){const pl=[...onPath].filter(i=>i&&i!==N*N-1);for(let k=0;k<Math.min(3,lvl);k++){const i=pl.splice(ri(pl.length),1)[0];if(i!==undefined)lock[i]=1;}}
  for(let i=0;i<N*N;i++){if(!b[i])b[i]=[5,3,7,1,7][ri(5)];if(lock[i])continue;const r=ri(4);for(let k=0;k<r;k++)b[i]=rot(b[i]);}
  const off=[...Array(N*N).keys()].filter(i=>!onPath.has(i));for(let k=0;k<2;k++){const i=off.splice(ri(off.length),1)[0];if(i!==undefined)gem[i]=1;}
  moves=0;par=path.length*2;front=0;door=0;ever=new Uint8Array(N*N);};
 const flow=()=>{lit.fill(0);dist.fill(0);if(!(b[0]&8))return false;const q=[[0,0]];lit[0]=1;let win=false;while(q.length){const[x,y]=q.shift(),m=b[y*N+x];for(const[d,dx,dy,o]of[[1,0,-1,4],[2,1,0,8],[4,0,1,1],[8,-1,0,2]]){if(!(m&d))continue;const nx=x+dx,ny=y+dy;if(nx===N&&ny===N-1&&x===N-1){win=true;continue;}if(nx<0||ny<0||nx>=N||ny>=N)continue;const j=ny*N+nx;if(!lit[j]&&(b[j]&o)){lit[j]=1;dist[j]=dist[y*N+x]+1;q.push([nx,ny]);}}}return win;};
 make();flow();ever.set(lit);
 g.update=()=>{tt++;for(let i=0;i<N*N;i++)vr[i]*=.7;front+=.25;if(door>0&&door<1)door=Math.min(1,door+.02);for(const s of sand){s.y+=s.v;s.x+=Math.sin(tt*.01+s.v*20)*.2;if(s.y>H){s.y=0;s.x=rnd(W);}}
  if(wait){if(--wait===0){lvl++;make();flow();ever.set(lit);}return;}if(mv)mv--;const k=A.in(0);
  if(A.mouse.t>=239){const mx=Math.floor((A.mouse.x-OX)/CS),my=Math.floor((A.mouse.y-OY)/CS);if(mx>=0&&my>=0&&mx<N&&my<N)cur={x:mx,y:my};}
  if(!mv&&(ax(k)||ay(k))){cur.x=cl(cur.x+ax(k),0,N-1);cur.y=cl(cur.y+ay(k),0,N-1);mv=7;S('blip');}
  if(A.hit(0).a){const i=cur.y*N+cur.x;if(lock[i]){S('lose');A.shake=2;fx.pop(OX+cur.x*CS+15,OY+cur.y*CS+4,'SEALED','#ff8a6a');}else{b[i]=rot(b[i]);vr[i]=-Math.PI/2;moves++;S('hit');fx.debris(OX+cur.x*CS+15,OY+cur.y*CS+15,'#e8c890',4,1.1);const was=lit.slice();const win=flow();front=0;
    if(win){const gems=[...gem].reduce((a,v,j)=>a+(v&&lit[j]?1:0),0),pts=Math.max(20,120+par-moves*2)+gems*40;g.score+=pts;wait=150;door=.01;S('win');A.confetti();fx.pop(160,18,'TOMB OPENED! +'+pts,'#ffe27a');if(gems)fx.pop(160,30,gems+' GEM'+(gems>1?'S':'')+' LIT','#7af0ff');}
    else{let nl=0;for(let j=0;j<N*N;j++)if(lit[j]&&!ever[j]){ever[j]=1;nl++;}if(nl>0){S('coin');g.score+=nl*2;fx.pop(OX+cur.x*CS+15,OY+cur.y*CS-2,'+'+nl*2,'#ffd04a');}}}}};
 // ---------- art ----------
 const glyph=(x,y,k,col)=>{const c=A.c;c.strokeStyle=col;c.lineWidth=1;c.beginPath();
  if(k===0){c.arc(x,y,3,0,6.283);c.moveTo(x,y+3);c.lineTo(x,y+8);c.moveTo(x-3,y+5);c.lineTo(x+3,y+5);}
  else if(k===1){c.moveTo(x-4,y);c.quadraticCurveTo(x,y-5,x+4,y);c.quadraticCurveTo(x,y+5,x-4,y);c.moveTo(x,y-1);c.arc(x,y,1,0,6.283);}
  else if(k===2){c.moveTo(x-4,y+5);c.lineTo(x,y-5);c.lineTo(x+4,y+5);c.closePath();}
  else if(k===3){c.moveTo(x-4,y-4);c.lineTo(x+4,y-4);c.moveTo(x,y-4);c.lineTo(x,y+5);c.moveTo(x-3,y+5);c.quadraticCurveTo(x,y+1,x+3,y+5);}
  else{c.moveTo(x-4,y);c.lineTo(x+4,y);c.moveTo(x-2,y-4);c.lineTo(x+2,y-4);c.moveTo(x-2,y+4);c.lineTo(x+2,y+4);}c.stroke();};
 const bg=()=>{const c=A.c;X.vg(0,0,W,H,['#4a3420','#36261a','#1e140c']);
  for(let y=0;y<H;y+=16)for(let x=(y/16%2)*20-20;x<W;x+=40){const sh=hash(x,y);X.rr(x,y,39,15,1,X.lg(0,y,0,y+15,[X.lt('#5a4028',1+sh*.2),'#4a3420']));c.fillStyle='rgba(255,220,160,.06)';c.fillRect(x,y,39,1);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x,y+14,39,1);if(sh>.6)glyph(x+20,y+6,Math.floor(sh*50)%5,'rgba(30,18,8,.5)');}
  // carved frieze along the top, a sunbeam from a shaft in the ceiling
  X.vg(0,17,W,12,['#7a5a34','#5a4024']);for(let x=6;x<W;x+=14)glyph(x,21,(x/14|0)%5,'rgba(40,24,10,.7)');
  c.save();c.globalCompositeOperation='lighter';c.fillStyle=X.lg(20,0,60,H,['rgba(255,210,130,.18)','rgba(255,210,130,0)']);c.beginPath();c.moveTo(12,17);c.lineTo(42,17);c.lineTo(70,H);c.lineTo(0,H);c.closePath();c.fill();c.restore();
  // board plinth
  X.shadow(OX+N*CS/2,OY+N*CS+8,N*CS*.6,8,.5);X.rr(OX-8,OY-8,N*CS+16,N*CS+16,4,X.lg(0,OY-8,0,OY+N*CS+8,['#8a6a40','#6a5030','#4a3420']));X.rrs(OX-7.5,OY-7.5,N*CS+15,N*CS+15,4,'#d8b070',1.2);X.rr(OX-3,OY-3,N*CS+6,N*CS+6,2,'#2a1a0c');
  // the sun altar on the left and the sealed doorway on the right
  X.rr(OX-34,OY-2,26,34,3,X.lg(0,OY,0,OY+32,['#8a6a40','#5a4024']));X.rr(OX+N*CS+6,OY+(N-1)*CS-14,32,CS+22,3,'#2a1a10');X.rrs(OX+N*CS+6.5,OY+(N-1)*CS-13.5,31,CS+21,3,'#c8a060',1);
  // torches
  for(const tx of[22,300]){X.rr(tx-3,92,6,20,2,'#5a3a20');X.poly([[tx-6,92],[tx+6,92],[tx+4,87],[tx-4,87]],'#7a5430');}
  X.vignette(.5);};
 const stone=(i,px,py)=>{const c=A.c,m=b[i],on=lit[i]&&dist[i]<=front,cx=px+15,cy=py+15;c.save();c.translate(cx,cy);c.rotate(vr[i]);
  X.rr(-14,-14,28,28,3,X.lg(0,-14,0,14,lock[i]?['#c8a878','#a08458','#7a6040']:['#e8c890','#c8a466','#9a7844']));c.fillStyle='rgba(255,255,255,.2)';c.fillRect(-12,-13,24,1.2);c.fillStyle='rgba(0,0,0,.22)';c.fillRect(-12,12,24,1.2);
  for(let k=0;k<6;k++){c.fillStyle='rgba(90,60,20,.18)';c.fillRect(-12+((i*7+k*11)%22),-10+((i*13+k*7)%20),1.5,1);}
  const groove=on?'#ffd04a':'#4a2e14';for(const[d,dx,dy]of[[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]])if(m&d){X.stroke([[0,0],[dx*14,dy*14]],'rgba(30,16,4,.6)',6,'butt');X.stroke([[0,0],[dx*14,dy*14]],groove,3.6,'butt');if(on)X.stroke([[0,0],[dx*14,dy*14]],'rgba(255,250,210,.8)',1,'butt');}
  X.disc(0,0,3.6,'rgba(30,16,4,.6)');X.disc(0,0,2.6,groove);c.restore();
  if(on&&A.gfx!=='off')X.glow(cx,cy,16,'#ffb040',.28);
  if(lock[i]){X.disc(px+24,py+6,3.2,'#3a2410');X.ell(px+24,py+6,2.2,1.4,'#e8e0c8');X.disc(px+24,py+6,.9,'#1a0c04');}
  if(gem[i]){const gl=lit[i]&&dist[i]<=front;if(gl&&A.gfx!=='off')X.glow(px+7,py+7,10,'#7af0ff',.6);X.gem(px+7,py+7,7,gl?'#7af0ff':'#3a6a8a');}};
 g.draw=()=>{const c=A.c;X.cache('vy_tomb37',bg);
  // drifting sand motes in the sunbeam
  for(const s of sand){c.fillStyle='rgba(255,220,150,.35)';c.fillRect(s.x,s.y,1,1);}
  for(const tx of[22,300]){const fl=Math.sin(A.t*.3+tx)*1.5;if(A.gfx!=='off')X.glow(tx,82,30,'#ffb040',.45+.08*Math.sin(A.t*.2+tx));X.ell(tx,80-Math.abs(fl),3.4,7,'#ffb040');X.ell(tx,82,2,4,'#fff0a0');}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)stone(y*N+x,OX+x*CS,OY+y*CS);
  // sun glyph feeding light into the first stone
  {const sx=OX-21,sy=OY+15;if(A.gfx!=='off')X.glow(sx,sy,22,'#ffd04a',.6);X.disc(sx,sy,7,X.rg(sx-2,sy-2,1,sx,sy,7,['#fff6c0','#ffd04a','#c88a20']));for(let k=0;k<8;k++){const a=k/8*TAU+A.t*.02;X.stroke([[sx+Math.cos(a)*9,sy+Math.sin(a)*9],[sx+Math.cos(a)*12,sy+Math.sin(a)*12]],'#ffd04a',1.4);}X.stroke([[sx+7,sy],[OX,sy]],'#ffd04a',3);}
  // the door: a scarab seal that slides up when the light arrives
  {const dx=OX+N*CS+10,dy=OY+(N-1)*CS-10,dh=CS+14,op=door;c.save();c.beginPath();c.rect(dx,dy,24,dh);c.clip();if(op>0){X.vg(dx,dy,24,dh,['#fff0b0','#ffb040']);X.glow(dx+12,dy+dh/2,30,'#ffd04a',.6*op);}
   const oy=-op*dh;X.rr(dx,dy+oy,24,dh,2,X.lg(dx,0,dx+24,0,['#9a7844','#c8a466','#8a6a3a']));X.ell(dx+12,dy+oy+dh/2,6,8,'#5a3a14');X.ell(dx+12,dy+oy+dh/2-1,4.6,6.4,op>0||wait?'#ffd04a':'#7a5a2a');c.strokeStyle='#3a2410';c.lineWidth=.8;c.beginPath();c.moveTo(dx+12,dy+oy+dh/2-6);c.lineTo(dx+12,dy+oy+dh/2+6);c.stroke();c.restore();
   const lastOn=lit[N*N-1]&&(b[N*N-1]&2);if(lastOn)X.stroke([[OX+N*CS,OY+(N-1)*CS+15],[dx,OY+(N-1)*CS+15]],'#ffd04a',3);}
  // cursor
  {const p=1+Math.sin(A.t*.2)*.8,x=OX+cur.x*CS,y=OY+cur.y*CS;X.glow(x+15,y+15,20,'#ffffff',.15);X.rrs(x-p,y-p,CS+2*p,CS+2*p,4,'#fff6d0',1.6);}
  // Dr Ada Sands with her torch
  K.hero(36,226,{s:1.1,top:'#e8d8b0',bot:'#6a5a3a',hat:'straw',hatC:'#8a5a2a',style:2,hair:'#c86a2a',seed:100,bob:wait?Math.abs(Math.sin(A.t*.3))*3:0,arm:wait?-2.6:-1.6,mood:wait?'happy':'o',hold:c=>{X.rr(-1,-6,2,7,.5,'#7a5430');X.ell(0,-8,2.4,3.4,'#ffb040');}});
  X.glow(40,196,26,'#ffb040',.3);
  fx.draw();X.bar('TOMB '+lvl,String(g.score),'TURNS '+moves+' · PAR '+par,'#ffd04a','#ffe27a');};
 return g;}});

/* ================= KOI POND ================= */
A.add({id:'koipond',name:'KOI POND',cat:'SIM',tags:'koi fish pond garden feed',how:'MOVE THE HAND. A SCATTERS FOOD. FEED EVERY KOI BEFORE IT SULKS. SHOO THE HERON WITH B.',make(){
 const g={over:null,score:0},fx=X.fx();let hand={x:160,y:130},koi=[],food=[],t=0,sulks=0,heron=null,cd=0;
 for(let i=0;i<5;i++)koi.push({x:80+rnd(160),y:90+rnd(100),a:rnd(6),hun:.6+rnd(.4),c:[['#ff6a2a','#ffffff'],['#ffffff','#e83a2a'],['#ffd04a','#ff8a2a'],['#2a2a2a','#ff6a2a'],['#ffffff','#2a2a2a']][i]});
 const inPond=(x,y)=>((x-160)/120)**2+((y-142)/70)**2<1;
 g.update=()=>{t++;if(cd)cd--;const k=A.in(0);hand.x=cl(hand.x+ax(k)*2.4,20,W-20);hand.y=cl(hand.y+ay(k)*2.4,60,H-20);const h=A.hit(0);
  if(h.a&&!cd){cd=12;for(let i=0;i<4;i++)food.push({x:hand.x+rnd(16)-8,y:hand.y+rnd(10)-5,l:400});S('blip');}
  if(h.b&&heron&&hyp(heron.x-hand.x,heron.y-hand.y)<40){heron.flee=1;S('hit');g.score+=15;fx.pop(heron.x,heron.y-30,'SHOO! +15','#7dff9a');}
  for(const f of food)f.l--;food=food.filter(f=>f.l>0&&inPond(f.x,f.y));
  for(const q of koi){q.hun-=.0009+t/2e6;let tgt=null,bd=1e9;for(const f of food){const d=hyp(f.x-q.x,f.y-q.y);if(d<bd){bd=d;tgt=f;}}const want=tgt?Math.atan2(tgt.y-q.y,tgt.x-q.x):q.a+Math.sin(t*.01+q.x)*.05;let da=want-q.a;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;q.a+=da*.06;const sp=tgt?1.1:.5;const nx=q.x+Math.cos(q.a)*sp,ny=q.y+Math.sin(q.a)*sp;if(inPond(nx,ny)){q.x=nx;q.y=ny;}else q.a+=.3;
   if(tgt&&bd<5){tgt.l=0;q.hun=Math.min(1,q.hun+.25);g.score+=5;fx.spark(q.x,q.y,'#ffe27a',4,1.2);}if(q.hun<=0){q.hun=.5;sulks++;S('lose');fx.pop(q.x,q.y-12,'SULKING','#8ab8ff');if(sulks>=5)g.over='THE KOI ARE CROSS';}}
  if(!heron&&t>400&&t%600===0)heron={x:Math.random()<.5?40:280,y:100+rnd(80),t:0,flee:0};
  if(heron){heron.t++;if(heron.flee){heron.y-=3;heron.x+=2;if(heron.y<-40)heron=null;}else if(heron.t>240){const q=koi[ri(koi.length)];q.hun=Math.max(0,q.hun-.4);fx.pop(heron.x,heron.y-30,'SNATCH!','#ff6a5a');S('hit');sulks++;heron.flee=1;if(sulks>=5)g.over='THE KOI ARE CROSS';}}};
 g.draw=()=>{const c=A.c;X.cache('vy_koi',()=>{const c=A.c;X.vg(0,0,W,H,['#6aa85a','#5a984a','#4a883e']);for(let i=0;i<120;i++){c.fillStyle=i%2?'rgba(255,255,255,.06)':'rgba(0,0,0,.08)';c.fillRect(hash(i,1)*W,hash(i,2)*H,3,1);}
   for(let i=0;i<16;i++){const a=i/16*TAU;X.disc(160+Math.cos(a)*126,142+Math.sin(a)*76,9,X.rg(0,0,0,0,0,1,['#9a9a92']));X.disc(160+Math.cos(a)*126,142+Math.sin(a)*76,8,X.rg(160+Math.cos(a)*126-3,142+Math.sin(a)*76-3,1,160+Math.cos(a)*126,142+Math.sin(a)*76,8,['#c8c8c0','#8a8a84','#6a6a64']));}
   X.ell(160,142,120,70,X.rg(140,120,10,160,142,130,['#3a8aa8','#1a5a7a','#0e3a52']));for(let i=0;i<6;i++){const a=i*1.1;X.ell(160+Math.cos(a)*80,142+Math.sin(a)*40,9,6,'#3a8a3a');X.poly([[160+Math.cos(a)*80,142+Math.sin(a)*40],[160+Math.cos(a)*80+9,142+Math.sin(a)*40-2],[160+Math.cos(a)*80+9,142+Math.sin(a)*40+2]],'#1a5a7a');}
   X.disc(196,170,3,'#ff8ad8');X.disc(116,110,3,'#ffffff');
   X.rr(20,20,60,30,2,'#7a3a2a');X.poly([[10,22],[50,4],[90,22]],'#3a2a2a');X.poly([[4,24],[50,8],[96,24],[90,22],[50,4],[10,22]],'#c83a2a');tree(290,60,16,'#c86a8a');tree(270,226,12,'#5a9a4a');X.rr(240,30,4,30,0,'#c83a2a');X.rr(270,30,4,30,0,'#c83a2a');X.rr(234,28,46,4,1,'#c83a2a');X.rr(236,36,42,3,1,'#c83a2a');});
  for(let i=0;i<4;i++){const r=((A.t*.3+i*20)%80);c.strokeStyle='rgba(255,255,255,'+(.25-r/320)+')';c.lineWidth=.6;c.beginPath();c.ellipse(130+i*20,130+i*8,r*.5,r*.3,0,0,TAU);c.stroke();}
  for(const f of food)X.disc(f.x,f.y,1.2,'#c8904a');
  for(const q of koi){c.save();c.translate(q.x,q.y);c.rotate(q.a);const sw=Math.sin(A.t*.2+q.x)*.3;X.ell(1,2,10,4,'rgba(0,0,0,.2)');c.save();c.translate(-8,0);c.rotate(sw);X.poly([[0,0],[-7,-4],[-5,0],[-7,4]],X.rgba(q.c[0],.85));c.restore();ink(c=>c.ellipse(0,0,9,3.6,0,0,TAU),q.c[0],.5);X.ell(1,-.6,4,1.8,q.c[1]);X.ell(-4,.8,2.4,1.4,q.c[1]);X.disc(6,-1.6,.7,'#1a1a1a');X.disc(6,1.6,.7,'#1a1a1a');c.restore();if(q.hun<.3&&A.t%40<20)T('!',q.x,q.y-14,'#ff8a7a',1,'c');}
  c.fillStyle='rgba(255,255,255,.12)';c.beginPath();c.ellipse(130,110,40,8,-.2,0,TAU);c.fill();
  if(heron){const hx=heron.x,hy=heron.y;c.save();c.translate(hx,hy);X.stroke([[-2,0],[-3,20]],'#c8a040',1);X.stroke([[2,0],[3,20]],'#c8a040',1);ink(c=>c.ellipse(0,-6,8,6,-.3,0,TAU),'#dce4ec',.6);X.stroke([[5,-10],[8,-24]],'#dce4ec',3);ink(c=>c.ellipse(9,-26,3.6,3,0,0,TAU),'#dce4ec',.6);X.poly([[12,-27],[22,-25],[12,-24]],'#e8b040');X.disc(10,-27,.8,'#1a1a1a');c.restore();}
  c.save();c.translate(hand.x,hand.y);ink(c=>c.ellipse(0,0,6,5,0,0,TAU),'#f2c29a',.6);for(let f=0;f<4;f++)ink(c=>c.ellipse(-4.5+f*3,-5,1.4,2.6,0,0,TAU),'#f2c29a',.5);c.restore();
  fx.draw();X.bar('SULKS '+sulks+'/5',String(g.score),'','#8ab8ff','#ffe27a');};
 return g;}});

/* ================= CABLE CAR ================= */
A.add({id:'cablecar',name:'CABLE CAR',cat:'CLASSICS',tags:'mountain gondola lift timing passengers',how:'A STARTS AND STOPS THE CAR. STOP AT STATIONS TO SWAP RIDERS. STOPS MID-AIR SCARE THEM.',make(){
 const g={over:null,score:0},fx=X.fx(),ST=[30,160,290],SY=[200,120,50];let pos=0,dir=1,go=0,riders=[],wait=[[],[],[]],t=0,scare=0,v=0;
 const yAt=x=>{if(x<=160)return SY[0]+(SY[1]-SY[0])*(x-30)/130;return SY[1]+(SY[2]-SY[1])*(x-160)/130;};
 const xAt=p=>30+p*260;
 g.update=()=>{t++;if(t%Math.max(80,200-t/30|0)===0){const s=ri(3);if(wait[s].length<4){let to=ri(3);if(to===s)to=(s+1)%3;wait[s].push({to,look:ri(6),p:900,seed:ri(99)});}}
  if(A.hit(0).a){go=!go;S('blip');}v+=((go?1:0)-v)*.08;pos+=dir*v*.004;if(pos>=1){pos=1;dir=-1;}if(pos<=0){pos=0;dir=1;}
  const x=xAt(pos);const at=ST.findIndex(s=>Math.abs(s-x)<6);if(!go&&v<.05){if(at>=0){const off=riders.filter(r=>r.to===at);if(off.length){g.score+=off.length*20;S('coin');fx.pop(x,yAt(x)-40,'+'+off.length*20,'#ffe27a');}riders=riders.filter(r=>r.to!==at);while(wait[at].length&&riders.length<4){riders.push(wait[at].shift());S('blip');}}else if(riders.length&&t%40===0){scare++;S('lose');fx.pop(x,yAt(x)-40,'EEK!','#ff8a7a');if(scare>=8){g.over='RIDERS WALKED HOME';return;}}}
  for(const w of wait)for(const r of w){r.p--;if(r.p<=0){r.gone=1;scare++;fx.pop(ST[wait.indexOf(w)],SY[wait.indexOf(w)]-30,'GAVE UP','#ff8a7a');}}for(let i=0;i<3;i++)wait[i]=wait[i].filter(r=>!r.gone);if(scare>=8)g.over='RIDERS WALKED HOME';};
 g.draw=()=>{const c=A.c;X.cache('vy_alps2',()=>{const c=A.c;X.sky(['#3a78c8','#7ab0ea','#cfe2f6','#eef4fb']);X.glow(250,30,90,'#fff6d8',.35);
   const mtn=(pts,lit,shade,snowY)=>{X.poly(pts,X.lg(0,20,0,240,[lit,shade]));for(let k=1;k<pts.length-1;k++){const[px,py]=pts[k],[qx,qy]=pts[k+1];if(qy>py){X.poly([[px,py],[qx,qy],[px+(qx-px)*.15,qy]],'rgba(40,60,100,.22)');}}
    for(let k=1;k<pts.length-1;k++){const[px,py]=pts[k];if(py<snowY){const d=snowY-py;X.poly([[px-d*.7,py+d],[px,py],[px+d*.8,py+d],[px+d*.4,py+d*.75],[px+d*.1,py+d*.95],[px-d*.25,py+d*.7]],'#ffffff');X.poly([[px,py],[px+d*.8,py+d],[px+d*.4,py+d*.75]],'rgba(170,190,230,.6)');}}};
   mtn([[0,130],[40,70],[80,104],[130,44],[190,96],[230,60],[270,84],[320,40],[320,240],[0,240]],'#b8c8e0','#8aa0c0',80);X.vg(0,60,W,80,['rgba(230,240,252,0)','rgba(230,240,252,.55)']);
   mtn([[0,170],[60,62],[110,124],[170,32],[240,112],[290,22],[W,92],[W,240],[0,240]],'#e8eef6','#7a9a8a',70);
   for(let i=0;i<5;i++){const x=20+i*70,y=40+(i%3)*14;X.ell(x,y,28,6,'rgba(255,255,255,.55)');X.ell(x+12,y-3,16,5,'rgba(255,255,255,.7)');}
   X.hills(196,22,'#4a8a4a',0,.02,3);X.hills(206,16,'#3a7a40',40,.03,7);X.vg(0,212,W,28,['#3a7a3a','#24501f']);for(let i=0;i<18;i++)pine(i*19-4,238,18+(i*5)%10,i%2?'#1a4a2a':'#235a34');
   for(let i=0;i<22;i++)pine(110+i*5+(i%3)*2,150+i*1.5+(i%2)*6,9+(i%3)*2,'#2a5a3a');
   const tower=(x,y0,y1)=>{c.strokeStyle='#5a5e68';c.lineWidth=1;c.beginPath();c.moveTo(x-4,y1);c.lineTo(x-1,y0);c.moveTo(x+4,y1);c.lineTo(x+1,y0);for(let y=y1;y>y0;y-=5){const w=4-(y1-y)/(y1-y0)*3;c.moveTo(x-w,y);c.lineTo(x+w,y-5);}c.stroke();X.rr(x-5,y0-2,10,2,1,'#3a3e48');};
   tower(95,SY[0]-30+(SY[1]-SY[0])*(65/130)+2,200);tower(225,SY[1]-30+(SY[2]-SY[1])*(65/130)+2,150);
   c.strokeStyle='#2a2a30';c.lineWidth=1.1;c.beginPath();c.moveTo(30,SY[0]-30);c.lineTo(160,SY[1]-30);c.lineTo(290,SY[2]-30);c.stroke();c.strokeStyle='rgba(40,40,48,.5)';c.lineWidth=.7;c.beginPath();c.moveTo(30,SY[0]-27);c.lineTo(160,SY[1]-27);c.lineTo(290,SY[2]-27);c.stroke();
   for(let i=0;i<3;i++){X.shadow(ST[i],SY[i],26,3,.35);X.rr(ST[i]-22,SY[i]-2,44,4,1,'#6a6a72');X.rr(ST[i]-18,SY[i]-30,36,28,2,X.lg(ST[i]-18,0,ST[i]+18,0,['#a87048','#8a5a3a','#6a4028']));c.fillStyle='rgba(60,30,15,.35)';for(let k=0;k<5;k++)c.fillRect(ST[i]-18,SY[i]-26+k*5,36,.8);
    X.poly([[ST[i]-23,SY[i]-30],[ST[i],SY[i]-45],[ST[i]+23,SY[i]-30]],'#5a2a24');X.poly([[ST[i]-23,SY[i]-30],[ST[i],SY[i]-45],[ST[i]+2,SY[i]-42],[ST[i]-18,SY[i]-30]],'#ffffff');
    X.rr(ST[i]-6,SY[i]-16,12,14,1,'#3a2a20');X.rr(ST[i]-15,SY[i]-24,7,6,1,'#ffd87a');X.rr(ST[i]+8,SY[i]-24,7,6,1,'#ffd87a');X.glow(ST[i]-11,SY[i]-21,8,'#ffd87a',.3);X.glow(ST[i]+11,SY[i]-21,8,'#ffd87a',.3);X.ot(['BASE','MIDDLE','PEAK'][i],ST[i],SY[i]+4,'#ffffff',1,'c');}});
  const x=xAt(pos),y=yAt(x)-30;c.save();c.translate(x,y);c.rotate(Math.sin(A.t*.05)*.03*v+(!go&&riders.length?Math.sin(A.t*.4)*.04:0));X.rr(-1,0,2,12,0,'#3a3a3a');X.rr(-18,12,36,24,4,X.lg(0,12,0,36,['#e84a3a','#a82a24']));X.rr(-15,15,30,10,2,'#bfe4ff');for(let i=0;i<riders.length;i++){const L=LOOKS[riders[i].look];c.save();c.beginPath();c.rect(-15,15,30,10);c.clip();hero(-10+i*7,32,{s:.6,top:L[0],bot:L[1],hat:L[2],hatC:L[3],style:L[4],seed:riders[i].seed,bob:0,mood:!go&&ST.every(s=>Math.abs(s-x)>6)?'o':'happy'});c.restore();X.rr(-12+i*7,27,5,4,1,['#ffd04a','#7dff9a','#7ae8ff'][riders[i].to]);}c.restore();
  for(let s=0;s<3;s++)wait[s].forEach((r,i)=>{const L=LOOKS[r.look];hero(ST[s]-26-i*9,SY[s],{s:.7,d:1,top:L[0],bot:L[1],hat:L[2],hatC:L[3],style:L[4],seed:r.seed,bob:0,mood:r.p<300?'sad':'happy'});X.rr(ST[s]-29-i*9,SY[s]-30,6,4,1,['#ffd04a','#7dff9a','#7ae8ff'][r.to]);});
  for(let i=0;i<3;i++)X.rr(ST[i]-3,SY[i]-56,6,4,1,['#ffd04a','#7dff9a','#7ae8ff'][i]);
  fx.draw();X.bar('RIDING '+riders.length+'/4',String(g.score),go?'MOVING':'STOPPED','#ffe27a','#ffe27a');for(let i=0;i<8;i++)X.disc(126+i*9,30,2.4,i<scare?'#ff5a4a':'rgba(255,255,255,.3)');};
 return g;}});

/* ================= BALLOON CROSSING ================= */
A.add({id:'ballooncross',name:'BALLOON CROSSING',cat:'CLASSICS',tags:'hot air balloon wind mountains',how:'HOLD A TO BURN AND RISE, LET GO TO SINK. EACH HEIGHT HAS ITS OWN WIND. REACH THE FLAGS.',make(){
 const g={over:null,score:0},fx=X.fx();let x=40,y=180,vy=0,fuel=1,flags=[],t=0,lives=3,inv=0,gx2=0;
 const wind=y=>Math.sin(y*.035+t*.002)*1.2;
 const addF=()=>flags.push({x:40+rnd(240),y:50+rnd(120)});addF();addF();
 g.update=()=>{t++;if(inv)inv--;const k=A.in(0);if(k.a&&fuel>0){vy-=.06;fuel-=.003;}vy=(vy+.025)*.97;y+=vy;x+=wind(y)*.8+ax(k)*.2;if(x<10)x=W-10;if(x>W-10)x=10;fuel=Math.min(1,fuel+.0008);
  if(y>214&&!inv){lives--;inv=90;y=150;vy=-1;S('lose');A.shake=5;fx.pop(x,180,'BUMP!','#ff6a5a');if(lives<=0){g.over='BASKET BROKE';return;}}if(y<30){y=30;vy=.3;}
  for(const f of flags)if(hyp(f.x-x,f.y-(y+14))<16){f.done=1;g.score+=20;S('coin');fx.pop(f.x,f.y-14,'+20','#ffe27a');fx.spark(f.x,f.y,'#ffe27a',10,2);}flags=flags.filter(f=>!f.done);while(flags.length<2)addF();gx2+=.2;};
 g.draw=()=>{const c=A.c;X.cache('vy_cap2',()=>{const c=A.c;X.sky(['#f8a86a','#fcd0a0','#fff0d8']);X.glow(60,180,90,'#fff0c0',.5);X.disc(60,170,16,'#fff4d8');
   for(const [hz,col,amp,seed] of [[150,'rgba(200,140,120,.45)',50,1.3],[170,'rgba(180,120,100,.55)',40,4.1]]){c.fillStyle=col;c.beginPath();c.moveTo(0,240);for(let x=0;x<=W;x+=6){const u=x*.02+seed;c.lineTo(x,hz-amp*(.5+.3*Math.sin(u)+.2*Math.sin(u*2.7)));}c.lineTo(W,240);c.fill();}
   for(let k=0;k<5;k++){const x=30+k*68,y=40+(k%3)*18;X.ell(x,y,26,6,'rgba(255,255,255,.55)');X.ell(x+12,y-4,16,6,'rgba(255,255,255,.55)');}c.strokeStyle='rgba(60,40,40,.6)';c.lineWidth=1;for(let k=0;k<4;k++){const x=200+k*9,y=70+(k%2)*5;c.beginPath();c.moveTo(x-3,y-2);c.quadraticCurveTo(x,y,x+3,y-2);c.stroke();}for(const[x,h,col]of[[0,90,'#c8906a'],[60,130,'#b87a5a'],[150,100,'#c8906a'],[220,140,'#a86a4a'],[290,110,'#b87a5a']]){X.poly([[x-30,240],[x-8,240-h],[x+6,240-h-6],[x+30,240-h*.6],[x+50,240]],X.lg(0,240-h,0,240,[X.lt(col,1.2),col,X.lt(col,.6)]));for(let k=0;k<3;k++)X.rr(x-4+k*5,240-h*.7+k*8,3,4,1.5,'#3a2a20');}X.vg(0,214,W,26,['#a87a5a','#7a5a3a']);});
  for(let i=0;i<6;i++){const yy=40+i*30,w=wind(yy);c.globalAlpha=.35;for(let k=0;k<3;k++){const xx=((k*130+gx2*Math.sign(w)*Math.abs(w)*6)%(W+80)+W+80)%(W+80)-40;X.stroke([[xx,yy],[xx+16*Math.sign(w),yy]],'#ffffff',1);X.poly([[xx+16*Math.sign(w),yy-2],[xx+20*Math.sign(w),yy],[xx+16*Math.sign(w),yy+2]],'#ffffff');}c.globalAlpha=1;}
  for(let i=0;i<4;i++){const bx=((i*90+A.t*.15*(i%2?1:-1))%(W+40)+W+40)%(W+40)-20,by=60+i*28;c.globalAlpha=.6;X.ell(bx,by,6,7,['#7ae8ff','#ff8ad8','#ffd04a','#7dff9a'][i]);X.rr(bx-2,by+9,4,3,1,'#7a5430');c.globalAlpha=1;}
  for(const f of flags){X.rr(f.x-1,f.y-12,1.4,16,0,'#3a3a3a');X.poly([[f.x,f.y-12],[f.x+10,f.y-9],[f.x,f.y-6]],A.t%20<10?'#ff4a4a':'#ff8a2a');if(lo())X.glow(f.x,f.y-8,10,'#ffe27a',.3);}
  if(!(inv&&A.t%6<3)){const by=y,burn=A.in(0).a&&fuel>0;c.save();c.translate(x,by);ink(c=>{c.moveTo(-14,-10);c.bezierCurveTo(-18,-34,18,-34,14,-10);c.quadraticCurveTo(8,4,4,8);c.lineTo(-4,8);c.quadraticCurveTo(-8,4,-14,-10);},X.lg(-14,0,14,0,['#ff6a4a','#ffd04a','#ff6a4a']));for(const s of[-7,0,7])X.stroke([[s*.7,-29],[s,6]],'rgba(120,30,20,.35)',.8);X.rr(-14,-18,28,3,1,'rgba(255,255,255,.5)');
   X.stroke([[-4,8],[-5,16]],'#5a3a24',.6);X.stroke([[4,8],[5,16]],'#5a3a24',.6);if(burn){if(lo())X.glow(0,10,12,'#ffb040',.7);X.ell(0,10,2,4,'#ffe080');}hero(0,26,{s:.6,top:'#3a6ac8',bot:'#2a2a3a',hat:'cap',hatC:'#ffd04a',style:0,seed:110,bob:0,arm:burn?-2.6:-.4});X.rr(-7,16,14,9,2,X.lg(0,16,0,25,['#c8945a','#8a5a30']));c.restore();}
  fx.draw();X.bar('FUEL',String(g.score),'','#ffb040','#ffe27a');X.meter(56,7,70,5,fuel,fuel<.2?'#ff5a4a':'#ffb040');hearts(lives,140);};
 return g;}});

/* ================= CARNIVAL PARADE ================= */
A.add({id:'carnival',name:'CARNIVAL PARADE',cat:'PARTY',tags:'dance rhythm parade float samba',how:'PRESS THE ARROW SHOWN AS IT REACHES THE RING. THE CROWD CHEERS LOUDER WITH EVERY STREAK.',make(){
 const g={over:null,score:0},fx=X.fx(),DIRS=['l','u','d','r'],COL=['#ff4a8a','#ffd04a','#4ad8ff','#7dff6a'];let notes=[],t=0,streak=0,miss=0,hype=0,pose=0,poseT=0;
 g.update=()=>{t++;if(poseT)poseT--;const iv=Math.max(20,46-t/120|0);if(t%iv===0)notes.push({d:ri(4),x:W+10});const h=A.hit(0);
  for(const n of notes)n.x-=2+t/3000;let pressed=DIRS.findIndex(d=>h[d]);if(pressed<0&&h.a)pressed=4;if(pressed>=0){poseT=10;pose=pressed%4;const n=notes.filter(n=>!n.done).sort((a,b)=>a.x-b.x)[0];if(n&&Math.abs(n.x-70)<14&&n.d===pressed){n.done=1;streak++;const v=Math.abs(n.x-70)<5?20:10;g.score+=v+Math.min(streak,20);hype=Math.min(1,hype+.08);pose=n.d;poseT=14;S('coin');fx.spark(70,100,COL[n.d],8,1.8);fx.pop(70,74,v===20?'PERFECT':'GOOD',COL[n.d]);}else{streak=0;hype=Math.max(0,hype-.1);S('hit');}}
  for(const n of notes)if(!n.done&&n.x<50){n.done=1;streak=0;miss++;hype=Math.max(0,hype-.15);S('lose');if(miss>=10)g.over='THE PARADE MOVED ON';}notes=notes.filter(n=>!n.done);hype=Math.max(0,hype-.0005);};
 g.draw=()=>{const c=A.c;X.cache('vy_carn',()=>{const c=A.c;X.sky(['#1a0a3a','#3a1a6a','#8a3a8a','#e86a6a'],150);for(let i=0;i<8;i++){const x=i*44,h=40+(i*13)%40;X.rr(x,150-h,40,h,1,['#e86a5a','#f0b040','#5ab8a8','#c86ab8'][i%4]);for(let r=0;r<2;r++)for(let q=0;q<3;q++)X.rr(x+5+q*12,156-h+r*14,7,9,3,'#ffe0a0');}X.vg(0,150,W,90,['#5a4a5a','#3a2a3a']);});
  for(let k=0;k<3;k++){const y=24+k*10;c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=.5;c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(160,y+20,W,y);c.stroke();for(let i=0;i<14;i++){const x=(i*24+A.t*.4*(k%2?1:-1)+k*7)%W,yy=y+Math.sin(x/W*Math.PI)*15;X.poly([[x,yy],[x+5,yy],[x+2.5,yy+6]],COL[(i+k)%4]);}}
  for(let i=0;i<20;i++){const x=(i*17+A.t*(.5+i%3*.3))%W,y=(i*37+A.t*(1+i%2))%150;c.globalAlpha=.7;X.rr(x,y,2,3,0,COL[i%4]);}c.globalAlpha=1;
  const fy=170,fx2=180+Math.sin(A.t*.02)*6;X.shadow(fx2,fy+30,80,6,.4);X.rr(fx2-80,fy,160,26,6,X.lg(0,fy,0,fy+26,['#ffd04a','#ff8a2a','#c84a2a']));for(let i=0;i<10;i++)X.disc(fx2-72+i*16,fy+4,5,COL[i%4]);for(const w of[-56,56]){X.disc(fx2+w,fy+28,8,'#3a2a3a');X.disc(fx2+w,fy+28,3,'#ffd04a');}
  const arms=[[-2.6,.4],[-2.8,-2.8],[.5,.5],[.4,-2.6]];for(let i=0;i<5;i++){const L=LOOKS[(i+2)%6],a=poseT?arms[pose]:[Math.sin(A.t*.15+i)*1.2-1,0];hero(fx2-56+i*28,fy+2-Math.abs(Math.sin(A.t*.2+i))*(2+hype*4),{s:1.15,top:L[0],bot:L[1],hat:i%2?'straw':null,hatC:COL[i%4],style:L[4],seed:120+i,bob:0,arm:a[0],mood:'happy',cape:hype>.6?COL[i%4]:null});}
  crowd(236,16,.8,3);
  c.fillStyle='rgba(0,0,0,.4)';c.fillRect(0,88,W,24);X.rrs(56,86,28,28,6,'#ffffff',1.6);for(const n of notes){if(n.x>W-10)continue;const ar=['<','^','v','>'][n.d];if(lo())X.glow(n.x,100,10,COL[n.d],.4);X.rr(n.x-10,90,20,20,5,COL[n.d]);T(ar,n.x,96,'#1a1020',2,'c');}
  fx.draw();X.bar('STREAK '+streak,String(g.score),'MISSES '+miss+'/10','#ff8ad8','#ffe27a');X.meter(110,20,100,4,hype,'#ff4a8a');};
 return g;}});

/* ================= PENGUIN SLIDE ================= */
A.add({id:'penguinslide',name:'PENGUIN SLIDE',cat:'CLASSICS',tags:'penguin belly slide ice fish toboggan runner downhill',story:'PIP IS LATE FOR SUPPER. BELLY-SLIDE DOWN THE GLACIER RUN AND BRING HOME THE FISH.',how:'LEFT/RIGHT STEER, LEAN INTO BENDS. A HOPS SEALS AND HOLES. GRAB FISH. 3 LIVES.',make(){
 /* round 37: rebuilt as a behind-the-penguin glacier run: curving ice chute with hills, banked snow walls, ramps, aurora */
 const g={over:null,score:0},fx=X.fx(),L=200,N=84,ZC=400,CH=1057,HOR=92,RW=1000,PZ=100;
 const cur=s=>4.6*Math.sin(s*.011)*Math.sin(s*.023+1.3)+1.6*Math.sin(s*.047),hgt=s=>420*Math.sin(s*.019)+180*Math.sin(s*.051+2);
 let pos=0,sp=52,pl={x:0,vx:0,hop:0,air:0,lean:0,trick:0},lives=3,inv=0,t=0,ob=[],nextS=30,fish=0,combo=0,comboT=0,skyX=0,flakes=[],spray=0,best=0,slow=0;
 for(let i=0;i<40;i++)flakes.push({x:rnd(W),y:rnd(H),s:.6+rnd(1.2)});
 const spawn=s=>{const r=Math.random(),lane=()=>(ri(5)-2)*380;
  if(r<.34){const x=lane();for(let k=0;k<4;k++)ob.push({s:s+k*3,x:x+Math.sin((s+k)*.4)*120,k:k===3&&Math.random()<.25?'gold':'fish'});}
  else if(r<.55)ob.push({s,x:lane(),k:'seal'});else if(r<.72)ob.push({s,x:lane(),k:'hole'});else if(r<.86){ob.push({s,x:lane(),k:'ice'});if(t>1200)ob.push({s,x:lane(),k:'ice'});}
  else ob.push({s,x:0,k:'ramp'});};
 g.update=()=>{t++;if(inv)inv--;if(comboT>0&&--comboT===0)combo=0;if(spray)spray--;
  sp=Math.min(118,52+t/38)*(slow>0?.6:1);if(slow>0)slow--;const k=A.in(0),seg=Math.floor((pos+PZ)/L);
  pl.lean+=(ax(k)-pl.lean)*.2;pl.x+=ax(k)*sp*.36-cur(seg)*sp*.032;
  if(Math.abs(pl.x)>RW-120){pl.x=cl(pl.x,-RW-60,RW+60);if(!pl.air){slow=6;spray=4;if(A.t%4===0)S('blip');}}
  if(A.hit(0).a&&!pl.air){pl.air=34;pl.hop=34;S('jump');}
  if(pl.air>0){pl.air--;if(pl.air===0){S('blip');fx.spark(160,214,'#ffffff',8,1.6);if(pl.trick){const pts=50*pl.trick;g.score+=pts;fx.pop(160,170,'TRICK +'+pts,'#ffcf3f');S('coin');pl.trick=0;}}}
  const p0=pos;pos+=sp;const z0=p0+PZ,z1=pos+PZ;skyX+=cur(seg)*sp*.0009;
  if(seg+N>nextS-10){spawn(nextS);nextS+=Math.max(7,16-t/400|0)+ri(6);}
  for(const o of ob){const oz=o.s*L;if(o.done||!(oz>z0&&oz<=z1))continue;const ow=o.k==='seal'?320:o.k==='hole'?380:o.k==='ice'?260:o.k==='ramp'?2*RW:150,hitX=Math.abs(o.x-pl.x)<ow/2+110;if(!hitX)continue;o.done=1;
   if(o.k==='fish'||o.k==='gold'){if(pl.air>20&&o.k==='fish')continue;combo++;comboT=90;const pts=(o.k==='gold'?50:10)*Math.min(4,combo);g.score+=pts;fish++;S(o.k==='gold'?'power':'coin');fx.pop(160+(o.x-pl.x)*.03,176,'+'+pts,o.k==='gold'?'#ffe27a':'#7ae8ff');fx.spark(160,190,o.k==='gold'?'#ffe27a':'#7ae8ff',10,2);}
   else if(o.k==='ramp'){if(!pl.air){pl.air=64;pl.hop=64;pl.trick=1+(sp>90?1:0);S('power');fx.pop(160,150,'AIR!','#ffffff');}}
   else if(pl.air>4&&o.k!=='ice'){g.score+=15;fx.pop(160,168,'CLEAR +15','#c8f0ff');}
   else if(pl.air>14&&o.k==='ice'){g.score+=15;fx.pop(160,168,'CLEAR +15','#c8f0ff');}
   else if(!inv){lives--;inv=90;combo=0;A.shake=7;S('hit');fx.flash('#ff8a8a',6);fx.debris(160,200,o.k==='hole'?'#2a6aa8':'#ffffff',12,2.2);fx.pop(160,160,o.k==='seal'?'BOOP!':o.k==='hole'?'SPLASH!':'THUNK!','#ff8a7a');slow=40;if(lives<=0){g.over='WIPED OUT · '+Math.floor(pos/100)+' M';return;}}}
  ob=ob.filter(o=>o.s*L>pos-L*2);if(t%30===0)g.score++;best=Math.max(best,pos);
  for(const f of flakes){f.y+=f.s*.8+sp*.01;f.x+=-cur(seg)*.4-pl.lean*.6+Math.sin(t*.02+f.s*9)*.2;if(f.y>H){f.y=-4;f.x=rnd(W);}if(f.x<0)f.x+=W;if(f.x>W)f.x-=W;}};
 // ---------- art ----------
 const sky=()=>{const c=A.c;X.sky(['#060c24','#122a5c','#3a5a98','#a890b8','#f0c8b8'],HOR+4);X.stars(80,61,0,0,70,.7);
  c.save();c.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const base=24+i*11;for(let x=0;x<W;x+=2){const y=base+Math.sin(x*.025+i*2)*9+Math.sin(x*.07+i)*3,h=16+Math.sin(x*.05+i*3)*8;c.fillStyle=X.lg(0,y-h,0,y+4,['rgba(80,255,170,0)',['rgba(80,255,170,.18)','rgba(90,210,255,.13)','rgba(170,120,255,.11)'][i],'rgba(80,255,170,0)']);c.fillRect(x,y-h,2,h+4);}}c.restore();
  X.glow(250,HOR,90,'#ffb0a0',.25);X.disc(250,HOR-6,9,'rgba(255,220,200,.6)');};
 const mtn=(y,amp,col,off,seed,snow)=>{const c=A.c;c.beginPath();c.moveTo(0,HOR+4);const pts=[];for(let x=0;x<=W;x+=8){const u=(x+off)*.018;const yy=y-amp*(.55+.3*Math.sin(u+seed)+.25*Math.abs(Math.sin(u*2.7+seed*2)));pts.push([x,yy]);c.lineTo(x,yy);}c.lineTo(W,HOR+4);c.closePath();c.fillStyle=col;c.fill();
  if(snow){c.fillStyle=snow;for(let i=1;i<pts.length-1;i++){const p=pts[i];if(p[1]<pts[i-1][1]&&p[1]<pts[i+1][1])X.poly([[p[0]-7,p[1]+6],[p[0],p[1]],[p[0]+7,p[1]+6],[p[0],p[1]+4]],snow);}}};
 const quad=(x1,y1,w1,x2,y2,w2,col)=>X.poly([[x1-w1,y1],[x1+w1,y1],[x2+w2,y2],[x2-w2,y2]],col);
 const fishS=(x,y,s,gold)=>{const c=A.c;s=Math.max(.25,s);c.save();c.translate(x,y);c.scale(s,s);c.rotate(Math.sin(A.t*.3+x)*.25);if(A.gfx!=='off')X.glow(0,0,14,gold?'#ffe27a':'#7ae8ff',.45);X.poly([[-7,0],[-12,-4],[-12,4]],gold?'#d8a020':'#3a7ad8');ink(c=>c.ellipse(0,0,8,3.6,0,0,TAU),X.lg(0,-4,0,4,gold?['#fff6c0','#e8b030']:['#cfefff','#3a7ad8']),.6);X.disc(4.5,-1,1,'#fff');X.disc(4.8,-1,.5,'#111');c.restore();};
 const seal=(x,y,s)=>{const c=A.c;c.save();c.translate(x,y);c.scale(s,s);X.shadow(0,0,22,4,.3);ink(c=>c.ellipse(0,-8,20,9,0,0,TAU),X.lg(0,-17,0,1,['#b8c0d4','#7a8498','#5a6478']));ink(c=>c.arc(-14,-16,8,0,TAU),X.rg(-16,-19,1,-14,-16,8,['#c8d0e0','#8a94a8']));
  X.disc(-17,-18,1.6,'#1a1a1a');X.disc(-11,-18,1.6,'#1a1a1a');X.disc(-17.4,-18.5,.6,'#fff');X.disc(-11.4,-18.5,.6,'#fff');X.ell(-14,-13,3,2,'#4a4a5a');c.strokeStyle='rgba(30,30,40,.6)';c.lineWidth=.5;for(const k of[-1,1]){c.beginPath();c.moveTo(-14+k*2,-13);c.lineTo(-14+k*8,-14);c.stroke();}
  X.poly([[16,-6],[26,-12],[25,-1]],'#6a7488');c.fillStyle='rgba(30,30,50,.25)';for(let i=0;i<5;i++)c.fillRect(-4+i*4,-12+(i%2)*3,1.5,1.5);c.restore();};
 const penguin=(x,y,air)=>{const c=A.c,lift=air,ln=pl.lean;if(A.gfx!=='off'||1)X.shadow(x,y+2,22-lift*.15,5,.35-lift*.004);if(inv&&A.t%6<3)return;c.save();c.translate(x,y-lift);c.rotate(ln*.18+(pl.trick&&pl.air?(1-pl.air/64)*6.283:0));
  // seen from behind: belly-down, flippers out, feet kicking, head turned to peek
  const kick=Math.sin(A.t*.4)*2;X.ell(-6,2+kick,4,2.4,'#ffa030');X.ell(6,2-kick,4,2.4,'#ffa030');
  ink(c=>{c.moveTo(-14,-6);c.quadraticCurveTo(-30,-2-ln*4,-28,4);c.quadraticCurveTo(-18,0,-12,0);c.closePath();},'#1a1a28',.7);ink(c=>{c.moveTo(14,-6);c.quadraticCurveTo(30,-2+ln*4,28,4);c.quadraticCurveTo(18,0,12,0);c.closePath();},'#1a1a28',.7);
  ink(c=>c.ellipse(0,-8,15,12,0,0,TAU),X.rg(-4,-14,1,0,-8,16,['#4a4a64','#24243a','#121220']));X.ell(-5,-14,6,2.6,'rgba(255,255,255,.18)');
  ink(c=>c.arc(0,-22,8.5,0,TAU),X.rg(-3,-25,1,0,-22,9,['#3a3a52','#181826']));
  X.ell(7.5-ln*2,-21,3,3.4,'#ffffff');X.disc(8.4-ln*2,-21.6,1.2,'#111');X.poly([[10-ln*2,-19.5],[15.5-ln*2,-18.6],[10-ln*2,-17.6]],'#ffa030');
  X.rr(-8,-29,16,4,2,'#d83a3a');X.disc(-6,-31,2.4,'#ffffff');c.fillStyle='#f4f2ec';c.fillRect(-8,-26,16,1.4);
  c.restore();if(!air&&A.gfx!=='off'&&sp>60){for(let k=0;k<2;k++)fx.spark(x+(Math.random()-.5)*20,y+2,'rgba(255,255,255,.8)',1,1.2);}};
 g.draw=()=>{const c=A.c;X.cache('ps_sky37',sky);const seg=Math.floor(pos/L),frac=(pos%L)/L,camX=pl.x*.7,camY=hgt(pos/L)+CH;
  const so=skyX*40;mtn(HOR+2,40,'#5a72a8',so*.4,1,'#e8eef8');mtn(HOR+4,26,'#3a5288',so*.7,4,'#c8d4ec');
  c.fillStyle='rgba(255,220,210,.18)';c.fillRect(0,HOR-4,W,8);
  // project the track near to far, clip hidden segments behind hills, then paint far to near
  const P=[];let x=0,dx=-cur(seg)*frac,maxY=H;
  for(let k=0;k<=N;k++){const s=seg+k,zc=s*L-pos+ZC,scl=56/zc,sx=160+(x-camX)*scl,sy=HOR+(camY-hgt(s))*scl;P.push({s,scl,sx,sy,vis:sy<maxY,x});if(sy<maxY)maxY=sy;x+=dx;dx+=cur(s);}
  for(let k=N-1;k>=0;k--){const a=P[k],b=P[k+1];if(!a.vis||b.sy>=a.sy)continue;const stripe=Math.floor(a.s/3)%2,fog=Math.min(1,k/N*1.4);
   c.fillStyle=stripe?'#dce8f6':'#cfdff2';c.fillRect(0,b.sy,W,a.sy-b.sy+1);
   // banked snow walls
   const wa=a.scl*RW,wb=b.scl*RW;quad(a.sx,a.sy,wa*1.28,b.sx,b.sy,wb*1.28,stripe?'#f4f8ff':'#e4eefa');
   const lip=(p,w,side)=>[p.sx+side*w*1.08,p.sy-p.scl*190];X.poly([[a.sx-wa*1.02,a.sy],lip(a,wa,-1),lip(b,wb,-1),[b.sx-wb*1.02,b.sy]],stripe?'#ffffff':'#eaf2fc');X.poly([[a.sx+wa*1.02,a.sy],lip(a,wa,1),lip(b,wb,1),[b.sx+wb*1.02,b.sy]],stripe?'#c8d8ee':'#b8cce6');
   // the ice chute itself, glossy with speed bands and a centre groove
   quad(a.sx,a.sy,wa,b.sx,b.sy,wb,stripe?'#7ab8e8':'#8ac4ee');quad(a.sx,a.sy,wa*.94,b.sx,b.sy,wb*.94,stripe?'#9ad0f4':'#a8d8f8');
   if(stripe)quad(a.sx,a.sy,wa*.03,b.sx,b.sy,wb*.03,'rgba(255,255,255,.6)');if(k%2===0){quad(a.sx-wa*.5,a.sy,wa*.06,b.sx-wb*.5,b.sy,wb*.06,'rgba(255,255,255,.25)');quad(a.sx+wa*.5,a.sy,wa*.06,b.sx+wb*.5,b.sy,wb*.06,'rgba(255,255,255,.25)');}
   if(fog>.35){c.fillStyle='rgba(200,210,235,'+((fog-.35)*.9).toFixed(2)+')';c.fillRect(0,b.sy,W,a.sy-b.sy+1);}
   // marker flags on the walls
   if(a.s%8===0){for(const side of[-1,1]){const fx_=a.sx+side*wa*1.12,fy=a.sy-a.scl*190,h=a.scl*520;c.fillStyle='#5a4a3a';c.fillRect(fx_-Math.max(.5,a.scl*8),fy-h,Math.max(1,a.scl*16),h);X.poly([[fx_,fy-h],[fx_+side*a.scl*170,fy-h+a.scl*55],[fx_,fy-h+a.scl*110]],side>0?'#ff4d00':'#ffcf3f');}}}
  // obstacles and pickups, far to near
  const vis=ob.filter(o=>o.s>=seg&&o.s<seg+N&&!(o.done&&o.k!=='ramp')).sort((a,b)=>b.s-a.s);
  for(let k=N-1;k>=1;k--){const a=P[k];if(!a.vis)continue;const hs=hash(a.s,7);if(hs<.55)continue;const side=hs>.775?1:-1,wx=side*(RW*1.75+hash(a.s,8)*1800),sx=a.sx+wx*a.scl,h=(500+hash(a.s,9)*500)*a.scl;if(sx<-30||sx>W+30)continue;
   if(hash(a.s,10)>.85){const h2=h;{const h=h2*.55;X.ell(sx,a.sy,h*.6,h*.12,'rgba(80,110,160,.25)');X.ell(sx,a.sy-h*.05,h*.55,h*.45,X.lg(0,a.sy-h*.5,0,a.sy,['#ffffff','#c8dcf0']));if(h>6)X.ell(sx+h*.25,a.sy-h*.08,h*.12,h*.14,'#3a5a8a');}}
   else{X.ell(sx,a.sy,h*.3,h*.07,'rgba(60,90,140,.3)');pine(sx,a.sy,h,'#2a6a5a');X.poly([[sx-h*.12,a.sy-h*.6],[sx,a.sy-h*.76],[sx+h*.12,a.sy-h*.6]],'rgba(255,255,255,.85)');}}
  for(const o of vis){const k=o.s-seg,a=P[k];if(!a||!a.vis)continue;const sx=a.sx+o.x*a.scl,sy=a.sy,s=a.scl/.112;
   if(o.k==='fish'||o.k==='gold')fishS(sx,sy-a.scl*200-Math.sin(A.t*.15+o.s)*a.scl*40,s*1.1,o.k==='gold');
   else if(o.k==='seal')seal(sx,sy,s);
   else if(o.k==='hole'){X.ell(sx,sy,190*a.scl,60*a.scl,'#0c2a50');X.ell(sx,sy+8*a.scl,170*a.scl,44*a.scl,'#1a4a80');X.ell(sx-40*a.scl,sy+4*a.scl,60*a.scl,10*a.scl,'rgba(255,255,255,.25)');c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=Math.max(.5,a.scl*14);c.beginPath();c.ellipse(sx,sy,Math.max(.5,190*a.scl),Math.max(.3,60*a.scl),0,0,TAU);c.stroke();}
   else if(o.k==='ice'){const w=130*a.scl,h=220*a.scl;X.shadow(sx,sy,w*1.1,w*.25,.3);X.poly([[sx-w,sy],[sx-w*.7,sy-h],[sx+w*.4,sy-h*1.1],[sx+w,sy]],X.lg(sx-w,0,sx+w,0,['#ffffff','#c8e4f8','#8ab8e0']));X.poly([[sx+w*.4,sy-h*1.1],[sx+w,sy],[sx+w*.3,sy]],'rgba(60,110,180,.35)');X.stroke([[sx-w*.7,sy-h],[sx+w*.4,sy-h*1.1]],'#ffffff',Math.max(.5,a.scl*10));}
   else if(o.k==='ramp'&&!o.done){const b2=P[k+1]||a,w=RW*.5*a.scl;X.poly([[sx-w,sy],[sx+w,sy],[b2.sx+RW*.5*b2.scl,b2.sy-a.scl*260],[b2.sx-RW*.5*b2.scl,b2.sy-a.scl*260]],X.lg(0,b2.sy-a.scl*260,0,sy,['#ffffff','#9ad0f4']));X.poly([[sx-w,sy],[sx+w,sy],[sx+w,sy+a.scl*30],[sx-w,sy+a.scl*30]],'#5a8ac8');if(a.scl>.01)T('JUMP',sx,sy-a.scl*160,'#ff4d00',Math.max(1,Math.round(a.scl*12)),'c');}}
  // snowfall, speed lines and the penguin
  c.fillStyle='rgba(255,255,255,.8)';for(const f of flakes)c.fillRect(f.x,f.y,f.s,f.s);
  if(sp>80&&A.gfx!=='off'){c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=.8;c.beginPath();for(let i=0;i<10;i++){const a=(i*2.399+A.t*.0)%6.283,r0=60+((A.t*6+i*37)%90);c.moveTo(160+Math.cos(a)*r0,140+Math.sin(a)*r0*.6);c.lineTo(160+Math.cos(a)*(r0+20),140+Math.sin(a)*(r0+20)*.6);}c.stroke();}
  const px=160+(pl.x-camX)*.112,air=pl.air>0?Math.sin((1-pl.air/pl.hop)*Math.PI)*(pl.hop>40?46:22):0;penguin(px,214,air);
  if(spray){for(let k=0;k<3;k++)fx.spark(px+(pl.x>0?16:-16),210,'#ffffff',1,2);}
  fx.draw();X.bar((Math.floor(pos/100))+' M',String(g.score),'','#7ae8ff','#ffe27a');hearts(lives,130);T('FISH '+fish,6,22,'#7ae8ff');if(combo>1)X.ot('COMBO x'+Math.min(4,combo),160,22,'#ffcf3f',1,'c');
  const bend=cur(seg+10);if(Math.abs(bend)>3.5&&A.t%30<20)X.ot(bend>0?'BEND RIGHT >':'< BEND LEFT',160,34,'#ffffff',1,'c');};
 return g;}});

/* ================= FJORD RACE ================= */
A.add({id:'fjordrace',name:'FJORD RACE',cat:'VERSUS',vs:1,tags:'longship rowing race fjord',how:'ALTERNATE LEFT/RIGHT IN A STEADY BEAT TO ROW IN SYNC. A IN A GUST RAISES THE SAIL.',make(){
 const g={over:null,score:0},fx=X.fx(),GOAL=2400,LY=[118,196];let P=[{x:0,v:0,last:'',sail:0,str:0,lt:0,run:0,sync:0},{x:0,v:0,last:'',sail:0,str:0,lt:0,run:0,sync:0}],t=0,gust=0;
 g.timeUp=()=>tu(P[0].x,P[1].x);
 g.update=()=>{t++;if(gust)gust--;else if(t%400===200)gust=120;if(A.cpu){const q=P[1],o={};if(Math.random()<.12+A.ai*.18)o[q.last==='l'?'r':'l']=1;if(gust&&!q.sail&&Math.random()<.04+A.ai*.08)o.a=1;A.bot(o);}
  for(let i=0;i<2;i++){const p=P[i],h=A.hit(i);if(p.str)p.str--;for(const d of['l','r'])if(h[d]){if(p.last!==d){const gap=t-p.lt;p.lt=t;p.run=gap>=10&&gap<=24?p.run+1:0;if(p.run===4){p.sync=1;if(i===0){S('power');fx.pop(110,LY[i]-46,'IN SYNC!','#ffd04a');}}if(p.run<3)p.sync=0;p.v=Math.min(p.sync?3.9:3.4,p.v+(p.sync?.42:.35));p.last=d;p.str=8;if(i===0)S('blip');}else{p.v*=.85;p.run=0;p.sync=0;}}if(h.a&&gust&&!p.sail){p.sail=120;if(i===0)S('power');}if(p.sail){p.sail--;p.v=Math.min(4,p.v+.04);}if(!gust)p.sail=0;if(p.sync&&t-p.lt>30){p.sync=0;p.run=0;}p.v*=.985;p.x+=p.v;if(p.x>=GOAL){g.over=A.win(i);S('win');return;}}g.score=P[0].x/10|0;};
 g.draw=()=>{const c=A.c;X.cache('vy_fjord2',()=>{const c=A.c;X.sky(['#4a6aa8','#8ab0d8','#e4ecf2'],80);X.glow(250,26,70,'#fff4d8',.35);X.disc(250,26,9,'#fffaf0');
    for(let i=0;i<5;i++){const cx=20+i*70+hash(i,1)*30,cy=12+hash(i,2)*22;c.globalAlpha=.75;X.ell(cx,cy,22,4,'#ffffff');X.ell(cx+10,cy-3,12,4,'#ffffff');c.globalAlpha=1;}
    const mtn=(pts,top,bot,sn)=>{X.poly(pts,X.lg(0,0,0,84,[top,bot]));if(sn)for(const[a,b2,w]of sn)X.poly([[a-w,b2+w*1.2],[a-w*.4,b2+w*.9],[a,b2],[a+w*.5,b2+w*.8],[a+w,b2+w*1.3],[a,b2+w*.6]],'#f4f8fc');};
    mtn([[0,84],[30,30],[60,44],[95,8],[140,50],[170,30],[205,58],[240,22],[275,40],[305,12],[W,30],[W,84]],'#8a9ab8','#6a7a98',[[95,8,12],[240,22,9],[305,12,10],[30,30,7]]);
    c.globalAlpha=.35;X.vg(0,40,W,44,['rgba(230,240,250,0)','#e4ecf2']);c.globalAlpha=1;
    mtn([[0,86],[0,26],[22,34],[48,14],[84,48],[118,86]],'#5a6a7a','#33424e',[[48,14,8]]);mtn([[180,86],[214,30],[244,46],[280,16],[W,34],[W,86]],'#627282','#38485a',[[280,16,9]]);
    c.fillStyle='rgba(220,240,255,.7)';c.fillRect(64,40,2,44);c.fillRect(66,46,1,38);X.ell(65,84,5,1.5,'#ffffff');
    for(let i=0;i<24;i++)pine(i*14+hash(i,5)*8,86,10+hash(i,6)*8,i%2?'#24443a':'#2c5242');
    X.vg(0,84,W,156,['#4a7a98','#2e6080','#1c4664','#143a56']);
    c.save();c.translate(0,170);c.scale(1,-1.1);c.globalAlpha=.18;mtn([[0,86],[30,30],[60,44],[95,8],[140,50],[170,30],[205,58],[240,22],[275,40],[305,12],[W,30],[W,86]],'#8a9ab8','#6a7a98');c.restore();c.globalAlpha=1;
    c.fillStyle='rgba(255,244,216,.25)';for(let k=0;k<10;k++)c.fillRect(240-k*1.2,88+k*6,20+k*2.4,1);
    X.vg(0,84,W,4,['rgba(255,255,255,.35)','rgba(255,255,255,0)']);});
  if(gust){c.globalAlpha=Math.min(1,gust/30)*.5;for(let i=0;i<8;i++)X.stroke([[(i*50+t*4)%W,96+i*16],[(i*50+t*4)%W+24,96+i*16]],'#ffffff',1);c.globalAlpha=1;T('GUST! PRESS A',160,96,'#ffffff',1,'c');}
   for(let i=0;i<2;i++){const p=P[i],ly=LY[i],cam=p.x-110,sx=p.x-cam;
    // lane water scrolls with this boat, so speed reads at a glance; distance buoys every 300 and carved rune stones at the line
    c.fillStyle='rgba(210,236,255,.22)';for(let k=0;k<22;k++){const wx=((k*53-cam*1)%(W+40)+W+40)%(W+40)-20,wy=ly-24+(k*13)%40;c.fillRect(wx,wy,10+(k%3)*5,1);}
    c.fillStyle='rgba(10,30,50,.18)';for(let k=0;k<10;k++){const wx=((k*71-cam*.9)%(W+40)+W+40)%(W+40)-20;c.fillRect(wx,ly-8+(k%4)*7,18,1);}
    for(let b=Math.ceil(cam/300)*300;b<cam+W+20;b+=300){const bx=b-cam,by=ly-30+Math.sin(t*.08+b)*1.2;X.disc(bx,by,3.2,b%600?'#e84a3a':'#f4f4f0');X.rr(bx-.6,by-8,1.2,6,0,'#3a2a20');c.globalAlpha=.3;X.ell(bx,by+3,5,1.2,'#ffffff');c.globalAlpha=1;}
    const gx=GOAL-cam;if(gx<W+30){for(let k=0;k<2;k++){const sy=ly-36+k*50;X.ell(gx,sy+22,8,2,'rgba(0,0,0,.25)');X.poly([[gx-6,sy+22],[gx-5,sy+2],[gx-2,sy-2],[gx+3,sy-1],[gx+6,sy+4],[gx+6,sy+22]],X.lg(gx-6,0,gx+6,0,['#9a9a90','#7a7a72','#55554e']));
     for(let r=0;r<3;r++)X.stroke([[gx-2,sy+5+r*5],[gx+2,sy+7+r*5]],'#d8c070',1);c.globalAlpha=.4+.3*Math.sin(t*.1);X.glow(gx,sy+10,9,'#ffd070',.5);c.globalAlpha=1;}}
    if(p.v>.4){c.globalAlpha=Math.min(.5,p.v*.14);X.stroke([[sx-30,ly-2],[sx-30-p.v*14,ly-8-p.v*2]],'#ffffff',1);X.stroke([[sx-30,ly+2],[sx-30-p.v*14,ly+8+p.v*2]],'#ffffff',1);c.globalAlpha=1;}
    if(p.str>4)for(let r=0;r<3;r++){c.globalAlpha=(p.str-4)/4*.8;X.ell(sx-14+r*12+10,ly+8,3+(8-p.str),1.2,'#ffffff');c.globalAlpha=1;}
    if(p.sync){c.globalAlpha=.35+.2*Math.sin(t*.3);X.glow(sx,ly-6,30,'#ffd04a',.35);c.globalAlpha=1;}
   c.save();c.translate(sx,ly);c.rotate(Math.sin(t*.06+i)*.03);if(lo())for(let k=0;k<3;k++){c.globalAlpha=.3-k*.08;X.ell(-30-k*10,6,8+k*4,2,'#ffffff');}c.globalAlpha=1;
   ink(c=>{c.moveTo(-30,-4);c.quadraticCurveTo(-36,-14,-32,-18);c.lineTo(-26,-6);c.lineTo(26,-6);c.lineTo(32,-18);c.quadraticCurveTo(36,-14,30,-4);c.quadraticCurveTo(0,8,-30,-4);},X.lg(0,-18,0,6,['#a87a4a','#7a5430','#5a3a20']));for(let s=0;s<5;s++)ink(c=>c.arc(-20+s*10,-6,3.4,0,TAU),s%2?(i?'#c83a3a':'#2a6ac8'):'#f4ead4',.5);
   X.rr(-1,-40,2,34,0,'#5a3a24');if(p.sail||gust)ink(c=>{c.moveTo(-14,-38);c.lineTo(14,-38);c.quadraticCurveTo(18+(p.sail?6:0),-24,14,-10);c.lineTo(-14,-10);c.quadraticCurveTo(-10+(p.sail?6:0),-24,-14,-38);},p.sail?(i?'#e84a4a':'#3a8ad8'):'rgba(255,255,255,.3)',.6);
   for(let r=0;r<3;r++){hero(-16+r*12,-6,{s:.55,top:i?'#c84a3a':'#3a6ac8',bot:'#3a2a20',hat:'helm',hatC:'#ffd04a',style:r%2?4:1,hair:['#c8a050','#8a3a1a','#e8d8a0'][r],seed:130+r+i*3,bob:0,arm:p.str?-1.6:-.4});const oa=p.str?.6:-.4;X.stroke([[-14+r*12,-8],[-14+r*12+Math.cos(oa+1.2)*14,-8+Math.sin(oa+1.2)*14]],'#c8a070',1);}c.restore();
    X.meter(20,ly+20,280,3,p.x/GOAL,i?'#ff4f9a':'#2fd6c3');if(p.sync)T('IN SYNC',300,ly+12,'#ffd04a',1,'r');}
  fx.draw();X.bar();A.hud2(P[0].x/24|0,P[1].x/24|0);};
 return g;}});

/* ================= SNOW RESCUE ================= */
A.add({id:'snowrescue',name:'SNOW RESCUE',cat:'ACTION',tags:'rescue dog avalanche hikers snow',how:'MOVE THE RESCUE DOG. A SNIFFS: THE RING GLOWS WARMER NEAR A BURIED HIKER. B DIGS.',make(){
 const g={over:null,score:0},fx=X.fx();let d={x:160,y:140,f:1,st:0},hid=[],t=0,sniff=0,warmth=0,dig=0,found=0,cold=1,flk=[];for(let i=0;i<50;i++)flk.push({x:rnd(W),y:rnd(H)});
 const add=()=>hid.push({x:20+rnd(W-40),y:50+rnd(H-70),look:ri(6),seed:ri(99),up:0});add();add();
 g.update=()=>{t++;if(sniff)sniff--;if(dig)dig--;const k=A.in(0),dx=ax(k),dy=ay(k);if(dx)d.f=dx;d.x=cl(d.x+dx*1.8,10,W-10);d.y=cl(d.y+dy*1.8,40,H-8);if(dx||dy)d.st+=.4;cold-=.0006+t/3e6;if(cold<=0){g.over='TOO COLD TO SEARCH';S('lose');return;}
  const near=hid.filter(h=>!h.up).sort((a,b)=>hyp(a.x-d.x,a.y-d.y)-hyp(b.x-d.x,b.y-d.y))[0];const nd=near?hyp(near.x-d.x,near.y-d.y):999;
  if(A.hit(0).a&&!sniff){sniff=50;warmth=cl(1-nd/200,0,1);S('blip');}
  if(A.hit(0).b&&!dig){dig=20;S('hit');fx.debris(d.x+d.f*8,d.y,'#ffffff',8,1.8);if(near&&nd<14){near.up=1;found++;g.score+=50;cold=Math.min(1,cold+.4);S('win');fx.pop(near.x,near.y-30,'FOUND! +50','#7dff9a');fx.spark(near.x,near.y-10,'#ffe27a',14,2);}}
  for(const h of hid)if(h.up)h.up++;hid=hid.filter(h=>h.up<120);while(hid.filter(h=>!h.up).length<2)add();for(const f of flk){f.y+=1.2;f.x+=1+Math.sin(t*.02+f.y*.04);if(f.y>H){f.y=0;f.x=rnd(W);}if(f.x>W)f.x=0;}};
 g.draw=()=>{const c=A.c;X.cache('vy_aval3',()=>{const c=A.c;X.vg(0,0,W,H,['#cfdcec','#e4edf7','#f2f6fb']);X.sky(['#3a5c9a','#8aa8d8','#f4c8a8'],46);X.glow(250,40,90,'#ffd0a0',.35);
 const pk=(pts,col,sn)=>{c.beginPath();c.moveTo(0,60);pts.forEach(p=>c.lineTo(p[0],p[1]));c.lineTo(W,60);c.closePath();c.fillStyle=col;c.fill();if(sn){c.save();c.clip();pts.forEach((p,i)=>{if(i&&i<pts.length-1&&p[1]<pts[i-1][1]&&p[1]<pts[i+1][1])X.poly([[p[0]-9,p[1]+8],[p[0],p[1]],[p[0]+9,p[1]+8],[p[0]+4,p[1]+6],[p[0],p[1]+10],[p[0]-4,p[1]+6]],sn);});c.restore();}};
 pk([[0,30],[30,14],[60,26],[96,6],[132,24],[168,12],[206,28],[240,4],[278,22],[300,14],[320,24]],'#7c90bc','#eef4ff');
 pk([[0,40],[40,26],[80,38],[118,22],[160,40],[200,24],[246,40],[290,28],[320,38]],'#9fb3d8','#ffffff');
 for(let x=0;x<W;x+=7){const h=6+hash(x,7)*8;X.poly([[x,48],[x+3.5,48-h],[x+7,48]],'#3d5a62');}
 c.fillStyle=X.lg(0,44,0,62,['rgba(255,255,255,1)','rgba(242,246,251,0)']);c.fillRect(0,44,W,18);
 c.fillStyle=X.lg(0,200,0,240,['rgba(120,150,200,0)','rgba(120,150,200,.25)']);c.fillRect(0,200,W,40);for(let i=0;i<26;i++){const x=hash(i,1)*W,y=24+hash(i,2)*216,rx=22+hash(i,3)*40;X.ell(x,y+3,rx,5,'rgba(120,150,200,.22)');X.ell(x,y,rx*.9,3.5,'rgba(255,255,255,.7)');}c.strokeStyle='rgba(140,170,215,.28)';c.lineWidth=.8;for(let i=0;i<70;i++){const x=hash(i,11)*W,y=24+hash(i,12)*216,l=8+hash(i,13)*18;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l/2,y-2,x+l,y+.5);c.stroke();}c.strokeStyle='rgba(150,190,225,.7)';c.lineWidth=6;c.beginPath();c.moveTo(-10,150);c.bezierCurveTo(80,120,120,210,200,190);c.bezierCurveTo(250,178,280,230,330,226);c.stroke();c.strokeStyle='rgba(225,240,255,.8)';c.lineWidth=2;c.stroke();for(let i=0;i<9;i++){const x=hash(i,21)*W,y=40+hash(i,22)*190;X.ell(x+1,y+2,5,2,'rgba(90,110,150,.3)');X.ell(x,y,4,2.6,'#6a7080');X.ell(x-1,y-1.2,3,1.4,'#f6f9ff');}c.strokeStyle='rgba(140,165,205,.35)';c.lineWidth=.7;for(const o of[0,3]){c.beginPath();c.moveTo(20+o,30);c.bezierCurveTo(90+o,90,40+o,150,130+o,240);c.stroke();}for(let i=0;i<90;i++){c.fillStyle='rgba(255,255,255,.95)';c.fillRect(hash(i,31)*W,24+hash(i,32)*216,1,1);}for(let i=0;i<8;i++){const x=hash(i,5)*W,y=40+hash(i,6)*190;X.ell(x+6,y+3,12,3,'rgba(90,120,170,.25)');}for(let i=0;i<8;i++){const x=hash(i,5)*W,y=40+hash(i,6)*190;pine(x,y,22,'#2a4a4a');X.ell(x,y-14,6,2,'#fff');}X.rr(270,20,40,26,2,'#8a4a2a');X.poly([[266,20],[290,6],[314,20]],'#ffffff');X.rr(284,30,8,16,1,'#3a2a20');X.rr(296,26,8,6,1,'#ffd87a');});
  if(lo())X.glow(300,30,20,'#ffd87a',.3);
  for(const h of hid){if(!h.up){if(lo()&&A.t%90<4){X.disc(h.x+rnd(4)-2,h.y-2,1,'rgba(200,220,240,.8)');}continue;}const L=LOOKS[h.look],r=Math.min(1,h.up/20);c.save();c.globalAlpha=1-Math.max(0,(h.up-90)/30);hero(h.x,h.y,{s:r,top:L[0],bot:L[1],hat:'beanie',hatC:L[3]||'#c83a3a',style:L[4],seed:h.seed,bob:0,arm:-2.6,mood:'happy'});c.restore();X.ell(h.x,h.y+1,12,3,'rgba(255,255,255,.9)');}
  if(sniff){const r=(50-sniff)*1.2,col=warmth>.66?'#ff4a2a':warmth>.33?'#ffb040':'#4ab8ff';c.strokeStyle=X.rgba(col,sniff/50);c.lineWidth=2;c.beginPath();c.arc(d.x,d.y-6,r,0,TAU);c.stroke();T(warmth>.66?'HOT!':warmth>.33?'WARM':'COLD',d.x,d.y-40,col,1,'c');}
  c.save();c.translate(d.x,d.y);c.scale(d.f,1);X.shadow(0,0,11,3,.3);for(let l=0;l<4;l++){c.save();c.translate(-6+l*4,-5);c.rotate(Math.sin(d.st+l*1.6)*.5);ink(c=>c.rect(-1,0,2.2,5),'#7a4a2a',.5);c.restore();}ink(c=>c.ellipse(0,-9,9,5,0,0,TAU),X.lg(0,-14,0,-4,['#c88a4a','#8a5a2a']));X.ell(-1,-7,5,2,'#f4ead4');X.rr(-3,-15,6,5,1,'#c83a3a');X.disc(0,-15,1.6,'#ffd04a');ink(c=>c.ellipse(9,-13,4.6,4,0,0,TAU),'#c88a4a',.6);X.ell(12,-12,2.4,1.6,'#f4ead4');X.disc(13.6,-12.6,.9,'#1a1a1a');X.disc(9.4,-14.4,.8,'#1a1a1a');ink(c=>c.ellipse(6,-12,1.8,3.4,.3,0,TAU),'#5a3a1a',.5);X.stroke([[-9,-10],[-13,-14+Math.sin(A.t*.5)*2]],'#8a5a2a',1.6);c.restore();
  for(const f of flk)X.disc(f.x,f.y,1,'#ffffff');
  fx.draw();X.bar('FOUND '+found,String(g.score),'WARMTH','#7dff9a','#ffe27a');X.meter(120,12,80,3,cold,cold<.25?'#ff5a4a':'#ffb040');};
 return g;}});

/* ================= CANYON BRIDGE ================= */
A.add({id:'canyonbridge',name:'CANYON BRIDGE',cat:'PUZZLE',tags:'bridge planks canyon build cart',how:'LEFT/RIGHT AIM THE CRANE, A DROPS A PLANK. FILL EVERY GAP, THEN THE CART ROLLS ACROSS.',make(){
 const g={over:null,score:0},fx=X.fx(),N=12,PW=20,OX=40,BY=150;let gaps,laid,cx=6,drop=null,lvl=1,cart=-1,wait=0,planks=0,wasted=0;
 const make=()=>{gaps=[];laid=new Uint8Array(N);for(let i=0;i<N;i++){const isGap=i>0&&i<N-1&&Math.random()<.35+lvl*.05;gaps.push(isGap);if(!isGap)laid[i]=1;}if(!gaps.some(x=>x))gaps[5]=true,laid[5]=0;cart=-1;planks=gaps.filter(x=>x).length+2;};make();
 g.update=()=>{if(wait){if(--wait===0){lvl++;make();}return;}const h=A.hit(0),k=A.in(0);if(A.t%5===0&&ax(k))cx=cl(cx+ax(k)*.5,0,N-1);if(h.l)cx=Math.max(0,cx-1);if(h.r)cx=Math.min(N-1,cx+1);
  if(h.a&&!drop&&cart<0&&planks>0){drop={x:Math.round(cx),y:40,vy:0};planks--;S('blip');}
  if(drop){drop.vy+=.25;drop.y+=drop.vy;if(drop.y>=BY-4){const i=drop.x;if(gaps[i]&&!laid[i]){laid[i]=1;g.score+=15;S('hit');fx.debris(OX+i*PW+10,BY,'#c8945a',6,1.4);fx.pop(OX+i*PW+10,BY-20,'+15','#ffe27a');}else{wasted++;S('lose');fx.pop(OX+i*PW+10,BY-20,'WASTED','#ff8a7a');fx.debris(OX+i*PW+10,BY+40,'#c8945a',8,2);}drop=null;}}
  if(cart<0&&laid.every(v=>v)){cart=0;S('power');}if(cart>=0){cart+=.08;if(cart>=N){g.score+=50+planks*20;wait=60;S('win');A.confetti();fx.pop(160,70,'CROSSED!','#7dff9a');}}
  if(cart<0&&!drop&&planks===0&&!laid.every(v=>v)){g.over='OUT OF PLANKS';S('lose');}};
 g.draw=()=>{const c=A.c;X.cache('vy_canyon',()=>{const c=A.c;X.sky(['#f0a060','#f8c890','#fff0d0'],140);X.glow(250,40,60,'#fff4d0',.6);for(const[x,w]of[[0,40],[280,40]])X.poly([[x,BY],[x+w,BY],[x+w-6,H],[x+6,H]],X.lg(0,BY,0,H,['#c8784a','#8a4a2a','#5a2a1a']));
   X.vg(40,BY,240,H-BY,['#5a2a1a','#3a1a10','#1a0a06']);c.fillStyle='rgba(255,180,120,.08)';for(let i=0;i<8;i++)c.fillRect(40,BY+10+i*10,240,1);X.stroke([[130,H],[150,200],[170,220],[190,H]],'#3a7ab8',4);
   for(const[x,h]of[[60,60],[120,40],[200,70],[260,50]])X.poly([[x-14,140],[x,140-h],[x+14,140]],X.lg(0,140-h,0,140,['#e8986a','#b86a40']));});
  for(let i=0;i<N;i++){const x=OX+i*PW-0;if(!gaps[i]||laid[i]){X.rr(x,BY-4,PW-1,6,1,X.lg(0,BY-4,0,BY+2,['#d8a46a','#a8743a']));c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+PW-2,BY-4,1,6);}}
  X.stroke([[OX,BY-14],[OX+N*PW,BY-14]],'#7a5430',1);for(let i=0;i<=N;i+=3)X.rr(OX+i*PW-1,BY-16,2,14,0,'#7a5430');
  const cxp=OX+cx*PW+10;X.rr(cxp-1,20,2,20,0,'#3a3a3a');X.rr(cxp-14,14,28,8,2,'#ffd04a');X.rr(cxp-14,14,28,2,1,'#fff0a0');if(!drop&&cart<0&&planks>0)X.rr(cxp-9,40,18,5,1,'#c8945a');if(!drop)X.stroke([[cxp,48],[cxp,BY-10]],'rgba(255,255,255,.25)',.6);
  if(drop)X.rr(OX+drop.x*PW+1,drop.y,PW-2,5,1,'#c8945a');
  hero(OX-14,BY,{s:1,d:1,top:'#f0b030',bot:'#3a4a6a',hat:'helm',hatC:'#ffd04a',style:0,seed:140,bob:0,arm:-2.2,mood:'happy'});
  const cpos=cart<0?-1:cart;const cxx=cart<0?OX-34:OX+cpos*PW;c.save();c.translate(cxx+8,BY-6);X.rr(-12,-14,24,12,2,X.lg(0,-14,0,-2,['#8a5a3a','#5a3a20']));for(const w of[-7,7])X.disc(w,0,3.4,'#2a2a2a');for(let k=0;k<3;k++)X.disc(-6+k*6,-15,3.4,['#ffd04a','#c8c8d0','#ff8a4a'][k]);c.restore();
  fx.draw();X.bar('BRIDGE '+lvl,String(g.score),'PLANKS '+planks,'#ffd04a','#ffe27a');};
 return g;}});

/* ================= TEMPLE TORCHES ================= */
A.add({id:'templetorch',name:'TEMPLE TORCHES',cat:'PUZZLE',tags:'temple jungle torches lights out idol explorer',story:'THE EMBER IDOL SLEEPS. LIGHT EVERY BRAZIER AND IT WAKES.',how:'MOVE TO A BRAZIER. A FLIPS IT AND ITS 4 NEIGHBOURS. LIGHT THEM ALL. B SHOWS A HINT.',make(){
 /* 5x5 lights-out on a perspective temple floor. The scramble is made from known presses, so `sol` always holds one
    valid solution: a press toggles its own cell in `sol`, and B points at any cell still in it. */
 const g={over:null,score:0},fx=X.fx(),N=5,RY=[102,130,160,193,229],RS=[.7,.78,.86,.93,1],VX=160,VY=-30;
 let b,sol,ever,lvl=0,wait=0,moves=0,par=0,hints=0,hint=-1,cur={x:2,y:4},ex=0,ey=0,face=1,mv=0,swing=0,chg=new Float32Array(N*N),pulse=[],embers=[],motes=[],stars=0,woke=0,rumble=0;
 const cx=(x,y)=>VX+(x-2)*50*RS[y],at=i=>[cx(i%N,(i/N)|0),RY[(i/N)|0],RS[(i/N)|0]];
 const flip=(x,y,real)=>{for(const[dx,dy]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<N&&ny<N){const i=ny*N+nx;b[i]^=1;if(real){chg[i]=1;if(b[i]&&!ever[i]){ever[i]=1;g.score+=5;}}}}};
 const make=()=>{lvl++;b=new Uint8Array(N*N).fill(1);sol=new Uint8Array(N*N);ever=new Uint8Array(N*N);const k=Math.min(12,2+lvl*1.5|0);
  for(let n=0;n<k;n++){const i=ri(N*N);flip(i%N,(i/N)|0,0);sol[i]^=1;}if(b.every(v=>v)){flip(2,2,0);sol[12]^=1;}for(let i=0;i<N*N;i++)if(b[i])ever[i]=1;
  par=sol.reduce((a,v)=>a+v,0);moves=0;hints=0;hint=-1;woke=0;chg.fill(0);};
 make();{const p=at(cur.y*N+cur.x);ex=p[0];ey=p[1];}
 for(let i=0;i<26;i++)motes.push({x:70+rnd(110),y:20+rnd(180),v:.05+rnd(.12),p:rnd(6)});
 g.update=()=>{for(let i=0;i<N*N;i++)if(chg[i]>0)chg[i]=Math.max(0,chg[i]-.06);if(swing)swing--;if(rumble)rumble--;
  for(const p of pulse)p.t++;pulse=pulse.filter(p=>p.t<12);
  for(const e of embers){e.x+=e.vx+Math.sin(e.t*.2)*.15;e.y+=e.vy;e.t++;}embers=embers.filter(e=>e.t<e.m);
  if(lo()&&A.t%2===0){const lit=[];for(let i=0;i<N*N;i++)if(b[i])lit.push(i);if(lit.length){const p=at(lit[ri(lit.length)]);embers.push({x:p[0]+rnd(6)-3,y:p[1]-22*p[2],vx:rnd(.4)-.2,vy:-.4-rnd(.6),t:0,m:30+ri(30),s:p[2]});}}
  for(const m of motes){m.y+=m.v;m.x+=Math.sin(A.t*.01+m.p)*.12;if(m.y>215){m.y=22;m.x=70+rnd(110);}}
  const tp=at(cur.y*N+cur.x);ex+=(tp[0]-ex)*.25;ey+=(tp[1]-ey)*.25;
  if(wait){woke=Math.min(1,woke+.03);if(--wait===0){if(lvl>=8){g.over='ALL 8 IDOLS AWAKE! WIN';return;}make();}return;}
  if(mv)mv--;const k=A.in(0);if(!mv&&(ax(k)||ay(k))){const ox=cur.x;cur.x=cl(cur.x+ax(k),0,N-1);cur.y=cl(cur.y+ay(k),0,N-1);if(ax(k))face=ax(k);mv=8;if(ox!==cur.x||ay(k))S('blip');}
  const h=A.hit(0);
  if(h.b&&hint<0){const c=[];for(let i=0;i<N*N;i++)if(sol[i])c.push(i);if(c.length){hint=c[ri(c.length)];hints++;g.score=Math.max(0,g.score-10);S('coin');fx.pop(160,88,'THE IDOL WHISPERS... -10','#9affd0');}}
  if(h.a){const i=cur.y*N+cur.x;flip(cur.x,cur.y,1);sol[i]^=1;if(hint===i||(hint>=0&&!sol[hint]))hint=-1;moves++;swing=12;S(b[i]?'hit':'blip');
   const p=at(i);fx.ring(p[0],p[1]-10*p[2],'#ffb040',18*p[2],12);fx.spark(p[0],p[1]-16*p[2],'#ffd070',8,1.8);
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cur.x+dx,ny=cur.y+dy;if(nx>=0&&ny>=0&&nx<N&&ny<N)pulse.push({a:i,b:ny*N+nx,t:0});}
   for(const[dx,dy]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const nx=cur.x+dx,ny=cur.y+dy;if(nx>=0&&ny>=0&&nx<N&&ny<N&&!b[ny*N+nx]){const q=at(ny*N+nx);fx.debris(q[0],q[1]-14*q[2],'#6a6a70',4,.8);}}
   if(b.every(v=>v)){stars=moves<=par?3:moves<=par+4?2:1;const pts=stars*60+lvl*15;g.score+=pts;wait=150;rumble=40;A.shake=5;S('win');A.confetti();fx.flash('#ffd890',10);fx.pop(160,96,'+'+pts,'#ffe27a');for(let n=0;n<3;n++)fx.ring(160,44,'#ffcf3f',40+n*20,20+n*6);}}};
 const flame=(x,y,s,i,amp)=>{const t=A.t*.25+i*1.7,f=Math.sin(t)*1.4*s,f2=Math.cos(t*1.3)*s,h=(17+Math.sin(t*.7)*2)*s*amp,w=6.5*s*Math.min(1,amp+.2);
  if(lo()){X.glow(x,y-h*.4,28*s,'#ff8a30',.42);X.glow(x,y-h*.5,12*s,'#ffe0a0',.35);}
  ink(c=>{c.moveTo(x-w,y);c.quadraticCurveTo(x-w*1.1,y-h*.55,x+f,y-h);c.quadraticCurveTo(x+w*1.1,y-h*.5,x+w,y);c.closePath();},X.lg(0,y-h,0,y,['#ffe8a0','#ff9a2a','#e8401a']),.4);
  X.poly([[x-w*.55,y],[x+f2*.6,y-h*.68],[x+w*.55,y]],X.lg(0,y-h*.7,0,y,['#fffbe0','#ffd050']));X.ell(x,y-1*s,w*.4,2*s,'#ffffff');};
 const brazier=(i)=>{const[x,y,s]=at(i),on=b[i],c=A.c,k=chg[i],hy=y-12*s;
  X.shadow(x,y+1,11*s,3*s,.45);X.rr(x-4*s,y-11*s,8*s,11*s,1.5*s,X.lg(x-4*s,0,x+4*s,0,['#8a9488','#5a6458','#323a32']));X.rr(x-6.5*s,y-3*s,13*s,4*s,1.5*s,X.lg(0,y-3*s,0,y+s,['#7a847a','#3a423a']));
  c.fillStyle='rgba(120,200,110,.35)';c.fillRect(x-4*s,y-11*s,8*s,1.4*s);
  ink(c=>{c.moveTo(x-10*s,hy-3*s);c.quadraticCurveTo(x-9*s,hy+4*s,x,hy+4.5*s);c.quadraticCurveTo(x+9*s,hy+4*s,x+10*s,hy-3*s);c.closePath();},X.lg(0,hy-3*s,0,hy+5*s,on?['#e0b070','#a86a30','#5a3418']:['#8a8478','#5a544a','#2e2a24']),.6);
  X.ell(x,hy-3*s,10*s,2.6*s,on?'#ffb050':'#1e1a16');for(let q=-2;q<=2;q++)X.disc(x+q*3.2*s,hy-3*s+Math.abs(q)*.3,1.4*s,on?(q%2?'#ffe080':'#ff7030'):(q%2?'#3a2a22':'#4a2a1a'));
  if(on)flame(x,hy-3*s,s,i,Math.min(1,1-k*.8+Math.sin(k*9)*k*.4));
  else{if(lo()){X.glow(x,hy-3*s,6*s,'#ff3a1a',.18+.1*Math.sin(A.t*.1+i));c.globalAlpha=.35;for(let q=0;q<3;q++){const ph=((A.t*.6+q*13+i*7)%40)/40;X.disc(x+Math.sin(ph*6+i)*3*s,hy-4*s-ph*22*s,(1.2+ph*3)*s,'#7a7478');}c.globalAlpha=1;}
   if(k>0){c.globalAlpha=k;X.disc(x,hy-8*s-(1-k)*10,6*s*(1.5-k),'#9a9498');c.globalAlpha=1;}}
  if(hint===i){const bob=Math.sin(A.t*.2)*2;X.glow(x,hy-30*s,12,'#7dffc0',.5);X.poly([[x-5,hy-34*s+bob],[x+5,hy-34*s+bob],[x,hy-27*s+bob]],'#7dffc0');}};
 const idol=()=>{const c=A.c,f=b.reduce((a,v)=>a+v,0)/(N*N),e=wait?1:f*f*.8,ry=rumble?Math.sin(rumble*1.3)*1.2:0;
  for(const sx of[143,177]){const ey=48+ry;X.disc(sx,ey,5.5,'#0a0806');if(e>.02){X.glow(sx,ey,10+e*26,'#ffb040',.25+e*.6);X.disc(sx,ey,1.5+e*3.2,X.lt('#ff8a20',1+e*.8));}}
  const mo=woke*5;X.rr(146,64+ry,28,4+mo,1.5,wait?X.lg(0,64,0,70+mo,['#fff0b0','#ff8a20']):'#0e0a08');for(let t=0;t<5;t++)X.rr(148+t*5.2,64+ry,3.4,2.2,.5,'#8a8a78');
  if(wait){const gy=10+Math.sin(A.t*.1)*2+(1-woke)*20;X.glow(160,gy+6,30,'#7dffc0',.5);X.gem(160,gy+6,12,'#4dffb0');if(lo())for(let r=0;r<6;r++){const a=A.t*.02+r*1.047;c.globalAlpha=.12*woke;X.poly([[160,48],[160+Math.cos(a)*200,48+Math.sin(a)*200],[160+Math.cos(a+.15)*200,48+Math.sin(a+.15)*200]],'#ffe8a0');c.globalAlpha=1;}}};
 const bg=()=>{const c=A.c;X.vg(0,0,W,H,['#0c1612','#14221c','#0a0e0c']);
  // back wall blocks with carved friezes
  for(let y=18;y<88;y+=10)for(let x=-((y/10)%2)*9;x<W;x+=18){const v=hash(x|0,y)*.25;X.rr(x+.5,y+.5,17,9,1,X.lg(0,y,0,y+10,[X.lt('#3e4c42',1+v),X.lt('#2a342c',1+v)]));}
  X.vg(0,82,W,6,['rgba(0,0,0,0)','rgba(0,0,0,.5)']);for(let x=6;x<W;x+=24){X.rr(x,24,14,6,1,'rgba(10,16,12,.45)');X.disc(x+7,27,1.6,'rgba(120,150,110,.25)');}
  // idol head
  X.poly([[108,22],[212,22],[200,14],[120,14]],X.lg(0,14,0,22,['#6a7462','#3e463a']));X.rr(112,20,96,10,2,X.lg(0,20,0,30,['#5e6a58','#343c30']));for(let x=118;x<204;x+=10){X.rr(x,22,6,6,1,'#2a3226');X.disc(x+3,25,1.3,'#6a8a5a');}
  X.rr(122,28,76,48,10,X.lg(122,0,198,0,['#3a4636','#6e7a66','#4a5644','#2c3428']));X.rr(114,38,10,22,4,'#46523e');X.rr(196,38,10,22,4,'#46523e');X.disc(119,49,4,'#2a3226');X.disc(201,49,4,'#2a3226');
  X.rr(132,38,22,4,2,'#2a3226');X.rr(166,38,22,4,2,'#2a3226');X.poly([[156,46],[164,46],[167,60],[153,60]],X.lg(153,0,167,0,['#56624e','#7a8670','#3a4436']));X.rr(144,62,32,8,2,'#2a3226');
  c.fillStyle='rgba(0,0,0,.25)';c.fillRect(122,72,76,4);c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.6;c.beginPath();c.moveTo(186,30);c.lineTo(180,44);c.lineTo(184,54);c.moveTo(130,58);c.lineTo(136,70);c.stroke();
  for(let i=0;i<9;i++)X.ell(124+i*9,29+hash(i,9)*2,5,2.5,X.lt('#3a7a34',.8+hash(i,3)*.5));
  // floor in perspective
  X.poly([[0,88],[W,88],[W,H],[0,H]],X.lg(0,88,0,H,['#1e2a22','#34443a','#3c4c40']));c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.8;c.beginPath();
  for(let i=-10;i<=10;i++){c.moveTo(VX+i*76*(88-VY)/(H-VY),88);c.lineTo(VX+i*76,H);}
  for(let j=0;j<9;j++){const y=88+(H-88)*Math.pow(j/8,1.6);c.moveTo(0,y);c.lineTo(W,y);}c.stroke();
  for(let i=0;i<70;i++){const x=hash(i,4)*W,y=92+hash(i,5)*146;X.ell(x,y,3+hash(i,6)*7,1+hash(i,7)*2,i%3?'rgba(60,110,50,.3)':'rgba(0,0,0,.18)');}
  // side walls and pillars
  X.poly([[0,0],[44,0],[44,88],[0,128]],X.lg(0,0,44,0,['#141c16','#24302a']));X.poly([[W,0],[W-44,0],[W-44,88],[W,128]],X.lg(W,0,W-44,0,['#141c16','#24302a']));
  for(const[px,pw]of[[4,26],[W-30,26]]){X.rr(px,0,pw,H,2,X.lg(px,0,px+pw,0,['#2a342c','#5a6852','#3a463a','#1a221c']));for(let y=14;y<H;y+=26){X.rr(px+4,y,pw-8,14,2,'rgba(0,0,0,.25)');X.disc(px+pw/2,y+7,3,'rgba(140,170,120,.22)');X.ell(px+pw/2,y+7,6,2,'rgba(0,0,0,.2)');}c.fillStyle='rgba(255,255,255,.06)';c.fillRect(px+pw*.35,0,2,H);}
  // vines
  for(let i=0;i<16;i++){const x=i<8?8+hash(i,1)*60:W-68+hash(i,1)*60,len=40+hash(i,2)*110;X.stroke([[x,0],[x+Math.sin(i)*6,len*.5],[x+Math.sin(i*2)*4,len]],'#1e4a20',1.4);for(let k=0;k<len;k+=9)X.ell(x+Math.sin(i+k*.05)*5,k+4,3.4,1.6,k%18?'#2e7a2c':'#3e9a38',k*.1+i);}
  // shaft of light from a hole in the roof
  c.globalCompositeOperation='lighter';X.poly([[78,0],[118,0],[212,240],[136,240]],X.lg(0,0,0,240,['rgba(255,240,190,.16)','rgba(255,230,170,.05)','rgba(255,230,170,0)']));c.globalCompositeOperation='source-over';
  X.vignette(.55);};
 g.draw=()=>{const c=A.c;X.cache('vy_temple3',bg);
  const f=b.reduce((a,v)=>a+v,0)/(N*N);c.fillStyle='rgba(2,6,4,'+(.42*(1-f)*(wait?1-woke:1)).toFixed(3)+')';c.fillRect(0,0,W,H);
  if(lo()){for(const m of motes){c.globalAlpha=.25+.25*Math.sin(A.t*.05+m.p);X.disc(m.x+(m.y-20)*.35,m.y,.7,'#fff4d0');}c.globalAlpha=1;
   c.save();c.globalCompositeOperation='lighter';for(let i=0;i<N*N;i++)if(b[i]){const[x,y,s]=at(i);c.save();c.translate(x,y);c.scale(1,.42);X.disc(0,0,30*s,X.rg(0,0,0,0,0,30*s,['rgba(255,150,60,.2)','rgba(255,120,40,0)']));c.restore();}c.restore();}
  idol();
  // cursor ring on the floor
  {const p=at(cur.y*N+cur.x),pu=1+Math.sin(A.t*.15)*.08;c.save();c.translate(p[0],p[1]);c.scale(1,.4);c.strokeStyle='rgba(255,226,122,.9)';c.lineWidth=1.6;c.beginPath();c.arc(0,0,15*p[2]*pu,0,TAU);c.stroke();c.strokeStyle='rgba(255,226,122,.3)';c.lineWidth=4;c.stroke();c.restore();}
  for(const p of pulse){const a=at(p.a),q=at(p.b),t=p.t/12,x=a[0]+(q[0]-a[0])*t,y=a[1]+(q[1]-a[1])*t-12*a[2];X.glow(x,y,8,'#ffb040',.7*(1-t));X.disc(x,y,1.8,'#fff0b0');}
  const er=(ey-RY[0])/(RY[4]-RY[0])*4;
  for(let r=0;r<N;r++){for(let x=0;x<N;x++)brazier(r*N+x);if(Math.round(er)===r){const s=.68*RS[r],sw=swing?Math.sin(swing/12*Math.PI)*-1.8:0;
   hero(ex-15*RS[r]*face,ey+3,{s,d:face,st:Math.abs(ex-at(cur.y*N+cur.x)[0])>1?A.t*.4:0,top:'#c8a060',bot:'#5a4a2a',hat:'cowboy',hatC:'#7a5430',style:0,seed:150,mood:wait?'happy':'o',arm:-1.6+sw,hold:c=>{X.rr(-1,-7,2,8,.5,'#6a4424');if(lo())X.glow(0,-9,7,'#ffb040',.5);X.ell(0,-9.5,2,3,'#ffcf3f');X.ell(0,-9,1,1.6,'#fff4c0');}});}}
  for(const e of embers){c.globalAlpha=1-e.t/e.m;c.fillStyle=e.t<e.m*.4?'#ffe080':'#ff7a30';c.fillRect(e.x,e.y,1.2*e.s,1.2*e.s);}c.globalAlpha=1;
  fx.draw();X.bar('TEMPLE '+lvl+'/8',String(g.score),'MOVES '+moves+'  PAR '+par,'#ffb040','#ffe27a');
  if(hints===0&&!wait&&A.t<400)X.ot('B: HINT',W-38,226,'rgba(170,255,210,.8)',1,'c');
  if(wait){const a=Math.min(1,(150-wait)/15);c.globalAlpha=a;X.panel(90,112,140,40,'#ffcf3f');X.ot('THE IDOL WAKES!',160,118,'#ffe27a',2,'c');for(let s=0;s<3;s++){const on=s<stars;const P=[];for(let k=0;k<10;k++){const an=-Math.PI/2+k*Math.PI/5,rr=k%2?2.6:6;P.push([146+s*14+Math.cos(an)*rr,141+Math.sin(an)*rr]);}X.poly(P,on?'#ffcf3f':'rgba(255,255,255,.18)');}c.globalAlpha=1;}};
 return g;}});

/* ================= LASSO LOOP ================= */
A.add({id:'lassoloop',name:'LASSO LOOP',cat:'ACTION',tags:'cowboy lasso ranch calves',how:'LEFT/RIGHT RIDE. HOLD A TO SPIN THE LASSO, LET GO TO THROW. ROPE THE RUNAWAY CALVES.',make(){
 const g={over:null,score:0},fx=X.fx(),GY=200;let x=60,spin=0,rope=null,calves=[],t=0,escaped=0,roped=0;
 g.update=()=>{t++;const k=A.in(0);x=cl(x+ax(k)*2.2,20,W-20);if(k.a&&!rope){spin=Math.min(1,spin+.03);}else if(spin>0&&!rope){rope={x,y:GY-34,vx:3+spin*3,vy:-2.6-spin*2,r:6+spin*6,l:0};spin=0;S('shoot');}
  if(t%Math.max(50,110-t/40|0)===0)calves.push({x:-14,v:1+rnd(.9)+t/4000,ph:rnd(6),hop:0,c:['#8a5a3a','#f4ead4','#3a2a20'][ri(3)]});
  if(rope){rope.vy+=.12;rope.x+=rope.vx;rope.y+=rope.vy;rope.l++;for(const cv of calves)if(!cv.caught&&rope.y>GY-20&&hyp(cv.x-rope.x,(GY-8)-rope.y)<rope.r+6){cv.caught=1;roped++;g.score+=20+Math.round(cv.v*5);S('coin');fx.pop(cv.x,GY-30,'YEEHAW!','#ffe27a');rope=null;break;}if(rope&&(rope.y>GY||rope.x>W+20))rope=null;}
  for(const cv of calves){if(cv.caught){cv.x+=(30-cv.x)*.04;continue;}cv.x+=cv.v;cv.ph+=.3;if(cv.x>W+10&&!cv.gone){cv.gone=1;escaped++;S('lose');fx.pop(W-30,GY-30,'GOT AWAY','#ff8a7a');if(escaped>=5)g.over='THE HERD IS LOOSE';}}calves=calves.filter(c=>!c.gone&&!(c.caught&&c.x<34));};
 g.draw=()=>{const c=A.c;X.cache('vy_ranch2',()=>{const c=A.c;
   // late-afternoon prairie sky with drifting cumulus and a warm haze at the horizon
   X.sky(['#4a8ad8','#8ac0ec','#d8e4e0','#f4d8a8'],166);X.glow(250,120,110,'#ffe0a8',.3);
   for(const[cx,cy,s]of[[60,40,1.2],[180,28,1.5],[280,56,1],[120,70,.8]]){cloud(cx+2,cy+3,s,'rgba(170,160,190,.55)');cloud(cx,cy,s,'#ffffff');}
   // far mesas: banded strata, a lit face and a shadow face, fading into the haze
   X.hills(156,14,'#c8a888',0,.012,5);
   for(const[mx,mw,mh,fade]of[[150,70,46,.45],[230,90,62,0],[20,60,42,0]]){const top=166-mh;X.poly([[mx,166],[mx+8,top],[mx+mw-12,top],[mx+mw,166]],X.lg(0,top,0,166,['#d8784a','#b05a36','#8a4228']));X.poly([[mx+mw-12,top],[mx+mw,166],[mx+mw-22,166],[mx+mw-24,top+4]],'rgba(80,30,30,.35)');for(let k=1;k<5;k++){const y=top+k*mh/5;X.rr(mx+8-k*.4,y,mw-18,1.2,0,'rgba(120,50,30,.3)');}X.rr(mx+6,top-2,mw-16,3,1,'#e89a6a');if(fade)X.poly([[mx,166],[mx+8,top-2],[mx+mw-12,top-2],[mx+mw,166]],'rgba(232,212,190,'+fade+')');}
   // windmill and a far cattle fence
   X.stroke([[284,166],[288,118]],'#5a4a3a',1.4);X.stroke([[294,166],[288,118]],'#5a4a3a',1.4);for(let k=0;k<3;k++)X.stroke([[285+k*.5,160-k*14],[293-k*.5,160-k*14]],'#5a4a3a',.8);for(let k=0;k<10;k++){const a=k*.628;X.stroke([[288,116],[288+Math.cos(a)*10,116+Math.sin(a)*10]],'#7a6a5a',1.6);}X.disc(288,116,2,'#3a2a20');X.poly([[290,116],[302,112],[302,120]],'#7a6a5a');
   for(let k=0;k<22;k++)X.rr(k*15,158,1.4,8,0,'#7a5a3a');X.rr(0,160,W,.8,0,'#7a5a3a');X.rr(0,163,W,.8,0,'#7a5a3a');
   // the range: dry grass with sage, stones, hoof-worn ruts and tall stems
   X.vg(0,164,W,76,['#d8b874','#b8984e','#8a7036']);
   for(let i=0;i<22;i++){const x=hash(i,71)*W,y=172+hash(i,72)*60,r=4+hash(i,73)*5;X.ell(x,y+1,r,r*.4,'rgba(60,50,20,.25)');for(let k=0;k<5;k++)X.disc(x-r*.6+k*r*.3,y-r*.25+Math.sin(k*2)*1.5,r*.45,k%2?'#8a9a6a':'#a0ae80');}
   for(let i=0;i<30;i++){const x=hash(i,74)*W,y=170+hash(i,75)*66;X.ell(x,y,2+hash(i,76)*2,1.2,'#a89a84');X.ell(x-.5,y-.5,1.2,.6,'#d8ccb8');}
   X.vg(0,204,W,10,['rgba(120,90,50,0)','rgba(120,90,50,.25)','rgba(120,90,50,0)']);
   for(let i=0;i<120;i++){const x=hash(i,1)*W,y=168+hash(i,2)*70;X.stroke([[x,y],[x-1-hash(i,3)*2,y-4-hash(i,4)*5]],hash(i,5)<.5?'#8a7a3a':'#c8b070',1);}
   // corral on the left and a proper red barn on the right
   for(let k=0;k<3;k++)X.rr(4+k*14,166,3,44,1,'#6a4428');for(let r=0;r<4;r++)X.rr(0,172+r*10,40,3,1,'#8a5a30');
   X.rr(W-34,152,34,58,1,X.lg(W-34,0,W,0,['#c84a34','#a83a2a']));for(let k=0;k<7;k++)X.rr(W-34+k*5,152,.8,58,0,'rgba(60,20,10,.3)');X.poly([[W-38,154],[W-17,136],[W+4,154]],'#6a2a1e');X.stroke([[W-38,154],[W-17,136],[W+4,154]],'#f0e8d8',1.2);
   X.rr(W-26,178,18,32,1,'#5a2a1a');X.stroke([[W-26,178],[W-8,210]],'#f0e8d8',1);X.stroke([[W-8,178],[W-26,210]],'#f0e8d8',1);X.rr(W-26,178,18,32,1,'rgba(0,0,0,0)');X.rr(W-21,158,8,8,1,'#f0e8d8');X.rr(W-20,159,6,6,0,'#3a1a10');});
  for(const cv of calves){const b=cv.caught?0:Math.abs(Math.sin(cv.ph))*3;c.save();c.translate(cv.x,GY-b);X.shadow(0,b,9,2,.3);for(let l=0;l<4;l++){c.save();c.translate(-5+l*3.4,-6);c.rotate(Math.sin(cv.ph+l*1.6)*.5);ink(c=>c.rect(-.9,0,1.8,6),cv.c,.5);c.restore();}ink(c=>c.ellipse(0,-9,8,5,0,0,TAU),cv.c);X.disc(-2,-10,2,cv.c==='#f4ead4'?'#3a2a20':'#f4ead4');ink(c=>c.ellipse(8,-12,3.6,3.2,0,0,TAU),cv.c,.6);X.ell(10.6,-11,1.8,1.4,'#e8b0a0');X.disc(8.6,-13,.8,'#1a1a1a');X.poly([[6,-15],[5,-18],[8,-15]],'#f4ead4');if(cv.caught)X.stroke([[0,-9],[30-cv.x,-30]],'#d8b060',.8);c.restore();}
  c.save();c.translate(x,GY);X.shadow(0,2,18,3,.35);const run=x*.3;for(let l=0;l<4;l++){c.save();c.translate(-10+l*6,-14);c.rotate(Math.sin(run+l*1.6)*.4);ink(c=>c.rect(-1.4,0,2.8,14),'#5a3a24',.6);c.restore();}
  ink(c=>c.ellipse(0,-20,15,8,0,0,TAU),X.lg(0,-28,0,-12,['#8a5a3a','#5a3a24']));ink(c=>{c.moveTo(10,-24);c.lineTo(18,-34);c.lineTo(23,-31);c.lineTo(15,-20);c.closePath();},'#7a4a2e');ink(c=>c.ellipse(21,-33,4.6,3,-.6,0,TAU),'#7a4a2e');X.disc(21.6,-34.6,.8,'#1a1a1a');X.stroke([[16,-36],[10,-32],[4,-28]],'#2a1a10',2);
  hero(0,-24,{s:.95,top:'#c83a3a',bot:'#3a4a7a',hat:'cowboy',hatC:'#a87040',style:0,hair:'#2a1a10',seed:160,bob:0,arm:spin?-2.8:-.6});
  if(spin){c.strokeStyle='#d8b060';c.lineWidth=1;c.beginPath();c.ellipse(2,-58,5+spin*8,2+spin*3,0,0,TAU);c.stroke();}c.restore();
  if(rope){c.strokeStyle='#d8b060';c.lineWidth=1;c.beginPath();c.moveTo(x+2,GY-50);c.quadraticCurveTo((x+rope.x)/2,rope.y-20,rope.x,rope.y);c.stroke();c.beginPath();c.ellipse(rope.x,rope.y,rope.r,rope.r*.4,0,0,TAU);c.stroke();}
  fx.draw();X.bar('ROPED '+roped,String(g.score),'LOOSE '+escaped+'/5','#ffe27a','#ffe27a');};
 return g;}});

/* ================= TOPIARY ================= */
A.add({id:'topiary',name:'TOPIARY',cat:'PUZZLE',tags:'hedge garden trim shape',how:'MOVE THE SHEARS. A SNIPS A CLUMP. TRIM THE HEDGE TO THE PLAN. DO NOT CUT INSIDE.',make(){
 const g={over:null,score:0},fx=X.fx(),N=10,CS=14,OX=150,OY=60;let hedge,plan,cur={x:5,y:5},mv=0,lvl=1,wait=0,mist=0;
 const SH=[(x,y)=>((x-4.5)**2+(y-4.5)**2)<16,(x,y)=>y>=Math.abs(x-4.5)*1.6-1&&y<9,(x,y)=>((x-4.5)**2/16+(y-3)**2/6)<1||(x>3&&x<6&&y>5),(x,y)=>((x-2.5)**2+(y-3)**2<5)||((x-6.5)**2+(y-3)**2<5)||(y>=3&&y<=8&&Math.abs(x-4.5)<=4-(y-3)*.8)];
 const make=()=>{const f=SH[(lvl-1)%SH.length];hedge=new Uint8Array(N*N).fill(1);plan=new Uint8Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++)plan[y*N+x]=f(x,y)?1:0;mist=0;};make();
 const left=()=>{let n=0;for(let i=0;i<N*N;i++)if(hedge[i]&&!plan[i])n++;return n;};
 g.update=()=>{if(wait){if(--wait===0){lvl++;make();}return;}if(mv)mv--;const k=A.in(0);if(!mv&&(ax(k)||ay(k))){cur.x=cl(cur.x+ax(k),0,N-1);cur.y=cl(cur.y+ay(k),0,N-1);mv=6;}
  if(A.hit(0).a){const i=cur.y*N+cur.x;if(hedge[i]){hedge[i]=0;S('blip');fx.debris(OX+cur.x*CS+7,OY+cur.y*CS+7,'#4aa83a',6,1.6);if(plan[i]){mist++;g.score=Math.max(0,g.score-10);fx.pop(OX+cur.x*CS+7,OY+cur.y*CS-6,'OOPS','#ff8a7a');S('lose');if(mist>=5){g.over='THE DUCHESS IS NOT AMUSED';return;}}else g.score+=2;}}
  if(!left()){g.score+=80-mist*10;wait=90;S('win');A.confetti();fx.pop(160,30,'MASTERPIECE!','#ffe27a');}};
 g.draw=()=>{const c=A.c;X.cache('vy_garden',()=>{const c=A.c;X.sky(['#8ac8f0','#c8e8f8'],60);X.rr(0,30,W,30,0,'#c8b8a0');for(let i=0;i<10;i++){X.rr(i*34,22,20,38,1,'#e8dcc8');X.rr(i*34-2,18,24,6,1,'#f4ead4');}X.vg(0,56,W,184,['#6ab84a','#5aa83e','#4a8a32']);for(let y=60;y<H;y+=20)for(let x=(y/20%2)*20;x<W;x+=40){c.fillStyle='rgba(255,255,255,.05)';c.fillRect(x,y,20,20);}
   X.rr(OX-4,OY+N*CS,N*CS+8,12,2,'#a8743a');X.rr(OX-8,OY+N*CS+10,N*CS+16,6,2,'#8a5a2e');
   X.rr(14,64,108,120,4,'#f4ead4');X.rrs(14,64,108,120,4,'#a89a80',1);X.ot('THE PLAN',68,70,'#5a4a3a',1,'c');for(let i=0;i<4;i++)X.stroke([[20,170+i*3],[110,170+i*3]],'rgba(90,70,50,.2)',.6);});
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(plan[i])X.rr(28+x*8,80+y*8,7,7,1,'#4a8a3a');else X.rr(28+x*8,80+y*8,7,7,1,'rgba(90,70,50,.08)');}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(!hedge[i])continue;const px=OX+x*CS,py=OY+y*CS,sh=hash(x,y);X.disc(px+7,py+7,8.4,X.rg(px+4,py+4,1,px+7,py+7,9,[plan[i]?'#6ad04a':'#7ac85a','#3a8a2a','#1e5a1a']));if(sh<.3)X.disc(px+4+sh*8,py+4,1.2,'#a8f080');}
  X.rrs(OX+cur.x*CS-1,OY+cur.y*CS-1,CS+2,CS+2,3,A.t%30<20?'#ffffff':'#ffe27a',1.4);c.save();c.translate(OX+cur.x*CS+12,OY+cur.y*CS+12);X.stroke([[0,0],[8,8]],'#c8c8d0',1.6);X.stroke([[0,4],[8,0]],'#c8c8d0',1.6);X.disc(9,9,2.4,'#c83a3a');X.disc(9,0,2.4,'#c83a3a');c.restore();
  hero(296,220,{s:1.1,d:-1,top:'#4a7a3a',bot:'#5a4a2a',hat:'straw',hatC:'#3a6a2a',style:0,hair:'#8a8a8a',seed:170,bob:0,arm:-1.4,mood:mist>2?'sad':'happy'});
  fx.draw();X.bar('HEDGE '+lvl,String(g.score),left()+' CLUMPS TO TRIM','#7dff6a','#ffe27a');for(let i=0;i<5;i++)X.disc(140+i*8,30,2.4,i<mist?'#ff5a4a':'rgba(255,255,255,.3)');};
 return g;}});

/* ================= KITE SURF ================= */
A.add({id:'kitesurf',name:'KITE SURF',cat:'CLASSICS',tags:'kite surf waves jumps tricks',how:'UP/DOWN STEER THE BOARD. A ON A WAVE CREST LAUNCHES A JUMP; HOLD FOR MORE AIR. 3 LIVES.',make(){
 const g={over:null,score:0},fx=X.fx(),SEA=170;let y=SEA,vy=0,air=0,dist=0,t=0,lives=3,inv=0,ob=[],spin=0,lane=0;
 const wave=x=>Math.sin((x+dist)*.03)*8+Math.sin((x+dist)*.011)*5;
 g.update=()=>{t++;if(inv)inv--;const sp=2.4+t/2000;dist+=sp;const k=A.in(0);lane=cl(lane+ay(k)*1.2,-20,40);const sy=SEA+lane+wave(90);
  if(!air){y=sy;if(A.hit(0).a&&wave(90)<-6){air=1;vy=-4;S('jump');}else if(A.hit(0).a){air=1;vy=-2.2;S('jump');}}else{if(k.a)vy-=.08;vy+=.2;y+=vy;spin+=.2;if(y>=sy){air=0;const sp2=Math.round(Math.abs(spin)/TAU);if(sp2>0){g.score+=sp2*25;fx.pop(90,sy-40,sp2+' SPIN +'+sp2*25,'#ffe27a');S('coin');}spin=0;}}
  if(t%Math.max(30,70-t/100|0)===0)ob.push({k:Math.random()<.6?'rock':'buoy',x:W+20,l:-20+rnd(60)});for(const o of ob){o.x-=sp;if(!o.hit&&!inv&&Math.abs(o.x-90)<10&&Math.abs(o.l-lane)<12&&!air){o.hit=1;if(o.k==='buoy'){g.score+=10;S('blip');fx.pop(90,y-30,'+10','#7ae8ff');}else{lives--;inv=80;S('hit');A.shake=5;fx.pop(90,y-30,'WIPEOUT!','#ff6a5a');if(lives<=0)g.over='BOARD SNAPPED';}}}ob=ob.filter(o=>o.x>-20);if(t%20===0)g.score++;};
 g.draw=()=>{const c=A.c;X.cache('vy_surf',()=>{const c=A.c;X.sky(['#3aa8e8','#8ad0f8','#d8f0ff'],140);X.glow(260,40,70,'#fffbe0',.7);X.disc(260,40,14,'#fffbe8');cloud(60,40,1.2);cloud(180,60,.9);X.poly([[0,140],[30,128],[70,134],[100,140]],'#3a8a5a');X.poly([[230,140],[270,122],[320,136],[320,140]],'#4a9a5a');});
  for(let l=0;l<3;l++){c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=8)c.lineTo(x,SEA-20+l*30+wave(x*(1+l*.3))*(1-l*.25));c.lineTo(W,H);c.closePath();c.fillStyle=['#2a8ac8','#1a6aa8','#0e4a88'][l];c.fill();c.fillStyle='rgba(255,255,255,'+(.5-l*.12)+')';for(let x=0;x<W;x+=6)c.fillRect(x,SEA-21+l*30+wave(x*(1+l*.3))*(1-l*.25),4,1.2);}
  for(const o of ob){const oy=SEA+o.l+wave(o.x);if(o.k==='rock'){X.poly([[o.x-10,oy+4],[o.x-5,oy-10],[o.x+6,oy-8],[o.x+10,oy+4]],X.lg(o.x-10,0,o.x+10,0,['#8a8a92','#4a4a52']));X.ell(o.x,oy+3,12,2.4,'rgba(255,255,255,.6)');}else{X.rr(o.x-4,oy-10,8,12,3,'#ff6a2a');X.rr(o.x-4,oy-6,8,2,0,'#fff');X.rr(o.x-1,oy-16,2,6,0,'#3a3a3a');}}
  const kx=150,ky=40+Math.sin(A.t*.03)*8;X.stroke([[90,y-20],[kx-20,ky+8]],'rgba(255,255,255,.7)',.6);X.stroke([[90,y-20],[kx+20,ky+8]],'rgba(255,255,255,.7)',.6);ink(c=>{c.moveTo(kx-30,ky+6);c.quadraticCurveTo(kx,ky-16,kx+30,ky+6);c.quadraticCurveTo(kx,ky-6,kx-30,ky+6);},X.lg(kx-30,0,kx+30,0,['#ff4a8a','#ffd04a','#4ad8ff']),.7);
  if(!(inv&&A.t%6<3)){c.save();c.translate(90,y);c.rotate(air?spin:Math.sin(A.t*.1)*.08);X.rr(-12,-2,24,4,2,X.lg(-12,0,12,0,['#ffd04a','#ff6a2a']));hero(0,-1,{s:.95,top:'#2a2a3a',bot:'#2a8ac8',style:2,hair:'#e8c060',skin:'#c68a5e',seed:180,bob:0,arm:-2.4,mood:air?'o':'happy'});c.restore();if(!air&&lo())for(let k=0;k<4;k++){c.globalAlpha=.5-k*.12;X.disc(76-k*6,y+1,2+k,'#ffffff');}c.globalAlpha=1;}
  fx.draw();X.bar((dist/10|0)+' M',String(g.score),'','#7ae8ff','#ffe27a');hearts(lives,140);};
 return g;}});

/* ================= SPICE TRADER ================= */
A.add({id:'spicetrade',name:'SPICE TRADER',cat:'CARDS',tags:'market trade buy sell prices',how:'LEFT/RIGHT PICK A SPICE. UP BUYS, DOWN SELLS. PRICES SWING DAILY. END WITH MOST COINS.',make(){
 const g={over:null,score:0},fx=X.fx(),SP=[{n:'SAFFRON',c:'#ffb030',b:40},{n:'PEPPER',c:'#3a3a3a',b:12},{n:'CINNAMON',c:'#a8603a',b:18},{n:'CHILLI',c:'#e83a2a',b:9},{n:'CLOVE',c:'#6a3a2a',b:24}];
 let sel=0,coins=100,inv=[0,0,0,0,0],price=SP.map(s=>s.b),hist=SP.map(s=>[s.b]),day=1,t=0,news='',nt=0,last=[];
 g.update=()=>{t++;if(nt)nt--;const h=A.hit(0);if(h.l)sel=(sel+4)%5;if(h.r)sel=(sel+1)%5;
  if(h.u&&coins>=price[sel]){coins-=price[sel];inv[sel]++;S('blip');fx.pop(60+sel*50,160,'-'+price[sel],'#ff8a7a');}if(h.d&&inv[sel]>0){coins+=price[sel];inv[sel]--;S('coin');fx.pop(60+sel*50,160,'+'+price[sel],'#7dff9a');}
  if(t%240===0){day++;let ev=-1;if(Math.random()<.4){ev=ri(5);const up=Math.random()<.5;news=SP[ev].n+(up?' SHIPS SANK - PRICES UP':' CARAVAN ARRIVED - PRICES DOWN');nt=150;price[ev]=Math.max(2,Math.round(price[ev]*(up?1.6:.55)));}
   for(let i=0;i<5;i++){if(i!==ev)price[i]=Math.max(2,Math.round(price[i]+(SP[i].b-price[i])*.25+(rnd(2)-1)*SP[i].b*.18));hist[i].push(price[i]);if(hist[i].length>12)hist[i].shift();}S('hit');}
  g.score=coins+inv.reduce((a,v,i)=>a+v*price[i],0);if(g.score<=0&&coins<2)g.over='BANKRUPT';};
 g.draw=()=>{const c=A.c;X.cache('vy_bazaar',()=>{const c=A.c;X.sky(['#e8a060','#f8c890','#fff0d0'],80);for(let i=0;i<6;i++){const x=i*56;X.rr(x,30,54,50,1,'#d8b888');X.poly([[x,30],[x+27,14],[x+54,30]],'#c8a070');X.rr(x+20,50,14,30,6,'#5a3a24');}
   X.vg(0,80,W,160,['#c89a6a','#a87a4a','#7a5432']);for(let i=0;i<10;i++)X.poly([[i*32,82],[i*32+32,82],[i*32+32,94],[i*32+16,98],[i*32,94]],i%2?'#f4ead4':'#c83a3a');});
  hero(30,186,{s:1.2,d:1,top:'#4a3a8a',bot:'#2a2a3a',hat:'hood',hatC:'#c8a040',style:0,skin:'#c68a5e',seed:190,bob:0,arm:-1,mood:'happy'});
  for(let i=0;i<5;i++){const x=60+i*50,s=SP[i],on=i===sel;X.rr(x,104,44,74,4,on?'rgba(255,230,140,.35)':'rgba(0,0,0,.25)');X.rrs(x,104,44,74,4,on?'#ffe27a':'rgba(255,255,255,.2)',1);X.ell(x+22,126,16,7,'#8a5a30');X.ell(x+22,123,14,6,s.c);for(let k=0;k<6;k++)X.disc(x+12+k*4,121+(k%2),1.4,X.lt(s.c,1.3));
   const hs=hist[i],mx=Math.max(...hs),mn=Math.min(...hs);c.strokeStyle=hs[hs.length-1]>=hs[0]?'#7dff9a':'#ff8a7a';c.lineWidth=1;c.beginPath();hs.forEach((v,j)=>{const px=x+4+j*3.2,py=150-(v-mn)/Math.max(1,mx-mn)*12;j?c.lineTo(px,py):c.moveTo(px,py);});c.stroke();
   T(s.n.slice(0,6),x+22,108,'#fff0d0',1,'c');T(String(price[i]),x+22,156,'#ffe27a',1,'c');T('X'+inv[i],x+22,168,'#ffffff',1,'c');}
  X.rr(60,186,250,20,3,'rgba(0,0,0,.35)');T('UP BUY  DOWN SELL',185,193,'#fff0d0',1,'c');if(nt){X.panel(40,214,240,20,'#ffe27a');T(news.slice(0,38),160,220,'#ffe27a',1,'c');}
  fx.draw();X.bar('COINS '+coins,'DAY '+day,'WORTH '+g.score,'#ffe27a','#fff0d0');};
 return g;}});

/* ================= MUSEUM GUARD ================= */
A.add({id:'museumguard',name:'MUSEUM GUARD',cat:'ACTION',tags:'museum night thieves flashlight',how:'PATROL THE HALL. SHINE YOUR TORCH ON A THIEF AND PRESS A TO CATCH THEM. HOLD B TO SPRINT.',make(){
 const g={over:null,score:0},fx=X.fx();let stam=1,p={x:160,y:160,d:1,st:0,a:0},th=[],art=[1,1,1,1,1],t=0,caught=0,lost=0;
 const AX=[40,100,160,220,280];
 g.update=()=>{t++;const k=A.in(0),dx=ax(k),dy=ay(k);if(dx||dy){p.a=Math.atan2(dy,dx);if(dx)p.d=dx;}const run=k.b&&stam>.05&&(dx||dy);stam=cl(stam+(run?-.012:.004),0,1);const sp=run?2.6:1.6;p.x=cl(p.x+dx*sp,10,W-10);p.y=cl(p.y+dy*sp,100,H-10);if(dx||dy)p.st+=.3;
  if(t%Math.max(80,Math.round((220-t/30)/(.7+A.ai*.4)))===0){const i=ri(5);if(art[i])th.push({x:Math.random()<.5?-10:W+10,y:110+rnd(110),tg:i,has:0,seen:0});}
  for(const q of th){const tx=q.has?(q.x<160?-20:W+20):AX[q.tg],ty=q.has?q.y:96;const d=hyp(tx-q.x,ty-q.y)||1,sp=q.seen?.4:.9;q.x+=(tx-q.x)/d*sp;q.y+=(ty-q.y)/d*sp;if(!q.has&&d<4&&art[q.tg]){q.has=1;art[q.tg]=0;S('lose');fx.pop(AX[q.tg],70,'STOLEN!','#ff6a5a');}
   const ex=q.x-p.x,ey=q.y-p.y,dd=hyp(ex,ey);let da=Math.atan2(ey,ex)-p.a;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;q.seen=dd<110&&Math.abs(da)<.45;
   if(q.seen&&A.hit(0).a&&dd<60){q.done=1;caught++;g.score+=q.has?40:25;if(q.has){art[q.tg]=1;fx.pop(AX[q.tg],70,'RECOVERED','#7dff9a');}S('coin');fx.pop(q.x,q.y-30,'GOTCHA!','#ffe27a');}
   if(q.has&&(q.x<-15||q.x>W+15)){q.done=1;lost++;if(lost>=3)g.over='THE GALLERY WAS EMPTIED';}}th=th.filter(q=>!q.done);for(let i=0;i<5;i++)if(!art[i]&&!th.some(q=>q.tg===i&&q.has)&&t%600===0)art[i]=1;};
 g.draw=()=>{const c=A.c;X.cache('vy_museum2',()=>{const c=A.c;X.vg(0,0,W,100,['#5a2a34','#4a2430','#3a1c28']);c.fillStyle='rgba(255,220,200,.04)';for(let x=0;x<W;x+=6)c.fillRect(x,8,3,70);
   X.rr(0,0,W,8,0,'#e8dcc4');X.rr(0,7,W,2,0,'#b8a888');for(let x=4;x<W;x+=10)X.rr(x,2,4,4,1,'#cfc2a6');
   X.rr(0,80,W,18,0,'#3a2418');for(let x=6;x<W;x+=28){X.rrs(x+.5,82.5,22,12,1,'rgba(255,220,170,.25)',1);}X.rr(0,79,W,2,0,'#c8a060');X.rr(0,97,W,2,0,'#2a1810');
   [10,70,130,190,250,310].forEach(x=>{X.rr(x-5,8,10,90,0,X.lg(x-5,0,x+5,0,['#d8ccb0','#f4ead4','#b8a888']));c.fillStyle='rgba(0,0,0,.08)';for(let k=-3;k<4;k+=2)c.fillRect(x+k,10,1,86);X.rr(x-7,8,14,4,1,'#e8dcc4');X.rr(x-7,92,14,6,1,'#c8bca0');});
   X.vg(0,100,W,140,['#2a2630','#3a3440','#4a4250']);
   for(let r=0;r<8;r++){const y0=100+r*r*2.2+r*6,y1=100+(r+1)*(r+1)*2.2+(r+1)*6;for(let q=-8;q<9;q++){const x0=160+q*24*(1+r*.28)-12*(1+r*.28),x1=160+q*24*(1+(r+1)*.28)-12*(1+(r+1)*.28),x2=x1+24*(1+(r+1)*.28),x3=x0+24*(1+r*.28);X.poly([[x0,y0],[x3,y0],[x2,y1],[x1,y1]],(q+r)&1?'rgba(235,228,218,.16)':'rgba(20,16,28,.22)');}}
   c.fillStyle='rgba(255,255,255,.05)';for(let k=0;k<5;k++)c.fillRect(0,104+k*28,W,1);
   X.poly([[132,100],[188,100],[214,H],[106,H]],'#6a1820');X.poly([[136,100],[184,100],[206,H],[114,H]],'#8a2430');c.fillStyle='rgba(255,200,120,.25)';c.fillRect(0,0,0,0);X.stroke([[136,100],[114,H]],'rgba(255,210,120,.5)',1);X.stroke([[184,100],[206,H]],'rgba(255,210,120,.5)',1);
   for(let i=0;i<5;i++){const x=AX[i];X.glow(x,52,34,'#fff0c0',.18);X.poly([[x-6,8],[x+6,8],[x+26,98],[x-26,98]],'rgba(255,240,200,.05)');X.rr(x-20,28,40,48,2,X.lg(x-20,28,x+20,76,['#f0d070','#b88a30','#e8c060','#8a6020']));X.rrs(x-18.5,29.5,37,45,1,'rgba(90,60,10,.6)',1);X.rr(x-15,33,30,38,1,'#1a1a24');X.rr(x-4,8,8,3,1,'#2a2a2a');X.disc(x,12,2,'#fff8d0');
    X.disc(x-16,102,1.6,'#c8a040');X.disc(x+16,102,1.6,'#c8a040');X.rr(x-17,102,2,12,0,'#c8a040');X.rr(x+15,102,2,12,0,'#c8a040');c.strokeStyle='#a01830';c.lineWidth=1.6;c.beginPath();c.moveTo(x-16,104);c.quadraticCurveTo(x,110,x+16,104);c.stroke();X.ell(x,115,18,2,'rgba(0,0,0,.25)');}
   X.ell(160,98,60,3,'rgba(0,0,0,.3)');});
  for(let i=0;i<5;i++){const x=AX[i];if(art[i]){const pal=[['#3a6ab8','#ffd04a'],['#c83a3a','#f4ead4'],['#4a9a4a','#ffd8a0'],['#8a4ad8','#ff8ad8'],['#e8a040','#3a3a8a']][i];X.rr(x-15,33,30,38,1,pal[0]);if(i===0){X.disc(x,48,8,pal[1]);}else if(i===1){K.hero(x,70,{s:1,top:'#2a2a3a',bot:'#2a2a3a',style:2,seed:200,bob:0,mood:'happy'});}else if(i===2){c.save();c.beginPath();c.rect(x-15,33,30,38);c.clip();X.hills(62,6,pal[1],x,.2,1);c.restore();X.poly([[x-12,70],[x-4,50],[x+4,60],[x+12,70]],'#2a6a3a');}else if(i===3){for(let k=0;k<4;k++)X.disc(x-8+k*5,44+k*6,4,pal[1]);}else{X.poly([[x-10,66],[x,40],[x+10,66]],pal[1]);}}else{T('?',x,48,'#5a5a6a',2,'c');}X.rr(x-10,76,20,5,1,'#e8dcc8');}
  for(const q of th){K.hero(q.x,q.y,{s:1,d:q.x<160?1:-1,st:A.t*.3,top:'#1a1a24',bot:'#1a1a24',hat:'beanie',hatC:'#1a1a24',style:0,skin:'#c8a088',seed:210,mood:q.seen?'o':'happy',hold:q.has?(c=>{X.rr(-5,-4,10,8,1,'#c8a040');}):null});}
  // darkness with the torch cone cut out
  c.save();c.fillStyle='rgba(6,6,16,.82)';c.beginPath();c.rect(0,0,W,H);const L=120,a=p.a;c.moveTo(p.x,p.y-14);c.arc(p.x,p.y-14,L,a+.45,a-.45,true);c.closePath();c.fill('evenodd');c.restore();
  if(lo()){c.save();c.globalCompositeOperation='lighter';X.poly([[p.x,p.y-14],[p.x+Math.cos(a-.45)*L,p.y-14+Math.sin(a-.45)*L],[p.x+Math.cos(a+.45)*L,p.y-14+Math.sin(a+.45)*L]],X.rg(p.x,p.y-14,2,p.x,p.y-14,L,['rgba(255,240,180,.25)','rgba(255,240,180,0)']));c.restore();}
  for(let i=0;i<5;i++)if(art[i]&&lo()){X.glow(AX[i],20,10,'#ff4040',.25);X.disc(AX[i],20,1.4,A.t%40<20?'#ff4040':'#5a1010');}
  K.hero(p.x,p.y,{s:1.05,d:p.d,st:p.st,top:'#2a3a6a',bot:'#1a1a2a',hat:'cap',hatC:'#1a2a5a',style:0,seed:220,arm:-1.2,hold:c=>{X.rr(-1.5,-1,3,6,1,'#3a3a3a');X.disc(0,-1,2,'#fff8d0');}});
  if(lo())for(let i=0;i<5;i++){c.save();c.globalCompositeOperation='lighter';X.poly([[AX[i]-5,12],[AX[i]+5,12],[AX[i]+18,74],[AX[i]-18,74]],'rgba(255,240,200,.06)');c.restore();}
  fx.draw();X.bar('CAUGHT '+caught,String(g.score),'LOST '+lost+'/3','#ffe27a','#ffe27a');if(stam<.99)X.meter(p.x-10,p.y+6,20,2,stam,'#7dd0ff');};
 return g;}});

/*NEXT*/
})();
