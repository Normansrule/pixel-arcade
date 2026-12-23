// WILD QUEST — the Blender-built cast (js/chars3d/quest.js, tools/blender/questkit.py): decodes the sculpted rigid parts,
// colours them per character from a palette (slot colour x baked ambient occlusion, per-slot roughness/metalness, glow),
// and hangs them on the joints of a quest/rig.js skeleton. One material per character with a hit-flash uniform.
import * as THREE from '../vendor/three.module.min.js';
import {QUEST_KIT} from '../js/chars3d/quest.js';

const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=QUEST_KIT[name];if(!k)throw new Error('quest kit part missing: '+name);const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer),flat:!!k.f,lo:k.lo,hi:k.hi};DEC.set(name,d);return d;}
export const SLOT={MAIN:0,TRIM:1,SKIN:2,GLOW:3,HAIR:4,LEATH:5,BOOT:6,WHITE:7,DARK:8,METAL:9,CLOTH:10,MOSS:11,ALT:12};
// palette entry: [colour, roughness, metalness, emissive?]
const PC=new Map();
function pal(p){let o=PC.get(p);if(o)return o;o=p.map(e=>e?{c:new THREE.Color(e[0]),r:e[1]??.75,m:e[2]??0,e:e[3]!=null?new THREE.Color(e[3]):null}:null);PC.set(p,o);return o;}
const GC=new Map();
// geometry for one part: mirrored (right side) or not, coloured by a palette
export function partGeo(name,P0,mir=false,o={}){const key=name+'|'+(P0.id||'')+(mir?'m':'');if(GC.has(key))return GC.get(key);const d=decode(name),pl=pal(P0.slots),n=d.n,P=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3),E=new Float32Array(n*3),M=new Float32Array(n*2),sx=mir?-1:1;
 const y0=d.lo[1],yr=Math.max(.001,d.hi[1]-d.lo[1]),aoP=P0.aoPow??.9,mot=P0.mottle??0;
 for(let i=0;i<n;i++){P[i*3]*=sx;N[i*3]*=sx;const s=pl[d.S[i]]||pl[0],ao=.3+.7*Math.pow(d.A[i]/255,aoP);let g=ao*(.92+.16*(P[i*3+1]-y0)/yr);
  if(mot)g*=1+mot*Math.sin(P[i*3]*23+P[i*3+2]*17)*Math.sin(P[i*3+1]*19-P[i*3]*7);
  C[i*3]=s.c.r*g;C[i*3+1]=s.c.g*g;C[i*3+2]=s.c.b*g;M[i*2]=s.r;M[i*2+1]=s.m;if(s.e){const k=.6+.4*ao;E[i*3]=s.e.r*k;E[i*3+1]=s.e.g*k;E[i*3+2]=s.e.b*k;}}
 let I=d.I;if(mir){I=new Uint16Array(I.length);for(let i=0;i<I.length;i+=3){I[i]=d.I[i];I[i+1]=d.I[i+2];I[i+2]=d.I[i+1];}}
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
 g.setAttribute('emi',new THREE.BufferAttribute(E,3));g.setAttribute('mtl',new THREE.BufferAttribute(M,2));g.setIndex(new THREE.BufferAttribute(I,1));
 if(d.flat||o.flat){g=g.toNonIndexed();g.computeVertexNormals();}
 g.computeBoundingSphere();GC.set(key,g);return g;}
// the cast material: vertex colour, per-vertex roughness/metalness/emission, rim light, a hit flash and a glow gain
export function castMat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,transparent:!!o.opacity,opacity:o.opacity??1});
 const U={uFlash:{value:0},uGlow:{value:o.glow??1},uRim:{value:new THREE.Color(o.rim??0x2a2418)}};m.userData.U=U;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 emi;attribute vec2 mtl;varying vec3 vEmi;varying vec2 vMtl;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvEmi=emi;vMtl=mtl;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uFlash,uGlow;uniform vec3 uRim;varying vec3 vEmi;varying vec2 vMtl;')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vMtl.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMtl.y;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vEmi*uGlow+uRim*pow(fr,3.)+vec3(1.,.45,.3)*uFlash;}');};
 m.customProgramCacheKey=()=>'quest-cast'+(o.opacity?'t':'');return m;}
