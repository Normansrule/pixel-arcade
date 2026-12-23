// PET BRAWL — builds the Blender-made chibi pets and foods (js/chars3d/pets.js, tools/blender/petkit.py) into three.js rigs
// and animates their rigid parts procedurally by role: idle bounce, hop, attack lunge, ability cast, hurt, faint, level-up,
// happy and eating. Vertex colours carry baked ambient occlusion × the palette colour of each vertex's slot; the glow slot is
// emissive. Eyes are big glossy chibi eyes with two catchlights and a lid that blinks, squints when happy and shuts on faint.
import * as THREE from '../vendor/three.module.min.js';
import {PET_GEO,PET_RIGS} from '../js/chars3d/pets.js';
export {PET_RIGS};
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const GEO=new Map();
function geo(name,pal,glowSlot=4){const key=name+'|'+pal.join(',');if(GEO.has(key))return GEO.get(key);
 const d=PET_GEO[name],n=d.n,q=new Int16Array(raw(d.p).buffer),Ab=raw(d.a),S=raw(d.s),I=new Uint16Array(raw(d.i).buffer),F=d.f?raw(d.f):null;
 const P=new Float32Array(n*3),C=new Float32Array(n*3),G=new Float32Array(n),Fu=new Float32Array(n),Gl=new Float32Array(n),cols=pal.map(c=>new THREE.Color(c));
 for(let i=0;i<n;i++){for(let k=0;k<3;k++)P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);
  const s=S[i],c=cols[s]||cols[0],ao=.3+.7*Math.pow(Ab[i]/255,.9),gl=s===glowSlot?1:0,a=gl?1:ao;
  C[i*3]=c.r*a;C[i*3+1]=c.g*a;C[i*3+2]=c.b*a;G[i]=gl;Fu[i]=F&&F[i]&&FURRY[s]?1:0;Gl[i]=s===3&&!(F&&F[i])?1:0;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
 g.setAttribute('aGlow',new THREE.BufferAttribute(G,1));g.setAttribute('aGloss',new THREE.BufferAttribute(Gl,1));g.setIndex(new THREE.BufferAttribute(I,1));g.computeVertexNormals();smoothNormals(g,I,n,3);g.computeBoundingSphere();
 g.userData.fur=Fu;GEO.set(key,g);return g;}
// Sculpted parts come from a voxel remesh, so their faces keep faint stair steps; averaging each normal with its
// neighbours a few times shades them as the smooth surfaces they are meant to be (the shape itself is untouched).
function smoothNormals(g,I,n,it){const N=g.attributes.normal.array;let A=new Float32Array(N);
 for(let k=0;k<it;k++){const B=new Float32Array(A);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
   for(let j=0;j<3;j++){const s=A[a+j]+A[b+j]+A[c+j];B[a+j]+=s;B[b+j]+=s;B[c+j]+=s;}}
  for(let i=0;i<n;i++){const x=B[i*3],y=B[i*3+1],z=B[i*3+2],l=Math.hypot(x,y,z)||1;B[i*3]=x/l;B[i*3+1]=y/l;B[i*3+2]=z/l;}A=B;}
 N.set(A);g.attributes.normal.needsUpdate=true;}
/* Fur: the furry skin of a part is drawn again as stacked shells pushed out along the normals; each shell keeps only the
   strands that reach its height, so the coat reads as soft fluff. Only fused organic masses carry fur, and only in the
   base, belly, accent, dark and extra palette slots (no fur on noses, horns, glows, blush or claws). */
