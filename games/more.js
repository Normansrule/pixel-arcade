(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx,F=A.face,B3=A.box3;
const X=new Proxy({},{get:(_,k)=>A.gx[k]}),lo=()=>A.gfx!=='off';
const ax=k=>(k.r?1:0)-(k.l?1:0),ay=k=>(k.d?1:0)-(k.u?1:0);
const mvCur=(h,c,w,hh)=>{if(h.l)c.x=(c.x+w-1)%w;if(h.r)c.x=(c.x+1)%w;if(h.u)c.y=(c.y+hh-1)%hh;if(h.d)c.y=(c.y+1)%hh;if(h.l||h.r||h.u||h.d)S('blip');};
const cursor=(x,y,w,h,col)=>{const p=1+Math.sin(A.t*.15)*.8;X.glow(x+w/2,y+h/2,Math.max(w,h)*.8,col||'#ffcf3f',.15);X.rrs(x-p,y-p,w+2*p,h+2*p,3,col||'#ffcf3f',1.5);};

/* ---- COIN DASH 3D ---- */
A.add({id:'coindash',name:'COIN DASH 3D',cat:'RETRO 3D',hd:1,how:'RUN AROUND THE ARENA. GRAB COINS. AVOID THE ROLLERS. 60 SEC.',make(){
 const g={over:null,score:0},fx=X.fx();let p={x:0,z:0,a:0,st:0},coins=[],rollers=[],time=3600,inv=0;for(let i=0;i<12;i++)coins.push({x:rnd(40)-20,z:rnd(40)-20});for(let i=0;i<4;i++)rollers.push({x:rnd(40)-20,z:rnd(40)-20,a:rnd(6.28),v:.08+rnd(.05),r:0});
 const scr=(x,y,z)=>A.p3(x,y,z);
 g.update=()=>{time--;if(inv>0)inv--;const k=A.in(0),dx=ax(k),dz=-ay(k);if(dx||dz){p.a=Math.atan2(dx,dz);p.x=cl(p.x+dx*.16,-22,22);p.z=cl(p.z+dz*.16,-22,22);p.st+=.3;}
  coins=coins.filter(c=>{if(Math.hypot(c.x-p.x,c.z-p.z)<1){g.score+=10;S('coin');const s=scr(c.x,.6,c.z);fx.spark(s[0],s[1],K.y,12,2.6);fx.ring(s[0],s[1],'#fff0a0',22,14);A.burst(s[0],s[1],K.y,6,1.8);coins.push({x:rnd(40)-20,z:rnd(40)-20});return false;}return true;});
  for(const r of rollers){r.x+=Math.sin(r.a)*r.v;r.z+=Math.cos(r.a)*r.v;r.r+=r.v*1.4;if(Math.abs(r.x)>22||Math.abs(r.z)>22){r.a+=3.14+rnd(1)-.5;}if(inv===0&&Math.hypot(r.x-p.x,r.z-p.z)<1.5){inv=60;g.score=Math.max(0,g.score-20);S('boom');fx.flash(K.r,8);A.shake=7;const s=scr(p.x,1,p.z);fx.spark(s[0],s[1],K.r,16,3.2);fx.debris(s[0],s[1],'#ff9fb0',8,2.2);fx.ring(s[0],s[1],K.r,30,16);fx.pop(s[0],s[1]-14,'-20',K.r);}}
  if(time<=0)g.over='TIME UP';};
 const coinF=(x,y,z,r,sp,col)=>{const P=[];for(let k=0;k<10;k++){const a=k/10*6.283;P.push([x+Math.cos(a)*r*Math.cos(sp),y+Math.sin(a)*r,z+Math.cos(a)*r*Math.sin(sp)]);}F(P,col);};
 g.draw=()=>{X.cache('cdash_bg',()=>{X.sky(['#0a0430','#3a0a5a','#ff3f8e'],56);X.stars(50,3,0,0,44,.7);X.glow(160,56,60,'#ffcf3f',.5);X.disc(160,56,22,X.lg(0,34,0,56,['#fff0a0','#ff8a3f','#ff3f8e']));const c=A.c;c.fillStyle='#3a0a5a';for(let k=0;k<5;k++)c.fillRect(138,40+k*3.4+k*.4,44,1+k*.35);
   X.hills(56,16,'#2a0a48',0,.03,4);X.hills(56,9,'#1a0636',40,.05,7);X.vg(0,55,W,H-55,['#1a0636','#0e0420']);X.grid(55,'rgba(255,63,142,.28)',0,10);X.vg(0,54,W,3,['rgba(255,120,200,0)','rgba(255,120,200,.7)','rgba(255,120,200,0)']);});
  A.fog={col:'#1a0636',near:18,far:46};A.cam.x=p.x;A.cam.y=6;A.cam.z=p.z-9;A.cam.ry=0;A.cam.rx=-.3;const cc=A.c;
  for(let i=-22;i<22;i+=4)for(let j=-22;j<22;j+=4)F([[i,0,j],[i+4,0,j],[i+4,0,j+4],[i,0,j+4]],((i+j)/4)%2?'#4a3290':'#2e2068');for(let i=-22;i<=22;i+=4){const wc=(i/4)%2?'#ff4f9a':'#c040a0';B3(i,0,22.5,4,1.6,1,wc);B3(-22.5,0,i,1,1.6,4,wc);B3(22.5,0,i,1,1.6,4,wc);B3(i,0,-22.5,4,1.6,1,wc);}
  coins.forEach(c=>{A.shadow3(c.x,c.z,.8,.8);const sp=A.t*.08+c.x,y=.75+Math.sin(A.t*.1+c.x)*.15;coinF(c.x,y,c.z,.55,sp,'#ffcf3f');});
  rollers.forEach(r=>{A.shadow3(r.x,r.z,2.2,2.2);const ca=Math.cos(r.a),sa=Math.sin(r.a);A.cyl3(r.x,.95,r.z,.95,1.7,'#ff4f6d',10,'x');B3(r.x,.82,r.z,1.75,.26,.26,'#fff0f0');B3(r.x-.55,.9,r.z,.12,1.95,1.95,'#ffd040');B3(r.x+.55,.9,r.z,.12,1.95,1.95,'#ffd040');});
  if(inv%6<4){A.shadow3(p.x,p.z,1.2,1.2);const bob=Math.abs(Math.sin(p.st))*.12,s=Math.sin(p.a),c=Math.cos(p.a),sw=Math.sin(p.st)*.28;B3(p.x-c*.2+s*sw,0,p.z+s*.2+c*sw,.28,.55,.28,'#2a2a6a');B3(p.x+c*.2-s*sw,0,p.z-s*.2-c*sw,.28,.55,.28,'#2a2a6a');B3(p.x,.5+bob,p.z,.8,.85,.65,'#2fd6c3');B3(p.x-c*.5-s*sw*.6,.75+bob,p.z+s*.5-c*sw*.6,.2,.5,.2,'#2fd6c3');B3(p.x+c*.5+s*sw*.6,.75+bob,p.z-s*.5+c*sw*.6,.2,.5,.2,'#2fd6c3');B3(p.x,1.35+bob,p.z,.62,.6,.62,'#f1c7a3');B3(p.x,1.9+bob,p.z,.7,.16,.7,'#ff4f6d');B3(p.x+s*.4,1.9+bob,p.z+c*.4,.4,.1,.4,'#ff4f6d');B3(p.x+s*.33,1.45+bob,p.z+c*.33,.16,.14,.12,K.k);}A.flush();A.fog=null;
  coins.forEach(c=>{const s=scr(c.x,.75,c.z);if(s[2]>.5){X.glow(s[0],s[1],Math.min(22,90/s[2]),'#ffcf3f',.35);if(A.gfx==='high'&&(A.t+c.x*9|0)%40<4){const r=Math.min(6,30/s[2]);cc.fillStyle='rgba(255,255,255,.9)';cc.fillRect(s[0]-r,s[1]-.5,r*2,1);cc.fillRect(s[0]-.5,s[1]-r,1,r*2);}}});
  if(A.gfx!=='off')rollers.forEach(r=>{const s=scr(r.x,.1,r.z);if(s[2]>.5&&Math.hypot(r.x-p.x,r.z-p.z)<5)X.glow(s[0],s[1],Math.min(30,120/s[2]),'#ff4f6d',.18+.1*Math.sin(A.t*.4));});
  if(inv>0){const s=scr(p.x,1,p.z);cc.globalAlpha=inv/60;A.ring(s[0],s[1],14+(60-inv)*.3,'#ff4f6d');cc.globalAlpha=1;}
  fx.draw();const tl=time<600;X.bar('SCORE '+g.score,''+Math.ceil(time/60),'',K.y,tl?K.r:K.w);X.meter(118,6,84,6,time/3600,tl?'#ff4f6d':'#ffcf3f');if(tl){const a=(.25+.2*Math.sin(A.t*.25)).toFixed(2);X.rrs(1.5,1.5,W-3,H-3,6,'rgba(255,64,90,'+a+')',3);}};
 return g;}});

/* ---- FROST PEAK ---- */
A.add({id:'frost',name:'FROST PEAK',cat:'CLASSICS',how:'A JUMPS. BREAK THROUGH FLOORS ABOVE YOU. CLIMB BEFORE THE ICE FALLS.',make(){
 const g={over:null,score:0},fx=X.fx();let p={x:160,y:200,vy:0,f:1,st:0},floors=[],cam=0,fall=[];for(let i=0;i<40;i++){const f=[];for(let x=0;x<10;x++)f.push(x===0||x===9?2:Math.random()<.15?0:1);floors.push(f);}
 const at=(x,y)=>{const r=Math.round((220-y)/48),c=Math.floor(x/32);return floors[r]&&floors[r][c];};
 g.update=()=>{const k=A.in(0);if(ax(k)){p.f=ax(k);p.st+=.3;}p.x=(p.x+ax(k)*2.2+W)%W;const row=(220-p.y)/48,onF=Math.abs(row-Math.round(row))<.03&&at(p.x,p.y)&&p.vy>=0;
  if(onF){p.vy=0;p.y=220-Math.round(row)*48;if(A.hit(0).a){p.vy=-7.2;S('jump');fx.spark(p.x,p.y-cam,'#ffffff',4,1.2);}}else{p.vy+=.28;}const oy=p.y;p.y+=p.vy;
  if(p.vy<0){const r=Math.round((220-(p.y-30))/48),c=Math.floor(p.x/32);if(floors[r]&&floors[r][c]===1&&(220-r*48)>p.y-30&&(220-r*48)<oy-30+1){floors[r][c]=0;p.vy=1;fall.push({x:c*32,y:220-r*48,vy:0,r:0});S('hit');g.score+=5;fx.debris(c*32+16,220-r*48-cam,'#bfe8ff',10,2.2);fx.spark(c*32+16,220-r*48-cam,'#ffffff',8,2.2);fx.ring(c*32+16,220-r*48-cam+4,'#ffffff',16,10);A.shake=2;}}
  if(p.vy>0){const r=Math.round((220-p.y)/48),fy=220-r*48;if(oy<=fy&&p.y>=fy&&floors[r]&&floors[r][Math.floor(p.x/32)]){p.y=fy;if(p.vy>2){fx.spark(p.x,fy-cam,'#e8f8ff',6,1.4);fx.ring(p.x,fy-cam+1,'#bfe8ff',10,8);}p.vy=0;}}
  const want=p.y-150;if(want<cam)cam=want;g.score=Math.max(g.score,-cam/10|0);fall.forEach(f=>{f.vy+=.3;f.y+=f.vy;f.r+=.05;});fall=fall.filter(f=>f.y<cam+H+40);if(p.y>cam+H+30){if(!hurt('FELL',()=>{p.y=cam+H-10;p.vy=-11;}))if(!g.over){p.y=cam+H-10;p.vy=-11;}}if(g.score>360)g.over='SUMMIT! WIN';};
 g.draw=()=>{const c=A.c,k=cl(-cam/3000,0,1);c.fillStyle=X.lg(0,0,0,H,[A.mix('#1a3a7a','#05051a',k),A.mix('#4a7ac8','#1a2a6a',k),A.mix('#9ac0f0','#3a3a8a',k)]);c.fillRect(0,0,W,H);X.stars(50,9,0,cam*.1,H,.4+k*.6);
  if(k>.05&&lo()){c.save();c.globalCompositeOperation='lighter';for(let j=0;j<3;j++){c.beginPath();for(let x=0;x<=W;x+=8){const yy=40+j*16+Math.sin(x*.02+A.t*.01+j*2)*14+Math.sin(x*.05-A.t*.02)*5;x?c.lineTo(x,yy):c.moveTo(x,yy);}for(let x=W;x>=0;x-=8){const yy=40+j*16+Math.sin(x*.02+A.t*.01+j*2)*14+Math.sin(x*.05-A.t*.02)*5+30;c.lineTo(x,yy);}c.closePath();c.fillStyle=X.lg(0,30,0,110,['rgba(80,255,180,0)',X.rgba(j%2?'#60ffc0':'#a080ff',.2*Math.min(1,k*3)),'rgba(80,255,180,0)']);c.fill();}c.restore();}
  X.glow(250,60-cam*.02,60,'#e8f0ff',.15);X.disc(250,60-cam*.02,12,X.rg(246,56,1,250,60-cam*.02,12,['#ffffff','#dde8ff','#a8b8e0']));X.hills(H+30-cam*.04,110,'rgba(170,195,240,.3)',0,.012,2);X.hills(H+34-cam*.04,104,'rgba(255,255,255,.1)',0,.012,2);X.hills(H+60-cam*.1,80,'rgba(120,150,210,.45)',40,.022,5);X.hills(H+90-cam*.2,70,'rgba(70,100,170,.55)',90,.03,7);
  floors.forEach((f,r)=>{const y=220-r*48-cam;if(y<-50||y>H+10)return;f.forEach((v,cc)=>{const x=cc*32;if(v===1){X.rr(x+.5,y,31,9,3,X.lg(0,y,0,y+9,['#ffffff','#bfe8ff','#6aa8e0']));c.fillStyle='rgba(255,255,255,.6)';c.fillRect(x+4,y+1,10,1);for(let i=0;i<3;i++)X.poly([[x+6+i*9,y+9],[x+9+i*9,y+9],[x+7.5+i*9,y+12+(i+cc+r)%3*2]],'rgba(190,230,255,.85)');}else if(v===2){c.fillStyle=X.lg(x,0,x+32,0,['#3a5a8a','#6a8aba','#3a5a8a']);c.fillRect(x,y-40,32,48);c.fillStyle='rgba(255,255,255,.15)';for(let yy=y-36;yy<y+8;yy+=8)c.fillRect(x+2,yy,28,1);X.rr(x,y-42,32,5,2,'#ffffff');}});});
  for(let i=0;i<40;i++){const sx=((i*53+Math.sin(A.t*.02+i)*12)%W+W)%W,sy=((i*37+A.t*(.4+(i%3)*.3)-cam*.5)%H+H)%H;c.fillStyle='rgba(255,255,255,'+(.4+(i%3)*.2)+')';c.fillRect(sx,sy,1+(i%3===0),1+(i%3===0));}
  fall.forEach(f=>{c.save();c.translate(f.x+16,f.y-cam+4);c.rotate(f.r);X.rr(-16,-4,32,9,3,X.lg(0,-4,0,5,['#ffffff','#9fd8ff']));c.restore();});
  const y=p.y-cam;X.shadow(p.x,y+1,7,1.6,.25);if(lo())X.glow(p.x,y-12,18,'#ffb070',.18);A.person(p.x,y,{s:.9,c:'#ff9838',pants:'#2a4a8a',cap:'#ff4f6d',st:p.vy!==0?1.2:p.st,d:p.f,arm1:p.vy<0?-2.9:undefined,arm2:p.vy<0?2.9:undefined,id:1});X.ell(p.x,y-31,6,1.8,'#ffffff');
  fx.draw();X.panel(110,2,100,18,'#9fd8ff');X.ot('HEIGHT '+g.score,160,5,K.w,2,'c');X.meter(306,30,6,180,g.score/360,'#9fd8ff');const my=30+180*(1-cl(g.score/360,0,1));X.poly([[302,my],[298,my-3],[298,my+3]],'#ffcf3f');T('TOP',309,22,'#9fd8ff',1,'c');};
 let lives=3,inv=0;const hurt=(why,fix)=>{if(inv||g.over)return false;lives--;inv=90;S('boom');A.shake=7;fx.flash('#ff3030',8);if(lives<=0){g.over=why;return true;}fx.pop(160,90,lives===1?'LAST LIFE!':why,'#ff6a6a');if(fix)fix();return true;};g._lives=()=>lives;const _u=g.update,_d=g.draw;g.update=()=>{if(inv)inv--;_u();};g.draw=()=>{_d();const c=A.c;if(inv&&inv%12<6){c.fillStyle='rgba(255,40,40,.12)';c.fillRect(0,0,W,H);}for(let i=0;i<3;i++)X.heart(10+i*12,228,1.1,i<lives?'#ff4f6d':'rgba(255,255,255,.25)');};
 return g;}});

/* ---- DRONE DROP ---- */
A.add({id:'drone',name:'DRONE DROP',cat:'SIM',how:'FLY. A WINCHES UP THE PARCEL BELOW YOU. A AGAIN DROPS IT ONTO THE X ROOF. 90 SEC.',make(){
 const g={over:null,score:0},fx=X.fx();let wch=0,wy=0,d={x:160,y:60,vx:0,vy:0,has:false},bld=[],time=5400,tgt=0,pick={x:0,y:0},drop=null;for(let i=0;i<7;i++)bld.push({x:20+i*42,w:30,h:40+ri(80),c:['#3a3a5a','#4a3a5a','#2a3a5a'][i%3]});const newT=()=>{tgt=ri(7);let pb;do{pb=ri(7);}while(pb===tgt);const b=bld[pb];pick={x:b.x+b.w/2,y:H-b.h-8};};newT();
 g.update=()=>{time--;if(wch)wch--;const k=A.in(0);d.vx=(d.vx+ax(k)*.15)*.95;d.vy=(d.vy+ay(k)*.15)*.95;d.x=cl(d.x+d.vx,8,W-8);d.y=cl(d.y+d.vy,20,H-8);if(!d.has&&Math.hypot(d.x-pick.x,d.y-pick.y)<12){d.has=true;g.score+=10;S('coin');fx.pop(d.x,d.y-12,'+10',K.y);fx.ring(d.x,d.y+8,'#ffcf3f',14,10);}
  if(drop){drop.vy+=.25;drop.y+=drop.vy;if(drop.y>drop.ty){fx.spark(drop.x,drop.ty,drop.ok?'#3ddc84':'#ff4f6d',10,2);drop=null;}}
  if(A.hit(0).a&&d.has){d.has=false;const b=bld[tgt];const ok=d.x>b.x&&d.x<b.x+b.w&&d.y<H-b.h-4&&d.y>H-b.h-40;drop={x:d.x,y:d.y+8,vy:0,ty:ok?H-b.h-4:H-4,ok};if(ok){g.score+=100;S('score');fx.pop(d.x,H-b.h-24,'DELIVERED +100',K.g);fx.ring(b.x+b.w/2,H-b.h-4,'#3ddc84',30,18);A.burst(b.x+b.w/2,H-b.h-6,'#3ddc84',14,2.5);A.shake=3;}else{g.score=Math.max(0,g.score-20);S('lose');fx.pop(d.x,d.y-14,'-20',K.r);}newT();}
  else if(A.hit(0).a&&!d.has&&Math.abs(d.x-pick.x)<12&&d.y<pick.y){d.has=true;wch=14;wy=pick.y;g.score+=10;S('coin');fx.pop(d.x,d.y-12,'+10',K.y);fx.ring(pick.x,pick.y,'#ffcf3f',14,10);}
  if(bld.some(b=>d.x>b.x-4&&d.x<b.x+b.w+4&&d.y>H-b.h-4)){d.y=Math.min(d.y,H-bld.find(b=>d.x>b.x-4&&d.x<b.x+b.w+4).h-5);d.vy=-Math.abs(d.vy)*.5;}if(time<=0)g.over='SHIFT OVER';};
 const box=(x,y)=>{X.block(x-6,y-6,12,12,'#c8853a',1);A.c.fillStyle='#e8d090';A.c.fillRect(x-1,y-6,2,12);};
 g.draw=()=>{const c=A.c;X.cache('drone_bg',()=>{X.sky(['#2a5aa8','#8ac0e8','#ffc890'],H);X.disc(250,150,26,'rgba(255,230,180,.7)');X.glow(250,150,80,'#ffb060',.3);X.hills(H-60,40,'rgba(120,140,190,.35)',0,.01,3);X.skyline(H,'rgba(80,90,140,.5)',0,4,'rgba(255,240,200,.4)');X.vg(0,H-50,W,50,['rgba(255,200,140,0)','rgba(255,190,120,.25)']);});
  for(let i=0;i<3;i++){const x=((i*140+A.t*(.12+i*.05))%(W+120))-60,y=34+i*26;c.globalAlpha=.55;X.ell(x,y,22,6,'#ffffff');X.ell(x+14,y-4,14,6,'#ffffff');X.ell(x-12,y-2,10,4,'#f0f4ff');c.globalAlpha=1;}
  bld.forEach((b,i)=>{const top=H-b.h;c.fillStyle=X.lg(b.x,0,b.x+b.w,0,[X.lt(b.c,1.3),b.c,X.lt(b.c,.7)]);c.fillRect(b.x,top,b.w,b.h);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(b.x,top,b.w,2);for(let y=top+6;y<H-6;y+=10)for(let x=b.x+4;x<b.x+b.w-4;x+=8){c.fillStyle=(x*3+y+i)%5<2?'#ffe08a':'rgba(20,20,40,.8)';c.fillRect(x,y,4,5);}
   if(i===tgt){const p_=Math.sin(A.t*.15)*.5+.5;X.glow(b.x+b.w/2,top-2,22,'#3ddc84',.3+p_*.2);c.fillStyle='#3ddc84';c.fillRect(b.x+3,top-2,b.w-6,2);X.ot('X',b.x+b.w/2,top-16-p_*3,K.g,2,'c');X.poly([[b.x+b.w/2-4,top-6],[b.x+b.w/2+4,top-6],[b.x+b.w/2,top-2]],'#3ddc84');}});
  if(wch){const yy=d.y+12+(wy-d.y-12)*wch/14;X.stroke([[d.x,d.y+4],[d.x,yy]],'#c8c8d8',1);box(d.x,yy);}if(!d.has&&Math.abs(d.x-pick.x)<12&&d.y<pick.y&&A.t%20<12)X.stroke([[d.x,d.y+6],[d.x,pick.y-8]],'rgba(255,207,63,.5)',1);if(!d.has){X.glow(pick.x,pick.y,10,K.y,.3);box(pick.x,pick.y+Math.sin(A.t*.1));}if(drop)box(drop.x,drop.y);
  const tl=d.vx*.08;if(lo()){const gy=(bld.find(b=>d.x>b.x&&d.x<b.x+b.w)||{h:0}).h;X.shadow(d.x,H-gy-1,10*(1-Math.min(.7,(H-gy-d.y)/200)),2,.25);}c.save();c.translate(d.x,d.y);c.rotate(tl);c.scale(1.3,1.3);c.fillStyle='#555';c.fillRect(-13,-3,26,2);X.rr(-6,-5,12,8,3,X.lg(0,-5,0,3,['#bff8ff','#2fd6c3','#0e6a66']));X.disc(0,-1,1.6,A.t%30<15?'#ff4f6d':'#3ddc84');for(const o of[-12,12]){c.fillStyle='rgba(230,240,255,'+(A.t%2?.4:.85)+')';c.fillRect(o-7,-6,14,1.4);c.fillStyle='#777';c.fillRect(o-.5,-5,1,3);}if(d.has){c.strokeStyle='#888';c.lineWidth=.6;c.beginPath();c.moveTo(-3,3);c.lineTo(-4,6);c.moveTo(3,3);c.lineTo(4,6);c.stroke();if(!wch)box(0,12);}c.restore();
  fx.draw();X.bar('SCORE '+g.score,''+Math.ceil(time/60),d.has?'DROP ON THE X ROOF':'GRAB THE PARCEL');X.meter(110,13,100,3,time/5400,'#3ddc84');};
 return g;}});

/* ---- LASER MAZE ---- */
A.add({id:'lasermaze',name:'LASER MAZE',cat:'PUZZLE',tags:'laser mirror beam reflect vault puzzle',story:'THE VAULT HAS EIGHT LASER LOCKS. BEND THE BEAM, OPEN THEM ALL.',how:'A TURNS A MIRROR. LIGHT EVERY GOLD KEY, THEN HIT THE RECEIVER. 8 LOCKS.',make(){
 /* each lock is built from a real beam path first (random walk with mirror turns), then decoy mirrors and steel posts go
    on cells off the path and every mirror is scrambled, so a solution always exists. Mirror m=1 turns (dx,dy) into
    (dy,dx), m=0 into (-dy,-dx). Cells: null, {m} mirror, {k:1} key node, {b:1} steel post. */
 const g={over:null,score:0},N=7,CS=24,OX=14,OY=34,fx=X.fx(),VX=258,VY=110;
 let grid,c={x:3,y:3},lvl=0,sy,tgt,path=[],spin={},keys=[],lit=new Set(),ever=new Set(),moves=0,need=0,done=0,bolt=0,solved=false,end=null,haze=[];
 const IN=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
 const gen=()=>{lvl++;moves=0;done=0;solved=false;ever=new Set();for(let tries=0;tries<400;tries++){grid=Array(N*N).fill(null);sy=ri(N);let x=0,y=sy,d=[1,0],used=new Set(),turns=0,cells=[],ok=false;
   for(let n=0;n<60;n++){used.add(y*N+x);cells.push([x,y]);if(n>0&&Math.random()<.42){const opts=[[d[1],d[0]],[-d[1],-d[0]]].filter(o=>{const nx=x+o[0],ny=y+o[1];return!IN(nx,ny)||!used.has(ny*N+nx);});if(opts.length){const o=opts[ri(opts.length)];grid[y*N+x]={m:o[0]===d[1]&&o[1]===d[0]?1:0,p:1};d=o;turns++;}}
    x+=d[0];y+=d[1];if(!IN(x,y)){ok=!(x<0&&y===sy);tgt={x,y};break;}if(used.has(y*N+x))break;}
   if(!ok||turns<Math.min(5,2+(lvl>>1))||cells.length<9)continue;
   const straight=cells.filter(q=>!grid[q[1]*N+q[0]]&&!(q[0]===0&&q[1]===sy));const nk=lvl>=4?2:1;if(straight.length<nk)continue;keys=[];for(let i=0;i<nk;i++){const q=straight.splice(ri(straight.length),1)[0];grid[q[1]*N+q[0]]={k:1};keys.push(q[1]*N+q[0]);}
   const free=[];for(let i=0;i<N*N;i++)if(!used.has(i))free.push(i);for(let i=0;i<5+lvl&&free.length;i++){const j=free.splice(ri(free.length),1)[0];grid[j]={m:ri(2)};}for(let i=0;i<1+(lvl>>1)&&free.length;i++){const j=free.splice(ri(free.length),1)[0];grid[j]={b:1};}
   need=0;for(const cell of grid)if(cell&&cell.p&&Math.random()<.75){cell.m^=1;need++;}if(need===0){const p=grid.find(q=>q&&q.p);p.m^=1;need=1;}if(!trace())break;}
  for(const cell of grid)if(cell)delete cell.p;trace();};
 const trace=()=>{path=[[-1,sy]];lit=new Set();let x=0,y=sy,d=[1,0];end=null;for(let n=0;n<120;n++){path.push([x,y]);if(!IN(x,y)){end=x===tgt.x&&y===tgt.y?'hit':'out';break;}const cell=grid[y*N+x];
   if(cell){if(cell.b){end='post';break;}if(cell.k)lit.add(y*N+x);else if(cell.m!==undefined)d=cell.m===1?[d[1],d[0]]:[-d[1],-d[0]];}x+=d[0];y+=d[1];}
  return end==='hit'&&keys.every(k=>lit.has(k));};
 gen();for(let i=0;i<30;i++)haze.push({x:rnd(W),y:30+rnd(200),v:.05+rnd(.1),p:rnd(6)});
 const P=(x,y)=>[OX+x*CS+CS/2,OY+y*CS+CS/2];
 g.update=()=>{for(const k in spin)if(spin[k]>0)spin[k]--;if(bolt)bolt--;for(const h of haze){h.x+=h.v;if(h.x>W)h.x=0;}
  if(done){if(--done===0){if(lvl>=8){g.over='VAULT OPEN! ALL 8 LOCKS - WIN';return;}gen();}return;}
  const h=A.hit(0);if(h.l)c.x=(c.x+N-1)%N;if(h.r)c.x=(c.x+1)%N;if(h.u)c.y=(c.y+N-1)%N;if(h.d)c.y=(c.y+1)%N;if(h.l||h.r||h.u||h.d)S('blip');
  if(h.a){const cell=grid[c.y*N+c.x];if(cell&&cell.m!==undefined){cell.m^=1;spin[c.y*N+c.x]=8;moves++;S('blip');const win=trace();const p=P(c.x,c.y);fx.spark(p[0],p[1],'#9ad8ff',4,1.2);
    for(const k of lit)if(!ever.has(k)){ever.add(k);g.score+=5;const q=P(k%N,(k/N)|0);fx.ring(q[0],q[1],'#ffd040',16,12);fx.pop(q[0],q[1]-12,'KEY +5','#ffd040');S('coin');}
    if(win){const bonus=Math.max(0,60-Math.max(0,moves-need)*6),pts=100+bonus;g.score+=pts;solved=true;done=110;bolt=40;S('score');const e=path[path.length-1],q=P(e[0],e[1]);fx.ring(q[0],q[1],'#3ddc84',30);fx.spark(q[0],q[1],'#3ddc84',16,2.6);fx.flash('#ffffff',6);fx.pop(VX,VY+64,'LOCK '+lvl+' OPEN +'+pts,'#7dff9a');A.shake=4;}}
   else{S('lose');const p=P(c.x,c.y);fx.ring(p[0],p[1],'#ff4f6d',10,8);}}};
 const bg=()=>{const cc=A.c;X.vg(0,0,W,H,['#0e1424','#141c30','#0a0e18']);
  for(let y=18;y<H;y+=22)for(let x=0;x<W;x+=40){X.rr(x+.5,y+.5,39,21,1,X.lg(0,y,0,y+22,['#1e2840','#161e32']));for(const[a,b]of[[3,3],[36,3],[3,18],[36,18]])X.disc(x+a,y+b,.8,'rgba(150,170,210,.3)');}
  X.vg(0,H-18,W,18,['#2a2a1a','#14140c']);for(let x=-20;x<W;x+=14)X.poly([[x,H],[x+7,H],[x+17,H-8],[x+10,H-8]],'rgba(255,200,40,.5)');
  // vault door
  X.disc(VX,VY,62,X.lg(0,VY-62,0,VY+62,['#3a4258','#20263a']));X.disc(VX,VY,56,X.rg(VX-18,VY-22,4,VX,VY,56,['#c8d0e0','#7a8498','#3a4256']));X.disc(VX,VY,48,'rgba(0,0,0,.18)');X.disc(VX,VY,46,X.rg(VX-14,VY-18,3,VX,VY,46,['#b8c0d0','#6a7488','#3a4254']));
  cc.strokeStyle='rgba(0,0,0,.3)';cc.lineWidth=1;for(let r=14;r<46;r+=8){cc.beginPath();cc.arc(VX,VY,r,0,6.283);cc.stroke();}
  for(let i=0;i<16;i++){const a=i/16*6.283;X.disc(VX+Math.cos(a)*52,VY+Math.sin(a)*52,1.6,'#e8ecf4');}
  // board table
  X.shadow(OX+N*CS/2,OY+N*CS+8,N*CS/2+12,6,.6);X.rr(OX-8,OY-8,N*CS+16,N*CS+16,6,X.lg(0,OY-8,0,OY+N*CS+8,['#5a6480','#2a3044','#3a4258']));X.rr(OX-4,OY-4,N*CS+8,N*CS+8,4,'#0c1020');
  for(let i=0;i<N*N;i++){const x=OX+(i%N)*CS,y=OY+((i/N)|0)*CS;X.rr(x+1,y+1,CS-2,CS-2,3,X.lg(0,y,0,y+CS,(i%N+((i/N)|0))%2?['#18203a','#121a2e']:['#1c2442','#141c34']));cc.fillStyle='rgba(120,160,255,.08)';cc.fillRect(x+2,y+1.5,CS-4,1);}
  X.vignette(.5);};
 const mirror=(i,m)=>{const cc=A.c,[x,y]=P(i%N,(i/N)|0),sp=spin[i]||0,an=(m.m===1?.785:-.785)+(sp?(m.m===1?-1:1)*sp/8*1.5708:0);X.disc(x,y,8,'rgba(0,0,0,.35)');X.disc(x,y,6.5,X.rg(x-2,y-2,.5,x,y,6.5,['#8a94b0','#4a5470','#2a3048']));
  cc.save();cc.translate(x,y);cc.rotate(an);X.rr(-10,-2.2,20,4.4,1.5,X.lg(0,-2.2,0,2.2,['#ffffff','#b8d8f8','#5a7a9a']));cc.fillStyle='rgba(255,255,255,.9)';cc.fillRect(-8,-1.6,16,.8);if(sp&&lo())X.glow(0,0,10,'#bfe4ff',sp/10);cc.restore();X.disc(x,y,1.6,'#2a3048');};
 g.draw=()=>{const cc=A.c;X.cache('lmaze_bg3',bg);
  // vault bolts: one retracts per lock
  for(let i=0;i<8;i++){const a=-1.57+i/8*6.283,open=i<lvl-1||(i===lvl-1&&solved),pull=open?(i===lvl-1&&bolt?1-bolt/40:1):0,r=55+pull*-12;const x=VX+Math.cos(a)*r,y=VY+Math.sin(a)*r;cc.save();cc.translate(x,y);cc.rotate(a);X.rr(-2,-4,14,8,2,X.lg(0,-4,0,4,open?['#7dff9a','#2a8a4a']:['#ffd0d8','#c83a4a']));cc.restore();if(lo())X.glow(x,y,6,open?'#3ddc84':'#ff4f6d',.35);}
  const spinA=done?(110-done)*.04:0;cc.save();cc.translate(VX,VY);cc.rotate(spinA);for(let i=0;i<6;i++){const a=i/6*6.283;X.stroke([[Math.cos(a)*6,Math.sin(a)*6],[Math.cos(a)*30,Math.sin(a)*30]],'#2a3044',3);X.disc(Math.cos(a)*30,Math.sin(a)*30,3,'#c8d0e0');}X.disc(0,0,9,X.rg(-3,-3,1,0,0,9,['#e8ecf4','#7a8498']));cc.restore();
  X.ot('LOCK '+lvl+'/8',VX,VY+68,'#c8d8ff',1,'c');
  if(lo())for(const h of haze){cc.globalAlpha=.03+.02*Math.sin(A.t*.03+h.p);X.disc(h.x,h.y,5,'#8ab0ff');}cc.globalAlpha=1;
  // emitter and receiver
  const s=P(-1,sy),rp=P(tgt.x,tgt.y);X.block(s[0]-4,s[1]-7,12,14,'#5a6480',2);X.disc(s[0]+7,s[1],3,'#ff4f6d');if(lo())X.glow(s[0]+7,s[1],10,'#ff4f6d',.8);
  const hit=end==='hit',ok=trace();X.disc(rp[0],rp[1],9,'#2a3044');X.disc(rp[0],rp[1],7,X.rg(rp[0],rp[1],1,rp[0],rp[1],7,ok?['#e0ffe8','#3ddc84','#1a6a3a']:hit?['#fff0c0','#ffb040','#8a5a10']:['#5a7a6a','#2a4a3a','#142a1e']));X.disc(rp[0],rp[1],2.5,ok?'#ffffff':'#0a1a10');if(lo()){cc.save();cc.translate(rp[0],rp[1]);cc.rotate(A.t*.04);cc.strokeStyle=ok?'rgba(61,220,132,.8)':'rgba(61,220,132,.35)';cc.lineWidth=1.2;for(let k=0;k<4;k++){cc.beginPath();cc.arc(0,0,11,k*1.571+.2,k*1.571+1.2);cc.stroke();}cc.restore();}
  // beam
  const pts=path.map(q=>P(q[0],q[1]));if(end==='out'||end==='hit'){}const last=pts[pts.length-1],prev=pts[pts.length-2];if(end==='post'&&prev){last[0]=(last[0]+prev[0])/2;last[1]=(last[1]+prev[1])/2;}
  if(pts.length>1){if(lo()){cc.save();cc.globalCompositeOperation='lighter';X.stroke(pts,'rgba(255,40,80,.18)',9);X.stroke(pts,'rgba(255,80,110,.35)',4);cc.restore();}X.stroke(pts,'#ff4f6d',2.2);X.stroke(pts,'#ffe0e6',.9);X.glow(last[0],last[1],10,'#ff4f6d',.7);if(end==='post'&&lo()&&A.t%3===0)fx.spark(last[0],last[1],'#ffb0c0',2,1.5);
   for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i+1];if(a[0]!==b[0]&&a[1]!==b[1])X.glow(pts[i][0],pts[i][1],9,'#ff6080',.6);}
   if(lo()){let tot=0;for(let i=1;i<pts.length;i++)tot+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);for(let q=(A.t*2.5)%20;q<tot;q+=20){let r=q;for(let i=1;i<pts.length;i++){const sl=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(r<=sl){const f=r/sl;X.disc(pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f,1.4,'#ffffff');break;}r-=sl;}}}}
  for(let i=0;i<N*N;i++){const m=grid[i];if(!m)continue;const[x,y]=P(i%N,(i/N)|0);
   if(m.b){X.block(x-8,y-8,16,16,'#6a7088',3);X.stroke([[x-5,y-5],[x+5,y+5]],'rgba(255,200,40,.6)',1.5);X.stroke([[x-5,y+5],[x+5,y-5]],'rgba(255,200,40,.6)',1.5);}
   else if(m.k){const on=lit.has(i);if(on&&lo())X.glow(x,y,14,'#ffd040',.6);X.gem(x,y,13,on?'#ffd040':'#7a6a3a');if(on&&lo()){cc.strokeStyle='rgba(255,220,100,.6)';cc.beginPath();cc.arc(x,y,9+Math.sin(A.t*.2)*1.5,0,6.283);cc.stroke();}}
   else mirror(i,m);}
  const cx=OX+c.x*CS,cy=OY+c.y*CS,pu=1+Math.sin(A.t*.15)*.8;X.rrs(cx-pu,cy-pu,CS+2*pu,CS+2*pu,3,'#ffcf3f',1.5);if(lo())X.glow(cx+CS/2,cy+CS/2,16,'#ffcf3f',.12);
  const K2=A.kit;if(K2)K2.hero(226,226,{s:.8,d:-1,top:'#2a2a3a',bot:'#1a1a24',hat:'hood',hatC:'#3a3a4a',style:0,seed:77,mood:solved?'happy':'o',arm:-1.2,hold:q=>{X.rr(-3,-3,7,5,1,'#1a2030');X.rr(-2,-2,5,3,.5,lit.size?'#7dffc0':'#4a8aff');}});
  fx.draw();X.bar('LOCK '+lvl+'/8',String(g.score),'KEYS '+keys.filter(k=>lit.has(k)).length+'/'+keys.length+'   TURNS '+moves,K.w,K.y);};
 return g;}});

