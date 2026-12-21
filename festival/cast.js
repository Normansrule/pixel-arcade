// LANTERN STREET — the Blender-built cast (js/chars3d/lantern.js, tools/blender/lanternkit.py): decodes the sculpted rigid parts,
// colours them from a palette (slot colour x baked ambient occlusion, per-slot roughness / metalness / glow), and hangs them
// on simple joint rigs: kids (with the four cardboard costumes), the four hero forms, the grown-up neighbours, the shadow
// creatures and the Grand Snuffer. Street props come out as plain geometries for instancing. pose() animates every rig.
import * as THREE from '../vendor/three.module.min.js';
import {LANTERN_KIT,LANTERN_META} from '../js/chars3d/lantern.js';

const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=LANTERN_KIT[name];if(!k)throw new Error('lantern kit part missing: '+name);const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer),flat:!!k.f,lo:k.lo,hi:k.hi};DEC.set(name,d);return d;}
export const SLOT={MAIN:0,TRIM:1,SKIN:2,GLOW:3,HAIR:4,CLOTH:5,BOOT:6,WHITE:7,DARK:8,METAL:9,CARD:10,ALT:11,BLUSH:12};
export const META=LANTERN_META;
// palette: object of slot name -> [hex, roughness, metalness, emissive hex]; missing slots fall back to MAIN
const PC=new Map();
function pal(p){let o=PC.get(p);if(o)return o;o=[];for(const k in SLOT){const e=p[k]||p.MAIN||Object.values(p)[0];o[SLOT[k]]={c:new THREE.Color(e[0]),r:e[1]??.75,m:e[2]??0,e:e[3]!=null?new THREE.Color(e[3]):null};}PC.set(p,o);return o;}
const GC=new Map();let pid=0;const PID=new WeakMap();const idOf=p=>{if(!PID.has(p))PID.set(p,++pid);return PID.get(p);};
export function partGeo(name,P0,mir=false){const key=name+'|'+idOf(P0)+(mir?'m':'');if(GC.has(key))return GC.get(key);const d=decode(name),pl=pal(P0),n=d.n,P=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3),E=new Float32Array(n*3),Mt=new Float32Array(n*2),sx=mir?-1:1;
 for(let i=0;i<n;i++){P[i*3]*=sx;N[i*3]*=sx;const s=pl[d.S[i]]||pl[0],ao=.28+.72*Math.pow(d.A[i]/255,.85);
  C[i*3]=s.c.r*ao;C[i*3+1]=s.c.g*ao;C[i*3+2]=s.c.b*ao;Mt[i*2]=s.r;Mt[i*2+1]=s.m;if(s.e){const k=.65+.35*ao;E[i*3]=s.e.r*k;E[i*3+1]=s.e.g*k;E[i*3+2]=s.e.b*k;}}
 let I=d.I;if(mir){I=new Uint16Array(I.length);for(let i=0;i<I.length;i+=3){I[i]=d.I[i];I[i+1]=d.I[i+2];I[i+2]=d.I[i+1];}}
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
 g.setAttribute('emi',new THREE.BufferAttribute(E,3));g.setAttribute('mtl',new THREE.BufferAttribute(Mt,2));g.setIndex(new THREE.BufferAttribute(I,1));
 if(d.flat){g=g.toNonIndexed();g.computeVertexNormals();}g.computeBoundingSphere();GC.set(key,g);return g;}
