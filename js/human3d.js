// Realistic skinned people built from the MakeHuman base mesh (tools/blender/humankit.py -> js/chars3d/human.js, CC0 assets).
// makeHuman(o) gives {root, mesh, bones, b (bones by name), drive(j), update(dt)}: a 19-bone skeleton whose bone names match the
// segment rigs the worlds already animate (hips spine chest neck head, shL armL foreL handL, legL kneeL footL and the R side),
// so drive(j) copies a rig's joint rotations onto the skin every frame. The rest pose has the arms hanging at the sides.
// Options: body 'm'|'f', lod 'hi'|'lo', skin, hair, hairStyle 'crop'|'bald', iris, and an outfit:
//  shirt (colour or null for bare), sleeve 'short'|'long'|'none', pants, shorts true, boots colour, bootH (height of boot top, m),
//  gloves colour, belt colour.
import * as THREE from '../vendor/three.module.min.js';
import {HUMAN,REG} from './chars3d/human.js';

const B64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const CACHE=new Map();
function decode(pk){if(CACHE.has(pk))return CACHE.get(pk);
 const q=new Int16Array(B64(pk.p).buffer),n=pk.n,P=new Float32Array(n*3);
 for(let i=0;i<n;i++)for(let k=0;k<3;k++)P[i*3+k]=pk.lo[k]+(q[i*3+k]+32768)/65535*(pk.hi[k]-pk.lo[k]);
 const ib=B64(pk.i),I=n<65536?new Uint16Array(ib.buffer):new Uint32Array(ib.buffer);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(I,1));
 g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(Uint16Array.from(B64(pk.si)),4));
 g.setAttribute('skinWeight',new THREE.BufferAttribute(Float32Array.from(B64(pk.sw),v=>v/255),4));
 g.computeVertexNormals();
 const out={g,ao:B64(pk.a),r:pk.r?B64(pk.r):null};CACHE.set(pk,out);return out;}

const C=c=>new THREE.Color(c);
// soft min and soft ramp keep hem distance fields free of kinks, so hem lines stay smooth
const smin=(a,b,k=.02)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;},sp=(x,k=.02)=>x>k?x:x<-k?0:(x+k)*(x+k)/(4*k);
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// Outfits: every vertex stores its signed distance (metres, positive = covered) to each garment's hem, measured in rest space:
// pants below the waist, shirt above it (collar, sleeve cut), boots below the boot top, a belt band, gloves past the wrist.
// The shader thresholds those distances per pixel, so hems are crisp straight lines instead of following the triangles,
// and the vertex shader puffs each garment off the skin by a smooth amount, so there are no cliffs at the edges.
// The vertex colour keeps the skin with its lips and brows; the AO goes in its own attribute.
const PUFF=[.007,.0065,.011,.011,.003,.01];// pants shirt boots belt gloves vest
// the baked occlusion is noisy per vertex (dark streaks on necks and chests): a few neighbour-averaging passes over the
// mesh keep the real creases (armpits, under the chin) and drop the speckle
const AOS=new Map();
function smoothAO(src){if(AOS.has(src))return AOS.get(src);const I=src.g.index.array,n=src.g.attributes.position.count;let a=Float32Array.from(src.ao,v=>v/255);
 const deg=new Float32Array(n);for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){deg[I[t+e]]+=2;}
 for(let it=0;it<4;it++){const s=new Float32Array(n);for(let t=0;t<I.length;t+=3){const x=I[t],y=I[t+1],z=I[t+2];s[x]+=a[y]+a[z];s[y]+=a[x]+a[z];s[z]+=a[x]+a[y];}
  const b=new Float32Array(n);for(let i=0;i<n;i++)b[i]=deg[i]?a[i]*.4+.6*s[i]/deg[i]:a[i];a=b;}
 AOS.set(src,a);return a;}
