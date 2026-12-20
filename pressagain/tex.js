// PRESS AGAIN - painted materials. Every texture here is drawn at load time on a canvas (no image files): frosted and
// fractured glacier ice, wind-packed snow, cooling lava, wet deck planks, polished museum marble, the Earth and its
// clouds, and soft sprites for mist, spray and light cones. All of them tile.
import * as THREE from '../vendor/three.module.min.js';

const C=THREE.Color,TAU=Math.PI*2;
const mk=N=>{const c=document.createElement('canvas');c.width=c.height=N;return c;};
const rng=s=>()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};
/** tileable value noise: n(x,y) in 0..1 over an N x N image with G cells */
export function vnoise(N,G,sd){const r=rng(sd),g=[];for(let i=0;i<G*G;i++)g.push(r());const s=t=>t*t*(3-2*t);
 return(px,py)=>{const fx=px/N*G,fy=py/N*G,i0=Math.floor(fx),j0=Math.floor(fy),tx=s(fx-i0),ty=s(fy-j0),at=(i,j)=>g[((j%G+G)%G)*G+((i%G+G)%G)];
  return(at(i0,j0)*(1-tx)+at(i0+1,j0)*tx)*(1-ty)+(at(i0,j0+1)*(1-tx)+at(i0+1,j0+1)*tx)*ty;};}
const fbm=(N,sd,g0=4)=>{const a=vnoise(N,g0,sd),b=vnoise(N,g0*2,sd+3),c=vnoise(N,g0*4,sd+7),d=vnoise(N,g0*8,sd+11);return(x,y)=>a(x,y)*.5+b(x,y)*.27+c(x,y)*.15+d(x,y)*.08;};
function asTex(cv,srgb=true){const t=new THREE.CanvasTexture(cv);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;}
/** fill a canvas per pixel: f(i,j) -> [r,g,b] in 0..255 (sRGB bytes) */
function paint(N,f){const cv=mk(N),x=cv.getContext('2d'),im=x.createImageData(N,N),d=im.data;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const c=f(i,j),k=(j*N+i)*4;d[k]=c[0];d[k+1]=c[1];d[k+2]=c[2];d[k+3]=c[3]??255;}x.putImageData(im,0,0);return cv;}
/** draw with wrap-around so strokes that leave one edge come back on the other */
function wrap(x,N,f){for(const ox of[-N,0,N])for(const oy of[-N,0,N]){x.save();x.translate(ox,oy);f();x.restore();}}
/** normal map from the red channel of a height canvas */
function normalOf(hc,str=2){const N=hc.width,h=hc.getContext('2d').getImageData(0,0,N,N).data,cv=mk(N),x=cv.getContext('2d'),im=x.createImageData(N,N),d=im.data;
 const H=(i,j)=>h[(((j+N)%N)*N+((i+N)%N))*4]/255;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const ax=-(H(i+1,j)-H(i-1,j))*str,ay=(H(i,j+1)-H(i,j-1))*str,l=Math.hypot(ax,ay,1),k=(j*N+i)*4;d[k]=(ax/l*.5+.5)*255;d[k+1]=(ay/l*.5+.5)*255;d[k+2]=(1/l*.5+.5)*255;d[k+3]=255;}
 x.putImageData(im,0,0);return asTex(cv,false);}
const mix=(a,b,t)=>a+(b-a)*t,ramp=(stops,t)=>{t=Math.max(0,Math.min(1,t));for(let i=1;i<stops.length;i++)if(t<=stops[i][0]){const a=stops[i-1],b=stops[i],k=(t-a[0])/(b[0]-a[0]||1);return[mix(a[1],b[1],k),mix(a[2],b[2],k),mix(a[3],b[3],k)];}const z=stops[stops.length-1];return[z[1],z[2],z[3]];};
const CACHE=new Map();const memo=(k,f)=>{if(!CACHE.has(k))CACHE.set(k,f());return CACHE.get(k);};