// the cast material: vertex colour, per-vertex roughness/metalness/emission, rim light, hit flash and a glow gain.
// inst: per-instance aLit (0..1) scales emission (street props that light up as the street is restored)
export function castMat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,transparent:!!o.opacity,opacity:o.opacity??1,depthWrite:o.opacity?false:true});
 const U={uFlash:{value:0},uGlow:{value:o.glow??1},uRim:{value:new THREE.Color(o.rim??0x3a2a48)},uDark:{value:o.dark??.05}};m.userData.U=U;const inst=!!o.inst;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 emi;attribute vec2 mtl;varying vec3 vEmi;varying vec2 vMtl;'+(inst?'attribute float aLit;':''))
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvEmi=emi'+(inst?'*aLit':'')+';vMtl=mtl;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uFlash,uGlow,uDark;uniform vec3 uRim;varying vec3 vEmi;varying vec2 vMtl;')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vMtl.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMtl.y;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vEmi*uGlow+uRim*pow(fr,3.)+vec3(1.,.55,.35)*uFlash;if(dot(vEmi,vEmi)>0.)diffuseColor.rgb=mix(diffuseColor.rgb*.5,diffuseColor.rgb,clamp(uGlow,0.,1.));}');};
 m.customProgramCacheKey=()=>'lantern-cast'+(o.opacity?'t':'')+(inst?'i':'');return m;}
export function propGeo(name,P0){return partGeo(name,P0,false);}
function put(parent,name,P0,mat,mir=false,shadow=true){const m=new THREE.Mesh(partGeo(name,P0,mir),mat);m.castShadow=shadow;m.receiveShadow=false;parent.add(m);return m;}
const G=(par,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);if(par)par.add(g);return g;};