function dress(src,H,o){const aoS=smoothAO(src),g=src.g.clone(),P=g.attributes.position,N=g.attributes.normal,n=P.count,col=new Float32Array(n*3),hem=new Float32Array(n*4),hem2=new Float32Array(n*2),ao=new Float32Array(n);
 const SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,idx={};H.bones.forEach((b,i)=>idx[b.n]=i);const bh=nm=>H.bones[idx[nm]].h;
 const W=(i,names)=>{let s=0;for(let k=0;k<4;k++){const b=SI.getComponent(i,k);if(names.has(b))s+=SW.getComponent(i,k);}return s;};
 const set=(...a)=>new Set(a.map(x=>idx[x]));const ARM=set('armL','foreL','handL','armR','foreR','handR'),HEAD=set('head'),LEG=set('legL','kneeL','footL','legR','kneeR','footR');
 const skin=C(o.skin??0xc99474),lip=skin.clone().lerp(C(0x9a4040),.5),brow=C(o.hair??0x3a2618).multiplyScalar(.7);
 const eL=H.eyes.L,eR=H.eyes.R,ey=(eL[1]+eR[1])/2,ez=(eL[2]+eR[2])/2,hipY=bh('hips')[1],kneeY=bh('kneeL')[1],neck=bh('neck'),ankY=bh('footL')[1];
 const waist=hipY+.085,bootTop=o.bootH??(ankY+(kneeY-ankY)*.62),sleeve=o.sleeve??'long',p=new THREE.Vector3(),nn=new THREE.Vector3(),tmp=new THREE.Vector3();
 const armT=p=>{const sx=p.x>0?'L':'R',a=bh('arm'+sx),h=bh('hand'+sx);tmp.set(h[0]-a[0],h[1]-a[1],h[2]-a[2]);const l=tmp.length();return[((p.x-a[0])*tmp.x+(p.y-a[1])*tmp.y+(p.z-a[2])*tmp.z)/(l*l),l];};
 const cut={short:.34,long:.9,none:-1}[sleeve]??.9;const cover=new Float32Array(n),foot=new Uint8Array(n);
 for(let i=0;i<n;i++){p.fromBufferAttribute(P,i);nn.fromBufferAttribute(N,i);let c=skin;
  const arm=W(i,ARM),leg=W(i,LEG),head=W(i,HEAD);let dP=-1,dS=-1,dB=-1,dBelt=-1,dG=-1,dV=-1;const nr=Math.hypot(p.x-neck[0],(p.z-neck[2])*.8),neckD=smin(neck[1]+.01-p.y,neck[1]-.035-sp(p.z-neck[2])*.6+sp(nr-.07)*1.4-p.y);
  if(head>.5){const dx=Math.abs(p.x),fy=p.y-ey;dS=neckD;
   if(nn.z>.2&&p.z>ez-.004){
    if(dx<.026&&fy<-.058&&fy>-.083){const k=smooth(.026,.012,dx)*smooth(-.083,-.075,fy)*smooth(-.058,-.064,fy);c=skin.clone().lerp(lip,k);}
    for(const e of[eL,eR]){const bx=Math.abs(p.x-e[0]),by=p.y-e[1]-.017+bx*bx*8;if(bx<.03&&Math.abs(by)<.0055&&p.z>e[2]-.012){c=c.clone().lerp(brow,smooth(.0055,.002,Math.abs(by))*smooth(.03,.018,bx));}}}}
  else if(arm>.5){const[t,l]=armT(p);dS=smin((cut-t)*l,neckD);dG=(t-.92)*l;}
  else{// torso and legs
   dP=waist-p.y;if(o.shorts)dP=Math.min(dP,p.y-(kneeY+.16));
   const hemY=o.tuck?waist:waist-.06;dS=smin(p.y-hemY,neckD);
   if(leg>.5)dB=bootTop-p.y;dBelt=.028-Math.abs(p.y-waist);}
  // a waistcoat: open armholes, a V at the front, ends just under the belt. A jacket (suit, uniform, coat) is the same
  // open V with long sleeves instead of armholes and a hem that drops jacketHem below the waist
  const J=o.jacket!=null;
  if((o.vest!=null||J)&&head<.5&&(leg<.5||J)){
   if(J&&arm>.5){const[t,l]=armT(p);dV=smin((.88-t)*l,neckD-.012);}
   else{const front=p.z>neck[2]-.01,open=front?Math.abs(p.x)-(J?sp(p.y-(waist+(o.jacketV??.2)))*.3-.004:.008+sp(p.y-(waist+.2))*.3):1;
    const hole=J?1:(.185-sp(p.y-(waist+.16))*.55)-Math.abs(p.x);dV=smin(smin(p.y-(waist-(J?o.jacketHem??.12:.035)),neckD-.012),smin(open,hole));}}
  hem[i*4]=dP;hem[i*4+1]=dS;hem[i*4+2]=dB;hem[i*4+3]=dBelt;hem2[i*2]=dG;hem2[i*2+1]=dV;ao[i]=.6+.4*aoS[i];
  if(o.boots!=null&&dB>0&&p.y<ankY+.04){foot[i]=1;ao[i]=.82+.18*aoS[i];}
  cover[i]=Math.max(smooth(-.01,.02,dP),o.boots!=null?smooth(-.01,.02,dB):0,o.shirt!=null?smooth(-.01,.02,dS):0,(o.vest??o.jacket)!=null?smooth(-.01,.02,dV):0);
  col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
 // cloth hides the anatomy underneath: Laplacian-smooth the covered surface and shade it with the smoothed normals
 const I=g.index.array,nb=Array.from({length:n},()=>new Set());for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b);}
 let A=Float32Array.from(P.array),B=new Float32Array(A.length);
 for(let it=0;it<6;it++){for(let i=0;i<n;i++){const k=cover[i];if(k<=0){B[i*3]=A[i*3];B[i*3+1]=A[i*3+1];B[i*3+2]=A[i*3+2];continue;}let x=0,y=0,z=0;for(const j of nb[i]){x+=A[j*3];y+=A[j*3+1];z+=A[j*3+2];}const m=nb[i].size||1;
   B[i*3]=A[i*3]+(x/m-A[i*3])*.6*k;B[i*3+1]=A[i*3+1]+(y/m-A[i*3+1])*.6*k;B[i*3+2]=A[i*3+2]+(z/m-A[i*3+2])*.6*k;}[A,B]=[B,A];}
 // a boot is one smooth shell: each foot's vertices are pushed onto a rounded box (a superellipse) that wraps the foot,
 // so toes and the gaps between them vanish while skinning stays as it was; the ankle blends into it
 for(const sd of[1,-1]){let x0=1e9,x1=-1e9,y0=1e9,z0=1e9,z1=-1e9;const y1=ankY+.02;
  for(let i=0;i<n;i++)if(foot[i]&&Math.sign(A[i*3])===sd){const x=A[i*3],y=A[i*3+1],z=A[i*3+2];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  if(x1<x0)continue;const cx=(x0+x1)/2,cz=(z0+z1)/2+.004,hx=(x1-x0)/2+.004,hz=(z1-z0)/2+.008,cy=y0+(y1-y0)*.36,hy=(y1-y0)*.75;
  for(let i=0;i<n;i++){if(!foot[i]||Math.sign(A[i*3])!==sd)continue;const x=A[i*3],y=A[i*3+1],z=A[i*3+2];
   const u=(x-cx)/hx,v=(y-cy)/hy,w=(z-cz)/hz;// toe box tapers: narrower and lower at the front
   const fr=Math.max(0,w),ux=u/(1-.18*fr),vy=v<0?v:v/(1-.45*fr);const r=Math.pow(ux**4+Math.abs(vy)**3+w**4,1/4)||1;
   const k=smooth(ankY+.03,ankY-.035,y);const tx=cx+(x-cx)/r,ty=Math.max(y0-.004,cy+(y-cy)/r),tz=cz+(z-cz)/r;
   A[i*3]=x+(tx-x)*k;A[i*3+1]=y+(ty-y)*k;A[i*3+2]=z+(tz-z)*k;if(A[i*3+1]<y0+.014)ao[i]*=.42;}}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(A,3));sg.setIndex(g.index);sg.computeVertexNormals();
 const off=new Float32Array(n*3);for(let i=0;i<n*3;i++)off[i]=A[i]-P.array[i];
 g.setAttribute('cOff',new THREE.BufferAttribute(off,3));g.setAttribute('cNrm',sg.attributes.normal);
 g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('hem',new THREE.BufferAttribute(hem,4));g.setAttribute('hem2',new THREE.BufferAttribute(hem2,2));g.setAttribute('aoc',new THREE.BufferAttribute(ao,1));return g;}

