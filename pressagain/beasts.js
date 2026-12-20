// PRESS AGAIN - the prehistoric animals: rigs built from the Blender beast kit (js/chars3d/beasts.js, tools/blender/beastkit.py).
// Each part's vertex colours carry its baked ambient occlusion and the blend between a base and a secondary colour
// (belly, teeth, tusks, sabres, claws). The rigs face +x; set root.scale.x = -1 to face left.
import * as THREE from '../vendor/three.module.min.js';
import {BEASTS} from '../js/chars3d/beasts.js';

const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const CACHE=new Map();
export function beastGeo(name,base,second,o={}){const key=name+base+second;if(CACHE.has(key))return CACHE.get(key);
 const d=BEASTS[name],n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),M=raw(d.m),I=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3),C=new Float32Array(n*3),c0=new THREE.Color(base),c1=new THREE.Color(second);
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
  const ao=.3+.7*Math.pow(A[i]/255,o.aoPow??.9),m=M[i]/255,
   // a little procedural mottling so big flanks are not flat
   mot=1+(o.mottle??.12)*(Math.sin(P[i*3]*7.1+P[i*3+2]*3.3)*Math.sin(P[i*3+1]*6.3-P[i*3]*2.1));
  C[i*3]=(c0.r+(c1.r-c0.r)*m)*ao*mot;C[i*3+1]=(c0.g+(c1.g-c0.g)*m)*ao*mot;C[i*3+2]=(c0.b+(c1.b-c0.b)*m)*ao*mot;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));
 g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();CACHE.set(key,g);return g;}

function skinMat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:o.r??.72,metalness:0});
 m.onBeforeCompile=sh=>{sh.uniforms.uFlash={value:0};m.userData.sh=sh;
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uFlash;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vec3('+(o.rim||'.16,.12,.08')+')*pow(fr,2.5)+vec3(1.,.35,.2)*uFlash;}');};
 m.customProgramCacheKey=()=>'pa-beast'+(o.rim||'');return m;}
const part=(name,a,b,mat,o)=>{const m=new THREE.Mesh(beastGeo(name,a,b,o),mat);m.castShadow=true;m.receiveShadow=true;return m;};
const piv=(parent,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};

/* ---------------- tyrannosaur: about 5.6 tiles long ---------------- */
export function makeRex(){const S=.85,root=new THREE.Group(),rig=new THREE.Group();rig.scale.setScalar(S);root.add(rig);
 const mat=skinMat({rim:'.22,.12,.06'}),skin=0x5e5236,belly=0xc8a87a;
 const HIP=2.23;const body=piv(rig,0,HIP,0);body.add(part('rexBody',skin,belly,mat,{mottle:.18}));
 const neck=piv(body,2.2,1.3,0),head=piv(neck,0,0,0);head.add(part('rexHead',skin,0xeee6cc,mat,{mottle:.16}));
 const jaw=piv(head,.15,-.2,0);jaw.add(part('rexJaw',skin,0xeee6cc,mat));
 // eyes: small glossy amber beads with a dark slit
 const eyeM=new THREE.MeshStandardMaterial({color:0xffb030,emissive:0x5a2a00,roughness:.15});
 for(const s of[1,-1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),eyeM);e.position.set(.62,.2,s*.22);head.add(e);}
 const legs=[];for(const s of[1,-1]){const th=piv(rig,0,HIP,s*.42);th.add(part('rexThigh',skin,belly,mat));const sh=piv(th,.3,-.85,0);sh.add(part('rexShin',skin,0x2a241a,mat));legs.push({th,sh,s});}
 const st={phase:0,mode:'sleep',open:0,lunge:0,breath:0,look:0};
 return{root,body,head,jaw,legs,mat,st,len:6.6*S,
  // mode: sleep | walk | run | snap | roar | idle
  update(dt,speed){st.breath+=dt;const m=st.mode;
   if(m==='walk'||m==='run'||m==='chase'){st.phase+=dt*speed*2.3;}
   const p=st.phase,sw=Math.sin(p),cw=Math.cos(p);
   let bodyY=HIP,bodyRot=0,headRot=0,jawO=st.open;
   if(m==='sleep'){bodyY=HIP-1.35+Math.sin(st.breath*1.4)*.04;bodyRot=.05;headRot=.55;jawO=0;
    for(const L of legs){L.th.position.y=bodyY;L.th.rotation.z=1.25;L.sh.rotation.z=-2.3;}}
   else{const stride=m==='run'||m==='chase'?.55:.38;
    legs.forEach((L,i)=>{const ph=p+i*Math.PI,s=Math.sin(ph);L.th.position.y=HIP+Math.max(0,Math.cos(ph))*.12;L.th.rotation.z=s*stride-.05;L.sh.rotation.z=-Math.max(0,-Math.cos(ph))*.7-.1;});
    bodyY=HIP-Math.abs(cw)*.12+.06;bodyRot=Math.sin(p*2)*.03-.06+st.lunge*.12;headRot=-st.lunge*.35+Math.sin(p)*.04-st.look*.4-.14;}
   body.position.y+=(bodyY-body.position.y)*Math.min(1,dt*8);body.rotation.z+=(-bodyRot-body.rotation.z)*Math.min(1,dt*8);
   neck.rotation.z+=(headRot*-1-neck.rotation.z)*Math.min(1,dt*10);
   jaw.rotation.z+=(-jawO*.75-jaw.rotation.z)*Math.min(1,dt*18);
   body.rotation.y=Math.sin(st.breath*.9)*.03;}};}

