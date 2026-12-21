// STORM ROYALE — the Blender-sculpted heroes (js/chars3d/royale.js, built by tools/blender/royalekit.py) assembled into
// articulated rigs: rigid parts on joint pivots, a vertex-coloured toon material with rim light and hit flash, an ink
// outline hull, a live face (blinking eyes, brows and a mouth that react to the fight), a backpack and a hang glider.
// The rig exposes the same joints the animation in actor.js drives (hips, spine, neck, shoulders, elbows, thighs, knees).
import * as THREE from '../vendor/three.module.min.js';
import {ROYALE_KIT as KIT,ROYALE_META as META} from '../js/chars3d/royale.js';

// palette slots: suit trim skin glow hair glove boot white dark accent (+ iris colour for the face)
const P=(suit,trim,skin,glow,hair,glove,boot,white,dark,acc,iris)=>({suit,trim,skin,glow,hair,glove,boot,white,dark,acc,iris});
export const HEROES=[
 {id:'astro',name:'COMET RANGER',blurb:'Space ranger with a twin-tank jetpack.',pals:[
  P(0xc4ccd8,0x23b5c8,0xf2c7a0,0x5cf6ff,0x3a2416,0xff8a2a,0xc4ccd8,0xd0dae6,0x253040,0xff8a2a,0x2c6fa6),
  P(0xffffff,0x7a4cff,0xc98e62,0xff6ae0,0x15110e,0x7a4cff,0xe8e8f0,0xe8ecff,0x26203a,0xffd24a,0x5a3a22),
  P(0xffd24a,0x2a2f3a,0x8d5a3c,0x7dff7a,0x1a1a1a,0x2a2f3a,0xffd24a,0xfff6d8,0x1d1f26,0xff4d6d,0x3a2a22),
  P(0xff6a3d,0xf5f5f5,0xf5d2b4,0x8fd8ff,0xe8c070,0xf5f5f5,0xff6a3d,0xffffff,0x332822,0x2ecbe0,0x3f7a34)]},
 {id:'knight',name:'SIR PEBBLE',blurb:'Round little knight with a star shield.',pals:[
  P(0xa9b6c8,0x2f6fd8,0xf2c7a0,0xffd24a,0xff3d4a,0x8a96a6,0x6a5040,0xffffff,0x3a3f4a,0xffc240,0x6a4424),
  P(0xe8c36a,0xc2263a,0xa66b4a,0xffffff,0xffffff,0xb08a40,0x4a3020,0xffffff,0x3a2a20,0x2a2a2a,0x2d1b10),
  P(0x4a5260,0x28a868,0xffd7b5,0x9dff5a,0x28a868,0x3a4048,0x2a2a2a,0xffffff,0x1a1d22,0xd0e0f0,0x2c6fa6),
  P(0xf0e6ff,0xb04cff,0x7a4a32,0xff9bf5,0xffd24a,0xd0c0f0,0x5a3a6a,0xffffff,0x2a2040,0xffd24a,0x3a2a22)]},
 {id:'berry',name:'BERRY BUDDY',blurb:'Strawberry mascot. Sweet, seedy, fearless.',pals:[
  P(0x2e7dd8,0x3fbf4a,0xff3048,0xffe14a,0x3fbf4a,0xffffff,0xff3048,0xffffff,0x2a2230,0xfff2a0,0x2a1a14),
  P(0xff8a2a,0x2e9e40,0xff70b0,0xffffff,0x2e9e40,0xffffff,0xff70b0,0xfff4f8,0x302030,0xfff2a0,0x2a1a14),
  P(0x8a5cff,0x5cd86a,0xffd24a,0xff5a8a,0x5cd86a,0xffffff,0x8a5cff,0xffffff,0x262030,0xff7a2a,0x2a1a14),
  P(0x24242c,0x50c060,0x7a3cff,0x5cf6ff,0x50c060,0x24242c,0x7a3cff,0xf0f0f0,0x14141a,0xd8f0ff,0x2a1a14)]},
 {id:'tag',name:'SPRAYCAN SKYE',blurb:'Street artist. Leaves a mark on every wall.',pals:[
  P(0xff5aa8,0x2a3550,0xc98e62,0x2ff0d0,0x1a1a1a,0x2a2a2a,0x2a3550,0xf6f6f6,0x18181e,0xffd24a,0x5a3a22),
  P(0x40e0d0,0x50504a,0xf5d2b4,0xff5a2a,0xff7043,0x40e0d0,0x50504a,0xffffff,0x1e1e22,0xb04cff,0x3f7a34),
  P(0xffd24a,0x1e2a40,0x8d5a3c,0xff4dff,0x101010,0x1e2a40,0x1e2a40,0xffffff,0x14141a,0x34d0ff,0x3a2a22),
  P(0x7a5cff,0xe8e0d0,0xf2c7a0,0xa6ff3a,0x6d4c41,0x2a2a2a,0xe8e0d0,0xffffff,0x202024,0xff3d6a,0x2c6fa6)]},
 {id:'bot',name:'UNIT KILO',blurb:'Service robot. Fully charged, slightly dented.',pals:[
  P(0xffb12e,0x5a6470,0xffffff,0x5cf6ff,0x000000,0x5a6470,0x3a424c,0xffffff,0x14181e,0xff4d4d,0),
  P(0xf2f4f8,0x2e86c1,0xffffff,0x7dff7a,0x000000,0x2e86c1,0x2a3440,0xffffff,0x141820,0xffd24a,0),
  P(0x3a424c,0xff4d6d,0xffffff,0xff4d6d,0x000000,0x22262c,0x22262c,0xffffff,0x0c0e12,0xffd24a,0),
  P(0x58c46a,0xf5f5f5,0xffffff,0xfff36a,0x000000,0xf5f5f5,0x2a3a2e,0xffffff,0x122016,0xff8a2a,0)]},
 {id:'scout',name:'JUNO TRAIL',blurb:'Explorer. Packed for anything.',pals:[
  P(0xf4ead2,0x6f7d3a,0xe8b48c,0xff8a2a,0xc0392b,0x7a5232,0x6a4428,0xffffff,0x3a2a1c,0xd9a040,0x3f7a34),
  P(0xd8ecff,0xc28a4a,0x7a4a32,0x3ad0ff,0x1a1a1a,0x5a3a22,0x5a3a22,0xffffff,0x2a2018,0xff5a5a,0x3a2a22),
  P(0xfff1c8,0x2e6e8a,0xffd7b5,0xffd24a,0xe8c070,0x8a6040,0x2a3a48,0xffffff,0x202830,0xff8a2a,0x2c6fa6),
  P(0xe0f0d0,0x8a3a2a,0xa66b4a,0x9dff5a,0x2d1b10,0x6a3a2a,0x4a2a1c,0xffffff,0x2a1a14,0xffd24a,0x5a3a22)]}];
