// STARWARDEN — loader for the Blender-made characters and exotic weapons in ../js/chars3d/wardens.js
// (tools/blender/wardenkit.py). Parts are rigid meshes with their pivot at a joint; each vertex carries baked AO and three
// masks: m (armour plate / weapon finish), e (lights) and c (accent trim / cloth emblem). One patched standard material per
// actor tints the masks (armour, undersuit, glow, accent) and adds a rim light and a hit flash; cloth gets its own
// double-sided material with the emblem in the accent colour.
import * as THREE from '../vendor/three.module.min.js';
import {WARDENS} from '../js/chars3d/wardens.js';

export const KIT=WARDENS.parts,META=WARDENS.meta,RIGS=META.rig,MUZZLE=META.muzzle;
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
const GEO={};
// decode a part into metres; mirror=true flips x (the left side of a symmetric pair)
export function partGeo(name,mirror=false){const key=name+(mirror?'~':'');if(GEO[key])return GEO[key];const d=KIT[name];if(!d)throw new Error('wardens: no part '+name);
 const n=d.n,q=new Int16Array(b64(d.p).buffer),N=new Int8Array(b64(d.N).buffer),A=b64(d.a),M=b64(d.m),E=b64(d.e),Cc=b64(d.c),I=new Uint16Array(b64(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3),AO=new Float32Array(n),PM=new Float32Array(n),PE=new Float32Array(n),PC=new Float32Array(n),sx=mirror?-1:1;
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=(d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]))*d.S;NN[i*3+k]=N[i*3+k]/127;}P[i*3]*=sx;NN[i*3]*=sx;
  AO[i]=.3+.7*Math.pow(A[i]/255,.8);PM[i]=M[i]/255;PE[i]=E[i]/255;PC[i]=Cc[i]/255;}
 let idx=I;if(mirror){idx=new Uint16Array(I.length);for(let i=0;i<I.length;i+=3){idx[i]=I[i];idx[i+1]=I[i+2];idx[i+2]=I[i+1];}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));
 g.setAttribute('ao',new THREE.BufferAttribute(AO,1));g.setAttribute('pm',new THREE.BufferAttribute(PM,1));g.setAttribute('pe',new THREE.BufferAttribute(PE,1));g.setAttribute('pc',new THREE.BufferAttribute(PC,1));
 g.setIndex(new THREE.BufferAttribute(idx,1));
 // a few kit vertices (cone tips, decimated seams) carry no normal: rebuild smooth normals for those parts
 let z=0;for(let i=0;i<n;i++)if(Math.abs(NN[i*3])+Math.abs(NN[i*3+1])+Math.abs(NN[i*3+2])<.3)z++;if(z)g.computeVertexNormals();
 g.computeBoundingSphere();GEO[key]=g;return g;}

const VS_HEAD='#include <common>\nattribute float ao,pm,pe,pc;varying float vAO,vM,vE,vC;varying vec3 vOP;';
const VS_BODY='#include <begin_vertex>\nvAO=ao;vM=pm;vE=pe;vC=pc;vOP=position;';
// o: {armor,under,glow,accent,rim,metal:[under,plate],rough:[under,plate],panel(normal map),cloth}
export function wardenMat(o){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5,metalness:.5,envMapIntensity:.95,normalMap:o.panel||null,normalScale:new THREE.Vector2(.45,.45),side:o.cloth?THREE.DoubleSide:THREE.FrontSide});
 const C=v=>new THREE.Color(v);const U={uArm:{value:C(o.armor)},uUnd:{value:C(o.under)},uGlow:{value:C(o.glow).multiplyScalar(o.glowK??2.6)},uAcc:{value:C(o.accent??0xd8a640)},
  uRimC:{value:C(o.rimC??o.glow)},uRimK:{value:o.rim??.5},uFlash:{value:0},uMet:{value:new THREE.Vector2(...(o.metal||[.22,.55]))},uRgh:{value:new THREE.Vector2(...(o.rough||[.8,.36]))},uFade:{value:0},uAccM:{value:o.accM??(o.cloth?.1:.95)}};
 m.userData.U=U;const cloth=!!o.cloth;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>',VS_HEAD).replace('#include <begin_vertex>',VS_BODY);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uArm,uUnd,uGlow,uAcc,uRimC;uniform float uRimK,uFlash,uFade,uAccM;uniform vec2 uMet,uRgh;varying float vAO,vM,vE,vC;varying vec3 vOP;')
   .replace('#include <color_fragment>','#include <color_fragment>\n'+(cloth?'float wv=.9+.1*sin(vOP.x*420.)*sin(vOP.y*380.);diffuseColor.rgb*=mix(uUnd*wv,uAcc,vC)*vAO;':'float rib=.93+.07*sin(vOP.y*260.);diffuseColor.rgb*=mix(mix(uUnd*rib,uArm,vM),uAcc,vC)*vAO;'))
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(uRgh.x,uRgh.y,vM),mix(.82,.26,uAccM),vC);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(mix(uMet.x,uMet.y,vM),uAccM,vC);')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGlow*vE*(1.+uFlash*1.5)+uGlow*uFade*.6;')
   .replace('#include <opaque_fragment>','{float rf=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);outgoingLight+=uRimC*(pow(rf,3.)*1.1+pow(rf,8.)*1.4)*uRimK*(.4+.6*vM)*vAO+uRimC*uFlash*(.35+pow(rf,1.5)*2.);}\n#include <opaque_fragment>');};
 m.customProgramCacheKey=()=>cloth?'wardencloth':'wardensuit';return m;}

export function mesh(name,mat,mirror=false,shadow=true){const o=new THREE.Mesh(partGeo(name,mirror),mat);o.castShadow=shadow;o.receiveShadow=false;return o;}
// a joint group with an optional part
export function joint(parent,off,part,mat,mirror=false){const g=new THREE.Group();if(off)g.position.set(off[0]*(mirror?-1:1),off[1],off[2]);parent.add(g);if(part)g.add(mesh(part,mat,mirror));return g;}

/* exotic weapon models */
const XFIN={sunspire:{fin:0xd8a640,dark:0x2a2420,acc:0xfff0c0},galeheart:{fin:0x6a7890,dark:0x1c2230,acc:0xc8d8ff},halcyon:{fin:0xe8e2d2,dark:0x3a3a40,acc:0xd8a640},
 whisper:{fin:0x2a2236,dark:0x121018,acc:0x9a8ab8},cataclysm:{fin:0x8a3a24,dark:0x24201e,acc:0xd8a640},riftmaw:{fin:0x3a2a4a,dark:0x15121a,acc:0xb8a0d8}};
export function exoticModel(x,glowHex){const f=XFIN[x];if(!f||!KIT['x_'+x])return null;const m=wardenMat({armor:f.fin,under:f.dark,glow:glowHex,accent:f.acc,rim:.25,metal:[.6,.75],rough:[.42,.24],glowK:2.2});
 const g=new THREE.Group();const o=mesh('x_'+x,m);g.add(o);const mz=MUZZLE['x_'+x];g.userData={muzzle:new THREE.Vector3(mz[0],mz[1],mz[2]),mat:m};return g;}