/* ---------------- woolly mammoth: about 3.2 tiles long ---------------- */
export function makeMammoth(){const S=.72,root=new THREE.Group(),rig=new THREE.Group();rig.scale.setScalar(S);root.add(rig);
 const mat=skinMat({rim:'.3,.18,.08'}),fur=0x5a3a22,light=0x8a6040;
 const H=2.23;const body=piv(rig,0,H,0);body.add(part('mamBody',fur,light,mat,{mottle:.22,aoPow:1.1}));
 const trunk=piv(body,2.15,.42,0);trunk.add(part('mamTrunk',0x4a3020,fur,mat));
 const tm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35});
 for(const s of[1,-1]){const t=new THREE.Mesh(beastGeo('mamTusk',0xf0e6cc,0xf0e6cc),tm);t.position.set(1.95,.25,s*.28);t.rotation.y=-s*.22;t.castShadow=true;body.add(t);}
 const eyeM=new THREE.MeshStandardMaterial({color:0x140c08,roughness:.1});for(const s of[1,-1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),eyeM);e.position.set(1.9,.85,s*.42);body.add(e);}
 const legs=[];for(const[x,z,i]of[[1.05,.42,0],[1.05,-.42,1],[-1.15,.42,2],[-1.15,-.42,3]]){const l=piv(rig,x,H-.25,z);l.add(part('mamLeg',fur,0x2a1c12,mat,{mottle:.2}));legs.push({l,ph:[0,Math.PI,Math.PI*.5,Math.PI*1.5][i]});}
 const st={phase:0,t:0};
 return{root,body,trunk,legs,mat,st,
  update(dt,speed){st.t+=dt;st.phase+=dt*speed*2.2;const p=st.phase;
   for(const L of legs){const s=Math.sin(p+L.ph);L.l.rotation.z=s*.28*Math.min(1,speed);}
   body.position.y=H+Math.abs(Math.cos(p))*.05*Math.min(1,speed);body.rotation.z=Math.sin(p*2)*.015;
   trunk.rotation.z=Math.sin(st.t*1.3)*.18-.05;trunk.rotation.x=Math.sin(st.t*.7)*.08;}};}

/* ---------------- sabre-toothed cat: about 1.8 tiles long ---------------- */
export function makeCat(){const S=.82,root=new THREE.Group(),rig=new THREE.Group();rig.scale.setScalar(S);root.add(rig);
 const mat=skinMat({rim:'.28,.2,.1'}),coat=0xb07a3a,belly=0xe8d2a8;
 const H=.74;const body=piv(rig,0,H,0);body.add(part('catBody',coat,belly,mat,{mottle:.25}));
 const neck=piv(body,.98,.38,0),head=piv(neck,0,0,0);head.add(part('catHead',coat,0xf4ecd8,mat,{mottle:.15}));
 const jaw=piv(head,.12,-.1,0);jaw.add(part('catJaw',coat,belly,mat));
 const eyeM=new THREE.MeshStandardMaterial({color:0xd8c030,emissive:0x302000,roughness:.12});for(const s of[1,-1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),eyeM);e.position.set(.26,.09,s*.12);head.add(e);}
 const legs=[];for(const[x,z]of[[.6,.2],[.6,-.2],[-.6,.2],[-.6,-.2]]){const l=piv(rig,x,H,z);l.add(part('catLeg',coat,belly,mat));legs.push(l);}
 const st={phase:0,mode:'idle',crouch:0,t:0,air:0};
 return{root,body,head,jaw,legs,mat,st,
  update(dt,speed){st.t+=dt;st.phase+=dt*speed*3;const p=st.phase,cr=st.crouch;
   legs.forEach((l,i)=>{const s=Math.sin(p+(i%2?Math.PI:0)+(i>1?Math.PI*.5:0));l.rotation.z=st.air?(i<2?-.9:.9):s*.45*Math.min(1,speed)+(i<2?cr*.35:-cr*.6);l.position.y=H-cr*.3;});
   body.position.y=H-cr*.32+(st.air?.1:0);body.rotation.z=st.air?.15:-cr*.12+Math.sin(st.t*2)*.01;
   neck.rotation.z=st.air?.2:cr*-.25+Math.sin(st.t*.8)*.05;jaw.rotation.z=-(st.air||cr>.6?.5:0);}};}

