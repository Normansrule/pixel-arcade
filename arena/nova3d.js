// NOVA ARENA — loader + rig for the Blender-made fighters in ../js/chars3d/nova.js (tools/blender/novakit.py).
// Three species share one joint set: AEGIS power armour (gold visor, chest plates, pauldrons, thruster pack) and the
// SKARN and VEYL aliens. Parts are rigid meshes with their pivot at a joint; one material per fighter tints the baked
// plate mask with the team colour, darkens the undersuit, and lights the light mask (suit lamps, thruster throats, eyes).
// Clips keyframed in Blender (run, crouch, melee, shield flare, death) are sampled and blended with procedural layers:
// two-bone IK holds the weapon, the torso aims, the legs follow the movement direction.
import * as THREE from '../vendor/three.module.min.js';
import {NOVA} from '../js/chars3d/nova.js';

const V=THREE.Vector3,Q=THREE.Quaternion;
export const RIG=NOVA.meta.rig,CLIPS=NOVA.meta.clips,JOINTS=NOVA.meta.joints;
export const SPECIES={aegis:{n:'AEGIS',skin:0x23262d,base:null,glow:null,shell:[.52,1.04,.44]},
 skarn:{n:'SKARN',skin:0x4b5340,base:0x6a5a3a,glow:0xffa030,shell:[.55,.92,.5]},
 veyl:{n:'VEYL',skin:0x3a3550,base:0x50406a,glow:0x60f0ff,shell:[.52,1.15,.44]}};
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
const GEO={};
// decode a part (quantised positions, int8 normals, AO, masks) into metres; mirror=true flips x for the left side
export function partGeo(name,mirror=false){const key=name+(mirror?'~':'');if(GEO[key])return GEO[key];const d=NOVA.parts[name];if(!d)return null;
 const n=d.n,q=new Int16Array(b64(d.p).buffer),N=new Int8Array(b64(d.N).buffer),A=b64(d.a),M=b64(d.m),E=b64(d.e),I=new Uint16Array(b64(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3),AO=new Float32Array(n),PM=new Float32Array(n),PE=new Float32Array(n),sx=mirror?-1:1;
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=(d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]))*d.S;NN[i*3+k]=N[i*3+k]/127;}P[i*3]*=sx;NN[i*3]*=sx;
  AO[i]=.32+.68*Math.pow(A[i]/255,.85);PM[i]=M[i]/255;PE[i]=E[i]/255;}
 let idx=I;if(mirror){idx=new Uint16Array(I.length);for(let i=0;i<I.length;i+=3){idx[i]=I[i];idx[i+1]=I[i+2];idx[i+2]=I[i+1];}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));
 g.setAttribute('ao',new THREE.BufferAttribute(AO,1));g.setAttribute('pm',new THREE.BufferAttribute(PM,1));g.setAttribute('pe',new THREE.BufferAttribute(PE,1));
 g.setIndex(new THREE.BufferAttribute(idx,1));g.computeBoundingSphere();GEO[key]=g;return g;}

// one standard material per fighter: plate colour by mask, AO from the bake, lights from the light mask, accent rim
export function suitMat(armor,under,glow,o={}){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5,metalness:.5,envMapIntensity:1.15,map:o.map||null,normalMap:o.normalMap||null,normalScale:new THREE.Vector2(.5,.5)});
 const U={uArm:{value:new THREE.Color(armor)},uUnd:{value:new THREE.Color(under)},uGlow:{value:new THREE.Color(glow).multiplyScalar(2.6)},uRimC:{value:new THREE.Color(glow)},uRimK:{value:o.rim??.6},uFlash:{value:0}};m.userData.U=U;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float ao,pm,pe;varying float vAO,vM,vE;varying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAO=ao;vM=pm;vE=pe;vOP=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uArm,uUnd,uGlow,uRimC;uniform float uRimK,uFlash;varying float vAO,vM,vE;varying vec3 vOP;')
   .replace('#include <color_fragment>','#include <color_fragment>\nfloat rib=.92+.08*sin(vOP.y*260.);diffuseColor.rgb*=mix(uUnd*rib,uArm,vM)*vAO;')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.78,.3,vM);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(.2,.62,vM);')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGlow*vE*(1.+uFlash*2.);')
   .replace('#include <opaque_fragment>','{float rf=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);outgoingLight+=uRimC*(pow(rf,3.)*1.3+pow(rf,8.)*1.8)*uRimK*(.4+.6*vM)+uRimC*uFlash*pow(rf,1.5)*2.;}\n#include <opaque_fragment>');};
 m.customProgramCacheKey=()=>'novasuit';return m;}

// sample a clip at time t (seconds) into a flat array (14 joints x 3 + hips y,z + root y,z,rx)
export function sample(name,t,out){const c=CLIPS[name],F=c.f,n=F.length-1;let x=t*c.fps;if(c.loop){x%=n;if(x<0)x+=n;}else x=Math.max(0,Math.min(n,x));const i=Math.min(n-1,Math.floor(x)),k=x-i,a=F[i],b=F[i+1];
 for(let j=0;j<a.length;j++)out[j]=a[j]+(b[j]-a[j])*k;return out;}
export const clipLen=name=>(CLIPS[name].f.length-1)/CLIPS[name].fps;
const NJ=JOINTS.length,SZ=NJ*3+5;
const tv=new V(),tv2=new V(),tv3=new V(),tq=new Q(),tq2=new Q(),te=new THREE.Euler(),DOWN=new V(0,-1,0);