const FURRY=[1,1,1,1,0,0,0,1],SHELLS=9,FGEO=new Map();
function furGeo(name,pal){const key=name+'|'+pal.join(',');if(FGEO.has(key))return FGEO.get(key);const b=geo(name,pal),F=b.userData.fur,I=b.index.array;
 const tri=[];for(let t=0;t<I.length;t+=3)if(F[I[t]]+F[I[t+1]]+F[I[t+2]]>=2)tri.push(I[t],I[t+1],I[t+2]);
 if(!tri.length){FGEO.set(key,null);return null;}
 const used=[...new Set(tri)],map=new Map(used.map((v,i)=>[v,i])),nv=used.length,P=b.attributes.position.array,N=b.attributes.normal.array,C=b.attributes.color.array;
 const tp=new Float32Array(nv*SHELLS*3),tn=new Float32Array(nv*SHELLS*3),tc=new Float32Array(nv*SHELLS*3),tl=new Float32Array(nv*SHELLS),ti=new Uint32Array(tri.length*SHELLS);
 for(let L=0;L<SHELLS;L++){const o=L*nv;for(let i=0;i<nv;i++){const v=used[i];for(let k=0;k<3;k++){tp[(o+i)*3+k]=P[v*3+k];tn[(o+i)*3+k]=N[v*3+k];tc[(o+i)*3+k]=C[v*3+k];}tl[o+i]=(L+1)/SHELLS*(F[v]?1:.25);}
  for(let t=0;t<tri.length;t++)ti[L*tri.length+t]=o+map.get(tri[t]);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(tp,3));g.setAttribute('normal',new THREE.BufferAttribute(tn,3));
 g.setAttribute('color',new THREE.BufferAttribute(tc,3));g.setAttribute('aLayer',new THREE.BufferAttribute(tl,1));g.setIndex(new THREE.BufferAttribute(ti,1));g.computeBoundingSphere();
 g.boundingSphere.radius+=.05;FGEO.set(key,g);return g;}
// the fur material shares the body material's uniforms, so hit flashes, level-up shimmer and fainting reach the coat too
function furMat(U,len,dens){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,envMapIntensity:.35});
 const FU={uFurLen:{value:len},uFurD:{value:dens}};m.userData.U=U;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,FU);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aLayer;uniform float uFurLen,uFurD;varying float vL;varying vec3 vFP;varying vec3 vWP;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvL=aLayer;vFP=position*uFurD;transformed+=objectNormal*aLayer*uFurLen;transformed.y-=aLayer*aLayer*uFurLen*.45;')
   .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform float uFlash,uGold,uT,uDis;uniform vec3 uFlashC,uRim;varying float vL;varying vec3 vFP;varying vec3 vWP;
float fh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}`)
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
// strands thinner than a couple of pixels only sparkle, so far away the coat turns into a soft, even fuzz
float lodK=smoothstep(.8,1.8,length(fwidth(vFP)));
{vec3 c=floor(vFP),f=fract(vFP)-.5;float h=fh(c),h2=fh(c+17.3);vec2 off=vec2(h2-.5,fh(c+41.1)-.5)*.5;
 float r=length(f.xz+off*(1.-vL))+length(f.y)*.25;float len=.45+.55*h;
 if(lodK<.5){if(vL>len||r>.62*(1.-vL/len))discard;}else if(vL>.25+.3*h)discard;}`)
   .replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( diffuse*mix(mix(.74,1.1,vL),1.,lodK), opacity );')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float fr=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=uRim*pow(fr,2.)*vL*1.2+uFlashC*uFlash;
 if(uGold>0.){float b=smoothstep(.0,.12,.12-abs(fract(vWP.y*1.4-uT*1.6)-.5));totalEmissiveRadiance+=vec3(1.,.8,.3)*uGold*(.35+b*1.6);}}`)
   .replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(uDis>0.){float n=fract(sin(dot(floor(gl_FragCoord.xy*.5),vec2(12.9898,78.233)))*43758.5453);if(n<uDis)discard;}');};
 m.customProgramCacheKey=()=>'pb-fur';return m;}

// one material per rig: hit flash, level-up shimmer, glow strength, a soft rim light and a dissolve for fainting
export function petMat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:o.r??.58,metalness:0,envMapIntensity:.55});
 const U={uFlash:{value:0},uFlashC:{value:new THREE.Color(1,1,1)},uGlow:{value:o.glow??0},uRim:{value:new THREE.Color(o.rim??0x6a5060)},uDis:{value:0},uGold:{value:0},uT:{value:0}};m.userData.U=U;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aGlow,aGloss;varying float vGlow,vGloss;varying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGlow=aGlow;vGloss=aGloss;')
   .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uFlash,uGlow,uDis,uGold,uT;uniform vec3 uFlashC,uRim;varying float vGlow,vGloss;varying vec3 vWP;')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.16,vGloss);')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float fr=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=uRim*pow(fr,2.4)+vColor.rgb*vGlow*uGlow+uFlashC*uFlash;
 if(uGold>0.){float b=smoothstep(.0,.12,.12-abs(fract(vWP.y*1.4-uT*1.6)-.5));totalEmissiveRadiance+=vec3(1.,.8,.3)*uGold*(.35+b*1.6)*(.4+fr);}}`)
   .replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(uDis>0.){float n=fract(sin(dot(floor(gl_FragCoord.xy*.5),vec2(12.9898,78.233)))*43758.5453);if(n<uDis)discard;}');};
 m.customProgramCacheKey=()=>'pb-pet';return m;}