export function flash(r,v){const sh=r.mat.userData.sh;if(sh)sh.uniforms.uFlash.value=v;}

/* ---------------- fliers: a crested pterosaur (about 3.4 wide) and a seagull, wings that flap and glide ---------------- */
export function makeFlyer(kind='ptero'){const P=kind==='ptero',root=new THREE.Group(),rig=new THREE.Group();root.add(rig);
 const mat=skinMat({rim:P?'.25,.14,.08':'.2,.2,.22',r:P?.75:.6});
 const body=piv(rig,0,0,0);body.add(part(P?'pteroBody':'gullBody',P?0x6a4630:0xf2f2ee,P?0xd8b070:0xe8a020,mat,{mottle:P?.2:.04}));
 const wingCol=P?0x5a3a2a:0xe8eaee,tip=P?0x8a5a3a:0x2a2a2e;const wings=[];
 for(const s of[1,-1]){const w=piv(rig,P?.02:.0,P?.04:.03,s*(P?.07:.05));const m=part(P?'pteroWing':'gullWing',wingCol,tip,mat,{mottle:P?.25:0});if(s<0)m.scale.z=-1;w.add(m);wings.push({w,s});}
 // the left wing's span runs along -z in three.js axes; the right one is its mirror
 const st={t:Math.random()*10,flap:1};
 return{root,body,wings,mat,st,
  update(dt){st.t+=dt;const f=st.flap,beat=Math.sin(st.t*(P?3.2:7));
   for(const{w,s}of wings)w.rotation.x=-s*(beat*.55*f+(1-f)*.08+.05);
   body.position.y=-beat*.06*f;body.rotation.z=Math.sin(st.t*.7)*.05;}};}

/* ---------------- shore crab: about .5 wide, scuttles sideways with eight legs in an alternating gait and waves its claws ---------------- */
export function makeCrab(shell=0xb8442a){const root=new THREE.Group(),rig=new THREE.Group();root.add(rig);
 const mat=skinMat({rim:'.3,.12,.08',r:.5}),under=0xf0d0a0,dark=0x2a1a14;
 const body=piv(rig,0,.16,0);body.add(part('crabShell',shell,under,mat,{mottle:.18}));
 const eyeM=new THREE.MeshStandardMaterial({color:0x101010,roughness:.2});for(const s of[1,-1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),eyeM);e.position.set(.17,.115,s*.09);body.add(e);}
 const legs=[];for(const s of[1,-1])for(let i=0;i<4;i++){const p=piv(body,-.11+i*.07,-.01,s*.19);const m=part('crabLeg',shell,dark,mat,{mottle:.1});m.scale.set(1.25,1.15,s>0?-1.35:1.35);p.add(m);p.rotation.y=(i-1.5)*.32*s;legs.push({p,s,i});}
 const claws=[];for(const s of[1,-1]){const p=piv(body,.12,.0,s*.12);p.rotation.y=-s*.55;p.rotation.z=.25;const m=part('crabClaw',shell,dark,mat,{mottle:.12});p.add(m);
  const f=piv(p,.29,.05,0);f.add(part('crabFinger',shell,dark,mat,{mottle:.1}));claws.push({p,f,s});}
 const st={t:Math.random()*10,walk:0,wave:0};
 return{root,body,legs,claws,mat,st,
  update(dt){st.t+=dt;const w=st.walk,ph=st.t*14;
   for(const{p,s,i}of legs){const a=ph+i*Math.PI*.5+(s>0?0:Math.PI);p.rotation.x=-s*(.02+Math.max(0,Math.sin(a))*.24*w);p.rotation.z=Math.cos(a)*.18*w;}
   body.position.y=.16+Math.abs(Math.sin(ph))*.012*w;body.rotation.x=Math.sin(ph*.5)*.04*w;
   for(const{p,f,s}of claws){const k=st.wave*Math.max(0,Math.sin(st.t*5+s));p.rotation.z=.25+k*.6;f.rotation.z=-.15-Math.abs(Math.sin(st.t*(9+s)))*.35*(.3+st.wave);}}};}