// two-bone IK in the parent's space: shoulder group sh (child el), target T (parent space), pole P
export function ikArm(sh,el,L1,L2,T,P,w){const S=sh.position;tv.subVectors(T,S);let d=tv.length();d=Math.min(L1+L2-1e-3,Math.max(Math.abs(L1-L2)+1e-3,d));tv.normalize();
 const a1=Math.acos(Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))));tv2.copy(P).addScaledVector(tv,-P.dot(tv)).normalize();
 const u=tv3.copy(tv).multiplyScalar(Math.cos(a1)).addScaledVector(tv2,Math.sin(a1));tq.setFromUnitVectors(DOWN,u);
 // elbow: forearm direction from the elbow to the target, in the shoulder's frame
 const E=tv2.copy(S).addScaledVector(u,L1);const v=new V().subVectors(tv.multiplyScalar(d).add(S),E).normalize().applyQuaternion(tq2.copy(tq).invert());
 sh.quaternion.slerp(tq,w);el.quaternion.slerp(tq2.setFromUnitVectors(DOWN,v),w);}

export class NovaRig{
 constructor(species,armor,accent,o={}){this.sp=species;const R=RIG[species],SP=SPECIES[species];this.R=R;
  const armC=new THREE.Color(armor);if(SP.base)armC.lerp(new THREE.Color(SP.base),.35);
  this.mat=suitMat(armC,SP.skin,SP.glow??accent,{map:o.map,normalMap:o.normalMap});this.mats=[this.mat];
  this.root=new THREE.Group();this.body=new THREE.Group();this.root.add(this.body);this.J={};const J=this.J;
  const grp=(name,parent,off)=>{const g=new THREE.Group();g.name=name;if(off)g.position.set(off[0],off[1],off[2]);parent.add(g);J[name]=g;return g;};
  const mesh=(part,parent,mir,mat)=>{if(!part)return null;const g=partGeo(part,mir);if(!g)return null;const m=new THREE.Mesh(g,mat||this.mat);m.castShadow=true;parent.add(m);return m;};
  const off=R.off,P=R.parts;grp('hips',this.body,off.hips);mesh(P.hips,J.hips);grp('spine',J.hips,off.spine);mesh(P.spine,J.spine);grp('chest',J.spine,off.chest);mesh(P.chest,J.chest);
  grp('head',J.chest,off.head);mesh(P.head,J.head);
  for(const s of['L','R']){const sx=s==='L'?-1:1;grp('sh'+s,J.chest,[off.sh[0]*sx,off.sh[1],off.sh[2]]);mesh(P.sh,J['sh'+s],s==='L');grp('el'+s,J['sh'+s],off.el);mesh(P.el,J['el'+s],s==='L');
   grp('hand'+s,J['el'+s],off.hand);grp('th'+s,J.hips,[off.th[0]*sx,off.th[1],off.th[2]]);mesh(P.th,J['th'+s],s==='L');grp('kn'+s,J['th'+s],off.kn);mesh(P.kn,J['kn'+s],s==='L');grp('ft'+s,J['kn'+s],off.ft);mesh(P.ft,J['ft'+s],s==='L');}
  this.flames=[];
  if(species==='aegis'){// gold visor, pauldrons, gloves, thruster pack with flames
   this.visorMat=new THREE.MeshStandardMaterial({color:0xffb040,roughness:.06,metalness:1,emissive:0x6a3000,emissiveIntensity:.55,envMapIntensity:2.4});this.mats.push(this.visorMat);
   mesh('visor',J.head,false,this.visorMat);mesh('pack',J.chest);for(const s of['L','R']){const sx=s==='L'?-1:1;const p=mesh('pauld',J.chest,s==='L');p.position.set(off.sh[0]*sx,off.sh[1],off.sh[2]);this.J['pd'+s]=p;mesh('hand',J['hand'+s],s==='L');}
   const fg=new THREE.ConeGeometry(.055,.55,10,1,true);fg.translate(0,-.275,0);
   for(const sx of[-1,1]){const fl=new THREE.Mesh(fg,new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,1.3,.5),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));fl.position.set(sx*.085,-.335,.265);fl.visible=false;J.chest.add(fl);this.flames.push(fl);}}
  this.gunMount=new THREE.Group();J.chest.add(this.gunMount);this.gunMount.position.set(.1,-.06,-.24);this.gunMount.rotation.x=-((R.rest.hips||0)+(R.rest.spine||0)+(R.rest.chest||0));
  this.L1=Math.abs(off.el[1]);this.L2=Math.abs(off.hand[1]);
  // rest rotations (digitigrade legs, hunched spines)
  this.rest={};for(const j of JOINTS){const b=j.replace(/[LR]$/,'');this.rest[j]=R.rest[b]||0;}
  this.buf=new Float32Array(SZ);this.tmp=new Float32Array(SZ);this.out=new Float32Array(SZ);this.ph=0;this.clipT={melee:9,flare:9,death:0};this.wRun=0;this.wCrouch=0;this.hipYaw=0;}
 // pose all joints from a blended sample; returns nothing (writes the groups)
 _apply(o){const J=this.J;for(let i=0;i<NJ;i++){const j=JOINTS[i],g=J[j];g.rotation.set(o[i*3]+this.rest[j],o[i*3+1],o[i*3+2]);}
  const H=this.R.off.hips;J.hips.position.set(0,H[1]+o[NJ*3],o[NJ*3+1]);}
 mix(name,t,w){if(w<=.001)return;sample(name,t,this.tmp);const o=this.out;for(let i=0;i<SZ;i++)o[i]+=(this.tmp[i]-o[i])*w;}
 play(name){this.clipT[name]=0;}
}