/* ------------------------------------------------------------------ palettes (sRGB hex; three converts them to linear) */
const C=(c,r=.75,m=0,e)=>[c,r,m,e];
const SKINS=[0xf2c8a0,0xc68a5e,0x8a5a3a,0xf0d0b8];
export const PAL={
 wren:{MAIN:C(0x3a6ac8,.8),TRIM:C(0xf2e6d0,.8),SKIN:C(SKINS[1],.7),GLOW:C(0xffe0a0,.4,0,0xffb040),HAIR:C(0x3a2418,.7),CLOTH:C(0xd8483a,.9),BOOT:C(0xe8a020,.7),WHITE:C(0xf6f2ea,.5),DARK:C(0x1e1410,.4),METAL:C(0xc8c8d0,.35,.8),CARD:C(0xc79a62,.9),ALT:C(0x2a3a5a,.85),BLUSH:C(0xf08a80,.8)},
 juno:{MAIN:C(0xf2c030,.6),TRIM:C(0xffffff,.6),SKIN:C(SKINS[2],.7),GLOW:C(0xffe0a0,.4,0,0xffb040),HAIR:C(0x1a1210,.7),CLOTH:C(0xf2c030,.7),BOOT:C(0xd84a6a,.6),WHITE:C(0xf6f2ea,.5),DARK:C(0x1e1410,.4),METAL:C(0xc8c8d0,.35,.8),CARD:C(0xc79a62,.9),ALT:C(0x4a6ad8,.85),BLUSH:C(0xe87a70,.8)},
 // cardboard costumes on a kid
 light:{MAIN:C(0xd63a2e,.8),CARD:C(0xc99c66,.92),DARK:C(0x2a3a5a,.6),GLOW:C(0xfff2b0,.2,0,0xffc040),METAL:C(0xc0c4cc,.35,.8),WHITE:C(0xf2ead8,.8)},
 robo:{MAIN:C(0x3a8ad8,.7),CARD:C(0xd8b070,.9),DARK:C(0x1e2430,.5),GLOW:C(0xa8f0ff,.3,0,0x40c8ff),METAL:C(0xb8c0c8,.3,.85),WHITE:C(0xf2f2f2,.6)},
 drag:{MAIN:C(0x3a9a4a,.75),CARD:C(0xf2e6c8,.9),ALT:C(0xe8b040,.7),TRIM:C(0xd8382c,.8),WHITE:C(0xfaf6ea,.5),GLOW:C(0xffd070,.3,0,0xff9020),DARK:C(0x1e1410,.5)},
 owl:{MAIN:C(0x6a4a8a,.85),CARD:C(0x9a7a5a,.9),ALT:C(0xd8c8a8,.9),TRIM:C(0xe8a030,.6),WHITE:C(0xf6f0e0,.6),GLOW:C(0xc8e0ff,.2,0,0x80a8ff),DARK:C(0x1a1424,.6)},
 // hero forms
 hlight:{MAIN:C(0xd63a2e,.55,.1),CARD:C(0xb88a58,.8),WHITE:C(0xf2ead8,.45,.2),DARK:C(0x2a3450,.4,.5),GLOW:C(0xfff2b0,.15,0,0xffc848),METAL:C(0xd8dce4,.25,.9)},
 hrobo:{MAIN:C(0x2a7ad8,.5,.2),CARD:C(0xd8a860,.75),METAL:C(0xa8b4c0,.28,.9),DARK:C(0x1a2030,.4,.5),GLOW:C(0x9af0ff,.2,0,0x40d8ff),WHITE:C(0xf2f2f2,.5)},
 hdrag:{MAIN:C(0x2e8a44,.55),CARD:C(0xf0d8a0,.7),ALT:C(0xf0b030,.5,.2),TRIM:C(0xd8302a,.6),WHITE:C(0xfaf4e0,.4),GLOW:C(0xffd070,.2,0,0xff8a20),DARK:C(0x1a1410,.5)},
 howl:{MAIN:C(0x7a5aa8,.7),ALT:C(0xe0d0b0,.8),DARK:C(0x221a38,.7),TRIM:C(0xe8a030,.5,.3),WHITE:C(0xf6f0e0,.5),GLOW:C(0xd8e8ff,.15,0,0x90b0ff),METAL:C(0xe8e0c8,.25,.9)},
 // neighbours (adult limbs use MAIN for sleeves, ALT for trousers, BOOT, SKIN)
 fern:{MAIN:C(0x8a4a7a,.85),SKIN:C(SKINS[0],.7),CLOTH:C(0x6a3a6a,.9),WHITE:C(0xf6f0e6,.8),ALT:C(0xd8a040,.85),TRIM:C(0x5a2a4a,.8),HAIR:C(0xd8d4d0,.7),DARK:C(0x1e1410,.4),METAL:C(0xc8b060,.3,.8),BOOT:C(0x3a2418,.6),BLUSH:C(0xf08a80,.8)},
 teo:{MAIN:C(0xe8dcc0,.85),SKIN:C(SKINS[3],.7),CLOTH:C(0x5a7a4a,.85),ALT:C(0x4a3a2a,.85),TRIM:C(0xc8b898,.8),HAIR:C(0x6a5040,.7),WHITE:C(0xf6f2ea,.5),DARK:C(0x1e1410,.4),METAL:C(0xb0b0b8,.3,.8),BOOT:C(0x3a2418,.6)},
 bert:{MAIN:C(0x2a4a8a,.8),SKIN:C(SKINS[2],.7),CLOTH:C(0x2a4a8a,.8),ALT:C(0x6a4a2a,.8),TRIM:C(0xd8b040,.6),HAIR:C(0x2a2420,.8),WHITE:C(0xf6f2ea,.5),DARK:C(0x101820,.4),METAL:C(0xe8c040,.3,.9),BOOT:C(0x1a1410,.5)},
 mira:{MAIN:C(0xe8d8b8,.85),SKIN:C(SKINS[1],.7),CLOTH:C(0x4a6a8a,.85),ALT:C(0xd84a4a,.8),TRIM:C(0xd8c8a8,.8),HAIR:C(0xb05a2a,.7),CARD:C(0xe8c880,.9),WHITE:C(0xf6f2ea,.5),DARK:C(0x1e1410,.4),METAL:C(0xa0a8b0,.3,.8),BOOT:C(0x4a6a3a,.7)},
 sol:{MAIN:C(0xf2ece0,.8),SKIN:C(SKINS[2],.7),CLOTH:C(0xe8dcc8,.9),ALT:C(0xe08a40,.8),TRIM:C(0xf2ece0,.8),HAIR:C(0x1a1410,.7),WHITE:C(0xf6f2ea,.75),DARK:C(0x1e1410,.4),BOOT:C(0x3a2418,.6)},
 ivo:{MAIN:C(0x4a3a5a,.85),SKIN:C(SKINS[0],.75),CLOTH:C(0x3a2e48,.85),ALT:C(0xa03a3a,.8),TRIM:C(0x2a2030,.8),HAIR:C(0xe8e4e0,.8),WHITE:C(0xf6f2ea,.5),DARK:C(0x18141e,.5),METAL:C(0xd8b848,.3,.9),BOOT:C(0x1a1410,.5)},
 // shadow creatures
 puff:{MAIN:C(0x4a4060,.95),ALT:C(0x6a5a80,.9),DARK:C(0x120e18,.6),GLOW:C(0xfff0a0,.3,0,0xffd060)},
 smudge:{MAIN:C(0x2a2038,.35,.1),TRIM:C(0x8a7aa8,.6),DARK:C(0x0a0610,.5),WHITE:C(0xe8e0f0,.4),GLOW:C(0xd890ff,.3,0,0xc070ff)},
 lurk:{MAIN:C(0x1e1a2a,.7),TRIM:C(0x3a3050,.7),GLOW:C(0xa0ffb0,.3,0,0x60ff90)},
 bellows:{MAIN:C(0x6a4a3a,.8),ALT:C(0x3a2a24,.85),METAL:C(0xd8a848,.3,.85),DARK:C(0x1a1410,.6),GLOW:C(0xffc070,.3,0,0xff9a40)},
 snuffer:{MAIN:C(0x1c1626,.85),DARK:C(0x06040a,.7),METAL:C(0x9a7a3a,.35,.8),ALT:C(0x4a3a2a,.7),TRIM:C(0x2a2228,.8),GLOW:C(0xff6a4a,.3,0,0xff5030)},
 // props
 post:{DARK:C(0x1a1a22,.5,.6),METAL:C(0xc8a050,.35,.85),GLOW:C(0xffe0a0,.3,0,0xffa040)},
 paper:{GLOW:C(0xffb080,.85,0,0xff8a40),DARK:C(0x2a1a14,.6),ALT:C(0xd8302a,.8)},
 pumpkin:{MAIN:C(0xe8782a,.6),TRIM:C(0x4a6a2a,.8),GLOW:C(0xffd060,.4,0,0xffa020)},
 porch:{MAIN:C(0x8a7a6a,.9),TRIM:C(0xf2ead8,.7),ALT:C(0x5a3a3a,.8),CARD:C(0x6a3a2a,.7),METAL:C(0xd8b040,.3,.9),CLOTH:C(0x9a4a3a,.95)},
 fence:{WHITE:C(0xe8e0d0,.8)},
 mailbox:{MAIN:C(0x3a5a8a,.5,.4),ALT:C(0xd8382c,.6)},
 crate:{CARD:C(0x8a6a40,.9),DARK:C(0x2a2a30,.5,.6)},
 cat:{MAIN:C(0xe88a3a,.9),ALT:C(0xf2e6d0,.9),GLOW:C(0xc8ff80,.3,0,0x90ff40),METAL:C(0xe8c040,.3,.9)},
 bag:{MAIN:C(0xd8b888,.9),ALT:C(0xd83a3a,.7)},
 candy:{MAIN:C(0xff5a8a,.3),ALT:C(0xffe0a0,.5)},
};
const ADULT_PAL={fern:PAL.fern,teo:PAL.teo,bert:PAL.bert,mira:PAL.mira,sol:PAL.sol,ivo:PAL.ivo};