/* ---- NONOGRAM ---- */
A.add({id:'nonogram',name:'NONOGRAM',cat:'PUZZLE',how:'NUMBERS = RUNS OF FILLED CELLS. A FILLS, B MARKS X. SOLVE THE PICTURE.',make(){
 const g={over:null,score:0},N=6,fx=X.fx();let sol=[],b=[],c={x:0,y:0},CU=c,lvl=0,t=0,pop=Array(36).fill(0),paid=new Set();
 const clue=arr=>{const o=[];let n=0;arr.forEach(v=>{if(v)n++;else if(n){o.push(n);n=0;}});if(n)o.push(n);return o.length?o:[0];};
 const gen=()=>{lvl++;sol=[];for(let i=0;i<N*N;i++)sol.push(Math.random()<.55?1:0);b=Array(N*N).fill(0);t=0;paid=new Set();};gen();
 const rowC=y=>clue(sol.slice(y*N,y*N+N)),colC=x=>clue([...Array(N).keys()].map(y=>sol[y*N+x]));
 const rowOk=y=>JSON.stringify(rowC(y))===JSON.stringify(clue(b.slice(y*N,y*N+N).map(v=>v===1?1:0))),colOk=x=>JSON.stringify(colC(x))===JSON.stringify(clue([...Array(N).keys()].map(y=>b[y*N+x]===1?1:0)));
 const done=()=>[...Array(N).keys()].every(rowOk)&&[...Array(N).keys()].every(colOk);
 const CS=22,OX=120,OY=70;
 g.update=()=>{t++;pop=pop.map(v=>v?v-1:0);const h=A.hit(0);mvCur(h,c,N,N);const i=c.y*N+c.x;if(h.a){const r0=rowOk(c.y),c0=colOk(c.x);b[i]=b[i]===1?0:1;pop[i]=6;S('hit');if(b[i]===1)fx.spark(OX+c.x*CS+11,OY+c.y*CS+11,'#4a6ab8',5,1.4);if(!r0&&rowOk(c.y)){if(!paid.has('r'+c.y)){paid.add('r'+c.y);g.score+=5;}for(let k=0;k<N;k++)fx.spark(OX+k*CS+11,OY+c.y*CS+11,'#3ddc84',2,1.2);fx.ring(OX-20,OY+c.y*CS+11,'#3ddc84',14,12);}if(!c0&&colOk(c.x)){if(!paid.has('c'+c.x)){paid.add('c'+c.x);g.score+=5;}for(let k=0;k<N;k++)fx.spark(OX+c.x*CS+11,OY+k*CS+11,'#3ddc84',2,1.2);fx.ring(OX+c.x*CS+11,OY-18,'#3ddc84',14,12);}if(done()){g.score+=Math.max(50,300-(t/60|0)*3);S('score');fx.flash('#ffffff',8);fx.ring(OX+N*CS/2,OY+N*CS/2,'#3ddc84',70,20);A.burst(OX+N*CS/2,OY+N*CS/2,K.g,20,2.6);A.shake=4;for(let k=0;k<N*N;k++)if(b[k]===1)fx.spark(OX+(k%N)*CS+11,OY+((k/N)|0)*CS+11,['#4a6ab8','#ffcf3f','#3ddc84'][k%3],3,2);fx.pop(OX+N*CS/2,OY-30,'SOLVED!',K.g);if(lvl>=5)g.over='GALLERY COMPLETE! WIN';else gen();}}if(h.b){b[i]=b[i]===2?0:2;pop[i]=5;S('blip');}};
 g.draw=()=>{const cx=A.c;X.cache('nono_bg2',()=>{X.wood(0,0,W,H,'#6a4428');X.vg(0,0,W,H,['rgba(0,0,0,.1)','rgba(0,0,0,.35)']);X.glow(170,130,160,'#ffd890',.18);const c=A.c;c.save();c.translate(160,128);c.rotate(-.012);X.rr(-128,-102,262,210,4,'rgba(0,0,0,.4)');X.rr(-134,-108,262,210,3,X.lg(0,-108,0,102,['#fbf4e2','#efe4c8']));c.fillStyle='rgba(120,160,200,.18)';for(let y=-90;y<100;y+=10)c.fillRect(-130,y,254,.6);c.fillStyle='rgba(220,90,90,.3)';c.fillRect(-112,-108,.8,210);
   X.rr(-150,-116,40,12,1,'rgba(255,240,180,.55)');X.rr(96,-116,40,12,1,'rgba(255,240,180,.55)');c.restore();
   X.rr(OX-74,OY-2,72,N*CS+2,4,'rgba(90,110,170,.1)');X.rr(OX-2,OY-68,N*CS+2,66,4,'rgba(90,110,170,.1)');X.rr(OX-3,OY-3,N*CS+5,N*CS+5,3,'#4a3a2a');X.rr(OX-5,OY-5+N*CS+6,N*CS+9,2,1,'rgba(0,0,0,.2)');X.vignette(.4);});
  for(let y=0;y<N;y++){const cc=rowC(y),ok=rowOk(y);if(y===CU.y){cx.fillStyle='rgba(255,170,60,.22)';cx.fillRect(OX-72,OY+y*CS,70,CS-1);}if(ok)X.rr(OX-72,OY+y*CS+1,70,CS-3,3,'rgba(61,180,100,.16)');cc.forEach((v,i)=>T(v,OX-10-(cc.length-1-i)*12,OY+y*CS+7,ok?'#1f8a3a':'#2a1e14',1,'l',1));if(ok)X.stroke([[OX-70,OY+y*CS+11],[OX-67,OY+y*CS+14],[OX-62,OY+y*CS+7]],'#1f8a3a',1.6);}
  for(let x=0;x<N;x++){const cc=colC(x),ok=colOk(x);if(x===CU.x){cx.fillStyle='rgba(255,170,60,.22)';cx.fillRect(OX+x*CS,OY-66,CS-1,66);}if(ok)X.rr(OX+x*CS+1,OY-66,CS-3,64,3,'rgba(61,180,100,.16)');cc.forEach((v,i)=>T(v,OX+x*CS+10,OY-11-(cc.length-1-i)*10,ok?'#1f8a3a':'#2a1e14',1,'c',1));if(ok)X.stroke([[OX+x*CS+6,OY-60],[OX+x*CS+9,OY-57],[OX+x*CS+15,OY-64]],'#1f8a3a',1.6);}
  for(let i=0;i<N*N;i++){const x=OX+(i%N)*CS,y=OY+((i/N)|0)*CS,s=pop[i]?1+pop[i]*.04:1;cx.fillStyle=((i%N)+((i/N)|0))%2?'#fffaf0':'#f6efdc';cx.fillRect(x,y,CS-1,CS-1);if(b[i]===1){const w=(CS-3)*s,o=(CS-3-w)/2;X.rr(x+1+o,y+2+o,w,w,3,'rgba(0,0,40,.25)');X.block(x+1+o,y+1+o,w,w,'#3a5ab0',3);}if(b[i]===2){const k=s,m=x+CS/2-.5,n=y+CS/2-.5,r=6*k;X.stroke([[m-r,n-r],[m+r,n+r]],'#c84a4a',1.8);X.stroke([[m+r,n-r],[m-r,n+r]],'#c84a4a',1.8);}}
  cx.fillStyle='rgba(90,70,50,.65)';for(let k=0;k<=N;k+=3){cx.fillRect(OX+k*CS-1,OY,1.5,N*CS);cx.fillRect(OX,OY+k*CS-1,N*CS,1.5);}
  cursor(OX+CU.x*CS-1,OY+CU.y*CS-1,CS+1,CS+1,'#ff9838');fx.draw();X.bar('PUZZLE '+lvl+'/5','SCORE '+g.score,'',K.w,K.y);for(let k=0;k<5;k++)X.disc(140+k*10,9,3,k<lvl-1?'#3ddc84':k===lvl-1?'#ffcf3f':'rgba(255,255,255,.2)');T('A FILL   B MARK X',160,212,'#6a5a48',1,'c');};
 return g;}});