function clothMat(o){const has=k=>o[k]!=null,cols=[o.pants??0x2e3440,o.shirt??0,o.boots??0,o.belt??0,o.gloves??0,o.vest??o.jacket??0].map(c=>C(c));
 const on=new THREE.Vector4(1,has('shirt')?1:0,has('boots')?1:0,has('belt')?1:0),on2=new THREE.Vector2(has('gloves')?1:0,(o.vest??o.jacket)!=null?1:0);
 const m=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.6,metalness:0,sheen:.3,sheenRoughness:.6,sheenColor:new THREE.Color(0x7a2a1a)});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uOn:{value:on},uOn2:{value:on2},uC:{value:cols},uPuff:{value:PUFF}});
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 hem;attribute vec2 hem2;attribute float aoc;attribute vec3 cOff;attribute vec3 cNrm;varying vec4 vHem;varying vec2 vHem2;varying float vAo;uniform vec4 uOn;uniform vec2 uOn2;uniform float uPuff[6];')
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    vec4 k=smoothstep(-.012,.012,hem)*uOn;vec2 k2=smoothstep(-.01,.01,hem2)*uOn2;float kc=max(max(max(k.x,k.y),k.z),k2.y);objectNormal=normalize(mix(objectNormal,cNrm,kc));`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vHem=hem;vHem2=hem2;vAo=aoc;float pf=max(max(max(k.x*uPuff[0],k.y*uPuff[1]),max(k.z*uPuff[2],k.w*uPuff[3])),max(k2.x*uPuff[4],k2.y*uPuff[5]));transformed+=cOff*kc+normalize(objectNormal)*pf;`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vHem;varying vec2 vHem2;varying float vAo;uniform vec4 uOn;uniform vec2 uOn2;uniform vec3 uC[6];float clothK=0.;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    {vec4 w=fwidth(vHem)+1e-4;vec4 k=smoothstep(-w,w,vHem)*uOn;vec2 w2=fwidth(vHem2)+1e-4;vec2 k2=smoothstep(-w2,w2,vHem2)*uOn2;
     vec3 c=diffuseColor.rgb;c=mix(c,uC[0],k.x);c=mix(c,uC[1],k.y);c=mix(c,uC[5],k2.y);c=mix(c,uC[2],k.z);c=mix(c,uC[3],k.w);c=mix(c,uC[4],k2.x);
     clothK=max(max(max(k.x,k.y),max(k.z,k.w)),max(k2.x,k2.y));diffuseColor.rgb=c*mix(vAo,mix(1.,vAo,.45),clothK);}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.86,clothK);')
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.sheenColor*=1.-clothK;');if(o.shade)o.shade(sh);};
 m.customProgramCacheKey=()=>'human-cloth3'+(o.shadeKey||'');return m;}
