// PLATFORM BRAWL — procedural fighter rigs: chunky toon proportions, ink outlines, expressive faces, pose library, squash & stretch, limb smears.
import * as THREE from '../vendor/three.module.min.js';
import {spring,wobble,idleLife} from '../js/anim/loose.js';
import {BRAWLERS,BRAWL_META} from '../js/chars3d/brawlers.js';
const V=THREE.Vector3;
const lerp=(a,b,k)=>a+(b-a)*k;

/* ---------- pose library (radians). sh = shoulder swing fwd, ab = arm out, el = elbow, hp = hip swing fwd, kn = knee, lean, twist, head, y = hip drop ---------- */
const P0={y:0,lean:0,twist:0,head:0,shL:0,shR:0,abL:.12,abR:.12,elL:.25,elR:.25,hpL:0,hpR:0,knL:.08,knR:.08,yaw:0};
const mk=o=>({...P0,...o});
export const POSES={
 idle:mk({y:-.06,lean:.12,shL:.35,shR:-.05,abL:.18,abR:.22,elL:1.3,elR:1.0,hpL:.28,hpR:-.22,knL:.42,knR:.3,twist:-.18}),
 crouch:mk({y:-.5,lean:.45,shL:.7,shR:.5,elL:1.4,elR:1.3,hpL:1.35,knL:2.2,hpR:.9,knR:2.0,abL:.25,abR:.25}),
 jumpUp:mk({lean:.05,hpL:1.0,knL:1.5,hpR:-.15,knR:.5,shL:-.35,shR:-.35,abL:.7,abR:.7,elL:.5,elR:.5,head:-.15}),
 fall:mk({lean:-.05,hpL:.45,knL:.75,hpR:.15,knR:.6,abL:1.0,abR:1.0,shL:.5,shR:.3,elL:.4,elR:.4}),
 shield:mk({y:-.2,lean:.2,shL:1.0,shR:.9,elL:1.8,elR:1.8,abL:.05,abR:.05,hpL:.45,knL:.7,hpR:-.25,knR:.45}),
 hurt:mk({lean:-.45,head:-.45,shL:-.7,shR:-.9,abL:1.25,abR:1.15,elL:.25,elR:.3,hpL:.55,knL:.7,hpR:-.35,knR:.25}),
 tumble:mk({lean:.3,abL:1.5,abR:1.4,shL:1.4,shR:-.6,elL:.3,elR:.2,hpL:1.1,knL:.6,hpR:-.6,knR:.9,head:.3}),
 down:mk({lean:-.2,abL:1.2,abR:1.0,shL:.2,shR:.4,elL:.4,elR:.3,hpL:.2,knL:.5,hpR:.05,knR:.2}),
 ledge:mk({lean:.15,shL:2.95,shR:2.95,abL:-.05,abR:-.05,elL:.15,elR:.15,hpL:.35,knL:.55,hpR:-.05,knR:.45,head:-.3}),
 climb:mk({y:-.3,lean:.7,hpL:1.5,knL:2.0,hpR:.4,knR:1.0,shL:1.2,shR:1.2,elL:.4,elR:.4}),
 dizzy:mk({lean:-.1,head:.35,shL:2.4,shR:2.4,abL:.6,abR:.6,elL:2.3,elR:2.3,hpL:.1,knL:.3,hpR:-.1,knR:.25}),
 hold:mk({lean:.25,shL:1.35,shR:1.35,elL:.7,elR:.7,abL:-.12,abR:-.12,hpL:.4,knL:.4,hpR:-.2,knR:.2}),
 helpless:mk({lean:.1,head:.2,abL:1.3,abR:1.3,shL:.9,shR:.9,elL:.6,elR:.6,hpL:.6,knL:1.1,hpR:.3,knR:1.0}),
 win:mk({lean:-.15,head:-.25,shL:3.0,shR:.4,abL:.35,abR:.4,elL:.1,elR:1.6,hpL:.1,knL:.1,hpR:-.15,knR:.15}),
 win2:mk({y:-.12,lean:.2,shL:1.6,shR:1.6,abL:.7,abR:.7,elL:1.9,elR:1.9,hpL:.6,knL:.7,hpR:-.4,knR:.5}),
 lose:mk({lean:.35,head:.5,shL:.1,shR:.1,abL:.1,abR:.1,elL:.1,elR:.1,hpL:.05,knL:.1,hpR:-.05,knR:.1}),
 jabW:mk({twist:-.4,shR:.3,elR:1.9,shL:.6,elL:1.4,hpL:.3,knL:.4,hpR:-.25,knR:.3}),
 jab:mk({twist:.35,lean:.2,shR:1.55,elR:.05,shL:.2,elL:1.6,hpL:.45,knL:.4,hpR:-.35,knR:.25}),
 punchW:mk({twist:-.65,lean:.05,shR:-.4,elR:2.1,shL:.8,elL:1.2,hpL:.35,knL:.35,hpR:-.35,knR:.25}),
 punch:mk({twist:.55,lean:.3,shL:1.55,elL:0,shR:-.4,elR:1.4,hpL:.7,knL:.45,hpR:-.5,knR:.1}),
 dashHit:mk({twist:.4,lean:.65,shR:1.6,elR:0,shL:-.8,elL:.6,hpL:1.0,knL:.7,hpR:-.8,knR:.3,y:-.15}),
 shoulder:mk({twist:-.8,lean:.6,shL:.2,shR:-.3,elL:2.0,elR:2.0,abL:.3,hpL:.9,knL:.7,hpR:-.7,knR:.2,y:-.2}),
 slash:mk({twist:.9,lean:.5,shR:2.0,abR:.7,elR:.1,shL:-.6,hpL:.9,knL:.8,hpR:-.6,knR:.3,y:-.25}),
 kickW:mk({lean:-.1,hpR:1.0,knR:2.1,shL:.6,shR:-.4,abL:.6,abR:.6,elL:.8,elR:.8,knL:.3}),
 kick:mk({lean:-.4,hpR:1.65,knR:0,shL:-.5,shR:.7,abL:.8,abR:.8,elL:.6,elR:.6,hpL:-.1,knL:.25}),
 dropkick:mk({lean:-.9,hpR:1.6,knR:0,hpL:1.5,knL:.1,shL:-.6,shR:-.6,abL:.9,abR:.9}),
 uppW:mk({y:-.3,lean:.4,shR:-.6,elR:1.9,knL:1.0,knR:1.0,hpL:.7,hpR:.5,shL:.5,elL:1.3}),
 upp:mk({y:.08,lean:-.25,shR:2.95,elR:.25,abR:.15,shL:-.5,elL:1,hpL:.15,knL:.2,hpR:-.35,knR:.15,head:-.35}),
 sweepLow:mk({y:-.55,lean:.5,hpR:1.55,knR:0,hpL:1.4,knL:2.2,shL:.9,shR:.3,abL:.4,abR:.9,elL:1,elR:.5}),
 dtiltPose:mk({y:-.5,lean:.55,shR:1.2,elR:.2,shL:.7,elL:1.2,hpL:1.4,knL:2.2,hpR:.9,knR:1.9}),
 smashW:mk({twist:-1.0,lean:-.2,shR:-1.0,elR:1.3,shL:.5,abR:.5,elL:1,hpL:.6,knL:.7,hpR:-.45,knR:.35,y:-.12}),
 smash:mk({twist:.75,lean:.5,shR:1.65,elR:.05,shL:1.45,elL:.15,hpL:1.0,knL:.55,hpR:-.75,knR:.12,y:-.18}),
 slam:mk({twist:.2,lean:.75,shR:1.0,elR:0,shL:1.0,elL:0,hpL:.9,knL:.8,hpR:-.5,knR:.3,y:-.3}),
 usmW:mk({y:-.45,lean:.5,shL:.3,shR:.3,elL:1.9,elR:1.9,knL:1.7,knR:1.7,hpL:1.05,hpR:1.05}),
 usm:mk({y:.15,lean:-.3,shL:3.05,shR:3.05,abL:.22,abR:.22,elL:.1,elR:.1,head:-.45,hpL:.1,hpR:-.15}),
 dsmW:mk({y:-.3,shL:.4,shR:.4,abL:1.4,abR:1.4,elL:.7,elR:.7,knL:1.2,knR:1.2,hpL:.8,hpR:.8}),
 dsm:mk({y:-.6,lean:.3,abL:1.6,abR:1.6,shL:.15,shR:.15,elL:0,elR:0,hpL:1.5,knL:2.2,hpR:-.7,knR:.1}),
 nairW:mk({hpL:.9,knL:1.6,hpR:.9,knR:1.6,shL:.5,shR:.5,elL:1.5,elR:1.5}),
 nair:mk({abL:1.35,abR:1.35,elL:.15,elR:.15,shL:.2,shR:.2,hpL:1.1,knL:.15,hpR:-.85,knR:.2}),
 fairW:mk({lean:-.25,shL:2.9,shR:2.9,elL:.5,elR:.5,hpL:.4,knL:1.2,hpR:.2,knR:1}),
 fair:mk({lean:.45,shL:1.0,shR:1.0,elL:.1,elR:.1,hpL:.8,knL:1.1,hpR:-.2,knR:.6}),
 bairW:mk({lean:.2,hpL:.6,knL:1.8,hpR:.5,knR:1.4,shL:.6,shR:.6,twist:-.3}),
 bair:mk({lean:.55,hpL:-1.45,knL:.05,hpR:.6,knR:1.4,shL:.6,shR:.5,twist:.45,head:-.2}),
 uairW:mk({hpL:.5,knL:1.4,hpR:.6,knR:1.6,shL:-.2,shR:-.2,abL:.6,abR:.6}),
 uair:mk({lean:-.6,hpR:2.7,knR:.1,hpL:.3,knL:1.3,shL:-.7,shR:-.7,abL:.9,abR:.9,elL:.3,elR:.3}),
 dairW:mk({hpL:1.2,knL:2.2,hpR:1.2,knR:2.2,shL:2.4,shR:2.4,elL:.3,elR:.3}),
 dair:mk({lean:.1,hpL:-.1,knL:0,hpR:.15,knR:0,shL:2.7,shR:2.7,abL:.4,abR:.4,elL:.1,elR:.1}),
 grabW:mk({lean:.1,shL:.5,shR:.5,elL:1.6,elR:1.6,hpL:.3,knL:.4}),
 grab:mk({lean:.35,shL:1.55,shR:1.55,elL:.15,elR:.15,abL:-.15,abR:-.15,hpL:.6,knL:.5,hpR:-.3,knR:.2}),
 throwF:mk({twist:.9,lean:.45,shL:1.9,shR:1.9,elL:.1,elR:.1,hpL:.7,knL:.4,hpR:-.4}),
 throwB:mk({twist:-1.2,lean:-.4,shL:2.5,shR:2.5,elL:.2,elR:.2,hpL:.2,hpR:-.5,knR:.4}),
 throwU:mk({lean:-.25,shL:3.05,shR:3.05,abL:.2,abR:.2,elL:.1,elR:.1,head:-.4,hpL:.2,knL:.3}),
 throwD:mk({y:-.35,lean:.7,shL:.5,shR:.5,elL:.2,elR:.2,hpL:1.1,knL:1.4,hpR:-.3,knR:.6}),
 castW:mk({twist:-.5,shR:-.2,elR:1.9,shL:-.2,elL:1.9,lean:-.1,hpL:.3,knL:.4,hpR:-.2}),
 cast:mk({twist:.15,shR:1.55,elR:.1,shL:1.4,elL:.25,abL:-.1,abR:-.1,lean:.2,hpL:.45,knL:.4,hpR:-.35,knR:.2}),
 throwStar:mk({twist:.7,lean:.3,shR:1.4,abR:.9,elR:.1,shL:-.3,elL:1.2,hpL:.5,knL:.4,hpR:-.4}),
 breath:mk({lean:.35,head:-.2,shL:1.2,shR:1.2,abL:.5,abR:.5,elL:1.4,elR:1.4,hpL:.6,knL:.6,hpR:-.4,knR:.3}),
 riseW:mk({y:-.4,knL:1.4,knR:1.4,hpL:.85,hpR:.85,shR:.3,shL:.3,elL:1.2,elR:1.2,lean:.3}),
 rise:mk({shR:3.0,elR:.1,shL:-.4,elL:.6,hpL:.7,knL:1.3,hpR:-.25,knR:.3,lean:-.15,head:-.3}),
 float:mk({shR:2.4,shL:2.4,abL:.6,abR:.6,elL:.2,elR:.2,hpL:.3,knL:.6,hpR:.1,knR:.5,lean:-.1}),
 jet:mk({lean:.1,shL:.5,shR:.5,abL:.9,abR:.9,elL:.4,elR:.4,hpL:.2,knL:.5,hpR:0,knR:.4}),
 spinW:mk({twist:-.6,abL:1.2,abR:1.2,shL:.3,shR:.3,elL:.4,elR:.4,hpL:.4,knL:.5}),
 spin:mk({abL:1.55,abR:1.55,shL:.25,shR:.25,elL:0,elR:0,hpL:.25,knL:.3,hpR:-.15,knR:.2,lean:.1}),
 lariat:mk({abL:1.5,abR:1.5,shL:.0,shR:.0,elL:0,elR:0,hpL:.45,knL:.6,hpR:-.3,knR:.3,lean:.2,y:-.1}),
 pound:mk({y:0,lean:.3,hpL:1.4,knL:2.3,hpR:1.4,knR:2.3,shL:2.6,shR:2.6,abL:.3,abR:.3,elL:.4,elR:.4}),
 counterW:mk({twist:-.3,shL:.9,shR:.5,elL:1.7,elR:2.0,lean:-.15,hpL:.4,knL:.5}),
 counter:mk({twist:-.5,shL:1.6,shR:.2,abL:.3,elL:.2,elR:1.8,lean:-.2,hpL:.5,knL:.5,hpR:-.3,knR:.3}),
 reflect:mk({abL:1.5,abR:1.5,shL:1.0,shR:1.0,elL:.2,elR:.2,lean:.05,hpL:.3,knL:.4}),
 parry:mk({twist:.5,lean:-.1,shL:1.9,abL:.5,elL:.9,shR:.3,elR:1.6,hpL:.5,knL:.5,hpR:-.35,knR:.3,y:-.1}),
 // taunts: a wind-up and two beats each
 tPoint:mk({lean:-.12,head:-.2,twist:.3,shR:2.9,abR:.25,elR:.05,shL:.3,abL:.75,elL:1.9,hpL:.2,knL:.15,hpR:-.2,knR:.2}),
 tPoint2:mk({lean:.2,head:.1,twist:-.25,shR:1.5,abR:-.1,elR:.1,shL:.3,abL:.75,elL:1.9,hpL:.45,knL:.5,hpR:-.3,knR:.2,y:-.08}),
 tFlex:mk({lean:-.15,head:-.25,shL:.2,shR:.2,abL:1.5,abR:1.5,elL:2.1,elR:2.1,hpL:.25,knL:.3,hpR:-.25,knR:.3,y:-.05}),
 tFlex2:mk({lean:.3,head:.1,shL:.9,shR:.9,abL:.75,abR:.75,elL:2.2,elR:2.2,hpL:.5,knL:.7,hpR:-.4,knR:.5,y:-.2}),
 tChestL:mk({lean:-.1,head:-.3,shL:1.0,abL:-.25,elL:2.3,shR:-.3,abR:.9,elR:.8,hpL:.25,knL:.3,hpR:-.25,knR:.3}),
 tChestR:mk({lean:-.1,head:-.3,shR:1.0,abR:-.25,elR:2.3,shL:-.3,abL:.9,elL:.8,hpL:.25,knL:.3,hpR:-.25,knR:.3}),
 tCross:mk({lean:-.2,head:.15,twist:-.35,shL:.9,shR:.9,abL:-.45,abR:-.45,elL:1.9,elR:1.9,hpL:.15,knL:.1,hpR:-.2,knR:.1}),
 tBeckon:mk({lean:-.05,twist:.3,shR:1.5,abR:.1,elR:1.5,shL:.2,abL:.5,elL:1.6,hpL:.3,knL:.3,hpR:-.25,knR:.25}),
 tBeckon2:mk({lean:-.05,twist:.3,shR:1.5,abR:.1,elR:.4,shL:.2,abL:.5,elL:1.6,hpL:.3,knL:.3,hpR:-.25,knR:.25}),
 tTwirl:mk({lean:-.1,head:-.2,shL:2.6,shR:2.6,abL:.7,abR:.7,elL:.3,elR:.3,hpL:.5,knL:1.0,hpR:-.1,knR:.2,y:.05}),
 tBow:mk({lean:.7,head:.3,shL:-.4,shR:1.2,abL:.6,abR:.1,elL:.3,elR:1.9,hpL:.3,knL:.3,hpR:-.3,knR:.2,y:-.1}),
 tPlant:mk({lean:-.12,head:-.2,shR:1.2,abR:.6,elR:.9,shL:2.9,abL:.3,elL:.1,hpL:.2,knL:.15,hpR:-.2,knR:.15}),
 tPlant2:mk({lean:.1,twist:.5,shR:1.7,abR:.2,elR:.1,shL:.4,abL:.8,elL:1.9,hpL:.6,knL:.6,hpR:-.4,knR:.2,y:-.1}),
 tRobotA:mk({shL:1.5,shR:-.2,elL:1.5,elR:1.5,abL:.2,abR:.2,head:-.1,twist:.35,hpL:.5,knL:.9,hpR:0,knR:.05}),
 tRobotB:mk({shR:1.5,shL:-.2,elL:1.5,elR:1.5,abL:.2,abR:.2,head:-.1,twist:-.35,hpR:.5,knR:.9,hpL:0,knL:.05}),
};
// taunt choreography per fighter: poses [wind-up, beat A, beat B], beats per second, optional whole-body spin
export const TAUNTS={bolt:{p:['crouch','tPoint','tPoint2'],r:2.2},granite:{p:['tFlex2','tChestL','tChestR'],r:5},vex:{p:['tBow','tCross','tCross'],r:1,vanish:1},nova:{p:['crouch','tTwirl','tTwirl'],r:1,spin:1},
 riptide:{p:['tPlant2','tPlant','tPlant'],r:1},ember:{p:['tFlex2','tBeckon','tBeckon2'],r:5,flare:1},kodiak:{p:['tFlex2','tFlex','tFlex2'],r:2.4},cog:{p:['crouch','tRobotA','tRobotB'],r:3.2,key:1}};