/* ---------------- glacier ice ----------------
   deep blue body with paler veils, white frost blooms, fracture webs that catch the light, strings of trapped bubbles.
   o.cracks: how fractured (0..1); o.frost: how much rime (0..1). Returns {map, normalMap, glow (emissive map)}. */
export function iceTex(o={}){const cr=o.cracks??.35,fr=o.frost??.4,sd=o.sd??5;return memo('ice'+cr+fr+sd,()=>{const N=512,r=rng(sd*31+7),f1=fbm(N,sd,3),f2=fbm(N,sd+40,6),f3=vnoise(N,48,sd+80);
 const deep=[[0,22,78,150],[.35,48,132,205],[.62,112,190,236],[.82,186,230,250],[1,246,252,255]];
 const cv=paint(N,(i,j)=>{const w=f2(i,j),v=f1(i+w*90,j+w*40),veil=.5+.5*Math.sin((i*.9+j*.35)/N*TAU*2+w*7);let t=.18+v*.55+veil*.16;
  const rime=Math.max(0,f2(i*1.7+60,j*1.7)-(.62-fr*.3))*3.2;t=Math.min(1,t+rime*.8+(f3(i,j)>.9?.12:0));return ramp(deep,t);});
 const x=cv.getContext('2d'),hc=paint(N,(i,j)=>{const v=f1(i,j)*150+f2(i,j)*60+f3(i,j)*20;return[v,v,v];}),hx=hc.getContext('2d');
 // fracture webs: a jagged main crack with side branches; a bright core, a soft halo and a dark groove in the height map
 const crack=(px,py,a,len,w,depth)=>{const pts=[[px,py]];let ang=a;for(let s=0;s<len;s+=10){ang+=(r()-.5)*.9;px+=Math.cos(ang)*10;py+=Math.sin(ang)*10;pts.push([px,py]);if(depth<2&&r()<.16)crack(px,py,ang+(r()<.5?1:-1)*(.5+r()*.8),len*(.25+r()*.3),w*.6,depth+1);}
  const draw=(ctx,style,lw)=>wrap(ctx,N,()=>{ctx.strokeStyle=style;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.beginPath();pts.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();});
  draw(x,'rgba(190,235,255,.16)',w*7);draw(x,'rgba(14,60,120,.35)',w*2.2);draw(x,'rgba(255,255,255,.9)',w);draw(hx,'rgba(0,0,0,.75)',w*2.2);};
 for(let k=0;k<3+cr*16;k++)crack(r()*N,r()*N,r()*TAU,120+r()*260*(.5+cr),1.1+cr*1.3,0);
 // trapped bubbles in rising strings, and pinpoint glints
 for(let k=0;k<26;k++){let bx=r()*N,by=r()*N;const n=3+(r()*7|0);for(let q=0;q<n;q++){const rad=1+r()*3.2;wrap(x,N,()=>{x.strokeStyle='rgba(235,250,255,.55)';x.lineWidth=.9;x.beginPath();x.arc(bx,by,rad,0,TAU);x.stroke();x.fillStyle='rgba(255,255,255,.5)';x.fillRect(bx-rad*.4,by-rad*.4,1,1);});by-=5+r()*9;bx+=(r()-.5)*6;}}
 for(let k=0;k<340;k++){x.fillStyle='rgba(255,255,255,'+(.35+r()*.6)+')';const s=r()<.12?2:1;x.fillRect(r()*N,r()*N,s,s);}
 // the glow map: the pale veils and fractures let light through, the deep blue does not
 const src=x.getImageData(0,0,N,N).data,gc=paint(N,(i,j)=>{const k=(j*N+i)*4,l=(src[k]+src[k+1]+src[k+2])/765,g=Math.pow(l,2.2);return[30+g*120,90+g*150,150+g*105];});
 return{map:asTex(cv),normalMap:normalOf(hc,o.bump??2.2),glow:asTex(gc)};});}