/* ------------------------------------------------------------------ rigs */
function limbRig(root,M,{body,head,arm,leg,pal,mat,armPal,legPal}){
 const hips=G(root,0,M.hip,0),spine=G(hips),neck=G(spine,0,M.neck,0),shL=G(spine,M.shX,M.shY,0),shR=G(spine,-M.shX,M.shY,0),lgL=G(hips,M.hipX,0,0),lgR=G(hips,-M.hipX,0,0);
 const r={root,hips,spine,neck,shL,shR,lgL,lgR,mat,t:Math.random()*10,M,walk:0,face:null};
 if(body)put(spine,body,pal,mat);if(head)r.headM=put(neck,head,pal,mat);
 if(arm){put(shL,arm,armPal||pal,mat);put(shR,arm,armPal||pal,mat,true);}if(leg){put(lgL,leg,legPal||pal,mat);put(lgR,leg,legPal||pal,mat,true);}
 return r;}
// a kid: 'wren' (knit hat) or 'juno' (pigtails); setCostume(k|null, parts{}) shows a costume (or just some of its parts)
export function makeKid(who='wren'){const root=new THREE.Group(),mat=castMat({rim:0x4a3a5a}),M=META.kid,P=PAL[who];
 const r=limbRig(root,M,{body:'kidBody',head:'kidHead',arm:'kidArm',leg:'kidLeg',pal:P,mat});r.kind='kid';r.who=who;
 r.hair=put(r.neck,who==='juno'?'kidHairB':'kidHairA',P,mat);
 // costume pieces (cardboard) share one material so their lamps can glow
 const cm=castMat({rim:0x4a3a28});r.cmat=cm;r.cos={};
 const add=(k,slot,name,mir,fn)=>{const g=G(slot);const m=put(g,name,PAL[k],cm,mir);if(fn)fn(g,m);(r.cos[k]=r.cos[k]||[]).push({g,part:name});g.visible=false;return g;};
 add('light',r.neck,'cLightHelm');add('light',r.spine,'cLightBody');add('light',r.shL,'cLightShield',false,g=>{g.position.set(.06,-.3,.03);g.rotation.y=Math.PI/2;});
 add('robo',r.neck,'cRoboHead');add('robo',r.spine,'cRoboBody');add('robo',r.shL,'cRoboArm');add('robo',r.shR,'cRoboArm',true);
 add('drag',r.neck,'cDragHead');add('drag',r.spine,'cDragBody');add('drag',r.spine,'cDragWing',false,g=>g.position.set(.06,.28,-.1));add('drag',r.spine,'cDragWing',true,g=>g.position.set(-.06,.28,-.1));
 add('owl',r.neck,'cOwlHead');add('owl',r.spine,'cOwlBody');add('owl',r.shL,'cOwlWing');add('owl',r.shR,'cOwlWing',true);
 // a little paper lantern on a stick (held when no costume is worn)
 const lan=G(r.shR,0,-.36,.06);const stick=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.42,5),new THREE.MeshStandardMaterial({color:0x5a3a24}));stick.position.set(0,-.02,.18);stick.rotation.x=Math.PI/2.4;lan.add(stick);
 const lm=castMat({glow:1.6});const pl=new THREE.Mesh(partGeo('pPaper',PAL.paper),lm);pl.scale.setScalar(.38);pl.position.set(0,.02,.36);lan.add(pl);const pf=new THREE.Mesh(partGeo('pPaperFrame',PAL.paper),mat);pf.scale.setScalar(.38);pf.position.copy(pl.position);lan.add(pf);
 r.lantern=lan;r.lanMat=lm;
 r.setCostume=(k,parts)=>{r.costume=k;for(const c in r.cos)r.cos[c].forEach(p=>{const pk=p.part;let on=c===k;if(on&&parts){on=parts[pk]!==false;}p.g.visible=on;});
  const head=k&&r.cos[k]&&r.cos[k][0].g.visible;r.hair.visible=!head;lan.visible=!k;};
 r.setCostume(null);return r;}
