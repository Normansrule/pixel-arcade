(function(){const A=window.A,{W,H,K}=A,R=A.rect,T=A.text,C=A.circ,L=A.line,rnd=A.rnd,ri=A.ri,cl=A.clamp,S=A.sfx;
const X=new Proxy({},{get:(_,k)=>A.gx[k]});
const human=p=>A.two?p:0;
const mvCur=(h,c,w,hh)=>{if(h.l)c.x=(c.x+w-1)%w;if(h.r)c.x=(c.x+1)%w;if(h.u)c.y=(c.y+hh-1)%hh;if(h.d)c.y=(c.y+1)%hh;if(h.l||h.r||h.u||h.d)S('blip');};
const turnTag=(txt,col,y)=>{const w=txt.length*8+16;X.panel(160-w/2,y-4,w,18,col);T(txt,160,y,col,2,'c');};
const cursor=(x,y,w,h,col)=>{const p=1+Math.sin(A.t*.15)*.8;X.glow(x+w/2,y+h/2,Math.max(w,h)*.8,col||'#ffcf3f',.15);X.rrs(x-p,y-p,w+2*p,h+2*p,4,col||'#ffcf3f',1.5);};

/* ---- FOUR IN A ROW ---- */
A.add({id:'four',name:'FOUR IN A ROW',cat:'BOARD',vs:1,net:1,how:'PICK COLUMN. A DROPS. CONNECT 4.',make(){
 const g={over:null,score:0},WN=[],fx=X.fx();for(let r=0;r<6;r++)for(let c=0;c<7;c++)for(const d of[[0,1],[1,0],[1,1],[1,-1]]){const er=r+d[0]*3,ec=c+d[1]*3;if(er<6&&ec>=0&&ec<7)WN.push([0,1,2,3].map(i=>(r+d[0]*i)*7+c+d[1]*i));}
 let b=Array(42).fill(0),p=0,col=3,think=0,winL=null,fall=null;
 const drop=(bd,c)=>{for(let r=5;r>=0;r--)if(!bd[r*7+c])return r*7+c;return -1;};const won=(bd,v)=>WN.find(w=>w.every(i=>bd[i]===v));
 const ev=bd=>{let s=0;for(const w of WN){let a=0,o=0;for(const i of w){if(bd[i]===2)a++;else if(bd[i]===1)o++;}if(a&&o)continue;s+=a===3?6:a===2?2:o===3?-7:o===2?-2:0;}for(let r=0;r<6;r++)if(bd[r*7+3]===2)s+=2;return s;};
 const mm=(bd,dp,al,be,mx)=>{if(won(bd,2))return 1e5+dp;if(won(bd,1))return -1e5-dp;if(dp===0||bd.every(v=>v))return ev(bd);let best=mx?-1e9:1e9;for(const c of[3,2,4,1,5,0,6]){const i=drop(bd,c);if(i<0)continue;bd[i]=mx?2:1;const v=mm(bd,dp-1,al,be,!mx);bd[i]=0;if(mx){if(v>best)best=v;if(v>al)al=v;}else{if(v<best)best=v;if(v<be)be=v;}if(al>=be)break;}return best;};
 const play=c=>{const i=drop(b,c);if(i<0){S('lose');return;}b[i]=p+1;fall={i,y:0,v:p+1};S('hit');const w=won(b,p+1);if(w){winL=w;g.over=A.win(p);}else if(b.every(v=>v))g.over='DRAW!';else p=1-p;think=0;};
 const pos=i=>[76+(i%7)*28,64+((i/7)|0)*28];
 g.update=()=>{if(fall){fall.y+=.09+fall.y*.12;if(fall.y>=1){const[x,y]=pos(fall.i);fx.spark(x,y+8,'#ffffff',4,1.5);A.shake=2;fall=null;}}if(A.cpu&&p===1){if(++think>35){let best=-1e9,bc=3;const dp=[1,3,5][A.lvl];for(const c of[3,2,4,1,5,0,6]){const i=drop(b,c);if(i<0)continue;b[i]=2;const v=mm(b,dp,-1e9,1e9,false)+rnd(A.lvl?1:8);b[i]=0;if(v>best){best=v;bc=c;}}col=bc;play(bc);}return;}
  const NT=A.net&&A.net.on?A.net:null;// online: moves and the hover column come from the other browser
  if(NT){while(!fall&&!g.over&&NT.inbox.length){const m=NT.inbox.shift();if(p===NT.me)continue;if(m.h!=null)col=m.h;if(m.c!=null){col=m.c;play(m.c);}}if(p!==NT.me||fall||g.over)return;}
  const h=A.hit(NT?0:human(p));if(h.l)col=(col+6)%7;if(h.r)col=(col+1)%7;if(h.l||h.r){S('blip');NT&&NT.send({h:col});}if(h.a||h.d){if(NT){if(drop(b,col)<0)return;NT.send({c:col});}play(col);}};
 const disc=(x,y,v,r)=>{const cc=v===1?'#2fd6c3':'#ff4f9a';X.disc(x,y,r||11,X.rg(x-3,y-4,1,x,y,r||11,[X.lt(cc,1.5),cc,X.lt(cc,.5)]));A.c.strokeStyle=X.lt(cc,.6);A.c.lineWidth=1;A.c.beginPath();A.c.arc(x,y,(r||11)*.62,0,6.283);A.c.stroke();X.ell(x-3,y-4,3.5,2,'rgba(255,255,255,.5)',-.5);};
 g.draw=()=>{X.cache('fourbg',()=>{X.sky(['#1a1240','#0c0824']);X.glow(160,130,140,'#3a4aff',.2);X.vg(0,226,W,14,['#3a2a1a','#1a1008']);});const c=A.c;
  for(let i=0;i<42;i++){if(!b[i]||(fall&&fall.i===i))continue;const[x,y]=pos(i);disc(x,y,b[i]);}
  if(fall){const[x,y]=pos(fall.i),y0=34;disc(x,y0+(y-y0)*Math.min(1,fall.y),fall.v);}
  /* frame with holes (evenodd) */c.beginPath();if(c.roundRect)c.roundRect(60,46,200,174,8);else c.rect(60,46,200,174);for(let i=0;i<42;i++){const[x,y]=pos(i);c.moveTo(x+11.5,y);c.arc(x,y,11.5,0,6.283);}c.fillStyle=X.lg(0,46,0,220,['#4a6aff','#2b3bd6','#1a2490']);c.fill('evenodd');
  for(let i=0;i<42;i++){const[x,y]=pos(i);c.strokeStyle='rgba(0,0,30,.5)';c.lineWidth=1.2;c.beginPath();c.arc(x,y,11.6,.3,2.8);c.stroke();c.strokeStyle='rgba(255,255,255,.25)';c.beginPath();c.arc(x,y,11.6,3.5,5.9);c.stroke();}
  c.fillStyle='rgba(255,255,255,.2)';c.fillRect(66,48,188,2);X.vg(54,214,212,10,['#2b3bd6','#121a60']);
  if(winL){winL.forEach(i=>{const[x,y]=pos(i);X.glow(x,y,18,'#ffffff',.3+.2*Math.sin(A.t*.2));A.ring(x,y,12,'#ffffff');});}
  if(!g.over&&!fall){const hx=76+col*28,bob=Math.sin(A.t*.15)*2;disc(hx,32+bob,p+1,10);X.poly([[hx-4,45+bob],[hx+4,45+bob],[hx,49+bob]],p?'#ff4f9a':'#2fd6c3');}
  fx.draw();X.bar();A.hud2('','');turnTag(g.over?'':A.net&&A.net.on?(p===A.net.me?'YOUR MOVE':'WAITING FOR RIVAL'):A.nm(p)+' TO MOVE',p?K.p:K.c,4);};
 return g;}});

/* ---- TIC TAC TOE ---- */
A.add({id:'ttt',name:'TIC TAC TOE',cat:'BOARD',vs:1,how:'MOVE. A MARKS. 3 IN A ROW. BEST OF 5.',make(){
 const g={over:null,score:0},LN=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],fx=X.fx();let b,p,c={x:1,y:1},sc=[0,0],wait=0,msg='',think=0,first=0,age=Array(9).fill(0),wl=null;
 const reset=()=>{b=Array(9).fill(0);p=first;first=1-first;think=0;wl=null;};reset();const won=v=>LN.some(l=>l.every(i=>b[i]===v));
 const mm=mx=>{if(won(2))return 1;if(won(1))return -1;if(b.every(v=>v))return 0;let best=mx?-2:2;for(let i=0;i<9;i++)if(!b[i]){b[i]=mx?2:1;const v=mm(!mx);b[i]=0;best=mx?Math.max(best,v):Math.min(best,v);}return best;};
 const cx=i=>110+(i%3)*50,cy=i=>70+((i/3)|0)*50;
 const play=i=>{if(b[i])return;b[i]=p+1;age[i]=0;S('hit');const pc=p?'#ff4f9a':'#2fd6c3';fx.ring(cx(i),cy(i),pc,26,14);fx.spark(cx(i),cy(i),pc,8,1.8);A.shake=1.5;if(won(p+1)){wl=LN.find(l=>l.every(j=>b[j]===p+1));sc[p]++;msg=A.nm(p)+' TAKES IT';wait=80;S('score');A.shake=5;fx.flash(pc,6);wl.forEach((j,k)=>{fx.ring(cx(j),cy(j),'#ffffff',30,16+k*4);fx.spark(cx(j),cy(j),pc,12,2.6);});A.burst(cx(wl[1]),cy(wl[1]),pc,16,2.5);}else if(b.every(v=>v)){msg='DRAW';wait=80;fx.flash('#9fd8ff',4);}else p=1-p;think=0;};
 g.update=()=>{age=age.map(v=>v+1);if(wait>0){if(--wait===0){if(sc[0]>=3||sc[1]>=3)g.over=A.win(sc[0]>=3?0:1);else reset();}return;}
  if(A.cpu&&p===1){if(++think>30){const fr=[];b.forEach((v,i)=>{if(!v)fr.push(i);});let mv=fr[ri(fr.length)];if(Math.random()<[.45,.85,1][A.lvl]){let best=-2;for(const i of fr){b[i]=2;const v=mm(false)+rnd(.01);b[i]=0;if(v>best){best=v;mv=i;}}}play(mv);}return;}
  const h=A.hit(human(p));mvCur(h,c,3,3);if(h.a)play(c.y*3+c.x);};
 const mark=(v,x,y,k,a)=>{const cc=A.c;cc.globalAlpha=a;if(v===1){const k1=Math.min(1,k*2),k2=Math.max(0,(k-.5)*2),seg=(o,col,lw)=>{X.stroke([[x-14,y-14+o],[x-14+28*k1,y-14+28*k1+o]],col,lw);if(k2>0)X.stroke([[x+14,y-14+o],[x+14-28*k2,y-14+28*k2+o]],col,lw);};seg(3,'rgba(0,0,0,.45)',7);seg(0,'#0f8a7e',7);seg(-.6,'#5ff0e0',5);seg(-1.6,'rgba(230,255,252,.75)',1.4);}
   else{const arc=(o,col,lw)=>{cc.strokeStyle=col;cc.lineWidth=lw;cc.beginPath();cc.arc(x,y+o,13,-1.57,-1.57+6.283*k);cc.stroke();};arc(3,'rgba(0,0,0,.45)',7);arc(0,'#a82868',7);arc(-.6,'#ff7fc0',5);cc.lineWidth=1.4;cc.strokeStyle='rgba(255,236,246,.8)';cc.beginPath();cc.arc(x,y-1.4,12.6,-2.9,-2.9+Math.min(1.6,6.283*k));cc.stroke();}cc.globalAlpha=1;};
 g.draw=()=>{X.cache('tttbg2',()=>{X.sky(['#071526','#0c2a40','#050d18']);X.stars(60,7,0,0,150,.55);X.glow(160,110,170,'#1a7aa0',.28);X.glow(30,30,90,'#2fd6c3',.08);X.glow(290,30,90,'#ff4f9a',.08);X.vg(0,176,W,64,['rgba(47,214,195,0)','rgba(47,214,195,.1)']);X.grid(176,'rgba(120,220,255,.14)',0,7);
   X.shadow(160,206,96,9,.55);X.rr(76,38,168,168,16,X.lg(0,38,0,206,['#3a6a8e','#1c3a58','#10243a']));X.rr(79,41,162,162,14,X.lg(0,41,0,203,['#183650','#0c1e30']));X.rrs(76.5,38.5,167,167,16,'rgba(160,230,255,.45)',1);A.c.fillStyle='rgba(255,255,255,.22)';A.c.fillRect(92,39,136,1);
   for(let i=0;i<9;i++){const x=cx(i)-22,y=cy(i)-22;X.rr(x,y,44,44,8,X.lg(0,y,0,y+44,['#08141f','#122a40','#1a3a56']));X.rr(x,y,44,3,3,'rgba(0,0,0,.35)');A.c.fillStyle='rgba(160,230,255,.2)';A.c.fillRect(x+6,y+43,32,1);}
   for(let i=1;i<3;i++){X.glow(85+i*50,122,24,'#9fd8ff',.06);X.glow(160,47+i*50,24,'#9fd8ff',.06);}X.vignette(.5);});
  const pc=p?'#ff4f9a':'#2fd6c3';if(!wait&&A.gfx==='high')X.glow(p?300:20,120,70,pc,.1+.04*Math.sin(A.t*.1));
  b.forEach((v,i)=>{if(!v)return;const x=cx(i),y=cy(i),k=Math.min(1,age[i]/10),s=age[i]<14?1+.25*Math.sin(age[i]/14*3.14):1,col=v===1?'#2fd6c3':'#ff4f9a';X.glow(x,y,26,col,.28);A.c.save();A.c.translate(x,y);A.c.scale(s,s);mark(v,0,0,k,1);A.c.restore();});
  if(wl){const a=wl[0],z=wl[2],f=Math.min(1,(80-wait)/14),ex=cx(a)+(cx(z)-cx(a))*f,ey=cy(a)+(cy(z)-cy(a))*f,wc=b[a]===1?'#5ff0e0':'#ff7fc0';X.glow((cx(a)+ex)/2,(cy(a)+ey)/2,70,wc,.22);X.stroke([[cx(a),cy(a)],[ex,ey]],X.rgba(wc,.45),9);X.stroke([[cx(a),cy(a)],[ex,ey]],'#ffffff',3.5);X.glow(ex,ey,14,'#ffffff',.7);}
  if(!wait&&!(A.cpu&&p===1)){const i=c.y*3+c.x;if(!b[i])mark(p+1,cx(i),cy(i),1,.22+.08*Math.sin(A.t*.2));cursor(88+c.x*50,48+c.y*50,44,44,pc);}fx.draw();X.bar();A.hud2(sc[0],sc[1]);
  for(let q=0;q<2;q++)for(let k=0;k<3;k++){const x=q?W-14-k*11:14+k*11,on=k<sc[q],col=q?'#ff4f9a':'#2fd6c3';if(on){X.glow(x,25,7,col,.4);X.orb(x,25,3.6,col);}else X.disc(x,25,3,'rgba(255,255,255,.12)');}
  turnTag(wait?msg:A.nm(p)+' TO MOVE',wait?K.y:p?K.p:K.c,216);};
 return g;}});

/* ---- FLIP DISKS ---- */
A.add({id:'flip',name:'FLIP DISKS',cat:'BOARD',vs:1,how:'TRAP RIVAL DISCS TO FLIP THEM. MOST WINS.',make(){
 const g={over:null,score:0},DR=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],WT=[100,-10,10,5,5,10,-10,100,-10,-25,1,1,1,1,-25,-10,10,1,3,2,2,3,1,10,5,1,2,1,1,2,1,5],fx=X.fx(),PC=['#2fd6c3','#ff4f9a'];
 let b=Array(64).fill(0),p=0,c={x:2,y:3},think=0,pass=0,ft=Array(64).fill(0),dp=Array(64).fill(0),last=-1,bump=[0,0];b[27]=b[36]=2;b[28]=b[35]=1;const wt=i=>{const r=(i/8)|0;return WT[(r<4?r:7-r)*8+i%8];};
 const qx=i=>81+(i%8)*23,qy=i=>39+((i/8)|0)*23,cnt=v=>b.filter(q=>q===v).length;
 const flips=(bd,i,v)=>{if(bd[i])return[];const out=[],x0=i%8,y0=(i/8)|0;for(const d of DR){const ln=[];let x=x0+d[0],y=y0+d[1];while(x>=0&&y>=0&&x<8&&y<8&&bd[y*8+x]===3-v){ln.push(y*8+x);x+=d[0];y+=d[1];}if(ln.length&&x>=0&&y>=0&&x<8&&y<8&&bd[y*8+x]===v)out.push(...ln);}return out;};
 const moves=(bd,v)=>{const m=[];for(let i=0;i<64;i++){const f=flips(bd,i,v);if(f.length)m.push([i,f]);}return m;};
 const finish=()=>{const a=cnt(1),z=cnt(2);g.over=a===z?'DRAW!':A.win(a>z?0:1);A.confetti();};
 const play=(i,f)=>{b[i]=p+1;dp[i]=10;last=i;f.forEach((j,k)=>{b[j]=p+1;ft[j]=14+k*3;});S('hit');fx.ring(qx(i),qy(i),PC[p],16,14);bump[p]=10;if(f.length>=4){fx.pop(qx(i),qy(i)-12,'x'+f.length,K.y);}if(f.length>=5){A.shake=5;fx.flash(PC[p],5);}p=1-p;think=0;if(!moves(b,p+1).length){p=1-p;pass=60;if(!moves(b,p+1).length)finish();}};
 g.update=()=>{for(let i=0;i<64;i++){if(ft[i]){ft[i]--;if(ft[i]===7){fx.spark(qx(i),qy(i),PC[b[i]-1],4,1.4);}}if(dp[i]){dp[i]--;if(dp[i]===2){fx.spark(qx(i),qy(i)+4,'#d8ffe0',6,1.6);}}}bump=bump.map(v=>v?v-1:0);if(pass>0)pass--;if(A.cpu&&p===1){if(++think>40){const ms=moves(b,2);let best=-1e9,mv=ms[0];for(const m of ms){let v=wt(m[0])+m[1].length*(A.lvl===0?3:1)+rnd(A.lvl===0?30:3);if(A.lvl===2){const nb=b.slice();nb[m[0]]=2;m[1].forEach(j=>nb[j]=2);let worst=0;for(const o of moves(nb,1))worst=Math.max(worst,wt(o[0])+o[1].length);v-=worst;}if(v>best){best=v;mv=m;}}play(mv[0],mv[1]);}return;}
  const h=A.hit(human(p));mvCur(h,c,8,8);if(h.a){const f=flips(b,c.y*8+c.x,p+1);if(f.length)play(c.y*8+c.x,f);else{S('lose');A.shake=3;}}};
 /* glossy two-sided disc: top colour, underside colour (shows on the rim), horizontal squash sx, lift */
 const disk=(x,y,top,bot,sx,lift,a)=>{const cx=A.c;X.shadow(x+1+lift*.3,y+2.5+lift*.4,(8.4-lift*.25)*Math.max(.15,sx),6.6-lift*.25,.4-lift*.03);cx.save();if(a!==undefined)cx.globalAlpha=a;cx.translate(x,y-lift);cx.scale(Math.max(.06,sx),1);X.disc(0,2,8.4,X.lt(bot,.38));X.disc(0,1,8.3,X.lt(bot,.8));X.disc(0,0,8,X.rg(-3,-3.5,.5,0,0,8,[X.lt(top,1.6),top,X.lt(top,.55)]));cx.strokeStyle='rgba(0,0,0,.2)';cx.lineWidth=.8;cx.beginPath();cx.arc(0,0,5.3,0,6.2832);cx.stroke();cx.strokeStyle='rgba(255,255,255,.18)';cx.beginPath();cx.arc(0,.6,5.3,0,3.1416);cx.stroke();X.ell(-2.6,-3.6,3.4,1.9,'rgba(255,255,255,.7)',-.5);X.disc(3,3.2,.9,'rgba(255,255,255,.35)');cx.restore();if(sx<.3){X.rr(x-1.3,y-lift-8,2.6,18,1.2,X.lg(x-1.3,0,x+1.3,0,[X.lt(bot,.5),'#f4f4f4',X.lt(top,.5)]));}};
 const tray=(x,i)=>{const on=p===i&&!g.over,n=cnt(i+1),col=PC[i],pu=.5+.5*Math.sin(A.t*.12),by=bump[i];if(on){X.glow(x+25,104,46,col,.16+pu*.12);X.rrs(x+.5,60.5,49,111,6,X.rgba(col,.6+pu*.4),1.5);}
  disk(x+25,88-by*.4,col,PC[1-i],1,2+by*.4);T(''+n,x+25,108,on?'#ffffff':X.lt(col,1.3),3,'c');T(A.nm(i),x+25,134,col,1,'c');X.meter(x+7,148,36,6,n/Math.max(1,cnt(1)+cnt(2)),col);if(on&&A.cpu&&i===1&&!pass){for(let k=0;k<3;k++)X.disc(x+19+k*6,161,1.3,X.rgba(col,.35+.65*((A.t/8|0)%3===k)));}};
 g.draw=()=>{X.cache('flipbg2',()=>{X.wood(0,0,W,H,'#3a2214',1);X.vg(0,0,W,H,['rgba(0,0,0,.05)','rgba(0,0,0,.45)']);X.glow(160,70,230,'#ffcf90',.22);X.vignette(.6);
   X.rr(63,23,198,198,9,'rgba(0,0,0,.55)');X.rr(61,19,198,198,9,X.lg(61,19,259,217,['#e0a462','#b2703a','#7a4420','#55301a']));const cx=A.c;cx.save();cx.beginPath();cx.rect(63,19,194,198);cx.clip();cx.globalAlpha=.22;for(let k=0;k<30;k++){cx.strokeStyle=k%2?'#2a1406':'#ffe0b0';cx.lineWidth=.7;cx.beginPath();const yy=20+k*6.7+Math.sin(k)*2;cx.moveTo(61,yy);cx.bezierCurveTo(120,yy+Math.sin(k*1.7)*5,200,yy-Math.cos(k*1.3)*5,259,yy+2);cx.stroke();}cx.restore();
   X.rrs(61.5,19.5,197,197,9,'rgba(255,230,190,.5)',1);X.rrs(62.5,20.5,195,195,8,'rgba(0,0,0,.25)',1);X.rr(65,23,190,190,4,'rgba(30,14,4,.9)');X.rr(66,24,188,188,3,X.lg(0,24,0,212,['#2a1408','#5a3216']));
   X.rr(68,26,184,184,2,X.rg(150,90,10,160,118,140,['#2ea258','#1c7538','#0e4620']));for(let k=0;k<1400;k++){const sx=68+((k*73.13)%184),sy=26+((k*41.77+k*k*.013)%184);cx.fillStyle=k%3?'rgba(0,20,0,.13)':'rgba(190,255,190,.08)';cx.fillRect(sx,sy,.7,.7);}
   for(let k=0;k<=8;k++){const z=68+k*23;cx.fillStyle='rgba(0,26,8,.55)';cx.fillRect(z,26,2,184);cx.fillRect(68,z-42,184,2);cx.fillStyle='rgba(180,255,190,.07)';if(k<8){cx.fillRect(z+2,26,.6,184);cx.fillRect(68,z-40,184,.6);}}
   X.vg(68,26,184,6,['rgba(0,0,0,.4)','rgba(0,0,0,0)']);X.hg(68,26,6,184,['rgba(0,0,0,.35)','rgba(0,0,0,0)']);for(const[x,y]of[[115.5,73.5],[207.5,73.5],[115.5,165.5],[207.5,165.5]]){X.disc(x,y,2.2,'#0b3a18');X.disc(x-.3,y-.3,1,'rgba(160,255,170,.25)');}
   for(const x of[4,266]){X.rr(x+1,62,50,112,7,'rgba(0,0,0,.45)');X.rr(x,58,50,112,7,X.lg(0,58,0,170,['#5a3418','#3a200c']));X.rr(x+3,61,44,106,5,X.lg(0,61,0,167,['rgba(0,0,0,.45)','rgba(0,0,0,.25)']));X.rrs(x+.5,58.5,49,111,7,'rgba(255,220,170,.25)',1);}});
  tray(4,0);tray(266,1);
  const mine=!(A.cpu&&p===1)&&!g.over,ci=c.y*8+c.x,cf=mine?flips(b,ci,p+1):[],pu=.5+.5*Math.sin(A.t*.15);
  for(let i=0;i<64;i++){const x=qx(i),y=qy(i);if(b[i]){const v=b[i]-1,f=ft[i],d=dp[i];if(d){const k=d/10;disk(x,y,PC[v],PC[1-v],1+k*.25,k*k*16);}else if(f>14)disk(x,y,PC[1-v],PC[v],1,0);else if(f>0){const t=1-f/14,sx=Math.abs(Math.cos(t*3.1416)),old=t<.5;disk(x,y,old?PC[1-v]:PC[v],old?PC[v]:PC[1-v],sx,Math.sin(t*3.1416)*6);}else disk(x,y,PC[v],PC[1-v],1,0);
    if(i===last&&!f&&!d)X.disc(x,y,1.6,'rgba(255,255,255,.55)');if(cf.includes(i)){A.c.strokeStyle=X.rgba(PC[p],.5+pu*.5);A.c.lineWidth=1.4;A.c.beginPath();A.c.arc(x,y,9.5,0,6.2832);A.c.stroke();}}
   else if(mine&&flips(b,i,p+1).length){if(i===ci)disk(x,y,PC[p],PC[1-p],1,1+pu,.55);else{X.glow(x,y,8,PC[p],.12+pu*.12);X.disc(x,y,3+pu*.6,X.rgba(PC[p],.3+pu*.15));X.disc(x,y,1.4,'rgba(255,255,255,.35)');}}}
  if(mine){cursor(70+c.x*23,28+c.y*23,21,21,cf.length?PC[p]:'#ff6a5a');if(cf.length)X.ot('+'+cf.length,qx(ci),qy(ci)-19,K.y,1,'c');}
  fx.draw();X.bar();A.hud2(cnt(1),cnt(2));turnTag(pass>0?A.nm(1-p)+' HAD NO MOVE':A.nm(p)+' TO MOVE',p?K.p:K.c,221);};
 return g;}});

