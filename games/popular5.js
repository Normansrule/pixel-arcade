(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx,E=A.emoji,B3=A.box3,F=A.face;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});const hi=()=>A.gfx==='high',lo=()=>A.gfx!=='off';
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0);
const star=(x,y,r,col)=>{const P=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;P.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr]);}X.poly(P,col);};

/* ---- BURGER RUSH ---- */
const ING=[['BUN','#e0a050'],['PATTY','#6a3a1a'],['CHEESE','#ffd83a'],['LETTUCE','#5ac040'],['TOMATO','#e03a2a'],['ONION','#f0e0f0']];
A.add({id:'burger',name:'BURGER RUSH',cat:'SIM',how:'PICK AN INGREDIENT, A ADDS IT, B SERVES. MATCH THE ORDER BEFORE THEY LEAVE.',make(){
 const g={over:null,score:0},fx=X.fx();let sel=0,stack=[],orders=[],t=0,lives=3,msg='',mt=0,drop=0,fly=null,bad=0;const newO=()=>{const n=2+ri(Math.min(4,1+g.score/60|0));const mid=[];for(let i=0;i<n;i++)mid.push(1+ri(5));orders.push({want:[0,...mid,0],pat:Math.max(600,1400-g.score*6),max:0,id:ri(99),in:0});orders[orders.length-1].max=orders[orders.length-1].pat;};newO();
 g.update=()=>{t++;if(mt)mt--;if(drop)drop--;if(bad)bad--;orders.forEach(o=>{if(o.in<1)o.in+=.08;});if(fly){fly.t++;if(fly.t>30)fly=null;}const h=A.hit(0);if(h.l)sel=(sel+5)%6;if(h.r)sel=(sel+1)%6;if(h.l||h.r)S('blip');if(h.a&&stack.length<9){stack.push(sel);drop=8;S('hit');fx.spark(160,178-stack.length*7,ING[sel][1],4,1.4);}if(h.u&&stack.length){stack.pop();S('blip');}
  if(h.b&&stack.length){const o=orders[0];if(o&&o.want.join()===stack.join()){const tip=Math.round(o.pat/o.max*20);g.score+=10+stack.length*3+tip;msg='ORDER UP!';S('score');A.burst(160,150,K.y,16);fx.ring(160,150,'#ffcf3f',40,16);fly={st:stack.slice(),t:0};orders.shift();}else{msg='WRONG ORDER';S('lose');lives--;bad=20;A.shake=5;fx.flash('#ff2040',6);if(lives<=0){g.over='KITCHEN CLOSED';return;}}stack=[];mt=50;}
  orders.forEach(o=>o.pat--);if(orders[0]&&orders[0].pat<=0){orders.shift();lives--;msg='CUSTOMER LEFT';mt=50;S('lose');bad=20;if(lives<=0){g.over='KITCHEN CLOSED';return;}}if(orders.length<3&&t%Math.max(240,480-g.score)===0||!orders.length)newO();};
 const layer=(x,y,k,w,top)=>{const c=A.c,col=ING[k][1];if(k===0){if(top){X.ell(x,y-2,w/2,6,X.lg(0,y-8,0,y+3,['#f8c070','#e0a050','#b07028']));c.fillStyle='#fff8e0';for(let i=0;i<5;i++)c.fillRect(x-w/3+i*w/6.5,y-5+(i%2)*2,1.6,1);}else X.rr(x-w/2,y-4,w,6,3,X.lg(0,y-4,0,y+2,['#f0b060','#c08038']));}
  else if(k===1){X.rr(x-w/2-1,y-4,w+2,6,3,X.lg(0,y-4,0,y+2,['#8a4a22','#5a2a10','#3a1a08']));c.fillStyle='rgba(30,10,0,.6)';for(let i=0;i<4;i++)c.fillRect(x-w/3+i*w/5,y-3,3,.8);}
  else if(k===2){X.rr(x-w/2,y-3,w,3,1,'#ffd83a');X.poly([[x-w/4,y],[x-w/4+5,y],[x-w/4+2.5,y+3]],'#ffc820');X.poly([[x+w/5,y],[x+w/5+4,y],[x+w/5+2,y+2.5]],'#ffc820');}
  else if(k===3){for(let i=0;i<=w;i+=4)X.disc(x-w/2+i,y-1+(i/4%2),2.6,i/4%2?'#4ab030':'#6ad050');}
  else if(k===4){for(let i=0;i<3;i++){X.ell(x-w/3+i*w/3,y-1.5,w/7,2.6,'#e03a2a');X.ell(x-w/3+i*w/3,y-2,w/12,1.4,'#ff7a6a');}}
  else{for(let i=0;i<2;i++){c.strokeStyle='#e8d0f0';c.lineWidth=1.4;c.beginPath();if(c.ellipse)c.ellipse(x-w/4+i*w/2,y-1.5,w/6,2,0,0,6.283);c.stroke();}}};
 const burger=(x,y,st,w,dy)=>st.forEach((k,j)=>layer(x,y-j*7-(j===st.length-1?dy:0),k,w,k===0&&j===st.length-1&&j>0));
 g.draw=()=>{X.cache('bu_bg2',()=>{const c=A.c;
   // diner kitchen: glossy cream subway tile with grout, a steel order rail, warm heat lamps, a chalk menu and hanging pans
   X.vg(0,0,W,150,['#fff6e6','#f4e4c8']);for(let y=0;y<150;y+=8)for(let x=(y/8%2)*8;x<W+16;x+=16){X.rr(x-15,y+.5,15,7,1.5,X.lg(0,y,0,y+8,['#fffdf6','#f2e6d0']));c.fillStyle='rgba(255,255,255,.6)';c.fillRect(x-13,y+1.5,6,1);}
   c.fillStyle='rgba(160,120,80,.08)';for(let y=0;y<150;y+=8)c.fillRect(0,y,W,.6);
   X.vg(0,0,W,22,['#c8ccd4','#9aa0aa','#7a808a']);X.rr(0,21,W,1.5,0,'#5a606a');for(let x=10;x<W;x+=40)X.rr(x,4,22,10,2,'rgba(40,44,52,.3)');
   for(const x of[54,158,262]){X.stroke([[x,22],[x,30]],'#3a3a44',1);X.poly([[x-10,40],[x-6,30],[x+6,30],[x+10,40]],X.lg(0,30,0,40,['#e85a3a','#a8301a']));X.glow(x,46,40,'#ffb860',.18);}
   X.rr(6,104,248,4,1,X.lg(0,104,0,108,['#e8eaf0','#8a909a']));for(let x=14;x<250;x+=20)X.disc(x,106,1,'#5a606a');
   X.rr(256,30,58,62,3,'#2a2a2e');X.rr(258,32,54,58,2,'#3a3e3a');for(const[y,w]of[[42,40],[52,32],[62,44],[72,28]]){X.rr(264,y,w,1.6,0,'rgba(240,240,230,.7)');X.rr(300,y,8,1.6,0,'rgba(255,220,120,.8)');}T('MENU',285,34,'#ffe0a0',1,'c');
   for(const[x,r]of[[16,9],[38,7]]){X.stroke([[x,22],[x,64-r]],'#6a6a74',1);X.disc(x,64,r,X.rg(x-2,62,1,x,64,r,['#8a8e98','#4a4e58','#2a2e36']));X.rr(x-1,64+r-2,2,10,1,'#3a2a20');}
   // the counter: oiled butcher-block top with a steel nosing, and a panelled front
   X.rr(0,148,W,4,0,X.lg(0,148,0,152,['#f0f2f6','#9aa0aa']));X.vg(0,152,W,88,['#c8925a','#a8743e','#7a5228']);
   for(let x=0;x<W;x+=22){c.fillStyle='rgba(60,30,10,.18)';c.fillRect(x,152,1,88);for(let k=0;k<4;k++){c.strokeStyle='rgba(90,50,20,.18)';c.lineWidth=.6;c.beginPath();for(let y=152;y<=240;y+=8){const xx=x+4+k*4+Math.sin(y*.08+x+k)*1.2;y>152?c.lineTo(xx,y):c.moveTo(xx,y);}c.stroke();}}
   c.fillStyle='rgba(255,240,210,.18)';c.fillRect(0,152,W,1.5);X.panel(254,112,64,40,'#ff4f6d');X.vignette(.25);});
  const c=A.c;orders.forEach((o,i)=>{const x=50+i*104,sw=Math.sin(A.t*.04+i)*1.5,yo=(1-o.in)*-110;c.save();c.translate(x,10+yo);c.rotate(sw*.02);X.shadow(0,98,34,3,.15);X.rr(-38,2,76,92,2,'rgba(0,0,0,.12)');X.rr(-40,0,80,92,2,'#fffdf4');c.fillStyle='rgba(120,160,220,.25)';for(let yy=14;yy<90;yy+=8)c.fillRect(-36,yy,72,.6);X.rr(-6,-4,12,7,1,'#c8c8d0');c.restore();
   burger(x,84+yo,o.want,46,0);const f=o.pat/o.max;X.meter(x-36,96+yo,72,5,f,f<.3?'#ff4f6d':f<.6?'#ffcf3f':'#3dff8b');A.person(x+27,40+yo,{c:['#4dabff','#ff9838','#c86dff','#3dff8b'][o.id%4],id:o.id,s:.5,arm1:f<.3?-2.4:undefined});if(i===0){X.rrs(x-40.5,10.5+yo,81,93,2,'#ff4f6d',1.5);}});
  X.shadow(160,182,50,5,.3);X.ell(160,180,48,6,X.lg(0,174,0,186,['#ffffff','#d8d8e0']));X.ell(160,179,38,3.5,'#f0f0f6');burger(160,176,stack,54,drop*3);if(fly){const f=fly.t/30;c.globalAlpha=1-f;burger(160+f*120,176-f*60,fly.st,54*(1-f*.4),0);c.globalAlpha=1;}
  ING.forEach((ing,i)=>{const x=27+i*53,on=i===sel,y=196-(on?3:0);if(on&&lo())X.glow(x,y+11,26,'#ffcf3f',.4);X.rr(x-22,y,44,22,4,X.lg(0,y,0,y+22,on?['#fffbe0','#ffe680']:['#e8e8f0','#b8b8c8']));X.rrs(x-21.5,y+.5,43,21,4,on?'#ff4f6d':'rgba(0,0,0,.25)',on?1.5:1);layer(x,y+14,i,28,i===0);});
  X.ot('SCORE '+g.score,286,117,'#ffcf3f',1,'c');for(let i=0;i<3;i++)X.heart(272+i*14,134,1,i<lives?(bad%4>1?'#fff':'#ff4f6d'):'rgba(0,0,0,.25)');T('UP UNDOES',286,144,'#8d86b8',1,'c');if(mt)X.ot(msg,160,128,msg.startsWith('ORDER')?'#3dff8b':'#ff4f6d',2,'c');fx.draw();};
 return g;}});