const HERO_PARTS={light:['hLightBody','hLightHead','hLightArm','hLightLeg'],robo:['hRoboBody','hRoboHead','hRoboArm','hRoboLeg'],drag:['hDragBody','hDragHead','hDragArm','hDragLeg'],owl:['hOwlBody','hOwlHead','hOwlArm','hOwlLeg']};
// the hero form a costume becomes in battle
export function makeHero(k){const root=new THREE.Group(),mat=castMat({rim:0x6a5030,glow:1.2}),M=META.hero,P=PAL['h'+k],[b,h,a,l]=HERO_PARTS[k];
 const r=limbRig(root,M,{body:b,head:h,arm:a,leg:l,pal:P,mat});r.kind='hero';r.form=k;
 r.handR=G(r.shR,0,-.88,.05);r.handL=G(r.shL,0,-.88,.05);
 if(k==='light'){put(r.handR,'hLightProp',P,mat);r.handR.rotation.x=1.3;const s=G(r.shL,.14,-.55,.12);s.rotation.y=Math.PI/2*.85;put(s,'hLightShield',P,mat);r.shield=s;}
 if(k==='robo'){const g=G(r.handR,0,0,0);put(g,'hRoboProp',P,mat);g.rotation.x=0;r.blaster=g;}
 if(k==='drag'){r.wings=[];for(const s of[1,-1]){const w=G(r.spine,s*.14,.58,-.2);put(w,'hDragWing',P,mat,s<0);w.rotation.y=s*-.4;r.wings.push(w);}}
 if(k==='owl'){put(r.handR,'hOwlProp',P,mat);r.handR.rotation.x=-.2;}
 // a warm point light travels with every hero form
 r.light=new THREE.PointLight(k==='robo'?0x80d8ff:k==='owl'?0xb0c0ff:0xffc060,0,9,1.6);r.light.position.set(0,2.2,.6);root.add(r.light);
 return r;}