export const HERO_IDS=HEROES.map(h=>h.id);

/* ---------- decode the Blender kit (quantised positions, normals, baked AO, palette slot) ---------- */
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map(),GEO=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=KIT[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),Pp=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;Pp[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P:Pp,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer),lo:k.lo,hi:k.hi};DEC.set(name,d);return d;}
const SLOTS=['suit','trim','skin','glow','hair','glove','boot','white','dark','acc'];
// geometry for one part in one palette (cached: bots that share a look share the buffers)
function partGeo(name,pal,pk,mir){const key=name+'|'+pk+'|'+(mir?1:0);let G=GEO.get(key);if(G)return G;const d=decode(name);if(!d)return null;
 const n=d.n,Pp=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3),E=new Float32Array(n*3),sx=mir?-1:1,y0=d.lo[1],yr=Math.max(.001,d.hi[1]-d.lo[1]);
 for(let i=0;i<n;i++){Pp[i*3]*=sx;N[i*3]*=sx;const s=pal[d.S[i]]||pal[0],ao=.4+.6*Math.pow(d.A[i]/255,.8),g=ao*(.92+.16*(Pp[i*3+1]-y0)/yr);
  C[i*3]=s.c.r*g;C[i*3+1]=s.c.g*g;C[i*3+2]=s.c.b*g;const e=s.e;if(e){const k=.6+.4*ao;E[i*3]=e.r*k;E[i*3+1]=e.g*k;E[i*3+2]=e.b*k;}}
 let I=d.I;if(mir){I=new Uint16Array(I.length);for(let i=0;i<I.length;i+=3){I[i]=d.I[i];I[i+1]=d.I[i+2];I[i+2]=d.I[i+1];}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Pp,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('emi',new THREE.BufferAttribute(E,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();
 G={g};GEO.set(key,G);return G;}

/* ---------- materials: toon-banded standard material + rim + hit flash; ink hull ---------- */
const INK=new THREE.MeshBasicMaterial({color:0x14101e,side:THREE.BackSide});
INK.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','vec4 inkV=modelViewMatrix*vec4(position,1.);vec3 transformed=position+normal*.024*clamp(-inkV.z/7.,.15,1.3);');};INK.customProgramCacheKey=()=>'royaleink';
function heroMat(){const U={uRimC:{value:new THREE.Color(0xfff2e0)},uRimS:{value:.3},uFl:{value:0},uFlC:{value:new THREE.Color(1,1,1)},uAmb:{value:.07}};
 const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.02,envMapIntensity:.5});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 emi;varying vec3 vEmi;').replace('#include <begin_vertex>','#include <begin_vertex>\nvEmi=emi;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vEmi;uniform vec3 uRimC,uFlC;uniform float uRimS,uFl,uAmb;')
   // cartoon banding: quantise the direct light into soft steps so the heroes read as painted figures
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{vec3 dl=reflectedLight.directDiffuse;float L=dot(dl,vec3(.3,.59,.11))/max(1e-3,dot(diffuseColor.rgb,vec3(.3,.59,.11)));float q=smoothstep(.03,.09,L)*.6+smoothstep(.32,.45,L)*.4;reflectedLight.directDiffuse=dl/max(L,1e-3)*q*.95;}')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);totalEmissiveRadiance+=vEmi+diffuseColor.rgb*uAmb+uRimC*fr*uRimS+uFlC*uFl*(.6+fr);}');};
 m.customProgramCacheKey=()=>'royalehero1';m.userData.U=U;return m;}