function put(parent,name,P0,mat,mir,o={}){const m=new THREE.Mesh(partGeo(name,P0,mir,o),mat);m.castShadow=true;m.receiveShadow=!!o.recv;parent.add(m);return m;}
const pair=(j,base,fn)=>{fn(j[base+'L'],false);fn(j[base+'R'],true);};

/* ---------------- palettes ---------------- */
// slots: MAIN TRIM SKIN GLOW HAIR LEATH BOOT WHITE DARK METAL CLOTH MOSS ALT
export const PAL={
 hero:{id:'hero',slots:[[0x2c7564,.86],[0xd8b060,.6,.2],[0xe0a882,.55],[0x40f0ff,.4,0,0x40f0ff],[0x5c3420,.5],[0x6e4428,.7],[0x4a2e1c,.68],[0xf4efe6,.35],[0x1a120c,.3],[0xc89a40,.32,.85],[0x9a3420,.9],[0x4a7a2a,.9],[0xb39a74,.9]]},
 brute:{id:'brute',mottle:.1,slots:[[0x5f7a3c,.8],[0xcbb08a,.65],[0x5f7a3c,.8],[0xffb030,.4,0,0xffa020],[0x3a2a1a,.9],[0x6a4a30,.9],[0x3a2a1a,.9],[0xe8dcc0,.5],[0x2e2418,.85],[0x8a8070,.5,.4],[0xa8301c,.7],[0x4e7a24,.95],[0x5f7a3c,.8]]},
 bruteRed:{id:'bruteRed',mottle:.1,slots:[[0x8a4a34,.8],[0xd8c090,.65],[0x8a4a34,.8],[0xff6030,.4,0,0xff5020],[0x3a2a1a,.9],[0x4a3020,.9],[0x3a2a1a,.9],[0xe8dcc0,.5],[0x2a1e14,.85],[0x8a8070,.5,.4],[0x2a2a2a,.7],[0x6a6a28,.95],[0x8a4a34,.8]]},
 archer:{id:'archer',mottle:.1,slots:[[0x6a6a44,.8],[0xd8c8a0,.6],[0x6a6a44,.8],[0xff7040,.4,0,0xff6030],[0x3a2a1a,.9],[0x5a3a24,.9],[0x3a2a1a,.9],[0xe8dcc0,.5],[0x241c14,.85],[0x8a8070,.5,.4],[0x34402c,.95],[0x4e6a24,.95],[0x6a6a44,.8]]},
 slime:{id:'slime',slots:[[0x48c060,.18,0,0x0a2a10],[0,.5],[0,.5],[0x9aff80,.3,0,0x6aff60],[0,.5],[0,.5],[0,.5],[0xffffff,.15],[0x0a140c,.2],[0,.5],[0,.5],[0x3a8a2a,.7],[0,.5]]},
 slimeBlue:{id:'slimeBlue',slots:[[0x3a8ad8,.15,0,0x081a30],[0,.5],[0,.5],[0x80d8ff,.3,0,0x60c0ff],[0,.5],[0,.5],[0,.5],[0xffffff,.15],[0x08101a,.2],[0,.5],[0,.5],[0x2a7a6a,.7],[0,.5]]},
 slimeFire:{id:'slimeFire',slots:[[0xe0502a,.2,0,0x501004],[0,.5],[0,.5],[0xffc040,.3,0,0xffa020],[0,.5],[0,.5],[0,.5],[0xfff4d0,.15],[0x1a0804,.2],[0,.5],[0,.5],[0x8a5a1a,.7],[0,.5]]},
 sentinel:{id:'sent',mottle:.08,aoPow:1.1,slots:[[0x7a776c,.92],[0x8e8a7c,.85],[0,.9],[0x30e8ff,.3,0,0x30e8ff],[0,.9],[0,.9],[0,.9],[0,.9],[0x34322e,.9],[0,.9],[0,.9],[0x46682a,.95],[0,.9]]},
 wTraveler:{id:'wT',slots:[[0,.5],[0x3a2a1a,.8],[0,.5],[0x40f0ff,.3,0,0x40f0ff],[0,.5],[0x4a2c18,.85],[0,.5],[0xdfe3e8,.22,.95],[0x9aa0a8,.35,.9],[0xb08a3a,.32,.9],[0,.5],[0,.5],[0,.5]]},
 wBroad:{id:'wB',slots:[[0,.5],[0x7a1a14,.8],[0,.5],[0x40f0ff,.3,0,0x40f0ff],[0,.5],[0x2a1a10,.85],[0,.5],[0xe8eaee,.2,.95],[0x6a7078,.35,.9],[0x8a8f98,.3,.9],[0,.5],[0,.5],[0,.5]]},
 wRune:{id:'wR',slots:[[0,.5],[0x2a3a4a,.6],[0,.5],[0x40f0ff,.3,0,0x40f0ff],[0,.5],[0x1a2a3a,.7],[0,.5],[0xcfe9ff,.18,.9],[0x223040,.3,.9],[0x9ab8d0,.3,.9],[0,.5],[0,.5],[0,.5]]},
 wSpear:{id:'wS',slots:[[0,.5],[0xd8b060,.7],[0,.5],[0,.5],[0,.5],[0x8a6038,.75],[0,.5],[0xb8bcc4,.3,.85],[0,.5],[0x6a6a70,.4,.8],[0,.5],[0,.5],[0,.5]]},
 wClub:{id:'wC',slots:[[0,.5],[0,.5],[0,.5],[0,.5],[0,.5],[0x5b3a1e,.92],[0,.5],[0x8a857a,.8],[0,.5],[0,.5],[0x8a2a1a,.9],[0,.5],[0,.5]]},
 wShield:{id:'wSh',slots:[[0,.5],[0xe8c070,.6,.3],[0,.5],[0,.5],[0,.5],[0x8a5a30,.78],[0,.5],[0,.5],[0x3a2a1c,.7,.3],[0x8b8f96,.35,.85],[0,.5],[0,.5],[0,.5]]}};