/* ---- TEMPLE DASH 3D ---- */
A.add({id:'templedash',name:'TEMPLE DASH 3D',cat:'RETRO 3D',hd:1,how:'LEFT/RIGHT CHANGE LANE, UP JUMPS, DOWN SLIDES. GRAB COINS, DODGE EVERYTHING.',make(){
 const g={over:null,score:0},fx=X.fx();let lane=0,lx=0,z=0,sp=.3,jy=0,vy=0,slide=0,ob=[],coins=0,nz=20,tilt=0,cf=0;
 g.update=()=>{const h=A.hit(0);if(h.l&&lane>-1){lane--;S('blip');tilt=-1;}if(h.r&&lane<1){lane++;S('blip');tilt=1;}if(h.u&&jy===0){vy=.28;S('jump');}if(h.d&&jy===0){slide=34;S('blip');}lx+=(lane*1.6-lx)*.25;tilt*=.85;if(cf)cf--;if(jy>0||vy>0){jy+=vy;vy-=.018;if(jy<=0){jy=0;vy=0;}}if(slide)slide--;
  sp=Math.min(.75,.3+z/2500);z+=sp;g.score=Math.floor(z)+coins*10;if(z+60>nz){const k=ri(4),l=ri(3)-1;ob.push({z:nz,l,k});if(Math.random()<.6)for(let i=0;i<5;i++)ob.push({z:nz+6+i*2,l:(l+1+ri(2))%3-1,k:9});nz+=10+rnd(12)-Math.min(6,z/600);}
  for(const o of ob){if(o.hit||Math.abs(o.z-z-2)>.6)continue;if(Math.abs(o.l*1.6-lx)>.8)continue;if(o.k===9){o.hit=1;coins++;cf=10;S('coin');A.burst(160+(o.l*1.6-lx*.6)*30,150,K.y,6,1.5);continue;}const ok=o.k===0?jy>.5:o.k===1?slide>0:false;if(!ok){o.hit=1;hurt('CRASHED AT '+Math.floor(z)+'M');A.shake=10;fx.flash('#ffffff',10);}}ob=ob.filter(o=>o.z>z-3);};
 g.draw=()=>{A.cam.x=lx*.6;A.cam.y=2.4;A.cam.z=z-3;A.cam.ry=0;A.cam.rx=-.25;const hz=cl(A.p3?A.p3(A.cam.x,0,z+400)[1]:110,40,200);
  X.cache('td_sky',()=>{X.sky(['#ff7a4a','#ffb070','#ffe0a8'],H);X.glow(220,70,70,'#fff4c0',.6);X.disc(220,70,16,'#fff4d0');});const c=A.c;X.hills(hz+4,40,'#c87a5a',z*.5,.015,2);X.hills(hz+8,26,'#8a5a40',z*1.2,.03,6);c.fillStyle='#4a6a2a';c.fillRect(0,hz+8,W,H-hz);X.vg(0,hz+6,W,40,['#ffc890','#5a7a3a']);
  A.fog={col:'#ffc890',near:25,far:55};
  for(let i=Math.floor(z/4)*4-4;i<z+56;i+=4){F([[-2.6,0,i],[2.6,0,i],[2.6,0,i+4],[-2.6,0,i+4]],(i/4)%2?'#c09a62':'#a88050',false);F([[-.95,.01,i],[-.85,.01,i],[-.85,.01,i+4],[-.95,.01,i+4]],'#8a6a40',false);F([[.85,.01,i],[.95,.01,i],[.95,.01,i+4],[.85,.01,i+4]],'#8a6a40',false);F([[-2.6,0,i],[-2.6,1.2,i],[-2.6,1.2,i+4],[-2.6,0,i+4]],(i/4)%2?'#7a6040':'#6a5236',false);F([[2.6,0,i],[2.6,0,i+4],[2.6,1.2,i+4],[2.6,1.2,i]],(i/4)%2?'#7a6040':'#6a5236',false);F([[-2.6,1.2,i],[-3.2,1.2,i],[-3.2,1.2,i+4],[-2.6,1.2,i+4]],'#5a8a3a',false);F([[2.6,1.2,i],[2.6,1.2,i+4],[3.2,1.2,i+4],[3.2,1.2,i]],'#5a8a3a',false);
   if(i%16===0){B3(-3.4,0,i,.8,4,.8,'#9a8a6a');B3(3.4,0,i,.8,4,.8,'#9a8a6a');B3(-3.4,4,i,1.1,.3,1.1,'#b8a888');B3(3.4,4,i,1.1,.3,1.1,'#b8a888');B3(-3.8,4.3,i,1.6,.5,1.6,'#3a8a3a');B3(3.8,4.3,i,1.6,.5,1.6,'#3a8a3a');B3(-3.6,4.8,i,.9,.5,.9,'#4aa04a');B3(3.6,4.8,i,.9,.5,.9,'#4aa04a');}}
  ob.forEach(o=>{if(o.hit||o.z<z-1)return;const x=o.l*1.6;if(o.k===9){const w=.35*Math.abs(Math.cos(A.t*.12+o.z));B3(x,.55+Math.sin(o.z+A.t*.1)*.1,o.z,Math.max(.05,w),.35,.08,'#ffcf3f');return;}if(o.k===0){B3(x,0,o.z,1.4,.5,.45,'#7a4a24');B3(x-.55,.5,o.z,.25,.12,.3,'#4a9a3a');B3(x+.3,.5,o.z,.3,.1,.3,'#4a9a3a');}else if(o.k===1){B3(x-.6,0,o.z,.22,1.8,.22,'#6a4a2a');B3(x+.6,0,o.z,.22,1.8,.22,'#6a4a2a');B3(x,1.2,o.z,1.5,.35,.3,'#9a6a3a');B3(x,1.1,o.z-.16,.9,.08,.02,'#3a8a3a');}else{B3(x,0,o.z,1.3,1.8,.6,'#7a7a88');B3(x,1.1,o.z-.31,.7,.3,.02,'#4a4a58');B3(x-.25,1.25,o.z-.32,.15,.1,.02,'#ff4f2a');B3(x+.25,1.25,o.z-.32,.15,.1,.02,'#ff4f2a');}});
  const py=jy,sl=slide>0,run=Math.sin(z*3),zz=z+1;A.shadow3(lx,zz,.6,.4);if(sl){B3(lx,py,zz,.6,.35,.9,'#2a4ab0');B3(lx,py+.25,zz-.35,.7,.35,.4,'#e84a2a');B3(lx,py+.3,zz-.7,.4,.35,.35,'#f1c7a3');}else{B3(lx-.17,py+(run>0?.08:0),zz+run*.15,.2,.75,.22,'#2a3a80');B3(lx+.17,py+(run<0?.08:0),zz-run*.15,.2,.75,.22,'#2a3a80');B3(lx,py+.75,zz,.62,.55,.38,'#e84a2a');B3(lx-.42,py+.85,zz-run*.2,.16,.42,.16,'#f1c7a3');B3(lx+.42,py+.85,zz+run*.2,.16,.42,.16,'#f1c7a3');B3(lx,py+1.3,zz,.4,.4,.4,'#f1c7a3');B3(lx,py+1.62,zz,.44,.12,.44,'#5a3a1a');}A.flush();A.fog=null;
  if(cf&&lo())X.glow(160,140,40,'#ffcf3f',cf/20);fx.draw();X.ot(g.score,W-10,8,'#fff3d6',3,'r');X.orb(14,14,5,'#ffcf3f');X.ot(coins,24,9,'#ffcf3f',2);};
 let lives=3,inv=0;const hurt=(why,fix)=>{if(inv||g.over)return false;lives--;inv=90;S('boom');A.shake=7;fx.flash('#ff3030',8);if(lives<=0){g.over=why;return true;}fx.pop(160,90,lives===1?'LAST LIFE!':why,'#ff6a6a');if(fix)fix();return true;};g._lives=()=>lives;const _u=g.update,_d=g.draw;g.update=()=>{if(inv)inv--;_u();};g.draw=()=>{_d();const c=A.c;if(inv&&inv%12<6){c.fillStyle='rgba(255,40,40,.12)';c.fillRect(0,0,W,H);}for(let i=0;i<3;i++)X.heart(10+i*12,228,1.1,i<lives?'#ff4f6d':'rgba(255,255,255,.25)');};
 return g;}});