const solidMat=(c,e)=>new THREE.MeshStandardMaterial({color:c,emissive:e||0x000000,roughness:.35,metalness:0});

/* ---------- the rig ---------- */
const piv=(parent,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
// look = {hero:index, pal:index}. gunMat is the vertex-coloured material the held items use.
export function makeHero(look,gunMat){const def=HEROES[look.hero%HEROES.length],id=def.id,M=META[id],L=def.pals[(look.pal||0)%def.pals.length];
 const pk=(look.hero%HEROES.length)+'.'+((look.pal||0)%def.pals.length);
 const C=c=>new THREE.Color(c),glowC=C(L.glow);
 const pal=SLOTS.map(k=>({c:C(L[k])}));pal[3]={c:glowC.clone().multiplyScalar(.55),e:glowC.clone().multiplyScalar(.9)};pal[9].e=C(L.acc).multiplyScalar(.06);
 const mat=heroMat(),inkOn=look.ink!==false;
 const put=(par,name,mir,shadow=true)=>{const G=partGeo(name,pal,pk,mir);if(!G)return null;const m=new THREE.Mesh(G.g,mat);m.castShadow=shadow;par.add(m);if(inkOn){const o=new THREE.Mesh(G.g,INK);o.userData.ink=1;par.add(o);}return m;};
 const root=new THREE.Group(),body=piv(root,0,0,0),hips=piv(body,0,M.leg,0);
 const r={root,body,hips,o:{glide:[L.suit,L.trim]},mat:gunMat,hmat:mat,U:mat.userData.U,def,M,look,inks:[]};
 put(hips,id+'Hips');
 const spine=piv(hips,0,0,0);r.spine=spine;put(spine,id+'Torso');put(spine,id+'Pack');
 const neck=piv(spine,0,M.torsoL,0);r.neck=neck;const head=piv(neck,0,M.headY,0);r.head=head;put(head,id+'Head');
 for(const s of[-1,1]){const sh=piv(spine,s*M.shX,M.shY,0);put(sh,id+'ArmU',s<0);const el=piv(sh,0,-M.upA,0);put(el,id+'ArmF',s<0);r[s<0?'shR':'shL']=sh;r[s<0?'elR':'elL']=el;
  const th=piv(hips,s*M.hipX,0,0);put(th,id+'Thigh',s<0);const kn=piv(th,0,-M.thigh,0);put(kn,id+'Shin',s<0);r[s<0?'thR':'thL']=th;r[s<0?'knR':'knL']=kn;}
 // face
 const hr=M.hr,E=M.eye,ex=E[0]*hr,ey=E[1]*hr,ez=E[2]*hr,es=E[3]||1,face={kind:M.face,blink:1+Math.random()*3,ey:1,bw:0,mo:.6,brows:[],eyes:null,mouth:null,browY:(M.brow??.44)*hr,iris:[]};
 const eg=piv(head,0,ey,0);face.eyes=eg;const sph=(rad,a=12,b=8)=>new THREE.SphereGeometry(rad,a,b);
 const white=solidMat(0xffffff,0x303030),pupil=solidMat(0x120e18);
 if(M.face==='screen'){const em=solidMat(0x000000,glowC.clone().multiplyScalar(2.2));
  for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.CapsuleGeometry(hr*.11,hr*.2,4,10),em);e.position.set(s*ex*.8,0,ez+hr*.02);eg.add(e);}
  face.mouth=new THREE.Mesh(new THREE.CapsuleGeometry(hr*.05,hr*.38,4,8).rotateZ(Math.PI/2),em);face.mouth.position.set(0,-hr*.34,ez+hr*.02);head.add(face.mouth);}
 else{const ic=L.iris?C(L.iris):null,irisM=ic?solidMat(ic,ic.clone().multiplyScalar(.2)):null;
  for(const s of[-1,1]){const w=new THREE.Mesh(sph(hr*.27*es,16,12).scale(.8,1.1,.5),white);w.position.set(s*ex,0,ez);w.rotation.y=s*.4;eg.add(w);
   if(irisM){const ir=new THREE.Mesh(sph(hr*.19*es).scale(.85,1.1,.45),irisM);ir.position.set(s*ex*.95,-hr*.02,ez+hr*.09*es);ir.rotation.y=s*.4;eg.add(ir);face.iris.push(ir);}
   const pu=new THREE.Mesh(sph(hr*(irisM?.1:.14)*es).scale(.85,1.15,.45),pupil);pu.position.set(s*ex*.94,-hr*.02,ez+hr*.135*es);pu.rotation.y=s*.4;eg.add(pu);
   const hl=new THREE.Mesh(sph(hr*.05,8,6),solidMat(0xffffff,0xffffff));hl.position.set(s*ex*.84+hr*.04,hr*.07,ez+hr*.17*es);eg.add(hl);
   const bc=C(L.hair).multiplyScalar(.55);const b=new THREE.Mesh(new THREE.BoxGeometry(hr*.42,hr*.1,hr*.1),solidMat(id==='berry'?0x2a1a14:bc));b.position.set(s*ex*1.05,face.browY,ez*.96);b.rotation.y=s*.4;b.userData.s=s;head.add(b);face.brows.push(b);}
  const mz=M.mouth?M.mouth[1]*hr:ez*.95,my=M.mouth?M.mouth[0]*hr:-hr*.46;
  face.mouth=new THREE.Mesh(new THREE.CapsuleGeometry(hr*.07,hr*.2,4,8).rotateZ(Math.PI/2).scale(1,1,.5),solidMat(0x40121c));face.mouth.position.set(0,my,mz+hr*.01);head.add(face.mouth);
  if(id==='scout'){const fr=solidMat(0xb4643c);for(const s of[-1,1])for(let k=0;k<3;k++){const f=new THREE.Mesh(sph(hr*.03,6,4),fr);f.position.set(s*(ex*.95+(k-1)*hr*.1),-hr*.2-(k%2)*hr*.05,ez*.9+hr*.04);head.add(f);}}}
 r.face=face;
 // held items: gun on an aim pivot near the right shoulder, pickaxe in the right hand
 r.aim=piv(spine,-M.shX*.48,M.shY*.92,.14);r.aim.rotation.order='YXZ';r.handR=piv(r.elR,0,-M.hand+.05,0);r.held=null;r.heldKey='';
 // glider: the Blender hang glider recoloured with this hero's palette, hanging from the raised hands
 const gl=new THREE.Group();gl.position.set(0,M.leg+M.torsoL+.62,-.05);root.add(gl);gl.visible=false;r.glider=gl;put(gl,'glider',false,true);
 // jetpack flames (astro) shown while falling / gliding
 r.flames=[];if(M.flame){const fm=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,1.4,.5),transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});
  for(const p of M.flame){const f=new THREE.Mesh(new THREE.ConeGeometry(.08,.45,8).translate(0,-.22,0).rotateX(Math.PI),fm);f.position.fromArray(p);f.rotation.x=Math.PI;spine.add(f);f.visible=false;r.flames.push(f);}}
 // level of detail: far heroes drop the ink hull and the small face pieces (draw calls), quality 0 never inks
 const inks=[],faceBits=[eg,face.mouth,...face.brows].filter(Boolean);root.traverse(o=>{if(o.userData.ink)inks.push(o);});let lod=-1;
 r.lod=(far,q=2)=>{const l=far?2:q===0?1:0;if(l===lod)return;lod=l;for(const o of inks)o.visible=l===0;for(const o of faceBits)o.visible=l<2;};
 r.ph=0;r.sq=0;r.emT=0;r.die=0;r.lean=0;r.tw=0;r.flash=0;r.expr={hurt:0};
 return r;}

