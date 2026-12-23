/* PIXEL ARCADE · The Grand Tour and its secret cabinet, NIGHT MAIL.
   The Grand Tour is the passport's light campaign: one stamp in each of the ten regions (any game of that category).
   Finishing it unlocks NIGHT MAIL, a cabinet that is not on any shelf: fly the night mail plane over all ten regions,
   drop parcels on the houses whose mail flag is up, catch loose letters, dodge storm clouds and geese.
   The game is not registered with A.add, so search, shelves and counts never show it; it opens from the passport,
   the hub card or the #nightmail address, and only once the tour is done (localStorage 'pxd_secret' = {nightmail: time}).
   Exposes A.grandTour() and A.secretGame. */
(function(){
'use strict';
const A=window.A;if(!A||!A.games||!A.gx)return;
const {W,H,K}=A,T=A.text,S=A.sfx,X=new Proxy({},{get:(_,k)=>A.gx[k]});
const rd=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?v:d;}catch(e){return d;}};
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};

/* ------------------------------------------------------------------ the tour */
const CATS=['SPORTS','CLASSICS','VERSUS','RETRO 3D','BOARD','PUZZLE','ACTION','CARDS','SIM','PARTY'];
A.grandTour=()=>{const pp=rd('pxd_passport',{}),meta=rd('pxd_medal_meta',{}),med=rd('pxd_medals',{});
 const has=id=>id in pp||(meta[id]&&meta[id].r)||med[id];
 const legs=CATS.map(c=>{const list=A.games.filter(g=>g.cat===c),got=list.find(g=>has(g.id));
  // a suggestion for an open leg: a quick cabinet game of that category
  const pick=got||list.find(g=>!g.href&&!g.vs&&!g.typing)||list[0];return{c,done:!!got,game:pick};});
 const n=legs.filter(l=>l.done).length,open=n===legs.length||!!rd('pxd_secret',{}).nightmail;
 if(n===legs.length&&!rd('pxd_secret',{}).nightmail){const s=rd('pxd_secret',{});s.nightmail=Date.now();wr('pxd_secret',s);}
 return{legs,n,total:legs.length,open};};

/* ------------------------------------------------------------------ NIGHT MAIL */
// ten stretches of country, one per region, each with its own sky tint and skyline
const ZONES=[['STADIUM COAST','#1f9d55',0],['OLD TOWN','#d9480f',1],['THE DUEL ISLES','#c2255c',2],['POLYGON HEIGHTS','#1971c2',3],['TABLETOP PLAINS','#7048e8',4],
 ['BRAINPINE HILLS','#e8a400',5],['BLAST CANYON','#e03131',6],['SHUFFLE BAY','#0c8599',7],['TINKER VALLEY','#5c940d',8],['CONFETTI QUAY','#d6336c',9]];
const ZL=1400,GROUND=206;
const mix=(a,b,t)=>{const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),x=p(a),y=p(b);return'#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');};
const hsh=n=>{n=Math.imul(n^61,2654435761);n^=n>>>15;return(n>>>0)/4294967296;};