const N_PARTS={fern:['nFernBody','nFernHead'],teo:['nTeoBody','nTeoHead'],bert:['nBertBody','nBertHead'],mira:['nMiraBody','nMiraHead'],sol:['nSolBody','nSolHead'],ivo:['nIvoBody','nIvoHead']};
export function makeAdult(k){const root=new THREE.Group(),mat=castMat({rim:0x4a3a48}),M=META.adult,P=ADULT_PAL[k],[b,h]=N_PARTS[k];
 const r=limbRig(root,M,{body:b,head:h,arm:'adArm',leg:'adLeg',pal:P,mat});r.kind='adult';r.who=k;
 if(k==='teo'){const box=new THREE.Group();box.position.set(0,1.2,.32);root.add(box);const bm=new THREE.Mesh(new THREE.BoxGeometry(.4,.3,.18),new THREE.MeshStandardMaterial({color:0x8a3a2a,roughness:.7}));box.add(bm);r.box=box;box.visible=false;}
 if(k==='juno')void 0;return r;}
// shadow creatures: puff / smudge / lurk / bellows / snuffer. Eyes are a separate material so they can blaze.
export function makeFoe(k){const root=new THREE.Group(),P=PAL[k],mat=castMat({rim:0x6a4a9a,glow:1}),eye=castMat({glow:2.2,rim:0});const body=G(root);const r={root,body,mat,eye,k,t:Math.random()*10,hurt:0,flee:0};
 if(k==='puff'){put(body,'fPuff',P,mat);put(body,'fPuffEyes',P,eye,false,false);r.h=1.1;}
 else if(k==='smudge'){put(body,'fSmudge',P,mat);put(body,'fSmudgeEyes',P,eye,false,false);r.arms=[];for(const s of[1,-1]){const a=G(body,s*.36,.6,.05);put(a,'fSmudgeArm',P,mat,s<0);r.arms.push(a);}r.h=1.4;}
 else if(k==='lurk'){put(body,'fLurk',P,mat);put(body,'fLurkEyes',P,eye,false,false);r.h=1.3;}
 else if(k==='bellows'){put(body,'fBellows',P,mat);put(body,'fBellowsEyes',P,eye,false,false);r.h=1.5;}
 else if(k==='snuffer'){put(body,'bRobe',P,mat);const hd=G(body,0,3.0,0);put(hd,'bHead',P,mat);put(hd,'bEyes',P,eye,false,false);r.head=hd;r.arms=[];
  for(const s of[1,-1]){const a=G(body,s*.62,2.6,0);put(a,'bArm',P,mat,s<0);r.arms.push(a);}r.h=4.6;}
 root.userData=r;return r;}