/* ---- SPACE MINER 3D ---- */
A.add({id:'spaceminer',name:'SPACE MINER 3D',cat:'RETRO 3D',hd:1,how:'FLY. A LASERS ORE (BLUE CRYSTALS PAY MOST). CHAIN QUICK MINES. DODGE GREY ROCKS.',make(){
 const g={over:null,score:0},fx=X.fx();let px=0,py=0,z=0,rocks=[],time=5400,beam=0,sh=3,inv=0,tilt=0,ty=0;for(let i=0;i<30;i++){const o=Math.random()<.4,cr=o&&Math.random()<.18;rocks.push({x:rnd(16)-8,y:rnd(10)-5,z:i*4+10,ore:o,cr,r:.6+rnd(.8),hp:cr?5:3});}
 let chain=0,lastK=-999,cap=null;
 g.update=()=>{time--;if(inv>0)inv--;const k=A.in(0);px=cl(px+ax(k)*.12,-7,7);py=cl(py-ay(k)*.12,-4,4);tilt+=(ax(k)-tilt)*.15;ty+=(-ay(k)-ty)*.15;z+=.16;if(beam>0)beam--;
  if(A.in(0).a){beam=2;const t=rocks.filter(r=>r.z>z+1&&r.z<z+30&&Math.abs(r.x-px)<r.r+.4&&Math.abs(r.y-py)<r.r+.4).sort((a,b)=>a.z-b.z)[0];if(t&&t.ore){t.hp-=.08;const s=A.p3(t.x,t.y,t.z);if(A.t%4===0)fx.spark(s[0],s[1],K.y,3,1.5);if(t.hp<=0){t.z=-1;chain=A.t-lastK<200?chain+1:1;lastK=A.t;const mul=Math.min(4,chain),pts=(t.cr?150:50)*mul;g.score+=pts;fx.pop(s[0],s[1]-14,(t.cr?'CRYSTAL ':'')+'+'+pts+(mul>1?' x'+mul:''),t.cr?'#7ae8ff':'#ffe070');S('coin');fx.spark(s[0],s[1],K.y,16,3.2);fx.debris(s[0],s[1],'#8a5c33',10,2.4);fx.debris(s[0],s[1],'#ffcf3f',6,2);fx.ring(s[0],s[1],'#fff0a0',30,16);A.burst(s[0],s[1],K.y,10,2.4);A.shake=3;}}}
  for(const r of rocks){if(r.z<z-2){r.z+=120;r.x=rnd(16)-8;r.y=rnd(10)-5;r.ore=Math.random()<.4;r.cr=r.ore&&Math.random()<.18;r.hp=r.cr?5:3;}if(Math.abs(r.z-z)<r.r&&Math.abs(r.x-px)<r.r+.5&&Math.abs(r.y-py)<r.r+.4&&inv===0){inv=60;sh--;S('boom');fx.flash(K.r,10);A.shake=8;{const q=A.p3(px,py,z+1.5);fx.debris(q[0],q[1],'#7a7a8a',12,3);fx.spark(q[0],q[1],'#ff9838',16,3.4);fx.ring(q[0],q[1],K.r,40,18);}r.z=-1;if(sh<=0)g.over='HULL BREACH';}}
  if(!cap&&sh<3&&time%720===0)cap={x:rnd(12)-6,y:rnd(6)-3,z:z+55};if(cap){if(cap.z<z-2)cap=null;else if(Math.abs(cap.z-z)<1.2&&Math.abs(cap.x-px)<1.4&&Math.abs(cap.y-py)<1.2){sh=Math.min(3,sh+1);S('win');const q=A.p3(px,py,z+1.5);fx.ring(q[0],q[1],'#2fd6c3',40,16);fx.pop(160,70,'HULL PATCHED','#2fd6c3');cap=null;}}
  if(time<=0)g.over='SHIFT OVER';};
 const OCT=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],TRI=[[0,2,4],[4,2,1],[1,2,5],[5,2,0],[0,4,3],[4,1,3],[1,5,3],[5,0,3]];
 const rock=(x,y,z_,r,a,b,col,sd,sx,sy)=>{const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);const V=OCT.map((v,i)=>{const j=1+.28*Math.sin(sd*7.3+i*2.1);const px_=v[0]*r*j*(sx||1.2),py_=v[1]*r*j*(sy||.9),pz=v[2]*r*j,qx=px_*ca-pz*sa,qz=px_*sa+pz*ca;return[x+qx,y+py_*cb-qz*sb,z_+py_*sb+qz*cb];});TRI.forEach(t=>F([V[t[0]],V[t[1]],V[t[2]]],col));return V;};
 const B3c=(x,y,z_,a)=>{rock(x,y,z_,.45,a,a*.7,'#2fd6c3',3,1,1);rock(x,y,z_,.2,a+1,a,'#ffffff',4,1.6,.5);};
 g.draw=()=>{X.cache('sminer_bg2',()=>{X.sky(['#02010a','#0a0624','#04020c']);X.glow(70,70,130,'#6a1a9a',.32);X.glow(260,180,130,'#0a6a8a',.3);X.glow(200,60,80,'#ff4f9a',.1);X.stars(140,12,0,0,H,.9);X.disc(268,58,16,X.rg(262,52,2,268,58,16,['#c8a0ff','#6a3aa0','#2a1048']));X.ell(268,58,26,4,'rgba(200,160,255,.25)',-.3);X.vignette(.5);});X.stars(30,17,0,-z*8,H,.7);
  const cc=A.c;if(lo()){cc.strokeStyle='rgba(180,220,255,.25)';cc.lineWidth=.8;cc.beginPath();for(let k=0;k<14;k++){const a=k*2.4+.3,d=((k*37+z*30)%140)+20,x=160+Math.cos(a)*d,y=120+Math.sin(a)*d*.8;cc.moveTo(x,y);cc.lineTo(x+Math.cos(a)*d*.18,y+Math.sin(a)*d*.18*.8);}cc.stroke();}
  A.fog={col:'#08041a',near:25,far:60};A.cam.x=px*.5;A.cam.y=py*.5;A.cam.z=z-4;A.cam.ry=0;A.cam.rx=0;
  rocks.forEach(r=>{if(r.z>z-1&&r.z<z+60){const sd=r.r*97+r.x,a=A.t*.012*(1+r.r)+sd,b=A.t*.008+sd*.5;if(r.ore){const n1=r.cr?'#4dd8ff':'#ffcf3f',n2=r.cr?'#bff4ff':'#ffe070',base=r.cr?'#3a4a6a':'#8a5c33',mh=r.cr?5:3,c=r.hp<mh?A.mix(base,n1,1-r.hp/mh):base;const V=rock(r.x,r.y,r.z,r.r,a,b,c,sd);rock(V[0][0],V[0][1],V[0][2],r.r*.32,a,b,n1,sd+1,.6,1.6);rock(V[2][0],V[2][1],V[2][2],r.r*.3,a+1,b,n2,sd+2,.6,1.8);rock(V[4][0],V[4][1],V[4][2],r.r*.26,a+2,b,n1,sd+3,.6,1.5);if(r.cr)rock(V[1][0],V[1][1],V[1][2],r.r*.3,a+3,b,n2,sd+4,.5,2);}
   else{rock(r.x,r.y,r.z,r.r*1.05,a,b,'#5a5a6c',sd);rock(r.x+r.r*.45,r.y+r.r*.25,r.z-r.r*.2,r.r*.55,b,a,'#6e6e80',sd+5);}}});if(cap&&cap.z>z){const sp=A.t*.05;B3c(cap.x,cap.y,cap.z,sp);}A.flush();A.fog=null;if(cap&&cap.z>z){const q=A.p3(cap.x,cap.y,cap.z);if(q[2]>.1)X.glow(q[0],q[1],Math.min(30,120/q[2]),'#2fd6c3',.4+.15*Math.sin(A.t*.3));}
  rocks.forEach(r=>{if(r.z>z+1&&r.z<z+40){const s=A.p3(r.x,r.y,r.z);if(s[2]<=.1)return;if(r.ore)X.glow(s[0],s[1],Math.min(34,140/s[2]),r.cr?'#4dd8ff':'#ffcf3f',.22+.08*Math.sin(A.t*.15+r.x));else if(r.z<z+14&&Math.abs(r.x-px)<r.r+1.5&&Math.abs(r.y-py)<r.r+1.5)X.glow(s[0],s[1],Math.min(40,160/s[2]),'#ff3040',.2+.12*Math.sin(A.t*.5));}});
  const s=A.p3(px,py,z+1.5);if(beam){const t=rocks.filter(r=>r.z>z+1&&Math.abs(r.x-px)<r.r+.4&&Math.abs(r.y-py)<r.r+.4).sort((a,b)=>a.z-b.z)[0];const e=t?A.p3(t.x,t.y,t.z):A.p3(px,py,z+30),w=4+2*Math.sin(A.t*.8);X.stroke([[s[0],s[1]-4],[e[0],e[1]]],'rgba(61,255,139,.3)',w+3);X.stroke([[s[0],s[1]-4],[e[0],e[1]]],'#7affb0',w*.5);X.stroke([[s[0],s[1]-4],[e[0],e[1]]],'#ffffff',1);X.glow(e[0],e[1],12+3*Math.sin(A.t*.9),'#3ddc84',.7);X.glow(s[0],s[1]-4,7,'#3ddc84',.6);if(t&&t.ore&&A.t%3===0)fx.spark(e[0],e[1],'#ffe070',2,1.6);}
  if(inv%6<4){cc.save();cc.translate(s[0],s[1]);cc.rotate(tilt*.3);cc.scale(1.45,1.45-Math.abs(ty)*.12);const fl=4+Math.random()*3;X.glow(0,7,10,'#ff8030',.55);X.poly([[-4,5],[4,5],[0,5+fl]],'#ffcf3f');X.poly([[-2,5],[2,5],[0,5+fl*.6]],'#ffffff');
   X.poly([[0,-10],[-15,5],[-6,4],[0,6],[6,4],[15,5]],X.lg(-15,0,15,0,['#1a5a70','#bff8ff','#1a5a70']));X.poly([[0,-10],[-4,2],[4,2]],X.lg(0,-10,0,2,['#e8fbff','#5ac8e0']));X.poly([[-15,5],[-12,0],[-9,4]],'#ff4f9a');X.poly([[15,5],[12,0],[9,4]],'#ff4f9a');X.ell(0,-2,1.8,3,X.lg(0,-5,0,1,['#ffffff','#2a4a8a']));cc.restore();}
  fx.draw();X.bar('ORE '+g.score,'',A.t-lastK<200&&chain>1?'CHAIN x'+Math.min(4,chain):'');X.ot(''+Math.ceil(time/60),124,5,time<600?'#ff4f6d':'#fff3d6',1,'r');X.meter(130,6,84,6,time/5400,time<600?'#ff4f6d':'#3ddc84');for(let i=0;i<3;i++)X.heart(W-10-i*11,8,1,i<sh?'#2fd6c3':'rgba(255,255,255,.15)');if(inv>40){cc.globalAlpha=(inv-40)/40;X.rrs(1.5,1.5,W-3,H-3,6,'#ff3040',4);cc.globalAlpha=1;}};
 return g;}});

