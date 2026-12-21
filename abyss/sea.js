// ABYSS DIVER — rigs for the Blender sea creatures (js/chars3d/sea.js, built by tools/blender/seakit.py).
// Every rig faces +x with up +y, is made of rigid parts hung on pivots at the joints, and has update(dt,speed,o)
// that runs its swim cycle: a travelling body wave for the shark and the anglerfish, wing beats for the manta,
// flipper strokes for the turtle and curling arms for the octopus. Vertex colours carry the baked ambient
// occlusion and a blend between a base and a secondary colour; materials go through the water lighting model.
import * as THREE from '../vendor/three.module.min.js';
import {SEA} from '../js/chars3d/sea.js';
import {wmat} from './water.js';

const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const CACHE=new Map();
/* decode a part; mirror=true flips it to the other side (z -> -z, winding reversed) */
export function seaGeo(name,base,second,mirror=false){const key=name+base+second+mirror;if(CACHE.has(key))return CACHE.get(key);
 const d=SEA[name],n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),M=raw(d.m),I0=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3),C=new Float32Array(n*3),c0=new THREE.Color(base),c1=new THREE.Color(second);
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
  if(mirror){P[i*3+2]*=-1;NN[i*3+2]*=-1;}
  const ao=.35+.65*Math.pow(A[i]/255,.9),m=M[i]/255,mot=1+.1*Math.sin(P[i*3]*9.1+P[i*3+2]*4.3)*Math.sin(P[i*3+1]*8.3-P[i*3]*3.1);
  C[i*3]=(c0.r+(c1.r-c0.r)*m)*ao*mot;C[i*3+1]=(c0.g+(c1.g-c0.g)*m)*ao*mot;C[i*3+2]=(c0.b+(c1.b-c0.b)*m)*ao*mot;}
 let I=I0;if(mirror){I=new Uint16Array(I0.length);for(let i=0;i<I0.length;i+=3){I[i]=I0[i];I[i+1]=I0[i+2];I[i+2]=I0[i+1];}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));
 g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();CACHE.set(key,g);return g;}

const MATS={};
function mat(key,o={}){if(MATS[key])return MATS[key];const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:o.r??.5,metalness:o.metal??.05,emissive:o.emis?0xffffff:0});
 return MATS[key]=wmat(m,{caus:.8,rim:o.rim??.35,key:'sea'+key,emis:o.emis||''});}