// a game's own lighting tweak (o.shade(shader), with o.shadeKey naming it) also reaches the eyes and hair
const shaded=(m,o,k)=>{if(o.shade){m.onBeforeCompile=o.shade;m.customProgramCacheKey=()=>k+o.shadeKey;}return m;};

// short hair: the scalp of the body mesh itself, copied a few millimetres out, with a hairline above the brow, ears and nape
function hairShell(src,H,o){const g=src.g,P=g.attributes.position,N=g.attributes.normal,n=P.count,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;
 const hi=H.bones.findIndex(b=>b.n==='head');const ey=(H.eyes.L[1]+H.eyes.R[1])/2,ez=(H.eyes.L[2]+H.eyes.R[2])/2,long=o.hairStyle==='long';
 const keep=new Uint8Array(n),al=new Float32Array(n),p=new THREE.Vector3();
 for(let i=0;i<n;i++){let w=0;for(let k=0;k<4;k++)if(SI.getComponent(i,k)===hi)w+=SW.getComponent(i,k);if(w<.12)continue;p.fromBufferAttribute(P,i);
  const f=smooth(ez-.12,ez-.01,p.z),line=ey+(-.075+.125*f)+(long?-.02:0)-f*Math.min(.03,p.x*p.x*4);
  // around each ear the hairline lifts in a smooth arc
  const ec=smooth(.3,.7,Math.exp(-(((p.z-(ez-.068))/.032)**2))*smooth(.05,.064,Math.abs(p.x))),earLine=ey+.028-(1-ec)*.5;
  if(p.y>line-.05)keep[i]=1;al[i]=Math.min(1,Math.max(0,.5+(p.y-line)*60))*Math.min(1,Math.max(0,.5+(p.y-earLine)*60))*smooth(.15,.4,w);}
 const I=g.index.array,tri=[];for(let t=0;t<I.length;t+=3)if(keep[I[t]]&&keep[I[t+1]]&&keep[I[t+2]])tri.push(I[t],I[t+1],I[t+2]);
 const map=new Int32Array(n).fill(-1);let m=0;for(const v of tri)if(map[v]<0)map[v]=m++;
 const pos=new Float32Array(m*3),uv=new Float32Array(m*2),col=new Float32Array(m*4),si=new Uint16Array(m*4),sw=new Float32Array(m*4),nn=new THREE.Vector3();
 for(let v=0;v<n;v++){const k=map[v];if(k<0)continue;p.fromBufferAttribute(P,v);nn.fromBufferAttribute(N,v);const top=smooth(ey,ey+.1,p.y),lift=(long?.011:.0055)+top*.004;
  pos[k*3]=p.x+nn.x*lift;pos[k*3+1]=p.y+nn.y*lift;pos[k*3+2]=p.z+nn.z*lift;uv[k*2]=Math.atan2(p.x,p.z-ez+.09)*.9;uv[k*2+1]=p.y*7;
  const a=.6+.4*src.ao[v]/255;col[k*4]=col[k*4+1]=col[k*4+2]=a;col[k*4+3]=al[v];for(let q=0;q<4;q++){si[k*4+q]=SI.getComponent(v,q);sw[k*4+q]=SW.getComponent(v,q);}}
 const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.BufferAttribute(pos,3));h.setAttribute('uv',new THREE.BufferAttribute(uv,2));h.setAttribute('color',new THREE.BufferAttribute(col,4));
 h.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));h.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));h.setIndex(tri.map(v=>map[v]));h.computeVertexNormals();return h;}