/* ---- RAIL BLASTER 3D ---- */
A.add({id:'rail',name:'RAIL BLASTER 3D',cat:'RETRO 3D',hd:1,mouse:1,how:'AIM WITH MOUSE OR ARROWS. CLICK TO FIRE. SURVIVE 10 WAVES.',make(){
 const g={over:null,score:0},fx=X.fx();let z=0,cx=0,cy=1.5,en=[],hp=5,wave=0,fl=0,inv=0,left=0,msg=0;const spawn=()=>{wave++;left=4+wave;msg=90;};spawn();
 g.update=()=>{z+=.05;if(fl>0)fl--;if(inv>0)inv--;if(msg)msg--;const k=A.in(0);cx=cl(cx+ax(k)*.09+A.mouse.dx*.025,-4,4);cy=cl(cy-ay(k)*.09-A.mouse.dy*.025,.3,3.2);
  if(left>0&&Math.random()<.03){left--;en.push({x:rnd(8)-4,y:.6,z:z+12+rnd(10),t:0,up:0,cd:90+ri(60),hp:1,mz:0});}
  for(const e of en){e.t++;if(e.mz)e.mz--;e.up=Math.min(1,e.t/25);e.z-=.03;if(--e.cd<=0){e.cd=120;e.mz=6;if(inv===0){hp--;inv=50;S('hit');A.shake=5;if(hp<=0)g.over='RAIL DERAILED  WAVE '+wave;}}if(e.z<z+1)e.hp=0;}
  if(A.fire(10)){fl=4;S('shoot');const best=en.filter(e=>e.hp>0).map(e=>{const sx=e.x/(e.z-z)*8,sy=(e.y+.8*e.up-1.5)/(e.z-z)*8;return{e,d:Math.hypot(sx-cx*8/(e.z-z)*(e.z-z)/8,sy-(cy-1.5))};}).filter(o=>Math.abs(o.e.x-cx)<.9&&Math.abs(o.e.y+.8*o.e.up-cy)<.9).sort((a,b)=>a.e.z-b.e.z)[0];if(best){best.e.hp=0;g.score+=100;S('boom');A.shake=3;const s=A.p3(best.e.x,best.e.y+.8*best.e.up-.2,best.e.z);fx.spark(s[0],s[1],K.o,16,3);fx.ring(s[0],s[1],'#ffcf3f',22,14);A.burst(s[0],s[1],'#ff9838',10,2.5);fx.debris(s[0],s[1],'#8a3a3a',8,2.5);fx.pop(s[0],s[1]-14,'+100',K.y);}}
  en=en.filter(e=>e.hp>0);if(left===0&&!en.length){if(wave>=10){g.over='RAIL CLEARED! WIN';return;}hp=Math.min(5,hp+1);S('win');spawn();}};
 g.draw=()=>{X.cache('rail_sky',()=>{X.sky(['#0a0428','#3a1260','#c8406a','#ffa070'],122);X.stars(50,5,0,0,70,.8);X.glow(250,96,80,'#ff9a60',.4);X.disc(250,96,22,X.rg(250,90,2,250,96,22,['#fff4d0','#ffc070','#ff7a50']));const c=A.c;c.fillStyle='rgba(60,10,50,.5)';for(let i=0;i<5;i++)c.fillRect(226,92+i*4,48,1.4);X.hills(122,40,'#3a1a50',40,.012,9);});X.hills(122,24,'#4a2a5a',z*20,.03,3);X.vg(0,120,W,120,['#3a2c48','#221e2e','#100e16']);A.fog={col:'#5a3a6a',near:14,far:40};A.cam.x=0;A.cam.y=1.6;A.cam.z=z;A.cam.ry=cx*.06;A.cam.rx=(cy-1.5)*.08;
  for(let zz=Math.floor(z)+1;zz<z+35;zz+=2){F([[-.6,0,zz],[.6,0,zz],[.6,0,zz+2],[-.6,0,zz+2]],'#5a4a3a');B3(-.5,0,zz,.12,.12,2,'#c8c8d8');B3(.5,0,zz,.12,.12,2,'#c8c8d8');F([[-5,-.05,zz],[5,-.05,zz],[5,-.05,zz+2],[-5,-.05,zz+2]],(zz/2)%2?'#3a3a44':'#40404c');if(zz%6===1){B3(-4,0,zz,1.2,1.4,1.2,'#5a4a6e');B3(4,0,zz,1.2,1.4,1.2,'#5a4a6e');B3(-4,1.4,zz,1.3,.15,1.3,'#ff9a60');B3(4,1.4,zz,1.3,.15,1.3,'#ff9a60');}}
  en.forEach(e=>{const y0=e.y-.6+.8*e.up;B3(e.x-.22,y0-.95,e.z,.18,.5,.2,'#4a2a30');B3(e.x+.22,y0-.95,e.z,.18,.5,.2,'#4a2a30');B3(e.x,y0-.4,e.z,.8,.8,.6,'#8a3a3a');B3(e.x-.5,y0-.25,e.z,.22,.5,.3,'#6a2a2a');B3(e.x+.5,y0-.25,e.z,.22,.5,.3,'#6a2a2a');B3(e.x,y0+.4,e.z,.5,.4,.5,'#ff4f6d');B3(e.x,y0+.7,e.z,.06,.3,.06,'#c8c8d8');B3(e.x,y0+.1,e.z-.35,.15,.15,.4,K.k);});A.flush();A.fog=null;
  en.forEach(e=>{const y0=e.y-.6+.8*e.up,s=A.p3(e.x,y0+.6,e.z-.3);if(s[2]>.1){X.glow(s[0],s[1],5,'#ff3040',.6);const t=A.p3(e.x,y0+.85,e.z);X.glow(t[0],t[1],4,A.t%20<10?'#ff3040':'#ffcf3f',.8);if(e.mz){X.glow(s[0],s[1]+4,14,'#ffe080',.9);X.stroke([[s[0],s[1]+4],[160+(s[0]-160)*.3,236]],'rgba(255,220,120,.7)',1.4);}}});
  const s=A.p3(cx,cy,z+8),r=8+(fl?2:0);X.glow(s[0],s[1],14,'#3ddc84',.15);A.ring(s[0],s[1],r,'#3ddc84');for(let i=0;i<4;i++){const a=i*1.5708+A.t*.03;X.stroke([[s[0]+Math.cos(a)*(r+2),s[1]+Math.sin(a)*(r+2)],[s[0]+Math.cos(a)*(r+7),s[1]+Math.sin(a)*(r+7)]],'#3ddc84',1.4);}X.disc(s[0],s[1],1,'#ffffff');
  {const rc=fl?3:0,gx=226,gy=206+rc;if(fl>1){X.stroke([[gx,gy-4],[s[0],s[1]]],'rgba(255,240,160,.55)',2.5);X.stroke([[gx,gy-4],[s[0],s[1]]],'#ffffff',.8);X.glow(s[0],s[1],10,'#ffe080',.7);}X.poly([[gx-14,H],[gx+22,H],[gx+8,gy],[gx-5,gy]],X.lg(gx-14,0,gx+22,0,['#3a3a4a','#9a9aae','#4a4a5a']));X.block(gx-6,gy-6,13,8,'#6a6a7e',2);X.rr(gx-3,gy-9,6,4,1,'#2a2a34');if(fl){X.glow(gx,gy-8,22,'#ffe080',.8);X.disc(gx,gy-8,4,'#ffffff');}}
  if(fl){A.c.fillStyle='rgba(255,255,200,.08)';A.c.fillRect(0,0,W,H);}if(inv>40){A.c.fillStyle='rgba(255,0,0,.25)';A.c.fillRect(0,0,W,H);}if(hp<=2&&lo())X.vignette(.3+.15*Math.sin(A.t*.15));
  fx.draw();X.bar('WAVE '+wave+'/10','','SCORE '+g.score);for(let i=0;i<5;i++)X.heart(W-10-i*11,8,1,i<hp?'#ff4f6d':'rgba(255,255,255,.15)');if(msg&&msg<80)X.ot('WAVE '+wave,160,90,K.y,3,'c');};
 return g;}});