/* ---- MARBLE CHAIN (Zuma-style) ---- */
A.add({id:'marblechain',name:'MARBLE CHAIN',cat:'CLASSICS',mouse:1,how:'AIM, A SHOOTS, B SWAPS. MATCH 3 TO POP. KEEP THE CHAIN FROM THE SKULL.',make(){
 const g={over:null,score:0},CO=['#ff4f6d','#ffcf3f','#3dff8b','#4dabff','#ff4f9a'],fx=X.fx();const PTS=[];for(let i=0;i<600;i++){const a=i/600*Math.PI*5.2,r=112-i*.16;PTS.push([160+Math.cos(a)*r*1.25,124+Math.sin(a)*r*.95]);}
 let chain=[],head=0,sp=.35,ang=0,cur=ri(4),nxt=ri(4),shot=null,push=0,lvl=1,toAdd=45,rec=0;const pt=s=>PTS[cl(Math.floor(s),0,PTS.length-1)];
 for(let i=0;i<20;i++)chain.push({c:ri(4),s:-i*7});
 g.update=()=>{const k=A.in(0);if(rec)rec--;if(A.mouse.t>0)ang=Math.atan2(A.mouse.y-124,A.mouse.x-160);else ang+=ax(k)*.065;if(A.hit(0).b){[cur,nxt]=[nxt,cur];S('blip');}if(A.hit(0).a&&!shot){shot={x:160,y:124,vx:Math.cos(ang)*6,vy:Math.sin(ang)*6,c:cur};rec=6;cur=nxt;nxt=chain.length?chain[ri(chain.length)].c:ri(4);S('shoot');}
  if(toAdd>0&&(!chain.length||chain[chain.length-1].s>7)){chain.push({c:ri(3+Math.min(2,lvl-1)),s:0});toAdd--;}
  for(let i=0;i<chain.length;i++){const m=chain[i];if(i===chain.length-1)m.s+=sp+push;else{const nx=chain[i+1];if(m.s<nx.s+7)m.s=nx.s+7;else if(m.s>nx.s+7.5)m.s-=.8;}}chain.sort((a,b)=>b.s-a.s);if(push>0)push*=.9;
  if(chain.length&&chain[0].s>=PTS.length-1){g.over='THE CHAIN WON';S('lose');return;}
  if(shot){shot.x+=shot.vx;shot.y+=shot.vy;if(shot.x<0||shot.x>W||shot.y<0||shot.y>H){shot=null;return;}for(let i=0;i<chain.length;i++){const p=pt(chain[i].s);if(Math.hypot(p[0]-shot.x,p[1]-shot.y)<8){chain.splice(i,0,{c:shot.c,s:chain[i].s+3.5});fx.spark(p[0],p[1],'#ffffff',4,1.4);shot=null;S('hit');
    let a=i,b=i;const c=chain[i].c;while(a>0&&chain[a-1].c===c)a--;while(b<chain.length-1&&chain[b+1].c===c)b++;if(b-a+1>=3){const n=b-a+1;const pos=pt(chain[i].s);for(let q=a;q<=b;q++){const pp=pt(chain[q].s);fx.ring(pp[0],pp[1],CO[c],12,12);}chain.splice(a,n);g.score+=n*10;S('score');A.burst(pos[0],pos[1],CO[c],16,2.5);fx.spark(pos[0],pos[1],CO[c],12,2.8);push=-1.2;if(n>=5)A.shake=4;}break;}}}
  if(!chain.length&&toAdd===0){lvl++;g.score+=500;S('win');A.confetti();fx.flash('#fff3d6',10);if(lvl>4){g.over='CHAIN BROKEN! WIN';return;}toAdd=45+lvl*10;sp=.35+lvl*.06;}};
 g.draw=()=>{X.cache('mc_bg',()=>{X.sky(['#5a4228','#3a2a18','#24180c']);const c=A.c;for(let y=0;y<H;y+=24)for(let x=(y/24%2)*20-20;x<W;x+=40){X.rr(x+1,y+1,38,22,2,X.lg(0,y,0,y+24,['rgba(255,220,160,.07)','rgba(0,0,0,.08)']));}
   c.lineCap='round';c.lineJoin='round';c.strokeStyle='#1a1008';c.lineWidth=16;c.beginPath();PTS.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.strokeStyle='#4a3420';c.lineWidth=13;c.stroke();c.strokeStyle='rgba(255,220,160,.12)';c.lineWidth=1;c.beginPath();PTS.forEach((p,i)=>i?c.lineTo(p[0],p[1]-6):c.moveTo(p[0],p[1]-6));c.stroke();c.lineCap='butt';
   const e=PTS[PTS.length-1];X.disc(e[0],e[1],13,'#0a0604');X.vignette(.55);});
  const c=A.c,e=PTS[PTS.length-1],dang=chain.length?chain[0].s/(PTS.length-1):0;if(lo())X.glow(e[0],e[1],22+dang*14,'#ff3020',.25+dang*.5);E('💀',e[0],e[1],18);
  chain.forEach(m=>{if(m.s<0)return;const p=pt(m.s);X.shadow(p[0]+1,p[1]+4,5,1.6,.3);X.orb(p[0],p[1],6,CO[m.c]);});
  if(shot){if(lo())X.glow(shot.x,shot.y,10,CO[shot.c],.4);X.orb(shot.x,shot.y,6,CO[shot.c]);}
  c.fillStyle='rgba(255,255,255,.18)';for(let i=2;i<10;i++)c.fillRect(160+Math.cos(ang)*i*12-.75,124+Math.sin(ang)*i*12-.75,1.5,1.5);
  const r=rec*.5;X.shadow(160,138,16,4,.4);X.disc(160,124,16,X.rg(155,118,2,160,124,16,['#a8c870','#6a8a3a','#3a5a1a']));c.save();c.translate(160,124);c.rotate(ang);X.ell(-4,-9,4,4,'#8aaa50');X.ell(-4,9,4,4,'#8aaa50');X.disc(-3,-9,2.2,'#fff');X.disc(-3,9,2.2,'#fff');X.disc(-2.4,-9,1.1,'#000');X.disc(-2.4,9,1.1,'#000');X.ell(10-r,0,5,6,'#4a6a2a');c.restore();X.orb(160+Math.cos(ang)*(16-r),124+Math.sin(ang)*(16-r),6,CO[cur]);X.orb(160-Math.cos(ang)*7,124-Math.sin(ang)*7,3.2,CO[nxt]);
  fx.draw();X.ot('SCORE '+g.score,6,6,'#ffcf3f',1);X.ot('LEVEL '+lvl+'/4',W-6,6,'#fff3d6',1,'r');X.meter(6,16,60,4,1-(toAdd/(45+(lvl-1)*10)),'#3dff8b');};
 return g;}});