/* ---------------- eyes ---------------- */
const EYE_T=new Map();
/* a glossy eye: a coloured iris with fibres and a dark limbal ring around a big pupil, a warm sheen and two catchlights.
   iris: the species colour (warm brown by default; amber for cats and foxes, green, blue or gold for others). */
function eyeTex(iris=0x6a4026){if(EYE_T.has(iris))return EYE_T.get(iris);const W=256,H=128,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 x.fillStyle='#f4efe6';x.fillRect(0,0,W,H);
 // +z of a three.js sphere sits at u=.25, v=.5
 const cx=W*.25,cy=H*.5,R=H*.4,col=new THREE.Color(iris),hex=k=>'#'+col.clone().multiplyScalar(k).getHexString();
 const g=x.createRadialGradient(cx,cy,R*.2,cx,cy,R);g.addColorStop(0,hex(1.25));g.addColorStop(.6,hex(1));g.addColorStop(.86,hex(.62));g.addColorStop(1,'#120c0c');
 x.fillStyle=g;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();
 x.strokeStyle='rgba(0,0,0,.22)';x.lineWidth=1.2;for(let k=0;k<64;k++){const a=k/64*Math.PI*2,r0=R*(.5+.05*Math.sin(k*7)),r1=R*(.82+.1*Math.sin(k*3));x.beginPath();x.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);x.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);x.stroke();}
 x.strokeStyle='rgba(255,240,210,.16)';for(let k=0;k<40;k++){const a=k/40*Math.PI*2+.07,r0=R*.55,r1=R*.75;x.beginPath();x.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);x.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);x.stroke();}
 const pg=x.createRadialGradient(cx,cy,0,cx,cy,R*.52);pg.addColorStop(0,'#030204');pg.addColorStop(.85,'#07050a');pg.addColorStop(1,'rgba(7,5,10,0)');x.fillStyle=pg;x.beginPath();x.arc(cx,cy,R*.52,0,7);x.fill();
 x.fillStyle='rgba(255,255,255,.96)';x.beginPath();x.ellipse(cx-R*.32,cy-R*.34,R*.24,R*.19,-.5,0,7);x.fill();x.beginPath();x.arc(cx+R*.3,cy+R*.32,R*.09,0,7);x.fill();
 x.fillStyle='rgba(255,255,255,.22)';x.beginPath();x.ellipse(cx+R*.05,cy+R*.6,R*.4,R*.12,0,0,7);x.fill();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;EYE_T.set(iris,t);return t;}
const EYE_G=new THREE.SphereGeometry(1,22,14),LID_G=new THREE.SphereGeometry(1.1,20,10,0,Math.PI*2,0,Math.PI*.5);
const EYE_M=new Map();
function makeEye(r,lidCol,iris){const g=new THREE.Group();iris=iris??0x6a4026;
 if(!EYE_M.has(iris))EYE_M.set(iris,new THREE.MeshStandardMaterial({map:eyeTex(iris),roughness:.05,metalness:0,emissive:0x141010,envMapIntensity:1.2}));
 const ball=new THREE.Mesh(EYE_G,EYE_M.get(iris));ball.scale.setScalar(r);g.add(ball);
 const lidP=new THREE.Group();g.add(lidP);const lid=new THREE.Mesh(LID_G,new THREE.MeshStandardMaterial({color:lidCol,roughness:.62}));lid.scale.setScalar(r);lidP.add(lid);lidP.visible=false;
 return{g,ball,lidP,lid,r};}

