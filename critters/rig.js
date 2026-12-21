// HARBOR PALS — builds the Blender-made pals, trainers and the Shellcap (js/chars3d/pals.js, tools/blender/palkit.py) into
// three.js rigs and animates their rigid parts procedurally by role: idle, walk, attack, hit, faint, happy, sleep, throw,
// cheer. Vertex colours carry baked ambient occlusion × the palette colour of each vertex's slot; the glow slot is emissive.
// Eyes are big glossy spheres with a painted iris, catchlights and a lid that blinks, squints when happy and closes on faint.
import * as THREE from '../vendor/three.module.min.js';
import {PAL_GEO,PAL_RIGS} from '../js/chars3d/pals.js';
export {PAL_RIGS};
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const GEO=new Map();
function geo(name,pal,glowSlot=4){const key=name+'|'+pal.join(',');if(GEO.has(key))return GEO.get(key);
 const d=PAL_GEO[name],n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),S=raw(d.s),I=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3),C=new Float32Array(n*3),G=new Float32Array(n),cols=pal.map(c=>new THREE.Color(c));
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
  const s=S[i],c=cols[s]||cols[0],ao=.34+.66*Math.pow(A[i]/255,.85),gl=s===glowSlot?1:0,a=gl?1:ao;
  C[i*3]=c.r*a;C[i*3+1]=c.g*a;C[i*3+2]=c.b*a;G[i]=gl;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));
 g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aGlow',new THREE.BufferAttribute(G,1));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();GEO.set(key,g);return g;}

// one material per rig: hit flash, capture light, glow strength and a soft rim light
export function palMat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:o.r??.62,metalness:0});
 const U={uFlash:{value:0},uFlashC:{value:new THREE.Color(1,1,1)},uGlow:{value:o.glow??0},uRim:{value:new THREE.Color(o.rim??0x3a3046)},uDis:{value:0}};m.userData.U=U;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aGlow;varying float vGlow;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGlow=aGlow;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uFlash,uGlow,uDis;uniform vec3 uFlashC,uRim;varying float vGlow;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=uRim*pow(fr,2.2)+vColor.rgb*vGlow*uGlow+uFlashC*uFlash;}')
   .replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(uDis>0.){float n=fract(sin(dot(floor(gl_FragCoord.xy*.5),vec2(12.9898,78.233)))*43758.5453);if(n<uDis)discard;}');};
 m.customProgramCacheKey=()=>'hp-pal';return m;}

/* ---------------- eyes ---------------- */
const IRIS=new Map();
function irisTex(col){if(IRIS.has(col))return IRIS.get(col);const W=256,H=128,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 x.fillStyle='#fbfbf6';x.fillRect(0,0,W,H);
 // +z of a three.js sphere sits at u=.25, v=.5; equal angles are equal pixels on a 2:1 canvas
 const cx=W*.25,cy=H*.5,R=H*.3;const ic=new THREE.Color(col),hex=a=>`rgb(${ic.r*255*a|0},${ic.g*255*a|0},${ic.b*255*a|0})`;
 const g=x.createRadialGradient(cx,cy-R*.2,R*.1,cx,cy,R);g.addColorStop(0,hex(1.5));g.addColorStop(.7,hex(1));g.addColorStop(1,hex(.45));x.fillStyle=g;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();
 x.fillStyle='#0b0b12';x.beginPath();x.arc(cx,cy+R*.04,R*.56,0,7);x.fill();
 x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.ellipse(cx-R*.32,cy-R*.38,R*.26,R*.2,-.5,0,7);x.fill();x.beginPath();x.arc(cx+R*.3,cy+R*.32,R*.11,0,7);x.fill();
 x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=2;x.beginPath();x.arc(cx,cy,R,0,7);x.stroke();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;IRIS.set(col,t);return t;}