const game={id:'nightmail',name:'NIGHT MAIL',cat:'ACTION',time:150,secret:1,story:'THE LAST PLANE OUT OF THE POST OFFICE. TEN REGIONS, ONE NIGHT, A BAG FULL OF PARCELS.',
 how:'UP/DOWN FLY. A DROPS A PARCEL ON A HOUSE WITH ITS FLAG UP. FLY LOW OVER A POST OFFICE TO REFILL. DODGE STORMS AND GEESE.',
 tags:'secret plane mail delivery night flight',make(){
 const g={over:null,score:0},fx=X.fx();
 let x=0,spd=1.7,py=110,vy=0,tilt=0,lives=3,inv=0,bag=8,del=0,combo=0,comboT=0,prop=0,zoneShown=-1,zoneT=0,emptyT=-99;
 const houses=[],parcels=[],letters=[],storms=[],geese=[],posts=[],trail=[];
 let nextH=180,nextL=260,nextS=700,nextG=1100;
 // post offices at the start of every region
 for(let z=0;z<40;z++)posts.push({x:z*ZL+120,used:false});
 const zoneAt=wx=>ZONES[Math.floor(Math.max(0,wx)/ZL)%ZONES.length];
 g._s=()=>({x,py,lives,bag,del,score:g.score,houses:houses.length,parcels:parcels.length});
 g.update=()=>{
  const h=A.in(0)||{},t=A.hit(0)||{};prop+=.9;if(inv>0)inv--;if(comboT>0&&--comboT===0)combo=0;
  spd=Math.min(3.1,1.7+x/9000);x+=spd;
  // flight: hold up or down, gentle drift back to level
  const acc=h.u?-.32:h.d?.32:0;vy=(vy+acc)*.9;py=Math.max(30,Math.min(GROUND-28,py+vy));tilt+=(vy*.09-tilt)*.2;
  if(A.t%3===0)trail.push({x:x+20,y:py+1,t:26});for(const s of trail)s.t--;while(trail.length&&trail[0].t<=0)trail.shift();
  // spawn houses (most want mail), loose letters, storm clouds, goose flocks
  while(nextH<x+W+80){houses.push({x:nextH,w:26+Math.floor(hsh(nextH)*14),h:16+Math.floor(hsh(nextH+7)*12),want:hsh(nextH+3)<.72,got:0,z:zoneAt(nextH)});nextH+=58+hsh(nextH+1)*70;}
  while(nextL<x+W+60){letters.push({x:nextL,y:50+hsh(nextL)*100,ph:hsh(nextL+2)*6,got:false});nextL+=150+hsh(nextL+5)*170;}
  while(nextS<x+W+80){storms.push({x:nextS,y:40+hsh(nextS)*90,r:16+hsh(nextS+9)*8,zap:0});nextS+=Math.max(260,560-x/60)+hsh(nextS+3)*300;}
  while(nextG<x+W+80){const gy=50+hsh(nextG)*110;for(let k=0;k<3+Math.floor(hsh(nextG+4)*3);k++)geese.push({x:nextG+k*14,y:gy+(k%2)*8+k*2,ph:k});nextG+=Math.max(420,900-x/40)+hsh(nextG+8)*500;}
  // drop a parcel
  if(t.a){if(bag>0){bag--;parcels.push({x:x+40,y:py+8,vx:spd*.85,vy:vy*.5,r:0});S('blip');}else if(A.t-emptyT>45){emptyT=A.t;S('hit');fx.pop(60,py-14,'BAG EMPTY','#ff8a8a');}}
  for(const p of parcels){p.vy+=.16;p.x+=p.vx;p.y+=p.vy;p.r+=.12;p.vx*=.995;
   const hs=houses.find(q=>p.x>q.x-2&&p.x<q.x+q.w+2&&p.y>GROUND-q.h-6);
   if(hs){p.dead=1;if(hs.want&&!hs.got){hs.got=1;del++;combo++;comboT=240;const pts=100+Math.min(5,combo-1)*25;g.score+=pts;S('coin');fx.spark(hs.x+hs.w/2-x,GROUND-hs.h-4,'#ffcf3f',14,2.4);fx.ring(hs.x+hs.w/2-x,GROUND-hs.h-4,'#fff3c0',22);fx.pop(hs.x+hs.w/2-x,GROUND-hs.h-16,combo>1?'+'+pts+' x'+combo:'+'+pts,'#ffcf3f');}
    else{S('hit');fx.debris(p.x-x,p.y,'#c8a070',5,1.2);combo=0;}}
   else if(p.y>GROUND){p.dead=1;fx.debris(p.x-x,GROUND,'#c8a070',4,1);combo=0;}}
  for(let i=parcels.length-1;i>=0;i--)if(parcels[i].dead)parcels.splice(i,1);
  // post office refill: fly low and close
  for(const po of posts)if(!po.used&&Math.abs(po.x+14-(x+40))<26&&py>GROUND-80){po.used=true;const add=8-bag;bag=8;if(add){S('score');fx.pop(40,py-16,'BAG REFILLED','#7dffb0');fx.ring(40,py,'#7dffb0',26);}}
  const sx=40,sy=py;
  for(const l of letters)if(!l.got){const ly=l.y+Math.sin(A.t*.06+l.ph)*6;if(Math.abs(l.x-(x+sx))<11&&Math.abs(ly-sy)<10){l.got=true;g.score+=25;S('blip');fx.spark(sx,ly,'#ffffff',8,1.8);fx.pop(sx+10,ly-10,'+25','#ffffff');}}
  const hurt=(why)=>{if(inv)return;lives--;inv=110;combo=0;A.shake=7;S('lose');fx.flash('#ff4f6d',10);fx.debris(sx,sy,'#ff6a3a',10,2.4);fx.pop(sx+20,sy-14,why,'#ff8a8a');if(lives<=0)g.over='MAIL CRASHED · '+del+' DELIVERED';};
  for(const s of storms){s.zap=Math.max(0,s.zap-1);if(Math.random()<.006)s.zap=10;const dx=s.x-(x+sx),dy=s.y-sy;if(dx*dx+dy*dy<(s.r+6)*(s.r+6))hurt('STORM!');}
  for(const q of geese){q.x-=.6;if(Math.abs(q.x-(x+sx))<9&&Math.abs(q.y+Math.sin(A.t*.2+q.ph)*2-sy)<7)hurt('GEESE!');}
  // tidy what scrolled away
  const gone=a=>{for(let i=a.length-1;i>=0;i--)if(a[i].x+(a[i].w||30)<x-40)a.splice(i,1);};[houses,letters,storms,geese].forEach(gone);
  const zi=Math.floor(x/ZL);if(zi!==zoneShown){zoneShown=zi;zoneT=150;if(zi>0){g.score+=200;S('score');}}if(zoneT>0)zoneT--;
 };
 g.timeUp=()=>{g.over='LAST POST · '+del+' DELIVERED';};

 // ---------- art ----------
 const skyline=(c,kind,wx,base,col,scale)=>{// one silhouette element per 90px of world, drawn in screen space
  const off=wx*scale,first=Math.floor(off/90)-1;
  for(let i=first;i<first+6;i++){const sx=i*90-off,r=hsh(i*31+kind*977);c.fillStyle=col;
   if(kind===0){X.ell(sx+45,base,40,14+r*6,col);c.fillRect(sx+12,base-8,66,8);for(let k=0;k<4;k++)c.fillRect(sx+14+k*20,base-30-r*6,2,24);}
   else if(kind===1){const w=22+r*14,hh=26+r*20;c.fillRect(sx+10,base-hh,w,hh);X.poly([[sx+8,base-hh],[sx+10+w/2,base-hh-12],[sx+12+w,base-hh]],col);c.fillRect(sx+40,base-hh*.7,18,hh*.7);X.poly([[sx+38,base-hh*.7],[sx+49,base-hh*.7-9],[sx+60,base-hh*.7]],col);if(r>.6)c.fillRect(sx+66,base-hh-18,5,hh+18);}
   else if(kind===2){X.ell(sx+45,base,34+r*10,12+r*10,col);c.fillRect(sx+38,base-30-r*10,2,20);X.ell(sx+39,base-32-r*10,10,4,col);}
   else if(kind===3){for(let k=0;k<3;k++){const hh=30+hsh(i*7+k)*50;c.fillRect(sx+8+k*26,base-hh,20,hh);X.poly([[sx+8+k*26,base-hh],[sx+18+k*26,base-hh-10],[sx+28+k*26,base-hh]],col);}}
   else if(kind===4){c.fillRect(sx,base-4,90,4);if(r>.4){c.fillRect(sx+20,base-22,26,22);X.poly([[sx+16,base-22],[sx+33,base-36],[sx+50,base-22]],col);X.ell(sx+66,base-14,6,14,col);}}
   else if(kind===5){for(let k=0;k<4;k++){const tx=sx+10+k*22,th=26+hsh(i*5+k)*22;X.poly([[tx-9,base],[tx,base-th],[tx+9,base]],col);}}
   else if(kind===6){const hh=24+r*34;X.poly([[sx-4,base],[sx+8,base-hh],[sx+56,base-hh],[sx+70,base]],col);if(r>.5)c.fillRect(sx+74,base-hh*.6,8,hh*.6);}
   else if(kind===7){c.fillRect(sx,base-2,90,2);X.poly([[sx+20,base-4],[sx+60,base-4],[sx+54,base+2],[sx+26,base+2]],col);c.fillRect(sx+38,base-28,2,24);X.poly([[sx+40,base-27],[sx+58,base-8],[sx+40,base-8]],col);}
   else if(kind===8){c.fillRect(sx+30,base-30,6,30);const a=A.t*.03+i;c.save();c.translate(sx+33,base-30);for(let k=0;k<4;k++){c.rotate(1.5708);c.fillRect(-1.5,0,3,22);}c.restore();X.hills(base,6,col,off*1.0+i,.05,i);}
   else{c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(sx+45,base-30,26,0,6.283);c.stroke();for(let k=0;k<8;k++){const a=k*.785+A.t*.01;c.beginPath();c.moveTo(sx+45,base-30);c.lineTo(sx+45+Math.cos(a)*26,base-30+Math.sin(a)*26);c.stroke();}c.fillRect(sx+42,base-30,6,30);}}};
 const plane=(c,px,py)=>{c.save();c.translate(px,py);c.rotate(tilt);if(inv&&(inv>>2)%2){c.globalAlpha=.45;}
  // lower wing, fuselage, upper wing, tail, pilot, propeller blur, lights
  c.fillStyle='#7a1c1c';c.fillRect(-10,3,22,3);
  X.poly([[-18,-3],[10,-5],[16,-2],[16,4],[10,6],[-18,2]],X.lg(0,-5,0,6,['#ff6a4a','#d42a2a','#8a1414']));
  X.poly([[-18,-3],[-24,-11],[-20,-11],[-13,-3]],'#c42424');c.fillStyle='#f4e6c8';c.fillRect(-16,-1,6,2);
  c.fillStyle='#e04a3a';c.fillRect(-8,-12,24,3);c.fillStyle='#5a1010';c.fillRect(-4,-9,1.2,6);c.fillRect(10,-9,1.2,6);
  X.disc(2,-7,3.2,'#3a2a20');c.fillStyle='#ffd8a0';c.fillRect(3,-8,2,2);c.fillStyle='#6a4a2a';c.fillRect(-1,-10,6,1.6);// pilot and goggles
  c.fillStyle='rgba(255,255,255,.18)';const pb=Math.abs(Math.sin(prop))*8+2;X.ell(18,0,2,pb,'rgba(230,230,240,.35)');c.fillStyle='#d8d8e0';c.fillRect(16,-1.5,3,3);
  X.glow(-24,-11,6,'#ff3030',.9);X.glow(12,-12,6,'#3dff6a',.7);X.disc(-24,-11,1,'#ff6060');
  // mail bag
  X.rr(-6,5,9,6,2,'#8a6a3a');c.fillStyle='#ffcf3f';c.fillRect(-3,7,3,1.4);c.restore();};
 const house=(c,q,sx)=>{const top=GROUND-q.h,zc=q.z[1];
  c.fillStyle=mix('#2a2436',zc,.12);c.fillRect(sx,top,q.w,q.h);X.poly([[sx-3,top],[sx+q.w/2,top-10],[sx+q.w+3,top]],mix('#3a2430',zc,.25));
  c.fillStyle='#1a1420';c.fillRect(sx+q.w-8,top-12,4,8);// chimney
  const lit=q.want&&!q.got;c.fillStyle=lit?'#ffd86a':'#ffb84a';c.fillRect(sx+4,top+5,5,5);c.fillRect(sx+q.w-10,top+5,5,5);if(lit||q.got)X.glow(sx+q.w/2,top+8,16,'#ffc860',.22);
  c.fillStyle='#3a2a20';c.fillRect(sx+q.w/2-2,GROUND-8,4,8);
  // mailbox on a post, flag up when it wants mail
  const mx=sx+q.w+5;c.fillStyle='#5a4a3a';c.fillRect(mx,GROUND-11,1.5,11);X.rr(mx-3,GROUND-15,8,5,2,q.got?'#3a8a5a':'#2a5aa0');
  if(q.want&&!q.got){c.fillStyle='#ff3b30';c.fillRect(mx+4,GROUND-21,1.2,7);c.fillRect(mx+5,GROUND-21,4,3);const b=.5+.5*Math.sin(A.t*.15+q.x);X.glow(mx+6,GROUND-19,8,'#ff3b30',.25+.3*b);}
  if(q.got){c.fillStyle='#ffcf3f';c.fillRect(mx-1,GROUND-17,4,3);}};
 g.draw=()=>{const c=A.c,z=zoneAt(x+40),zi=Math.floor((x+40)/ZL),zn=ZONES[(zi+1)%ZONES.length],f=Math.max(0,((x+40)%ZL-ZL+260)/260),tint=f>0?mix(z[1],zn[1],f):z[1];
  // night sky tinted by the region, moon, stars
  c.fillStyle=X.lg(0,0,0,GROUND,[mix('#070816',tint,.12),mix('#121436',tint,.22),mix('#2a2050',tint,.35)]);c.fillRect(0,0,W,GROUND);
  X.stars(70,7,x*.02,0,GROUND-60,.9);X.glow(262,40,46,'#fff4d0',.18);X.disc(262,40,13,'#fff6dc');X.disc(267,36,11,mix('#121436',tint,.22));
  X.hills(GROUND-36,18,mix('#0e0c22',tint,.16),x*.12,.012,3);
  const kind=z[2],k2=zn[2];c.save();if(f>0){c.globalAlpha=1-f;}skyline(c,kind,x,GROUND-14,mix('#100c20',tint,.28),.35);c.restore();if(f>0){c.save();c.globalAlpha=f;skyline(c,k2,x,GROUND-14,mix('#100c20',zn[1],.28),.35);c.restore();}
  // ground and road
  c.fillStyle=X.lg(0,GROUND,0,H,[mix('#1a1426',tint,.2),'#0a0810']);c.fillRect(0,GROUND,W,H-GROUND);c.fillStyle='rgba(255,220,150,.25)';for(let k=0;k<12;k++){const lx=((k*40-x)%480+480)%480-40;c.fillRect(lx,GROUND+12,16,1.5);}
  // post offices
  for(const po of posts){const sx=po.x-x+40-40;if(sx<-60||sx>W+20)continue;c.fillStyle='#2a3a5a';c.fillRect(sx,GROUND-44,30,44);X.poly([[sx-4,GROUND-44],[sx+15,GROUND-56],[sx+34,GROUND-44]],'#1a2a48');c.fillStyle=po.used?'#5a6a8a':'#ffd86a';c.fillRect(sx+5,GROUND-36,20,6);T('POST',sx+15,GROUND-35,po.used?'#2a3a5a':'#2a1a08',1,'c');c.fillStyle='#e8c060';c.fillRect(sx+13,GROUND-16,5,16);if(!po.used){X.glow(sx+15,GROUND-34,24,'#ffd86a',.3);const b=(A.t>>4)%2;if(b){c.fillStyle='#7dffb0';X.poly([[sx+15,GROUND-66],[sx+10,GROUND-74],[sx+20,GROUND-74]],'#7dffb0');}}}
  for(const q of houses){const sx=q.x-x;if(sx>-50&&sx<W+20)house(c,q,sx);}
  // letters, storms, geese, parcels
  for(const l of letters)if(!l.got){const sx=l.x-x+40-40,ly=l.y+Math.sin(A.t*.06+l.ph)*6;if(sx<-10||sx>W+10)continue;c.save();c.translate(sx,ly);c.rotate(Math.sin(A.t*.05+l.ph)*.3);X.glow(0,0,10,'#ffffff',.2);c.fillStyle='#f4ecd8';c.fillRect(-5,-3.5,10,7);c.strokeStyle='#b8a080';c.lineWidth=.8;c.beginPath();c.moveTo(-5,-3.5);c.lineTo(0,.5);c.lineTo(5,-3.5);c.stroke();c.fillStyle='#ff4f6d';c.fillRect(2,-3,2,2);c.restore();}
  for(const s of storms){const sx=s.x-x;if(sx<-40||sx>W+40)continue;for(let k=0;k<5;k++)X.disc(sx+Math.cos(k*1.3)*s.r*.6,s.y+Math.sin(k*2.1)*s.r*.3,s.r*.55,k%2?'#2a2a40':'#34344c');X.disc(sx,s.y-s.r*.2,s.r*.6,'#3e3e58');
   if(s.zap){c.strokeStyle='#e8f0ff';c.lineWidth=1.6;c.beginPath();c.moveTo(sx,s.y+s.r*.4);c.lineTo(sx-4,s.y+s.r*.9);c.lineTo(sx+3,s.y+s.r*1.2);c.lineTo(sx-2,s.y+s.r*1.8);c.stroke();X.glow(sx,s.y,s.r*2,'#c8d8ff',.35);}else{c.fillStyle='rgba(160,170,255,.25)';for(let k=0;k<3;k++)c.fillRect(sx-8+k*7,s.y+s.r*.5+((A.t+k*5)%10),1,4);}}
  for(const q of geese){const sx=q.x-x,gy=q.y+Math.sin(A.t*.2+q.ph)*2;if(sx<-10||sx>W+10)continue;const wf=Math.sin(A.t*.4+q.ph)*3;c.fillStyle='#d8d0c0';X.ell(sx,gy,4,1.8,'#c8c0b0');c.fillStyle='#1a1a1a';c.fillRect(sx-7,gy-1,3,1.2);c.strokeStyle='#a8a090';c.lineWidth=1.2;c.beginPath();c.moveTo(sx-1,gy);c.lineTo(sx+1,gy-wf);c.lineTo(sx+4,gy);c.stroke();}
  for(const p of parcels){c.save();c.translate(p.x-x+40-40,p.y);c.rotate(p.r);c.fillStyle='#c8945a';c.fillRect(-3,-3,6,6);c.fillStyle='#7a4a20';c.fillRect(-3,-.5,6,1);c.fillRect(-.5,-3,1,6);c.restore();}
  for(const s of trail){c.fillStyle='rgba(220,220,240,'+(s.t/26*.25).toFixed(3)+')';X.disc(s.x-x,s.y,1.5+(26-s.t)*.12,'rgba(220,220,240,'+(s.t/26*.22).toFixed(3)+')');}
  plane(c,40,py);
  fx.draw();X.vignette(.4);
  X.bar('NIGHT MAIL','SCORE '+g.score,'',K.w,K.y);
  X.panel(6,218,96,18,'#ffcf3f');T('BAG '+bag+'/8',54,223,bag?'#fff3d6':'#ff8a8a',1,'c');
  X.panel(108,218,104,18,'#7dffb0');T('DELIVERED '+del,160,223,'#fff3d6',1,'c');
  X.panel(218,218,96,18,'#ff4f6d');for(let k=0;k<3;k++){const on=k<lives;X.disc(246+k*14,227,4,on?'#ff4f6d':'#3a2a30');}
  if(combo>1)T('COMBO x'+combo,160,24,'#ffcf3f',1,'c');
  if(zoneT>0){const a=Math.min(1,zoneT/30);c.globalAlpha=a;X.ot(z[0],160,60,z[1]==='#e8a400'?'#ffd84a':'#ffffff',2,'c');T('REGION '+(zi%10+1)+' OF 10',160,80,'#c8c0d8',1,'c');c.globalAlpha=1;}};
 return g;}};
A.secretGame=game;

/* ------------------------------------------------------------------ opening it */
A.openSecret=()=>{const t=A.grandTour();if(!t.open)return false;A.open(game);return true;};
function fromHash(){if(location.hash==='#nightmail'){if(!A.openSecret()){try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}}}}
fromHash();addEventListener('hashchange',fromHash);
})();