/* ---------- materials: one vertex-coloured toon-ish material per fighter + an ink hull ---------- */
// Every bone carries one sculpted part from the Blender brawler kit (vertex colour = palette slot x baked ambient occlusion,
// per-vertex emissive for the glow slot), so a fighter is ~24 draw calls with a dark inverted-hull outline.
const ZERO=new THREE.Color(0,0,0);
function rigMat(U,rough,metal){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:rough,metalness:metal,envMapIntensity:.85});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 emi;varying vec3 vEmi;').replace('#include <begin_vertex>','#include <begin_vertex>\nvEmi=emi;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vEmi;uniform vec3 uRimC,uFlC;uniform float uRimS,uFl,uGlow,uAmb;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.4);totalEmissiveRadiance+=vEmi*uGlow+diffuseColor.rgb*uAmb+uRimC*fr*uRimS+uFlC*uFl*(.5+fr);}');};
 m.customProgramCacheKey=()=>'brawlrig2';return m;}
function inkMat(U){const m=new THREE.MeshBasicMaterial({color:0x100e1a,side:THREE.BackSide});
 m.onBeforeCompile=sh=>{sh.uniforms.uInk=U.uInk;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uInk;').replace('#include <begin_vertex>','vec3 transformed=position+normal*uInk;');};
 m.customProgramCacheKey=()=>'brawlink';return m;}
function paint(g,c,e){g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,ca=new Float32Array(n*3),ea=new Float32Array(n*3);e=e||ZERO;
 for(let i=0;i<n;i++){ca[i*3]=c.r;ca[i*3+1]=c.g;ca[i*3+2]=c.b;ea[i*3]=e.r;ea[i*3+1]=e.g;ea[i*3+2]=e.b;}g.setAttribute('color',new THREE.BufferAttribute(ca,3));g.setAttribute('emi',new THREE.BufferAttribute(ea,3));return g;}

/* ---------- sculpted parts: decode the Blender kit (quantised positions, normals, baked AO, palette slot) ---------- */
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=BRAWLERS[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer),flat:!!k.f,lo:k.lo,hi:k.hi};DEC.set(name,d);return d;}
// SLOTS: suit trim skin glow hair glove boot white dark accent. pal = [{c,e}] per slot.
function partGeo(name,pal,mir){const d=decode(name);if(!d)return null;const n=d.n,P=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3),E=new Float32Array(n*3),sx=mir?-1:1;
 const y0=d.lo[1],yr=Math.max(.001,d.hi[1]-d.lo[1]);
 for(let i=0;i<n;i++){P[i*3]*=sx;N[i*3]*=sx;const s=pal[d.S[i]]||pal[0],ao=.34+.66*Math.pow(d.A[i]/255,.85),g=ao*(.9+.2*(P[i*3+1]-y0)/yr);
  C[i*3]=s.c.r*g;C[i*3+1]=s.c.g*g;C[i*3+2]=s.c.b*g;const e=s.e;if(e){const k=.55+.45*ao;E[i*3]=e.r*k;E[i*3+1]=e.g*k;E[i*3+2]=e.b*k;}}
 let I=d.I;if(mir){I=new Uint16Array(I.length);for(let i=0;i<I.length;i+=3){I[i]=d.I[i];I[i+1]=d.I[i+2];I[i+2]=d.I[i+1];}}
 const smooth=new THREE.BufferGeometry();smooth.setAttribute('position',new THREE.BufferAttribute(P,3));smooth.setAttribute('normal',new THREE.BufferAttribute(N,3));smooth.setIndex(new THREE.BufferAttribute(I,1));
 let g=smooth;if(d.flat){g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('emi',new THREE.BufferAttribute(E,3));g.setIndex(new THREE.BufferAttribute(I,1));g=g.toNonIndexed();g.computeVertexNormals();}
 else{g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('emi',new THREE.BufferAttribute(E,3));}
 g.computeBoundingSphere();smooth.boundingSphere=g.boundingSphere;return{g,ink:smooth};}