/* ---- SKEE BALL ---- */
A.add({id:'skee',name:'SKEE BALL',cat:'SPORTS',how:'LEFT/RIGHT AIM. A LOCKS POWER. 9 BALLS. RING SCORES 10 TO 50.',make(){
 const g={over:null,score:0},fx=X.fx(),RC=['#4dabff','#3ddc84','#ffcf3f','#ff9838','#ff4f6d'];let ang=0,pw=0,ph=0,t=0,ball=null,n=0,msg='',mt=0,lit=-1,litT=0;
 const pr=(x,z,h)=>{const s=1/(1+z*.15);return[160+x*30*s,225-(1-s)*190-(h||0)*20*s,s];};
 g.update=()=>{t++;if(mt>0)mt--;if(litT)litT--;if(ball){ball.z+=ball.v;ball.x+=ball.vx;ball.v*=.99;ball.sp+=ball.v;if(ball.z>16){ball.z=16;ball.air=true;}if(ball.air){ball.vy=(ball.vy||ball.v*3)-.5;ball.h=(ball.h||0)+ball.vy;if(ball.h<0){const d=Math.hypot(ball.x,ball.h0-8);const p=d<1.2?50:d<2.4?40:d<3.6?30:d<4.8?20:10;g.score+=p;msg='+'+p;mt=50;lit=[10,20,30,40,50].indexOf(p);litT=40;S(p>=40?'score':'hit');const c=pr(0,16,4);fx.spark(c[0],c[1]-(5-lit)*6,RC[lit],p>=40?18:8,2.5);fx.ring(c[0],c[1]-(5-lit)*6,RC[lit],20+(5-lit)*10,16);if(p>=40){A.shake=p===50?6:3;A.burst(c[0],c[1]-6,RC[lit],14,2.4);}if(p===50)fx.flash('#ffffff',6);ball=null;n++;ph=0;t=0;if(n>=9)g.over=g.score+' POINTS';}}return;}
  const h=A.hit(0),k=A.in(0);if(ph===0){ang=cl(ang+ax(k)*.02,-.3,.3);if(h.a){ph=1;t=0;}}else{pw=.5+.5*Math.sin(t*.08);if(h.a){ball={x:0,z:0,v:.25+pw*.35,vx:Math.sin(ang)*.15,h:0,h0:6+pw*8,sp:0};S('shoot');}}};
 const bg=()=>{X.vg(0,0,W,H,['#1a0a2a','#3a1a3a']);const c=A.c;X.vg(0,150,W,90,['rgba(0,0,0,0)','rgba(0,0,0,.5)']);for(const sx of[-9.5,9.5]){const q=[pr(sx-3.4,0),pr(sx+3.4,0),pr(sx+3.4,16),pr(sx-3.4,16)];X.poly(q.map(v=>[v[0],v[1]]),'#1e0e1c');const l=[pr(sx-2.8,0),pr(sx+2.8,0),pr(sx+2.8,16),pr(sx-2.8,16)];X.poly(l.map(v=>[v[0],v[1]]),X.lg(0,90,0,240,['#2a1a24','#3e2830']));const h=pr(sx,16,4);X.rr(h[0]-70,h[1]-60,140,70,10,'#241030');}for(let i=0;i<14;i++){X.glow(10+i*24,8,8,['#ff4f6d','#ffcf3f','#2fd6c3'][i%3],.5);X.disc(10+i*24,8,2,'#ffffff');}
  const q=[pr(-3.6,0),pr(3.6,0),pr(3.6,16),pr(-3.6,16)];X.poly(q.map(v=>[v[0],v[1]]),'#5a3a1a');const ln=[pr(-3,0),pr(3,0),pr(3,16),pr(-3,16)];X.poly(ln.map(v=>[v[0],v[1]]),X.lg(0,ln[2][1],0,ln[0][1],['#c8904a','#f0c070']));c.strokeStyle='rgba(120,70,20,.3)';c.lineWidth=1;for(let i=-2;i<=2;i++){const a=pr(i,0),b=pr(i,16);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();}
  const cc=pr(0,16,4);X.shadow(cc[0],cc[1]+12,90,8,.5);X.rr(cc[0]-84,cc[1]-74,168,88,12,X.lg(cc[0]-84,0,cc[0]+84,0,['#7a4a1a','#e8b050','#7a4a1a']));X.rr(cc[0]-80,cc[1]-70,160,80,10,X.lg(0,cc[1]-70,0,cc[1]+10,['#4a2a5a','#2a1438']));X.vignette(.45);};
 g.draw=()=>{X.cache('skee_bg',bg);const c=A.c,cc=pr(0,16,4);
  [[5,10],[4,20],[3,30],[2,40],[1,50]].forEach((rg,i)=>{const on=litT&&lit===i&&A.t%8<5,col=RC[i];X.ell(cc[0],cc[1]-rg[0]*6,rg[0]*14+1.5,rg[0]*8+1.5,'#1a0a1a');X.ell(cc[0],cc[1]-rg[0]*6,rg[0]*14,rg[0]*8,X.lg(0,cc[1]-rg[0]*14,0,cc[1],[on?'#ffffff':X.lt(col,1.3),col]));X.ell(cc[0],cc[1]-rg[0]*6+rg[0]*2,rg[0]*11,rg[0]*5.5,'rgba(0,0,0,.35)');X.ot(rg[1],cc[0],rg[0]>1?cc[1]-rg[0]*14+3:cc[1]-9,on?'#ffffff':'#fff3d6',1,'c');});
  for(const sd of[-1,1])for(let i=0;i<12;i++){const f=i/12,v=pr(sd*3.3,f*16),on=((i-(A.t>>2))%12+12)%12<3;X.disc(v[0],v[1],1.6*v[2]+.6,on?'#ffe080':'#7a4a2a');if(on&&lo())X.glow(v[0],v[1],7*v[2]+2,litT?RC[Math.max(0,lit)]:'#ffcf3f',.4);}
  for(let i=0;i<12;i++){const x=cc[0]-74+i*13.4,on=(i+(A.t>>3))%3===0;X.disc(x,cc[1]-71,1.8,on?'#ffffff':'#8a6a3a');if(on&&lo())X.glow(x,cc[1]-71,6,'#ffcf3f',.5);}
  if(ball){const v=pr(ball.x,ball.z,ball.h),sh=pr(ball.x,Math.min(ball.z,16),0);X.shadow(sh[0],sh[1],9*sh[2],3*sh[2],.3);(ball.tr=ball.tr||[]).unshift([v[0],v[1],v[2]]);if(ball.tr.length>7)ball.tr.pop();ball.tr.forEach((p,i)=>{if(i){c.globalAlpha=.25*(1-i/7);X.disc(p[0],p[1],9*p[2],'#ffe8c8');}});c.globalAlpha=1;X.orb(v[0],v[1],9*v[2]+1,'#e8d0b0');c.save();c.translate(v[0],v[1]);c.rotate(-ball.sp*1.4);c.strokeStyle='rgba(120,70,30,.6)';c.lineWidth=1;c.beginPath();c.arc(0,0,(9*v[2]+1)*.6,0,2.4);c.stroke();c.restore();}
  else{const a=pr(0,0),b=pr(Math.sin(ang)*8,10);c.globalAlpha=.8;for(let i=1;i<8;i++){const f=i/8;X.disc(a[0]+(b[0]-a[0])*f,a[1]-6+(b[1]-a[1]+6)*f,1.6-f,'#ffcf3f');}c.globalAlpha=1;X.shadow(a[0],a[1]+3,10,3,.35);X.orb(a[0],a[1]-6,10,'#e8d0b0');if(ph===1){X.panel(5,57,16,106,'#ffffff');X.rr(8,60,10,100,4,'rgba(0,0,0,.4)');X.rr(9,158-pw*96,8,pw*96,3,X.lg(0,158,0,62,['#3ddc84','#ffcf3f','#ff4f6d']));}}
  fx.draw();X.bar('SCORE '+g.score,'BALL '+Math.min(n+1,9)+'/9');if(mt>0)X.ot(msg,160,40,K.y,3,'c');};
 return g;}});