/* ---- POWER TILES ---- */
A.add({id:'tiles',name:'POWER TILES',cat:'PUZZLE',how:'SLIDE. MATCHING TILES MERGE.',make(){
 const g={over:null,score:0},fx=X.fx(),TC=['#3a3260','#eee4da','#ede0c8','#f2b179','#f59563','#f67c5f','#f65e3b','#edcf72','#edcc61','#edc850','#edc53f','#edc22e','#3c3a32'];let b=Array(16).fill(0),pop=Array(16).fill(0),best=0,bump={d:'l',t:0};
 const add=()=>{const e=[];b.forEach((v,i)=>{if(!v)e.push(i);});if(e.length){const i=e[ri(e.length)];b[i]=Math.random()<.9?2:4;pop[i]=-8;}};add();add();
 const slide=(bd,d)=>{let moved=false,gain=0;for(let n=0;n<4;n++){const idx=[0,1,2,3].map(i=>d==='l'?n*4+i:d==='r'?n*4+3-i:d==='u'?i*4+n:(3-i)*4+n),v=idx.map(i=>bd[i]).filter(x=>x),o=[];for(let i=0;i<v.length;i++){if(v[i]===v[i+1]){o.push(v[i]*2);gain+=v[i]*2;i++;}else o.push(v[i]);}while(o.length<4)o.push(0);idx.forEach((i,j)=>{if(bd[i]!==o[j])moved=true;bd[i]=o[j];});}return moved?gain+1:0;};
 g.update=()=>{pop=pop.map(v=>v>0?v-1:v<0?v+1:0);if(bump.t)bump.t--;const h=A.hit(0);for(const d of['l','r','u','d'])if(h[d]){const prev=b.slice(),r=slide(b,d);if(r){g.score+=r-1;const mx=Math.max(...b);if(r>1){const cnt={};prev.forEach(v=>{if(v)cnt[v]=(cnt[v]||0)+1;});b.forEach((v,i)=>{if(v&&v!==prev[i]&&v>=4&&cnt[v/2]>=2&&!(prev[i]===v)){pop[i]=8;const x=78+(i%4)*42+19,y=42+((i/4)|0)*42+19,tc=TC[Math.min(12,Math.log2(v))];fx.spark(x,y,tc,v>=64?12:6,v>=64?2.6:1.8);fx.ring(x,y,X.lt(tc,1.3),v>=64?30:22,12);A.burst(x,y,tc,v>=128?10:4,1.6);if(v>=128)A.shake=Math.max(A.shake,3);}});if(mx>best&&mx>=64){best=mx;fx.pop(160,26,mx+'!',K.y);fx.flash('#ffe8a0',6);A.shake=4;}}add();bump={d,t:6};S(r>1?'coin':'blip');if(!['l','r','u','d'].some(x=>slide(b.slice(),x)))g.over='NO MOVES LEFT';}break;}};
 g.draw=()=>{X.cache('tilesbg2',()=>{X.sky(['#2a1e56','#1a1238','#0b0820']);X.stars(50,4,0,0,170,.5);X.glow(160,124,150,'#7a5aff',.2);X.glow(40,220,90,'#f59563',.08);X.glow(285,30,90,'#edc22e',.07);X.vg(0,184,W,56,['rgba(122,90,255,0)','rgba(122,90,255,.12)']);X.grid(184,'rgba(160,130,255,.14)',0,6);
   X.shadow(160,220,100,8,.55);X.rr(68,32,184,184,12,X.lg(0,32,0,216,['#6a5ea8','#463c7c','#2a2452']));X.rr(72,36,176,176,9,X.lg(0,36,0,212,['#3a3268','#2a2452']));X.rrs(68.5,32.5,183,183,12,'rgba(220,200,255,.4)',1);A.c.fillStyle='rgba(255,255,255,.25)';A.c.fillRect(82,33,156,1);
   for(let i=0;i<16;i++){const x=78+(i%4)*42,y=42+((i/4)|0)*42;X.rr(x,y,38,38,6,X.lg(0,y,0,y+38,['rgba(8,4,24,.6)','rgba(30,24,64,.5)']));X.rr(x,y,38,3,3,'rgba(0,0,0,.3)');A.c.fillStyle='rgba(200,180,255,.12)';A.c.fillRect(x+5,y+37,28,1);}X.vignette(.5);});
  const bd={l:[-1,0],r:[1,0],u:[0,-1],d:[0,1]}[bump.d],bk=bump.t?Math.sin(bump.t/6*3.14)*2.2:0,free=b.filter(v=>!v).length;
  if(free<=2&&!g.over){const a=(.25+.2*Math.sin(A.t*.2)).toFixed(2);X.rrs(67.5,31.5,185,185,12,'rgba(255,79,109,'+a+')',2);}
  b.forEach((v,i)=>{if(!v)return;const n=Math.min(12,Math.log2(v)),x=78+(i%4)*42+bd[0]*bk,y=42+((i/4)|0)*42+bd[1]*bk,pv=pop[i],s=pv<0?1+pv/10:1+pv*.03,col=TC[n],cx=x+19,cy=y+19,w=38*s;
   if(n>=6&&A.gfx!=='off')X.glow(cx,cy,26+n*1.5,col,.22+.06*Math.sin(A.t*.1+i));X.rr(cx-w/2+1,cy-w/2+3,w,w,6,'rgba(0,0,0,.35)');X.rr(cx-w/2,cy-w/2,w,w,6,X.lg(0,cy-w/2,0,cy+w/2,[X.lt(col,1.25),col,X.lt(col,.72)]));A.c.fillStyle='rgba(255,255,255,.32)';A.c.fillRect(cx-w/2+5,cy-w/2+2,w-10,2);A.c.fillStyle='rgba(0,0,0,.18)';A.c.fillRect(cx-w/2+5,cy+w/2-2,w-10,1.5);X.rrs(cx-w/2+.5,cy-w/2+.5,w-1,w-1,6,'rgba(0,0,0,.3)',1);
   if(n>=7&&A.gfx==='high'){const sx=cx-w/2+((A.t*1.2+i*17)%70)-16;if(sx>cx-w/2&&sx<cx+w/2-6){A.c.fillStyle='rgba(255,255,255,.22)';A.c.fillRect(sx,cy-w/2+3,4,w-6);}}
   if(s>.5){const sc=v>999?1:2,ty=cy-(v>999?3:5);if(n<=2)T(v,cx,ty,'#6a5a4a',sc,'c');else X.ot(v,cx,ty,'#ffffff',sc,'c');}});
  fx.draw();X.bar('SCORE '+g.score,'BEST '+Math.max(...b),'',K.y,'#fff3d6');T('ARROWS SLIDE',160,224,'#8d86b8',1,'c');};
 return g;}});