/* ---------------- snow: wind-packed, with ripples (sastrugi) and blue shadows in the hollows ---------------- */
export function snowTex(sd=9){return memo('snow'+sd,()=>{const N=256,f1=fbm(N,sd,4),f2=vnoise(N,64,sd+5),r=rng(sd);
 const H=(i,j)=>{const w=f1(i,j);return .5+.5*Math.sin((j+w*70+i*.18)/N*TAU*7)*.45+w*.55;};
 const cv=paint(N,(i,j)=>{const h=H(i,j),t=Math.max(0,Math.min(1,h*.75+.2+f2(i,j)*.06));return[mix(176,255,t),mix(202,255,t),mix(236,255,t)];}),x=cv.getContext('2d');
 for(let k=0;k<260;k++){x.fillStyle='rgba(255,255,255,'+(.5+r()*.5)+')';x.fillRect(r()*N,r()*N,1,1);}
 const hc=paint(N,(i,j)=>{const v=H(i,j)*200+f2(i,j)*40;return[v,v,v];});return{map:asTex(cv),normalMap:normalOf(hc,1.6)};});}

/* ---------------- lava: a black crust broken into plates with the melt showing through the seams ---------------- */
export function lavaTex(sd=3){return memo('lava'+sd,()=>{const N=256,G=7,r=rng(sd),pts=[];for(let j=0;j<G;j++)for(let i=0;i<G;i++)pts.push([(i+.15+r()*.7)/G*N,(j+.15+r()*.7)/G*N]);const f=fbm(N,sd+2,5);
 const cell=(x,y)=>{let d1=1e9,d2=1e9;const ci=Math.floor(x/N*G),cj=Math.floor(y/N*G);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const ii=((ci+a)%G+G)%G,jj=((cj+b)%G+G)%G,p=pts[jj*G+ii];let dx=Math.abs(p[0]-x),dy=Math.abs(p[1]-y);dx=Math.min(dx,N-dx);dy=Math.min(dy,N-dy);const d=Math.hypot(dx,dy);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return d2-d1;};
 const E=[],cv=paint(N,(i,j)=>{const w=f(i,j),e=cell(i+w*26,j+w*26),hot=Math.max(0,1-e/(5+w*9));E.push(hot);const k=.12+w*.2;return[mix(40*k*4,255,hot*hot),mix(30*k*3,150,hot*hot*hot),mix(28*k*3,30,hot)];});
 const gc=paint(N,(i,j)=>{const h=E[j*N+i];return[255*Math.pow(h,1.2),170*Math.pow(h,2.4),40*Math.pow(h,5)];});
 const hc=paint(N,(i,j)=>{const v=(1-E[j*N+i])*200+f(i,j)*50;return[v,v,v];});return{map:asTex(cv),glow:asTex(gc),normalMap:normalOf(hc,2.5)};});}

