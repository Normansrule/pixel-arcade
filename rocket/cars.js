// ROCKET ARENA — car models. Two original sports cars built from station curves (plan width, sill, shoulder, fender
// top, roof line) swept nose to tail: one continuous body shell with a real greenhouse (windscreen, side glass, rear
// screen set between painted pillars), cut-out wheel arches with liners, headlights faired into the fenders, a tail
// light bar, splitter, diffuser, mirrors and a wing. Wheels sit inside the arches, steer, spin and ride on suspension.
import * as THREE from '../vendor/three.module.min.js';
import {CAR} from './physics.js';
import {addFlakes} from '../js/kit3d/paint.js';
const V=THREE.Vector3;
const M=(x=0,y=0,z=0,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V(1,1,1));
// smooth curve through [z,value] keys (cubic Hermite, finite-difference tangents)
function curve(keys){const n=keys.length,m=[];for(let i=0;i<n;i++){const a=keys[Math.max(0,i-1)],b=keys[Math.min(n-1,i+1)];m.push((b[1]-a[1])/(b[0]-a[0]));}
 return z=>{if(z<=keys[0][0])return keys[0][1];if(z>=keys[n-1][0])return keys[n-1][1];let i=0;while(keys[i+1][0]<z)i++;const a=keys[i],b=keys[i+1],h=b[0]-a[0],t=(z-a[0])/h,t2=t*t,t3=t2*t;
  return(2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*b[1]+(t3-t2)*h*m[i+1];};}
export const WR=.38,RA=.455,ZF=1.24,ZR=-1.2;
/* w: half width at the shoulder · yb: underside · ys: shoulder height · dk: fender top / window sill height ·
   tp: centreline height (bonnet, roof, deck) · wr: half width of the roof rail (or bonnet crown) · ins: tumble-home at the sill */
const STYLES=[
 {n:'VANGUARD',zT:-2.07,zN:2.1,wing:true,stripe:0,
  w:[[-2.07,.99],[-1.85,1.1],[-1.2,1.17],[-.25,1.09],[.5,1.1],[1.24,1.14],[1.75,1.06],[1.98,.93],[2.1,.74]],
  yb:[[-2.07,.4],[-1.7,.24],[-1.2,.2],[1.5,.2],[1.9,.22],[2.1,.27]],
  ys:[[-2.07,.7],[-1.2,.66],[0,.6],[1.24,.58],[1.9,.47],[2.1,.41]],
  dk:[[-2.07,.92],[-1.2,.97],[-.3,.91],[.6,.88],[1.24,.885],[1.7,.76],[1.98,.6],[2.1,.52]],
  tp:[[-2.07,.92],[-1.7,.99],[-1.15,1.07],[-.62,1.255],[-.05,1.27],[.74,.9],[1.24,.84],[1.7,.73],[1.98,.59],[2.1,.52]],
  wr:[[-2.07,.62],[-1.15,.66],[-.62,.63],[-.05,.63],[.74,.84],[1.24,.6],[2.1,.42]],
  ins:[[-2.07,.1],[-1.2,.13],[-.4,.22],[.5,.2],[1.24,.12],[2.1,.08]],
  ws:[-.03,.72],roof:[-.64,-.03],rs:[-1.52,-.64],side:[-.9,.6],pil:[-.2],head:[1.5,1.93],mirror:.56,doors:[.6,-.46],intake:-.72},
 {n:'COMET',zT:-2.06,zN:2.12,wing:false,stripe:1,
  w:[[-2.06,.95],[-1.85,1.08],[-1.2,1.16],[-.3,1.08],[.6,1.09],[1.24,1.13],[1.78,1.05],[2.0,.92],[2.12,.72]],
  yb:[[-2.06,.38],[-1.7,.23],[-1.2,.2],[1.5,.2],[1.9,.22],[2.12,.28]],
  ys:[[-2.06,.72],[-1.2,.66],[0,.6],[1.24,.6],[1.9,.5],[2.12,.42]],
  dk:[[-2.06,.97],[-1.2,.98],[-.4,.92],[.3,.9],[1.24,.9],[1.72,.8],[2.0,.62],[2.12,.53]],
  tp:[[-2.06,.99],[-1.86,1.01],[-1.05,1.22],[-.82,1.27],[-.32,1.27],[.38,.93],[1.0,.93],[1.5,.86],[1.9,.68],[2.12,.53]],
  wr:[[-2.06,.7],[-1.86,.66],[-.82,.64],[-.32,.64],[.38,.84],[1.24,.6],[2.12,.4]],
  ins:[[-2.06,.1],[-1.2,.13],[-.5,.22],[.2,.2],[1.24,.12],[2.12,.08]],
  ws:[-.3,.36],roof:[-.84,-.3],rs:[-1.8,-.84],side:[-1.3,.24],pil:[-.5],head:[1.52,1.95],mirror:.2,doors:[.26,-.72],intake:0}];
// half cross-section at z: lower shell (underside, sill, shoulder up to the fender top) and upper shell (side glass band, roof)
const NL=4,N1=3,N2=6;
function section(S,z){const w=S.w(z),yb=S.yb(z),ys=Math.max(yb+.12,S.ys(z)),dk=Math.max(ys+.06,S.dk(z)),tp=Math.max(dk,S.tp(z)),cab=THREE.MathUtils.smoothstep(tp-dk,.03,.2),wb=w-S.ins(z),wr=Math.min(wb-.02,S.wr(z)),yr=tp-(.035+.03*cab);
 const c=[[w-.2,yb],[w-.035,yb+.09],[w,ys],[w-.03,(ys+dk)/2+.04],[wb,dk]],low=[[0,yb],[(w-.2)*.5,yb]];
 for(let i=0;i<4;i++){const p0=c[Math.max(0,i-1)],p1=c[i],p2=c[i+1],p3=c[Math.min(4,i+2)];for(let k=0;k<NL;k++){const t=k/NL,t2=t*t,t3=t2*t;
   low.push([.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);}}
 low.push([wb,dk]);const up=[];
 for(let k=0;k<N1;k++){const t=k/N1;up.push([wb+(wr-wb)*t+Math.sin(t*Math.PI)*.025*cab,dk+(yr-dk)*t]);}
 for(let k=0;k<=N2;k++){const t=k/N2;up.push([wr*(1-t)+Math.sin(t*Math.PI)*wr*.06,yr+(tp-yr)*(1-(1-t)*(1-t))]);}
 return{low,up,w,dk,tp,wb};}
// a grid of rows (one per station, x>=0 half) -> one non-indexed geometry per class, mirrored, smooth inside a class
function shells(rows,zs,cls,col){const out={},nr=rows.length,nc=rows[0].length;
 const groups={};for(let i=0;i<nr-1;i++)for(let j=0;j<nc-1;j++){const k=cls(i,j);if(k)(groups[k]||(groups[k]=[])).push(i,j);}
 for(const k in groups){const map=new Map(),pos=[],idx=[],vid=(i,j)=>{const key=i*nc+j;let v=map.get(key);if(v===undefined){v=pos.length/3;map.set(key,v);pos.push(rows[i][j][0],rows[i][j][1],zs[i]);}return v;};
  const g=groups[k];for(let q=0;q<g.length;q+=2){const i=g[q],j=g[q+1],a=vid(i,j),b=vid(i,j+1),c=vid(i+1,j),d=vid(i+1,j+1);idx.push(a,b,c,b,d,c);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  const P=geo.attributes.position,N=geo.attributes.normal,n=P.count;for(let v=0;v<n;v++)if(Math.abs(P.getX(v))<1e-5){const y=N.getY(v),z=N.getZ(v),l=Math.hypot(y,z)||1;N.setXYZ(v,0,y/l,z/l);}
  // mirror
  const p2=new Float32Array(n*6),n2=new Float32Array(n*6);p2.set(P.array);n2.set(N.array);for(let v=0;v<n;v++){p2[(n+v)*3]=-P.getX(v);p2[(n+v)*3+1]=P.getY(v);p2[(n+v)*3+2]=P.getZ(v);n2[(n+v)*3]=-N.getX(v);n2[(n+v)*3+1]=N.getY(v);n2[(n+v)*3+2]=N.getZ(v);}
  const i2=idx.slice();for(let q=0;q<idx.length;q+=3)i2.push(idx[q]+n,idx[q+2]+n,idx[q+1]+n);
  const full=new THREE.BufferGeometry();full.setAttribute('position',new THREE.BufferAttribute(p2,3));full.setAttribute('normal',new THREE.BufferAttribute(n2,3));full.setIndex(i2);
  const flat=full.toNonIndexed();full.dispose();geo.dispose();
  if(col){const fp=flat.attributes.position,cc=new Float32Array(fp.count*3),tc=new THREE.Color();for(let v=0;v<fp.count;v++){col(fp.getX(v),fp.getY(v),fp.getZ(v),k,tc);cc[v*3]=tc.r;cc[v*3+1]=tc.g;cc[v*3+2]=tc.b;}flat.setAttribute('color',new THREE.BufferAttribute(cc,3));}
  out[k]=flat;}
 return out;}
// merge non-indexed-able geometries: [geometry, matrix?, color?]; keeps position, normal and (when any colour is given) colour
function merge(list){const gs=list.filter(e=>e&&e[0]).map(([g,m,c])=>{g=g.index?g.toNonIndexed():g.clone();if(m)g.applyMatrix4(m);g.userData.c=c;return g;});let n=0;gs.forEach(g=>n+=g.attributes.position.count);
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3).fill(1);let o=0;
 for(const g of gs){const k=g.attributes.position.count;pos.set(g.attributes.position.array,o*3);if(!g.attributes.normal)g.computeVertexNormals();nor.set(g.attributes.normal.array,o*3);
  if(g.attributes.color)col.set(g.attributes.color.array,o*3);else if(g.userData.c){const c=g.userData.c;for(let i=0;i<k;i++){col[(o+i)*3]=c.r;col[(o+i)*3+1]=c.g;col[(o+i)*3+2]=c.b;}}o+=k;g.dispose();}
 const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(pos,3));r.setAttribute('normal',new THREE.BufferAttribute(nor,3));r.setAttribute('color',new THREE.BufferAttribute(col,3));return r;}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const flameMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:{value:0},uC:{value:new THREE.Color()},uS:{value:0}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uT,uS;uniform vec3 uC;varying vec2 vUv;float h(float x){return fract(sin(x*91.7)*437.5);}
 void main(){float y=vUv.y;float fl=.72+.28*sin(uT*70.+y*24.+vUv.x*12.)*h(floor(uT*30.));float core=smoothstep(.15,.95,y);vec3 c=mix(uC,vec3(3.2,2.9,2.6),core*core);
  float dia=.75+.25*sin((1.-y)*26.-uT*40.);float a=pow(y,1.25)*fl*uS*dia;gl_FragColor=vec4(c*a,1.);}`});
// tyre + rim (spins), brake disc + caliper (does not)
function wheelParts(T){const k=WR/.45,tyC=new THREE.Color(.03,.03,.034),rimC=new THREE.Color(.2,.21,.24),rimHi=new THREE.Color(.72,.74,.8);
 const lathe=(pts,seg)=>{const g=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0]*k,p[1]*.9)),seg);g.rotateZ(Math.PI/2);return g;};
 const sp=[[lathe([[.3,-.19],[.38,-.2],[.43,-.185],[.45,-.15],[.455,-.08],[.455,.08],[.45,.15],[.43,.185],[.38,.2],[.3,.19]],36),null,tyC]];
 for(let i=0;i<30;i++){const a=i/30*Math.PI*2;sp.push([box(.3,.02,.05),M(0,Math.cos(a)*(WR-.002),Math.sin(a)*(WR-.002),a),new THREE.Color(.02,.02,.024)]);}
 sp.push([lathe([[.05,.2],[.27,.17],[.305,.15],[.305,-.12],[.27,-.15],[.1,-.1]],30),null,rimC]);
 for(let i=0;i<5;i++){const a=i/5*Math.PI*2;for(const o of[-.16,.16])sp.push([box(.045,.25*k,.05*k),M(.15,Math.cos(a+o*.6)*.155*k,Math.sin(a+o*.6)*.155*k,a+o),rimHi]);}
 sp.push([new THREE.CylinderGeometry(.06,.07,.06,12),M(.17,0,0,0,0,Math.PI/2),rimHi]);
 const wheel=merge(sp);
 const disc=merge([[new THREE.CylinderGeometry(.235*k,.235*k,.035,28),M(-.02,0,0,0,0,Math.PI/2),new THREE.Color(.45,.45,.48)],[new THREE.CylinderGeometry(.1*k,.1*k,.06,14),M(-.02,0,0,0,0,Math.PI/2),new THREE.Color(.2,.2,.22)]]);
 const cal=merge([[box(.09,.17*k,.12*k),M(.04,.13*k,.13*k,.7)],[box(.09,.1*k,.08*k),M(.04,.2*k,.05*k,.5)]]);
 return{wheel,disc,cal};}
const cache={};
function build(style){if(cache[style])return cache[style];const D=STYLES[style%STYLES.length],S={};for(const k of['w','yb','ys','dk','tp','wr','ins'])S[k]=curve(D[k]);
 // stations: even steps plus every glass / light boundary so panel edges are straight
 const zset=new Set();const add=z=>zset.add(Math.round(Math.max(D.zT,Math.min(D.zN,z))*1000)/1000);for(let z=D.zT;z<D.zN;z+=.075)add(z);add(D.zN);
 for(const r of[D.ws,D.rs,D.side,D.head,D.roof])r.forEach(add);D.pil.forEach(z=>{add(z-.035);add(z+.035);});add(D.ws[0]+.1);add(D.side[0]);add(D.side[1]);add(D.zT+.035);add(D.zN-.03);
 const zs=[...zset].sort((a,b)=>a-b),secs=zs.map(z=>section(S,z));
 const inR=(z,r)=>z>r[0]-1e-4&&z<r[1]+1e-4;const zm=i=>(zs[i]+zs[i+1])/2;
 const skirt=new THREE.Color(.05,.05,.055),one=new THREE.Color(1,1,1),acc=new THREE.Color(1.5,1.5,1.55);
 const tone=(x,y,z,k,c)=>{if(k==='low'){const t=THREE.MathUtils.smoothstep(y,S.yb(z)+.1,S.yb(z)+.17);c.copy(skirt).lerp(one,t);}else{c.copy(one);if(D.stripe&&Math.abs(Math.abs(x)-.2)<.085)c.copy(acc);}};
 const low=shells(secs.map(s=>s.low),zs,()=> 'low',tone);
 const up=shells(secs.map(s=>s.up),zs,(i,j)=>{const z=zm(i);
  if(j<N1){if(inR(z,D.head)&&j<2)return'head';if(inR(z,D.side)&&z>D.rs[0]+.14&&z<D.ws[1]-.1)return D.pil.some(p=>Math.abs(z-p)<.035)?'trim':'glass';return'paint';}
  if(j>N1&&(inR(z,D.ws)||inR(z,D.rs)))return'glass';return'paint';},tone);
 // nose and tail caps (dark panels)
 const cap=(i,front)=>{const s=secs[i],ring=[...s.low,...s.up.slice(1)],z=zs[i],pos=[],cy=(s.tp+S.yb(z))/2;for(let k=0;k<ring.length-1;k++){for(const sx of[1,-1]){const a=ring[k],b=ring[k+1];
    const tri=front===(sx>0)?[0,cy,z,sx*a[0],a[1],z,sx*b[0],b[1],z]:[0,cy,z,sx*b[0],b[1],z,sx*a[0],a[1],z];pos.push(...tri);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;};
 const P=[[low.low],[up.paint]],K=[[cap(0,false)],[cap(zs.length-1,true)]],L=[],Gl=[[up.glass]];
 const dark=new THREE.Color(.06,.065,.075),white=new THREE.Color(3.2,3.1,2.9),red=new THREE.Color(3,.1,.08);
 if(up.trim){up.trim.deleteAttribute('color');K.push([up.trim,null,new THREE.Color(.02,.02,.024)]);}if(up.head)Gl.push([up.head]);
 // headlights: a dark lens faired into the fender with two projector lamps and an LED blade inside
 {const at=(z,j)=>{let i=0;while(i<zs.length-2&&zs[i+1]<z)i++;const a=secs[i].up[j],b=secs[i+1].up[j],t=(z-zs[i])/(zs[i+1]-zs[i]);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};
  for(const sx of[-1,1]){for(const f of[.3,.62]){const z=D.head[0]+(D.head[1]-D.head[0])*f,p=at(z,1);const g=new THREE.SphereGeometry(.062,12,8);g.scale(1,.45,1.25);L.push([g,M(sx*p[0],p[1]+.012,z),white]);}
   const z0=D.head[0]+.05,z1=D.head[1]-.03,p0=at(z0,0),p1=at(z1,0),len=Math.hypot(z1-z0,p1[1]-p0[1],p1[0]-p0[0]);
   L.push([box(.025,.02,len),new THREE.Matrix4().lookAt(new V(sx*p0[0],p0[1],z0),new V(sx*p1[0],p1[1],z1),new V(0,1,0)).setPosition(sx*(p0[0]+p1[0])/2,(p0[1]+p1[1])/2+.008,(z0+z1)/2),new THREE.Color(2.6,2.6,2.8)]);}}
 const wAt=z=>S.w(z),zT=D.zT,zN=D.zN;
 // nose: splitter, intake slats, daytime running lights
 K.push([box(wAt(zN)*2+.16,.03,.26),M(0,S.yb(zN)-.02,zN-.07)]);for(const sx of[-1,1])K.push([box(.22,.03,.3),M(sx*(wAt(zN-.2)-.1),S.yb(zN)-.02,zN-.24,0,-sx*.5)]);for(let k=0;k<3;k++)K.push([box(wAt(zN)*1.5,.018,.03),M(0,S.yb(zN)+.05+k*.055,zN+.012)]);
 for(const sx of[-1,1])L.push([box(.34,.022,.03),M(sx*(wAt(zN)-.22),S.dk(zN)-.06,zN+.01,0,-sx*.25),white]);
 // tail: full-width light bar, diffuser fins, twin exhausts, number plate recess
 L.push([box(wAt(zT)*1.72,.055,.03),M(0,S.dk(zT)-.13,zT-.012),red]);for(const sx of[-1,1])L.push([box(.2,.11,.03),M(sx*(wAt(zT)-.2),S.dk(zT)-.16,zT-.012),red]);
 for(let k=-3;k<=3;k++)K.push([box(.025,.17,.36),M(k*.22,S.yb(zT)-.04,zT+.14,.42)]);K.push([box(wAt(zT)*1.8,.03,.4),M(0,S.yb(zT)+.03,zT+.16,.42)]);
 for(const sx of[-1,1]){K.push([new THREE.CylinderGeometry(.105,.115,.26,16,1,true),M(sx*.36,.5,zT-.02,Math.PI/2),new THREE.Color(.5,.5,.55)]);K.push([new THREE.CircleGeometry(.1,16),M(sx*.36,.5,zT+.06,0,Math.PI),new THREE.Color(.01,.01,.01)]);}
 // sills, door shut lines, mirrors, side intakes
 for(const sx of[-1,1]){K.push([box(.07,.07,2.0),M(sx*(wAt(0)-.06),S.yb(0)+.035,.02)]);
  for(const z of D.doors)K.push([box(.012,S.dk(z)-S.ys(z)+.2,.014),M(sx*(wAt(z)-.012),(S.dk(z)+S.ys(z))/2-.04,z,0,0,sx*-.05)]);
  K.push([box(.14,.025,.05),M(sx*(wAt(D.mirror)-S.ins(D.mirror)+.03),S.dk(D.mirror)+.06,D.mirror)]);P.push([box(.15,.09,.075),M(sx*(wAt(D.mirror)-S.ins(D.mirror)+.13),S.dk(D.mirror)+.085,D.mirror-.015,0,sx*.2),one]);K.push([box(.13,.07,.01),M(sx*(wAt(D.mirror)-S.ins(D.mirror)+.125),S.dk(D.mirror)+.085,D.mirror-.056,0,sx*.2),new THREE.Color(.5,.55,.62)]);
  if(D.intake)for(let k=0;k<3;k++)K.push([box(.03,.035,.46),M(sx*(wAt(D.intake)-.005),S.ys(D.intake)-.04+k*.075,D.intake,0,sx*.06)]);
  // arch lips
  for(const zc of[ZF,ZR]){const lip=new THREE.TorusGeometry(RA+.008,.024,6,22,Math.PI*1.16);lip.rotateY(Math.PI/2);lip.rotateX(-Math.PI*.08);lip.scale(.7,1,1);K.push([lip,M(sx*(wAt(zc)-.045),WR,zc)]);}}
 // bonnet vents / rear deck slats / wing
 if(D.wing){for(const sx of[-1,1])K.push([box(.3,.02,.42),M(sx*.34,S.tp(1.3)+.004,1.3,-.07)]);
  for(let k=0;k<5;k++){const z=D.rs[0]+.16+k*.17;K.push([box(S.wr(z)*1.5,.022,.07),M(0,S.tp(z)+.012,z,-.3)]);}
  const wy=1.32,wz=zT+.28;P.push([box(2.1,.04,.4),M(0,wy,wz,-.1),one]);K.push([box(2.1,.05,.035),M(0,wy+.04,wz-.2,-.1)]);
  for(const sx of[-1,1]){K.push([box(.045,wy-S.tp(wz+.1)+.02,.2),M(sx*.56,(wy+S.tp(wz+.1))/2,wz+.08,.2)]);K.push([box(.03,.17,.44),M(sx*1.055,wy-.02,wz,-.1)]);}}
 else{P.push([box(wAt(zT)*1.9,.05,.26),M(0,S.tp(zT)+.035,zT+.11,.32),one]);for(const sx of[-1,1])for(let k=0;k<4;k++)K.push([box(.22,.016,.045),M(sx*.36,S.tp(1.02+k*.09)+.006,1.02+k*.09,-.05)]);
  for(const sx of[-1,1])K.push([box(.05,.022,.3),M(sx*.5,S.tp(.75)+.008,.75)]);}
 // wheel-arch liners (inside of the cut-outs) and a floor so nothing shows through
 const lin=[];for(const sx of[-1,1])for(const zc of[ZF,ZR]){const x0=sx*.42,x1=sx*(wAt(zc)-.05),a0=Math.asin((S.yb(zc)-WR)/RA)-.05,n=14,pos=[];
   for(let i=0;i<n;i++){const a=a0+(Math.PI-2*a0)*i/n,b=a0+(Math.PI-2*a0)*(i+1)/n,ya=WR+RA*Math.sin(a),za=zc+RA*Math.cos(a),yb2=WR+RA*Math.sin(b),zb=zc+RA*Math.cos(b);
    pos.push(x0,ya,za,x1,ya,za,x1,yb2,zb,x0,ya,za,x1,yb2,zb,x0,yb2,zb,x0,WR,zc,x0,ya,za,x0,yb2,zb);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();lin.push([g]);}
 lin.push([box(1.5,.02,3.7),M(0,.23,0)]);
 return cache[style]={D,S,paint:merge(P),carbon:merge(K.map(e=>[e[0],e[1],e[2]||dark])),glass:merge(Gl),lights:merge(L),liner:merge(lin),wheels:wheelParts()};}

export function makeCar(team,style,TEAM){const T=TEAM[team],B=build(style),D=B.D,S=B.S;const root=new THREE.Group(),body=new THREE.Group();root.add(body);body.position.y=-CAR.ride;
 const paint=new THREE.MeshPhysicalMaterial({color:T.paint,metalness:.55,roughness:.3,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.05,vertexColors:true});addFlakes(paint,{scale:150,amount:.07});
 // cut the wheel arches out of the shell
 {const prev=paint.onBeforeCompile,key=paint.customProgramCacheKey();paint.onBeforeCompile=(sh,r)=>{prev.call(paint,sh,r);
   sh.fragmentShader=sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
   if(abs(vFlakeP.x)>.4&&vFlakeP.y<${(WR+RA+.01).toFixed(3)}){vec2 a=vec2(vFlakeP.y-${WR.toFixed(3)},vFlakeP.z-${ZF.toFixed(3)}),b=vec2(vFlakeP.y-${WR.toFixed(3)},vFlakeP.z-(${ZR.toFixed(3)}));if(min(dot(a,a),dot(b,b))<${(RA*RA).toFixed(4)})discard;}`);};
  paint.customProgramCacheKey=()=>key+'|arch';}
 const carbon=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.5,envMapIntensity:.8});
 const glass=new THREE.MeshPhysicalMaterial({color:0x05080e,metalness:.85,roughness:.04,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.1});
 const lights=new THREE.MeshBasicMaterial({vertexColors:true}),liner=new THREE.MeshBasicMaterial({color:0x040405,side:THREE.DoubleSide});
 const mesh=(g,m,cast)=>{const o=new THREE.Mesh(g,m);o.castShadow=!!cast;body.add(o);return o;};
 mesh(B.paint,paint,true);mesh(B.carbon,carbon,true);mesh(B.glass,glass);mesh(B.lights,lights);mesh(B.liner,liner);
 // team-coloured light blades along the sills (reads as the team colour from above and behind)
 const glow=new THREE.MeshBasicMaterial({color:T.glow});
 {const g=merge([[box(.03,.035,1.7),M(S.w(0)-.02,S.yb(0)+.085,.02)],[box(.03,.035,1.7),M(-S.w(0)+.02,S.yb(0)+.085,.02)],[box(S.w(D.zT)*1.2,.025,.03),M(0,S.yb(D.zT)+.2,D.zT-.01)]]);body.add(new THREE.Mesh(g,glow));}
 // exhaust flames: a hot core cone inside a wider soft one per pipe
 const fm=flameMat();fm.uniforms.uC.value.copy(T.glow).multiplyScalar(.8);
 const fl=[];for(const sx of[-1,1]){const c1=new THREE.ConeGeometry(.12,1.7,12,1,true);c1.applyMatrix4(M(sx*.36,.5,D.zT-.85,-Math.PI/2));const c2=new THREE.ConeGeometry(.24,2.5,12,1,true);c2.applyMatrix4(M(sx*.36,.5,D.zT-1.25,-Math.PI/2));fl.push(c1,c2);}
 const fgeo=(()=>{let n=0;fl.forEach(g=>n+=g.toNonIndexed().attributes.position.count);const pos=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;for(const g0 of fl){const g=g0.toNonIndexed();pos.set(g.attributes.position.array,o*3);uv.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g;})();
 const flame=new THREE.Mesh(fgeo,fm);flame.visible=false;flame.frustumCulled=false;body.add(flame);
 // wheels: pivot (steer + suspension travel) > spin > tyre and rim; disc and caliper stay with the pivot
 const wheelM=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.65,roughness:.5,envMapIntensity:.9});
 const calM=new THREE.MeshStandardMaterial({color:T.glow.clone().multiplyScalar(.5),roughness:.35,metalness:.4,emissive:T.glow.clone().multiplyScalar(.2)});
 const wheels=[];for(const[sx,zc]of[[1,ZF],[-1,ZF],[1,ZR],[-1,ZR]]){const piv=new THREE.Group();piv.position.set(sx*(S.w(zc)-.225),WR-CAR.ride,zc);const spin=new THREE.Group();piv.add(spin);
  const dk=new THREE.Mesh(B.wheels.disc,wheelM);dk.scale.x=sx;const cal=new THREE.Mesh(B.wheels.cal,calM);cal.scale.x=sx;piv.add(dk,cal);
  const t=new THREE.Mesh(B.wheels.wheel,wheelM);t.castShadow=true;t.scale.x=sx;spin.add(t);root.add(piv);wheels.push({piv,spin,front:zc>0,base:WR-CAR.ride});}
 root.userData={body,wheels,flame,fm,paint,susp:0,suspV:0,pitch:0,roll:0,style:D.n,shared:true};return root;}
export const CAR_STYLES=STYLES.map(s=>s.n);