/* ---- MINE FIELD ---- */
A.add({id:'mines',name:'MINE FIELD',cat:'PUZZLE',how:'A DIGS. B FLAGS. NUMBERS = NEARBY MINES. EVERY SAFE CELL SCORES.',make(){
 const g={over:null,score:0},GW=16,GH=10,NM=26,CS=18,OX=16,OY=36,fx=X.fx();let mine=null,open=Array(GW*GH).fill(0),flag=Array(GW*GH).fill(0),c={x:8,y:5},CU=c,t=0,left=GW*GH-NM,boomI=-1,boomT=0,chain=[];
 const nb=i=>{const o=[],x=i%GW,y=(i/GW)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if((dx||dy)&&nx>=0&&ny>=0&&nx<GW&&ny<GH)o.push(ny*GW+nx);}return o;};const cnt=i=>nb(i).filter(j=>mine[j]).length;
 const rev=i=>{const st=[i];let n=0;while(st.length){const j=st.pop();if(open[j]||flag[j])continue;open[j]=1+((Math.abs((j%GW)-(i%GW))+Math.abs(((j/GW)|0)-((i/GW)|0)))*2);left--;n++;if(cnt(j)===0)st.push(...nb(j));}return n;};
 g.update=()=>{if(boomT){boomT--;const k=60-boomT;chain.forEach(q=>{if(q.t===k){open[q.i]=1;const x=OX+(q.i%GW)*CS+8.5,y=OY+((q.i/GW)|0)*CS+8.5;fx.spark(x,y,K.o,8,2.5);fx.debris(x,y,'#5a4020',5,2);fx.ring(x,y,'#ffcf3f',14,10);if(k%4===0){S('hit');A.shake=4;}}});if(!boomT)g.over='BOOM!';return;}if(mine&&!g.over)t++;for(let i=0;i<open.length;i++)if(open[i]>1)open[i]--;const h=A.hit(0);mvCur(h,c,GW,GH);const i=c.y*GW+c.x;if(h.b&&!open[i]){flag[i]^=1;S('blip');if(flag[i])fx.ring(OX+c.x*CS+8.5,OY+c.y*CS+8.5,K.r,12,10);}
  if(h.a&&!flag[i]&&!open[i]){if(!mine){mine=Array(GW*GH).fill(0);const safe=nb(i).concat(i);let n=0;while(n<NM){const j=ri(GW*GH);if(!mine[j]&&!safe.includes(j)){mine[j]=1;n++;}}}
   if(mine[i]){open[i]=1;boomI=i;boomT=60;chain=[];for(let j=0;j<GW*GH;j++)if(mine[j]&&j!==i&&!flag[j])chain.push({i:j,t:Math.min(55,4+Math.round(Math.hypot((j%GW)-c.x,((j/GW)|0)-c.y)*3))});S('boom');A.shake=10;fx.debris(OX+c.x*CS+8.5,OY+c.y*CS+8.5,'#5a4020',14,3);const x=OX+c.x*CS+8.5,y=OY+c.y*CS+8.5;fx.spark(x,y,K.o,24,3.5);fx.ring(x,y,'#ffffff',40);fx.flash(K.r,12);return;}const n=rev(i);g.score+=n;S('hit');if(n>6){fx.ring(OX+c.x*CS+8.5,OY+c.y*CS+8.5,'#9fd0ff',50,20);fx.pop(OX+c.x*CS+8.5,OY+c.y*CS-4,'+'+n,K.y);}else fx.debris(OX+c.x*CS+8.5,OY+c.y*CS+8.5,'#5aa040',4,1.5);if(left===0){g.score+=Math.max(50,1500-(t/60|0)*5);g.over='FIELD CLEARED! WIN';A.confetti();}}};
 const NC=['#1a5ad8','#1a7a2a','#d81a2a','#5a1aa8','#a8401a','#0a7a8a','#202020','#5a5a5a'];
 g.draw=()=>{X.cache('minesbg3',()=>{const cc=A.c;
   // a sunlit meadow on the edge of an old farm: mown stripes, wildflowers, a split-rail fence and a dry-stone border
   X.turf(0,0,W,H,'#4a8a34','#55973c',12,1);for(let i=0;i<520;i++){const x=(i*97)%W,y=(i*53+i*i)%H;cc.fillStyle=i%3?'rgba(170,230,110,.3)':'rgba(10,40,10,.28)';cc.fillRect(x,y,1,2.5);cc.fillRect(x+2,y+1,1,2);}
   for(let i=0;i<40;i++){const x=(i*131+11)%W,y=(i*89+7)%H;if(x>OX-8&&x<OX+GW*CS+8&&y>OY-10&&y<OY+GH*CS+10)continue;const col=['#ffffff','#ffd84a','#ff8ac8','#b48aff'][i%4];for(const[a,b2]of[[0,-1.3],[1.3,0],[0,1.3],[-1.3,0]])X.disc(x+a,y+b2,1,col);X.disc(x,y,.7,'#ffb020');}
   cc.fillStyle=X.rg(60,20,10,80,40,300,['rgba(255,240,170,.22)','rgba(255,240,170,0)']);cc.fillRect(0,0,W,H);
   X.rr(OX-6,OY-6,GW*CS+11,GH*CS+11,6,'rgba(0,0,0,.28)');
   for(let x=OX-10;x<OX+GW*CS+10;x+=12){for(const y of[OY-9,OY+GH*CS+5]){X.ell(x+6,y+3,7,4.5,X.lg(0,y-2,0,y+8,['#d8cdb0','#a09478','#6a6048']));cc.fillStyle='rgba(120,170,70,.5)';cc.fillRect(x+3,y-1,4,1);cc.fillStyle='rgba(0,0,0,.25)';cc.fillRect(x+5,y+1,2,4);}}for(let y=OY-4;y<OY+GH*CS+4;y+=10)for(const x of[OX-9,OX+GW*CS+3]){X.ell(x+3,y+5,4.5,6,X.lg(0,y,0,y+10,['#d8cdb0','#a09478','#6a6048']));}
   X.rr(OX-3,OY-3,GW*CS+5,GH*CS+5,3,'#3a2a14');
   // split-rail fence along the top edge
   for(let x=4;x<W;x+=38){X.rr(x,20,4,13,1,X.lg(x,0,x+4,0,['#a87a4a','#6a4a28']));}X.rr(0,23,W,2.5,1,'#9a6e40');X.rr(0,29,W,2.5,1,'#8a6036');cc.fillStyle='rgba(255,230,180,.25)';cc.fillRect(0,23,W,.7);cc.fillRect(0,29,W,.7);
   X.vignette(.35);});const c=A.c,pu=.5+.5*Math.sin(A.t*.2);
  for(let i=0;i<GW*GH;i++){const x=OX+(i%GW)*CS,y=OY+((i/GW)|0)*CS,ck=((i%GW)+((i/GW)|0))%2;if(open[i]===1){c.fillStyle=X.lg(0,y,0,y+CS,ck?['#b08a58','#c8a06a']:['#a8824e','#bf9862']);c.fillRect(x,y,CS-1,CS-1);c.fillStyle='rgba(70,40,10,.3)';c.fillRect(x+(i*7)%12+2,y+(i*5)%12+3,2,1.2);c.fillRect(x+(i*11)%13+2,y+(i*3)%11+4,1,1);c.fillStyle='rgba(255,240,200,.25)';c.fillRect(x+(i*5)%13+2,y+(i*13)%12+3,1.4,1);c.fillStyle='rgba(40,20,0,.35)';c.fillRect(x,y,CS-1,2);c.fillRect(x,y,1.5,CS-1);c.fillStyle='rgba(255,230,180,.18)';c.fillRect(x,y+CS-2,CS-1,1);
    if(mine&&mine[i]){c.fillStyle=i===boomI?'#ff4f6d':'#6a3020';c.fillRect(x,y,CS-1,CS-1);X.disc(x+8.5,y+8.5,7,'rgba(30,10,0,.5)');for(let a=0;a<4;a++)X.stroke([[x+8.5+Math.cos(a*.785)*6,y+8.5+Math.sin(a*.785)*6],[x+8.5-Math.cos(a*.785)*6,y+8.5-Math.sin(a*.785)*6]],'#222',1.2);X.orb(x+8.5,y+8.5,4.2,'#333');}else{const n=cnt(i);if(n)T(n,x+8.5,y+4,NC[n-1],2,'c',1);}}
   else{const pop=open[i]>1?open[i]*.4:0,X0=x+pop/2,Y0=y+pop/2,w=CS-1-pop;X.rr(X0,Y0+1,w,w,3,'#2a5a1a');X.rr(X0,Y0,w,w-1,3,X.lg(0,Y0,0,Y0+w,ck?['#86d05a','#5aa83c','#4a9030']:['#7cc650','#52a036','#44882a']));c.fillStyle='rgba(255,255,220,.3)';c.fillRect(X0+2,Y0+1,w-4,1);c.fillStyle='rgba(30,80,10,.55)';for(let k=0;k<3;k++){const bx=X0+3+((i*5+k*7)%(w-6));c.fillRect(bx,Y0+w-6-(k%2)*2,1,4);}c.fillStyle='rgba(210,255,160,.55)';c.fillRect(X0+4+(i*3)%8,Y0+8,1,3);c.fillRect(X0+6+(i*3)%8,Y0+7,1,4);if(!flag[i]&&(i*2654435761>>>0)%13===0){for(const[a,b2]of[[0,-1.2],[1.2,0],[0,1.2],[-1.2,0]])X.disc(X0+12+a,Y0+5+b2,.9,(i%3)?'#ffffff':'#ffd84a');X.disc(X0+12,Y0+5,.6,'#ff9a20');}if(flag[i]){const w=Math.sin(A.t*.18+i)*1.2;X.ell(x+8,y+15,3.5,1.2,'rgba(0,0,0,.35)');c.fillStyle='#eee';c.fillRect(x+7,y+3,1.2,12);X.poly([[x+8.2,y+3],[x+11,y+4.5+w*.5],[x+14.5,y+5.5+w],[x+8.2,y+9]],X.lg(x+8,0,x+14,0,['#ff7080','#d01030']));}
    if(g.over&&mine&&mine[i]&&!flag[i])X.orb(x+8.5,y+8.5,3.5,'#333');}}
  if(!g.over&&!boomT)cursor(OX+CU.x*CS-1,OY+CU.y*CS-1,CS+1,CS+1,'#ffcf3f');fx.draw();X.bar('','');for(let a=0;a<4;a++)X.stroke([[12+Math.cos(a*.785)*6.5,8+Math.sin(a*.785)*6.5],[12-Math.cos(a*.785)*6.5,8-Math.sin(a*.785)*6.5]],'#6a6a7a',1.4);X.orb(12,8,4.6,'#4a4a5a');X.ot(''+(NM-flag.filter(v=>v).length),22,4,K.r,2);
  const tt=t/60|0;X.disc(W-56,8,6,'#e8e8f0');X.disc(W-56,8,4.6,'#2a2a3a');X.stroke([[W-56,8],[W-56+Math.cos(tt*.1047-1.57)*3.5,8+Math.sin(tt*.1047-1.57)*3.5]],'#ffcf3f',1);c.fillStyle='#e8e8f0';c.fillRect(W-57,0,2,2);X.ot(''+tt,W-6,4,K.w,2,'r');if(left<10&&!g.over)T('ONLY '+left+' LEFT!',160,6,K.y,1,'c');
  T('A DIG   B FLAG',160,226,'#f0ffe0',1,'c');if(boomT){c.globalAlpha=Math.min(1,(60-boomT)/20)*.25*pu;c.fillStyle='#ff2020';c.fillRect(0,0,W,H);c.globalAlpha=1;X.ot('BOOM!',160,110,K.o,3,'c');}};
 return g;}});