/* ---------------- rig ---------------- */
const ROLE_PH={legF:0,legB:Math.PI,leg:0,arm:Math.PI,legM:Math.PI*.5};
const ONE_SHOT={attack:.62,cast:.85,hit:.45,level:1.1,happy:1.2,eat:.8,spawn:.5};
export class PetRig{
 /** name: a key of PET_RIGS. o: {pal (override palette), scale, still (no animation: portraits)} */
 constructor(name,o={}){const R=PET_RIGS[name]||PET_RIGS.mouse;this.name=name;this.R=R;this.o=o;const pal=o.pal||R.pal;this.pal=pal;
  this.root=new THREE.Group();this.rig=new THREE.Group();this.root.add(this.rig);this.scale=o.scale??1;this.rig.scale.setScalar(this.scale);
  this.mat=petMat({glow:R.glow||0});this.nodes={};this.parts=[];this.meshes=[];
  for(const n of R.nodes){const g=new THREE.Group();g.position.fromArray(n.at);g.rotation.set(n.rot[0],n.rot[1],n.rot[2]);
   if(n.m)g.scale.x=-1;const mesh=new THREE.Mesh(geo(n.g,pal),this.mat);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);this.meshes.push(mesh);
   if(R.fur>0&&o.fur!==false){const fg=furGeo(n.g,pal);if(fg){if(!this.furM)this.furM=furMat(this.mat.userData.U,R.fur*.62,1/(R.fur*.17));const fm=new THREE.Mesh(fg,this.furM);fm.receiveShadow=true;g.add(fm);}}
   (n.p?this.nodes[n.p].g:this.rig).add(g);const s=n.m?-1:1;
   this.nodes[n.id]={g,mesh,role:n.r,s,rest:{p:g.position.clone(),r:g.rotation.clone(),sc:g.scale.clone()},id:n.id,i:this.parts.length};this.parts.push(this.nodes[n.id]);}
  this.eyes=[];for(const e of R.eyes){const host=this.nodes[e.n];if(!host)continue;const E=makeEye(e.r,pal[0],R.iris);E.g.position.fromArray(e.at);
   E.g.lookAt(E.g.position.clone().add(new THREE.Vector3().fromArray(e.d)));host.g.add(E.g);this.eyes.push(E);}
  this.h=R.h*this.scale;this.fly=(R.fly||0);this.t=Math.random()*10;this.phase=0;this.mode='idle';this.mt=0;this.mdur=0;this.blink=2+Math.random()*3;this.bl=0;
  this.speed=0;this.flash=0;this.flashC=new THREE.Color(1,1,1);this.wob=0;this.fade=1;this.gold=0;this.excite=0;}
 /** one-shots: attack | cast | hit | level | happy | eat | spawn; holds: faint, sleep */
 play(mode,dur){this.mode=mode;this.mt=0;this.mdur=dur??ONE_SHOT[mode]??1;if(mode==='hit'){this.flash=1;this.flashC.set(0xffffff);this.wob=1;}
  if(mode==='level'){this.gold=1;}if(mode==='cast'){this.flash=.55;this.flashC.set(0xfff0b0);}}
 set(mode){if(this.mode!==mode){this.mode=mode;this.mt=0;}}
 get busy(){return ONE_SHOT[this.mode]!=null&&this.mt<this.mdur;}
 update(dt){const U=this.mat.userData.U;
  if(this.o.still){U.uFlash.value=0;return;}
  this.t+=dt;this.mt+=dt;const t=this.t,m=this.mode,k=this.mdur?Math.min(1,this.mt/this.mdur):0,h=this.R.h;
  if(ONE_SHOT[m]!=null&&this.mt>=this.mdur)this.mode='idle';
  this.phase+=dt*(9*this.speed);const walk=Math.min(1,this.speed);
  this.flash=Math.max(0,this.flash-dt*3.2);this.wob=Math.max(0,this.wob-dt*1.8);this.gold=Math.max(0,this.gold-dt*.55);
  U.uFlash.value=this.flash*.85;U.uFlashC.value.copy(this.flashC);U.uDis.value=1-this.fade;U.uGold.value=this.gold;U.uT.value=t;
  // body offsets (rig space): an idle bounce that squashes on the ground like a soft toy
  let by=0,bz=0,bx=0,pitch=0,roll=0,yaw=0,sq=0,jaw=0,headP=0,headR=0,headY=Math.sin(t*.7)*.18*(1-walk),armUp=0,lid=0,squint=0,earF=0,tailX=0;
  const bounce=Math.sin(t*3.1);sq=bounce*.035;by+=Math.max(0,bounce)*.012*h;
  if(this.fly)by+=this.fly*h+Math.sin(t*2.2)*.05*h;
  if(walk>0){const hop=Math.abs(Math.sin(this.phase));by+=hop*.16*h*walk;sq+=(hop-.5)*.08*walk;pitch+=-.08*walk;}
  if(m==='attack'){const wind=k<.3?k/.3:0,hk=k>=.3?Math.sin(Math.min(1,(k-.3)/.45)*Math.PI):0;bz=-wind*.16*h+hk*.42*h;pitch=wind*-.28+hk*.38;jaw=Math.max(wind,hk);headP=hk*.3;sq=-wind*.12+hk*.16;armUp=Math.max(wind,hk);by+=hk*.08*h;earF=-wind;tailX=wind;}
  else if(m==='cast'){const up=Math.sin(k*Math.PI);by+=up*.28*h;yaw=k*Math.PI*2*(k<.75?1:1);sq=up*.1;armUp=1.3*up;squint=up;earF=up;tailX=up;}
  else if(m==='hit'){const e=Math.sin(k*Math.PI);bz=-e*.18*h;pitch=-e*.35;roll=Math.sin(k*28)*.14*(1-k);sq=-e*.16;lid=.7*e;earF=-e;}
  else if(m==='faint'){const e=Math.min(1,k*1.6);roll=e*1.45;by=-e*.1*h-(this.fly*h)*e;bz=-e*.06*h;lid=1;jaw=e*.4;earF=-e;}
  else if(m==='level'){const hop=Math.sin(Math.min(1,k*1.25)*Math.PI);by+=hop*.55*h;yaw=sm(.1,.8,k)*Math.PI*2;sq=(k<.12?-(k/.12)*.2:k>.85?-(1-(1-k)/.15)*.15:hop*.12);armUp=1.4*hop;squint=1;jaw=.7;earF=1;}
  else if(m==='happy'){const hop=Math.abs(Math.sin(k*Math.PI*3))*(1-k*.3);by+=hop*.22*h;squint=1;jaw=.6;armUp=1;sq=hop*.08;headR=Math.sin(t*9)*.15;earF=1;}
  else if(m==='eat'){const n=Math.abs(Math.sin(k*Math.PI*4));headP=n*.35;jaw=n;squint=1;sq=n*.05;}
  else if(m==='spawn'){const e=1-k;sq=Math.sin(k*Math.PI*2)*.25*e;}
  else if(m==='sleep'){by-=.04*h;pitch=.1;lid=1;sq=Math.sin(t*1.3)*.06;}
  if(this.excite>0){this.excite=Math.max(0,this.excite-dt);}
  const body=this.parts[0];if(body){const g=body.g,r=body.rest;g.position.set(r.p.x+bx,r.p.y+by,r.p.z+bz);g.rotation.set(r.r.x+pitch,r.r.y+yaw,r.r.z+roll);
   const w=1+this.wob*Math.sin(t*30)*.06;g.scale.set(r.sc.x*(1-sq*.55)*w,r.sc.y*(1+sq)/w,r.sc.z*(1-sq*.55)*w);}
  for(const P of this.parts){if(P===body)continue;const g=P.g,r=P.rest,s=P.s;let rx=0,ry=0,rz=0;
   switch(P.role){
    case'head':rx=headP+Math.sin(t*1.5)*.04-(m==='idle'?Math.max(0,Math.sin(t*3.1))*.03:0);ry=headY;rz=headR+Math.sin(t*.9)*.05;if(m==='faint')rx=.45;break;
    case'jaw':rx=jaw*.5;break;
    case'ear':rz=s*(Math.sin(t*2.3+s)*.06+earF*-.35+this.wob*Math.sin(t*26)*.25);rx=Math.sin(t*1.7)*.05-earF*.15;
     if(this.blink<.25&&m==='idle')rz+=s*.12;break;
    case'legF':case'legB':case'leg':case'legM':{const ph=(ROLE_PH[P.role]||0)+(s<0?Math.PI:0);rx=Math.sin(this.phase+ph)*.7*walk;
     if(m==='faint')rz=s*.5;if(m==='happy'||m==='level')rx=Math.sin(t*16+ph)*.35;if(m==='attack')rx+=(P.role==='legB'?.4:-.5)*Math.sin(k*Math.PI);break;}
    case'arm':{const ph=ROLE_PH.arm+(s<0?Math.PI:0);rx=Math.sin(this.phase+ph)*.55*walk-armUp*1.2;rz=s*(-.1-.35*armUp);if(m==='happy')rx+=Math.sin(t*14+s)*.3;break;}
    case'wing':{const fl=this.fly?Math.sin(t*(this.fly>.25?14:3)):0;let a=fl*(this.fly>.25?.55:.3)+Math.sin(t*2)*.08;
     if(m==='attack'||m==='cast'||m==='level')a+=Math.sin(k*Math.PI*4)*.9;if(m==='happy')a+=Math.sin(t*22)*.6;if(m==='hit')a+=.5;if(m==='faint')a=-.5;rz=s*a;break;}
    case'fin':rz=s*(Math.sin(t*3.4)*.22+(m==='happy'||m==='cast'?Math.sin(t*18)*.5:0));rx=Math.sin(t*1.7)*.1;break;
    case'tail':ry=Math.sin(t*(m==='happy'||m==='level'?16:2.6))*(m==='happy'||m==='level'?.55:.25)+Math.sin(this.phase)*.2*walk;rx=Math.sin(t*1.6)*.1-tailX*.4;if(m==='hit')ry+=Math.sin(k*22)*.5;if(m==='faint')rx=.4;break;
    case'crest':case'antenna':case'shell':{const w=P.role==='shell'?.25:1;rz=s*(Math.sin(t*3+P.i)*.08+this.wob*Math.sin(t*25)*.3)*w;rx=(Math.sin(t*2.3+P.i)*.07-walk*.1+earF*-.2)*w;break;}
    case'tendril':rx=Math.sin(t*2.2+P.i*1.7)*.3+(m==='attack'?Math.sin(k*Math.PI)*-.8:0);rz=Math.cos(t*1.6+P.i)*.18;break;
    case'stalk':rz=s*Math.sin(t*2.4+P.i)*.15;if(m==='hit'||m==='faint')rx=-.5;break;
    case'claw':rx=Math.sin(t*1.5)*.06;if(m==='attack'){rx=-Math.sin(k*Math.PI)*1.0;ry=s*Math.sin(k*Math.PI*4)*.3;}if(m==='happy'||m==='level')rx=-.7+Math.sin(t*16)*.35;break;
    case'sting':rx=Math.sin(t*2)*.08+(m==='attack'?Math.sin(k*Math.PI)*.9:0);break;}
   g.rotation.set(r.r.x+rx,r.r.y+ry*s,r.r.z+rz);}
  // eyes: blink, look about, squint when happy, shut on faint
  this.blink-=dt;if(this.blink<0){this.bl=.15;this.blink=1.8+Math.random()*3.5;}this.bl=Math.max(0,this.bl-dt);
  const bk=this.bl>0?Math.sin((1-this.bl/.15)*Math.PI):0,cl=Math.max(lid,bk,squint*.55);
  for(const E of this.eyes){E.lidP.rotation.x=-1.6+cl*3.0;E.lidP.visible=cl>.02;E.g.scale.y=squint?1-.25*squint:1;E.ball.rotation.y=Math.sin(t*.8)*.22*(1-walk);E.ball.rotation.x=Math.sin(t*.5)*.08;}}
 setFade(f){this.fade=f;}
 dispose(){this.mat.dispose();if(this.furM)this.furM.dispose();for(const E of this.eyes){E.lid.material.dispose();}}
}
function sm(a,b,x){const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);}