/* ---------- rig ---------- */
export function makeRig(def,alt=0){const L=def.look,K=alt?{...L,...L.alt}:L,H=def.Hh,id=def.id,M=BRAWL_META[id];
 const robot=L.build==='robot';
 const C=c=>new THREE.Color(c);
 const col={suit:C(K.suit),trim:C(K.trim),skin:C(K.skin),glow:C(K.glow),hair:C(K.hairC??K.suit),glove:C(K.glove??K.trim),boot:C(K.boot??K.trim),white:C(K.white??0xf2f3fa),dark:C(K.dark??0x1d1b28),acc:C(K.acc??0xffcf4a),pupil:C(0x15121e)};
 const GL=col.glow.clone().multiplyScalar(1.5),GD=col.glow.clone().multiplyScalar(.35);
 const hairE=K.hairGlow?col.hair.clone().multiplyScalar(K.hairGlow):null;
 const pal=[{c:col.suit},{c:col.trim},{c:col.skin},{c:GD,e:GL},{c:col.hair,e:hairE},{c:col.glove},{c:col.boot},{c:col.white},{c:col.dark},{c:col.acc,e:col.acc.clone().multiplyScalar(.12)}];
 const U={uRimC:{value:col.glow.clone().lerp(C(0xffffff),.55)},uRimS:{value:.42},uFl:{value:0},uFlC:{value:C(0xffffff)},uGlow:{value:1},uAmb:{value:.22},uInk:{value:H*.0125}};
 const mat=rigMat(U,K.rough??(robot?.36:.6),K.metal??(robot?.35:.03)),ink=inkMat(U);
 const solo=(par,g,c,e,x=0,y=0,z=0)=>{const m=new THREE.Mesh(paint(g,c,e),mat);m.position.set(x,y,z);m.userData.keep=1;par.add(m);return m;};
 const cap=(r,l,s=12)=>new THREE.CapsuleGeometry(r,Math.max(.001,l),4,s),sph=(r,a=14,b=10)=>new THREE.SphereGeometry(r,a,b);
 const put=(par,name,mir,shadow=true)=>{const G=partGeo(name,pal,mir);if(!G)return null;const m=new THREE.Mesh(G.g,mat);m.castShadow=shadow;par.add(m);const o=new THREE.Mesh(G.ink,ink);o.userData.ink=1;par.add(o);return m;};
 const side=(par,base,s)=>{const nm=id+base;if(s<0&&BRAWLERS[nm+'R'])return put(par,nm+'R',false);return put(par,nm,s<0);};

 const root=new THREE.Group(),yawG=new THREE.Group(),body=new THREE.Group(),pitchG=new THREE.Group(),inner=new THREE.Group();root.add(yawG);yawG.add(body);body.add(pitchG);pitchG.add(inner);
 const cy=H*.5;pitchG.position.y=cy;inner.position.y=-cy;const hr=M.hr;
 const hips=new THREE.Group();hips.position.y=M.leg;inner.add(hips);put(hips,id+'Hips');
 const torso=new THREE.Group();hips.add(torso);put(torso,id+'Torso');
 const neck=new THREE.Group();neck.position.y=M.torsoL;torso.add(neck);
 const head=new THREE.Group();head.position.y=M.headY;neck.add(head);put(head,id+'Head');
 const fx={flames:null,orb:null,scarfAnchor:null,tipObj:null,nozzles:[],tail:null,ears:[]};
 /* face: blinkable eyes, brows and a mouth, placed on the sculpted head */
 const fk=M.face||'face',E=M.eye||[.36,.1,.84,1],ex=E[0]*hr,ey=E[1]*hr,ez=E[2]*hr,es=E[3]||1;
 const face={eyes:null,brows:[],mouth:null,kind:fk,blink:2+Math.random()*2,ey:1,bw:0,mo:.6,browY:(M.brow??.48)*hr};
 const eg=new THREE.Group();eg.position.set(0,ey,0);head.add(eg);face.eyes=eg;
 for(const s of[-1,1]){
  if(fk==='visor'){solo(eg,new THREE.BoxGeometry(hr*.44*es,hr*.36*es,hr*.06),GD,GL.clone().multiplyScalar(1.5),s*ex,0,ez);}
  else if(fk==='mask'){const sl=solo(eg,sph(hr*.25*es,12,8).scale(1.25,.5,.4),C(0xffffff),GL.clone().multiplyScalar(1.7),s*ex,0,ez);sl.rotation.set(0,s*.42,-s*.22);}
  else if(fk==='glow'){const sl=solo(eg,sph(hr*.2*es,12,8).scale(1.15,.8,.5),GD,GL.clone().multiplyScalar(1.9),s*ex,0,ez);sl.rotation.set(0,s*.3,s*.25);}
  else if(fk==='bead'){solo(eg,sph(hr*.15*es,12,8).scale(1,1.1,.7),col.pupil,null,s*ex,0,ez);solo(eg,sph(hr*.045*es,8,6),C(0xffffff),C(0xffffff),s*ex+hr*.04,hr*.06,ez+hr*.09*es);}
  else{const w=solo(eg,sph(hr*.27*es,14,10).scale(.82,1.12,.5),col.white,col.white.clone().multiplyScalar(.12),s*ex,0,ez);w.rotation.y=s*.42;
   const ic=K.iris!=null?C(K.iris):null;if(ic){const ir=solo(eg,sph(hr*.19*es,12,8).scale(.85,1.12,.45),ic,ic.clone().multiplyScalar(.25),s*ex*.96,-hr*.02,ez+hr*.09*es);ir.rotation.y=s*.42;}
   const pu=solo(eg,sph(hr*(ic?.11:.15)*es,12,8).scale(.85,1.15,.45),col.pupil,null,s*ex*.95,-hr*.02,ez+hr*(ic?.13:.12)*es);pu.rotation.y=s*.42;solo(eg,sph(hr*.05*es,8,6),C(0xffffff),C(0xffffff),s*ex*.84+hr*.04,hr*.07,ez+hr*.16*es);}
  if(fk==='face'||fk==='bead'){const bc=K.browC!=null?C(K.browC):col.hair.clone().multiplyScalar(.6);const b=solo(head,new THREE.BoxGeometry(hr*.44,hr*.1,hr*.12),bc,K.hairGlow?bc.clone().multiplyScalar(.8):null,s*ex*1.05,face.browY,ez+hr*.02);b.rotation.y=s*.42;b.userData.s=s;face.brows.push(b);}}
 if(M.mouth&&(fk==='face'||fk==='bead')){face.mouth=solo(head,cap(hr*.075,hr*.2,8).rotateZ(Math.PI/2).scale(1,1,.5),C(0x3a1420),null,0,M.mouth[0]*hr,M.mouth[1]*hr+hr*.005);}
 // limbs
 const arm=s=>{const sh=new THREE.Group();sh.position.set(s*M.shX,M.shY,0);torso.add(sh);side(sh,'ArmU',s);const el=new THREE.Group();el.position.y=-M.upA;sh.add(el);side(el,'ArmF',s);
  const tip=new THREE.Object3D();tip.position.y=-M.hand;el.add(tip);return{sh,el,tip};};
 const aL=arm(1),aR=arm(-1);
 const legF=s=>{const hp=new THREE.Group();hp.position.set(s*M.hipX,0,0);hips.add(hp);side(hp,'Thigh',s);const kn=new THREE.Group();kn.position.y=-M.thigh;hp.add(kn);side(kn,'Shin',s);
  const tip=new THREE.Object3D();tip.position.set(0,-M.shin,M.foot);kn.add(tip);return{hp,kn,tip};};
 const lL=legF(1),lR=legF(-1);
 const bones={head,torso,hips,elR:aR.el,elL:aL.el,shR:aR.sh,shL:aL.sh,knR:lR.kn,knL:lL.kn,root};
 // signature gear from the kit: extra parts on their own pivots (flame hair, tail, trident, ears) and effect anchors
 for(const x of M.extra||[]){const g=new THREE.Group();g.position.fromArray(x.at||[0,0,0]);bones[x.bone].add(g);put(g,id+x.part,!!x.mir,x.shadow!==0);if(x.fx==='flames')fx.flames=g;else if(x.fx==='tail')fx.tail=g;else if(x.fx==='ear')fx.ears.push(g);else if(x.fx==='tip')fx.tipObj=g;else if(x.fx==='key')fx.key=g;g.userData.rest=g.rotation.clone();}
 const anchor=(b,p)=>{const o=new THREE.Object3D();o.position.fromArray(p);bones[b].add(o);return o;};
 if(M.scarf)fx.scarfAnchor=anchor('head',M.scarf);
 for(const p of M.nozzles||[])fx.nozzles.push(anchor('torso',p));
 if(M.orb)fx.orb=solo(root,sph(H*.075,16,12),GD,GL.clone().multiplyScalar(1.6));
 // shield bubble
 const shieldM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uC:{value:new THREE.Color(K.glow)},uA:{value:1}},
  vertexShader:'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform vec3 uC;uniform float uA;varying vec3 vN,vV;void main(){float f=pow(1.-abs(dot(vN,vV)),2.);gl_FragColor=vec4(uC*(.16+f*1.4)*uA,1.);}'});
 const shield=new THREE.Mesh(new THREE.SphereGeometry(H*.64,28,18),shieldM);shield.position.y=H*.5;shield.visible=false;root.add(shield);
 const st={pose:{...POSES.idle},vel:{},seed:Math.random()*6,phase:0,yaw:0,flip:0,yspin:0,squash:0,squashV:0,fade:1,lastSt:'',djT:0,rollT:0,mv:'',mt:-1,smear:0,stretch:0};
 let glowV=1;
 const rig={root,mat,ink,fx,face,shield,H,def,M,rimU:U,joints:{aL,aR,lL,lR,torso,head,neck,hips},state:st,
  limbs:{hR:aR,hL:aL,fR:lR,fL:lL},
  limb(n){return n==='hR'?aR.tip:n==='hL'?aL.tip:n==='fL'?lL.tip:lR.tip;},
  setPose(pz,k,dt){const P=st.pose,V=st.vel;if(!(dt>0)){for(const key in pz)P[key]=lerp(P[key],pz[key],k);return;}
   const R=k>=1?70:-Math.log(1-k)/dt;for(const key in pz){const r=spring(P[key],V[key]||0,pz[key],R*1.15*(PSOFT[key[0]+key[1]]??1),.58,dt);P[key]=r[0];V[key]=r[1];}},
  apply(){const pz=st.pose;inner.position.y=-cy+pz.y*H*.45;torso.rotation.set(pz.lean,pz.twist,0);head.rotation.set(pz.head,-pz.twist*.55,0);
   aL.sh.rotation.set(-pz.shL,0,pz.abL);aR.sh.rotation.set(-pz.shR,0,-pz.abR);aL.el.rotation.x=-pz.elL;aR.el.rotation.x=-pz.elR;
   lL.hp.rotation.set(-pz.hpL,0,.04);lR.hp.rotation.set(-pz.hpR,0,-.04);lL.kn.rotation.x=pz.knL;lR.kn.rotation.x=pz.knR;},
  squash(a){st.squashV-=a;},
  setGlow(v){if(Math.abs(v-glowV)>.01){glowV=v;U.uGlow.value=v;}},
  setFade(a){if(Math.abs(a-st.fade)<.01)return;st.fade=a;mat.transparent=a<.99;mat.opacity=a;mat.depthWrite=a>.99;ink.visible=a>.99;},
 };
 return rig;}