const CRATES=[['#######','#     #','# .$@ #','#     #','#######'],['########','#  .   #','# $$ . #','#  @   #','########'],['#########','#   #   #','# $ # . #','#   $ . #','# @ #   #','#########'],[' #######','##  .  #','# $ #$ #','# .$  .#','##  @ ##',' ###### '],['##########','#  .  #  #','# $$$    #','# .@. #  #','#     #  #','##########'],
 ['#######','#. $  #','# ### #','# $ . #','#  @  #','#######'],['#######','#.    #','# #$# #','#. $@ #','#######'],['########','#   #  #','# $ . $#','#.$@$ .#','#  .   #','########']];
A.CRATES=CRATES;
/* ---- CRATE PUSHER (rebuilt round 23: lamp-lit warehouse, raised walls, wooden crates, undo) ---- */
A.add({id:'crates',name:'CRATE PUSHER',cat:'PUZZLE',low:1,tags:'sokoban box pushing warehouse level editor workshop share codes',how:'PUSH EVERY CRATE ONTO A YELLOW BAY. A UNDOES A MOVE, B RESETS THE ROOM. BUILD YOUR OWN IN THE CRATE WORKSHOP.',make(){
 // round 49: a room from the Crate Workshop (workshop/) arrives as this.custom = {rooms:[[rows]], name, by, id}
 const cu=this&&this.custom&&Array.isArray(this.custom.rooms)&&this.custom.rooms.length?this.custom:null,ROOMS=cu?cu.rooms:CRATES;
 const g={over:null,score:0},fx=X.fx();let CS=22,WH=5;let li=0,m,p,bx,wait=0,face=1,step=0,bump=0,moves=0,pushes=0,hist=[],inside,dust=[],clr=0;for(let i=0;i<26;i++)dust.push({x:Math.random()*W,y:Math.random()*H,v:.05+Math.random()*.15,s:Math.random()*6});
 const load=()=>{const wd=Math.max(...ROOMS[li].map(r=>r.length));m=ROOMS[li].map(r=>r.padEnd(wd,' ').split(''));CS=Math.max(12,Math.min(22,Math.floor(300/wd),Math.floor(188/m.length)));WH=Math.max(3,Math.round(CS*5/22));bx=[];m.forEach((r,y)=>r.forEach((ch,x)=>{if(ch==='@'||ch==='+'){p={x,y};r[x]=ch==='+'?'.':' ';}if(ch==='$'){bx.push({x,y,ox:0,oy:0,gl:0});r[x]=' ';}if(ch==='*'){bx.push({x,y,ox:0,oy:0,gl:0});r[x]='.';}}));inside=new Set();const st=[[p.x,p.y]];while(st.length){const[x,y]=st.pop(),k=x+','+y;if(inside.has(k)||!m[y]||m[y][x]===undefined||m[y][x]==='#')continue;inside.add(k);st.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);}moves=pushes=0;hist=[];clr=0;};load();
 const at=(x,y)=>(m[y]&&m[y][x])||'#',box=(x,y)=>bx.find(b=>b.x===x&&b.y===y),wall=(x,y)=>at(x,y)==='#'||(at(x,y)===' '&&!inside.has(x+','+y));
 g._lv=()=>({get p(){return p;},get bx(){return bx;},get li(){return li;},set li(v){li=v;load();}});
 g.update=()=>{if(bump)bump--;dust.forEach(d=>{d.y+=d.v;d.x+=Math.sin(A.t*.01+d.s)*.08;if(d.y>H)d.y=0;});bx.forEach(b=>{b.ox*=.6;b.oy*=.6;if(b.gl>0)b.gl--;});
  if(wait>0){clr++;if(--wait===0){li++;if(li>=ROOMS.length){g.over=cu?'ROOM SOLVED! WIN':'ALL CRATES HOME! WIN';A.confetti();}else load();}return;}const h=A.hit(0);if(h.b){load();S('lose');fx.flash('#ffcf3f',4);return;}
  if(h.a&&hist.length){const s=hist.pop();p={x:s.p.x,y:s.p.y};s.bx.forEach((q,i)=>{bx[i].x=q.x;bx[i].y=q.y;});moves=s.mv;pushes=s.pu;S('blip');fx.spark(CX(p.x),CY(p.y)-6,'#9fd8ff',5,1.2);return;}
  const d=h.l?[-1,0]:h.r?[1,0]:h.u?[0,-1]:h.d?[0,1]:null;if(!d)return;if(d[0])face=d[0];const nx=p.x+d[0],ny=p.y+d[1];if(wall(nx,ny)){bump=6;S('hit');return;}const b=box(nx,ny);
  if(b&&(wall(nx+d[0],ny+d[1])||box(nx+d[0],ny+d[1]))){bump=6;S('hit');return;}hist.push({p:{x:p.x,y:p.y},bx:bx.map(q=>({x:q.x,y:q.y})),mv:moves,pu:pushes});if(hist.length>200)hist.shift();
  if(b){b.x+=d[0];b.y+=d[1];b.ox=-d[0]*CS;b.oy=-d[1]*CS;pushes++;S('hit');fx.debris(CX(nx)-d[0]*8,CY(ny)+6,'#c8b088',3,1);if(at(b.x,b.y)==='.'){b.gl=24;S('coin');fx.spark(CX(b.x),CY(b.y)-4,'#3ddc84',10,2);fx.ring(CX(b.x),CY(b.y)-4,'#3ddc84',16,12);}}else S('blip');p.x=nx;p.y=ny;step++;moves++;
  if(bx.every(q=>at(q.x,q.y)==='.')){wait=80;const bon=Math.max(100,1000-moves*10);g.score+=bon;S('score');fx.flash('#ffffff',8);fx.pop(160,40,'+'+bon,'#ffcf3f');}};
 let OX=0,OY=0;const CX=x=>OX+x*CS+CS/2,CY=y=>OY+y*CS+CS/2;
 const bg=()=>{const c=A.c;X.sky(['#1a1622','#100c16','#08060c']);
  for(let i=0;i<6;i++){const x=i*58-8;c.fillStyle='#16121e';c.fillRect(x,40,46,200);for(let s=0;s<5;s++){const y=58+s*38;c.fillStyle='#2a2430';c.fillRect(x,y,46,3);for(let k=0;k<3;k++){const bw=10+((i*7+s*3+k*5)%6),bx_=x+3+k*14;if((i+s+k)%4===0)continue;X.vg(bx_,y-bw*.8,bw,bw*.8,['#6a5034','#4a3420']);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(bx_,y-bw*.45,bw,1);}}c.fillStyle='#3a3240';c.fillRect(x,40,2,200);c.fillRect(x+44,40,2,200);}
  c.fillStyle='rgba(8,6,12,.55)';c.fillRect(0,0,W,H);
  for(const lx of[64,160,256]){X.stroke([[lx,0],[lx,14]],'#2a2630',1);X.poly([[lx-9,20],[lx-5,14],[lx+5,14],[lx+9,20]],'#3a3a48');c.globalCompositeOperation='lighter';X.poly([[lx-8,20],[lx+8,20],[lx+60,H],[lx-60,H]],X.lg(0,20,0,H,['rgba(255,214,150,.12)','rgba(255,214,150,0)']));c.globalCompositeOperation='source-over';X.ell(lx,20.5,7,1.6,'#fff0c8');X.glow(lx,22,26,'#ffd896',.5);}
  X.vg(0,214,W,26,['rgba(0,0,0,0)','rgba(0,0,0,.5)']);
  m.forEach((r,y)=>r.forEach((ch,x)=>{if(!inside.has(x+','+y))return;const X0=OX+x*CS,Y0=OY+y*CS,k=((x*73856093)^(y*19349663))>>>0;c.fillStyle=X.lg(X0,Y0,X0+CS,Y0+CS,[(x+y)%2?'#5c5664':'#56505e','#4a4452']);c.fillRect(X0,Y0,CS,CS);c.fillStyle='rgba(255,255,255,.06)';c.fillRect(X0,Y0,CS,1);c.fillRect(X0,Y0,1,CS);c.fillStyle='rgba(0,0,0,.22)';c.fillRect(X0,Y0+CS-1,CS,1);c.fillRect(X0+CS-1,Y0,1,CS);
   if(k%7===0)X.ell(X0+6+k%9,Y0+8+k%7,4,2,'rgba(10,8,14,.35)');if(k%11===3){c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=.8;c.beginPath();c.moveTo(X0+3,Y0+4);c.lineTo(X0+9,Y0+10);c.lineTo(X0+8,Y0+16);c.stroke();}
   if(wall(x,y-1)){c.fillStyle='rgba(0,0,0,.4)';c.fillRect(X0,Y0,CS,5);c.fillStyle='rgba(0,0,0,.2)';c.fillRect(X0,Y0+5,CS,3);}if(wall(x-1,y)){c.fillStyle='rgba(0,0,0,.18)';c.fillRect(X0,Y0,3,CS);}}));
  m.forEach((r,y)=>r.forEach((ch,x)=>{if(ch!=='.')return;const X0=OX+x*CS,Y0=OY+y*CS;X.rr(X0+3,Y0+3,CS-6,CS-6,2,'rgba(255,207,63,.12)');c.strokeStyle='#e8b830';c.lineWidth=1.4;for(const[sx,sy]of[[0,0],[1,0],[0,1],[1,1]]){const cx=X0+3+sx*(CS-6),cy=Y0+3+sy*(CS-6),dx=sx?-1:1,dy=sy?-1:1;c.beginPath();c.moveTo(cx+dx*5,cy);c.lineTo(cx,cy);c.lineTo(cx,cy+dy*5);c.stroke();}
   c.fillStyle='rgba(232,184,48,.55)';for(let k=0;k<3;k++){c.beginPath();c.moveTo(X0+7+k*3,Y0+CS-6);c.lineTo(X0+9+k*3,Y0+CS-6);c.lineTo(X0+7+k*3,Y0+CS-9);c.fill();}X.poly([[X0+CS/2-3,Y0+8],[X0+CS/2+3,Y0+8],[X0+CS/2,Y0+12]],'rgba(232,184,48,.75)');}));
  const RW=m[0].length*CS,RH=m.length*CS;c.globalCompositeOperation='lighter';X.disc(OX+RW/2,OY+RH/2,Math.max(RW,RH)*.7,X.rg(OX+RW/2,OY+RH/2,0,OX+RW/2,OY+RH/2,Math.max(RW,RH)*.7,['rgba(255,220,160,.10)','rgba(255,220,160,0)']));c.globalCompositeOperation='source-over';};
 const wallTile=(x,y)=>{const c=A.c,X0=OX+x*CS,Y0=OY+y*CS-WH,k=((x*2654435761)^(y*40503))>>>0;const fr=!wall(x,y+1)||y===m.length-1;
  if(fr){c.fillStyle=X.lg(0,Y0+CS,0,Y0+CS+WH,['#6a4a3a','#3e2a22']);c.fillRect(X0,Y0+CS,CS,WH);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(X0,Y0+CS+3,CS,1);c.fillRect(X0+((y&1)?6:15),Y0+CS,1,3);c.fillRect(X0+((y&1)?14:4),Y0+CS+4,1,3);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(X0,Y0+CS+WH-1,CS,1);}
  c.fillStyle=X.lg(X0,Y0,X0,Y0+CS,['#7a7488','#5e586c']);c.fillRect(X0,Y0,CS,CS);c.fillStyle='rgba(255,255,255,.14)';if(!wall(x,y-1))c.fillRect(X0,Y0,CS,1.5);if(!wall(x-1,y))c.fillRect(X0,Y0,1.5,CS);c.fillStyle='rgba(0,0,0,.25)';if(!wall(x+1,y))c.fillRect(X0+CS-1.5,Y0,1.5,CS);
  if(k%5===0){c.fillStyle='rgba(0,0,0,.12)';c.fillRect(X0+4,Y0+5,6,4);}if(k%9===2){c.fillStyle='rgba(255,207,63,.5)';for(let s=0;s<3;s++)X.poly([[X0+3+s*6,Y0+CS-4],[X0+6+s*6,Y0+CS-4],[X0+3+s*6+4,Y0+CS-8],[X0+s*6+4,Y0+CS-8]],s%2?'rgba(20,16,24,.6)':'rgba(255,207,63,.6)');}};
 const crate=b=>{const c=A.c,on=at(b.x,b.y)==='.',X0=OX+b.x*CS+b.ox+2,Y0=OY+b.y*CS+b.oy-4,s=CS-4,fh=6;X.shadow(X0+s/2+1,Y0+s+fh-1,s/2+1,3,.45);
  const fc=on?['#5a8a4a','#2e5a2a']:['#8a5a2a','#5a3814'],tc=on?['#b8e890','#7ab860']:['#e0b070','#b8823c'];c.fillStyle=X.lg(0,Y0+s-fh+4,0,Y0+s+fh,fc);c.fillRect(X0,Y0+s-fh+4,s,fh+2);c.fillStyle='rgba(0,0,0,.3)';c.fillRect(X0+s/3,Y0+s-fh+4,1,fh+2);c.fillRect(X0+2*s/3,Y0+s-fh+4,1,fh+2);
  c.fillStyle=X.lg(X0,Y0,X0+s,Y0+s,tc);c.fillRect(X0,Y0,s,s-fh+4);c.fillStyle='rgba(0,0,0,.18)';for(let k=1;k<4;k++)c.fillRect(X0,Y0+k*(s-fh+4)/4,s,.8);c.strokeStyle=on?'#2a4a24':'#5a3a14';c.lineWidth=1.6;c.strokeRect(X0+1,Y0+1,s-2,s-fh+2);c.lineWidth=1.4;c.beginPath();c.moveTo(X0+2,Y0+2);c.lineTo(X0+s-2,Y0+s-fh+3);c.stroke();
  c.fillStyle='#9a9aa8';for(const[cx,cy]of[[X0,Y0],[X0+s-3,Y0],[X0,Y0+s-fh+1],[X0+s-3,Y0+s-fh+1]])c.fillRect(cx,cy,3,3);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(X0+1,Y0+1,s-2,1);
  if(on){const pu=.6+.4*Math.sin(A.t*.12+b.x);X.rr(X0+s/2-4,Y0+s-fh+5,8,2.2,1,'#3dff8b');if(A.gfx!=='off')X.glow(X0+s/2,Y0+s/2,10+b.gl*.6,'#3dff8b',.25*pu+b.gl*.02);}};
 g.draw=()=>{const c=A.c,cols=m[0].length,rows=m.length;OX=Math.round(160-cols*CS/2);OY=Math.round(Math.min(134,210-rows*CS/2)-rows*CS/2);X.cache('crates_r23_'+(cu?cu.id+'_':'')+li,bg);
  dust.forEach(d=>{c.fillStyle='rgba(255,230,190,'+(.15+.15*Math.sin(A.t*.04+d.s)).toFixed(2)+')';c.fillRect(d.x,d.y,1,1);});
  const bo=bump?Math.sin(bump*1.7)*1.5:0,pushing=hist.length&&moves>0;
  for(let y=0;y<rows;y++){for(let x=0;x<cols;x++)if(at(x,y)==='#'&&(inside.has((x+1)+','+y)||inside.has((x-1)+','+y)||inside.has(x+','+(y+1))||inside.has(x+','+(y-1))||inside.has((x+1)+','+(y+1))||inside.has((x-1)+','+(y-1))||inside.has((x+1)+','+(y-1))||inside.has((x-1)+','+(y+1))))wallTile(x,y);
   bx.filter(b=>b.y===y).forEach(crate);if(p.y===y){const px_=CX(p.x)+bo,py_=CY(p.y)+8;X.shadow(px_,py_+1,7,2.2,.5);A.person(px_,py_,{s:.6*CS/22,c:'#ff9838',pants:'#2a3a5a',cap:'#ffcf3f',st:step*1.3,d:face,id:3,arm1:-1.3*face,arm2:-1.2*face});c.fillStyle='rgba(220,255,120,.8)';c.fillRect(px_-3,py_-12,6,1);}}
  fx.draw();const done=bx.filter(b=>at(b.x,b.y)==='.').length;X.bar(cu?String(cu.name||'WORKSHOP ROOM').slice(0,22):'ROOM '+(li+1)+'/'+CRATES.length,'SCORE '+g.score,'',K.w,K.y);X.panel(8,214,124,20,'#ffcf3f');T('MOVES '+moves+'  PUSHES '+pushes,14,221,'#fff3d6',1);X.panel(232,214,80,20,'#3dff8b');T('BAYS '+done+'/'+bx.length,272,221,done===bx.length?'#3dff8b':'#fff3d6',1,'c');T('A UNDO  B RESET',182,221,'#c8c0d8',1,'c');
  if(wait){const k=Math.min(1,clr/12);c.globalAlpha=k;X.rr(96,24,128,24,5,'rgba(10,20,12,.85)');X.rrs(96.5,24.5,127,23,5,'#3dff8b',1.2);X.ot('ROOM CLEAR!',160,31,'#3dff8b',2,'c');c.globalAlpha=1;}};
 return g;}});

