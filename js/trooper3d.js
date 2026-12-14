// Shared Blender parts for the merged, vertex-coloured soldier rigs (Dropzone, Iron Vanguard, Frontline Ops).
// Those rigs build each soldier from parts pushed through add(bone, geometry, matrix, colour, camo) and merge them into
// one skinned mesh; the parts here carry baked ambient occlusion in a colour attribute that assemble() multiplies in.
//   head(add,M4,o)      sculpted low-LOD head (js/chars3d/kit.js) with eyes, brows and an optional hairstyle
//   helmet(...)         high-cut ballistic helmet (tools/blender/troopkit.py), metres, head bone at the origin
//   limb(name,len,r)    low-poly cloth sleeve / trouser segments hanging from the joint, camo-ready wrap UVs
//   glove(side), boot() hand (wrist at origin, side 1 = left) and boot (ankle at origin) in metres
import * as THREE from '../vendor/three.module.min.js';
import {KIT} from './chars3d/kit.js';
import {TROOP} from './chars3d/troop.js';
import {geo} from './head3d.js';

const SPH=new Map();const sph=(r,a,b)=>{const k=r+'_'+a;if(!SPH.has(k))SPH.set(k,new THREE.SphereGeometry(r,a,b));return SPH.get(k);};
export const HEAD_HK=.1;
// o: {skin, hair (colour), hs (hairstyle name or null), y, z, hk, iris, brows}
export function head(add,M4,o){const hk=o.hk??HEAD_HK,y=o.y??.1,z=o.z??.012,sx=hk*.98,sy=hk*1.08,sz=hk*1.02,E=KIT.meta.eyeL;
 add('head',geo(KIT.headLo,'skin'),M4(0,y,z,0,0,0,sx,sy,sz),o.skin);
 for(const s of[1,-1]){const ex=s*E[0]*sx,ey=y+E[1]*sy,ez=z+E[2]*sz;add('head',sph(.0105,8,6),M4(ex,ey,ez-.006),0xd8d0c6);add('head',sph(.0058,6,5),M4(ex,ey,ez+.0025),o.iris??0x24180e);}
 if(o.brows!==false)add('head',geo(KIT.brows,'hair'),M4(0,y,z,0,0,0,sx,sy,sz),o.hair??0x2a2018);
 if(o.hs&&KIT.hair[o.hs])add('head',geo(KIT.hair[o.hs].m,'hair'),M4(0,y,z,0,0,0,sx*1.02,sy*1.02,sz*1.02),o.hair??0x2a2018);}
export const helmetGeo=()=>geo(TROOP.helmet,'acc');
export function limb(name,len,r){const d=TROOP[name+'Lo'],k=r/d.R,g=geo(d,'acc').clone().scale(k,len,k),p=g.attributes.position,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){uv[i*2]=Math.atan2(p.getX(i),p.getZ(i))/(2*Math.PI)+.5;uv[i*2+1]=-p.getY(i)/len*.8;}
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g;}
export const glove=side=>geo(side>0?TROOP.gloveL:TROOP.gloveR,'acc');
export const boot=()=>geo(TROOP.boot,'acc');