/* ---- CANDY ROPE (Cut the Rope-style) ---- */
const CR=[{anc:[[160,30]],star:[[160,120],[120,160],[200,190]],mouth:[160,215]},{anc:[[100,30],[220,40]],star:[[130,110],[190,140],[160,180]],mouth:[240,210]},{anc:[[60,40],[260,30]],star:[[100,120],[220,100],[160,170]],mouth:[80,215]},{anc:[[160,20],[80,90]],star:[[200,90],[240,150],[120,190]],mouth:[260,200]}];
A.add({id:'candyrope',name:'CANDY ROPE',cat:'PUZZLE',how:'A CUTS THE NEXT ROPE. SWING THE CANDY INTO THE MONSTER\'S MOUTH. 3 CANDIES.',make(){
 const g={over:null,score:0},fx=X.fx();let lvl=-1,cd,ropes,stars,got,cut,t,done,spin=0,lives=3,lost=0;const step=(c,rs)=>{c.vy+=.18;c.x+=c.vx;c.y+=c.vy;c.vx*=.995;c.vy*=.995;for(const r of rs){if(r.cut)continue;const dx=c.x-r.ax,dy=c.y-r.ay,d=Math.hypot(dx,dy);if(d>r.len){const nx=dx/d,ny=dy/d;c.x=r.ax+nx*r.len;c.y=r.ay+ny*r.len;const vn=c.vx*nx+c.vy*ny;if(vn>0){c.vx-=vn*nx;c.vy-=vn*ny;}}}};
 const load=()=>{lvl++;const L_=CR[lvl];for(let tr=0;tr<60;tr++){const sx=L_.anc.reduce((a,p)=>a+p[0],0)/L_.anc.length+(lvl===0?-10:rnd(60)-30);cd={x:sx,y:90,vx:0,vy:0};ropes=L_.anc.map(a=>({ax:a[0],ay:a[1],len:Math.hypot(a[0]-cd.x,a[1]-cd.y)+4,cutT:0}));
   const sim={...cd},rs=ropes.map(r=>({...r})),plan=[20+ri(60),0];plan[1]=plan[0]+20+ri(60);const path=[];let ok=false;for(let f=0;f<600;f++){if(f===plan[0]&&rs[0])rs[0].cut=1;if(f===plan[1]&&rs[1])rs[1].cut=1;step(sim,rs);if(rs.every(r=>r.cut))path.push([sim.x,sim.y]);if(sim.y>=200){ok=sim.x>30&&sim.x<290&&path.length>12;break;}}
   if(ok){const n=path.length;stars=[.25,.5,.75].map(q=>{const p=path[Math.floor(n*q)];return{x:p[0],y:p[1],on:true};});CR[lvl].mouth=[path[n-1][0],Math.min(222,path[n-1][1]+8)];break;}}got=0;cut=0;t=0;done=0;};load();g._level=n=>{lvl=n-1;load();};g._s=()=>({lvl,lives,cut,cd,got});
 g.update=()=>{if(lost){if(--lost===0){lvl--;load();}return;}t++;spin+=cd.vx*.05;ropes.forEach(r=>{if(r.cut&&r.cutT<30)r.cutT++;});if(done){if(--done===0){if(lvl>=CR.length-1){g.over='ALL FED! WIN';A.confetti();}else load();}return;}if(A.hit(0).a&&cut<ropes.length){const r=ropes[cut];r.cut=1;fx.spark((r.ax+cd.x)/2,(r.ay+cd.y)/2,'#ffffff',8,2);cut++;S('shoot');}
  step(cd,ropes);
  stars.forEach(s=>{if(s.on&&Math.hypot(s.x-cd.x,s.y-cd.y)<12){s.on=false;got++;g.score+=100;S('coin');A.burst(s.x,s.y,K.y,12);fx.ring(s.x,s.y,'#ffcf3f',20,14);}});const m=CR[lvl].mouth;if(Math.hypot(m[0]-cd.x,m[1]-cd.y)<16){g.score+=200;S('win');done=60;A.burst(m[0],m[1],K.p,20,2.5);fx.ring(m[0],m[1],'#ffffff',30,16);cd.x=-99;}if(!lost&&(cd.y>H+20||cd.x<-20||cd.x>W+20)){if(cd.x!==-99){lives--;S('lose');A.shake=4;if(lives<=0)g.over='CANDY LOST';else{lost=60;fx.pop(160,100,lives===1?'LAST CANDY!':'MISSED - TRY AGAIN','#ff6a8a');}}}};
 const rope=(x0,y0,x1,y1,sag,col,f)=>{const c=A.c,n=14,P=[];for(let k=0;k<=n;k++){const tt=k/n;P.push([x0+(x1-x0)*tt,y0+(y1-y0)*tt+Math.sin(tt*Math.PI)*sag]);}c.lineCap='round';c.strokeStyle='#5a3a1a';c.lineWidth=3;c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();for(let k=0;k<n;k+=1){c.strokeStyle=k%2?col:X.lt(col,1.35);c.lineWidth=2;c.beginPath();c.moveTo(P[k][0],P[k][1]);c.lineTo(P[k+1][0],P[k+1][1]);c.stroke();}c.lineCap='butt';};
 const monster=(x,y,open,happy)=>{const c=A.c,bob=Math.sin(A.t*.08)*1.5;X.shadow(x,y+14,16,3,.3);X.ell(x,y+2+bob,16,14,X.rg(x-5,y-4,2,x,y+2,16,['#9af07a','#4ab030','#2a7a1a']));X.ell(x-8,y-10+bob,4,3,'#4ab030');X.ell(x+8,y-10+bob,4,3,'#4ab030');for(const s of[-1,1]){X.disc(x+s*6,y-5+bob,4.5,'#fff');X.disc(x+s*6+(cd.x-x)*.01,y-5+bob+(cd.y-y)*.01,2,'#1a1a24');}const mo=happy?2:open*6+1;X.ell(x,y+6+bob,7,mo,'#5a1020');if(mo>3){X.ell(x,y+6+bob+mo*.4,4,mo*.35,'#ff6a80');c.fillStyle='#fff';c.fillRect(x-4,y+6+bob-mo,2,2);c.fillRect(x+2,y+6+bob-mo,2,2);}if(happy)X.stroke([[x-5,y+5+bob],[x,y+8+bob],[x+5,y+5+bob]],'#5a1020',1.5);};
 g.draw=()=>{X.cache('cr_bg2',()=>{const c=A.c;/* a sweet-shop kitchen: tiled wall, sunny window, jar shelf, striped awning and a wooden counter */
  X.vg(0,0,W,H,['#f6e2c4','#efd2a8','#e2bb88']);for(let y=0;y<200;y+=16)for(let x=(y/16&1)*8-8;x<W;x+=16){X.rr(x+.5,y+.5,15,15,2,(x*7+y*3)%5?'rgba(255,250,240,.32)':'rgba(255,214,226,.35)');c.fillStyle='rgba(150,100,60,.10)';c.fillRect(x,y+15,16,1);c.fillRect(x+15,y,1,16);}
  X.rr(214,22,80,64,4,'#b98658');X.rr(218,26,72,56,2,X.lg(0,26,0,82,['#8fd6ff','#c6ecff','#fff2d0']));X.disc(266,46,9,'#fff6c8');X.glow(266,46,30,'#fff0a0',.4);X.ell(240,70,22,7,'#ffffff');X.ell(252,66,14,6,'#ffffff');c.fillStyle='#b98658';c.fillRect(252,26,4,56);c.fillRect(218,52,72,3);
  c.save();c.globalCompositeOperation='lighter';X.poly([[218,82],[290,82],[250,200],[150,200]],X.lg(0,82,0,200,['rgba(255,240,190,.22)','rgba(255,240,190,0)']));c.restore();
  for(let i=0;i<10;i++){const x=i*32;X.poly([[x,0],[x+32,0],[x+32,10],[x+16,15],[x,10]],i%2?'#ff7aa8':'#fff4f8');}c.fillStyle='rgba(0,0,0,.08)';c.fillRect(0,10,W,2);
  X.rr(18,58,92,5,1,'#a8744a');c.fillStyle='rgba(0,0,0,.15)';c.fillRect(18,63,92,2);[['#ff6a9a',22],['#7ad8ff',46],['#ffd34a',70],['#9aff9a',92]].forEach(([col,x],i)=>{X.rr(x,36,16,22,4,'rgba(230,245,255,.55)');X.rr(x+1.5,42,13,15,3,col);for(let k=0;k<4;k++)X.disc(x+4+(k%2)*7,45+(k>>1)*6,2.2,X.lt(col,1.35));X.rr(x+2,33,12,4,1.5,'#c8885a');c.fillStyle='rgba(255,255,255,.5)';c.fillRect(x+3,38,2,16);});
  X.vg(0,204,W,36,['#c88a52','#a86a38','#8a5228']);c.fillStyle='#e8b07a';c.fillRect(0,204,W,3);for(let x=8;x<W;x+=40){c.fillStyle='rgba(90,50,20,.18)';c.fillRect(x,210,26,1);c.fillRect(x+12,222,30,1);}
  X.vignette(.32);});
  const c=A.c;ropes.forEach((r,i)=>{X.shadow(r.ax,r.ay+6,5,1.5,.3);X.orb(r.ax,r.ay,5,'#8a8a9a');X.disc(r.ax,r.ay,1.5,'#3a3a48');if(!r.cut)rope(r.ax,r.ay,cd.x,cd.y,4,i===cut?'#e8904a':'#b07040');else if(r.cutT<30){c.globalAlpha=1-r.cutT/30;rope(r.ax,r.ay,r.ax+3,r.ay+14+r.cutT,2,'#b07040');c.globalAlpha=1;}});
  stars.forEach(s=>{if(s.on){const y=s.y+Math.sin(A.t*.1+s.x)*2;if(lo())X.glow(s.x,y,14,'#ffcf3f',.45);c.save();c.translate(s.x,y);c.rotate(A.t*.03);star(0,0,8,'#ffcf3f');star(0,-.5,4,'#fff6c0');c.restore();}});
  const m=CR[lvl].mouth,near=Math.max(0,1-Math.hypot(m[0]-cd.x,m[1]-cd.y)/70);monster(m[0],m[1],near,done>0);
  if(cd.x>-50){c.save();c.translate(cd.x,cd.y);c.rotate(spin);X.poly([[-6,0],[-12,-5],[-11,0],[-12,5]],'#ff7ab0');X.poly([[6,0],[12,-5],[11,0],[12,5]],'#ff7ab0');X.orb(0,0,7,'#ff3f8e');c.beginPath();c.arc(0,0,7,0,6.283);if(c.clip)c.clip();for(let k=-2;k<=2;k++)X.rr(k*5-1,-8,2.2,16,1,'rgba(255,255,255,.7)');c.restore();}
  fx.draw();X.ot('LEVEL '+(lvl+1)+'/'+CR.length,6,20,'#5a3a1a',1);for(let i=0;i<3;i++)star(W-36+i*12,23,5,i<got?'#ffcf3f':'rgba(90,60,30,.3)');T('ROPES '+(ropes.length-cut),6,30,'#7a5a3a',1);for(let i=0;i<3;i++)X.heart(W-36+i*12,36,1,i<lives?'#ff4f8a':'rgba(90,60,30,.25)');};
 return g;}});