/* ---- MEMORY MATCH ---- */
A.add({id:'memory',name:'MEMORY MATCH',cat:'BOARD',vs:1,how:'FLIP 2. MATCH = SCORE + GO AGAIN.',make(){
 const g={over:null,score:0},GW=5,GH=4,fx=X.fx();let cards=[],c={x:0,y:0},CU=c,p=0,pick=[],sc=[0,0],wait=0,seen={},think=0,won=[[],[]];
 for(let i=0;i<10;i++)cards.push({v:i,f:0},{v:i,f:0});cards.sort(()=>Math.random()-.5);
 const flip=i=>{if(cards[i].up||cards[i].gone||pick.length>=2)return;cards[i].up=1;pick.push(i);S('blip');if(Math.random()<A.ai+.15||!A.cpu)seen[i]=cards[i].v;if(pick.length===2)wait=55;};
 const cxy=i=>[50+(i%GW)*46+20,36+((i/GW)|0)*46+20];
 g.update=()=>{cards.forEach(q=>{const tg=q.up?1:0;q.f+=(tg-q.f)*.25;if(q.gone)q.g=(q.g||0)+1;});if(wait>0){if(--wait===0){const[a,b]=pick;if(cards[a].v===cards[b].v){cards[a].gone=cards[b].gone=1;sc[p]++;won[p].push(cards[a].v);S('score');{const[x1,y1]=cxy(a),[x2,y2]=cxy(b);fx.pop((x1+x2)/2,(y1+y2)/2-6,'PAIR!',p?'#ff4f9a':'#2fd6c3');fx.flash(p?'#ff4f9a':'#2fd6c3',3);}[a,b].forEach(j=>{const[x,y]=cxy(j);fx.spark(x,y,p?'#ff4f9a':'#2fd6c3',10,2.5);fx.ring(x,y,'#ffffff',22);});if(cards.every(q=>q.gone)){g.over=sc[0]===sc[1]?'DRAW!':A.win(sc[0]>sc[1]?0:1);}}else{cards[a].up=cards[b].up=0;p=1-p;S('lose');A.shake=1.5;[a,b].forEach(j=>{const[x,y]=cxy(j);fx.ring(x,y,'#ff4f6d',18,10);});}pick=[];think=0;}return;}
  if(A.cpu&&p===1){if(++think<35)return;think=0;const live=cards.map((q,i)=>i).filter(i=>!cards[i].gone&&!cards[i].up),known=live.filter(i=>i in seen);let ch=-1;
   if(pick.length===1){ch=known.find(i=>seen[i]===cards[pick[0]].v&&i!==pick[0]);}else{for(const i of known){const j=known.find(j=>j!==i&&seen[j]===seen[i]);if(j!==undefined){ch=i;break;}}}
   if(ch===undefined||ch<0){const unk=live.filter(i=>!(i in seen));ch=(unk.length?unk:live)[ri((unk.length?unk:live).length)];}c.x=ch%GW;c.y=(ch/GW)|0;flip(ch);return;}
  const h=A.hit(human(p));mvCur(h,c,GW,GH);if(h.a)flip(c.y*GW+c.x);};
 const CO=['#ff4f6d','#ff9838','#ffcf3f','#3ddc84','#2fd6c3','#4dabff','#c86dff','#ff7fd0','#a0e040','#d08a4a'];
 const sym=(s,cx,cy)=>{const col=CO[s],c=A.c;X.glow(cx,cy,16,col,.25);if(s%5===0)X.orb(cx,cy,9,col);else if(s%5===1)X.block(cx-9,cy-9,18,18,col,3);else if(s%5===2)X.poly([[cx,cy-11],[cx+11,cy+9],[cx-11,cy+9]],X.lg(0,cy-11,0,cy+9,[X.lt(col,1.4),col]));else if(s%5===3)X.gem(cx,cy,22,col);else{const pts=[];for(let i=0;i<10;i++){const r=i%2?4.5:11,a=i*.628-1.57;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}X.poly(pts,X.lg(0,cy-11,0,cy+11,[X.lt(col,1.4),col]));}T('ABCDEFGHIJ'[s],cx+13,cy+10,'#555',1,'c');};
 g.draw=()=>{X.cache('membg4',()=>{const cc=A.c;
   // a parlour card table under a hanging lamp: walnut floorboards, a brass-railed table, green baize with a stitched edge
   X.vg(0,0,W,H,['#2a1810','#1e110a','#140b06']);for(let y=0;y<H;y+=12){cc.fillStyle=(y/12)%2?'rgba(255,200,140,.035)':'rgba(0,0,0,.08)';cc.fillRect(0,y,W,12);cc.fillStyle='rgba(0,0,0,.35)';cc.fillRect(0,y,W,1);for(let x=((y/12)%3)*37;x<W;x+=111)cc.fillRect(x,y,1,12);}
   for(let i=0;i<60;i++){const x=(i*71)%W,y=(i*43)%H;cc.fillStyle='rgba(255,210,150,.05)';cc.fillRect(x,y,14+(i%5)*3,1);}
   for(let i=1;i<6;i++)X.rr(38-i,20+i*1.6,248+i*2,204,14,'rgba(0,0,0,.09)');
   X.rr(36,18,252,206,14,X.lg(0,18,0,224,['#7a3e1c','#5a2a10','#3a1a08']));cc.fillStyle='rgba(255,220,160,.08)';for(let i=0;i<6;i++)cc.fillRect(44,20+i*1.2,236,.6);
   X.rrs(36.5,18.5,251,205,14,'rgba(255,200,120,.35)',1);X.rrs(39.5,21.5,245,199,12,'#c8a040',1.2);X.rrs(40.5,22.5,243,197,11,'rgba(80,50,10,.6)',.6);
   X.rr(43,25,238,192,9,X.rg(160,110,10,160,120,170,['#2f7a48','#1f5a34','#123a22']));
   for(let i=0;i<900;i++){cc.fillStyle=i%2?'rgba(255,255,255,.03)':'rgba(0,0,0,.05)';cc.fillRect(43+(i*137)%238,25+(i*61)%192,1,1);}
   cc.setLineDash&&cc.setLineDash([3,2]);X.rrs(47.5,29.5,229,183,7,'rgba(230,210,150,.28)',.7);cc.setLineDash&&cc.setLineDash([]);
   for(let i=0;i<20;i++){const x=50+(i%GW)*46,y=36+((i/GW)|0)*46;X.rr(x-1,y-1,42,42,6,'rgba(0,0,0,.18)');X.rrs(x+.5,y+.5,39,39,5,'rgba(220,240,200,.06)',1);}
   // side rails where won pairs are stacked
   for(const x0 of[2,286]){X.rr(x0,24,32,196,6,X.lg(0,24,0,220,['#4a2a14','#341a0a']));X.rrs(x0+.5,24.5,31,195,6,'rgba(255,210,140,.2)',1);}
   X.glow(160,110,150,'#ffd890',.16);X.vignette(.55);});const c=A.c;
  // lamp light breathes very slightly
  if(A.gfx!=='off'){c.globalAlpha=.05+.015*Math.sin(A.t*.03);X.glow(160,100,120,'#ffe0a0',1);c.globalAlpha=1;}
  for(let pl=0;pl<2;pl++){const x=pl?299:21,col=pl?'#ff4f9a':'#2fd6c3';won[pl].forEach((v,k)=>{const y=40+k*16;X.rr(x-14,y,28,22,3,'rgba(0,0,0,.35)');X.rr(x-15,y-2,28,22,3,X.lg(0,y,0,y+22,['#ffffff','#ddd8ea']));X.rrs(x-14.5,y-1.5,27,21,3,col,1);c.save();c.translate(x-1,y+9);c.scale(.5,.5);sym(v,0,0);c.restore();});}
  cards.forEach((q,i)=>{if(q.gone&&(q.g||0)>20)return;const[cx,cy]=cxy(i),sx=Math.abs(Math.cos(q.f*3.1416)),front=q.f>.5,gs=q.gone?1+(q.g||0)*.03:1;c.save();c.translate(cx,cy);if(q.gone)c.globalAlpha=Math.max(0,1-(q.g||0)/20);c.scale(Math.max(.05,sx)*gs,gs);X.rr(-20,-18,40,40,5,'rgba(0,0,0,.35)');
   if(front){X.rr(-20,-20,40,40,5,X.lg(0,-20,0,20,['#fffaf0','#f0e6d0']));X.rrs(-17.5,-17.5,35,35,3,'rgba(200,150,60,.55)',.8);c.restore();c.save();c.translate(cx,cy);if(q.gone)c.globalAlpha=Math.max(0,1-(q.g||0)/20);c.scale(Math.max(.05,sx)*gs,gs);sym(q.v,0,0);}
   else{X.rr(-20,-20,40,40,5,X.lg(0,-20,0,20,['#b0283a','#86182a','#5a0e1c']));c.save();c.beginPath();c.rect(-16,-16,32,32);if(c.clip)c.clip();c.strokeStyle='rgba(255,200,120,.22)';c.lineWidth=.7;c.beginPath();for(let k=-32;k<=32;k+=6){c.moveTo(k-16,-16);c.lineTo(k+16,16);c.moveTo(k+16,-16);c.lineTo(k-16,16);}c.stroke();c.restore();
    X.rrs(-17.5,-17.5,35,35,3,'#e8c060',1.2);X.rrs(-15,-15,30,30,2,'rgba(232,192,96,.5)',.6);for(const[a,b]of[[-17,-17],[17,-17],[-17,17],[17,17]])X.disc(a,b,1.6,'#f4d27a');
    X.disc(0,0,8.5,'#5a0e1c');X.rrs(-8,-8,16,16,8,'#e8c060',1);for(let k=0;k<8;k++){const an=k*.785+(q.f>0?0:0);X.poly([[Math.cos(an)*2.5,Math.sin(an)*2.5],[Math.cos(an+.2)*7,Math.sin(an+.2)*7],[Math.cos(an)*8.5,Math.sin(an)*8.5],[Math.cos(an-.2)*7,Math.sin(an-.2)*7]],k%2?'#c89a40':'#f4d27a');}X.disc(0,0,2.4,'#fff0c0');const sh=((A.t*1.2+i*23)%160)-40;if(sh>-8&&sh<16){c.globalAlpha=(1-Math.abs(sh-4)/12)*.25;X.poly([[sh-4,-20],[sh+4,-20],[sh-4,20],[sh-12,20]],'#ffffff');c.globalAlpha=1;}c.fillStyle='rgba(255,255,255,.22)';c.fillRect(-16,-19,32,1.5);}c.restore();c.globalAlpha=1;});
  if(!(A.cpu&&p===1))cursor(48+CU.x*46,34+CU.y*46,44,44,p?'#ff4f9a':'#2fd6c3');fx.draw();X.bar();A.hud2(sc[0],sc[1]);turnTag(A.nm(p)+' TO FLIP',p?K.p:K.c,222);};
 return g;}});

