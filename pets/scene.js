// PET BRAWL — 3D diorama: a lantern-lit picnic table in an evening meadow on a floating island, the market counter,
// Blender-made pets and foods (rig.js), battle playback motion, particles and battle VFX (impacts, ability bolts, auras,
// level-up pillars, summon portals, fainting spirits), fireflies, fairy lights and paper lanterns.
import * as THREE from '../vendor/three.module.min.js';
import {PetRig,PET_RIGS} from './rig.js';
import {petById,foodById} from './data.js';
const V=THREE.Vector3,lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>v<a?a:v>b?b:v,ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function rng(s){return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}

/* ---------- layout ---------- */
export const TEAM_X=i=>5.1-i*2.5,TEAM_Z=-.6,SHOP_Y=1.05,SHOP_Z=3.3;
export const GY=-1.45;// meadow level below the picnic table top
export const shopX=(k,isFood,np)=>isFood?3.75+k*1.85:-5.95+k*1.85;
export const BAT_X=(side,i)=>(side===0?-1:1)*(1.25+i*1.85),BAT_Z=-.35;

/* ---------- small helpers ---------- */
function vmesh(geo,col,o={}){const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col,roughness:o.r??.8,metalness:o.m??0,flatShading:o.flat!==false,emissive:o.e??0,emissiveIntensity:o.ei??1,transparent:!!o.t,opacity:o.t??1}));m.castShadow=o.cast!==false;m.receiveShadow=true;return m;}
function jitter(g,amt,seed=1){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,r=rng(seed*7919+1),cache=new Map();for(let i=0;i<p.count;i++){const k=p.getX(i).toFixed(2)+','+p.getY(i).toFixed(2)+','+p.getZ(i).toFixed(2);let d=cache.get(k);if(!d){d=[(r()-.5)*amt,(r()-.5)*amt,(r()-.5)*amt];cache.set(k,d);}p.setXYZ(i,p.getX(i)+d[0],p.getY(i)+d[1],p.getZ(i)+d[2]);}g.computeVertexNormals();return g;}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}

/* ---------- pets and foods (Blender rigs) ---------- */
/** a pet's rig: summons may borrow another pet's geometry with their own palette */
export function petRig(id,o={}){const b=petById(id)||{t:1};return new PetRig(b.rig||id,{pal:b.pal,...o});}
export function foodRig(id,o={}){return new PetRig('food_'+id,o);}
export function displayScale(id){const b=petById(id)||{t:1},R=PET_RIGS[b.rig||id]||PET_RIGS.mouse;const want=(1.68+.1*((b.t||1)-1))*(b.token?.86:1)*(b.big||1);return want/R.h;}
/* ---------- particles ---------- */
class Puffs{constructor(scene,n=900,add=false){this.n=n;this.i=0;this.p=new Float32Array(n*3);this.v=new Float32Array(n*3);this.c=new Float32Array(n*4);this.oc=new Float32Array(n*3);this.s=new Float32Array(n);this.os=new Float32Array(n);this.life=new Float32Array(n);this.max=new Float32Array(n);this.g=new Float32Array(n);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(this.p,3));geo.setAttribute('pc',new THREE.BufferAttribute(this.c,4));geo.setAttribute('size',new THREE.BufferAttribute(this.s,1));this.geo=geo;this.U={uScale:{value:400}};
  this.pts=new THREE.Points(geo,new THREE.ShaderMaterial({uniforms:this.U,transparent:true,depthWrite:false,depthTest:!add,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,vertexShader:'attribute float size;attribute vec4 pc;uniform float uScale;varying vec4 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vC=pc;gl_PointSize=size*uScale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',fragmentShader:add?'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5);float a=((1.-smoothstep(0.,.5,d))*.7+(1.-smoothstep(0.,.14,d)))*vC.a;if(a<.01)discard;gl_FragColor=vec4(vC.rgb*a*1.8,1.);}':'varying vec4 vC;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);float a=smoothstep(.5,.2,d)*vC.a;if(a<.01)discard;gl_FragColor=vec4(vC.rgb*(1.-q.y*.35),a);}'}));this.pts.frustumCulled=false;this.pts.renderOrder=add?6:5;scene.add(this.pts);}
 burst(p,n,sp,cols,size,life,grav=-2,up=.3){for(let k=0;k<n;k++){const i=this.i;this.i=(i+1)%this.n;const a=Math.random()*Math.PI*2,b=Math.random()*Math.PI-.3,v=sp*(.4+Math.random()*.6);this.p.set([p.x,p.y,p.z],i*3);this.v.set([Math.cos(a)*Math.cos(b)*v,Math.sin(b)*v+sp*up,Math.sin(a)*Math.cos(b)*v],i*3);const c=new THREE.Color(cols[k%cols.length]);this.oc.set([c.r,c.g,c.b],i*3);this.os[i]=size*(.6+Math.random()*.6);this.life[i]=this.max[i]=life*(.6+Math.random()*.5);this.g[i]=grav;}}
 update(dt){for(let i=0;i<this.n;i++){if(this.life[i]<=0){this.s[i]=0;continue;}this.life[i]-=dt;const k=Math.max(0,this.life[i]/this.max[i]);const d=Math.exp(-2.2*dt);this.v[i*3]*=d;this.v[i*3+1]=this.v[i*3+1]*d+this.g[i]*dt;this.v[i*3+2]*=d;this.p[i*3]+=this.v[i*3]*dt;this.p[i*3+1]+=this.v[i*3+1]*dt;this.p[i*3+2]+=this.v[i*3+2]*dt;
   this.c[i*4]=this.oc[i*3];this.c[i*4+1]=this.oc[i*3+1];this.c[i*4+2]=this.oc[i*3+2];this.c[i*4+3]=Math.min(1,k*2);this.s[i]=this.os[i]*(.5+(1-k)*.8);}
  this.geo.attributes.position.needsUpdate=this.geo.attributes.pc.needsUpdate=this.geo.attributes.size.needsUpdate=true;}}

/* ---------- static batching: many parts -> one vertex-coloured mesh per material ---------- */
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new V(),_s=new V();
class Batch{constructor(){this.l=[];this.n=0;}
 // o.g=[bottom,top] brightness gradient along the part's own height, o.j=per-vertex jitter, o.uv=fixed uv
 add(geo,col,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0,o={}){const g=geo.index?geo.toNonIndexed():geo.clone();if(!g.attributes.normal)g.computeVertexNormals();const P=g.attributes.position,k=P.count;g.computeBoundingBox();const y0=g.boundingBox.min.y,yh=Math.max(1e-4,g.boundingBox.max.y-y0);
  const c=new THREE.Color(col),cs=new Float32Array(k*3),G=o.g||[1,1],J=o.j||0;for(let i=0;i<k;i++){const t=(P.getY(i)-y0)/yh,m=lerp(G[0],G[1],t)*(1+(Math.random()-.5)*J);cs[i*3]=c.r*m;cs[i*3+1]=c.g*m;cs[i*3+2]=c.b*m;}
  g.applyMatrix4(_m4.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz)),_s.set(sx,sy,sz)));const uv=new Float32Array(k*2);if(g.attributes.uv&&!o.uv)uv.set(g.attributes.uv.array.subarray(0,k*2));else if(o.uv)for(let i=0;i<k;i++){uv[i*2]=o.uv[0];uv[i*2+1]=o.uv[1];}
  this.l.push([g.attributes.position.array,g.attributes.normal.array,uv,cs]);this.n+=k;g.dispose();return this;}
 mesh(mat,cast=true,recv=true){const n=this.n,a=[new Float32Array(n*3),new Float32Array(n*3),new Float32Array(n*2),new Float32Array(n*3)];let o=0;for(const L of this.l){const k=L[0].length/3;a[0].set(L[0],o*3);a[1].set(L[1],o*3);a[2].set(L[2],o*2);a[3].set(L[3],o*3);o+=k;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(a[0],3));geo.setAttribute('normal',new THREE.BufferAttribute(a[1],3));geo.setAttribute('uv',new THREE.BufferAttribute(a[2],2));geo.setAttribute('color',new THREE.BufferAttribute(a[3],3));geo.computeBoundingSphere();
  const m=new THREE.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=recv;this.l=[];this.n=0;return m;}}
/* ---------- procedural textures ---------- */
function rep(t,x,y){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(x,y);return t;}
function pair(w,h,draw){// colour map + matching greyscale bump map from one seeded draw
 const mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};const a=mk(),b=mk();draw(a.getContext('2d'),w,h,rng(9),false);draw(b.getContext('2d'),w,h,rng(9),true);
 const ta=new THREE.CanvasTexture(a);ta.colorSpace=THREE.SRGBColorSpace;ta.anisotropy=8;const tb=new THREE.CanvasTexture(b);tb.anisotropy=4;return[ta,tb];}