let IRIS=new Map();
function irisTex(c){const k=c;if(IRIS.has(k))return IRIS.get(k);const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');
 x.fillStyle='#f2ede6';x.fillRect(0,0,128,128);const col=C(c),hx='#'+col.getHexString(),dk='#'+col.clone().multiplyScalar(.45).getHexString();
 x.save();x.translate(64,64);x.scale(.5,1);x.translate(-64,-64);const gr=x.createRadialGradient(64,64,6,64,64,28);gr.addColorStop(0,dk);gr.addColorStop(.45,hx);gr.addColorStop(.9,hx);gr.addColorStop(1,'#1a1410');x.fillStyle=gr;x.beginPath();x.arc(64,64,28,0,7);x.fill();
 for(let i=0;i<60;i++){const a=i/60*Math.PI*2;x.strokeStyle=`rgba(255,255,255,${.05+Math.random()*.08})`;x.beginPath();x.moveTo(64+Math.cos(a)*11,64+Math.sin(a)*11);x.lineTo(64+Math.cos(a)*28,64+Math.sin(a)*28);x.stroke();}
 x.fillStyle='#0a0808';x.beginPath();x.arc(64,64,10,0,7);x.fill();x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.arc(58,56,3.5,0,7);x.fill();x.restore();
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;IRIS.set(k,t);return t;}

let HAIRTX=null;
function hairTex(){if(HAIRTX)return HAIRTX;const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,256,256);
 for(let i=0;i<2600;i++){const xx=Math.random()*256,yy=Math.random()*256,v=Math.random()<.5?40:230;x.strokeStyle=`rgba(${v},${v},${v},${.08+Math.random()*.14})`;x.lineWidth=.7+Math.random();x.beginPath();x.moveTo(xx,yy);x.lineTo(xx+Math.random()*3-1.5,yy+6+Math.random()*10);x.stroke();}
 HAIRTX=new THREE.CanvasTexture(cv);HAIRTX.wrapS=HAIRTX.wrapT=THREE.RepeatWrapping;return HAIRTX;}

const MAP={hips:'hips',spine:'spine',chest:'chest',neck:'neck',head:'head'};
const LIMB={armL:'foreL',foreL:'handL',armR:'foreR',foreR:'handR',legL:'kneeL',kneeL:'footL',legR:'kneeR',kneeR:'footR'};
for(const s of['L','R'])for(const k of['sh','arm','fore','hand','leg','knee','foot'])MAP[k+s]=k+s;

export const humanHeight=(body='m')=>HUMAN[body].height;
export const humanBone=(body,name)=>HUMAN[body].bones.find(b=>b.n===name);
export const humanEye=(body,side='L')=>HUMAN[body].eyes[side];