/* ---- ECHO PADS (round 37: the crystal cavern, Ollo the stone owl, chime tones, reverse rounds) ---- */
A.add({id:'echo',name:'ECHO PADS',cat:'PUZZLE',tags:'simon says memory pattern sequence music',story:'OLLO THE STONE OWL SINGS THE OLD CAVE SONGS. ECHO THEM BACK AND THE CRYSTALS WAKE.',how:'WATCH, THEN REPEAT WITH ARROWS. REVERSE ROUNDS: PLAY IT BACKWARDS. 3 LIVES.',make(){
 const g={over:null,score:0},fx=X.fx(),CX=160,CY=148,KS=['u','l','r','d'];
 const P={u:[CX,CY-34,'#3ddc84',523.25],l:[CX-64,CY,'#ff4f6d',392],r:[CX+64,CY,'#4dabff',659.25],d:[CX,CY+34,'#ffcf3f',783.99]};
 let seq=[],ph='show',i=0,t=0,lit='',lt=0,lives=3,wt=0,clean=1,rev=false,owl={m:0,t:0},glowP={u:0,l:0,r:0,d:0},best=0,banner=0,shafts=[];
 // a small bell synth of its own, so each pad sings a note of a pentatonic chord
 let ac=null;const bell=(f,v)=>{const E=A._e;if(A.silent||(E&&E.mute))return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended'&&ac.resume)ac.resume();const t0=ac.currentTime,o=ac.createOscillator(),o2=ac.createOscillator(),gn=ac.createGain();o.type='sine';o2.type='triangle';o.frequency.value=f;o2.frequency.value=f*2.01;gn.gain.setValueAtTime(.0001,t0);gn.gain.exponentialRampToValueAtTime(v||.16,t0+.01);gn.gain.exponentialRampToValueAtTime(.0001,t0+.9);const g2=ac.createGain();g2.gain.value=.25;o.connect(gn);o2.connect(g2);g2.connect(gn);gn.connect(ac.destination);o.start(t0);o2.start(t0);o.stop(t0+1);o2.stop(t0+1);}catch(e){A.sfx('blip');}};
 const say=(m,tt)=>{owl.m=m;owl.t=tt||70;};
 const grow=()=>{seq.push(KS[ri(4)]);ph='show';i=0;t=-40;clean=1;rev=seq.length>=6&&seq.length%3===0;banner=rev?90:0;if(rev)say(2,110);};grow();
 const want=()=>rev?seq[seq.length-1-i]:seq[i];
 const light=k=>{lit=k;lt=Math.max(10,22-seq.length);glowP[k]=1;bell(P[k][3]);shafts.push({k,t:24});};
 const miss=k=>{lives--;clean=0;fx.flash('#ff4f6d',12);A.shake=8;S('lose');say(-1,90);if(k)fx.debris(P[k][0],P[k][1],'#ff8aa0',14,2.5);if(lives<=0){g.over=(k?'WRONG PAD':'TOO SLOW')+' · ROUND '+seq.length;return;}fx.pop(CX,64,lives===1?'LAST CHANCE · WATCH':'WATCH AGAIN','#ff8a8a');ph='show';i=0;t=-60;};
 g._s=()=>({seq,ph,i,lives});
 g.update=()=>{if(lt>0)lt--;else lit='';for(const k of KS)glowP[k]*=.9;if(owl.t>0&&--owl.t===0)owl.m=0;if(banner>0)banner--;for(const s of shafts)s.t--;shafts=shafts.filter(s=>s.t>0);
  if(ph==='show'){if(++t>=Math.max(14,34-seq.length)){t=0;if(i<seq.length)light(seq[i++]);else{ph='in';i=0;wt=0;}}}
  else{const h=A.hit(0),lim=Math.max(150,260-seq.length*5);if(++wt>lim){miss(null);return;}
   for(const k of KS)if(h[k]){wt=0;if(k===want()){light(k);fx.spark(P[k][0],P[k][1],P[k][2],10,2.2);fx.ring(P[k][0],P[k][1],'#ffffff',26,12);
     if(++i>=seq.length){const pts=seq.length*10*(clean?2:1)*(rev?2:1);g.score+=pts;best=Math.max(best,seq.length);say(1,70);
      for(const q of KS)fx.spark(P[q][0],P[q][1],P[q][2],8,2.6);fx.ring(CX,CY,'#ffffff',110,24);fx.flash('#ffffff',4);A.shake=2;fx.pop(CX,98,'+'+pts+(clean?' FLAWLESS':''),clean?'#7dffb0':K.y);
      [523.25,659.25,783.99].forEach((f,n)=>setTimeout(()=>bell(f*2,.07),60+n*70));grow();}}
    else{lit=k;lt=10;miss(k);}break;}}};
 // ---------- art ----------
 const bg=()=>{const c=A.c;X.vg(0,0,W,H,['#0a0618','#140c30','#1a1440','#0a0818']);
  // cave walls: layered rock silhouettes with stalactites
  X.hills(70,30,'#0e0a22',0,.03,2);for(let i=0;i<16;i++){const x=i*21+((i*37)%9),h=12+(i*53)%26;X.poly([[x-6,0],[x+6,0],[x+1,h],[x,h+4]],'#07051a');X.poly([[x-2,0],[x+3,0],[x+.5,h*.8]],'rgba(120,100,200,.12)');}
  X.poly([[0,40],[40,60],[60,120],[30,200],[0,220]],'#0a0820');X.poly([[W,40],[W-44,70],[W-60,130],[W-30,200],[W,220]],'#0a0820');
  // crystal clusters glowing in the walls
  const cr=(x,y,s,col)=>{X.glow(x,y,s*3,col,.25);for(const[dx,h,a]of[[-.6,1,-.35],[0,1.5,0],[.6,1.1,.35],[.25,.8,.15]]){c.save();c.translate(x+dx*s,y);c.rotate(a);X.poly([[-s*.22,0],[0,-h*s],[s*.22,0]],X.lg(0,-h*s,0,0,[X.lt(col,1.7),col,X.lt(col,.45)]));X.poly([[0,-h*s],[s*.22,0],[s*.05,0]],'rgba(0,0,0,.25)');c.restore();}};
  cr(26,120,10,'#c86dff');cr(296,110,11,'#4dabff');cr(46,200,8,'#3ddc84');cr(276,196,9,'#ff4f9a');cr(14,64,6,'#4dabff');cr(306,60,7,'#c86dff');cr(90,40,5,'#ffcf3f');cr(236,36,5,'#3ddc84');
  // the pool at the foot of the altar
  X.vg(0,206,W,34,['#120c34','#1a1450','#0c0a24']);c.fillStyle='rgba(160,140,255,.12)';for(let y=210;y<H;y+=5)for(let x=(y*7)%23;x<W;x+=46)c.fillRect(x,y,18,1);
  // round stone altar with a carved ring
  X.ell(CX,CY+16,124,46,'rgba(0,0,0,.5)');X.ell(CX,CY+8,120,46,X.lg(0,CY-30,0,CY+54,['#4a4466','#2a2640','#18142a']));X.ell(CX,CY,118,42,X.lg(0,CY-42,0,CY+42,['#6a6488','#4a4466','#34304e']));
  c.strokeStyle='rgba(200,190,255,.18)';c.lineWidth=1;c.beginPath();c.ellipse(CX,CY,104,36,0,0,6.283);c.stroke();c.beginPath();c.ellipse(CX,CY,84,28,0,0,6.283);c.stroke();
  for(let k=0;k<16;k++){const a=k/16*6.283,x=CX+Math.cos(a)*94,y=CY+Math.sin(a)*32;c.fillStyle='rgba(220,210,255,.25)';c.fillRect(x-1,y-1,2,2);}
  // the owl's perch
  X.rr(CX-14,70,28,16,3,X.lg(0,70,0,86,['#5a5478','#2a2640']));X.rr(CX-18,84,36,5,2,'#3a3456');
  X.vignette(.55);};
 const pad=k=>{const c=A.c,[x,y,col]=P[k],on=lit===k,f=glowP[k];
  X.ell(x,y+5,30,12,'rgba(0,0,0,.45)');X.ell(x,y+3,29,12,X.lt(col,.3));
  X.ell(x,y,28,11,on?X.rg(x,y-3,2,x,y,30,[X.lt(col,2),X.lt(col,1.4),col]):X.rg(x,y-3,2,x,y,30,[X.lt(col,.75),X.lt(col,.5),X.lt(col,.3)]));
  c.save();c.beginPath();c.ellipse(x,y,28,11,0,0,6.283);c.clip();c.strokeStyle='rgba(255,255,255,'+(on?.55:.16)+')';c.lineWidth=.7;for(let n=-3;n<=3;n++){c.beginPath();c.moveTo(x+n*8-6,y-12);c.lineTo(x+n*8+6,y+12);c.stroke();}X.ell(x-8,y-4,12,3,'rgba(255,255,255,'+(on?.45:.12)+')');c.restore();
  c.strokeStyle=on?'#ffffff':X.rgba(col,.8);c.lineWidth=1.2;c.beginPath();c.ellipse(x,y,28,11,0,0,6.283);c.stroke();
  if(f>.05&&A.gfx!=='off'){X.glow(x,y,60,col,.55*f);}
  const ar={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]}[k],s2=on?1.3:1,ay=y-1;X.poly([[x+ar[0]*7*s2,ay+ar[1]*4*s2],[x-ar[1]*6*s2-ar[0]*3*s2,ay+ar[0]*3*s2-ar[1]*2*s2],[x+ar[1]*6*s2-ar[0]*3*s2,ay-ar[0]*3*s2-ar[1]*2*s2]],on?'#ffffff':'rgba(255,255,255,.45)');};
 const owlD=()=>{const c=A.c,x=CX,y=56,m=owl.m,bob=Math.sin(A.t*.05)*1.5,col=lit?P[lit][2]:ph==='in'?'#7dffb0':'#c8b8ff',hop=m>0?Math.abs(Math.sin(A.t*.3))*3:0;c.save();c.translate(x,y+bob-hop);
  if(A.gfx!=='off')X.glow(0,0,40,col,.2+(lit?.25:0));
  // body, ear tufts, carved feathers
  X.ell(0,6,15,17,X.lg(-15,0,15,0,['#8a84a8','#5a5478','#3a3456']));X.poly([[-12,-8],[-15,-20],[-5,-11]],'#5a5478');X.poly([[12,-8],[15,-20],[5,-11]],'#5a5478');
  for(let r=0;r<3;r++)for(let k=-1;k<=1;k++){c.strokeStyle='rgba(30,26,50,.5)';c.lineWidth=.7;c.beginPath();c.arc(k*5,8+r*5,3,.2,Math.PI-.2);c.stroke();}
  X.ell(0,-3,12,8,'#6a6488');
  // eyes glow with the pad being sung
  const sq=m<0?.4:1;for(const s of[-1,1]){X.disc(s*5.5,-3,5,'#2a2640');X.ell(s*5.5,-3,3.8,3.8*sq,col);X.glow(s*5.5,-3,8,col,.5);if(m>=0)X.disc(s*5.5,-3,1.3,'#ffffff');}
  if(m<0){c.strokeStyle='#2a2640';c.lineWidth=1.2;c.beginPath();c.moveTo(-9,-9);c.lineTo(-2,-6);c.moveTo(9,-9);c.lineTo(2,-6);c.stroke();}
  X.poly([[-2,1],[2,1],[0,5]],'#ffb030');X.ell(-9,20,5,2,'#4a4466');X.ell(9,20,5,2,'#4a4466');
  // wings flap when pleased
  const wf=m>0?Math.sin(A.t*.5)*.5:0;c.save();c.translate(-13,4);c.rotate(-wf);X.ell(-2,4,4,10,'#4a4466');c.restore();c.save();c.translate(13,4);c.rotate(wf);X.ell(2,4,4,10,'#4a4466');c.restore();
  c.restore();
  if(owl.t>20&&m!==0){const txt=m>1?'BACKWARDS NOW!':m>0?['HOO HOO!','LOVELY!','WHOO!'][seq.length%3]:'HOO... NO.';const w=txt.length*4+10,bx=x+20,by=y-28;X.rr(bx,by,w,12,4,'#f4f2ec');X.poly([[bx+2,by+9],[bx+8,by+11],[bx-4,by+16]],'#f4f2ec');A.text(txt,bx+w/2,by+3.5,'#1a1a2a',1,'c');}};
 g.draw=()=>{X.cache('echo_r37',bg);const c=A.c;
  // crystals twinkle; dust motes drift in the light
  for(let k=0;k<14;k++){const x=(k*67+A.t*.2)%W,y=40+((k*41+Math.sin(A.t*.01+k)*20)%150);c.globalAlpha=.3+.3*Math.sin(A.t*.05+k);X.disc(x,y,.8,'#e8e0ff');}c.globalAlpha=1;
  // light shafts rising from lit pads
  if(A.gfx!=='off'){const o=c.globalCompositeOperation;c.globalCompositeOperation='lighter';for(const s of shafts){const[x,y,col]=P[s.k],a=s.t/24;c.fillStyle=X.lg(0,y-110,0,y,[X.rgba(col,0),X.rgba(col,.35*a)]);c.beginPath();c.moveTo(x-22,y);c.lineTo(x-8,y-110);c.lineTo(x+8,y-110);c.lineTo(x+22,y);c.closePath();c.fill();}c.globalCompositeOperation=o||'source-over';}
  // reflections in the pool
  for(const k of KS)if(glowP[k]>.05){const[x,,col]=P[k];c.globalAlpha=glowP[k]*.6;X.ell(x,222,22,3,col);c.globalAlpha=1;}
  ['u','l','r','d'].forEach(pad);
  // centre gem shows the round
  {const pu=ph==='show'?.5+.5*Math.sin(A.t*.15):1;X.ell(CX,CY+2,20,9,'rgba(0,0,0,.4)');X.gem(CX,CY-4,20,rev?'#ff9a3a':'#c86dff');X.ot(seq.length,CX,CY-8,'#ffffff',1,'c');const lb=ph==='show'?'WATCH OLLO':rev?'PLAY IT BACKWARDS':'YOUR TURN',lc=ph==='show'?'#8ad8ff':rev?'#ff9a3a':'#7dffb0',lw=lb.length*4+14;X.panel(CX-lw/2,203,lw,12,lc);c.globalAlpha=.6+.4*pu;A.text(lb,CX,206,lc,1,'c');c.globalAlpha=1;}
  owlD();
  // progress beads along the bottom
  const n=Math.min(seq.length,26);X.rr(CX-n*4-6,224,n*8+12,10,5,'rgba(0,0,0,.5)');for(let j=0;j<n;j++){const idx=rev&&ph==='in'?seq.length-1-j:j,dn=j<i,col=dn?(ph==='in'?'#7dffb0':P[seq[idx]][2]):'rgba(255,255,255,.2)';if(dn)X.orb(CX-(n-1)*4+j*8,229,2.6,col);else X.disc(CX-(n-1)*4+j*8,229,2.2,col);}
  if(ph==='in'){const lim=Math.max(150,260-seq.length*5);if(wt>lim*.5)X.meter(CX-30,217,60,4,1-wt/lim,'#ff9a6a');}
  if(banner>0){const a=Math.min(1,banner/20);c.globalAlpha=a;X.rr(96,96,128,22,5,'rgba(40,16,4,.9)');X.rrs(96.5,96.5,127,21,5,'#ff9a3a',1.2);X.ot('REVERSE ROUND · X2',CX,104,'#ffb870',1,'c');c.globalAlpha=1;}
  fx.draw();X.bar('ROUND '+seq.length,'SCORE '+g.score,'',K.y,K.w);for(let j=0;j<3;j++)X.heart(W-10-j*11,24,1,j<lives?'#ff4f6d':'rgba(255,255,255,.2)');};
 return g;}});