/* ---------------- wet deck planks: grain, caulked seams, nail heads and standing water that mirrors the sky ---------------- */
export function deckTex(sd=6){return memo('deck'+sd,()=>{const N=512,f=fbm(N,sd,4),g=vnoise(N,96,sd+9),r=rng(sd),PL=64;
 const wet=(i,j)=>Math.max(0,Math.min(1,(f(i*1.3+90,j*1.3)-.5)*5));
 const cv=paint(N,(i,j)=>{const row=Math.floor(j/PL),u=(i+row*173)%N,w=f(i,j),grain=.5+.5*Math.sin(j*.55+Math.sin(i*.02+row)*3+w*9),seam=j%PL<3||u%256<3;
  let t=.3+grain*.28+g(i,j)*.14+(row%3)*.06;if(seam)t=.05;const wt=wet(i,j),k=1-wt*.38;return[mix(52,172,t)*k,mix(30,112,t)*k,mix(16,62,t)*k*(1+wt*.25)];}),x=cv.getContext('2d');
 for(let row=0;row<N/PL;row++)for(let k=0;k<4;k++){const u=((k%2?10:246)+(k>1?256:0)-row*173%N+N*4)%N;x.fillStyle='rgba(20,14,10,.8)';x.beginPath();x.arc(u,row*PL+PL/2+(k%2?-14:14),2.4,0,TAU);x.fill();x.fillStyle='rgba(255,230,190,.35)';x.fillRect(u-1,row*PL+PL/2+(k%2?-15:13),1,1);}
 const hc=paint(N,(i,j)=>{const row=Math.floor(j/PL),u=(i+row*173)%N,seam=j%PL<3||u%256<3,v=seam?0:150+f(i,j)*60+Math.sin(j*.55)*18;return[v,v,v];});
 const rc=paint(N,(i,j)=>{const wt=wet(i,j),v=mix(205,26,wt);return[0,v,0];}); // roughness lives in the green channel
 return{map:asTex(cv),normalMap:normalOf(hc,2),roughnessMap:asTex(rc,false)};});}

/* ---------------- museum floor: a chequer of cream and green marble with veins and brass inlay ---------------- */
export function marbleFloorTex(){return memo('floor',()=>{const N=512,f=fbm(N,71,3),g=fbm(N,75,8),T=128;
 const cv=paint(N,(i,j)=>{const a=(Math.floor(i/T)+Math.floor(j/T))%2,w=f(i,j),vein=Math.pow(Math.abs(Math.sin((i+j*.6)/N*TAU*3+w*10+g(i,j)*3)),.18),joint=(i%T<2||j%T<2);
  if(joint)return[168,130,62];const k=.72+vein*.28;return a?[232*k,222*k,202*k]:[38+70*(1-vein),70+60*(1-vein),62+50*(1-vein)];});
 const rc=paint(N,(i,j)=>{const v=(i%T<2||j%T<2)?120:38+g(i,j)*40;return[0,v,0];});return{map:asTex(cv),roughnessMap:asTex(rc,false)};});}

/* ---------------- the Earth: oceans, continents, deserts, ice caps; and a separate sheet of cloud ---------------- */
export function earthTex(){return memo('earth',()=>{const W=1024,Hh=512,N=W,f=fbm(N,91,4),g=fbm(N,97,9),cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const x=cv.getContext('2d'),im=x.createImageData(W,Hh),d=im.data;
 for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){const lat=Math.abs(j/Hh-.5)*2,h=f(i,j*2)*.75+g(i,j*2)*.25-lat*lat*.12,k=(j*W+i)*4;let c;
  if(lat>.86+g(i,j*2)*.1)c=[240,246,252];else if(h<.5){const t=Math.max(0,(h-.3)/.2);c=[mix(8,30,t),mix(34,104,t),mix(96,170,t)];}
  else{const t=Math.min(1,(h-.5)/.22),dry=Math.max(0,1-Math.abs(lat-.3)*5)*g(i+300,j*2);c=dry>.35?[mix(176,150,t),mix(150,116,t),mix(96,74,t)]:[mix(58,96,t),mix(118,104,t),mix(52,60,t)];if(h>.74)c=[226,230,232];}
  d[k]=c[0];d[k+1]=c[1];d[k+2]=c[2];d[k+3]=255;}
 x.putImageData(im,0,0);const map=asTex(cv);
 const cc=document.createElement('canvas');cc.width=W;cc.height=Hh;const cx=cc.getContext('2d'),ci=cx.createImageData(W,Hh),e=ci.data,c1=fbm(N,113,5),c2=fbm(N,117,11);
 for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){const w=c2(i,j*2),v=c1(i+w*120,j*2+w*60)*.7+w*.3,a=Math.max(0,Math.min(1,(v-.5)*5)),k=(j*W+i)*4;e[k]=e[k+1]=e[k+2]=255;e[k+3]=a*235;}
 cx.putImageData(ci,0,0);return{map,clouds:asTex(cc)};});}