const EYE_G=new THREE.SphereGeometry(1,22,14),LID_G=new THREE.SphereGeometry(1.08,20,10,0,Math.PI*2,0,Math.PI*.5);
function makeEye(r,col,lidCol){const g=new THREE.Group();
 const ball=new THREE.Mesh(EYE_G,new THREE.MeshStandardMaterial({map:irisTex(col),roughness:.08,metalness:0,emissive:0x101010}));ball.scale.setScalar(r);g.add(ball);
 const lidP=new THREE.Group();g.add(lidP);const lid=new THREE.Mesh(LID_G,new THREE.MeshStandardMaterial({color:lidCol,roughness:.6}));lid.scale.setScalar(r);lidP.add(lid);
 // the lid is a cap over the top; rotating it about x slides it down over the eye
 return{g,ball,lidP,lid,r};}

/* ---------------- rig ---------------- */
const ROLE_PH={legF:0,legB:Math.PI,leg:0,arm:Math.PI};
export class PalRig{
 /** name: a key of PAL_RIGS. o: {pal (override palette), eye (iris colour), scale, cap:false, lidCol} */
 constructor(name,o={}){const R=PAL_RIGS[name];this.name=name;this.R=R;this.o=o;const pal=o.pal||R.pal;this.pal=pal;
  this.root=new THREE.Group();this.rig=new THREE.Group();this.root.add(this.rig);this.scale=o.scale??1;this.rig.scale.setScalar(this.scale);
  this.mat=palMat({glow:R.glow||0});this.nodes={};this.parts=[];
  for(const n of R.nodes){if(n.r==='cap'&&o.cap===false)continue;const g=new THREE.Group();g.position.fromArray(n.at);g.rotation.set(n.rot[0],n.rot[1],n.rot[2]);
   if(n.m)g.scale.x=-1;const mesh=new THREE.Mesh(geo(n.g,pal,R.glow?4:-1),this.mat);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);
   (n.p?this.nodes[n.p].g:this.rig).add(g);const s=n.m?-1:1;
   this.nodes[n.id]={g,mesh,role:n.r,s,rest:{p:g.position.clone(),r:g.rotation.clone(),sc:g.scale.clone()},id:n.id,i:this.parts.length};this.parts.push(this.nodes[n.id]);}
  this.eyes=[];for(const e of R.eyes){const host=this.nodes[e.n];if(!host)continue;const E=makeEye(e.r,o.eye??0x3a2618,o.lidCol??pal[0]);E.g.position.fromArray(e.at);
   E.g.lookAt(E.g.position.clone().add(new THREE.Vector3().fromArray(e.d)));host.g.add(E.g);E.base=E.g.quaternion.clone();this.eyes.push(E);}
  this.h=R.h*this.scale;this.fly=(R.fly||0)*this.scale;this.t=Math.random()*10;this.phase=0;this.mode='idle';this.mt=0;this.blink=2+Math.random()*3;this.bl=0;
  this.look=0;this.speed=0;this.flash=0;this.flashC=new THREE.Color(1,1,1);this.wob=0;this.lidOpen=0;this.fade=1;this.throwT=-1;}
 /** play a one-shot: attack | hit | faint | happy | throw | cheer | cast (special attack) | recall. faint/sleep hold. */
 play(mode,dur){this.mode=mode;this.mt=0;this.mdur=dur??({attack:.75,cast:.9,hit:.5,happy:1.3,throw:.7,cheer:1.4,faint:1.1,recall:.5}[mode]||1);if(mode==='hit'){this.flash=1;this.flashC.set(0xffffff);this.wob=1;}}
 set(mode){if(this.mode!==mode){this.mode=mode;this.mt=0;}}
 get busy(){return['attack','cast','hit','happy','throw','cheer'].includes(this.mode)&&this.mt<this.mdur;}
 update(dt){if(this.o.still){for(const P of this.parts)if(P.role==='lid')P.g.rotation.x=P.rest.r.x-this.lidOpen*1.9;const U=this.mat.userData.U;this.flash=Math.max(0,this.flash-dt*2);U.uFlash.value=this.flash;U.uFlashC.value.copy(this.flashC);U.uDis.value=1-this.fade;return;}
  this.t+=dt;this.mt+=dt;const t=this.t,m=this.mode,k=this.mdur?Math.min(1,this.mt/this.mdur):0,h=this.R.h;
  if(['attack','cast','hit','happy','throw','cheer','recall'].includes(m)&&this.mt>=this.mdur)this.mode='idle';
  this.phase+=dt*(2+this.speed*3.2)*(this.speed>.05?1:0);const walk=Math.min(1,this.speed*.9);
  this.flash=Math.max(0,this.flash-dt*3.2);this.wob=Math.max(0,this.wob-dt*1.6);
  const U=this.mat.userData.U;U.uFlash.value=this.flash*.9;U.uFlashC.value.copy(this.flashC);U.uDis.value=1-this.fade;
  // body offsets (rig space)
  let by=0,bz=0,bx=0,pitch=0,roll=0,yaw=0,sq=0,jaw=0,headP=0,headY=Math.sin(t*.6)*.22*(1-walk),armUp=0,lid=0,squint=0;
  if(this.R.fly)by+=this.R.fly+Math.sin(t*2)*.05*h;
  by+=Math.abs(Math.sin(this.phase))*.07*h*walk;roll+=Math.sin(this.phase)*.05*walk;
  sq=Math.sin(t*2.2)*.025;
  if(m==='attack'||m==='cast'){const wind=k<.35?k/.35:0,hitk=k>=.35?Math.sin(Math.min(1,(k-.35)/.4)*Math.PI):0;bz=-wind*.12*h+(m==='attack'?hitk*.55*h:hitk*.12*h);pitch=wind*-.2+hitk*.25;jaw=Math.max(wind,hitk);headP=hitk*.25;sq=-wind*.08+hitk*.1;armUp=Math.max(wind,hitk);by+=m==='cast'?hitk*.12*h:0;}
  else if(m==='hit'){const e=Math.sin(k*Math.PI);bz=-e*.25*h;pitch=-e*.3;roll=Math.sin(k*30)*.12*(1-k);sq=e*-.06;lid=.5*e;}
  else if(m==='faint'){const e=Math.min(1,k*1.4);roll=e*1.35;by=-e*.12*h-(this.R.fly||0)*e;bz=-e*.1*h;lid=e;jaw=e*.5;}
  else if(m==='happy'){const hop=Math.abs(Math.sin(k*Math.PI*3))*(1-k*.3);by+=hop*.22*h;yaw=k<.66?0:(k-.66)/.34*Math.PI*2;squint=1;jaw=.6;armUp=1;sq=hop*.06;}
  else if(m==='cheer'){const hop=Math.abs(Math.sin(k*Math.PI*2));by+=hop*.12*h;armUp=1.3;squint=1;}
  else if(m==='sleep'){by-=.05*h;pitch=.15;lid=1;sq=Math.sin(t*1.2)*.05;}
  else if(m==='recall'){sq=-k*.5;}
  const body=this.parts[0];if(body){const g=body.g,r=body.rest;g.position.set(r.p.x+bx,r.p.y+by,r.p.z+bz);g.rotation.set(r.r.x+pitch,r.r.y+yaw,r.r.z+roll);
   g.scale.set(r.sc.x*(1-sq*.5),r.sc.y*(1+sq),r.sc.z*(1-sq*.5));}
  for(const P of this.parts){if(P===body)continue;const g=P.g,r=P.rest,s=P.s;let rx=0,ry=0,rz=0;
   switch(P.role){
    case'head':rx=headP+Math.sin(t*1.3)*.03;ry=headY*.6;if(m==='happy')rz=Math.sin(t*8)*.15;if(m==='faint')rx=.5;break;
    case'jaw':rx=jaw*.55;break;
    case'legF':case'legB':case'leg':{const ph=(ROLE_PH[P.role]||0)+(s<0?Math.PI:0);rx=Math.sin(this.phase+ph)*.65*walk;if(m==='faint')rz=s*.6;if(m==='happy')rx=Math.sin(t*14+ph)*.3;break;}
    case'arm':{const ph=ROLE_PH.arm+(s<0?Math.PI:0);rx=Math.sin(this.phase+ph)*.55*walk;rz=s*-.12;
     if(armUp){rx=-armUp*(this.R.nodes.length>6?1.1:.9)-(m==='cheer'?.9:0);rz=s*-.3*armUp;}
     if(m==='throw'&&s>0){const a=k<.4?k/.4:1;rx=k<.4?a*.9:.9-((k-.4)/.6)*3.6;if(k>.75)rx=-2.2+(k-.75)*4;}
     if(m==='cheer')rx+=Math.sin(t*12+s)*.25;break;}
    case'wing':{const fl=this.R.fly?Math.sin(t*(this.R.fly>.5?3:9))*(this.R.fly>.5?.35:.5):0;let a=fl+Math.sin(t*2)*.05;
     if(m==='attack'||m==='cast')a+=Math.sin(k*Math.PI*3)*.8;if(m==='happy')a+=Math.sin(t*20)*.7;if(m==='faint')a=-.6;rz=s*a;break;}
    case'fin':rz=s*(Math.sin(t*3)*.2+(m==='happy'?Math.sin(t*18)*.6:0)+walk*Math.sin(this.phase*2)*.3);rx=Math.sin(t*1.7)*.1;break;
    case'tail':ry=Math.sin(t*(m==='happy'?14:2.2))*(m==='happy'?.5:.22)+Math.sin(this.phase)*.2*walk;rx=Math.sin(t*1.4)*.08;if(m==='hit')ry+=Math.sin(k*20)*.4;break;
    case'crest':case'antenna':case'shell':case'cap':case'bag':{const w=(P.role==='shell'||P.role==='cap'||P.role==='bag')?.25:1;rz=s*(Math.sin(t*3+P.i)*.06+this.wob*Math.sin(t*25)*.3)*w;rx=(Math.sin(t*2.3+P.i)*.05-walk*.08)*w;break;}
    case'tendril':rx=Math.sin(t*2+P.i*1.7)*.25;rz=Math.cos(t*1.6+P.i)*.15;break;
    case'stalk':rz=s*Math.sin(t*2.4+P.i)*.15;if(m==='hit'||m==='faint')rx=-.4;break;
    case'claw':rx=Math.sin(t*1.5)*.05;if(m==='attack'){rx=-Math.sin(k*Math.PI)*.9;ry=s*Math.sin(k*Math.PI*4)*.25;}if(m==='happy')rx=-.6+Math.sin(t*16)*.3;break;
    case'lid':rx=-this.lidOpen*1.9;break;}
   g.rotation.set(r.r.x+rx,r.r.y+ry*s,r.r.z+rz);}
  // eyes: blink, look, squint, close
  this.blink-=dt;if(this.blink<0){this.bl=.16;this.blink=2+Math.random()*4;}this.bl=Math.max(0,this.bl-dt);
  const bk=this.bl>0?Math.sin((1-this.bl/.16)*Math.PI):0,cl=Math.max(lid,bk,squint*.55);
  for(const E of this.eyes){E.lidP.rotation.x=-1.6+cl*3.05;E.lidP.visible=cl>.02;E.g.scale.y=squint?.7:1;E.ball.rotation.y=Math.sin(t*.8)*.25*(1-walk)+this.look;E.ball.rotation.x=Math.sin(t*.5)*.08;}}
 setFade(f){this.fade=f;}
 dispose(){this.mat.dispose();for(const E of this.eyes){E.ball.material.dispose();E.lid.material.dispose();}}
}