/* ---- LIGHTS OUT ---- */
const room=(key,c1,c2,a1,a2,fn)=>X.cache(key,()=>{X.vg(0,0,W,H,[c1,c2]);X.disc(60,50,170,X.rg(60,50,0,60,50,170,[X.rgba(a1,.26),X.rgba(a1,0)]));X.disc(280,210,170,X.rg(280,210,0,280,210,170,[X.rgba(a2,.2),X.rgba(a2,0)]));const c=A.c;c.fillStyle='rgba(255,255,255,.04)';for(let y=20;y<H;y+=10)for(let x=(y/10%2)*5;x<W;x+=10)c.fillRect(x,y,1.2,1.2);X.vignette(.55);if(fn)fn();});
const tray=(x,y,w,h,col)=>{for(let i=1;i<4;i++)X.rr(x-6+i,y-2+i*3,w+12-2*i,h+8,10,'rgba(0,0,0,.16)');X.rr(x-6,y-6,w+12,h+12,10,X.lg(0,y-6,0,y+h+6,[X.lt(col,1.6),col,X.lt(col,.4)]));X.rrs(x-5.5,y-5.5,w+11,h+11,9.5,'rgba(255,255,255,.22)',1);X.rr(x-1,y-1,w+2,h+2,7,X.lg(0,y,0,y+h,[X.lt(col,.25),X.lt(col,.42)]));A.c.fillStyle='rgba(0,0,0,.35)';A.c.fillRect(x+5,y-1,w-10,2);for(const[sx,sy]of[[x-2,y-2],[x+w+2,y-2],[x-2,y+h+2],[x+w+2,y+h+2]])X.orb(sx,sy,1.8,'#c8c0e0');};
A.add({id:'lights',name:'LIGHTS OUT',cat:'PUZZLE',how:'A FLIPS A LAMP + NEIGHBOURS. ALL OFF WINS.',make(){
 const g={over:null,score:0},fx=X.fx();let b,c={x:2,y:2},lvl=0,time=10800,fl=Array(25).fill(0),clr=0,lo=25;const tog=(x,y)=>{[[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(d=>{const X_=x+d[0],Y=y+d[1];if(X_>=0&&Y>=0&&X_<5&&Y<5){b[Y*5+X_]^=1;fl[Y*5+X_]=8;}});};
 const P=i=>[70+(i%5)*36+16,40+((i/5)|0)*36+16];
 const build=()=>{lvl++;b=Array(25).fill(0);do{for(let i=0;i<2+lvl;i++)tog(ri(5),ri(5));}while(!b.some(v=>v));fl.fill(0);lo=b.filter(v=>v).length;};build();
 g.update=()=>{fl=fl.map(v=>v?v-1:0);if(clr)clr--;const h=A.hit(0);mvCur(h,c,5,5);if(h.a){tog(c.x,c.y);S('hit');{const nl=b.filter(v=>v).length;if(nl<lo){g.score+=(lo-nl)*2;lo=nl;}}A.shake=Math.max(A.shake,1);[[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(d=>{const x=c.x+d[0],y=c.y+d[1];if(x>=0&&y>=0&&x<5&&y<5){const[px,py]=P(y*5+x);fx.spark(px,py,b[y*5+x]?'#ffe070':'#8a84a8',b[y*5+x]?6:3,b[y*5+x]?2.2:1.2);}});if(!b.some(v=>v)){g.score+=100;S('score');fx.flash('#fff3c0',8);fx.pop(160,120,'BOARD CLEAR +100',K.y);A.confetti();A.shake=6;clr=30;for(let i=0;i<25;i++){const[px,py]=P(i);fx.ring(px,py,'#ffe070',18,14+(i%5+(i/5|0))*2);}build();}}if(--time<=0)g.over='TIME UP';};
 g.draw=()=>{room('lightsbg2','#211845','#06040e','#ffcf3f','#ff4f9a',()=>{X.glow(160,130,150,'#6a50c0',.18);tray(64,34,192,192,'#5a5080');for(let i=0;i<25;i++){const x=70+(i%5)*36,y=40+((i/5)|0)*36;X.rr(x,y,32,32,6,X.lg(0,y,0,y+32,['#0c0916','#1c1630']));X.rrs(x+.5,y+.5,31,31,6,'rgba(255,255,255,.07)',1);X.disc(x+16,y+17,14,'rgba(0,0,0,.45)');X.disc(x+16,y+16,13.5,X.lg(0,y+2,0,y+30,['#8a84a0','#3a3450']));}});
  const n=b.filter(v=>v).length;X.glow(160,130,170,'#ffb040',Math.min(.16,n*.008));
  b.forEach((v,i)=>{const[x,y]=P(i),f=fl[i]/8,r=12+f*1.5;if(v){X.glow(x,y,30+f*8,'#ffcf3f',.35+f*.25);X.disc(x,y,r,X.rg(x-3,y-4,1,x,y,r,['#ffffff','#ffe070','#e89a18']));X.disc(x,y,r*.45,X.rgba('#ffffff',.25+.1*Math.sin(A.t*.2+i)));X.ell(x-4,y-5,4,2.5,'rgba(255,255,255,.8)',-.5);}else{X.disc(x,y,r,X.rg(x-3,y-4,1,x,y,r,['#5e5878','#2e2a40','#16121f']));X.ell(x-4,y-5,4,2.5,'rgba(255,255,255,.16)',-.5);A.c.strokeStyle='rgba(255,255,255,.06)';A.c.lineWidth=1;A.c.beginPath();A.c.arc(x,y,6,0,6.28);A.c.stroke();}if(f)A.ring(x,y,12+(1-f)*7,X.rgba(v?'#fff3a0':'#ffffff',f*.7));});
  if(clr)X.glow(160,130,120,'#fff3c0',clr/60);
  cursor(68+c.x*36,38+c.y*36,36,36,'#ff4f9a');fx.draw();X.bar('BOARDS '+(lvl-1),'TIME '+Math.ceil(time/60),'',K.y,time<600?K.r:K.w);
  X.panel(4,40,54,40,'#ffcf3f');T('LIT',31,46,K.gr,1,'c');X.ot(''+n,31,58,n?'#ffe070':K.g,2,'c');X.panel(262,40,54,40,'#ff4f9a');T('BOARD',289,46,K.gr,1,'c');X.ot(''+lvl,289,58,'#ff8ac0',2,'c');};
 return g;}});
})();