/* ---- SKATE PARK ---- */
A.add({id:'skatepark',name:'SKATE PARK',cat:'SPORTS',tags:'skate halfpipe tricks skateboard',story:'THE CITY SKATE JAM. THREE JUDGES, SIXTY SECONDS, ONE HALFPIPE.',how:'PUMP WITH LEFT/RIGHT. IN THE AIR: A FLIP, B GRAB, UP SPIN. FINISH TRICKS BEFORE LANDING.',make(){
 /* x runs along the pipe, y is height above the flat (ramp(x) on the ground). At the lips the skater launches straight up
    with vy from speed. A trick takes a fixed number of frames (grab lasts while B is held); landing mid-trick is a bail.
    Repeating a trick in one air scores half. Clean landings chain a combo; three judges hold up cards. */
 const g={over:null,score:0},fx=X.fx(),FY=196,DP=18,TR={FLIP:[20,100],SPIN:[26,150],GRAB:[0,0]};
 let x=160,vx=2.4,y=0,vy=0,air=false,tr=null,done=[],combo=0,time=3600,msg='',mt=0,bail=0,land=0,trail=[],peak=0,judge=null,jt=0,flipA=0,spinA=0,grabT=0,best=0,flash=0;
 const RQ=90,ARC=RQ*Math.PI/2,ramp=px=>{const d=Math.abs(px-160);return d<56?0:RQ*(1-Math.cos(Math.asin(Math.min(1,(d-56)/RQ))));};let pp=0,pv=2.4;
 const place=()=>{const a=Math.abs(pp)-56,sg=Math.sign(pp)||1;if(a<=0){x=160+pp;y=0;return 0;}const f=Math.min(1.5708,a/RQ);x=160+sg*(56+RQ*Math.sin(f));y=RQ*(1-Math.cos(f));return f;};
 const sy=(px,py)=>FY-DP/2-(py===undefined?ramp(px):py);
 g.update=()=>{time--;if(time<=0){g.over=g.score+' POINTS - BEST LINE '+best;return;}if(mt)mt--;if(land)land--;if(jt)jt--;if(flash)flash--;trail.unshift([x,sy(x,y)]);if(trail.length>9)trail.pop();
  if(bail>0){bail--;if(bail===0){pp=0;pv=2.4;place();air=false;tr=null;}return;}const k=A.in(0),h=A.hit(0);
  if(!air){const f=place(),sg=Math.sign(pp)||1;pv-=sg*.12*Math.sin(f);const dir=ax(k);if(dir&&Math.sign(dir)===Math.sign(pv)){if(f>0&&Math.sign(pv)!==sg)pv*=1.022;else if(f===0)pv*=1.004;}pv=cl(pv,-7,7);pp+=pv;place();vx=pv;
   if(Math.abs(pp)-56>=ARC){air=true;vy=-Math.abs(pv);pp=Math.sign(pp)*(56+ARC-.01);place();done=[];tr=null;peak=y;flipA=0;spinA=0;S('jump');fx.spark(x,sy(x,y),'#ffcf3f',8,2);}}
  else{vy+=.16;y-=vy;peak=Math.max(peak,y);
   if(tr){tr.t++;if(tr.k==='GRAB'){grabT++;if(!k.b){done.push({k:'GRAB',p:Math.max(50,grabT*4)});tr=null;}}else{if(tr.k==='FLIP')flipA=tr.t/TR.FLIP[0]*6.283;else spinA=tr.t/TR.SPIN[0]*6.283;if(tr.t>=TR[tr.k][0]){done.push({k:tr.k,p:TR[tr.k][1]});tr=null;flipA=0;spinA=0;S('blip');}}}
   if(!tr){if(h.a)tr={k:'FLIP',t:0};else if(h.u)tr={k:'SPIN',t:0};else if(h.b){tr={k:'GRAB',t:0};grabT=0;}if(tr)S('blip');}
   const ry=ramp(x);if(y<=ry&&vy>0){air=false;y=ry;pv=-Math.sign(pp)*Math.abs(vy)*.97;vx=pv;land=8;fx.debris(x,sy(x,y),'#c8c8d0',5,1.4);
    if(tr&&tr.k==='GRAB'&&tr.t>4){done.push({k:'GRAB',p:Math.max(50,grabT*4)});tr=null;}
    if(tr){combo=0;msg='BAIL!';S('boom');bail=70;A.shake=7;fx.debris(x,sy(x,y),'#e84a2a',10,2.6);fx.spark(x,sy(x,y),'#ffffff',8,2);judge=[0,0,0];jt=110;tr=null;}
    else if(done.length){combo++;const seen={};let pts=0;for(const d of done){pts+=seen[d.k]?d.p/2:d.p;seen[d.k]=1;}const kinds=Object.keys(seen).length;pts=Math.round((pts*(1+(kinds-1)*.5)+peak)*combo);g.score+=pts;best=Math.max(best,pts);
     msg=done.length>3?done.length+' TRICK LINE':done.map(d=>d.k==='SPIN'?'360':d.k).join(' + ');S('score');A.burst(x,sy(x,y)-20,K.y,16,2.2);fx.ring(x,sy(x,y)-10,'#ffcf3f',28,14);fx.pop(x,sy(x,y)-34,'+'+pts,'#ffe27a');flash=6;
     const base=cl(pts/(90*combo)+2,2,9.4);judge=[0,1,2].map(i=>cl(Math.round(base+rnd(1.6)-.8),1,10));jt=110;}
    else if(peak>20){const pts=Math.round(peak/6);g.score+=pts;msg='AIR +'+pts;S('coin');}mt=80;}}};
 const bg=()=>{const c=A.c;X.sky(['#2a2068','#8a3a7a','#e8706a','#ffc070'],170);X.disc(250,120,24,X.lg(0,96,0,144,['#fff4d0','#ffb060']));X.glow(250,120,90,'#ffd080',.45);
  X.skyline(150,'#4a2a5a',0,5,'rgba(255,207,63,.5)');X.skyline(166,'#2a1a3a',51,3,'rgba(255,200,120,.6)');
  const palm=(px,ph,f)=>{c.strokeStyle='#3a2030';c.lineWidth=2.5;c.beginPath();c.moveTo(px,170);c.quadraticCurveTo(px+f*8,170-ph/2,px+f*3,170-ph);c.stroke();for(let i=0;i<7;i++){const a=i*.9+.3;X.stroke([[px+f*3,170-ph],[px+f*3+Math.cos(a)*14,170-ph+Math.sin(a)*5+5]],'#2a1a2a',2.2);}};palm(30,70,1);palm(292,60,-1);palm(260,44,1);
  c.strokeStyle='rgba(40,30,60,.55)';c.lineWidth=.7;for(let px=0;px<W;px+=6){c.beginPath();c.moveTo(px,140);c.lineTo(px+6,170);c.moveTo(px+6,140);c.lineTo(px,170);c.stroke();}c.fillStyle='rgba(40,30,60,.8)';c.fillRect(0,139,W,1.5);for(let px=0;px<W;px+=40)c.fillRect(px,136,2,34);
  c.strokeStyle='rgba(30,20,40,.6)';c.lineWidth=.8;c.beginPath();c.moveTo(0,34);c.quadraticCurveTo(160,74,W,34);c.stroke();
  // riding surface in depth: slices shaded by slope, back edge DP above the front edge
  for(let px=0;px<W;px+=2){const r0=ramp(px),r1=ramp(px+2),sl=Math.abs(r1-r0)/2,v=cl(.62+sl*.45,.6,1.15);X.poly([[px,FY-r0],[px+2.4,FY-r1],[px+2.4,FY-DP-r1],[px,FY-DP-r0]],X.lt('#a8a8bc',v));}
  c.fillStyle='rgba(0,0,0,.07)';for(let px=4;px<W;px+=16){const r=ramp(px);c.fillRect(px,FY-DP-r,1,DP);}
  for(let i=0;i<260;i++){const px=(i*73)%W,r=ramp(px);c.fillStyle=i%2?'rgba(255,255,255,.08)':'rgba(0,0,0,.07)';c.fillRect(px,FY-DP-r+((i*37)%DP),1,1);}
  // front wall
  c.beginPath();c.moveTo(0,H);for(let px=0;px<=W;px+=4)c.lineTo(px,FY-ramp(px));c.lineTo(W,H);c.closePath();c.fillStyle=X.lg(0,96,0,H,['#8a8a9a','#6a6a7a','#4a4a58']);c.fill();
  for(const [gx,col,col2,w,t] of [[34,'#ff4f9a','#ffcf3f',38,'JAM'],[286,'#2fd6c3','#7a6aff',38,'GO!'],[236,'#ff9838','#ffe060',34,'OLLIE']]){const gy=Math.max(FY-ramp(gx)+8,FY+8);c.globalAlpha=.6;X.rr(gx-w/2,gy,w,15,7,col);X.rr(gx-w/2+4,gy+3,w-8,9,4,col2);X.ot(t,gx,gy+5,'#1a1028',1,'c');c.globalAlpha=1;}
  // coping and decks
  c.strokeStyle='#e8e8f8';c.lineWidth=2.4;c.beginPath();for(let px=0;px<=W;px+=4)c.lineTo(px,FY-ramp(px));c.stroke();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1;c.beginPath();for(let px=0;px<=W;px+=4)c.lineTo(px,FY-DP-ramp(px));c.stroke();
  X.rr(0,FY-96-DP-4,16,5,1,'#d8d8e8');X.rr(304,FY-96-DP-4,16,5,1,'#d8d8e8');X.vg(0,FY+18,W,H-FY-18,['rgba(0,0,0,0)','rgba(0,0,0,.35)']);
  // judges table
};
 g.draw=()=>{const c=A.c;X.cache('sk_bg4',bg);
  if(lo())for(let k=0;k<17;k++){const px=k*20+5,py=34+40*(1-Math.pow((px-160)/160,2))*.5,col=['#ffcf3f','#ff4f9a','#2fd6c3','#ffffff'][k%4],tw=.5+.5*Math.sin(A.t*.08+k);X.disc(px,py+2,1.8,col);X.glow(px,py+2,6,col,.25+.2*tw);}
  // judges
  const K2=A.kit;for(let i=0;i<3;i++){const jx=124+i*36;if(K2)K2.hero(jx,222,{s:.62,top:['#ff4f6d','#4dabff','#ffcf3f'][i],bot:'#2a2a3a',style:[0,2,4][i],hair:['#3a2418','#c87a3a','#1a1a1a'][i],seed:i*9,mood:jt&&judge&&judge[i]===0?'sad':jt?'happy':'o',arm:jt?-2.9:-.4,bob:0});
   if(jt&&judge){const up=Math.min(1,(110-jt)/8);X.rr(jx+1,214-14*up,12,10,1,'#fff3d6');X.ot(judge[i],jx+7,216-14*up,judge[i]>=8?'#c81e34':'#1a1a2a',1,'c');}}
X.rr(104,212,112,28,3,X.lg(0,214,0,240,['#2a2440','#16122a']));X.rr(104,212,112,3,1,'#ffcf3f');X.ot('JUDGES',160,230,'rgba(255,207,63,.7)',1,'c');
  const s=sy(x,y);if(air||Math.abs(vx)>4)trail.forEach((p,i)=>{c.globalAlpha=(1-i/9)*.22;X.disc(p[0],p[1]-12,4-i*.35,'#ffffff');});c.globalAlpha=1;
  X.shadow(x,sy(x)+2,8*(1-Math.min(.7,(y-ramp(x))/160)),1.8,.3);
  c.save();c.translate(x,s);const sq=land/8;c.scale(1+sq*.15,1-sq*.15);const gang=air?0:Math.atan2(ramp(x+1)-ramp(x-1),2)*-1;c.rotate(gang);
  if(!bail){const fl=Math.cos(flipA),sp=Math.cos(spinA),grab=tr&&tr.k==='GRAB';c.save();c.scale(sp,1);
   c.save();c.translate(0,-1.5);c.scale(1,Math.abs(fl)<.15?.15:fl);X.rr(-11,-1.5,22,3,1.5,fl>0?X.lg(0,-1.5,0,1.5,['#3a3a44','#1a1a20']):X.lg(0,-1.5,0,1.5,['#ff7a5a','#c83a2a']));c.restore();
   X.disc(-7,1.5,2,'#2a2a2a');X.disc(7,1.5,2,'#2a2a2a');X.disc(-7,1.5,.8,'#ffe060');X.disc(7,1.5,.8,'#ffe060');
   if(K2)K2.hero(0,-2,{s:.82,top:'#2fd6c3',bot:'#2a2a3a',hat:'helm',hatC:'#ff9838',style:1,hair:'#3a2418',seed:5,bob:0,mood:air?'o':'happy',arm:grab?.9:air?-2.4:-1.2,st:air?0:x*.05,d:vx<0?-1:1});c.restore();}
  else{c.rotate(1.4);if(K2)K2.hero(0,0,{s:.82,top:'#2fd6c3',bot:'#2a2a3a',hat:'helm',hatC:'#ff9838',style:1,seed:5,mood:'sad',bob:0});}c.restore();
  if(air&&tr&&tr.k!=='GRAB'){const f=tr.t/TR[tr.k][0];c.strokeStyle='rgba(255,207,63,.8)';c.lineWidth=1.5;c.beginPath();c.arc(x,s-14,16,-1.57,-1.57+f*6.283);c.stroke();}
  if(flash&&lo())X.glow(x,s-10,30,'#fff0c0',flash/10);
  fx.draw();const ts=Math.ceil(time/60);X.bar('SCORE '+g.score,ts,'',K.y,ts<=10?'#ff4f6d':'#fff3d6');if(combo>1)X.ot('COMBO X'+combo,6,22,'#ffcf3f',1);
  if(mt)X.ot(msg,160,40,msg==='BAIL!'?'#ff4f6d':'#ffcf3f',msg.length>14?1:2,'c');if(air&&done.length)X.ot(done.length+' TRICKS',160,60,'#fff3d6',1,'c');if(air&&tr&&y-ramp(x)<30&&vy>0&&tr.k!=='GRAB')X.ot('FINISH IT!',cl(x,24,296),Math.max(20,s-38),'#ff4f6d',1,'c');};
 return g;}});
})();