export function makeHuman(o={}){const H=HUMAN[o.body??'m'],lod=o.lod??'hi';
 const bones=H.bones.map(d=>{const b=new THREE.Bone();b.name=d.n;return b;});
 H.bones.forEach((d,i)=>{const b=bones[i];if(d.p<0)b.position.set(...d.h);else{const ph=H.bones[d.p].h;b.position.set(d.h[0]-ph[0],d.h[1]-ph[1],d.h[2]-ph[2]);bones[d.p].add(b);}});
 const skinMat=clothMat(o);
 const geo=dress(decode(H[lod]),H,o);const mesh=new THREE.SkinnedMesh(geo,skinMat);mesh.castShadow=true;mesh.receiveShadow=lod==='hi';mesh.frustumCulled=false;
 const root=new THREE.Group();root.add(mesh);mesh.add(bones[0]);mesh.updateMatrixWorld(true);const skel=new THREE.Skeleton(bones);mesh.bind(skel);
 const b={};bones.forEach(x=>b[x.name]=x);const head=b.head,hh=H.bones.find(x=>x.n==='head').h;
 const parts=[];// head parts are children of the head bone, positioned from rest-space coordinates
 const onHead=(m,x,y,z)=>{m.position.set(x-hh[0],y-hh[1],z-hh[2]);head.add(m);parts.push(m);return m;};
 {const em=shaded(new THREE.MeshPhysicalMaterial({map:irisTex(o.iris??0x5a3a22),roughness:.12,clearcoat:1,clearcoatRoughness:.05}),o,'human-eye');
  for(const s of['L','R']){const e=H.eyes[s];const m=new THREE.Mesh(new THREE.SphereGeometry(e[3]*.98,20,14),em);m.rotation.y=-Math.PI/2;onHead(m,e[0],e[1],e[2]);}
  if(lod==='hi')for(const s of['L','R']){const lg=decode(H['lash'+s]).g.clone();lg.translate(-hh[0],-hh[1],-hh[2]);const m=new THREE.Mesh(lg,shaded(new THREE.MeshStandardMaterial({color:0x140c08,roughness:.8,side:THREE.DoubleSide}),o,'human-lash'));head.add(m);parts.push(m);}}
 if((o.hairStyle??'crop')!=='bald'){const t=hairTex();const hm=new THREE.SkinnedMesh(hairShell(decode(H[lod]),H,o),shaded(new THREE.MeshStandardMaterial({color:o.hair??0x3a2618,vertexColors:true,roughness:.5,map:t,bumpMap:t,bumpScale:1.5,alphaTest:.5}),o,'human-hair'));
  hm.castShadow=true;hm.frustumCulled=false;root.add(hm);hm.bind(skel,mesh.bindMatrix);parts.push(hm);}
 const rest={};bones.forEach(x=>rest[x.name]=x.position.clone());
 const H0=H.bones[0].h[1];
 return {root,mesh,bones,b,parts,o,height:H.height,hipY:H0,rest,
  // link(map): map is {boneName: rig pivot}. The pivots are moved onto this body's joints (so held gear meets the skinned
  // hands) and sync() then copies the pivots' rotations onto the bones every frame. The root pivot keeps its own height
  // offset unless fitRoot is set.
  link(map,o2={}){this.map=map;const byObj=new Map(Object.entries(map).map(([k,v])=>[v,k])),hd=n=>H.bones.find(x=>x.n===n).h;
   for(const[k,obj]of Object.entries(map)){let p=obj.parent,pk=null;while(p&&!(pk=byObj.get(p)))p=p.parent;const h=hd(k);
    if(pk){const ph=hd(pk);obj.position.set(h[0]-ph[0],h[1]-ph[1],h[2]-ph[2]);}else if(o2.fitRoot!==false)obj.position.set(h[0],h[1],h[2]);}
   // align: the rig's limb pivots hang straight down (-y) the way segment rigs and their IK are built, while this body's
   // limbs hang along their own rest directions (elbows a little back, knees a little out). A[k] turns bone k's rest
   // direction onto -y, so the skin follows the rig exactly: bone = A[parent]^-1 * pivot * A[k]. The child pivots are
   // re-placed straight below their parents at this body's segment lengths; lens tells the rig those lengths for its IK.
   if(o2.align){this.A={};this.lens={};const D=new THREE.Vector3(0,-1,0);
    for(const[k,c]of Object.entries(LIMB)){if(!map[k])continue;const a=hd(k),e=hd(c),d=new THREE.Vector3(e[0]-a[0],e[1]-a[1],e[2]-a[2]);this.lens[k]=d.length();this.A[k]=new THREE.Quaternion().setFromUnitVectors(d.normalize(),D);}
    this.Ai={};for(const k in this.A)this.Ai[k]=this.A[k].clone().invert();
    this.par={};for(const k of Object.keys(map)){let p=H.bones.find(x=>x.n===k).p;while(p>=0&&!map[H.bones[p].n])p=H.bones[p].p;if(p>=0)this.par[k]=H.bones[p].n;}
    for(const k of Object.keys(map)){const p=this.par[k];if(p&&this.A[p]){const h=hd(k),ph=hd(p);map[k].position.set(h[0]-ph[0],h[1]-ph[1],h[2]-ph[2]).applyQuaternion(this.A[p]);}}}
   // bones with no pivot of their own keep their rest rotation; a bone whose pivot also carries its child (a neck that
   // turns the head) passes the turn on through the chain naturally
   this.rootRest=map.hips?map.hips.position.clone():null;return this;},
  // the hips pivot may also move (a bob, a crouch, a ragdoll): its offset from where link put it moves the hips bone
  sync(){const m=this.map;if(!m)return;const A=this.A;for(const k in m){const bn=b[k];if(!bn)continue;bn.quaternion.copy(m[k].quaternion);if(A){const p=this.par[k];if(p&&A[p])bn.quaternion.premultiply(this.Ai[p]);if(A[k])bn.quaternion.multiply(A[k]);}}
   if(this.rootRest)b.hips.position.copy(rest.hips).add(m.hips.position).sub(this.rootRest);},
  // copy joint rotations from a segment rig that uses the arcade's standard joint names
  drive(j,hipsY0){for(const k in MAP){const src=j[k],bn=b[MAP[k]];if(src&&bn)bn.quaternion.copy(src.quaternion);}
   if(j.hips&&hipsY0!=null){const d=j.hips.position.y-hipsY0;b.hips.position.set(rest.hips.x+j.hips.position.x,rest.hips.y+d*(H0/hipsY0),rest.hips.z+j.hips.position.z);}},
  dispose(){geo.dispose();skinMat.dispose();for(const m of parts){m.geometry.dispose();m.material.dispose();}}};}