/* ---- SUSHI STACK ---- */
A.add({id:'sushi',name:'SUSHI STACK',cat:'PUZZLE',tags:'sushi catch stack balance chef',story:'FRIDAY NIGHT AT THE KAITEN BAR. THE CHEF THROWS, YOU CATCH AND SERVE.',how:'MOVE THE TRAY. CATCH SUSHI, DODGE WASABI, DON\'T SWAY. B SERVES THE STACK. 5 MISSES.',make(){
 /* the chef tosses each piece in an arc aimed at a spot on the counter (a ring marks it). Catches stack on the tray.
    Moving fast makes a tall stack sway; too much sway topples the top half. B serves the stack: points grow with the
    square of its height, plus a bonus when it holds what the customer ordered. */
 const g={over:null,score:0},fx=X.fx(),TY=206,GR=.11,KINDS=['s','m','r','t'],NM={s:'SALMON',m:'MAKI',r:'TUNA',t:'TAMAGO'};
 let px=160,pv=0,items=[],stack=[],miss=0,t=0,sway=0,sv=0,chef={x:160,arm:0},next=60,cust=null,custT=60,belt=0,serveT=0,fall=[],combo=0;
 const top=()=>TY-5-stack.length*6;
 const throwIt=()=>{const r=Math.random(),k=r<Math.min(.28,.12+t/9000)?'w':r>.95?'g':KINDS[ri(4)],sp=Math.min(130,16+t/22),tx=cl(px+rnd(sp*2)-sp,30,290),x0=chef.x+(Math.random()<.5?-10:10),y0=96,vy=-2.6-rnd(1.4),T=(-vy+Math.sqrt(vy*vy+2*GR*(TY-10-y0)))/GR;
  items.push({x:x0,y:y0,vx:(tx-x0)/T,vy,k,tx,r:rnd(6),vr:rnd(.2)-.1,T,age:0});chef.arm=12;S('blip');};
 const newCust=()=>{cust={side:Math.random()<.5?0:1,k:KINDS[ri(4)],n:2+ri(2),pat:1100,look:ri(4),happy:0};};
 g.update=()=>{t++;belt+=.4;if(chef.arm)chef.arm--;if(serveT)serveT--;
  const opx=px;px=cl(px+ax(A.in(0))*3.4,26,W-26);pv=px-opx;sv+=(-pv*.018*(1+stack.length*.09)-sway*.06);sv*=.9;sway+=sv;
  if(stack.length>=4&&Math.abs(sway)>1){const n=Math.ceil(stack.length/2);for(let i=0;i<n;i++){const k=stack.pop();fall.push({x:px+sway*stack.length*3,y:top(),vx:Math.sign(sway)*(1+rnd(2)),vy:-1-rnd(2),k,r:0,vr:rnd(.4)-.2,t:60});}sway*=.3;sv=0;miss++;combo=0;S('boom');A.shake=5;fx.pop(px,top()-14,'TOPPLED!','#ff4f6d');if(miss>=5){g.over='THE TOWER TOPPLED';return;}}
  const tgtX=items.length?items[items.length-1].x:160;chef.x+=((next<20?30+((t*7)%260):tgtX)-chef.x)*.03;
  if(--next<=0){throwIt();next=Math.max(22,80-t/60|0)+ri(20);}
  if(cust){if(cust.happy){if(--cust.happy===0){cust=null;custT=120;}}else if(--cust.pat<=0){cust=null;custT=90;}}else if(--custT<=0)newCust();
  if(A.hit(0).b&&stack.length&&!serveT){const n=stack.length,pts=n*n*2;let bonus=0;if(cust&&!cust.happy&&stack.filter(k=>k===cust.k).length>=cust.n){bonus=40+cust.n*15;cust.happy=60;S('win');fx.pop(cust.side?282:38,150,'ORDER UP +'+bonus,'#7dff9a');}
   g.score+=pts+bonus;fx.pop(px,top()-12,'SERVED +'+(pts),'#ffe27a');fx.ring(px,top(),'#ffcf3f',26,14);S('score');serveT=30;fall.push({serve:1,x:px,y:TY-4,n:stack.slice(),t:30,dir:cust&&cust.side===0?-1:1});stack=[];sway=0;sv=0;}
  for(const it of items){it.age++;it.vy+=GR;it.x+=it.vx;it.y+=it.vy;it.r+=it.vr;const tp=top();
   if(it.vy>0&&it.y>tp-6&&it.y<tp+5&&Math.abs(it.x-(px+sway*stack.length*2))<19){it.dead=1;if(it.k==='w'){miss++;combo=0;const lost=Math.min(3,stack.length);for(let i=0;i<lost;i++)fall.push({x:px,y:top(),vx:rnd(3)-1.5,vy:-2-rnd(1),k:stack.pop(),r:0,vr:.2,t:50});S('boom');fx.spark(px,tp,'#7ad04a',14,3);fx.flash('#7ad04a',6);fx.pop(px,tp-16,'WASABI!','#9aff6a');A.shake=5;if(miss>=5){g.over='TOO MUCH WASABI';return;}}
    else{stack.push(it.k==='g'?'g':it.k);combo++;const pts=(it.k==='g'?50:10)+Math.min(30,combo*2);g.score+=pts;sv+=(it.x-px)*.01;S('coin');fx.ring(px,tp,'#ffffff',16,10);fx.spark(px,tp,it.k==='g'?'#ffd040':'#ffe0a0',6,1.8);fx.pop(px,tp-16,'+'+pts,it.k==='g'?'#ffd040':K.y);}}
   else if(it.y>TY+6){it.dead=1;if(it.k!=='w'){miss++;combo=0;S('lose');fx.flash('#ff4f6d',5);fx.debris(it.x,TY+4,'#ffffff',5,1.6);fx.pop(it.x,TY-10,'DROPPED','#ff8a8a');if(miss>=5){g.over='TOO MANY DROPPED';return;}}else fx.spark(it.x,TY+4,'#7ad04a',6,1.4);}}
  items=items.filter(i=>!i.dead);for(const f of fall){f.t--;if(f.serve){f.x+=f.dir*5;}else{f.x+=f.vx;f.y+=f.vy;f.vy+=.2;f.r+=f.vr;}}fall=fall.filter(f=>f.t>0);};
 const piece=(k,x,y,r,s)=>{const c=A.c;c.save();c.translate(x,y);if(r)c.rotate(r);if(s)c.scale(s,s);
  if(k==='w'){X.orb(0,0,5,'#7ad04a');X.poly([[-2,-4],[0,-8],[2,-4]],'#7ad04a');c.fillStyle='rgba(255,255,255,.4)';c.fillRect(-2,-3,2,1);}
  else if(k==='m'){X.rr(-6,-5,12,10,3,'#1a2a1a');X.ell(0,-4,5.5,2.2,'#f4f0e6');X.disc(0,-4,2,'#ff7a5a');X.disc(-1,-4.5,.8,'#7ad04a');c.fillStyle='rgba(255,255,255,.12)';c.fillRect(-5,-2,1,6);}
  else{X.rr(-8,-2,16,6,3,X.lg(0,-2,0,4,['#ffffff','#e8e4d8']));c.fillStyle='rgba(0,0,0,.06)';c.fillRect(-6,0,12,1);const col=k==='s'?'#ff8a5a':k==='r'?'#d8303e':k==='g'?'#ffb0a0':'#ffcf3f';
   X.rr(-8.5,-6,17,5,2.5,X.lg(0,-6,0,-1,[X.lt(col,1.4),col]));c.fillStyle='rgba(255,255,255,.45)';for(let i=-6;i<7;i+=4)c.fillRect(i,-5.5,1.5,4);if(k==='t'){c.fillStyle='#1a2a1a';c.fillRect(-1.5,-6,3,10);}if(k==='g'){c.fillStyle='rgba(255,215,64,.9)';c.fillRect(-7,-6.5,14,1);}}c.restore();};
 const bg=()=>{const cc=A.c;X.vg(0,0,W,H,['#2a1410','#3a1c12','#1a0c08']);X.wood(0,18,W,110,'rgba(120,64,34,.3)',true);for(let x=0;x<W;x+=32){cc.fillStyle='rgba(0,0,0,.22)';cc.fillRect(x,18,2,110);}
  // noren curtain and menu boards
  X.vg(0,0,W,24,['#1a2a5a','#24386a']);for(let i=0;i<W;i+=40){cc.fillStyle='rgba(0,0,0,.35)';cc.fillRect(i,0,1.5,24);}cc.strokeStyle='rgba(255,255,255,.5)';cc.lineWidth=1;for(let i=0;i<W;i+=12){cc.beginPath();cc.arc(i+6,24,6,3.14,0);cc.stroke();}
  for(let i=0;i<4;i++){const mx=14+i*80;X.rr(mx,34,52,26,2,'#e8dcc0');X.rrs(mx+1.5,35.5,49,23,2,'#3a2418',1);X.ell(mx+15,47,8,3.5,['#ff8a5a','#d8303e','#ffcf3f','#ff8a5a'][i]);X.poly([[mx+22,47],[mx+27,43],[mx+27,51]],['#ff8a5a','#d8303e','#ffcf3f','#ff8a5a'][i]);cc.fillStyle='#3a2418';for(let j=0;j<3;j++)cc.fillRect(mx+33,41+j*5,13,1.4);}
  // shelf of bottles behind the chef
  X.vg(0,92,W,5,['#8a5a32','#5a361c']);for(let i=0;i<16;i++){const bx=10+i*20;if(i%4===1)continue;X.rr(bx-3,76,6,16,2,X.lg(bx-3,0,bx+3,0,[['#3a6a4a','#6a3a2a','#2a4a7a'][i%3],'#8ac0a0',['#2a4a34','#3a1a10','#1a2a4a'][i%3]]));cc.fillStyle='#e8e0d0';cc.fillRect(bx-2,82,4,4);}
  // prep counter the chef stands behind, kaiten belt, front counter
  X.vg(0,118,W,12,['#d8b080','#a87a48']);cc.fillStyle='rgba(255,240,210,.35)';cc.fillRect(0,118,W,1.5);X.vg(0,130,W,30,['#5a3018','#3a1e0e']);
  X.vg(0,160,W,12,['#9aa0aa','#5a606a']);cc.fillStyle='rgba(255,255,255,.3)';cc.fillRect(0,160,W,1);X.vg(0,172,W,TY-172,['#3a1e0e','#2a140a']);
  X.wood(0,TY,W,H-TY,'#b47c48');cc.fillStyle='rgba(255,230,190,.35)';cc.fillRect(0,TY,W,2);X.vg(0,TY+2,W,10,['rgba(0,0,0,.25)','rgba(0,0,0,0)']);X.vg(0,228,W,12,['#7a4a24','#4a2a14']);X.vignette(.4);};
 g.draw=()=>{const c=A.c;X.cache('sushi_bg3',bg);
  // chef
  const K2=A.kit;if(K2){c.save();c.beginPath();c.rect(0,0,W,120);c.clip();K2.hero(chef.x,130,{s:1.5,top:'#f4f4f8',bot:'#2a2a3a',hat:'chef',style:0,hair:'#1a1a1a',seed:4,mood:miss>=4?'o':'happy',arm:chef.arm?-2.8:-1.1,d:chef.x<160?1:-1,apron:'#2a3a6a'});c.restore();}
  // conveyor belt plates
  for(let i=0;i<12;i++){const bx=((i*34+belt)%(W+40))-20;X.ell(bx,164,11,3,'#f4f4f8');X.ell(bx,164,8,2,['#d8303e','#3a6aa8','#ffcf3f'][i%3]);if(i%2)piece(KINDS[i%4],bx,163,0,.8);}
  for(const lx of[50,160,270]){const sw=Math.sin(A.t*.03+lx)*.08;c.save();c.translate(lx,0);c.rotate(sw);c.strokeStyle='#2a1010';c.beginPath();c.moveTo(0,0);c.lineTo(0,12);c.stroke();if(lo())X.glow(0,26,46,'#ffb060',.24+.04*Math.sin(A.t*.1+lx));X.ell(0,26,10,13,X.rg(-3,22,1,0,26,14,['#ffb080','#ff5030','#a01818']));c.fillStyle='rgba(0,0,0,.18)';for(let j=-9;j<10;j+=4)c.fillRect(-9,26+j,18,.8);c.fillStyle='#2a1010';c.fillRect(-5,12,10,3);c.fillRect(-5,38,10,3);c.restore();}
  // customer
  if(cust){const cx=cust.side?296:24,L=[['#c84a3a',2],['#3a8ad8',0],['#8a4ad8',4],['#4aa86a',1]][cust.look];if(K2)K2.hero(cx,TY+30,{s:1.3,d:cust.side?-1:1,top:L[0],style:L[1],seed:cust.look*3,mood:cust.happy?'happy':cust.pat<300?'sad':'o',arm:cust.happy?-2.8:-.4});
   if(!cust.happy){const bx=cust.side?248:30;X.rr(bx,124,44,20,4,'#fff3d6');X.poly([[cust.side?bx+36:bx+8,144],[cust.side?bx+40:bx+4,150],[cust.side?bx+30:bx+14,144]],'#fff3d6');for(let i=0;i<cust.n;i++)piece(cust.k,bx+8+i*10,135,0,.62);X.meter(bx+4,140,36,2,cust.pat/1100,cust.pat<300?'#ff4f6d':'#3ddc84');}}
  // landing rings and flying pieces
  for(const it of items){const f=Math.min(1,it.age/it.T);c.globalAlpha=.25+f*.5;c.strokeStyle=it.k==='w'?'#9aff6a':'#ffffff';c.lineWidth=1;c.beginPath();c.ellipse(it.tx,TY+2,4+6*(1-f),1.6+2*(1-f),0,0,6.283);c.stroke();c.globalAlpha=1;}
  items.forEach(i=>{if(i.k==='w'&&lo())X.glow(i.x,i.y,14,'#7ad04a',.35);if(i.k==='g'&&lo())X.glow(i.x,i.y,14,'#ffd040',.5);piece(i.k,i.x,i.y,i.r,1.4);});
  for(const f of fall){c.globalAlpha=Math.min(1,f.t/15);if(f.serve){for(let i=0;i<f.n.length&&i<8;i++)piece(f.n[i],f.x,f.y-6-i*6,0,1.1);}else piece(f.k,f.x,f.y,f.r,1.2);}c.globalAlpha=1;
  // tray and stack
  c.save();c.translate(px,TY-1);X.shadow(0,5,27,3.5,.35);X.rr(-26,-2,52,6,2,X.lg(0,-2,0,4,['#3a2a20','#1a120c']));X.rr(-24,-3,48,3,1.5,'#c83a2a');c.fillStyle='rgba(255,255,255,.25)';c.fillRect(-22,-3,44,.8);
  for(let i=0;i<stack.length;i++){const off=sway*i*2;piece(stack[i],off,-8-i*6,sway*.06*i,1.25);}c.restore();
  if(stack.length>=4){const d=Math.min(1,Math.abs(sway));X.meter(px-16,top()-26,32,4,d,d>.7?'#ff4f6d':d>.4?'#ffcf3f':'#3ddc84');}
  fx.draw();X.bar('SCORE '+g.score,'','STACK '+stack.length+(stack.length>1?'  B SERVES':''));for(let i=0;i<5;i++)X.heart(W-10-i*11,8,1,i<5-miss?'#ff4f6d':'rgba(255,255,255,.15)');};
 return g;}});
})();
