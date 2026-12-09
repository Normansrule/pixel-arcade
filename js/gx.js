/* ---- A.gx: shared paint kit for the canvas game packs; loaded after js/engine/ (see games/index.json) (gradients, glossy blocks, glow, HUD panels, cached backdrops, local fx) ---- */
(function(){const A=window.A;if(A.gx)return;const W=320,H=240;
const hx=h=>{if(typeof h!=='string'||h[0]!=='#')return[128,128,128];if(h.length===4)h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];const n=parseInt(h.slice(1,7),16);return[n>>16,(n>>8)&255,n&255];};
const lt=(h,f)=>{const c=hx(h).map(v=>Math.max(0,Math.min(255,f>1?v+(255-v)*(f-1):v*f))|0);return'rgb('+c[0]+','+c[1]+','+c[2]+')';};
const rgba=(h,a)=>{const c=hx(h);return'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')';};
const ok=g=>g&&g.addColorStop;
const stops=(g,cols)=>{const n=cols.length;cols.forEach((c,i)=>g.addColorStop(n>1?i/(n-1):0,c));return g;};
const lg=(x0,y0,x1,y1,cols)=>{const c=A.c,g=c.createLinearGradient&&c.createLinearGradient(x0,y0,x1,y1);return ok(g)?stops(g,cols):cols[cols.length>>1];};
const rg=(x,y,r0,x1,y1,r1,cols)=>{const c=A.c,g=c.createRadialGradient&&c.createRadialGradient(x,y,Math.max(0,r0),x1,y1,Math.max(.01,r1));return ok(g)?stops(g,cols):cols[0];};
const fr=(x,y,w,h,f)=>{const c=A.c;c.fillStyle=f;c.fillRect(x,y,w,h);};
const rrp=(x,y,w,h,r)=>{const c=A.c;r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();};
/* cached radial sprites (64px) for glow and soft shadows; a falloff is a list of [stop, alpha] */
const GLP=[[0,1],[.18,.82],[.42,.5],[.68,.2],[1,0]],SHP=[[0,1],[.45,.82],[.75,.36],[1,0]],SC=new Map();
function spr(col,fall){const key=col+(fall===GLP?'g':'s');let s=SC.get(key);if(s!==undefined)return s;if(SC.size>160)SC.clear();s=null;
 if(typeof document!=='undefined'){try{s=document.createElement('canvas');s.width=s.height=64;const x=s.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32),c=hx(col);fall.forEach(f=>g.addColorStop(f[0],'rgba('+c[0]+','+c[1]+','+c[2]+','+f[1]+')'));x.fillStyle=g;x.fillRect(0,0,64,64);}catch(e){s=null;}}
 SC.set(key,s);return s;}