/* ------------------------------------------------------------------ animation */
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
// st: idle walk talk cheer wave sit worry ladle play dance | battle: ready strike cast guard hurt win | spd in m/s
export function pose(r,dt,st,spd=0,o={}){r.t+=dt;const t=r.t,k=10;const M=r.M,big=r.kind==='hero'?1.6:r.kind==='adult'?1.2:1;
 let lL=0,lR=0,aLx=0,aRx=0,aLz=.08,aRz=-.08,hipY=0,spX=0,spZ=0,nkX=0,nkY=0,hy=0,legSpread=0;
 if(st==='walk'){r.walk+=dt*spd*(r.kind==='kid'?3.6:2.6)/big;const s=Math.sin(r.walk);lL=s*.62;lR=-s*.62;aLx=-s*.55;aRx=s*.55;hy=Math.abs(Math.cos(r.walk))*.035*big;spX=.06;}
 else if(st==='talk'){aRx=-.5+Math.sin(t*3.2)*.25;aRz=-.25;nkX=Math.sin(t*2.1)*.06;nkY=Math.sin(t*1.3)*.15;}
 else if(st==='cheer'){aLx=-2.7+Math.sin(t*9)*.2;aRx=-2.7-Math.sin(t*9)*.2;aLz=.3;aRz=-.3;hy=Math.max(0,Math.sin(t*7))*.12*big;}
 else if(st==='wave'){aRx=-2.6;aRz=-.3+Math.sin(t*8)*.35;}
 else if(st==='sit'){lL=lR=-1.45;hipY=-M.hip*.42;aLx=aRx=-.4;}
 else if(st==='worry'){aLx=aRx=-.9;aLz=-.35;aRz=.35;nkX=.2;}
 else if(st==='ladle'){aRx=-1+Math.sin(t*4)*.4;aLx=-.6;}
 else if(st==='play'){aLx=aRx=-1.1;aLz=.5+Math.sin(t*3)*.3;aRz=-.5-Math.sin(t*3)*.3;nkY=Math.sin(t*1.5)*.2;}
 else if(st==='dance'){const s=Math.sin(t*6);aLx=-2+s*.6;aRx=-2-s*.6;spZ=s*.15;hy=Math.abs(s)*.08;nkY=s*.3;}
 else if(st==='ready'){lL=-.25;lR=.3;aLx=-.7;aRx=-.5;spX=.1;hy=Math.sin(t*2.4)*.02*big;legSpread=.12;}
 else if(st==='strike'){const p=o.p??0;aRx=-2.6+p*3.2;spX=.25;lL=-.5;lR=.4;legSpread=.15;}
 else if(st==='cast'){aLx=aRx=-1.8+Math.sin(t*10)*.1;aLz=.5;aRz=-.5;nkX=-.2;}
 else if(st==='guard'){aLx=-1.5;aLz=-.6;aRx=-.9;aRz=.5;spX=.15;legSpread=.18;lL=-.3;lR=.3;}
 else if(st==='hurt'){spX=-.35;aLx=aRx=.6;nkX=-.3;}
 else if(st==='win'){aRx=-2.9;aLx=-.3;hy=Math.max(0,Math.sin(t*5))*.08*big;}
 else{aLx=Math.sin(t*1.4)*.04;aRx=-Math.sin(t*1.4)*.04;hy=Math.sin(t*1.8)*.008*big;nkY=Math.sin(t*.7)*.12;}
 if(o.hold&&st!=='cheer'&&st!=='wave')aRx=Math.min(aRx,-.75)+Math.sin(t*2)*.05;
 r.lgL.rotation.x=damp(r.lgL.rotation.x,lL,k,dt);r.lgR.rotation.x=damp(r.lgR.rotation.x,lR,k,dt);r.lgL.rotation.z=damp(r.lgL.rotation.z,legSpread,k,dt);r.lgR.rotation.z=damp(r.lgR.rotation.z,-legSpread,k,dt);
 r.shL.rotation.x=damp(r.shL.rotation.x,aLx,k,dt);r.shR.rotation.x=damp(r.shR.rotation.x,aRx,st==='strike'?24:k,dt);r.shL.rotation.z=damp(r.shL.rotation.z,aLz,k,dt);r.shR.rotation.z=damp(r.shR.rotation.z,aRz,k,dt);
 r.spine.rotation.x=damp(r.spine.rotation.x,spX,k,dt);r.spine.rotation.z=damp(r.spine.rotation.z,spZ,k,dt);r.neck.rotation.x=damp(r.neck.rotation.x,nkX,k,dt);r.neck.rotation.y=damp(r.neck.rotation.y,nkY,6,dt);
 r.hips.position.y=damp(r.hips.position.y,M.hip+hipY+hy,14,dt);
 if(r.wings){const f=st==='cast'||st==='strike'?Math.sin(t*14)*.5:Math.sin(t*2)*.15;r.wings.forEach((w,i)=>w.rotation.y=(i?1:-1)*(.4+f));}}