// bake a posed human into one static, vertex-coloured geometry (in `space`'s frame) for instanced crowds: the cloth
// layers are coloured per vertex (no crisp shader hems, fine at a distance) and the hair shell is kept where it is opaque
const _v=new THREE.Vector3(),_m=new THREE.Matrix4();
export function bakeHuman(hu,space){space.updateMatrixWorld(true);const inv=_m.clone().copy(space.matrixWorld).invert(),o=hu.o,pos=[],col=[],idx=[];
 const has=k=>o[k]!=null,cc=[o.pants??0x2e3440,o.shirt,o.boots,o.belt,o.gloves,o.vest??o.jacket].map(c=>c==null?null:C(c));
 const add=(m,colour)=>{const g=m.geometry,P=g.attributes.position,n=P.count,base=pos.length/3,toS=new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld);
  const H=g.attributes.hem,H2=g.attributes.hem2,CO=g.attributes.cOff,A=g.attributes.aoc,VC=g.attributes.color;
  for(let i=0;i<n;i++){_v.fromBufferAttribute(P,i);let c;
   if(H){const h=[H.getX(i),H.getY(i),H.getZ(i),H.getW(i)],h2=[H2.getX(i),H2.getY(i)];let k=0;c=new THREE.Color().fromBufferAttribute(VC,i);
    const lay=[[h[0]>0,0],[h[1]>0&&has('shirt'),1],[h2[1]>0&&cc[5],5],[h[2]>0&&has('boots'),2],[h[3]>0&&has('belt'),3],[h2[0]>0&&has('gloves'),4]];
    for(const[on,s]of lay)if(on){c.copy(cc[s]);k=1;}if(k)_v.addScaledVector(new THREE.Vector3().fromBufferAttribute(CO,i),1);c.multiplyScalar(k?.82+.18*A.getX(i):A.getX(i));}
   else{c=colour.clone().multiplyScalar(VC?VC.getX(i):1);}
   m.applyBoneTransform(i,_v);_v.applyMatrix4(toS);pos.push(_v.x,_v.y,_v.z);col.push(c.r,c.g,c.b);}
  const I=g.index.array,al=VC&&VC.itemSize===4?VC:null;for(let t=0;t<I.length;t+=3){if(al&&(al.getW(I[t])<.5||al.getW(I[t+1])<.5||al.getW(I[t+2])<.5))continue;idx.push(base+I[t],base+I[t+1],base+I[t+2]);}};
 add(hu.mesh);for(const p of hu.parts)if(p.isSkinnedMesh)add(p,C(o.hair??0x3a2618));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;}