// face expression + blink, hit flash; called from the animation each frame
export function animFace(r,st,dt,time){const F=r.face;if(!F)return;let ey=1,bw=0,mo=.55;
 if(st.dead){ey=.08;bw=-.4;mo=.9;}
 else if(st.emote>=0){ey=.4;bw=-.3;mo=1.6;}
 else if(r.expr.hurt>0){ey=.35;bw=-.55;mo=1.5;}
 else if(st.mode==='fall'||st.mode==='glide'){ey=1.25;bw=-.3;mo=1.35;}
 else if(st.fire>0||st.hold==='gun'&&st.aim){ey=.75;bw=.55;mo=.6;}
 else if(st.hold==='heal'){ey=.6;bw=-.2;mo=.8;}
 r.expr.hurt=Math.max(0,r.expr.hurt-dt);
 F.blink-=dt;if(F.blink<0){if(F.blink<-.12)F.blink=1.5+Math.random()*3.5;else ey*=.08;}
 const k=Math.min(1,dt*20);F.ey+=(ey-F.ey)*k;F.bw+=(bw-F.bw)*k;F.mo+=(mo-F.mo)*k;
 F.eyes.scale.y=Math.max(.05,F.ey);const hr=r.M.hr;
 for(const b of F.brows){b.rotation.z=b.userData.s*F.bw*.9;b.position.y=F.browY+hr*((F.bw<0?-F.bw*.2:0)-(F.bw>0?F.bw*.1:0));}
 if(F.mouth)F.mouth.scale.set(F.kind==='screen'?1:1/Math.max(.7,F.mo*.8),Math.max(.35,F.mo),1);
 // eyes glance toward where the hero is turning / aiming
 for(const ir of F.iris){ir.position.x+=((ir.userData.x0??(ir.userData.x0=ir.position.x))+cl(-r.tw*.03,-.02,.02)-ir.position.x)*k;}
 r.flash=Math.max(0,r.flash-dt*5);r.U.uFl.value=r.flash*r.flash;
 const fl=!!(st.mode==='fall'||st.mode==='glide'||st.jet);for(const f of r.flames){f.visible=fl;if(fl)f.scale.set(1,.7+Math.sin(time*40+f.position.x*20)*.25+(st.mode==='fall'?.5:0),1);}}
const cl=(v,a,b)=>v<a?a:v>b?b:v;
export function hurtFace(r){if(r.expr){r.expr.hurt=.5;r.flash=1;r.U.uFlC.value.setRGB(1,.35,.3);}}
export function shieldFlash(r){if(r.expr){r.flash=1;r.U.uFlC.value.setRGB(.35,.7,1.4);}}