/* ---------------- soft sprites ---------------- */
/** a wisp of mist or spray: a few overlapping soft blobs */
export function puffTex(sd=1){return memo('puff'+sd,()=>{const N=128,cv=mk(N),x=cv.getContext('2d'),r=rng(sd*13+1);for(let k=0;k<9;k++){const px=N*(.3+r()*.4),py=N*(.35+r()*.3),rad=N*(.16+r()*.2),g=x.createRadialGradient(px,py,0,px,py,rad);g.addColorStop(0,'rgba(255,255,255,.32)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,N,N);}
 const t=new THREE.CanvasTexture(cv);return t;});}
/** a long band of mist that fades at both ends and at its top and bottom */
export function bandTex(sd=1){return memo('band'+sd,()=>{const W=512,H=128,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),f=fbm(256,sd+20,3),im=x.createImageData(W,H),d=im.data;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const v=f(i/2,j*1.2),ey=Math.sin(j/H*Math.PI),ex=Math.min(1,Math.min(i,W-i)/90),a=Math.max(0,(v-.3)*1.9)*ey*ey*ex,k=(j*W+i)*4;d[k]=d[k+1]=d[k+2]=255;d[k+3]=Math.min(255,a*255);}
 x.putImageData(im,0,0);return new THREE.CanvasTexture(cv);});}
/** a spotlight cone: bright at the lamp, fading down and out to the sides */
export function coneTex(){return memo('cone',()=>{const W=64,H=128,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),im=x.createImageData(W,H),d=im.data;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=Math.abs(i/W-.5)*2,v=j/H,a=Math.pow(1-u,1.5)*Math.pow(1-v,1.3),k=(j*W+i)*4;d[k]=d[k+1]=d[k+2]=255;d[k+3]=a*255;}x.putImageData(im,0,0);return new THREE.CanvasTexture(cv);});}

/* ---------------- materials built on the textures ---------------- */
/** glacier ice that seems lit from inside: glossy, clear-coated, with the glow map feeding the emissive channel */
export function iceMat(o={}){const t=iceTex(o),m=new THREE.MeshPhysicalMaterial({map:t.map,normalMap:t.normalMap,normalScale:new THREE.Vector2(.7,.7),roughness:o.rough??.1,metalness:0,clearcoat:1,clearcoatRoughness:.06,
  emissive:new C(o.glow??0x2a78b8),emissiveMap:t.glow,emissiveIntensity:o.glowK??.55,color:o.color??0xffffff,vertexColors:!!o.vc,transparent:!!o.alpha,opacity:o.alpha??1,ior:1.31,reflectivity:.6,sheen:.4,sheenColor:new C(0xbfe8ff),sheenRoughness:.3});
 return rim(m,o.rim??'.35,.7,1.',o.rimP??3,o.rimK??.55,'pa-ice');}
export function snowMat(o={}){const t=snowTex(o.sd??9);return rim(new THREE.MeshStandardMaterial({map:t.map,normalMap:t.normalMap,normalScale:new THREE.Vector2(.6,.6),roughness:.82,color:o.color??0xffffff,vertexColors:!!o.vc,emissive:new C(0x4a78b0),emissiveIntensity:.12}),'.55,.75,1.',2.5,.3,'pa-snow');}
/** add a Fresnel rim to a standard material (ice edges, snow back-light, wet highlights) */
export function rim(m,col,pow,k,key){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vec3('+col+')*pow(fr,'+pow.toFixed(2)+')*'+k.toFixed(2)+';}');};m.customProgramCacheKey=()=>key+col+pow+k;return m;}

/* ---------------- museum plinth: walnut wainscot with raised, bevelled panels, a brass rail and a dark skirting ----------------
   one panel per texture, drawn so the top rail sits at v = 1 and the skirting at v = 0 */