const X={hx,lt,rgba,lg,rg,
 vg:(x,y,w,h,cols)=>fr(x,y,w,h,lg(0,y,0,y+h,cols)),
 hg:(x,y,w,h,cols)=>fr(x,y,w,h,lg(x,0,x+w,0,cols)),
 sky:(cols,h)=>fr(0,0,W,h||H,lg(0,0,0,h||H,cols)),
 rr:(x,y,w,h,r,f)=>{rrp(x,y,w,h,r);A.c.fillStyle=f;A.c.fill();},
 rrs:(x,y,w,h,r,s,lw)=>{rrp(x,y,w,h,r);A.c.strokeStyle=s;A.c.lineWidth=lw||1;A.c.stroke();},
 ell:(x,y,rx,ry,f,rot)=>{const c=A.c;c.fillStyle=f;c.beginPath();if(c.ellipse)c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot||0,0,6.2832);c.fill();},
 /* contact shadow: a soft-edged ellipse from a cached sprite (flat on GFX off or without a canvas) */
 shadow:(x,y,rx,ry,a)=>{a=a===undefined?.3:a;const c=A.c,s=A.gfx!=='off'&&spr('#000000',SHP);if(!s||!c.drawImage||rx<=0||ry<=0){X.ell(x,y,rx,ry,'rgba(0,0,0,'+a+')');return;}const sm=c.imageSmoothingEnabled,ga=c.globalAlpha;c.imageSmoothingEnabled=true;c.globalAlpha=ga*Math.min(1,a*1.25);c.drawImage(s,x-rx*1.2,y-ry*1.2,rx*2.4,ry*2.4);c.globalAlpha=ga;c.imageSmoothingEnabled=sm;},
 /* soft drop shadow under a rounded box (panels, cards, platforms): three stacked translucent layers */
 soft:(x,y,w,h,r,a,dy)=>{a=a===undefined?.35:a;dy=dy===undefined?2:dy;const c=A.c,ga=c.globalAlpha;for(let i=0;i<3;i++){c.globalAlpha=ga*a*(.45-i*.12);X.rr(x-i,y+dy-i+1,w+i*2,h+i*2,(r||0)+i,'#000');}c.globalAlpha=ga;},
 /* moving highlight band across a box (buttons, meters, metal); t is usually A.t */
 sheen:(x,y,w,h,t,a)=>{const c=A.c;if(A.gfx==='off'||w<=2)return;const p=((t||0)*1.6)%(w+60)-30;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=lg(x+p-10,0,x+p+10,0,['rgba(255,255,255,0)','rgba(255,255,255,'+(a||.22)+')','rgba(255,255,255,0)']);c.fillRect(x+p-10,y,20,h);c.restore();},
 /* rim light: a thin bright crescent on the side of a round shape away from the key light */
 rim:(x,y,r,col,a)=>{const c=A.c;if(r<2)return;c.strokeStyle=col?rgba(col,a===undefined?.55:a):'rgba(255,255,255,'+(a===undefined?.35:a)+')';c.lineWidth=Math.max(.6,r*.12);c.beginPath();c.arc(x,y,r*.86,.15,1.55);c.stroke();},
 disc:(x,y,r,f)=>{const c=A.c;c.fillStyle=f;c.beginPath();c.arc(x,y,Math.max(.1,r),0,6.2832);c.fill();},
 /* glossy sphere: base color, rim shade, specular dot */
 orb:(x,y,r,col,spec)=>{r=Math.max(.6,r);X.disc(x,y,r,rg(x-r*.35,y-r*.4,r*.05,x,y,r,[lt(col,1.55),col,lt(col,.45)]));if(r>3.5&&A.gfx!=='off')X.ell(x+r*.12,y+r*.6,r*.52,r*.18,rgba(lt(col,1.7),.22));if(spec!==0&&r>2.5)X.ell(x-r*.33,y-r*.42,r*.32,r*.2,'rgba(255,255,255,.75)',-.5);if(spec!==0&&r>5)X.disc(x-r*.48,y-r*.5,r*.07,'rgba(255,255,255,.9)');},
 /* soft additive glow */
 /* soft additive glow, drawn from a cached sprite per colour with a smooth (not conical) falloff */
 glow:(x,y,r,col,a)=>{const c=A.c,o=c.globalCompositeOperation;a=a===undefined?.55:a;c.globalCompositeOperation='lighter';const s=r>.5&&A.gfx!=='off'&&c.drawImage&&spr(col,GLP);
  if(s){const sm=c.imageSmoothingEnabled,ga=c.globalAlpha;c.imageSmoothingEnabled=true;c.globalAlpha=ga*Math.min(1,a*1.12);c.drawImage(s,x-r,y-r,r*2,r*2);c.globalAlpha=ga;c.imageSmoothingEnabled=sm;}
  else X.disc(x,y,r,rg(x,y,0,x,y,r,[rgba(col,a),rgba(col,0)]));c.globalCompositeOperation=o||'source-over';},
 /* beveled glossy block (bricks, tiles, platforms) */
 block:(x,y,w,h,col,r)=>{r=r===undefined?Math.min(3,w/4,h/4):r;X.rr(x,y,w,h,r,lg(0,y,0,y+h,[lt(col,1.35),col,lt(col,.62)]));const c=A.c;c.fillStyle='rgba(255,255,255,.28)';c.fillRect(x+r,y+1,w-2*r,Math.max(1,h*.22));c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+r,y+h-1.2,w-2*r,1.2);X.rrs(x+.5,y+.5,w-1,h-1,r,'rgba(0,0,0,.35)',1);},
 /* gem / crystal cell */
 gem:(x,y,s,col)=>{const c=A.c,h=s/2;X.poly([[x,y-h],[x+h,y],[x,y+h],[x-h,y]],lg(x-h,y-h,x+h,y+h,[lt(col,1.6),col,lt(col,.5)]));X.poly([[x,y-h],[x+h*.5,y-h*.2],[x,y],[x-h*.5,y-h*.2]],'rgba(255,255,255,.35)');},
 poly:(pts,f)=>{const c=A.c;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.fillStyle=f;c.fill();},
 polys:(pts,s,lw)=>{const c=A.c;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();c.strokeStyle=s;c.lineWidth=lw||1;c.stroke();},
 stroke:(pts,s,lw,cap)=>{const c=A.c;c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.strokeStyle=s;c.lineWidth=lw||1;c.lineCap=cap||'round';c.lineJoin='round';c.stroke();c.lineCap='butt';},
 /* deterministic twinkling stars; scroll px offsets for parallax */
 stars:(n,seed,sx,sy,h,bright)=>{const c=A.c;h=h||H;for(let i=0;i<n;i++){const k=(i*7919+seed*104729)%100003,x=((k*13)%W+W-((sx||0)*(1+i%3)/3)%W)%W,y=((k*29)%h+h-((sy||0)*(1+i%3)/3)%h)%h,tw=.35+.65*Math.abs(Math.sin(A.t*.03+i)),s=i%9===0?1.6:i%3===0?1:.7;c.fillStyle='rgba(255,255,'+(220+i%36)+','+(tw*(bright||.9)).toFixed(2)+')';c.fillRect(x,y,s,s);}},
 /* silhouette hills/skyline band: y base, amplitude, color, scroll offset, frequency */
 hills:(y,amp,col,off,fq,seed)=>{const c=A.c;fq=fq||.02;seed=seed||1;c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=4){const u=(x+(off||0))*fq;c.lineTo(x,y-amp*(.5+.3*Math.sin(u+seed)+.2*Math.sin(u*2.3+seed*3)));}c.lineTo(W,H);c.closePath();c.fillStyle=col;c.fill();},
 skyline:(y,col,off,seed,win)=>{const c=A.c;off=off||0;let x=-((off%40)+40)%40-40,i=Math.floor(off/40);for(;x<W+40;x+=20,i++){const k=((i*2654435761)>>>0)%997,bh=18+k%46,bw=14+k%10;c.fillStyle=col;c.fillRect(x,y-bh,bw,bh+H);if(win)for(let wy=y-bh+4;wy<y-3;wy+=6)for(let wx=x+3;wx<x+bw-3;wx+=5)if((wx*7+wy*13+k)%5<2){c.fillStyle=win;c.fillRect(wx,wy,2,3);}}},
 vignette:(a)=>fr(0,0,W,H,rg(W/2,H/2,H*.35,W/2,H/2,H*.95,['rgba(0,0,0,0)','rgba(0,0,0,'+(a||.45)+')'])),
 grid:(y0,col,off,n)=>{const c=A.c;c.strokeStyle=col;c.lineWidth=.6;c.beginPath();for(let i=-12;i<=12;i++){c.moveTo(160+i*8,y0);c.lineTo(160+i*60,H);}for(let j=0;j<(n||10);j++){const t=((j+((off||0)%1))/(n||10)),yy=y0+(H-y0)*t*t;c.moveTo(0,yy);c.lineTo(W,yy);}c.stroke();},
 /* HUD panel + outlined text */
 panel:(x,y,w,h,acc)=>{if(A.gfx!=='off')X.soft(x,y,w,h,3,.4,1.5);X.rr(x,y,w,h,3,lg(0,y,0,y+h,['rgba(30,24,70,.82)','rgba(8,6,24,.86)']));X.rrs(x+.5,y+.5,w-1,h-1,3,acc?rgba(acc,.7):'rgba(255,255,255,.18)',1);A.c.fillStyle='rgba(255,255,255,.12)';A.c.fillRect(x+3,y+1,w-6,1);},
 ot:(s,x,y,col,sc,al)=>{const c=A.c,a=c.globalAlpha;c.globalAlpha=a*.8;for(const d of[[-1,0],[1,0],[0,-1],[0,1]])A.text(s,x+d[0],y+d[1],'#000000',sc,al,1);c.globalAlpha=a;A.text(s,x,y,col,sc,al,1);},
 /* top HUD bar: left text, right text, centre text */
 bar:(l,r,m,lc,rc)=>{fr(0,0,W,17,lg(0,0,0,17,['rgba(10,6,30,.92)','rgba(10,6,30,.55)']));if(A.gfx!=='off'){fr(0,18,W,4,lg(0,18,0,22,['rgba(0,0,0,.28)','rgba(0,0,0,0)']));fr(0,17,W,1,lg(0,0,W,0,['rgba(255,255,255,.04)','rgba(255,255,255,.3)','rgba(255,255,255,.04)']));}else fr(0,17,W,1,'rgba(255,255,255,.12)');if(l!==undefined&&l!=='')A.text(l,6,4,lc||A.K.y,2);if(r!==undefined&&r!=='')A.text(r,W-6,4,rc||A.K.w,2,'r');if(m)A.text(m,W/2,6,A.K.c,1,'c');},
 meter:(x,y,w,h,f,col,bg)=>{f=Math.max(0,Math.min(1,f||0));X.rr(x,y,w,h,h/2,bg||'rgba(0,0,0,.55)');if(f>0)X.rr(x+1,y+1,(w-2)*f,h-2,(h-2)/2,lg(0,y,0,y+h,[lt(col,1.5),col,lt(col,.65)]));A.c.fillStyle='rgba(255,255,255,.25)';A.c.fillRect(x+2,y+1,Math.max(0,(w-4)*f),1);if(f>.02&&h>=3)X.sheen(x+1,y+1,(w-2)*f,h-2,A.t,.28);},
 heart:(x,y,s,col)=>{s=s||1;X.disc(x-2*s,y,2.3*s,col||'#ff4f6d');X.disc(x+2*s,y,2.3*s,col||'#ff4f6d');X.poly([[x-4.2*s,y+.6*s],[x+4.2*s,y+.6*s],[x,y+5*s]],col||'#ff4f6d');A.c.fillStyle='rgba(255,255,255,.6)';A.c.fillRect(x-3*s,y-1.2*s,1.2*s,1.2*s);},
 /* textures */
 turf:(x,y,w,h,c1,c2,band,vert)=>{fr(x,y,w,h,c1);A.c.fillStyle=c2;band=band||16;if(vert){for(let i=0;i<w;i+=band*2)A.c.fillRect(x+i,y,Math.min(band,w-i),h);}else for(let i=0;i<h;i+=band*2)A.c.fillRect(x,y+i,w,Math.min(band,h-i));},
 wood:(x,y,w,h,col,vert)=>{fr(x,y,w,h,col);const c=A.c;c.fillStyle='rgba(0,0,0,.12)';if(vert)for(let i=0;i<w;i+=7)c.fillRect(x+i,y,1,h);else for(let i=0;i<h;i+=7)c.fillRect(x,y+i,w,1);c.fillStyle='rgba(255,255,255,.06)';if(vert)for(let i=3;i<w;i+=13)c.fillRect(x+i,y,2,h);else for(let i=3;i<h;i+=13)c.fillRect(x,y+i,w,2);},
 water:(x,y,w,h,c1,c2,t)=>{fr(x,y,w,h,lg(0,y,0,y+h,[c1,c2]));const c=A.c;c.fillStyle='rgba(255,255,255,.14)';for(let j=y+4;j<y+h;j+=9)for(let i=0;i<w;i+=26){const o=((t||0)*.5+j*3)%26;c.fillRect(x+((i+o)%w),j+Math.sin((i+j+(t||0)*.1))*1,9,1);}},
 /* cached static layer, re-rendered when key changes. fn draws in logical coords */
 /* Wall textures for the column (raycast) renderers: a 64x64 canvas per kind, made once from a seeded hash so it
    looks the same every run. Kinds: 'stone' (rough blocks, mortar, moss and soot), 'panel' (riveted metal plates
    with a lit seam), 'brick' (red brick). wallCol() draws one screen column of it: texture column u (0..1) stretched
    from top to top+h, then darkened toward fog = [r,g,b] by (1-f) and by side shading. */
 walltex:kind=>{const key='wt_'+kind;if(X._t[key]!==undefined)return X._t[key];if(typeof document==='undefined'){X._t[key]=null;return null;}
  const N=128,cv=document.createElement('canvas');cv.width=cv.height=N;const c=cv.getContext('2d'),hs=(x,y)=>{let h=Math.imul(x+374761393,668265263)^Math.imul(y+1442695041,2246822519);h=Math.imul(h^(h>>>13),3266489917);return((h^(h>>>16))>>>0)/4294967296;};
  const img=c.createImageData(N,N),d=img.data,set=(x,y,r,g,b)=>{const i=(y*N+x)*4;d[i]=r;d[i+1]=g;d[i+2]=b;d[i+3]=255;};
  // drawn at 128 px with the layout on a 64 px grid: fine grain and soft bevels at full resolution keep close-up walls sharp in HD
  for(let Y=0;Y<N;Y++)for(let XX=0;XX<N;XX++){const x=XX>>1,y=Y>>1,n=hs(XX,Y)*.7+hs(x,y)*.3,n2=hs(x>>2,y>>2);let r,g,b;
   if(kind==='panel'){const px=x%32,py=y%32,edge=px<1||py<1,lit=px===1||py===1,riv=(px===4||px===27)&&(py===4||py===27);const v=96+n2*18+n*10;r=v*.86;g=v*.92;b=v*1.06;if(edge){r=g=b=34;}else if(lit){r+=40;g+=44;b+=50;}if(riv){r=g=b=170;}if(py>14&&py<17&&px>6&&px<26){r*=.7;g*=.7;b*=.7;}if(hs(x>>3,y>>3)>.9){r*=.82;g*=.86;b*=.8;}}
   else{const bw=kind==='brick'?16:21,bh=kind==='brick'?8:13,row=Math.floor(y/bh),off=(row%2)*(bw>>1),bx=(x+off)%bw,by=y%bh,cell=hs(Math.floor((x+off)/bw),row),mort=bx<1||by<1;
    if(kind==='brick'){const v=.85+cell*.3;r=(150+n*30)*v;g=(68+n*16)*v;b=(52+n*12)*v;if(mort){r=g=b=74+n*10;}}
    else{const v=.78+cell*.35+(n2-.5)*.2;r=(118+n*26)*v;g=(102+n*22)*v;b=(88+n*20)*v;if(mort){r=48;g=40;b=36;}else if(by===1||bx===1){r+=18;g+=16;b+=14;}else if(by===bh-1||bx===bw-1){r*=.7;g*=.7;b*=.7;}
     if(y>40&&hs(XX>>2,7)>.55&&mort===false&&hs(XX,Y>>1)>.58){const mo=.5+.5*hs(XX>>1,Y);r*=.62+.2*mo;g*=.85;b*=.55+.1*mo;}if(y<10&&hs(x>>2,3)>.5){r*=.75;g*=.72;b*=.72;}}}
   const gr=.94+.06*Math.sin(Y*.05)+(hs(XX>>3,Y>>4)-.5)*.06;set(XX,Y,Math.min(255,r*gr)|0,Math.min(255,g*gr)|0,Math.min(255,b*gr)|0);}
  c.putImageData(img,0,0);return X._t[key]=cv;},_t:{},
 wallCol:(tex,u,x,top,w,h,f,fog)=>{const c=A.c;if(!tex||!c.drawImage){c.fillStyle='rgb('+fog.map(v=>v|0)+')';c.fillRect(x,top,w,h);return;}
  const tn=tex.width||64,tu=Math.min(tn-1,Math.max(0,u*tn|0));c.drawImage(tex,tu,0,1,tn,x,top,w,h);if(f<.995){c.fillStyle='rgba('+fog[0]+','+fog[1]+','+fog[2]+','+(1-Math.max(0,f)).toFixed(3)+')';c.fillRect(x,top,w,h);}},
 cache:(key,fn)=>{if(typeof document==='undefined'||!A.c||!A.c.drawImage){fn();return;}let e=X._c[key];if(!e){if(Object.keys(X._c).length>40)X._c={};const cv=document.createElement('canvas');cv.width=640;cv.height=480;const cx=cv.getContext('2d');cx.scale(2,2);const sv=A.c;A.c=cx;try{fn();}finally{A.c=sv;}e=X._c[key]=cv;}A.c.drawImage(e,0,0,W,H);},_c:{},
 /* local effects: rings, sparks, flashes, floating text. create one per game */
 fx:()=>{const L=[];let fl=0,flc='#ffffff';const o={
  ring:(x,y,col,r1,t)=>L.push({k:0,x,y,c:col,r1:r1||24,t:t||18,m:t||18}),
  spark:(x,y,col,n,sp)=>{for(let i=0;i<(n||10);i++){const a=Math.random()*6.283,v=(sp||2.5)*(.4+Math.random());L.push({k:1,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:col,t:14+Math.random()*14|0,m:28});}},
  debris:(x,y,col,n,sp)=>{for(let i=0;i<(n||8);i++){const a=Math.random()*6.283,v=(sp||2)*(.5+Math.random());L.push({k:3,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.5,c:col,t:30+Math.random()*20|0,m:50,s:1.5+Math.random()*2.5,r:Math.random()*6});}},
  pop:(x,y,txt,col)=>L.push({k:2,x,y,txt:String(txt),c:col||'#ffcf3f',t:40,m:40}),
  flash:(col,t)=>{fl=t||8;flc=col||'#ffffff';},
  draw:()=>{const c=A.c;for(const p of L){p.t--;const f=p.t/p.m;if(p.k===0){c.globalAlpha=Math.max(0,f);c.strokeStyle=p.c;c.lineWidth=1+2*f;c.beginPath();c.arc(p.x,p.y,Math.max(.5,p.r1*(1-f)+2),0,6.2832);c.stroke();}else if(p.k===1){p.x+=p.vx;p.y+=p.vy;p.vx*=.9;p.vy*=.9;c.globalAlpha=Math.max(0,f*1.4>1?1:f*1.4);c.strokeStyle=p.c;c.lineWidth=1.2;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*3,p.y-p.vy*3);c.stroke();}else if(p.k===3){p.x+=p.vx;p.y+=p.vy;p.vy+=.15;p.r+=.2;c.globalAlpha=Math.min(1,f*2);c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillStyle=p.c;c.fillRect(-p.s/2,-p.s/2,p.s,p.s);c.restore();}else{p.y-=.6;c.globalAlpha=Math.min(1,f*2);const hw=p.txt.length*2+2;A.text(p.txt,Math.max(hw,Math.min(W-hw,p.x)),Math.max(20,Math.min(H-8,p.y)),p.c,1,'c');}}c.globalAlpha=1;for(let i=L.length-1;i>=0;i--)if(L[i].t<=0)L.splice(i,1);if(L.length>300)L.splice(0,L.length-300);if(fl>0){c.globalAlpha=fl/16;c.fillStyle=flc;c.fillRect(0,0,W,H);c.globalAlpha=1;fl--;}},
  clear:()=>{L.length=0;fl=0;}};return o;},
 /* field supplies for cabinets with health and weapons. o = {area:[x0,y0,x1,y1], kinds:{med:fn,ammo:fn,...} (fn(item) applies it and
    returns the pop text), need:()=>({med:true}) asks for a kind to be sent soon ('now' sends it within a second), ok(x,y) rejects bad spots, area may be a function, every (frames between drops), vx/vy drift for scrolling games,
    r pickup radius, fx}. update(px,py) collects; draw() paints the crates. Kinds drawn: med, ammo, life, bomb, power, fuel. */
 supplies:o=>{const L=[],ks=Object.keys(o.kinds);let t=o.first||240,nt=0;const ar=o.area||[24,40,W-24,H-24];
  const spawn=(k,x,y)=>{const a=typeof ar==='function'?ar():ar;let n=0;do{if(x===undefined||n){x=a[0]+Math.random()*(a[2]-a[0]);y=a[1]+Math.random()*(a[3]-a[1]);}n++;}while(o.ok&&!o.ok(x,y)&&n<20);L.push({k,x,y,t:o.life||720,ph:Math.random()*6});};
  const COL={med:'#7dff9a',ammo:'#ffcf3f',life:'#ff6a8a',bomb:'#ff9a4a',power:'#9ad8ff',fuel:'#ffd060'};
  return{L,spawn,update(px,py){const nd=o.need?o.need():{};if(--t<=0){t=(o.every||420)+(Math.random()*120|0);let k=ks[Math.random()*ks.length|0];for(const q of ks)if(nd[q]&&!L.some(i=>i.k===q)){k=q;break;}spawn(k);}
    if(++nt>=60){nt=0;for(const q of ks)if(nd[q]==='now'&&!L.some(i=>i.k===q))spawn(q);}
    for(const i of L){i.t--;if(o.vx)i.x+=typeof o.vx==='function'?o.vx():o.vx;if(o.vy)i.y+=typeof o.vy==='function'?o.vy():o.vy;if(px!==undefined&&Math.hypot(i.x-px,i.y-py)<(o.r||13)){i.t=-1;const txt=o.kinds[i.k](i);if(!A.silent)A.sfx('power');if(o.fx){o.fx.ring(i.x,i.y,COL[i.k]||'#fff',26,12);if(txt)o.fx.pop(i.x,i.y-12,txt,COL[i.k]||'#fff');}}}
    for(let n=L.length-1;n>=0;n--){const i=L[n];if(i.t<=0||i.x<-30||i.x>W+30||i.y<-40||i.y>H+30)L.splice(n,1);}},
   draw(){const c=A.c;for(const i of L){if(i.t<100&&i.t%10<5)continue;const x=i.x,y=i.y+Math.sin(A.t*.12+i.ph)*1.5,col=COL[i.k]||'#fff';X.shadow(x,i.y+8,9,3,.4);X.glow(x,y,18,col,.32+.12*Math.sin(A.t*.2+i.ph));
    if(i.k==='med'){X.block(x-8,y-6,16,12,'#f2f2f6',2);c.fillStyle='#e03040';c.fillRect(x-1.6,y-4,3.2,8);c.fillRect(x-4,y-1.6,8,3.2);X.rr(x-3,y-8,6,2.5,1,'#9aa0b0');}
    else if(i.k==='ammo'){X.block(x-8,y-6,16,11,'#5a6a34',2);c.fillStyle='#2e3818';c.fillRect(x-8,y-2,16,1.5);for(let q=0;q<3;q++){X.rr(x-5+q*3.5,y-10,2.2,5,1,'#e8b040');X.disc(x-3.9+q*3.5,y-10,1.1,'#ffe8a0');}}
    else if(i.k==='life'){X.disc(x,y,8,X.rg(x-2,y-3,1,x,y,8,['#ffd0dc','#ff6a8a','#b02848']));X.heart(x,y,.9,'#ffffff');}
    else if(i.k==='bomb'){X.disc(x,y+1,6.5,X.rg(x-2,y-1,1,x,y,7,['#7a7a8a','#2a2a34','#101016']));X.rr(x-1.5,y-8,3,3,1,'#c8a060');X.disc(x+1,y-9,1.5,A.t%8<4?'#ffe070':'#ff6030');}
    else if(i.k==='fuel'){X.block(x-6,y-8,12,15,'#d04030',3);X.rr(x-2,y-10,4,3,1,'#888');if(y>8&&y<H-8&&x>6&&x<W-6)X.ot('F',x,y-3,'#fff0c0',1,'c');}
    else{X.disc(x,y,7.5,X.rg(x-2,y-3,1,x,y,8,['#ffffff','#9ad8ff','#3a6ab0']));X.poly([[x+1.5,y-5.5],[x-3.5,y+.8],[x-.2,y+.8],[x-1.5,y+5.5],[x+3.5,y-.8],[x+.2,y-.8]],'#0a2040');}
    A.ring(x,y,12+2*Math.sin(A.t*.15+i.ph),'rgba(255,255,255,.35)');}}};},
 /* squash/stretch helper: returns scale pair from a 0..1 impulse */
 sq:v=>[1+v*.35,1-v*.3]
};
A.gx=X;})();