/* ---------------- dressing a rig ---------------- */
// hero: joint lengths must match quest/rig.js S.hero (sp .24, ch .28, ua .3, fa .27, th .44, sh .42)
export function dressHeroCast(r){const j=r.j,m=castMat({rim:0x30281c}),P=PAL.hero;r.mat=m;
 put(j.hips,'heroHips',P,m);put(j.spine,'heroSpine',P,m);put(j.chest,'heroChest',P,m);
 put(j.head,"heroHead",P,m).scale.setScalar(1.08);
 pair(j,'arm',(p,mir)=>put(p,'heroArmU',P,m,mir));put(j.armL,'heroPauldron',P,m);pair(j,'fore',(p,mir)=>put(p,'heroArmF',P,m,mir));
 pair(j,'leg',(p,mir)=>put(p,'heroThigh',P,m,mir));pair(j,'knee',(p,mir)=>put(p,'heroShin',P,m,mir));pair(j,'foot',(p,mir)=>put(p,'heroFoot',P,m,mir));}
// the realistic hero keeps only the cast's leather pauldron
export function heroPauldron(r){return put(r.j.armL,'heroPauldron',PAL.hero,castMat({rim:0x30281c}));}
// brute & archer share the brute skeleton (rig S.grunt)
export function dressBruteCast(r,archer,red){const j=r.j,P=archer?PAL.archer:red?PAL.bruteRed:PAL.brute,m=castMat({rim:0x1c2410});r.mat=m;
 put(j.hips,'bruteHips',P,m);put(j.spine,'bruteSpine',P,m);put(j.chest,'bruteChest',P,m);put(j.head,"bruteHead",P,m);
 const em=castMat({glow:1.6});r.eyeMat=em;put(j.head,"bruteEyes",P,em);
 r.eyes={set emissiveIntensity(v){em.userData.U.uGlow.value=v*.7;}};
 if(archer){put(j.head,"bruteHood",P,m);put(j.chest,'bruteQuiver',P,m);}
 pair(j,'arm',(p,mir)=>put(p,'bruteArmU',P,m,mir));if(!archer)put(j.armL,'brutePauldron',P,m);pair(j,'fore',(p,mir)=>put(p,'bruteArmF',P,m,mir));
 pair(j,'leg',(p,mir)=>put(p,'bruteThigh',P,m,mir));pair(j,'knee',(p,mir)=>put(p,'bruteShin',P,m,mir));pair(j,'foot',(p,mir)=>put(p,'bruteFoot',P,m,mir));}