const piv=(parent,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
const part=(p,name,a,b,m,mirror)=>{const mesh=new THREE.Mesh(seaGeo(name,a,b,mirror),m);mesh.castShadow=true;p.add(mesh);return mesh;};
const eyeMat=new THREE.MeshStandardMaterial({color:0x050505,roughness:.1,metalness:.3});

/* ---------- reef shark (the SCYTHEFIN): body wave from head to fluke, a jaw that opens to bite ---------- */
export function makeShark(o={}){const root=new THREE.Group(),rig=piv(root,0,0,0);rig.scale.setScalar(o.scale||1);
 const m=mat('shark',{r:.42,rim:.4}),top=o.top||0x4f6474,bel=o.belly||0xe8eef0;
 const body=piv(rig,0,0,0);part(body,'sharkBody',top,bel,m);
 const head=piv(body,.36,0,0);part(head,'sharkHead',top,bel,m);const jaw=piv(head,.3,-.13,0);part(jaw,'sharkJaw',top,0xf4f0e8,m);
 const tail=piv(body,-.55,0,0);part(tail,'sharkTail',top,bel,m);const fluke=piv(tail,-.72,.04,0);part(fluke,'sharkFluke',top,bel,m);
 const finL=piv(body,.12,-.12,-.22),finR=piv(body,.12,-.12,.22);part(finL,'sharkFin',top,bel,m);part(finR,'sharkFin',top,bel,m,true);
 const st={ph:Math.random()*9,open:0,turn:0};
 return{root,rig,jaw,st,len:3.1*(o.scale||1),
  update(dt,speed,u={}){const sp=Math.max(.2,speed);st.ph+=dt*(2.2+sp*1.1);const a=.16+Math.min(.22,sp*.025),p=st.ph,tu=u.turn||0;st.turn+=(tu-st.turn)*Math.min(1,dt*3);
   body.rotation.y=Math.sin(p)*a*.25+st.turn*.15;head.rotation.y=-Math.sin(p+.3)*a*.45+st.turn*.25;tail.rotation.y=Math.sin(p-1.1)*a*.9-st.turn*.3;fluke.rotation.y=Math.sin(p-2.1)*a*1.5-st.turn*.2;
   st.open+=((u.open||0)-st.open)*Math.min(1,dt*10);jaw.rotation.z=-st.open*.55;head.rotation.z=st.open*.12;
   finL.rotation.x=-.1+Math.sin(p*.5)*.06;finR.rotation.x=.1-Math.sin(p*.5)*.06;finL.rotation.z=finR.rotation.z=-.05-(u.pitch||0)*.4;}};}

/* ---------- manta ray (the DRIFTWING): slow wing beats with a lagging tip, whip tail ---------- */
export function makeManta(o={}){const root=new THREE.Group(),rig=piv(root,0,0,0);rig.scale.setScalar(o.scale||1);
 const m=mat('manta',{r:.55,rim:.45}),top=o.top||0x22303e,bel=o.belly||0xe6ecf0;
 const body=piv(rig,0,0,0);part(body,'mantaBody',top,bel,m);
 const wL=piv(body,0,0,-.28),wR=piv(body,0,0,.28);part(wL,'mantaWing',top,bel,m);part(wR,'mantaWing',top,bel,m,true);
 const tail=piv(body,-.68,0,0);part(tail,'mantaTail',top,top,m);
 const st={ph:Math.random()*9};
 return{root,rig,st,len:2*(o.scale||1),
  update(dt,speed,u={}){st.ph+=dt*(.9+speed*.12);const p=st.ph,f=Math.sin(p)*.55+Math.sin(p*2-.6)*.08;
   wL.rotation.x=f;wR.rotation.x=-f;body.position.y=-Math.sin(p)*.12;body.rotation.z=Math.cos(p)*.04+(u.pitch||0)*.3;body.rotation.x=(u.bank||0)*.5;
   tail.rotation.y=Math.sin(p*.7)*.25;tail.rotation.z=Math.cos(p*.9)*.12;}};}

/* ---------- sea turtle (the SHELLBACK): front flippers row like wings, rear flippers steer ---------- */
export function makeTurtle(o={}){const root=new THREE.Group(),rig=piv(root,0,0,0);rig.scale.setScalar(o.scale||1);
 const m=mat('turtle',{r:.6,rim:.3}),shell=o.shell||0x5a4a2e,cream=0xe8d8a8,skin=o.skin||0x5f6a4a;
 const body=piv(rig,0,0,0);part(body,'turtleShell',shell,cream,m);
 const neck=piv(body,.52,-.02,0);part(neck,'turtleHead',skin,0xe0d6a8,m);
 const eM=new THREE.Mesh(new THREE.SphereGeometry(.024,8,6),eyeMat);for(const s of[-1,1]){const e=eM.clone();e.position.set(.31,.045,s*.087);neck.add(e);}
 const fL=piv(body,.28,-.03,-.38),fR=piv(body,.28,-.03,.38),rL=piv(body,-.45,-.04,-.28),rR=piv(body,-.45,-.04,.28);
 part(fL,'turtleFlipper',skin,0xc8c098,m);part(fR,'turtleFlipper',skin,0xc8c098,m,true);part(rL,'turtleRear',skin,skin,m);part(rR,'turtleRear',skin,skin,m,true);
 const st={ph:Math.random()*9,look:0};
 return{root,rig,neck,st,len:1.5*(o.scale||1),
  update(dt,speed,u={}){st.ph+=dt*(1.1+speed*.5);const p=st.ph,s=Math.sin(p),c=Math.cos(p);
   fL.rotation.set(s*.7,-.25+c*.35,0);fR.rotation.set(-s*.7,.25-c*.35,0);rL.rotation.set(Math.sin(p+1)*.25,.3,0);rR.rotation.set(-Math.sin(p+1)*.25,-.3,0);
   st.look+=((u.look||0)-st.look)*Math.min(1,dt*2);neck.rotation.y=st.look*.6+Math.sin(p*.4)*.08;neck.rotation.z=-c*.05;body.position.y=-c*.03;}};}

/* ---------- octopus (the INKWEAVER): eight three-segment arms that ripple, bunch up and trail when it jets ---------- */
export function makeOctopus(o={}){const root=new THREE.Group(),rig=piv(root,0,0,0);rig.scale.setScalar(o.scale||1.3);
 const m=mat('octo',{r:.45,rim:.5}),base=o.col||0xb0442e,suck=0xf0d8c0;
 const body=piv(rig,0,0,0);part(body,'octoMantle',base,0xf4e8d8,m);
 for(const z of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),eyeMat);e.scale.set(.6,1.3,1);e.position.set(.224,.29,z*.236);body.add(e);}
 const arms=[];for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2;const r=piv(body,Math.cos(a)*.18,-.05,Math.sin(a)*.18);r.rotation.y=-a;
  const A=piv(r,0,0,0);part(A,'octoArmA',base,suck,m);const B=piv(A,.5,0,0);part(B,'octoArmB',base,suck,m);const C=piv(B,.46,0,0);part(C,'octoArmC',base,suck,m);arms.push({r,A,B,C,a,ph:i*.8});}
 const st={ph:Math.random()*9,jet:0,col:new THREE.Color(base)};
 return{root,rig,body,arms,st,len:1.8*(o.scale||1),
  update(dt,speed,u={}){st.ph+=dt*(1.3+speed*.4);st.jet+=((u.jet||0)-st.jet)*Math.min(1,dt*4);const p=st.ph,j=st.jet,sit=u.sit||0;
   body.rotation.z=-.15*sit+j*.9;
   for(const a of arms){const w=Math.sin(p+a.ph);
    // sitting: arms spread over the floor and curl up at the tips; swimming: they droop; jetting: they trail behind together
    a.r.rotation.z=-(.35+.5*sit)*(1-j)+j*(-1.3)+w*.08;a.r.rotation.x=0;
    a.A.rotation.z=(.15*sit+w*.18)*(1-j)+j*.1;a.B.rotation.z=(.35*sit+Math.sin(p*1.3+a.ph+1)*.35)*(1-j)+j*.15;a.C.rotation.z=(.8*sit+Math.sin(p*1.6+a.ph+2)*.5)*(1-j)+j*.2;
    a.A.rotation.y=Math.sin(p*.7+a.ph)*.15*(1-j);}}};}