const hsl=(h,s,l)=>`hsl(${h},${s}%,${l}%)`,grey=l=>`hsl(0,0%,${l}%)`;
function texGrass(){return pair(512,512,(x,w,h,r,m)=>{x.fillStyle=m?grey(45):hsl(98,46,52);x.fillRect(0,0,w,h);
 for(let i=0;i<60;i++){const l=r();x.fillStyle=m?grey(40+l*15):hsl(90+l*25,40+l*15,44+l*14);x.globalAlpha=.25;x.beginPath();x.arc(r()*w,r()*h,20+r()*50,0,7);x.fill();}x.globalAlpha=1;
 for(let i=0;i<14000;i++){const px=r()*w,py=r()*h,l=r(),a=-Math.PI/2+(r()-.5)*1.1,len=4+r()*9;x.strokeStyle=m?grey(30+l*65):hsl(82+r()*36,42+r()*25,30+l*38);x.lineWidth=1+r()*1.3;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*len,py+Math.sin(a)*len);x.stroke();}
 for(let i=0;i<120;i++){const l=r();x.fillStyle=m?grey(80):l<.5?'#fff6c8':'#e8f8a0';x.beginPath();x.arc(r()*w,r()*h,1+r()*1.4,0,7);x.fill();}});}
function texWood(){return pair(1024,128,(x,w,h,r,m)=>{x.fillStyle=m?grey(60):'#efe2cc';x.fillRect(0,0,w,h);
 for(let i=0;i<70;i++){const y0=r()*h,l=r();x.strokeStyle=m?grey(30+l*30):`rgba(${120+l*40|0},${78+l*30|0},${40+l*20|0},${.18+r()*.25})`;x.lineWidth=.6+r()*2.2;x.beginPath();for(let px=0;px<=w;px+=16){const y=y0+Math.sin(px*.006+i)*5+Math.sin(px*.03+i*2)*1.2;px?x.lineTo(px,y):x.moveTo(px,y);}x.stroke();}
 for(let i=0;i<5;i++){const kx=r()*w,ky=r()*h;const g=x.createRadialGradient(kx,ky,1,kx,ky,9+r()*6);g.addColorStop(0,m?grey(15):'rgba(90,50,20,.75)');g.addColorStop(1,m?'rgba(0,0,0,0)':'rgba(90,50,20,0)');x.fillStyle=g;x.beginPath();x.ellipse(kx,ky,16,8,0,0,7);x.fill();}
 x.fillStyle=m?grey(20):'rgba(70,40,20,.5)';x.fillRect(0,0,w,2);x.fillRect(0,h-2,w,2);});}
function texBark(){return pair(128,256,(x,w,h,r,m)=>{x.fillStyle=m?grey(55):'#d8c4ae';x.fillRect(0,0,w,h);for(let i=0;i<90;i++){const px=r()*w,l=r();x.strokeStyle=m?grey(15+l*30):`rgba(70,45,25,${.25+l*.4})`;x.lineWidth=1+r()*3;x.beginPath();x.moveTo(px,0);for(let y=0;y<=h;y+=16)x.lineTo(px+Math.sin(y*.05+i)*3,y);x.stroke();}});}
function texStone(){return pair(256,256,(x,w,h,r,m)=>{const c=w/2;x.fillStyle=m?grey(55):'#e9dcc4';x.fillRect(0,0,w,h);
 for(let i=0;i<2600;i++){const l=r();x.fillStyle=m?grey(30+l*50):`rgba(${150+l*90|0},${135+l*80|0},${110+l*70|0},.35)`;x.fillRect(r()*w,r()*h,1+r()*2,1+r()*2);}
 x.lineWidth=7;x.strokeStyle=m?grey(22):'rgba(120,96,70,.55)';x.beginPath();x.arc(c,c,c*.86,0,7);x.stroke();x.lineWidth=2;x.beginPath();x.arc(c,c,c*.72,0,7);x.stroke();
 for(let k=0;k<12;k++){const a=k/12*Math.PI*2;x.beginPath();x.arc(c+Math.cos(a)*c*.79,c+Math.sin(a)*c*.79,3,0,7);x.fillStyle=m?grey(25):'rgba(120,96,70,.6)';x.fill();}
 x.fillStyle=m?grey(30):'rgba(150,118,84,.42)';x.beginPath();x.ellipse(c,c+16,30,24,0,0,7);x.fill();for(const[dx,dy,s]of[[-34,-22,12],[-13,-40,13],[13,-40,13],[34,-22,12]]){x.beginPath();x.ellipse(c+dx,c+dy,s*.8,s,dx*.02,0,7);x.fill();}});}
