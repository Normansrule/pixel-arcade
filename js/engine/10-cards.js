/* PIXEL ARCADE engine · Cabinet UI: HD typography, title, countdown, pause and results cards, clock bar, how-to strip.
   Everything here is drawn at backing resolution over the game picture, in logical 320x240 coordinates.
     title     the game's poster: category, mode, best and time, the name set in big type with a light sweep, its
               story typed out, how to play, mode and CPU difficulty pickers, the controls and a PLAY button
     countdown READY? then GO! before each round (E.cd / E.goT, driven by the loop in 11-loop.js)
     pause     a menu (arrow keys + SPACE, or click) next to the game's name, time left and how to play
     results   the headline slams in, the score counts up, stars and a grade, NEW BEST with confetti, tokens and the
               level bar, REPLAY / POST SCORE / TOP 10 / MENU, and three games to try next
   Side effects (sounds, particles) live in resStep(), called from the fixed-rate step, never from drawing. */
(function(){
'use strict';
const A=window.A,E=A._e,{W,H,K}=A;
E.toastDraw=toastDraw;E.drawTitle=drawTitle;E.clockUI=clockUI;E.howStrip=howStrip;E.pauseCard=pauseCard;E.resultCard=resultCard;
E.cdDraw=cdDraw;E.mkRes=mkRes;E.resStep=resStep;E.again=again;
/* ---------- cabinet UI layer: HD typography, cards, chrome (drawn at backing resolution) ---------- */
const ACC='#ff4d00',CRM='#f4f2ec',FD="'PA Display',Anton,Impact,'Arial Narrow',sans-serif",FM="'PA Mono','JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace",
 FB="'Atkinson Hyperlegible Next','PA Mono','JetBrains Mono',system-ui,sans-serif";
const CAT={CLASSICS:'#ffcf3f',PUZZLE:'#2fd6c3',SPORTS:'#3dff8b',ACTION:'#ff4f6d','RETRO 3D':'#4dabff',VERSUS:'#ff4f9a',BOARD:'#e0b070',SIM:'#9be15d',PARTY:'#ff9838',CARDS:'#e8dcc0'};
const WIN_RE=/WIN|CLEAR|COMPLETE|VICTORY|1ST|SOLVED|PERFECT|CHECKOUT|ACE|DEFENDED|ALIGNED|GALLERY|FLOODED|SUMMIT|FLOW|HOME|CHAMP|ROYAL/;
const isWin=o=>WIN_RE.test(o)&&!/WINS!/.test(o)||/PLAYER 1 WINS/.test(o)&&A.cpu;E.isWin=isWin;
let TOUCH=false;try{TOUCH=matchMedia('(pointer:coarse)').matches;}catch(e){}
E.howEnd=230;E.sT=0;E.pT=0;E.toastT=0;E.hits=[];E.pSel=0;E.rF=0;let LS=null,toastM='';
const cl=t=>t<0?0:t>1?1:t,ease=t=>1-Math.pow(1-cl(t),3),back=t=>{t=cl(t);const s=1.9;return 1+(s+1)*Math.pow(t-1,3)+s*Math.pow(t-1,2);};
const fmtT=f=>{const s=Math.max(0,Math.ceil(f/60));return(s/60|0)+':'+String(s%60).padStart(2,'0');};
const fmtN=n=>typeof n==='number'?n.toLocaleString('en-US'):String(n);
function font(f,z,w){A.c.font=(w?w+' ':'')+z+'px '+(f==='d'?FD:f==='b'?FB:FM);}
function tx(s,x,y,o){const c=A.c;o=o||{};s=String(s);font(o.f,o.z||7,o.w);if(LS===null)LS='letterSpacing' in c;c.textAlign=o.a==='c'?'center':o.a==='r'?'right':'left';c.textBaseline=o.b||'alphabetic';if(o.ls&&LS)c.letterSpacing=o.ls+'px';c.fillStyle=o.c||'#f2f2f2';if(o.mw)c.fillText(s,x,y,o.mw);else c.fillText(s,x,y);if(o.ls&&LS)c.letterSpacing='0px';}
function tw(s,o){o=o||{};font(o.f,o.z||7,o.w);return A.c.measureText(String(s)).width+(o.ls&&LS?o.ls*String(s).length:0);}
function rr(x,y,w,h,r){const c=A.c;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else{c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}}
function frr(x,y,w,h,r,col){rr(x,y,w,h,r);A.c.fillStyle=col;A.c.fill();}
function srr(x,y,w,h,r,col,lw){const c=A.c,l=(lw||1)/(A.scale||2);rr(x+l/2,y+l/2,w-l,h-l,r);c.strokeStyle=col;c.lineWidth=l;c.stroke();}
function hair(x,y,w,col){A.c.fillStyle=col;A.c.fillRect(x,y,w,1/(A.scale||2));}
function wrap(s,maxW,o){const ws=String(s||'').split(/\s+/),L=[''];for(const w of ws){const t=(L[L.length-1]+' '+w).trim();if(tw(t,o)>maxW&&L[L.length-1])L.push(w);else L[L.length-1]=t;}return L.filter(Boolean);}
const hov=(x,y,w,h)=>A.mouse.t>0&&!document.pointerLockElement&&A.mouse.x>=x&&A.mouse.x<=x+w&&A.mouse.y>=y&&A.mouse.y<=y+h;
const moved=()=>A.mouse.dx||A.mouse.dy;
const lin=(x0,y0,x1,y1,st)=>{const g=A.c.createLinearGradient(x0,y0,x1,y1);st.forEach((s,i)=>g.addColorStop(s[0],s[1]));return g;};
const rad=(x,y,r0,r1,st)=>{const g=A.c.createRadialGradient(x,y,r0,x,y,r1);st.forEach(s=>g.addColorStop(s[0],s[1]));return g;};
/* keycap + label chip; returns width */
function kchip(x,y,k,l,o){o=o||{};const kz=5.6,kw=Math.max(11,tw(k,{z:kz,w:700})+7),lw=l?tw(l,{z:6}):0,w=kw+(l?lw+5:0),h=11,on=o.fn&&hov(x-2,y-2,w+4,h+4);
 if(on)frr(x-3,y-2,w+6,h+4,4,'rgba(255,77,0,.14)');
 frr(x,y,kw,h,2.5,o.hot?ACC:'#1b1b1b');frr(x,y+h-1.5,kw,1.5,1,o.hot?'#b33600':'#0c0c0c');srr(x,y,kw,h,2.5,o.hot?ACC:'#3a3a3a');tx(k,x+kw/2,y+h/2+.1,{z:kz,w:700,a:'c',b:'middle',c:o.hot?'#000':'#f2f2f2'});
 if(l)tx(l,x+kw+5,y+h/2+.4,{z:6,b:'middle',c:on?'#fff':o.dim?'#5c5c5c':'#a3a3a3'});if(o.fn)E.hits.push({x:x-3,y:y-2,w:w+6,h:h+4,fn:o.fn,pass:o.pass});return w;}
function krow(items,cx,y,gap){gap=gap||10;const ws=items.map(i=>{const kw=Math.max(11,tw(i.k,{z:5.6,w:700})+7);return kw+(i.l?tw(i.l,{z:6})+5:0);});let x=cx-(ws.reduce((a,b)=>a+b,0)+gap*(items.length-1))/2;items.forEach((i,n)=>{kchip(x,y,i.k,i.l,i);x+=ws[n]+gap;});}
function pill(x,y,s,o){o=o||{};const z=o.z||5.6,w=tw(s,{z,w:700,ls:.6})+10,h=o.h||11;if(o.fill)frr(x,y,w,h,h/2,o.fill);else srr(x,y,w,h,h/2,o.line||'rgba(255,255,255,.22)');tx(s,x+w/2,y+h/2+.4,{z,w:700,ls:.6,a:'c',b:'middle',c:o.c||'#d9d9d9'});return w;}
function star(cx,cy,r,fill,line){const c=A.c;c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr_=i%2?r*.45:r;c.lineTo(cx+Math.cos(a)*rr_,cy+Math.sin(a)*rr_);}c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(line){c.strokeStyle=line;c.lineWidth=.6;c.stroke();}}
/* blurred, darkened copy of the current frame behind menus */
let blurC=null;function veil(k,dark){const c=A.c;if(!c.canvas||!c.drawImage){c.globalAlpha=k*(dark||.6);c.fillStyle='#000';c.fillRect(0,0,W,H);c.globalAlpha=1;return;}
 if(A.gfx!=='off'){try{if(!blurC){blurC=document.createElement('canvas');blurC.width=160;blurC.height=120;}const bx=blurC.getContext('2d');bx.imageSmoothingEnabled=true;bx.imageSmoothingQuality='high';if('filter' in bx){bx.filter='blur(2.5px)';bx.drawImage(c.canvas,-6,-6,172,132);bx.filter='none';}else{bx.drawImage(c.canvas,0,0,40,30);bx.drawImage(blurC,0,0,40,30,0,0,160,120);}c.save();c.imageSmoothingEnabled=true;c.globalAlpha=k;c.drawImage(blurC,0,0,W,H);c.restore();}catch(e){}}
 c.globalAlpha=k*(dark||.6);c.fillStyle='#050505';c.fillRect(0,0,W,H);c.globalAlpha=1;}
function card(x,y,w,h,a){const c=A.c;c.save();if(A.gfx!=='off'){c.shadowColor='rgba(0,0,0,'+(.75*a)+')';c.shadowBlur=34;c.shadowOffsetY=10;}rr(x,y,w,h,7);c.fillStyle=A.gfx!=='off'?lin(0,y,0,y+h,[[0,'rgba(22,21,20,.96)'],[.35,'rgba(12,12,12,.95)'],[1,'rgba(6,6,6,.96)']]):'rgba(10,10,10,.95)';c.fill();c.restore();
 srr(x,y,w,h,7,'rgba(255,255,255,.12)');hair(x+10,y+.6,w-20,'rgba(255,255,255,.16)');A.c.fillStyle=ACC;A.c.fillRect(x+14,y,30,1.2);}
function anim(e,dy,fn){const c=A.c;c.save();c.globalAlpha*=e;c.translate(0,(1-e)*(dy===undefined?8:dy));fn();c.restore();}
function glowAt(x,y,r,col,a){const s=E.glowSpr&&E.glowSpr(col);if(!s||A.gfx==='off')return;const c=A.c,sm=c.imageSmoothingEnabled,op=c.globalCompositeOperation;c.imageSmoothingEnabled=true;c.globalCompositeOperation='lighter';c.globalAlpha*=a;c.drawImage(s,x-r,y-r,r*2,r*2);c.globalAlpha/=a;c.globalCompositeOperation=op;c.imageSmoothingEnabled=sm;}
A.toast=m=>{toastM=m;E.toastT=100;};
function toastDraw(){if(E.toastT<=0)return;E.toastT--;const a=Math.min(1,E.toastT/16,(100-E.toastT)/8);anim(a,-6,()=>{const w=tw(toastM,{z:6.5,w:700,ls:.8})+20;frr(W/2-w/2,8,w,15,7.5,'rgba(8,8,8,.9)');srr(W/2-w/2,8,w,15,7.5,'rgba(255,77,0,.6)');tx(toastM,W/2,15.9,{z:6.5,w:700,ls:.8,a:'c',b:'middle'});});}
const canvasGames=()=>A.games.filter(g=>!g.href);
const ctrlKeys=cur=>cur.vs&&A.two?[{k:'P1',l:'WASD + F / G'},{k:'P2',l:'ARROWS + ENTER'}]:cur.typing?[{k:'A–Z',l:'TYPE'},{k:'ENTER',l:'SUBMIT'},{k:'⌫',l:'DELETE'}]:cur.mouse?[{k:'MOUSE',l:'AIM'},{k:'CLICK',l:'FIRE'},{k:'←→↑↓',l:'ALT'}]:[{k:'←→↑↓',l:'MOVE'},{k:'SPACE',l:'A'},{k:'X',l:'B'}];

/* ================= TITLE ================= */
let selX=null;
function drawTitle(){const c=A.c,T=E.sT,cur=E.cur,hi=A.gfx!=='off',rm=A.rm,cc=CAT[cur.cat]||ACC;A.cls();
 if(E.demo){const sv=A.silent,sf=A.fx,sc=A.cpu,st=A.two;A.silent=true;A.fx=[];A.cpu=true;A.two=false;try{A.bot({});E.demo.update();if(E.demo.over)E.demo=cur.make();E.demo.draw();A.flush&&A.flush();}catch(_){E.demo=null;}A.silent=sv;A.fx=sf;A.cpu=sc;A.two=st;}
 veil(1,hi?.5:.8);c.fillStyle=lin(0,0,0,H,[[0,'rgba(0,0,0,.42)'],[.42,'rgba(0,0,0,.04)'],[.62,'rgba(0,0,0,.12)'],[1,'rgba(0,0,0,.78)']]);c.fillRect(0,0,W,H);
 if(hi){c.fillStyle=rad(W/2,84,4,160,[[0,'rgba(255,77,0,.16)'],[1,'rgba(255,77,0,0)']]);c.fillRect(0,0,W,H);
  c.globalCompositeOperation='lighter';c.fillStyle=rad(W*.9,6,2,150,[[0,E.lift(cc,1)+''],[1,'rgba(0,0,0,0)']]);c.globalAlpha=.13;c.fillRect(0,0,W,H);c.globalAlpha=1;c.globalCompositeOperation='source-over';}
 const e=i=>rm?ease((T-2)/14):ease((T-8-i*4)/22),best=cur.vs?null:E.getHS(),L=A.limitOf(cur);
 /* ghost category word behind the name */
 if(hi){c.save();c.globalAlpha=.06*e(1);font('d',108);c.textAlign='center';c.textBaseline='middle';if(LS)c.letterSpacing='4px';c.lineWidth=.6;c.strokeStyle=CRM;c.strokeText(cur.cat,W/2+(rm?0:Math.sin(T*.012)*8),80);if(LS)c.letterSpacing='0px';c.restore();}
 /* top row: chips + stats */
 anim(e(0),-6,()=>{let x=12;x+=pill(x,11,cur.cat,{fill:ACC,c:'#000'})+5;x+=pill(x,11,cur.vs?'VS CPU · 2P':'SOLO')+5;if(cur.hd)x+=pill(x,11,'3D')+5;if(cur.mouse)x+=pill(x,11,'MOUSE')+5;if(cur.typing)x+=pill(x,11,'KEYBOARD')+5;if(cur.net)x+=pill(x,11,'ONLINE',{line:'rgba(77,171,255,.6)',c:'#9fd0ff'})+5;
  let rx=W-12;const tl='TIME '+fmtT(L*60);tx(tl,rx,16.6,{z:6,w:700,ls:.6,a:'r',b:'middle',c:'#9a9a9a'});rx-=tw(tl,{z:6,w:700,ls:.6})+10;
  if(best!==null){const bl='BEST '+fmtN(best);tx(bl,rx,16.6,{z:6,w:700,ls:.6,a:'r',b:'middle',c:CRM});rx-=tw(bl,{z:6,w:700,ls:.6})+10;}
  const all=canvasGames(),no=all.indexOf(cur)+1;if(no>0)tx('NO.'+String(no).padStart(3,'0')+' / '+all.length,W-12,26.6,{z:4.8,w:700,ls:.8,a:'r',b:'middle',c:'#5f5f5f'});
  hair(12,31,W-24,'rgba(255,255,255,.12)');c.fillStyle=cc;c.fillRect(12,30.6,18,1);});
 /* name: letters drop in one by one, then a light sweeps across them */
 {const nm=cur.name,dot=/[A-Z0-9]$/.test(nm);let z=Math.min(50,50*292/Math.max(1,tw(nm+(dot?'.':''),{f:'d',z:50})));z=Math.max(20,z);const w=tw(nm,{f:'d',z}),dw=dot?tw('.',{f:'d',z}):0,x0=W/2-(w+dw)/2,by=48+z*.62+10;
  if(hi){c.fillStyle=rad(W/2,by-z*.35,2,w*.7,[[0,'rgba(0,0,0,.5)'],[1,'rgba(0,0,0,0)']]);c.globalAlpha=e(1);c.fillRect(0,0,W,H);c.globalAlpha=1;}
  const sh=((T-52)%170)/80,bx=x0-30+sh*(w+60),face=hi&&sh>=0&&sh<=1?lin(bx-26,0,bx+26,0,[[0,CRM],[.5,'#ffffff'],[1,CRM]]):CRM;
  font('d',z);c.textAlign='left';c.textBaseline='alphabetic';let px=0;
  for(let i=0;i<nm.length;i++){const ch=nm[i],cx=x0+tw(nm.slice(0,i),{f:'d',z});if(ch===' ')continue;const t=(T-10-i*1.5)/15,k=rm?1:back(t),a=rm?e(1):cl(t*2.2);if(a<=0)continue;
   c.save();c.globalAlpha=a;c.translate(0,(1-k)*-24);font('d',z);if(hi){c.fillStyle='rgba(40,10,0,.85)';c.fillText(ch,cx+2.4,by+3.4);c.fillStyle=ACC;c.fillText(ch,cx+1.3,by+1.9);}
   c.fillStyle=face;c.fillText(ch,cx,by);c.restore();px=cx;}
  if(dot){const t=(T-12-nm.length*1.5)/12,k=rm?1:back(t);if(t>0){c.save();c.translate(x0+w+dw/2,by-z*.08);c.scale(k,k);tx('.',-dw/2,z*.08,{f:'d',z,c:ACC});c.restore();}}
  const lw=Math.min(w,128)*e(3);c.fillStyle=ACC;c.fillRect(W/2-lw/2,by+8,lw,1.2);if(lw>4)glowAt(W/2,by+8.6,lw*.45,'#ff4d00',.25);}
 /* story typed out, then how to play */
 anim(e(2),8,()=>{const st=cur.story;if(st){const full=tw(st,{f:'b',z:6.6,w:700,ls:.3}),fz=full>296?6.6*296/full:6.6,fw=Math.min(full,296),n=rm?st.length:Math.max(0,Math.floor((T-26)*1.8)),s=st.slice(0,n);
   tx(s,W/2-fw/2,113,{f:'b',z:fz,w:700,ls:.3,c:'#ffc9a3'});if(n<st.length&&n>0&&(T>>3)%2===0){const cw=tw(s,{f:'b',z:fz,w:700,ls:.3});c.fillStyle=ACC;c.fillRect(W/2-fw/2+cw+1,107.5,2.4,6.5);}}
  const lab='HOW TO PLAY',lbw=tw(lab,{z:5,w:700,ls:1}),L2=wrap(cur.how,W-24-lbw-32,{f:'b',z:7}).slice(0,2),ww=Math.min(W-24,Math.max(...L2.map(l=>tw(l,{f:'b',z:7})))+lbw+30),hh=L2.length>1?26:16,x=W/2-ww/2,y=st?120:116;
  frr(x,y,ww,hh,6,'rgba(6,6,6,.62)');srr(x,y,ww,hh,6,'rgba(255,255,255,.12)');tx(lab,x+9,y+hh/2+.3,{z:5,w:700,ls:1,b:'middle',c:ACC});c.fillStyle='rgba(255,255,255,.14)';c.fillRect(x+15+lbw,y+4,1/(A.scale||2),hh-8);
  L2.forEach((l,i)=>tx(l,x+21+lbw,y+hh/2+.4+(L2.length>1?(i-.5)*10:0),{f:'b',z:7,b:'middle',c:'#ececec'}));});
 /* mode selector: a segmented control whose highlight slides */
 const ops=cur.vs?['VS CPU','2 PLAYERS']:['1 PLAYER','2P TAKE TURNS'];
 anim(e(3),8,()=>{const bw=112,x0=W/2-bw,y=152,tgt=x0+E.sel*bw;selX=selX===null||T<2?tgt:selX+(tgt-selX)*.3;
  frr(x0-2,y-2,bw*2+4,22,11,'rgba(6,6,6,.7)');srr(x0-2,y-2,bw*2+4,22,11,'rgba(255,255,255,.16)');
  c.save();if(hi){c.shadowColor='rgba(255,77,0,.55)';c.shadowBlur=12;}frr(selX+1,y,bw-2,18,9,hi?lin(0,y,0,y+18,[[0,'#ff7a3d'],[.5,ACC],[1,'#e04000']]):ACC);c.restore();
  ops.forEach((o,i)=>{const x=x0+i*bw,on=E.sel===i,hv=hov(x,y,bw,18);if(hv&&!on)frr(x+1,y,bw-2,18,9,'rgba(255,255,255,.06)');tx(o,x+bw/2,y+9.4,{z:7,w:700,ls:.8,a:'c',b:'middle',c:on?'#000':hv?'#fff':'#bdbdbd'});E.hits.push({x,y,w:bw,h:18,fn:()=>{if(E.sel!==i){E.sel=i;A.sfx('blip');}},pass:true});});});
 anim(e(4),8,()=>{const y=180;if(cur.vs&&E.sel===0){const lv=['EASY','NORMAL','HARD'],sw=58,x0=W/2-sw*1.5;tx('CPU',x0-8,y+6.4,{z:5.6,w:700,ls:.8,a:'r',b:'middle',c:'#7a7a7a'});frr(x0,y,sw*3,13,6.5,'rgba(6,6,6,.6)');srr(x0,y,sw*3,13,6.5,'rgba(255,255,255,.2)');
   lv.forEach((l,i)=>{const x=x0+i*sw,on=A.lvl===i,hv=hov(x,y,sw,13);if(on)frr(x+1.5,y+1.5,sw-3,10,5,CRM);else if(hv)frr(x+1.5,y+1.5,sw-3,10,5,'rgba(255,255,255,.1)');
    const lw_=tw(l,{z:5.8,w:700,ls:.6}),bx=x+sw/2-(lw_+9)/2;for(let b=0;b<3;b++){c.fillStyle=b<=i?(on?(i===2?ACC:'#000'):'#9a9a9a'):(on?'rgba(0,0,0,.2)':'rgba(255,255,255,.15)');c.fillRect(bx+b*2.4,y+9-(b+1)*1.6-.4,1.6,(b+1)*1.6+.4);}
    tx(l,bx+9,y+6.8,{z:5.8,w:700,ls:.6,b:'middle',c:on?'#000':'#9a9a9a'});E.hits.push({x,y,w:sw,h:13,fn:()=>{if(A.lvl!==i){A.lvl=i;A.sfx('blip');}}});});tx('◀ ▶',x0+sw*3+8,y+6.6,{z:5.6,b:'middle',c:'#5f5f5f'});}
  else if(cur.vs&&E.sel===1)krow([{k:'P1',l:'WASD + F / G'},{k:'P2',l:'ARROWS + ENTER / SHIFT'}],W/2,y+1,14);
  else krow(ctrlKeys(cur),W/2,y+1);});
 /* PLAY button with a pulse */
 anim(e(5),6,()=>{const lab=TOUCH?'TAP TO PLAY':'PRESS SPACE TO PLAY',lw=tw(lab,{z:7.4,w:700,ls:1.4}),bw=lw+34,bh=18,x=W/2-bw/2,y=198,p=(T%70)/70;
  if(!rm){c.globalAlpha*=(1-p)*.7;srr(x-p*7,y-p*7,bw+p*14,bh+p*14,bh/2+p*7,'rgba(255,77,0,.9)',1.4);c.globalAlpha/=Math.max(.001,(1-p)*.7);}
  c.save();if(hi){c.shadowColor='rgba(255,77,0,.6)';c.shadowBlur=16+6*Math.sin(T*.08);}frr(x,y,bw,bh,bh/2,hi?lin(0,y,0,y+bh,[[0,'#ff7a3d'],[.5,ACC],[1,'#e04000']]):ACC);c.restore();
  c.fillStyle='#000';c.beginPath();c.moveTo(x+12,y+5.5);c.lineTo(x+17.5,y+9);c.lineTo(x+12,y+12.5);c.fill();tx(lab,x+21,y+9.4,{z:7.4,w:700,ls:1.4,b:'middle',c:'#000'});});
 if(!TOUCH)anim(e(6),0,()=>{hair(12,223,W-24,'rgba(255,255,255,.08)');const ks=[['ESC','LOBBY'],['P','PAUSE'],['R','RESTART'],['M','MUTE'],['G','GFX'],['V','SCREEN'],['L','SCORES']];let tot=0;const ws=ks.map(([k,l])=>{const w=tw(k,{z:5.2,w:700})+3+tw(l,{z:5.2});tot+=w;return w;});let x=W/2-(tot+8*(ks.length-1))/2;ks.forEach(([k,l],i)=>{tx(k,x,232,{z:5.2,w:700,b:'middle',c:'#d0d0d0'});tx(l,x+tw(k,{z:5.2,w:700})+3,232,{z:5.2,b:'middle',c:'#6a6a6a'});x+=ws[i]+8;});});
 /* intro: shutters part from the middle along an orange seam */
 if(!rm&&T<26){const k=ease(T/22),hh=H/2*(1-k);c.fillStyle='#050505';c.fillRect(0,0,W,hh);c.fillRect(0,H-hh,W,hh);c.globalAlpha=1-k;c.fillStyle=ACC;const sw=W*ease(T/8);c.fillRect(W/2-sw/2,hh-1,sw,1.2);c.fillRect(W/2-sw/2,H-hh,sw,1.2);c.globalAlpha=1;}}

/* ================= COUNTDOWN ================= */
function cdDraw(){const c=A.c,rm=A.rm;
 if(E.cd>0){const t=E.CD-E.cd,k=ease(t/9),out=cl(E.cd/7),a=k*out;if(a<=0)return;
  c.save();c.globalAlpha=a*.82;c.fillStyle=lin(0,H/2-28,0,H/2+28,[[0,'rgba(5,5,5,0)'],[.25,'rgba(5,5,5,.92)'],[.75,'rgba(5,5,5,.92)'],[1,'rgba(5,5,5,0)']]);c.fillRect(0,H/2-28,W,56);c.globalAlpha=a;
  const lw=W*.7*k;c.fillStyle=ACC;c.fillRect(W/2-lw/2,H/2-21,lw,1);c.fillRect(W/2-lw/2,H/2+21,lw,1);
  const mode=E.hot?'PLAYER '+(E.turn+1)+' · TAKE TURNS':E.cur.vs?(A.cpu?'VS CPU · '+['EASY','NORMAL','HARD'][A.lvl]:'2 PLAYERS'):'SOLO · '+fmtT(E.clockMax);
  tx(mode,W/2,H/2-14,{z:5.2,w:700,ls:1.4,a:'c',b:'middle',c:'#9a9a9a'});
  const s=rm?1:1.18-.18*k;c.translate(W/2,H/2+3);c.scale(s,s);tx('READY?',0,0,{f:'d',z:22,ls:3,a:'c',b:'middle',c:CRM});c.restore();
  // three pips fill as the beat runs out
  for(let i=0;i<3;i++){const on=t>=(i+1)*E.CD/4;frr(W/2-11+i*8,H/2+16,5,2,1,on?ACC:'rgba(255,255,255,.2)');}}
 if(E.goT>0){const t=E.goT,f=t/28,a=1-ease((t-10)/18);if(a<=0)return;
  if(!rm&&t<6&&A.gfx!=='off'){c.globalAlpha=(6-t)/6*.2;c.fillStyle='#fff';c.fillRect(0,0,W,H);c.globalAlpha=1;}
  c.save();c.globalAlpha=a*(1-f)*.8;c.strokeStyle=ACC;c.lineWidth=2.5*(1-f)+.4;c.beginPath();c.arc(W/2,H/2,16+ease(f)*150,0,6.2832);c.stroke();c.restore();
  glowAt(W/2,H/2,70,'#ff4d00',a*.35);
  const s=rm?1:1.7-.7*back(t/9);c.save();c.globalAlpha=a;c.translate(W/2,H/2+2);c.scale(s,s);font('d',50);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=3;c.strokeStyle='rgba(0,0,0,.7)';c.strokeText('GO!',0,0);c.fillStyle=lin(0,-22,0,22,[[0,'#ffb08a'],[.45,ACC],[1,'#c23500']]);c.fillText('GO!',0,0);c.restore();}}

/* ================= CLOCK BAR ================= */
function clockUI(){if(!(E.state==='play'&&E.clockMax))return;const c=A.c,f=E.clock/E.clockMax,lo=E.clock<=600,hd=A.hd,hi=A.gfx!=='off';
 if(!hd){c.globalAlpha=lo?.9:.45;A.rect(0,H-2,W*f,2,lo?(A.t%30<15?K.r:K.y):K.w);c.globalAlpha=1;return;}
 c.fillStyle='rgba(0,0,0,.35)';c.fillRect(0,H-1.6,W,1.6);c.fillStyle=lo?lin(0,0,W*f+1,0,[[0,'#ff2a00'],[1,'#ffa060']]):lin(0,0,W*f+1,0,[[0,'rgba(244,242,236,.18)'],[1,'rgba(244,242,236,.62)']]);c.fillRect(0,H-1.6,W*f,1.6);
 if(hi&&E.clock>0)glowAt(W*f,H-1,lo?10:6,lo?'#ff4d00':'#f4f2ec',lo?.7:.35);
 /* thirty seconds left: a quiet chip, once */
 const tq=E.clockMax>2400?1800-E.clock:-1;if(tq>=0&&tq<110){const a=Math.min(1,tq/10,(110-tq)/14);anim(a,6,()=>{const s='30 SECONDS LEFT',w=tw(s,{z:6,w:700,ls:.8})+20;frr(W/2-w/2,H-19,w,13,6.5,'rgba(8,8,8,.86)');srr(W/2-w/2,H-19,w,13,6.5,'rgba(255,77,0,.6)');tx(s,W/2,H-12.2,{z:6,w:700,ls:.8,a:'c',b:'middle',c:'#ffb08a'});});}
 if(lo&&E.clock>0){const n=Math.ceil(E.clock/60),fr=(E.clock%60)/60,pop=1+.18*ease((fr-.82)/.18),pw=34,px=W/2-pw/2,py=H-17;
  /* the screen edges pulse red with each second, harder as time runs out */
  if(hi){const k=(.18+.5*(1-E.clock/600))*Math.pow(fr,2.2);c.fillStyle=rad(W/2,H/2,H*.42,H*.92,[[0,'rgba(255,30,0,0)'],[1,'rgba(255,30,0,'+k.toFixed(3)+')']]);c.fillRect(0,0,W,H);}
  c.fillStyle=ACC;c.globalAlpha=.6+.4*fr;c.fillRect(W*f-2,H-2,3,2);c.globalAlpha=1;
  c.save();c.translate(W/2,py+6);c.scale(pop,pop);c.translate(-W/2,-py-6);frr(px,py,pw,12,6,'rgba(8,8,8,.86)');srr(px,py,pw,12,6,n<=3?ACC:'rgba(255,77,0,.5)');tx('0:'+String(n).padStart(2,'0'),W/2,py+6.5,{z:6.6,w:700,ls:.4,a:'c',b:'middle',c:n<=3?'#fff':'#ffb08a'});c.restore();
  if(n<=3){const k=ease(1-fr);c.save();c.globalAlpha=.42*Math.pow(fr,1.4);c.translate(W/2,H/2);c.scale(1+k*.35,1+k*.35);tx(String(n),0,0,{f:'d',z:72,a:'c',b:'middle',c:'#fff'});c.restore();}}}

function howStrip(){if(E.hot&&!(E.cd>0)){const w=tw('P'+(E.turn+1)+' TURN',{z:6,w:700,ls:.8})+16;frr(W/2-w/2,H-17,w,12,6,'rgba(8,8,8,.82)');tx('P'+(E.turn+1)+' TURN',W/2,H-10.6,{z:6,w:700,ls:.8,a:'c',b:'middle',c:ACC});return;}
 if(E.cd>0||A.t>=E.howEnd||(E.clockMax&&E.clock<=600))return;const a=ease(Math.min(A.t-6,E.howEnd-A.t)/14);if(a<=0)return;const L=wrap(E.cur.how,236,{f:'b',z:6.8}).slice(0,2),h=L.length>1?27:17,tg=tw('HOW TO',{z:5.4,w:700,ls:1}),w=Math.min(W-16,Math.max(...L.map(l=>tw(l,{f:'b',z:6.8})))+tg+30);
 anim(a,10,()=>{const x=W/2-w/2,y=H-8-h;frr(x,y,w,h,7,'rgba(8,8,8,.84)');srr(x,y,w,h,7,'rgba(255,255,255,.12)');tx('HOW TO',x+10,y+h/2+.4,{z:5.4,w:700,ls:1,b:'middle',c:ACC});A.c.fillStyle='rgba(255,255,255,.15)';A.c.fillRect(x+16+tg,y+4,1/(A.scale||2),h-8);L.forEach((l,i)=>tx(l,x+22+tg,y+h/2+.4+(L.length>1?(i-.5)*10:0),{f:'b',z:6.8,b:'middle',c:'#ececec'}));});}

/* ================= PAUSE ================= */
let pY=0;
function pauseItems(){const cur=E.cur,it=[{l:'RESUME',k:'P',fn:()=>{E.paused=false;}},{l:'RESTART',k:'R',fn:()=>{if(E.hot){E.turn=0;E.ts=[0,0];}E.begin();}},
 {l:'SOUND',v:E.mute?'OFF':'ON',k:'M',fn:()=>A.toggleMute()},{l:'SOUND STYLE',v:A.sfxStyle==='retro'?'RETRO':'STUDIO',k:'X',fn:()=>A.cycleSfx()},
 {l:'GRAPHICS',v:A.gfx.toUpperCase(),k:'G',fn:()=>A.cycleGfx()},{l:'SCREEN',v:A.filterName?A.filterName():'CLEAN',k:'V',fn:()=>A.cycleFilter&&A.cycleFilter()}];
 if(!cur.vs||A.cpu)it.push({l:'TOP 10',k:'L',fn:()=>A.showBoard&&A.showBoard(cur)});it.push({l:'LOBBY',k:'ESC',fn:()=>A.close()});return it;}
E.pauseNav=h=>{const it=pauseItems(),n=it.length;if(E.pT===1){E.pSel=0;return;}if(h.u){E.pSel=(E.pSel+n-1)%n;E.ss&&E.ss('nav');}if(h.d){E.pSel=(E.pSel+1)%n;E.ss&&E.ss('nav');}if(h.a&&E.pT>4){const i=it[Math.min(E.pSel,n-1)];if(i){A.sfx('blip');i.fn();}}};
function pauseCard(){const e=ease(E.pT/12),c=A.c,cur=E.cur;veil(e,.6);anim(e,10,()=>{const w=292,h=186,x=W/2-w/2,y=H/2-h/2;card(x,y,w,h,e);
 tx('PAUSED',x+14,y+15,{z:6,w:700,ls:1.6,b:'middle',c:ACC});tx(cur.cat+' · '+(E.hot?'2P TAKE TURNS':cur.vs?(A.cpu?'VS CPU · '+['EASY','NORMAL','HARD'][A.lvl]:'2 PLAYERS'):'SOLO'),x+w-14,y+15,{z:5.4,w:700,ls:.8,a:'r',b:'middle',c:'#7a7a7a'});
 hair(x+14,y+24,w-28,'rgba(255,255,255,.08)');
 const it=pauseItems(),lx=x+10,lw=132,iy=y+29,ih=16.2;E.pSel=Math.min(E.pSel,it.length-1);const tgt=E.pSel*ih;pY=E.pT<=1?tgt:pY+(tgt-pY)*.35;
 frr(lx,iy+pY,lw,ih-2,4,'rgba(255,77,0,.17)');c.fillStyle=ACC;c.fillRect(lx,iy+pY+2,1.6,ih-6);
 it.forEach((o,i)=>{const yy=iy+i*ih,on=i===E.pSel,hv=hov(lx,yy,lw,ih-2);if(hv&&moved())E.pSel=i;
  tx(o.l,lx+9,yy+ih/2-.6,{z:6.4,w:700,ls:.8,b:'middle',c:on?CRM:'#a0a0a0'});const kw=Math.max(11,tw(o.k,{z:5,w:700})+6);
  if(o.v)tx(o.v,lx+lw-kw-8,yy+ih/2-.6,{z:5.6,w:700,ls:.5,a:'r',b:'middle',c:on?'#ffb08a':'#6f6f6f'});
  frr(lx+lw-kw-3,yy+2.5,kw,9.5,2,on?'#2a2a2a':'#161616');srr(lx+lw-kw-3,yy+2.5,kw,9.5,2,'#3a3a3a');tx(o.k,lx+lw-3-kw/2,yy+7.4,{z:5,w:700,a:'c',b:'middle',c:on?'#fff':'#8a8a8a'});
  E.hits.push({x:lx,y:yy,w:lw,h:ih-2,fn:()=>{E.pSel=i;A.sfx('blip');o.fn();}});});
 c.fillStyle='rgba(255,255,255,.08)';c.fillRect(x+150,y+30,1/(A.scale||2),h-50);
 /* right column: name, time left ring, how to play, controls */
 const rx=x+160,rw=x+w-14-rx;tx(cur.name,rx,y+51,{f:'d',z:Math.min(22,22*rw/Math.max(1,tw(cur.name,{f:'d',z:22}))),c:CRM});
 if(E.clockMax){const cx=rx+12,cy=y+70,f=E.clock/E.clockMax;c.lineWidth=2;c.strokeStyle='rgba(255,255,255,.1)';c.beginPath();c.arc(cx,cy,10,0,6.2832);c.stroke();c.strokeStyle=E.clock<=600?'#ff2a00':ACC;c.lineCap='round';c.beginPath();c.arc(cx,cy,10,-Math.PI/2,-Math.PI/2+6.2832*f);c.stroke();c.lineCap='butt';
  tx(fmtT(E.clock),rx+28,cy-3,{f:'d',z:12,b:'middle',c:CRM});tx('TIME LEFT',rx+28,cy+6.5,{z:4.8,w:700,ls:1,b:'middle',c:'#7a7a7a'});
  const b=cur.vs?null:E.getHS();if(b!==null){tx(fmtN(b),x+w-14,cy-3,{f:'d',z:12,a:'r',b:'middle',c:'#d9d9d9'});tx('BEST',x+w-14,cy+6.5,{z:4.8,w:700,ls:1,a:'r',b:'middle',c:'#7a7a7a'});}}
 tx('HOW TO PLAY',rx,y+92,{z:5,w:700,ls:1,b:'middle',c:ACC});wrap(cur.how,rw,{f:'b',z:6.8}).slice(0,4).forEach((l,i)=>tx(l,rx,y+103+i*9,{f:'b',z:6.8,b:'middle',c:'#d6d6d6'}));
 let kx=rx;const ky=y+h-32;ctrlKeys(cur).slice(0,3).forEach(k=>{const kw=Math.max(11,tw(k.k,{z:5,w:700})+6),lw_=tw(k.l,{z:5.2});if(kx+kw+lw_+4>x+w-12)return;frr(kx,ky,kw,9.5,2,'#1b1b1b');srr(kx,ky,kw,9.5,2,'#3a3a3a');tx(k.k,kx+kw/2,ky+4.9,{z:5,w:700,a:'c',b:'middle'});tx(k.l,kx+kw+4,ky+5,{z:5.2,b:'middle',c:'#8a8a8a'});kx+=kw+lw_+11;});
 hair(x+14,y+h-17,w-28,'rgba(255,255,255,.08)');tx(TOUCH?'TAP AN OPTION':'↑ ↓ CHOOSE   ·   SPACE SELECT   ·   P RESUME',W/2,y+h-8.6,{z:5,w:700,ls:.8,a:'c',b:'middle',c:'#5f5f5f'});});}

/* ================= RESULTS ================= */
function hash(s){let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
/* three games to try next: two from the same shelf, one from another, skipping the ones played most recently */
function suggest(cur){const pool=canvasGames().filter(g=>g.id!==cur.id);let rec=[];try{rec=JSON.parse(localStorage.getItem('pxd_recent')||'[]');if(!Array.isArray(rec))rec=[];}catch(e){}
 let s=hash(cur.id)+(A.profile.played||0)*2654435761>>>0;const rnd=()=>{s=Math.imul(s^(s>>>15),2246822519)+1013904223>>>0;return s/4294967296;};
 const fresh=g=>!rec.includes(g.id),tags=new Set(String(cur.tags||'').toLowerCase().split(/[\s,]+/).filter(t=>t.length>3));
 const same=pool.filter(g=>g.cat===cur.cat&&fresh(g)),other=pool.filter(g=>g.cat!==cur.cat&&fresh(g)),near=other.filter(g=>String(g.tags||'').toLowerCase().split(/[\s,]+/).some(t=>tags.has(t)));
 const pick=(a,n)=>{const o=[],b=a.slice();while(o.length<n&&b.length)o.push(b.splice(Math.floor(rnd()*b.length),1)[0]);return o;};
 let out=pick(same,2);out=out.concat(pick(near.length?near:other,3-out.length));if(out.length<3)out=out.concat(pick(pool.filter(g=>!out.includes(g)),3-out.length));return out;}
function mkRes(o){const cur=E.cur,g=E.g,sc=typeof g.score==='number'&&isFinite(g.score)?g.score:null;let stars=0,grade='';
 if(E.hot)stars=0;else if(cur.vs){if(o.won)stars=A.cpu?A.lvl+1:3;grade=o.won?'WIN':/DRAW/.test(g.over)?'DRAW':'LOSS';}
 else{const p=o.prev;if(sc!==null){if(E.record&&sc!==0)stars=3;else if(p!==null&&p!==0&&sc!==0){const r=cur.low?p/sc:sc/p;stars=r>=.75?2:r>=.4?1:0;}else stars=sc>0?1:0;if(o.won)stars=Math.min(3,stars+1);}grade=sc===0&&!o.won?'—':['C','B','A','S'][stars];}
 return{prev:o.prev,last:o.last,won:o.won,tok0:o.tok0||0,stars,grade,sc,delta:o.last!==null&&o.last!==undefined&&sc!==null?sc-o.last:null,next:E.hot||(E.netInfo&&E.netInfo())?[]:suggest(cur).map(q=>(thumb(q.id),q)),starXY:[],stampXY:null,cele:(o.won||E.record&&sc)&&!E.hot};}
function again(){if(E.overT<=30)return;if(E.onAgain&&E.onAgain())return;if(E.hot){E.turn=0;E.ts=[0,0];}E.begin();}
E.resNav=h=>{const b=E.rBtns||[];if(!b.length||E.overT<8)return;const n=b.length,nb=b.filter(q=>!q.card).length;
 if(h.l){E.rF=(E.rF+n-1)%n;E.ss&&E.ss('nav');}if(h.r){E.rF=(E.rF+1)%n;E.ss&&E.ss('nav');}
 if(h.d&&E.rF<nb&&nb<n){E.rF=nb;E.ss&&E.ss('nav');}if(h.u&&E.rF>=nb){E.rF=0;E.ss&&E.ss('nav');}
 if(h.a&&E.overT>30){const q=b[Math.min(E.rF,n-1)];if(q)q.fn();else again();}};
/* sounds and particles of the reveal, at fixed steps after the round ended */
function resStep(){const r=E.res,t=E.sT;if(!r)return;const net=!!E.netTick;
 if(t===5)E.ss('whoosh');if(t===12){E.ss('stamp',{vol:.55});if(!A.rm)A.shake=Math.max(A.shake,3);}
 if(r.sc&&t>=16&&t<=60&&t%3===0)E.ss('tick',{rate:.8+(t-16)/44*.9,vol:.8});
 for(let i=0;i<r.stars;i++)if(t===64+i*9){E.ss('ding',{rate:1+i*.16});const p=r.starXY[i];if(p&&!net)A.burst(p[0],p[1],i===2?'#ffcf3f':'#ffe7a0',10,1.4);}
 if(E.record&&r.sc&&t===96){E.ss('stamp');if(!A.rm)A.shake=Math.max(A.shake,6);if(!net){A.confetti();if(r.stampXY)A.burst(r.stampXY[0],r.stampXY[1],ACC,22,2.6);}}
 if(r.cele&&!net&&!A.rm&&t>100&&t<240&&t%26===0)A.burst(40+A.rnd(240),26+A.rnd(50),[K.y,K.p,K.c,ACC,K.g][(t/26|0)%5],20,2.4);}
function rays(cx,cy,T,col){const c=A.c;c.save();c.translate(cx,cy);c.rotate(A.rm?0:T*.004);c.globalCompositeOperation='lighter';c.fillStyle=rad(0,0,4,230,[[0,col],[1,'rgba(0,0,0,0)']]);for(let i=0;i<14;i++){c.rotate(Math.PI*2/14);c.beginPath();c.moveTo(0,0);c.lineTo(-18,-240);c.lineTo(18,-240);c.closePath();c.globalAlpha=.07;c.fill();}c.restore();}
const TH=new Map();function thumb(id){let im=TH.get(id);if(!im){if(TH.size>80)TH.clear();try{im=new Image();im.decoding='async';im.src='docs/thumbs/'+id+'.jpg';}catch(e){im={};}TH.set(id,im);}return im.complete&&im.naturalWidth?im:null;}
function rbtn(x,y,w,h,o){const c=A.c,on=o.focus,hv=hov(x,y,w,h);if(hv&&moved())E.rF=o.i;
 if(o.prim){c.save();if(A.gfx!=='off'&&on){c.shadowColor='rgba(255,77,0,.55)';c.shadowBlur=12;}frr(x,y,w,h,h/2,A.gfx!=='off'?lin(0,y,0,y+h,[[0,on||hv?'#ff8a50':'#ff7a3d'],[.5,on||hv?'#ff6420':ACC],[1,'#e04000']]):ACC);c.restore();}
 else{frr(x,y,w,h,h/2,on||hv?'rgba(255,255,255,.13)':'rgba(255,255,255,.045)');srr(x,y,w,h,h/2,on?'rgba(244,242,236,.75)':'rgba(255,255,255,.16)');}
 if(on&&o.prim)srr(x-2,y-2,w+4,h+4,h/2+2,'rgba(244,242,236,.7)');
 const kw=o.k?tw(o.k,{z:4.8,w:700})+6:0,lw=tw(o.l,{z:6,w:700,ls:.7}),x0=x+w/2-(lw+(kw?kw+5:0))/2;
 tx(o.l,x0,y+h/2+.3,{z:6,w:700,ls:.7,b:'middle',c:o.prim?'#000':on?CRM:'#c4c4c4'});
 if(kw){frr(x0+lw+5,y+h/2-4,kw,8,2,o.prim?'rgba(0,0,0,.22)':'rgba(255,255,255,.08)');tx(o.k,x0+lw+5+kw/2,y+h/2+.2,{z:4.8,w:700,a:'c',b:'middle',c:o.prim?'#000':'#8a8a8a'});}
 E.hits.push({x,y,w,h,fn:()=>{E.rF=o.i;o.fn();}});}
const bw_=o=>tw(o.l,{z:6,w:700,ls:.7})+(o.k?tw(o.k,{z:4.8,w:700})+11:0)+22;
function resultCard(kind){const c=A.c,T=E.sT,cur=E.cur,r=E.res||{stars:0,next:[],starXY:[],grade:''},e=ease(T/16),hi=A.gfx!=='off';veil(e,hi?.56:.75);
 const nt=kind==='over'&&E.netInfo?E.netInfo():null,swap=kind==='swap',solo=kind==='over'&&!E.hot&&!cur.vs;
 const mode=nt?nt.label:E.hot?'2P TAKE TURNS':cur.vs?(A.cpu?'VS CPU · '+['EASY','NORMAL','HARD'][A.lvl]:'2 PLAYERS'):'SOLO';
 let head,won=false;if(swap)head='PLAYER 1 DONE';else if(E.hot){const wv=E.ts[0]===E.ts[1]?-1:(cur.low?E.ts[0]<E.ts[1]:E.ts[0]>E.ts[1])?0:1;head=wv<0?'DRAW!':'PLAYER '+(wv+1)+' WINS!';won=wv>=0;}else{head=E.g.over;won=isWin(E.g.over);}if(nt&&nt.head){head=nt.head;won=head==='YOU WIN!';}
 const cele=!swap&&(won||E.record&&r.sc);
 /* cinema bars and light rays */
 if(!A.rm){const lb=13*ease(T/14);c.fillStyle='#000';c.fillRect(0,0,W,lb);c.fillRect(0,H-lb,W,lb);}
 if(cele&&hi)rays(W/2,58,T,'rgba(255,120,40,'+(.9*ease((T-8)/30)).toFixed(3)+')');
 const next=!swap&&!nt&&r.next&&r.next.length?r.next:null,w=296,h=swap?150:next?208:166,x=W/2-w/2,y=Math.round((H-h)/2);
 const k=A.rm?1:back(T/18),btns=[];
 c.save();c.globalAlpha*=e;c.translate(W/2,y+h/2+(1-e)*14);c.scale(.95+.05*k,.95+.05*k);c.translate(-W/2,-(y+h/2));card(x,y,w,h,e);
 tx(swap?'ROUND 1 OF 2':'RESULT',x+14,y+15,{z:6,w:700,ls:1.6,b:'middle',c:ACC});tx(mode,x+w-14,y+15,{z:5.6,w:700,ls:.6,a:'r',b:'middle',c:'#8a8a8a'});
 /* grade badge with stars (solo and vs CPU) */
 const badge=!swap&&!E.hot&&!nt&&r.grade,hw=w-28-(badge?52:0);
 /* headline slams in */
 {const hz=Math.min(28,28*hw/Math.max(1,tw(head,{f:'d',z:28}))),t=(T-8)/8,s=A.rm?1:t<0?0:1+.5*(1-ease(t)),a=cl(t*2);if(a>0){c.save();c.globalAlpha*=a;c.translate(x+14,y+50);c.scale(s,s);
  if(won&&hi){c.shadowColor='rgba(255,77,0,.55)';c.shadowBlur=18;}tx(head,0,0,{f:'d',z:hz,c:won?ACC:CRM,mw:hw});c.restore();}}
 if(badge){const bx=x+w-38,by=y+32,bk=A.rm?1:back((T-20)/12);if(T>20){c.save();c.translate(bx,by);c.scale(bk,bk);c.fillStyle=rad(0,0,2,16,[[0,'rgba(255,77,0,.28)'],[1,'rgba(255,77,0,.06)']]);c.beginPath();c.arc(0,0,15,0,6.2832);c.fill();
   c.lineWidth=1;c.strokeStyle=r.stars>=3?ACC:'rgba(255,255,255,.28)';c.beginPath();c.arc(0,0,15,0,6.2832);c.stroke();const g=String(r.grade),gz=g.length>1?(g.length>3?8:9.5):20;tx(g,0,g.length>1?.5:1,{f:'d',z:gz,a:'c',b:'middle',c:r.stars>=3?'#ffb08a':CRM});c.restore();}
  for(let i=0;i<3;i++){const sx=bx-12+i*12,sy=y+56,on=i<r.stars,t=(T-64-i*9)/8,s=on?(A.rm?1:back(t)):1;r.starXY[i]=[sx,sy];if(on&&t<0){star(sx,sy,4.4,'rgba(255,255,255,.08)','rgba(255,255,255,.18)');continue;}
   c.save();c.translate(sx,sy);c.scale(s,s);if(on){glowAt(0,0,10,'#ffcf3f',.35);star(0,0,4.6,lin(0,-5,0,5,[[0,'#fff2b8'],[.5,'#ffcf3f'],[1,'#ff9838']]),'rgba(120,60,0,.6)');}else star(0,0,4.4,'rgba(255,255,255,.08)','rgba(255,255,255,.18)');c.restore();}}
 hair(x+14,y+64,w-28,'rgba(255,255,255,.1)');
 const cu=ease((T-16)/44),ready=E.overT>30;
 /* stats */
 if(swap){tx('SCORE',x+14,y+76,{z:5.6,w:700,ls:1,c:'#7a7a7a',b:'middle'});tx(fmtN(Math.round(E.ts[0]*cu)),x+14,y+102,{f:'d',z:26,c:CRM});tx('PLAYER 2, GET READY',x+w-14,y+98,{z:6.4,w:700,ls:.6,a:'r',c:'#bdbdbd'});}
 else if(E.hot){[0,1].forEach(i=>{const cx=x+14+i*(w-28)/2,win=(cur.low?E.ts[i]<E.ts[1-i]:E.ts[i]>E.ts[1-i]);tx('PLAYER '+(i+1),cx,y+76,{z:5.6,w:700,ls:1,b:'middle',c:win?ACC:'#7a7a7a'});tx(fmtN(Math.round(E.ts[i]*cu)),cx,y+104,{f:'d',z:28,c:win?'#fff':'#9a9a9a'});});}
 else if(solo){tx('SCORE',x+14,y+76,{z:5.6,w:700,ls:1,b:'middle',c:'#7a7a7a'});const sv=typeof E.g.score==='number'?fmtN(Math.round(E.g.score*cu)):fmtN(E.g.score);tx(sv,x+14,y+108,{f:'d',z:29,c:CRM});const sw_=tw(fmtN(E.g.score),{f:'d',z:29});
  const rx=x+w-14;if(nt){tx(nt.rival.toUpperCase().slice(0,12),rx,y+76,{z:5.6,w:700,ls:1,a:'r',b:'middle',c:'#7a7a7a'});tx(nt.score===null||nt.score===undefined?'…':fmtN(Math.round(nt.score)),rx,y+96,{f:'d',z:17,a:'r',c:nt.done?'#d9d9d9':'#8a8a8a'});}
  else{const nb=E.record&&r.sc&&T<96,b=nb?r.prev:E.getHS();tx('BEST',rx,y+76,{z:5.6,w:700,ls:1,a:'r',b:'middle',c:'#7a7a7a'});{const fl=E.record&&T>=96?1+.35*(1-ease((T-96)/12)):1;c.save();c.translate(rx,y+96);c.scale(fl,fl);tx(b===null||b===undefined?'—':fmtN(b),0,0,{f:'d',z:17,a:'r',c:E.record&&r.sc&&!nb?ACC:'#d9d9d9'});c.restore();}if(E.record&&!nb&&r.prev!==null&&r.prev!==undefined)tx('WAS '+fmtN(r.prev),rx,y+105,{z:5,w:700,ls:.5,a:'r',b:'middle',c:'#6a6a6a'});
   const lx=rx-62;tx('LAST',lx,y+76,{z:5.6,w:700,ls:1,a:'r',b:'middle',c:'#7a7a7a'});tx(r.last===null||r.last===undefined?'—':fmtN(r.last),lx,y+96,{f:'d',z:17,a:'r',c:'#9a9a9a'});
   if(r.delta!==null&&r.delta!==undefined&&r.delta!==0&&T>60){const up=cur.low?r.delta<0:r.delta>0;tx((r.delta>0?'▲ +':'▼ ')+fmtN(r.delta),lx,y+105,{z:5.2,w:700,ls:.4,a:'r',b:'middle',c:up?'#5dff9b':'#ff7a6b'});}}
  if(E.record&&r.sc&&T>=96){const kk=A.rm?1:back((T-96)/10),bx_=Math.min(x+14+sw_+12,x+w-150);r.stampXY=[bx_+28,y+96];c.save();c.translate(bx_+28,y+95);c.rotate(-.13);c.scale(kk*1.0,kk*1.0);const pw=tw('NEW BEST!',{z:7,w:700,ls:1})+16;
   if(hi){c.shadowColor='rgba(255,77,0,.7)';c.shadowBlur=14;}frr(-pw/2,-7.5,pw,15,3,ACC);c.shadowBlur=0;srr(-pw/2+1.5,-6,pw-3,12,2,'rgba(0,0,0,.35)');tx('NEW BEST!',0,.5,{z:7,w:700,ls:1,a:'c',b:'middle',c:'#000'});c.restore();}}
 else if(!nt){/* versus: the CPU level, wins so far and the score */
  if(A.cpu){tx('CPU LEVEL',x+14,y+76,{z:5.6,w:700,ls:1,b:'middle',c:'#7a7a7a'});for(let b=0;b<3;b++){c.fillStyle=b<=A.lvl?(A.lvl===2?ACC:CRM):'rgba(255,255,255,.14)';c.fillRect(x+14+b*6,y+100-(b+1)*5,4,(b+1)*5);}tx(['EASY','NORMAL','HARD'][A.lvl],x+36,y+99,{f:'d',z:17,c:CRM});}
  else{tx('MODE',x+14,y+76,{z:5.6,w:700,ls:1,b:'middle',c:'#7a7a7a'});tx('2 PLAYERS',x+14,y+99,{f:'d',z:17,c:CRM});}
  tx('WINS',x+w-14,y+76,{z:5.6,w:700,ls:1,a:'r',b:'middle',c:'#7a7a7a'});tx(fmtN(A.profile.wins),x+w-14,y+99,{f:'d',z:17,a:'r',c:'#d9d9d9'});
  if(typeof E.g.score==='number'&&E.g.score>0){tx('SCORE',x+w/2+10,y+76,{z:5.6,w:700,ls:1,a:'c',b:'middle',c:'#7a7a7a'});tx(fmtN(Math.round(E.g.score*cu)),x+w/2+10,y+99,{f:'d',z:17,a:'c',c:'#d9d9d9'});}}
 /* tokens and the level bar */
 if(!swap){const ty=y+116,tok=E.g.tok||0,tk=ease((T-40)/30),tnow=Math.round(r.tok0+tok*tk),lv=Math.floor(Math.sqrt(tnow/40))+1,a0=40*(lv-1)*(lv-1),a1=40*lv*lv,f=(tnow-a0)/(a1-a0);
  let px=x+14;if(tok){c.save();c.globalAlpha*=cl((T-34)/8);px+=pill(px,ty,'+'+Math.max(1,Math.round(tok*tk))+' TOKENS',{line:'rgba(255,77,0,.6)',c:'#ffb08a'})+8;c.restore();}
  tx('LV '+lv,px,ty+5.9,{z:6.2,w:700,ls:.6,b:'middle',c:CRM});px+=tw('LV '+lv,{z:6.2,w:700,ls:.6})+6;const bw=x+w-14-px-62;frr(px,ty+3.5,bw,4,2,'rgba(255,255,255,.1)');if(f>0){frr(px,ty+3.5,Math.max(4,bw*f),4,2,lin(px,0,px+bw,0,[[0,'#ff2a00'],[1,'#ffb060']]));glowAt(px+bw*f,ty+5.5,6,'#ff4d00',.5);}
  tx(fmtN(tnow)+' TOTAL',x+w-14,ty+5.9,{z:5.2,w:700,ls:.5,a:'r',b:'middle',c:'#7a7a7a'});
  if(r.tok0!==undefined&&Math.floor(Math.sqrt(r.tok0/40))+1<lv&&T>70){const p=.6+.4*Math.sin(T*.2);c.globalAlpha*=p;tx('LEVEL UP!',px+bw/2,ty-2.5,{z:5,w:700,ls:1,a:'c',b:'middle',c:'#ffcf3f'});c.globalAlpha/=p;}}
 /* buttons */
 const by=swap?y+h-28:y+(next?136:h-30);hair(x+14,by-7,w-28,'rgba(255,255,255,.08)');
 const items=[];if(swap)items.push({l:'PLAYER 2 START',k:'SPACE',prim:1,fn:()=>{if(E.overT>30){E.turn=1;E.begin();}}});
 else{items.push({l:nt?(nt.lock&&A.online&&A.online.role!=='host'?'HOST RESTARTS':'REMATCH'):'REPLAY',k:'SPACE',prim:1,fn:again});
  if(!nt&&cur.vs&&A.cpu&&!E.hot){if(won&&A.lvl<2)items.push({l:'HARDER CPU',k:'',fn:()=>{A.lvl++;A.ai=[.5,.75,1][A.lvl];E.overT=99;again();}});else if(!won&&A.lvl>0&&!/DRAW/.test(head))items.push({l:'EASIER CPU',k:'',fn:()=>{A.lvl--;A.ai=[.5,.75,1][A.lvl];E.overT=99;again();}});}
  if(!nt&&!E.hot&&(!cur.vs||A.cpu))items.push({l:'POST SCORE',k:'U',fn:()=>A.submitScore(E.g)},{l:'TOP 10',k:'L',fn:()=>A.showBoard&&A.showBoard(cur)});}
 items.push({l:'MENU',k:'ESC',fn:()=>A.close()});
 while(items.length>2&&items.reduce((s,o)=>s+bw_(o)+6,-6)>w-28)items.splice(items.length-2,1);
 const ba=ease((T-22)/12);if(ba>0){c.save();c.globalAlpha*=ba;let bx=W/2-items.reduce((s,o)=>s+bw_(o)+6,-6)/2;items.forEach(o=>{o.i=btns.length;btns.push(o);const ww=bw_(o);if(!ready&&o.prim)c.globalAlpha*=.5;rbtn(bx,by,ww,16,Object.assign({focus:E.rF===o.i&&ready},o));if(!ready&&o.prim)c.globalAlpha/=.5;bx+=ww+6;});c.restore();}
 else items.forEach(o=>{o.i=btns.length;btns.push(o);});
 /* try next */
 if(next){const ty=y+164,cw=(w-28-12)/3;tx('TRY NEXT',x+14,ty-4,{z:5,w:700,ls:1.2,b:'middle',c:'#6f6f6f'});c.fillStyle='rgba(255,255,255,.08)';c.fillRect(x+54,ty-4,w-68,1/(A.scale||2));
  next.forEach((g,i)=>{const cx=x+14+i*(cw+6),t=(T-34-i*5)/14,a=ease(t);const o={card:1,i:btns.length,fn:()=>{A.sfx('coin');if(A.played)A.played(g.id);A.open(g);}};btns.push(o);if(a<=0)return;const on=E.rF===o.i&&ready,hv=hov(cx,ty,cw,32);if(hv&&moved())E.rF=o.i;
   c.save();c.globalAlpha*=a;c.translate(0,(1-a)*10);frr(cx,ty,cw,32,5,on||hv?'rgba(255,255,255,.1)':'rgba(255,255,255,.04)');srr(cx,ty,cw,32,5,on?ACC:'rgba(255,255,255,.12)');
   const im=thumb(g.id),tw_=36,th=27;c.save();rr(cx+2.5,ty+2.5,tw_,th,3);c.clip();if(im){const sm=c.imageSmoothingEnabled;c.imageSmoothingEnabled=true;c.drawImage(im,cx+2.5,ty+2.5,tw_,th);c.imageSmoothingEnabled=sm;}else{c.fillStyle=lin(cx,ty,cx+tw_,ty+th,[[0,E.lift(CAT[g.cat]||ACC,.5)],[1,'#111']]);c.fillRect(cx+2.5,ty+2.5,tw_,th);tx(g.name[0],cx+2.5+tw_/2,ty+2.5+th/2+1,{f:'d',z:14,a:'c',b:'middle',c:'rgba(255,255,255,.6)'});}c.restore();
   const nx=cx+tw_+7,nw=cw-tw_-10,L2=wrap(g.name,nw,{f:'d',z:8.4}).slice(0,2);L2.forEach((l,j)=>tx(l,nx,ty+11+j*9-(L2.length>1?2:0),{f:'d',z:8.4,c:on?'#fff':CRM,mw:nw}));tx(g.cat,nx,ty+27,{z:4.4,w:700,ls:.6,b:'middle',c:CAT[g.cat]||'#8a8a8a',mw:nw});
   E.hits.push({x:cx,y:ty,w:cw,h:32,fn:()=>{E.rF=o.i;o.fn();}});c.restore();});}
 c.restore();E.rBtns=btns;if(E.rF>=btns.length)E.rF=0;}
})();