/* ---------- anglerfish (the LANTERNJAW): a glowing lure that sways, a gaping jaw, slow tail ---------- */
export function makeAngler(o={}){const root=new THREE.Group(),rig=piv(root,0,0,0);rig.scale.setScalar(o.scale||1);
 const m=mat('angler',{r:.55,rim:.6}),base=o.col||0x2a2228,tooth=0xe8e0d0;
 const lm=mat('lure',{r:.3,rim:.2,emis:'totalEmissiveRadiance+=vColor*smoothstep(.35,.8,vColor.g)*(4.+2.*sin(uTime*2.3));'});
 const body=piv(rig,0,0,0);part(body,'anglerBody',base,0x5a4a44,m);
 const jaw=piv(body,.2,-.12,0);part(jaw,'anglerJaw',base,tooth,m);
 const lure=piv(body,.25,.33,0);part(lure,'anglerLure',0x1a1418,o.glow||0x8afff0,lm);
 const tail=piv(body,-.4,0,0);part(tail,'anglerTail',base,base,m);
 const st={ph:Math.random()*9,open:0};
 return{root,rig,jaw,lure,st,len:1.1*(o.scale||1),
  update(dt,speed,u={}){st.ph+=dt*(1.6+speed*1.5);const p=st.ph;tail.rotation.y=Math.sin(p)*.45;body.rotation.y=-Math.sin(p)*.06;
   lure.rotation.z=Math.sin(p*.6)*.12;lure.rotation.x=Math.sin(p*.43)*.15;
   st.open+=((u.open??.15)-st.open)*Math.min(1,dt*(u.open>.5?14:3));jaw.rotation.z=-st.open*.7;}};}