export function animFoe(r,dt,o={}){r.t+=dt;const t=r.t,b=r.body;let s=1;
 if(r.k==='puff'){const bl=o.blow?1:0;s=1+Math.sin(t*3)*.04+bl*.12;b.scale.set(s,1/s*(1+bl*.05),s);b.rotation.z=Math.sin(t*1.7)*.08;b.position.y=.3+Math.sin(t*2.2)*.12;}
 else if(r.k==='smudge'){b.scale.set(1+Math.sin(t*4)*.03,1-Math.sin(t*4)*.03,1);r.arms.forEach((a,i)=>{a.rotation.z=(i?-1:1)*(.3+Math.sin(t*3+i)*.25+(o.blow?.8:0));a.rotation.x=o.blow?-1.2:Math.sin(t*2+i)*.2;});}
 else if(r.k==='lurk'){b.position.y=Math.abs(Math.sin(t*(o.blow?9:2)))*.06;b.rotation.x=o.blow?-.15:Math.sin(t*1.5)*.03;}
 else if(r.k==='bellows'){const inh=o.inhale?1:0;s=1+Math.sin(t*(inh?6:2))*.05+inh*.15-(o.blow?.12:0);b.scale.set(s,1+(s-1)*.6,s);}
 else if(r.k==='snuffer'){b.position.y=.2+Math.sin(t*1.1)*.15;b.rotation.y=Math.sin(t*.6)*.08;r.head.rotation.x=Math.sin(t*.9)*.08+(o.inhale?-.25:0);
  r.arms.forEach((a,i)=>{const up=o.inhale?-2.6:o.blow?-.8:-.2+Math.sin(t*1.3+i*2)*.15;a.rotation.x=damp(a.rotation.x,up,6,dt);a.rotation.z=(i?-1:1)*(.25+Math.sin(t*.8+i)*.08);});}
 if(r.hurt>0){r.hurt-=dt;b.position.x=Math.sin(r.hurt*50)*.08;r.mat.userData.U.uFlash.value=r.hurt*2;}else{b.position.x=0;r.mat.userData.U.uFlash.value=0;}
 r.eye.userData.U.uGlow.value=(o.inhale?4:2.2)+Math.sin(t*5)*.4;}