export function wainscotTex(){return memo('wain',()=>{const N=512,f=fbm(N,91,3),g=vnoise(N,128,93);
 // height: 0 skirting / grooves, .55 frame, 1 panel face, bevel ramps between them
 const H=(i,j)=>{const y=1-j/N;if(y<.05)return .2;if(y>.9&&y<.94)return .9;if(y>=.94)return .6;const px=Math.min(i,N-1-i)/N,py=Math.min(j-N*.12,N*.86-j)/N,e=Math.min(px-.07,py);
  if(py<0)return .55;if(e<0)return .55;if(e<.025)return .55+e/.025*.25;if(e<.035)return .8-(e-.025)/.01*.2;return .6+.4*Math.min(1,(e-.035)/.04);};
 const hc=paint(N,(i,j)=>{const v=H(i,j)*200+g(i,j)*12;return[v,v,v];});
 const cv=paint(N,(i,j)=>{const y=1-j/N;if(y>.9&&y<.94){const s=.75+.25*Math.sin(j*1.3);return[200*s,156*s,82*s];}
  const w=f(i,j),grain=.5+.5*Math.sin(i*.09+Math.sin(j*.011+w*4)*1.3+w*5),h=H(i,j),k=(.55+grain*.3+g(i,j)*.15)*(y<.05?.55:1)*(.8+h*.3);
  return[86*k,52*k,32*k];});
 const rc=paint(N,(i,j)=>{const y=1-j/N;const v=y>.9&&y<.94?70:mix(110,160,f(i,j));return[0,v,0];});
 return{map:asTex(cv),normalMap:normalOf(hc,3),roughnessMap:asTex(rc,false)};});}

/* ---------------- Pompeian wall plaster: ochre panels framed in oxblood lines, a little candelabrum between them,
   cracked and smudged with soot; one panel per tile ---------------- */
export function frescoTex(){return memo('fresco',()=>{const N=256,f=fbm(N,121,4),g=vnoise(N,64,123),r=rng(125);
 const cv=paint(N,(i,j)=>{const w=f(i,j),k=.82+w*.3+g(i,j)*.06;return[226*k,178*k,96*k];}),x=cv.getContext('2d');
 x.strokeStyle='rgba(122,30,22,.6)';x.lineWidth=3;x.strokeRect(20,16,216,224);x.lineWidth=1;x.strokeRect(28,24,200,208);
 // candelabrum on the seam between panels, drawn on both edges so it wraps
 wrap(x,N,()=>{x.strokeStyle='rgba(60,40,24,.4)';x.lineWidth=1.5;x.beginPath();x.moveTo(0,30);x.lineTo(0,226);x.stroke();for(const y of[70,130,190]){x.beginPath();x.ellipse(0,y,7,3,0,0,TAU);x.stroke();}x.fillStyle='rgba(122,30,22,.5)';x.beginPath();x.arc(0,30,5,0,TAU);x.fill();});
 // a faint garland across the top of the panel
 x.strokeStyle='rgba(70,90,40,.35)';x.lineWidth=1.5;x.beginPath();x.moveTo(40,40);x.quadraticCurveTo(128,80,216,40);x.stroke();
 // cracks and soot
 for(let n=0;n<5;n++){let px=r()*N,py=r()*N,a=r()*TAU;x.strokeStyle='rgba(60,40,20,.5)';x.lineWidth=1;x.beginPath();x.moveTo(px,py);for(let s=0;s<14;s++){a+=(r()-.5)*1.2;px+=Math.cos(a)*6;py+=Math.sin(a)*6;x.lineTo(px,py);}x.stroke();}
 const im=x.getImageData(0,0,N,N),d=im.data;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const s=Math.max(0,f(i+40,j*.6)-.55)*1.4,k=(j*N+i)*4;d[k]*=1-s;d[k+1]*=1-s;d[k+2]*=1-s;}x.putImageData(im,0,0);
 return asTex(cv);});}