// the stone sentinel (rig S.golem); its rune channels and eye are separate meshes so the game can pulse them
export function dressSentinelCast(r){const j=r.j,P=PAL.sentinel,m=castMat({rim:0x1a2420}),gm=castMat({glow:1});r.mat=m;r.glowMat=gm;
 put(j.hips,'sentHips',P,m);put(j.spine,'sentSpine',P,m);put(j.chest,'sentChest',P,m);r.core=put(j.chest,'sentChestGlow',P,gm);
 put(j.head,"sentHead",P,m);r.eye=put(j.head,"sentEye",P,gm);
 pair(j,'arm',(p,mir)=>put(p,'sentArmU',P,m,mir));pair(j,'fore',(p,mir)=>{put(p,'sentArmF',P,m,mir);put(p,'sentArmGlow',P,gm,mir);});
 pair(j,'leg',(p,mir)=>put(p,'sentThigh',P,m,mir));pair(j,'knee',(p,mir)=>put(p,'sentShin',P,m,mir));pair(j,'foot',(p,mir)=>put(p,'sentFoot',P,m,mir));
 r.glow.push({set emissiveIntensity(v){gm.userData.U.uGlow.value=v*.6;},get emissiveIntensity(){return gm.userData.U.uGlow.value/.6;}});}
// the bog slime: a squash-and-stretch blob (body + face + glowing core) on its own little rig
export function makeSlimeRig(variant='slime',size=1){const root=new THREE.Group(),body=new THREE.Group(),P=PAL[variant]||PAL.slime;root.add(body);body.scale.setScalar(size);
 const m=castMat({rim:P.slots[3][0],opacity:.9}),fm=castMat({});const core=castMat({glow:1.4});
 const b=new THREE.Mesh(partGeo('slimeBody',P),m);b.castShadow=true;b.renderOrder=2;const c=new THREE.Mesh(partGeo('slimeCore',P),core);
 const f=new THREE.Mesh(partGeo('slimeFace',P),fm);f.castShadow=true;body.add(c,b,f);
 return{kind:'slime',slime:true,root,body,mat:m,faceMat:fm,coreMat:core,size,j:{},glow:[],sq:0,sqv:0,ph:Math.random()*6};}
// weapons: grip at the origin, blade along +z (same frame as quest/rig.js makeSword)
const WTIP={wTraveler:[.18,1.05],wBroad:[.2,1.28],wRune:[.2,1.18],wSpear:[.3,1.55],wClub:[.3,.95]};
export function makeWeaponCast(name){const g=new THREE.Group();const m=castMat({});const w=put(g,name,PAL[name]||PAL.wTraveler,m);w.castShadow=true;const t=WTIP[name]||[.18,1];
 g.userData.base=new THREE.Vector3(0,0,t[0]);g.userData.tip=new THREE.Vector3(0,0,t[1]);g.userData.kind=name;g.userData.mat=m;return g;}
export function makeShieldCast(){const g=new THREE.Group();put(g,'wShield',PAL.wShield,castMat({}));return g;}