function texFelt(a,b,check){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle=a;x.fillRect(0,0,128,128);if(check){x.fillStyle=b;for(let i=0;i<8;i++){x.globalAlpha=.55;x.fillRect(i*16,0,8,128);x.fillRect(0,i*16,128,8);}x.globalAlpha=1;}const r=rng(4);for(let i=0;i<1600;i++){x.fillStyle=`rgba(${r()<.5?0:255},${r()<.5?0:255},${r()<.5?0:255},.06)`;x.fillRect(r()*128,r()*128,1,2);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function texWaterN(){const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),id=x.createImageData(n,n),H=(i,j)=>{const u=i/n*Math.PI*2,v=j/n*Math.PI*2;return Math.sin(u*3+v)*.5+Math.sin(v*5-u*2)*.35+Math.sin(u*7+v*4)*.18+Math.sin(u*2-v*9)*.12;};
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const dx=H(i+1,j)-H(i-1,j),dy=H(i,j+1)-H(i,j-1),k=(j*n+i)*4,nn=new V(-dx*6,-dy*6,1).normalize();id.data[k]=(nn.x*.5+.5)*255;id.data[k+1]=(nn.y*.5+.5)*255;id.data[k+2]=(nn.z*.5+.5)*255;id.data[k+3]=255;}x.putImageData(id,0,0);const t=new THREE.CanvasTexture(c);return rep(t,3,3);}
function softRing(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.08)');g.addColorStop(.78,'rgba(255,255,255,.9)');g.addColorStop(.88,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);}
function blob(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
// wind sway in the vertex shader (grass, leaves); amt scales by local height
function windy(mat,amt,U,useY=true){mat.onBeforeCompile=sh=>{sh.uniforms.uT=U;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec3 wp=position;
 #ifdef USE_INSTANCING
 wp=(instanceMatrix*vec4(position,1.)).xyz;
 #endif
 float wh=${useY?'max(position.y,0.)':'1.'}*${amt.toFixed(3)};transformed.x+=sin(uT*1.9+wp.x*.45+wp.z*.3)*wh;transformed.z+=cos(uT*1.3+wp.x*.27-wp.z*.2)*wh*.6;`);};return mat;}
// meadow height (below the table): flat round the table, counter and pond, gently rolling elsewhere
const PONDX=-10.6,PONDZ=-1.2;
function groundH(x,z){const dx=Math.max(0,Math.abs(x)-10.2),dz=Math.max(0,-3.9-z,z-4.8),dr=Math.hypot(dx,dz),dp=Math.hypot((x-PONDX)/1.4,z-PONDZ);const m=cl((dr-.4)/2.2,0,1)*cl((dp-2.2)/1.2,0,1)*cl((12.6-Math.hypot(x,z))/1.2,0,1);return GY+m*(Math.sin(x*.55+z*.3)*.16+Math.sin(z*.8-x*.25)*.1+.08);}
// one clump of tapered grass blades, dark at the root and sunlit at the tip; normals point up for soft meadow shading
function bladeClump(r){const P=[],C=[],N=[];for(let b=0;b<7;b++){const a=r()*6.28,d=r()*.16,h=.22+r()*.3,w=.03+r()*.02,ln=(r()-.5)*.6,bx=Math.cos(a)*d,bz=Math.sin(a)*d,an=r()*Math.PI,ca=Math.cos(an),sa=Math.sin(an);
  const pt=(t,sd)=>{const ww=w*(1-t)*sd,o=ln*t*t*h;return[bx+ca*ww-sa*o,t*h,bz+sa*ww+ca*o];},L0=pt(0,-1),R0=pt(0,1),L1=pt(.55,-1),R1=pt(.55,1),T=pt(1,0);
  for(const v of[L0,R0,R1,L0,R1,L1,L1,R1,T]){P.push(...v);const t=v[1]/h;C.push(.3+t*.42,.42+t*.42,.2+t*.16);N.push(0,1,0);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g;}
// five petals around a yellow heart (vertex colour white petals tinted per instance)
function flowerHead(){const b=new Batch();for(let i=0;i<5;i++){const a=i/5*Math.PI*2;b.add(new THREE.CircleGeometry(.065,7),0xffffff,Math.cos(a)*.065,0,Math.sin(a)*.065,1,1,1,-Math.PI/2,0,0);}b.add(new THREE.IcosahedronGeometry(.04,1),0xffd23a,0,.015,0);const m=b.mesh(null);return m.geometry;}
function texGingham(){return canvasTex(256,256,(x,w,h)=>{x.fillStyle='#fff6ec';x.fillRect(0,0,w,h);const s=32;x.globalAlpha=.55;x.fillStyle='#d8363a';for(let i=0;i<w/s;i+=2){x.fillRect(i*s,0,s,h);x.fillRect(0,i*s,w,s);}x.globalAlpha=1;
 const r=rng(3);for(let i=0;i<5000;i++){x.fillStyle=`rgba(${r()<.5?60:255},${r()<.5?20:255},${r()<.5?20:255},.07)`;x.fillRect(r()*w,r()*h,1,2);}});}
function texWeave(){const t=canvasTex(256,256,(x,w,h)=>{const c=w/2;x.fillStyle='#c89a5e';x.fillRect(0,0,w,h);
 for(let r=8;r<c;r+=9){x.lineWidth=6;x.strokeStyle=r%18<9?'#d8ac6e':'#b8864a';x.beginPath();x.arc(c,c,r,0,7);x.stroke();x.lineWidth=1;x.strokeStyle='rgba(90,55,25,.55)';x.beginPath();x.arc(c,c,r+3,0,7);x.stroke();}
 for(let k=0;k<36;k++){const a=k/36*Math.PI*2;x.strokeStyle='rgba(110,70,30,.35)';x.lineWidth=1.5;x.beginPath();x.moveTo(c+Math.cos(a)*10,c+Math.sin(a)*10);x.lineTo(c+Math.cos(a)*c,c+Math.sin(a)*c);x.stroke();}
 x.lineWidth=7;x.strokeStyle='#8a5a2e';x.beginPath();x.arc(c,c,c-6,0,7);x.stroke();});return t;}
function texWicker(){return canvasTex(256,128,(x,w,h)=>{x.fillStyle='#b07a40';x.fillRect(0,0,w,h);for(let j=0;j<h/16;j++)for(let i=0;i<w/16;i++){const o=(i+j)%2;x.fillStyle=o?'#d8a868':'#c8955a';x.beginPath();x.ellipse(i*16+8,j*16+8,o?8:4,o?4:8,0,0,7);x.fill();x.strokeStyle='rgba(80,45,15,.4)';x.stroke();}});}
function texSky(){return null;}
/** one additive textured point (impact star, ability bolt head): points stay out of the AO normal pass */
function glint(map,depth){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3),3));
 const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{map:{value:map},uS:{value:1},uA:{value:0},uR:{value:0},uC:{value:new THREE.Color(1,1,1)}},transparent:true,depthWrite:false,depthTest:depth,blending:THREE.AdditiveBlending,
  vertexShader:'uniform float uS;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=uS*360./max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D map;uniform float uA,uR;uniform vec3 uC;void main(){vec2 q=gl_PointCoord-.5;float c=cos(uR),s=sin(uR);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+.5;vec4 t=texture2D(map,q);gl_FragColor=vec4(t.rgb*uC*t.a*uA*1.6,1.);}'}));
 m.frustumCulled=false;m.visible=false;return m;}
const SKY_V='varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKY_F=`uniform vec3 top,mid,hor,sun;uniform float t;varying vec3 vD;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=n(p)*a;p*=2.;a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(hor,mid,smoothstep(-.02,.22,y));c=mix(c,top,smoothstep(.18,.75,y));
 float sd=max(dot(d,sun),0.);c+=vec3(1.,.55,.25)*(pow(sd,600.)*6.+pow(sd,24.)*.55+pow(sd,4.)*.18)*smoothstep(-.2,.05,y);
 vec2 q=d.xz/(abs(y)+.18)*1.4+vec2(t*.006,0.);float f=fb(q);float cl=smoothstep(.5,.85,f)*smoothstep(.0,.25,y);
 vec3 cc=mix(vec3(.42,.3,.5),vec3(1.,.62,.5),pow(sd,2.)*.8+.2*smoothstep(.3,0.,y));c=mix(c,cc,cl*.75);
 vec2 sp=d.xz/(y+.35)*90.;float st=step(.9965,h(floor(sp)))*smoothstep(.15,.5,y)*(1.-cl);float tw=.6+.4*sin(t*2.+h(floor(sp))*40.);c+=vec3(1.,.95,.85)*st*tw*.9;
 gl_FragColor=vec4(c,1.);}`;
/* ================= the diorama ================= */
export class Diorama{
 constructor(R){this.R=R;const s=this.scene=new THREE.Scene();this.t=0;this.views=new Map();this.windU={value:0};this.bolts=[];this.pillars=[];this.portals=[];
  s.fog=new THREE.Fog(0x5a4664,42,120);
  const U={top:{value:new THREE.Color(0x141a44)},mid:{value:new THREE.Color(0x5a4a8a)},hor:{value:new THREE.Color(0xffa070)},sun:{value:new V(-.75,.07,-.65).normalize()},t:{value:0}};this.skyU=U;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(200,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:U,vertexShader:SKY_V,fragmentShader:SKY_F}));s.add(sky);
  // image-based light from a small dusk sky + meadow so the glossy eyes and lacquer pick up warm reflections
  {const pm=new THREE.PMREMGenerator(R),es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{sun:U.sun},vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform vec3 sun;varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=d.y>0.?mix(vec3(.9,.55,.45),vec3(.16,.18,.42),pow(d.y,.5)):mix(vec3(.3,.26,.2),vec3(.12,.12,.1),min(1.,-d.y*2.5));c+=vec3(1.,.6,.3)*pow(max(dot(d,sun),0.),24.)*5.;gl_FragColor=vec4(c,1.);}'})));
   s.environment=pm.fromScene(es,.03).texture;pm.dispose();}
  // lights: warm low sunset key (shadows), cool moon rim, sky/ground fill, and the lantern glow
  s.add(this.hemi=new THREE.HemisphereLight(0x9aa0e0,0x4a3424,.62));
  const sun=this.sun=new THREE.DirectionalLight(0xffa86e,2.0);sun.position.set(-13,10,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-15,right:15,top:12,bottom:-12,near:4,far:50});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=3;s.add(sun);
  const moon=new THREE.DirectionalLight(0x8a9cff,.75);moon.position.set(11,12,-12);s.add(moon);
  this.lanternL=[];for(const[x,y,z,i]of[[-9,1.05,-2.1,7],[9,1.05,-2.1,7],[-4.2,3.9,-3.4,5],[4.2,3.9,-3.4,5]]){const l=new THREE.PointLight(0xffa850,i,11,1.6);l.position.set(x,y,z);s.add(l);this.lanternL.push(l);}
  this.buildWorld();this.puffs=new Puffs(s);this.glow=new Puffs(s,700,true);this.buildFx();
  this.cam=new THREE.PerspectiveCamera(42,16/9,.1,400);this.camPos=new V(0,8.8,15);this.camLook=new V(0,.7,.9);this.camWantPos=this.camPos.clone();this.camWantLook=this.camLook.clone();
  this.cam.position.copy(this.camPos);this.cam.lookAt(this.camLook);this.mode='shop';this.counterY=0;this.shake=0;this.setQuality(2);}
 setQuality(q){this.q=q;this.grass.count=[520,1100,1700][q];this.flowers[0].count=this.flowers[1].count=[60,110,150][q];this.flies.visible=q>0;this.bugs.visible=true;this.bugU.uN.value=[40,90,140][q];
  this.lanternL.forEach((l,i)=>l.visible=q>0||i<2);
  this.sun.shadow.mapSize.set(q>=2?2048:1024,q>=2?2048:1024);if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null;}for(const v of this.views.values())if(v.blob)v.blob.visible=q===0;}
 buildWorld(){const s=this.scene,r=rng(77),WU=this.windU;
  const [gT,gB]=texGrass(),[wT,wB]=texWood(),[bT,bB]=texBark(),[sT,sB]=texStone();
  const M={wood:new THREE.MeshStandardMaterial({vertexColors:true,map:rep(wT,1,1),bumpMap:rep(wB,1,1),bumpScale:2.2,roughness:.72}),
   bark:new THREE.MeshStandardMaterial({vertexColors:true,map:rep(bT,2,1),bumpMap:rep(bB,2,1),bumpScale:3,roughness:.95}),
   leaf:windy(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,flatShading:true}),.012,WU),
   rock:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true}),
   paint:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45}),
   metal:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.75}),
   cloth:new THREE.MeshStandardMaterial({vertexColors:true,map:rep(texGingham(),1,1),roughness:.92,side:THREE.DoubleSide}),
   glass:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.08,metalness:0,transparent:true,opacity:.45,envMapIntensity:1.4})};this.M=M;
  const B={wood:new Batch(),bark:new Batch(),leaf:new Batch(),rock:new Batch(),paint:new Batch(),metal:new Batch(),cloth:new Batch(),glass:new Batch()};
  const geo={ico1:new THREE.IcosahedronGeometry(1,1),dod:new THREE.DodecahedronGeometry(1,0),box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,12),cyl6:new THREE.CylinderGeometry(1,1,1,6),cone:new THREE.ConeGeometry(1,1,7),sph:new THREE.SphereGeometry(1,14,9)};
  // meadow top: ringed disc, gently rolling, dusky grass with worn earth under the table and counter
  const top=new THREE.RingGeometry(.01,13,96,30);top.rotateX(-Math.PI/2);const pa=top.attributes.position,col=new Float32Array(pa.count*3),g1=new THREE.Color(0x7aa860),g2=new THREE.Color(0xa8c890),dirt=new THREE.Color(0x9a7a5a),gc=new THREE.Color();
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i);pa.setY(i,groundH(x,z));const dx=Math.max(0,Math.abs(x)-9),dz=Math.max(0,-3.2-z,z-4.6),wear=cl(1-Math.hypot(dx,dz)/1.2,0,1)*(.45+r()*.4),dp=Math.hypot((x-PONDX)/1.4,z-PONDZ),mud=cl(1-(dp-1.55)/.5,0,1);
   gc.copy(g1).lerp(g2,cl((Math.sin(x*.5)*Math.cos(z*.45)+1)*.4+r()*.12,0,1)).lerp(dirt,Math.max(wear*.6,mud*.9));col.set([gc.r,gc.g,gc.b],i*3);}
  top.setAttribute('color',new THREE.BufferAttribute(col,3));top.computeVertexNormals();const tuv=top.attributes.uv;for(let i=0;i<tuv.count;i++)tuv.setXY(i,pa.getX(i)/26*7,pa.getZ(i)/26*7);
  const tm=new THREE.Mesh(top,new THREE.MeshStandardMaterial({vertexColors:true,map:rep(gT,1,1),bumpMap:rep(gB,1,1),bumpScale:1.6,roughness:.93}));tm.receiveShadow=true;s.add(tm);
  // cliff skirt + rocky underside
  const side=new THREE.CylinderGeometry(13,12.5,1.3,96,3,true);side.translate(0,GY-.62,0);const under=jitter(new THREE.ConeGeometry(12.6,11,40,8),1,3);under.rotateX(Math.PI);under.translate(0,GY-6.75,0);
  for(const[gq,base]of[[side,0x7a5a40],[under,0x6a4e3a]]){const P=gq.attributes.position,cc=new Float32Array(P.count*3),c0=new THREE.Color(base),c1=new THREE.Color(0x4e3a2c),c2=new THREE.Color(0x6a6278);for(let i=0;i<P.count;i++){const y=P.getY(i)-GY;gc.copy(c0).lerp(c1,(Math.sin(y*2.3)*.5+.5)*.6).lerp(c2,cl(-y/12,0,1)*.7).multiplyScalar(y>-.12?1.2:.9+((i*7)%5)*.03);cc.set([gc.r,gc.g,gc.b],i*3);}gq.setAttribute('color',new THREE.BufferAttribute(cc,3));}
  const sm=new THREE.Mesh(side,M.rock);sm.receiveShadow=true;s.add(sm,new THREE.Mesh(under,M.rock));
  const lip=new THREE.TorusGeometry(12.98,.11,5,120);lip.rotateX(Math.PI/2);B.leaf.add(lip,0x4a8a3a,0,GY,0,1,1,1,0,0,0,{j:.3});
  for(let k=0;k<9;k++){const a=r()*Math.PI*2;B.rock.add(jitter(new THREE.DodecahedronGeometry(1,0),.35,k),0x8a7a7a,Math.cos(a)*10.6,GY-2-r()*3.5,Math.sin(a)*10.6,1.2+r()*1.4,1+r(),1.2+r()*1.4,r(),r(),r(),{g:[.7,1.1],j:.15});}
  for(let k=0;k<26;k++){const a=r()*Math.PI*2,d=12.2+r()*.5;B.bark.add(geo.cone,0x4a3428,Math.cos(a)*d,GY-1.3-r()*.6,Math.sin(a)*d,.06+r()*.05,1+r()*1.6,.06,Math.PI+(r()-.5)*.4,0,(r()-.5)*.4);}
  // floating islets with tiny glowing windows of light + a dusky cloud sea
  this.islets=[];for(let k=0;k<5;k++){const a=k/5*Math.PI*2+.4,d=30+r()*12,b=new Batch(),rad=2.2+r()*1.5;b.add(new THREE.CylinderGeometry(rad,rad*.92,.5,14),0x5a9a4a,0,.25,0,1,1,1,0,0,0,{g:[.8,1.1],j:.1});b.add(jitter(new THREE.ConeGeometry(rad*.95,3.5,12,3),.3,k),0x6a4e3a,0,-1.75,0,1,1,1,Math.PI,0,0,{g:[1,.6],j:.2});
   b.add(geo.cyl6,0x6a4a30,0,1.1,0,.14,1.4,.14,0,0,0,{g:[.7,1]});for(let j=0;j<3;j++)b.add(jitter(new THREE.IcosahedronGeometry(.8-j*.1,1),.2,k*3+j),[0x2f7a3a,0x3a8a3a,0x2a6a3a][j],(r()-.5)*.6,1.9+j*.5,(r()-.5)*.6,1,1,1,0,0,0,{g:[.6,1.2]});
   const isl=b.mesh(M.leaf,false,false);isl.position.set(Math.cos(a)*d,-3+r()*8,Math.sin(a)*d-12);isl.userData.bob=r()*6;s.add(isl);this.islets.push(isl);}
  const cm=new THREE.MeshStandardMaterial({color:0xffd8e8,roughness:1,emissive:0x6a4a7a,emissiveIntensity:.45,transparent:true,opacity:.95});const cg=new THREE.IcosahedronGeometry(1,2);
  const clouds=new THREE.InstancedMesh(cg,cm,70);const m4=new THREE.Matrix4();for(let k=0;k<70;k++){const a=r()*Math.PI*2,d=16+r()*50,sz=3+r()*5;m4.compose(new V(Math.cos(a)*d,-11-r()*4,Math.sin(a)*d),new THREE.Quaternion(),new V(sz*1.6,sz*.7,sz));clouds.setMatrixAt(k,m4);}s.add(clouds);
  /* ---- the picnic table: planks, gingham cloth with a draped hem, trestle legs, benches ---- */
  const TT=.2;// table top surface
  for(let k=0;k<11;k++){const t=.86+r()*.2;B.wood.add(geo.box,new THREE.Color(0xc0864e).multiplyScalar(t),0,TT-.09+(r()-.5)*.01,-2.55+k*.425,19.6,.18,.4,0,(r()-.5)*.004,(r()-.5)*.003);}
  for(const z of[-2.8,2.05])B.wood.add(geo.box,0x7a4a26,0,TT-.13,z,19.9,.22,.12);for(const x of[-9.9,9.9])B.wood.add(geo.box,0x7a4a26,x,TT-.13,-.37,.12,.22,4.9);
  for(const x of[-7.4,0,7.4]){for(const sd of[-1,1]){const h=TT-GY;B.wood.add(geo.box,0x8a5630,x+sd*.0,GY+h/2-.1,-.37+sd*1.05,.22,h,.22,sd*.38,0,0);}B.wood.add(geo.box,0x7a4a26,x,GY+.55,-.37,.18,.16,3.2);}
  B.wood.add(geo.box,0x7a4a26,0,GY+.55,-.37,15,.14,.14);
  // back bench
  for(let k=0;k<2;k++)B.wood.add(geo.box,new THREE.Color(0xb8804a).multiplyScalar(.9+k*.1),0,GY+.92,-3.85+k*.36,17,.12,.34);for(const x of[-7,0,7])for(const sd of[-1,1])B.wood.add(geo.box,0x7a4a26,x+sd*.3,GY+.45,-3.67,.12,.9,.5,0,0,sd*.18);
  // cloth: top + a scalloped drape over the front and back edges
  {const cg2=new THREE.PlaneGeometry(17.2,3.9,1,1);cg2.rotateX(-Math.PI/2);const uv=cg2.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*17.2/1.6,uv.getY(i)*3.9/1.6);B.cloth.add(cg2,0xffffff,0,TT+.028,-.37);
   for(const sd of[-1,1]){const dg=new THREE.PlaneGeometry(17.2,.5,86,3),P=dg.attributes.position,u=dg.attributes.uv;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i);if(y<0)P.setY(i,y-Math.abs(Math.sin(x*2.6))*.09);P.setZ(i,(y<0?.035:0)*sd);u.setXY(i,x/1.6,(y+.25)/1.6);}dg.computeVertexNormals();if(sd<0)dg.rotateY(Math.PI);B.cloth.add(dg,0xffffff,0,TT-.24,-.37+sd*1.955);}}
  // woven placemats for the five team slots (and battle positions read fine on the cloth)
  this.pads=[];const padB=new Batch(),mat=new THREE.CylinderGeometry(1,1,.05,40,1);for(let i=0;i<5;i++){padB.add(mat,0xffffff,TEAM_X(i),TT+.06,TEAM_Z,.95,1,.95,0,i*.7,0);
   const ring=new THREE.Mesh(new THREE.TorusGeometry(1.0,.06,6,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0}));ring.rotation.x=Math.PI/2;ring.position.set(TEAM_X(i),TT+.1,TEAM_Z);s.add(ring);this.pads.push({pad:null,ring});}
  {const wv=texWeave();const pm=new THREE.MeshStandardMaterial({vertexColors:true,map:wv,bumpMap:wv,bumpScale:2,roughness:.85});const m=padB.mesh(pm,false);const uv=m.geometry.attributes.uv,P=m.geometry.attributes.position;
   // top caps: planar uv from position so the weave sits centred on each mat
   for(let i=0;i<uv.count;i++){const x=P.getX(i),z=P.getZ(i);let best=0,bd=99;for(let k=0;k<5;k++){const d=Math.abs(x-TEAM_X(k));if(d<bd){bd=d;best=k;}}uv.setXY(i,(x-TEAM_X(best))/2+.5,(z-TEAM_Z)/2+.5);}this.padMesh=m;s.add(m);}
  // table props: jar lanterns at the back corners, a teapot, cups, a cake stand, a fruit bowl
  this.glowMats=[];const lampGlass=new THREE.MeshStandardMaterial({color:0xfff0c8,emissive:0xffa850,emissiveIntensity:2.2,roughness:.2,transparent:true,opacity:.92});this.glowMats.push(lampGlass);
  for(const x of[-9,9]){const z=-2.1;B.metal.add(geo.cyl,0x3a3036,x,TT+.04,z,.32,.08,.32);B.metal.add(geo.cyl,0x3a3036,x,TT+.9,z,.3,.07,.3);B.metal.add(new THREE.TorusGeometry(.18,.025,6,16),0x3a3036,x,TT+1.08,z,1,1,1,0,0,0);
   for(let j=0;j<4;j++){const a=j/4*Math.PI*2+.4;B.metal.add(geo.box,0x3a3036,x+Math.cos(a)*.27,TT+.47,z+Math.sin(a)*.27,.035,.8,.035);}
   const gl=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.76,14),lampGlass);gl.position.set(x,TT+.47,z);s.add(gl);const fl=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(4,2.4,1)}));fl.position.set(x,TT+.42,z);s.add(fl);}
  // teapot + cups (left back) and a pie (right back)
  B.paint.add(new THREE.SphereGeometry(.34,16,10),0x6ac0d0,-7.9,TT+.3,-2.35,1,.82,1,0,0,0,{g:[.75,1.1]});B.paint.add(geo.cyl,0x6ac0d0,-7.9,TT+.6,-2.35,.12,.08,.12);B.paint.add(geo.sph,0xffffff,-7.9,TT+.66,-2.35,.06);
  B.paint.add(new THREE.CylinderGeometry(.03,.07,.5,6),0x6ac0d0,-7.5,TT+.36,-2.35,1,1,1,0,0,-1.0);B.paint.add(new THREE.TorusGeometry(.14,.035,6,12,Math.PI*1.2),0x6ac0d0,-8.25,TT+.32,-2.35,1,1,1,0,0,1.9);
  for(const[x,z]of[[-6.95,-2.45],[-7.25,-1.95]]){B.paint.add(new THREE.CylinderGeometry(.13,.1,.2,12),0xfff4e8,x,TT+.1,z);B.paint.add(new THREE.CylinderGeometry(.11,.11,.01,12),0x8a4a20,x,TT+.19,z);B.paint.add(new THREE.CylinderGeometry(.19,.19,.02,14),0xfff4e8,x,TT+.01,z);}
  B.paint.add(new THREE.CylinderGeometry(.5,.42,.16,20),0xd8954a,7.6,TT+.08,-2.3,1,1,1,0,0,0,{g:[.8,1.15]});for(let k=0;k<6;k++){const a=k/6*Math.PI*2;B.paint.add(geo.box,0xb06a30,7.6+Math.cos(a)*.22,TT+.17,-2.3+Math.sin(a)*.22,.38,.03,.06,0,-a,0);}B.paint.add(geo.sph,0xd83a4a,7.6,TT+.2,-2.3,.12,.06,.12);
  // the market counter (moves as one group): a crate stall on legs down to the meadow, wicker pet trays, checked food trays
  const counter=this.counter=new THREE.Group(),cb=new Batch();
  cb.add(geo.box,0xd8a060,-.3,.88,SHOP_Z,18.4,.24,2.2);cb.add(geo.box,0x9a5e34,-.3,(.8+GY)/2,SHOP_Z+1,17,.8-GY,.16);cb.add(geo.box,0x8a5430,-.3,(.8+GY)/2,SHOP_Z-.95,17,.8-GY,.12);cb.add(geo.box,0x7a4a2a,-.3,.98,SHOP_Z+1.08,18.5,.08,.1);
  for(let k=0;k<6;k++)cb.add(geo.box,0x8a5430,-.3,.62-k*.44,SHOP_Z+1.09,17,.035,.03);
  cb.add(geo.box,0x8a5a2e,2.65,1.2,SHOP_Z,.12,.5,1.8);for(const x of[-9.2,8.6])cb.add(geo.box,0x6a4026,x,(.9+GY)/2,SHOP_Z,.3,.9-GY,2.1);
  const felt=[new Batch(),new Batch()];for(let k=0;k<7;k++){const x=k<5?shopX(k,false):shopX(k-5,true);cb.add(geo.box,0xc89a5a,x,1.02,SHOP_Z,1.5,.06,1.3);for(const sd of[-1,1]){cb.add(geo.box,0xb08048,x,1.08,SHOP_Z+sd*.62,1.5,.14,.07);cb.add(geo.box,0xb08048,x+sd*.72,1.08,SHOP_Z,.07,.14,1.2);}
   felt[k<5?0:1].add(new THREE.PlaneGeometry(1.32,1.12),0xffffff,x,1.056,SHOP_Z,1,1,1,-Math.PI/2,0,0);}
  counter.add(cb.mesh(M.wood),felt[0].mesh(new THREE.MeshStandardMaterial({vertexColors:true,map:texWicker(),roughness:.9}),false),felt[1].mesh(new THREE.MeshStandardMaterial({vertexColors:true,map:texFelt('#fff4ec','#e8443a',true),roughness:1}),false));
  const stripe=canvasTex(512,32,(x,w,h)=>{for(let i=0;i<16;i++){x.fillStyle=i%2?'#fff2e0':'#e84a2a';x.fillRect(i*32,0,32,h);}x.fillStyle='rgba(0,0,0,.18)';x.fillRect(0,h-4,w,4);});
  // a scalloped awning valance along the counter front
  {const ag=new THREE.PlaneGeometry(17,.5,170,2),P=ag.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i);if(y<0)P.setY(i,y-Math.abs(Math.sin(x*Math.PI/1.0625))*.16);}ag.computeVertexNormals();
   const band=new THREE.Mesh(ag,new THREE.MeshStandardMaterial({map:stripe,roughness:.8,side:THREE.DoubleSide}));band.position.set(-.3,.62,SHOP_Z+1.12);counter.add(band);}
  const sign=canvasTex(512,128,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2e1e14');g.addColorStop(1,'#1a100a');x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle='#ffcf6a';x.lineWidth=8;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#ffe8b0';x.font='bold 76px Anton, Impact, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PET MARKET',w/2,h/2+4);});
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.85),new THREE.MeshStandardMaterial({map:sign,roughness:.4,metalness:.1,emissive:0xffffff,emissiveMap:sign,emissiveIntensity:.35}));sg.position.set(-.3,.16,SHOP_Z+1.16);counter.add(sg);
  s.add(counter);
  // trees, bushes, toadstools, fence, pond, reeds — down on the meadow
  for(const[x,z,sc]of[[-10.4,-5.2,1.1],[-7.2,-8,1.3],[9.9,-5.6,1.2],[6.3,-8.4,1],[-11.6,-2.6,.85],[11.8,-2.4,.9],[2,-9.5,1.15],[-3.5,-9.6,1],[11.2,1.8,.75],[-6,-10.6,.8]])this.tree(B,r,x,groundH(x,z),z,sc);
  for(let k=0;k<30;k++){const a=Math.PI+r()*Math.PI,d=9+r()*3,x=Math.cos(a)*d,z=Math.sin(a)*d*.85-1.8;if(Math.hypot((x-PONDX)/1.4,z-PONDZ)<2.3||Math.abs(x)<10.5&&z>-4.3)continue;const sc=.6+r()*.5;B.leaf.add(jitter(new THREE.IcosahedronGeometry(.7,1),.25,k),[0x3a7a3a,0x2f6a36,0x4a8a45][k%3],x,groundH(x,z)+.15,z,sc*(1+r()),sc*(.75+r()*.4),sc*(1+r()),0,r()*6,0,{g:[.55,1.2],j:.08});}
  for(let k=0;k<7;k++){const x=5.5+Math.cos(k*2)*2,z=-5+Math.sin(k*1.3)*.8,y=groundH(x,z);B.paint.add(geo.cyl,0xf0e8e0,x,y+.15,z,.06,.3,.06);B.paint.add(new THREE.SphereGeometry(.18,10,6,0,Math.PI*2,0,Math.PI/2),k%2?0xff5a4a:0xffb03a,x,y+.27,z,1,1,1,0,0,0,{g:[.7,1.1]});for(let j=0;j<3;j++)B.paint.add(geo.sph,0xffffff,x+Math.cos(j*2.1+k)*.1,y+.36+(j%2)*.02,z+Math.sin(j*2.1+k)*.1,.03,.015,.03);}
  for(let k=0;k<17;k++){const x=-9.6+k*1.2,z=-6.3+Math.sin(k*.5)*.2,y=groundH(x,z);B.wood.add(geo.box,0xd4c6ac,x,.45+y,z,.14,.95,.14,0,0,(r()-.5)*.06);B.wood.add(geo.cone,0xd4c6ac,x,.98+y,z,.1,.14,.1,0,Math.PI/4,0);}
  for(const h of[.42,.72])for(let k=0;k<16;k++){const x=-9.6+k*1.2+.6,z=-6.3+Math.sin((k+.5)*.5)*.2;B.wood.add(geo.box,0xc8b898,x,h+groundH(x,z),z,1.24,.09,.06);}
  // fairy-light string on poles behind the table, with paper lanterns
  const poles=[[-10.6,-3.4],[0,-4.4],[10.6,-3.4]],bulbP=[],lanP=[];for(const[x,z]of poles){const y=groundH(x,z);B.wood.add(geo.cyl,0x5a3a22,x,y+2.9,z,.08,5.8,.08);B.metal.add(geo.sph,0xc8a050,x,y+5.85,z,.1);}
  for(let p=0;p<2;p++){const[a,b]=[poles[p],poles[p+1]],N=26,ya=groundH(a[0],a[1])+5.7,yb=groundH(b[0],b[1])+5.7,pts=[];for(let i=0;i<=N;i++){const t=i/N;pts.push(new V(lerp(a[0],b[0],t),lerp(ya,yb,t)-Math.sin(t*Math.PI)*1.5,lerp(a[1],b[1],t)));}
   B.metal.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,.014,4),0x2a2a2a);for(let i=1;i<N;i++){bulbP.push(pts[i]);if(i%5===2)lanP.push(pts[i]);}}
  {const bg=new THREE.SphereGeometry(.07,8,6),bm=new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,2.6,2.6)});const bulbs=new THREE.InstancedMesh(bg,bm,bulbP.length);const bc=[0xffd8a0,0xffb070,0xfff0c0,0xffa0c0,0xa0d8ff];
   bulbP.forEach((p,i)=>{m4.makeTranslation(p.x,p.y-.08,p.z);bulbs.setMatrixAt(i,m4);bulbs.setColorAt(i,new THREE.Color(bc[i%5]));});this.bulbs=bulbs;s.add(bulbs);
   const lg=new THREE.SphereGeometry(.32,14,10);lg.scale(1,.85,1);const lc=[0xff7a3a,0xffc04a,0xff5a8a,0xffa050];this.paper=[];lanP.forEach((p,i)=>{const m=new THREE.Mesh(lg,new THREE.MeshStandardMaterial({color:lc[i%4],emissive:lc[i%4],emissiveIntensity:1.6,roughness:.7}));m.position.set(p.x,p.y-.5,p.z);s.add(m);this.paper.push(m);this.glowMats.push(m.material);
    B.metal.add(geo.cyl,0x2a2a2a,p.x,p.y-.2,p.z,.012,.3,.012);B.metal.add(geo.cyl,0x3a2a2a,p.x,p.y-.24,p.z,.12,.06,.12);B.metal.add(geo.cyl,0x3a2a2a,p.x,p.y-.78,p.z,.1,.05,.1);});}
  // pond: ripple normal map, dusky water mirroring the sky
  this.waterN=texWaterN();const pond=new THREE.Mesh(new THREE.CircleGeometry(1.6,40),new THREE.MeshStandardMaterial({color:0x3a5a90,roughness:.16,metalness:.1,normalMap:this.waterN,normalScale:new THREE.Vector2(.25,.25),transparent:true,opacity:.9,emissive:0x2a2050,emissiveIntensity:.3}));pond.rotation.x=-Math.PI/2;pond.scale.set(1.4,1,1);pond.position.set(PONDX,GY+.05,PONDZ);pond.receiveShadow=true;s.add(pond);
  for(let k=0;k<22;k++){const a=k/22*Math.PI*2+r()*.2,x=PONDX+Math.cos(a)*1.62*1.4,z=PONDZ+Math.sin(a)*1.62;B.rock.add(geo.dod,0xa09888,x,GY+.04,z,.12+r()*.12,.07+r()*.06,.12+r()*.1,r(),r()*6,0,{g:[.7,1.1]});}
  for(let k=0;k<3;k++){const lp=new THREE.CylinderGeometry(.24,.24,.02,16,1,false,0,5.6);B.paint.add(lp,0x3a8a3a,PONDX-.8+k*.7,GY+.07,PONDZ+(k%2?.5:-.4),1+k*.15,1,1+k*.15,0,r()*6,0);}B.paint.add(geo.sph,0xffb8d0,PONDX-.1,GY+.12,PONDZ+.5,.07,.05,.07);
  for(let k=0;k<12;k++){const a=-1.2+r()*1.4,x=PONDX+Math.cos(a)*2.1,z=PONDZ+Math.sin(a)*1.5;B.leaf.add(geo.cone,0x4a8a3a,x,GY+.4,z,.04,.8+r()*.4,.04,(r()-.5)*.2,0,(r()-.5)*.2,{g:[.6,1.2]});if(k%3===0)B.bark.add(geo.cyl,0x5a3426,x,GY+.75,z+.02,.05,.18,.05);}
  // grass clumps (instanced, swaying) and flowers
  const gg=bladeClump(rng(5));const gm=windy(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}),.22,WU);const grass=this.grass=new THREE.InstancedMesh(gg,gm,1700);grass.receiveShadow=true;
  const okAt=(x,z)=>!(z>-3.3&&z<4.7&&Math.abs(x)<10.2||Math.hypot((x-PONDX)/1.4,z-PONDZ)<1.75);const spot=()=>{for(;;){const a=r()*Math.PI*2,d=Math.sqrt(r())*12.6,x=Math.cos(a)*d,z=Math.sin(a)*d;if(okAt(x,z))return[x,z];}};
  for(let k=0;k<1700;k++){const[x,z]=spot(),sc=.7+r()*.7;m4.compose(new V(x,groundH(x,z)-.02,z),new THREE.Quaternion().setFromEuler(new THREE.Euler((r()-.5)*.2,r()*6,(r()-.5)*.2)),new V(sc,sc*(.7+r()*.6),sc));grass.setMatrixAt(k,m4);grass.setColorAt(k,new THREE.Color().setHSL(.26+r()*.07,.38+r()*.2,.36+r()*.14));}s.add(grass);
  const stemG=new THREE.CylinderGeometry(.012,.016,.32,4);stemG.translate(0,.16,0);const headG=flowerHead();const fls=[new THREE.InstancedMesh(stemG,new THREE.MeshStandardMaterial({color:0x3a7a3a,roughness:.9}),150),new THREE.InstancedMesh(headG,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,side:THREE.DoubleSide,emissive:0x221a2a}),150)];this.flowers=fls;
  const fcols=[0xff6a8a,0xffe04a,0xffffff,0xb08aff,0xff9a3a,0x7ac8ff];for(let k=0;k<150;k++){let x,z;do{const a=r()*Math.PI*2,d=7.6+r()*4.9;x=Math.cos(a)*d;z=Math.sin(a)*d;}while(!okAt(x,z));const y=groundH(x,z),sc=.8+r()*.5,h=.8+r()*.6;m4.compose(new V(x,y,z),new THREE.Quaternion(),new V(sc,sc*h,sc));fls[0].setMatrixAt(k,m4);m4.compose(new V(x,y+.32*sc*h,z),new THREE.Quaternion().setFromEuler(new THREE.Euler((r()-.5)*.6,r()*6,(r()-.5)*.6)),new V(sc,sc,sc));fls[1].setMatrixAt(k,m4);fls[1].setColorAt(k,new THREE.Color(fcols[k%6]));}
  for(const f of fls){f.castShadow=false;f.receiveShadow=true;s.add(f);}
  for(const k in B)if(B[k].n){const m=B[k].mesh(M[k],k!=='glass',true);if(k==='cloth')m.castShadow=false;s.add(m);}}
 tree(B,r,x,y,z,sc){const tw=r()*6,lean=(r()-.5)*.12;B.bark.add(new THREE.CylinderGeometry(.17,.34,2.5,9,3),0x7a5a44,x,y+1.2*sc,z,sc,sc,sc,lean,tw,lean,{g:[.7,1.05]});
  for(let k=0;k<4;k++){const a=k/4*Math.PI*2+tw;B.bark.add(new THREE.ConeGeometry(.16,.6,6),0x6a4a36,x+Math.cos(a)*.3*sc,y+.12*sc,z+Math.sin(a)*.3*sc,sc,sc,sc,Math.sin(a)*1.1,0,-Math.cos(a)*1.1);}
  for(const sd of[-1,1])B.bark.add(new THREE.CylinderGeometry(.04,.09,.8,6),0x7a5a44,x+sd*.28*sc,y+2.35*sc,z,sc,sc,sc,0,tw,-sd*.7);
  const cols=[0x2f7a3a,0x3a8a3a,0x2a6a36,0x4a8a40,0x337a3c];const n=5;for(let k=0;k<n;k++){const big=k<2,rad=(big?1.15:.85)-k*.04,a=k*2.3+tw;B.leaf.add(jitter(new THREE.IcosahedronGeometry(rad,1),.28,k+Math.floor(r()*99)),cols[k],x+(k?Math.cos(a)*.7:0)*sc,y+(2.55+(k?.15+r()*.6:.75))*sc+(k===n-1?.5*sc:0),z+(k?Math.sin(a)*.7:0)*sc,sc,sc*.92,sc,0,r()*6,0,{g:[.5,1.3],j:.06});}}
 /* ---------- battle + ambient effects ---------- */
 buildFx(){const s=this.scene;this.blobTex=blob();
  const rt=softRing();this.rings=[];const rg=new THREE.PlaneGeometry(2,2);rg.rotateX(-Math.PI/2);for(let k=0;k<10;k++){const m=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({map:rt,color:0xffffff,transparent:true,opacity:0,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));m.visible=false;m.renderOrder=4;s.add(m);this.rings.push({m,t:1,dur:.4,s:2});}
  // impact stars: an additive star sprite that pops at each clash
  const st=canvasTex(128,128,(x,w,h)=>{x.translate(64,64);const g=x.createRadialGradient(0,0,0,0,0,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,240,180,.9)');g.addColorStop(1,'rgba(255,160,40,0)');x.fillStyle=g;x.beginPath();for(let i=0;i<16;i++){const a=i/16*Math.PI*2,r=i%2?18:62;x.lineTo(Math.cos(a)*r,Math.sin(a)*r);}x.closePath();x.fill();});
  this.stars=[];for(let k=0;k<4;k++){const m=glint(st,false);m.renderOrder=6;s.add(m);this.stars.push({m,t:1,s:1});}
  // ability bolts: a glowing head with a fading trail
  const orb=canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.65)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});this.orbTex=orb;
  for(let k=0;k<8;k++){const m=glint(orb,true);m.renderOrder=5;s.add(m);this.bolts.push({m,t:1});}
  // level-up pillars and summon portals
  for(let k=0;k<4;k++)this.pillars.push({t:1,p:new V(),col:'#ffd060'});
  // fireflies: blinking additive points drifting over the meadow and round the table (moved in the vertex shader)
  const n=140,p=new Float32Array(n*3),id=new Float32Array(n),r=rng(31);for(let i=0;i<n;i++){const a=r()*Math.PI*2,d=4+Math.sqrt(r())*9;p[i*3]=Math.cos(a)*d*1.1;p[i*3+1]=GY+.4+r()*3.2;p[i*3+2]=Math.sin(a)*d*.75-1.5;id[i]=i;}const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(p,3));mg.setAttribute('aI',new THREE.BufferAttribute(id,1));this.bugU={uT:this.windU,uN:{value:140}};
  this.bugs=new THREE.Points(mg,new THREE.ShaderMaterial({uniforms:this.bugU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'uniform float uT,uN;attribute float aI;varying float vA;void main(){vec3 q=position;float s=aI*1.37;q.x+=sin(uT*.23+s)*1.1;q.y+=sin(uT*.41+s*1.3)*.45;q.z+=cos(uT*.19+s)*.8;vec4 mv=modelViewMatrix*vec4(q,1.);vA=pow(max(0.,sin(uT*(.8+fract(s)*.9)+s*3.)),3.)*step(aI,uN);gl_PointSize=120./max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',fragmentShader:'varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=((1.-smoothstep(0.,.5,d))*.45+(1.-smoothstep(0.,.1,d)))*vA;gl_FragColor=vec4(vec3(.85,1.,.4)*a,a);}'}));this.bugs.frustumCulled=false;s.add(this.bugs);
  // moths fluttering round the lanterns (instanced wings)
  const sh=new THREE.Shape();sh.moveTo(0,0);sh.bezierCurveTo(.1,.14,.22,.12,.2,.02);sh.bezierCurveTo(.22,-.08,.1,-.12,0,0);const wg=new THREE.ShapeGeometry(sh,6);wg.rotateX(-Math.PI/2);
  this.flies=new THREE.InstancedMesh(wg,new THREE.MeshStandardMaterial({roughness:.6,side:THREE.DoubleSide,emissive:0x332a22}),12);this.flies.frustumCulled=false;this.fly=[];const fc=[0xfff0d8,0xd8c8ff,0xffe0a0,0xffffff,0xf0d0b0,0xc8e0ff];
  const cen=[[-9,1.1,-2.1],[9,1.1,-2.1],[-4.2,3.6,-3.4],[4.2,3.6,-3.4],[-9,1.1,-2.1],[9,1.1,-2.1]];for(let k=0;k<6;k++){const c=cen[k];this.fly.push({cx:c[0],cy:c[1]+.3,cz:c[2],rx:.5+r()*.4,rz:.4+r()*.4,sp:1.2+r()*1.2,ph:r()*6});const cc=new THREE.Color(fc[k]);this.flies.setColorAt(k*2,cc);this.flies.setColorAt(k*2+1,cc);}s.add(this.flies);}
 ring(x,y,z,col,size=2,dur=.45){const r=this.rings.find(r=>r.t>=1)||this.rings[0];r.t=0;r.dur=dur;r.s=size;r.m.material.color.set(col);r.m.position.set(x,y,z);r.m.visible=true;}
 star(p,size=2.2){const s=this.stars.find(s=>s.t>=1)||this.stars[0];s.t=0;s.s=size;s.m.position.copy(p);s.m.visible=true;s.m.material.uniforms.uR.value=Math.random()*6;}
 impact(p){const q=new V(p.x,p.y+.75,p.z+.3);this.ring(p.x,.26,p.z,'#ffd890',4,.5);this.star(q,2.6);this.puffs.burst(q,26,8,['#ffc21a','#ff7a00','#fff3b0'],.5,.5,-9,.4);this.glow.burst(q,16,7,['#ffd23a','#ff8a2a','#ffffff'],.45,.35,-6);this.glow.burst(q,1,0,['#fff0c0'],3.4,.16,0,0);this.puffs.burst(new V(p.x,.35,p.z),14,2.8,['#e8d8c0','#ffffff','#d8c0a0'],.6,.7,.4,.1);}
 hit(p,col='#ffb03a'){const q=new V(p.x,p.y+.9,p.z+.5);this.star(q,1.4);this.puffs.burst(q,14,5.5,[col,'#ffe070','#ff5a2a'],.42,.45,-7);this.glow.burst(q,6,4,[col,'#ffffff'],.45,.3,-4);}
 soul(p){this.ring(p.x,.26,p.z,'#c8d4ff',2.4,.7);this.puffs.burst(new V(p.x,p.y+.7,p.z),14,1.4,['#e8eeff','#c8d4ff','#ffd8f0'],.5,1.3,2.2,.6);this.glow.burst(new V(p.x,p.y+.7,p.z),12,1.4,['#a8b8ff','#ffffff'],.55,1.2,2.4,.6);}
 aura(p,col='#ffd23a'){this.ring(p.x,.26,p.z,col,2.6,.55);this.puffs.burst(new V(p.x,p.y+.3,p.z),16,2.2,[col,'#ffffff','#fff0a0'],.42,.8,3,.9);this.glow.burst(new V(p.x,p.y+.5,p.z),10,1.6,[col],.6,.7,2.8,.9);}
 /** a glowing bolt from a to b (ability damage, buffs); calls done() on arrival */
 bolt(a,b,col='#ffd060',dur=.32,done){const o=this.bolts.find(o=>o.t>=1)||this.bolts[0];o.t=0;o.dur=dur;o.a=a.clone().setY(a.y+1.05);o.b=b.clone().setY(b.y+.95);o.col=col;o.done=done;o.m.material.uniforms.uC.value.set(col);o.m.material.uniforms.uS.value=.8;o.m.material.uniforms.uA.value=1;o.m.visible=true;}
 pillar(p,col='#ffd060'){const o=this.pillars.find(o=>o.t>=1)||this.pillars[0];o.t=0;o.p.set(p.x,.3,p.z);o.col=col;this.ring(p.x,.26,p.z,col,3.2,.8);this.glow.burst(new V(p.x,p.y+.4,p.z),18,3,[col,'#fff2b0'],.4,1.1,3.5,1.2);}
 portal(p,col='#9ae8ff'){this.ring(p.x,.26,p.z,col,3,.6);this.ring(p.x,.27,p.z,'#ffffff',1.6,.4);this.glow.burst(new V(p.x,.4,p.z),24,2.4,[col,'#ffffff'],.5,.8,4,1.4);}
 fxUpdate(dt,T){this.windU.value=T;this.waterN.offset.set(T*.012,T*.007);this.glow.update(dt);
  for(const r of this.rings){if(r.t>=1)continue;r.t=Math.min(1,r.t+dt/r.dur);const e=1-Math.pow(1-r.t,3);r.m.scale.setScalar(.25+r.s*e*.5);r.m.material.opacity=Math.min(1,(1-r.t)*1.4);if(r.t>=1)r.m.visible=false;}
  for(const s of this.stars){if(s.t>=1)continue;s.t=Math.min(1,s.t+dt/.28);const e=Math.sin(Math.min(1,s.t*1.6)*Math.PI*.5),U=s.m.material.uniforms;U.uS.value=s.s*(.4+e*.8);U.uA.value=1-s.t;if(s.t>=1)s.m.visible=false;}
  for(const o of this.bolts){if(o.t>=1)continue;o.t=Math.min(1,o.t+dt/o.dur);const k=o.t,p=o.a.clone().lerp(o.b,k);p.y+=Math.sin(k*Math.PI)*1.4;o.m.position.copy(p);this.glow.burst(p,1,.4,[o.col],.38,.22,0,0);if(o.t>=1){o.m.visible=false;this.glow.burst(o.b,12,4,[o.col,'#ffffff'],.45,.35,-3);this.ring(o.b.x,.26,o.b.z,o.col,1.6,.35);if(o.done){const d=o.done;o.done=null;d();}}}
  for(const o of this.pillars){if(o.t>=1)continue;o.t=Math.min(1,o.t+dt/1.1);o.acc=(o.acc||0)+dt*42;while(o.acc>=1){o.acc-=1;const a=Math.random()*Math.PI*2,r=.4+Math.random()*.35;this.glow.burst(new V(o.p.x+Math.cos(a)*r,o.p.y+Math.random()*.4,o.p.z+Math.sin(a)*r),1,.2,[o.col,'#fff2c0'],.32,.8,8*(1-o.t*.5),0);}}
  this.glowMats.forEach((m,k)=>m.emissiveIntensity=(k<1?2.2:1.6)+Math.sin(T*3.1+k*1.7)*.18+Math.sin(T*7.3+k)*.08);this.lanternL.forEach((l,k)=>l.intensity=(k<2?7:5)*(1+Math.sin(T*3.1+k*1.7)*.05+Math.sin(T*9+k)*.03));
  if(this.paper)this.paper.forEach((m,k)=>{m.rotation.z=Math.sin(T*.9+k)*.06;});
  if(this.flies.visible){const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new V(),sc=new V();this.fly.forEach((f,k)=>{const a=T*f.sp+f.ph,x=f.cx+Math.sin(a)*f.rx,z=f.cz+Math.cos(a*1.3)*f.rz,y=f.cy+Math.sin(T*2.9+f.ph)*.25,hd=a+Math.PI/2,fl=Math.sin(T*22+f.ph)*1.1;
   for(const sd of[-1,1]){e.set(0,hd,sd*fl,'YXZ');q.setFromEuler(e);m4.compose(p.set(x,y,z),q,sc.set(sd*.7,.7,.7));this.flies.setMatrixAt(k*2+(sd>0?1:0),m4);}});this.flies.instanceMatrix.needsUpdate=true;}}

 /* ---------- views ---------- */
 petView(key,id,o={}){let v=this.views.get(key);if(v&&v.id===id)return v;if(v)this.removeView(key,false);const b=petById(id);const rig=petRig(id);const g=rig.root;const k=displayScale(id);g.scale.setScalar(k);this.scene.add(g);
  v={key,id,g,rig,ks:k,pos:new V(o.x||0,o.y||0,o.z||0),want:new V(o.x||0,o.y||0,o.z||0),face:o.face??Math.PI/2-.45,phase:Math.random()*6,mode:'idle',lunge:0,hurt:0,faint:0,spawn:1,pop:0,flash:0,tier:b.t,hidden:false,bounce:0};
  g.position.copy(v.pos);v.blob=new THREE.Mesh(this.blobG||(this.blobG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),this.blobM||(this.blobM=new THREE.MeshBasicMaterial({map:this.blobTex,transparent:true,depthWrite:false})));v.blob.visible=this.q===0;v.blob.renderOrder=2;this.scene.add(v.blob);this.views.set(key,v);rig.play('spawn');return v;}
 foodView(key,id,o){let v=this.views.get(key);if(v&&v.id===id)return v;if(v)this.removeView(key,false);const rig=foodRig(id);const g=rig.root;const k=1.0/rig.R.h*.62;g.scale.setScalar(k);this.scene.add(g);
  v={key,id,g,rig,ks:k,pos:new V(o.x,o.y,o.z),want:new V(o.x,o.y,o.z),face:0,phase:Math.random()*6,mode:'food',lunge:0,hurt:0,faint:0,spawn:1,pop:0,flash:0,food:true,bounce:0};g.position.copy(v.pos);this.views.set(key,v);return v;}
 crown(v){if(v.crown)return;const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xffcc40,metalness:.85,roughness:.25,emissive:0x6a4a00,emissiveIntensity:.6});
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(.2,.22,.12,16,1,true),m));for(let k=0;k<5;k++){const a=k/5*Math.PI*2,c=new THREE.Mesh(new THREE.ConeGeometry(.055,.16,6),m);c.position.set(Math.cos(a)*.2,.12,Math.sin(a)*.2);g.add(c);const j=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshStandardMaterial({color:k%2?0xff3a6a:0x3ac8ff,emissive:k%2?0xff3a6a:0x3ac8ff,emissiveIntensity:.8}));j.position.set(Math.cos(a)*.215,0,Math.sin(a)*.215);g.add(j);}
  const head=v.rig.nodes.head||v.rig.parts[0];const R=v.rig.R,gb=head.mesh.geometry;if(!gb.boundingBox)gb.computeBoundingBox();const bb=gb.boundingBox;g.position.set(0,bb.max.y-.02,(bb.min.z+bb.max.z)/2);g.rotation.z=.2;g.scale.setScalar(Math.max(.5,R.h*.85));head.g.add(g);v.crown=g;}
 anim(v,mode,dur){if(v&&v.rig&&!v.food)v.rig.play(mode,dur);}
 removeView(key,poof=true){const v=this.views.get(key);if(!v)return;if(poof)this.poof(v.g.position,v.food?['#ffffff','#ffe8a0']:['#ffffff','#e8e8f0']);this.scene.remove(v.g);if(v.rig)v.rig.dispose();if(v.ice)this.scene.remove(v.ice);if(v.blob)this.scene.remove(v.blob);this.views.delete(key);}
 clearViews(prefix){for(const k of [...this.views.keys()])if(!prefix||k.startsWith(prefix))this.removeView(k,false);}
 poof(p,cols=['#ffffff'],n=18){this.puffs.burst(new V(p.x,p.y+.6,p.z),n,3.2,cols,.55,.7,1.5);}
 sparkle(p,col,n=14){this.puffs.burst(new V(p.x,p.y+.8,p.z),n>>1,4,[col,'#ffffff'],.3,.6,-3);this.glow.burst(new V(p.x,p.y+.8,p.z),n,4.5,[col,'#ffffff'],.5,.55,-3);}
 setIce(v,on){if(on&&!v.ice){const m=new THREE.Mesh(this.iceG||(this.iceG=new THREE.IcosahedronGeometry(.85,1)),new THREE.MeshPhysicalMaterial({color:0xcfeeff,transparent:true,opacity:.42,roughness:.04,metalness:0,clearcoat:1,emissive:0x2a6a9a,emissiveIntensity:.3,flatShading:true}));m.scale.set(.95,1.05,.9);this.scene.add(m);v.ice=m;}else if(!on&&v.ice){this.scene.remove(v.ice);v.ice=null;}}
 setMode(m){this.mode=m;if(m==='shop'){this.camWantPos.set(0,8.4,12.9);this.camWantLook.set(0,.55,1.2);}else if(m==='battle'){this.camWantPos.set(0,4.3,13.4);this.camWantLook.set(0,.85,-.45);}else if(m==='menu'){this.camWantPos.set(-3.4,4.2,14.2);this.camWantLook.set(2.6,1.0,-.6);}}
 update(dt){this.t+=dt;this.skyU.t.value=this.t;const T=this.t;
  this.counterY=lerp(this.counterY,this.mode!=='shop'?-3.4:0,Math.min(1,dt*4));this.counter.position.y=this.counterY;this.counter.visible=this.counterY>-3.3;if(this.padMesh){const pv=this.mode==='shop';this.padMesh.visible=pv||this.counterY>-1.5;}
  (this.islets||[]).forEach(i=>i.position.y+=Math.sin(T*.5+i.userData.bob)*.003);
  for(const v of this.views.values()){const g=v.g;v.pos.lerp(v.want,Math.min(1,dt*(v.fast?14:7)));const moving=v.pos.distanceTo(v.want)>.08;
   let x=v.pos.x,y=v.pos.y,z=v.pos.z;const fdir=Math.sin(v.face)>0?1:-1;
   if(v.lunge>0){v.lunge=Math.max(0,v.lunge-dt*2.4);const k=Math.sin((1-v.lunge)*Math.PI);x+=fdir*k*.85;y+=k*.3;}
   if(v.hurt>0){v.hurt=Math.max(0,v.hurt-dt*3);x+=Math.sin(v.hurt*40)*.12*v.hurt;}
   if(v.bounce>0){v.bounce=Math.max(0,v.bounce-dt*2.5);y+=Math.sin(v.bounce*Math.PI)*.35;}
   if(v.spawn<1)v.spawn=Math.min(1,v.spawn+dt*3.2);
   let sc=v.ks*(v.food?1:(this.mode==='battle'?.92:v.key[0]==='s'?.84:1))*ease(v.spawn)*(1+Math.sin(Math.min(1,v.pop)*Math.PI)*.18);if(v.pop>0)v.pop=Math.max(0,v.pop-dt*3);
   g.position.set(x,y,z);g.rotation.y=lerp(g.rotation.y,v.face,Math.min(1,dt*8));
   if(v.faint>0){if(v.rig.mode!=='faint')v.rig.play('faint',.6);v.faint=Math.min(1,v.faint+dt*1.8);g.position.y+=Math.sin(Math.min(1,v.faint*1.3)*Math.PI)*.45;v.rig.setFade(1-Math.max(0,v.faint-.35)/.65);}
   if(v.dragging){g.position.y+=.5;sc*=1.08;}
   g.scale.setScalar(Math.max(.001,sc));
   if(!v.food){v.rig.speed=moving&&!v.dragging?1:0;v.rig.update(dt);}else{g.rotation.y=v.face+Math.sin(T*1.2+v.phase)*.4;g.position.y+=Math.sin(T*2+v.phase)*.04;}
   if(v.ice){v.ice.position.set(g.position.x,g.position.y+.55,g.position.z);v.ice.rotation.y=T*.2;}
   if(v.blob&&v.blob.visible){const hh=Math.max(0,g.position.y-v.pos.y);v.blob.position.set(g.position.x,v.pos.y-.05,g.position.z);v.blob.scale.setScalar(Math.max(.01,sc/v.ks)*1.5/(1+hh));}}
  this.puffs.update(dt);this.fxUpdate(dt,T);
  this.camPos.lerp(this.camWantPos,Math.min(1,dt*2.6));this.camLook.lerp(this.camWantLook,Math.min(1,dt*2.6));this.cam.position.copy(this.camPos);this.cam.lookAt(this.camLook);
  if(this.shake>0){this.shake=Math.max(0,this.shake-dt*3);this.cam.position.x+=(Math.random()-.5)*this.shake*.3;this.cam.position.y+=(Math.random()-.5)*this.shake*.3;}this.cam.updateMatrixWorld();}
 project(p,w,h,out={}){const v=p.clone().project(this.cam);out.x=(v.x+1)/2*w;out.y=(1-v.y)/2*h;out.z=v.z;return out;}
 pickPlane(nx,ny,y=1){const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(nx,ny),this.cam);const t=(y-ray.ray.origin.y)/ray.ray.direction.y;return ray.ray.origin.clone().addScaledVector(ray.ray.direction,t);}}