/* ---------- per-frame animation from simulation state ---------- */
const tmp=new V();
const HURT=new Set(['stun','tumble','held','down']);
const PSOFT={le:.85,tw:.85,he:.58,sh:.72,ab:.72,el:.58,ha:.9};
export function animate(rig,f,dt,time){const st=rig.state,H=rig.H,P=POSES;let tgt=P.idle,k=Math.min(1,dt*16),flipT=null,yspinT=0,lie=0;
 const sp=Math.abs(f.vx);if(f.st!==st.lastSt){if(f.st==='air'&&st.lastSt==='jsq')rig.squash(-.26);if(f.st==='stun'||f.st==='tumble')rig.squash(.22);st.lastSt=f.st;}
 switch(f.st){
  case 'idle':case 'land':case 'sdrop':case 'revive':{tgt=P.idle;if(f.st==='land'&&f.lag>6){tgt=P.crouch;break;}
   const L=idleLife(time,st.seed),I=P.idle;// breathing, weight shift, restless hands
   tgt={...I,y:I.y-Math.abs(L.shift)*.02+L.breath*.008,lean:I.lean-L.breath*.03,twist:I.twist+L.sway*.1,head:I.head+L.look*.08,shL:I.shL+L.hand*.12,shR:I.shR-wobble(time,st.seed+5,1.2)*.12,
    elL:I.elL+wobble(time,st.seed+9)*.15,elR:I.elR+L.hand*.12,abL:I.abL+L.breath*.04,abR:I.abR+L.breath*.04,hpL:I.hpL+L.shift*.08,knL:I.knL+Math.max(0,L.shift)*.14,hpR:I.hpR-L.shift*.06,knR:I.knR+Math.max(0,-L.shift)*.14};break;}
  case 'walk':case 'run':{const run=f.st==='run';st.phase+=dt*(run?13:9)*Math.min(1.2,.4+sp/(run?f.def.run:f.def.walk)*.7);const s=Math.sin(st.phase),c=Math.cos(st.phase),A=run?1.0:.6;
   tgt={...P0,y:-.08+Math.abs(c)*.07*(run?1.4:1),lean:run?.45:.15,head:run?-.22:0,hpL:s*A+.15,hpR:-s*A+.15,knL:(c>0?c*1.4:.15)*A+.2,knR:(c<0?-c*1.4:.15)*A+.2,shL:-s*A*.9+.2,shR:s*A*.9+.2,elL:run?1.5:.6,elR:run?1.5:.6,abL:.12,abR:.12,twist:s*.18};k=Math.min(1,dt*22);break;}
  case 'crouch':case 'jsq':tgt=P.crouch;k=Math.min(1,dt*30);break;
  case 'air':tgt=f.vy+f.ky>0?P.jumpUp:P.fall;if(st.djT>0)flipT=(1-st.djT/.45)*Math.PI*2;break;
  case 'helpless':tgt=P.helpless;break;
  case 'shield':case 'sstun':tgt=f.parryT>0?P.parry:P.shield;k=Math.min(1,dt*30);break;
  case 'stun':tgt=P.hurt;k=Math.min(1,dt*40);break;
  case 'tumble':tgt=P.tumble;flipT=st.flip+dt*Math.min(16,4+Math.hypot(f.kx,f.ky)*25)*(f.kx*f.face>0?-1:1);break;
  case 'down':tgt=P.down;lie=1;break;
  case 'getup':case 'tech':tgt=f.dodgeDir?P.pound:P.crouch;if(f.dodgeDir)flipT=(f.t/30)*Math.PI*2*(f.dodgeDir*f.face>0?1:-1);break;
  case 'dodge':tgt=P.crouch;break;
  case 'roll':tgt=P.pound;flipT=Math.min(1,f.t/24)*Math.PI*2*(f.dodgeDir*f.face>0?1:-1);break;
  case 'adodge':tgt=P.nairW;break;
  case 'ledge':tgt=P.ledge;break;
  case 'lget':tgt=f.sub==='roll'?P.pound:P.climb;k=Math.min(1,dt*24);break;
  case 'hold':tgt=P.hold;if(f.pumT>8)tgt=P.slam;break;
  case 'held':tgt=P.hurt;break;
  case 'throw':{const T=f.thr;tgt=P[T&&T.p]||P.throwF;if(f.thrK==='b')yspinT=Math.min(1,f.t/(T?T.rel:12))*Math.PI;k=Math.min(1,dt*20);if(f.thrK==='u'&&f.t<(T?T.rel:12))flipT=0;break;}
  case 'dizzy':tgt=P.dizzy;break;
  case 'taunt':{const T=TAUNTS[f.def.id]||TAUNTS.bolt,tt=f.t/60;tgt=P[T.p[tt<.16?0:1+(Math.floor((tt-.16)*T.r)&1)]];k=Math.min(1,dt*18);if(T.spin&&tt>.16)yspinT=Math.min(1,(tt-.16)/.75)*Math.PI*2;break;}
  case 'win':tgt=f.winPose===1?P.win2:P.win;k=Math.min(1,dt*6);if(f.winPose===1)tgt={...tgt,y:tgt.y+Math.abs(Math.sin(time*5))*.12};break;
  case 'lose':tgt=P.lose;k=Math.min(1,dt*4);break;
  case 'atk':{const m=f.move;if(!m)break;const p=m.p||['punchW','punch'];const first=m.h.length?Math.min(...m.h.map(h=>h.s)):(m.sp&&(m.sp.at||m.sp.a))||6;
   const last=m.h.length?Math.max(...m.h.map(h=>Math.min(h.e,m.f))):first+6;
   // anticipation squash on wind-up, stretch on release, limb smear while the hitbox is out
   if(st.mv!==f.mname||f.mt<st.mt){st.mv=f.mname;rig.squash(.16);}
   if(f.mt>=first&&st.mt<first)rig.squash(-.24);st.mt=f.mt;
   const active=m.h.some(h=>f.mt>=h.s-1&&f.mt<=h.e+1&&!h.grab);st.smear=active?1:st.smear;
   if(f.mt<first)tgt=P[p[0]]||P.idle;else if(f.mt<=last+Math.max(4,(m.f-last)*.4))tgt=P[p[1]]||P.punch;else tgt=f.ground?P.idle:P.fall;
   k=Math.min(1,dt*(f.mt<first?24:50));
   if(m.spin&&f.mt>=m.spin.s&&f.mt<=m.spin.e+2){const q=Math.min(1,(f.mt-m.spin.s)/(m.spin.e-m.spin.s));if(m.spin.y)yspinT=q*Math.PI*2*m.spin.n;else flipT=q*Math.PI*2*m.spin.n;}
   if(m.ys&&f.mt>=m.ys.s&&f.mt<=m.ys.e)yspinT=(f.mt-m.ys.s)/(m.ys.e-m.ys.s)*Math.PI*2*m.ys.n;
   if(m.name==='nair'&&f.mt>4&&f.mt<20)flipT=(f.mt-4)/16*Math.PI*2*(f.def.id==='vex'?1:0);
   if(f.charging){tgt={...tgt};tgt.y=(tgt.y||0)-.1+Math.sin(time*40)*.025;}
   if(m.sp&&m.sp.kind==='pound'&&f.mt>=m.sp.stall)tgt=P.pound;
   break;}
  case 'dead':case 'out':break;
 }
 if(f.st!=='atk'){st.mv='';st.mt=-1;}
 if(f.st==='idle'||f.st==='revive'){const b=Math.sin(time*2.6+f.slot)*.025;tgt={...tgt,y:tgt.y+b,shL:tgt.shL+b,shR:tgt.shR-b,head:tgt.head-b};}
 rig.setPose(tgt,k,dt);rig.apply();
 // limb smear: the striking limb stretches along itself for the active frames, then snaps back
 st.smear=Math.max(0,st.smear-dt*7);for(const n in rig.limbs){const L=rig.limbs[n],g=L.sh||L.hp;const on=f.st==='atk'&&f.move&&(f.move.lb||'hR')===n;const s=on?st.smear:0;g.scale.set(1-s*.12,1+s*.42,1-s*.12);}
 // facing / spins
 const faceYaw=f.face>0?Math.PI/2-.55:-Math.PI/2+.55;let dy=faceYaw-st.yaw;st.yaw+=dy*Math.min(1,dt*(f.st==='atk'||f.st==='throw'?30:18));
 st.yspin=yspinT?yspinT:st.yspin*(1-Math.min(1,dt*20));
 rig.root.children[0].rotation.y=st.yaw+st.yspin*(f.face);
 if(flipT!==null)st.flip=flipT;else{st.flip=st.flip%(Math.PI*2);if(st.flip>Math.PI)st.flip-=Math.PI*2;if(st.flip<-Math.PI)st.flip+=Math.PI*2;st.flip*=1-Math.min(1,dt*14);}
 const pitch=rig.root.children[0].children[0].children[0];pitch.rotation.x=st.flip+(lie?-1.45:0);
 const bodyG=rig.root.children[0].children[0];bodyG.position.y=lie?-H*.38:0;
 // squash & stretch spring (+ velocity stretch while launched)
 st.squashV+=(-st.squash*260-st.squashV*15)*dt;st.squash+=st.squashV*dt;st.squash=Math.max(-.38,Math.min(.38,st.squash));
 const launch=(f.st==='tumble'||f.st==='stun')?Math.min(.28,Math.hypot(f.kx,f.ky)*.45):0;st.stretch+=(launch-st.stretch)*Math.min(1,dt*12);
 const sq=st.squash-st.stretch;bodyG.scale.set(1-sq*.5,1+sq,1-sq*.5);
 if(st.djT>0)st.djT-=dt;
 // face: blinks and expressions read the fight state
 const F=rig.face;if(F&&F.eyes){let ey=1,bw=.05,mo=.55;
  if(f.st==='atk'||f.st==='hold'||f.st==='throw'||f.st==='grab'){ey=.78;bw=.5;mo=.9;}
  if(f.charging){ey=.55;bw=.65;mo=1.2;}
  if(HURT.has(f.st)){ey=.18;bw=-.45;mo=1.7;}
  if(f.st==='dizzy'||f.st==='helpless'){ey=1.25;bw=-.5;mo=1.3;}
  if(f.st==='shield'||f.st==='sstun'){ey=.7;bw=.3;mo=.5;}
  if(f.st==='win'||f.st==='taunt'){ey=.32;bw=-.25;mo=1.7;}if(f.st==='lose'){ey=.55;bw=-.6;mo=.35;}
  F.blink-=dt;if(F.blink<0){if(F.blink<-.12)F.blink=2+Math.random()*3;else ey*=.08;}
  const kk=Math.min(1,dt*22);F.ey+=(ey-F.ey)*kk;F.bw+=(bw-F.bw)*kk;F.mo+=(mo-F.mo)*kk;
  F.eyes.scale.y=Math.max(.05,F.ey);for(const b of F.brows){b.rotation.z=b.userData.s*F.bw;b.position.y=F.browY+rig.M.hr*((F.bw<0?-F.bw*.25:0)-(F.bw>0?F.bw*.12:0));}
  if(F.mouth)F.mouth.scale.set(1/Math.max(.7,F.mo*.8),Math.max(.4,F.mo),1);}
 // signature fx
 const fx=rig.fx,tn=f.st==='taunt'?TAUNTS[f.def.id]:null;
 if(fx.flames){const fl=fx.flames,big=(f.st==='atk'?.25:0)+(tn&&tn.flare?.55:0)+(f.charging?.3:0);fl.scale.set(1+Math.sin(time*13)*.08+big*.2,1+Math.sin(time*18)*.16+Math.sin(time*31+2)*.06+big,1+Math.sin(time*11+1)*.06+big*.2);fl.rotation.set(-Math.min(.5,sp*1.6)+Math.sin(time*7)*.05,0,Math.sin(time*9)*.07);}
 if(fx.tail){const tl=fx.tail,air=f.ground?0:1;tl.rotation.set(Math.sin(time*2.4+st.seed)*.1-Math.min(.5,sp*1.4)+air*Math.max(-.5,Math.min(.6,(f.vy||0)*2)),Math.sin(time*3.1+st.seed)*(.28+Math.min(.3,sp)),0);}
 if(fx.key){fx.key.rotation.z+=dt*(1.6+sp*30+(f.st==='atk'?9:0)+(tn?22:0)+(f.charging?16:0));}
 if(fx.orb){const hp=rig.limb('hR');hp.getWorldPosition(tmp);rig.root.worldToLocal(tmp);const tx=tmp.x+Math.sin(time*2)*.1,ty=tmp.y+.25+Math.sin(time*3)*.08;fx.orb.position.x+=(tx-fx.orb.position.x)*Math.min(1,dt*10);fx.orb.position.y+=(ty-fx.orb.position.y)*Math.min(1,dt*10);fx.orb.position.z=tmp.z+.1;
  const s=f.charging&&f.mname==='nspec'?1+f.chg*2.2:1;fx.orb.scale.setScalar(s);}
}
