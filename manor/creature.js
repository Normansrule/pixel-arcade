// HOLLOW MANOR — the Mourner's body: a rig built from the Blender horror kit (js/chars3d/stalker.js, made by
// tools/blender/horrorkit.py). Each sculpted part is decoded once into a geometry whose vertex colours carry the baked
// ambient occlusion and the palette slot (grey flesh, cracked porcelain, burial cloth, hollows, nails). Right limbs are the
// left ones mirrored. pose(rig,o) drives the joints: a lurching, dragging gait, a tilted twitching head, a hanging jaw and
// the slow two-handed reach.
import * as THREE from '../vendor/three.module.min.js';
import {STALKER,STALKER_META as MT} from '../js/chars3d/stalker.js';
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
// flesh, porcelain, cloth, hollow, nail
const PAL=[[.17,.15,.145],[.62,.58,.52],[.022,.02,.024],[.006,.004,.004],[.09,.07,.055]];
const CACHE=new Map();
function geo(name){if(CACHE.has(name))return CACHE.get(name);const d=STALKER[name],n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),S=raw(d.s),I=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3),C=new Float32Array(n*3);
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
  const s=S[i],c=PAL[s]||PAL[0],ao=.22+.78*Math.pow(A[i]/255,1.15),x=P[i*3],y=P[i*3+1],z=P[i*3+2];
  // mottled skin, grime on the porcelain, faint weave on the cloth
  const mot=s===0?1+.18*Math.sin(x*41+y*13)*Math.sin(y*37-z*29):s===1?1-.22*Math.max(0,Math.sin(x*90+y*31)*Math.sin(y*70))-.15*Math.max(0,.2-y):s===2?1+.12*Math.sin(y*160+x*20):1;
  C[i*3]=c[0]*ao*mot;C[i*3+1]=c[1]*ao*mot;C[i*3+2]=c[2]*ao*mot;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
 g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();CACHE.set(name,g);return g;}
const grp=(parent,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
export const HIPY=1.1;
export function makeRig(){const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:0,side:THREE.DoubleSide});
 // a cold rim so the silhouette reads against darkness when a light grazes it
 mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vec3(.018,.02,.026)*pow(fr,3.);}');};
 mat.customProgramCacheKey=()=>'manor-stalker';
 const mesh=(name,parent,mir)=>{const m=new THREE.Mesh(geo(name),mat);if(mir)m.scale.x=-1;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 const root=new THREE.Group(),hips=grp(root,0,HIPY,0),torso=grp(hips);mesh('stalkerTorso',torso);
 const neck=grp(torso,...MT.neck),head=grp(neck);mesh('stalkerHead',head);const jaw=grp(head,...MT.jaw);mesh('stalkerJaw',jaw);
 const eyeM=new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.4,2)});const eyes=MT.eyes.map(e=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.0065,8,6),eyeM);m.position.set(e[0],e[1],e[2]);head.add(m);return m;});
 const arms=[1,-1].map(s=>{const sh=grp(torso,MT.shoulder[0]*s,MT.shoulder[1],MT.shoulder[2]);mesh('stalkerUpper',sh,s<0);const el=grp(sh,0,-MT.upper,0);mesh('stalkerFore',el,s<0);const wr=grp(el,0,-MT.fore,0);mesh('stalkerHand',wr,s<0);return{s,sh,el,wr};});
 const legs=[1,-1].map(s=>{const hp=grp(hips,MT.hip[0]*s,MT.hip[1],MT.hip[2]);mesh('stalkerThigh',hp,s<0);const kn=grp(hp,0,-MT.thigh,0);mesh('stalkerShin',kn,s<0);return{s,hp,kn};});
 return{root,hips,torso,neck,head,jaw,arms,legs,eyes,eyeM,mat};}
/* o: {ph gait phase, mv 0..1 moving, run 0..1, lean, reach 0..1+, look head yaw, tilt head roll, jaw 0..1, t time, twitch} */
export function pose(r,o){const mv=o.mv||0,run=o.run||0,ph=o.ph||0,reach=o.reach||0,t=o.t||0;
 // the gait: the left leg strides, the right one drags behind; the hips drop and roll over the bad leg
 const sw=Math.sin(ph),cw=Math.cos(ph),drag=1-run*.6;
 r.hips.position.y=HIPY-.05-Math.abs(cw)*.05*mv-(sw<0?.035*mv*drag:0)-run*.12;r.hips.position.x=Math.sin(ph)*.05*mv;
 r.hips.rotation.z=sw*.09*mv*drag;r.hips.rotation.y=sw*.12*mv;r.hips.rotation.x=run*.1;
 for(const l of r.legs){const L=l.s>0,amp=(L?.55:.38*drag+.17)*(1+run*.5),s=(L?sw:-sw)*mv;l.hp.rotation.x=-s*amp-.12-run*.35;l.hp.rotation.z=l.s*.05;l.hp.rotation.y=L?0:.25*drag;
  const lift=Math.max(0,L?-cw:cw);l.kn.rotation.x=(.2+lift*(L?1.05:.55*drag+.4)*mv)+run*.5;}
 // the spine: hunched, swaying, folding forward when it runs
 r.torso.rotation.x=(o.lean||0)+.32+Math.sin(ph*2)*.03*mv+run*.35;r.torso.rotation.z=-sw*.07*mv+Math.sin(t*.7)*.03;r.torso.rotation.y=-sw*.1*mv;
 // the head: tilted far over, slow searching sweep, sudden jerks
 r.neck.rotation.x=-.25-run*.45+(o.nod||0);r.head.rotation.order='YXZ';r.head.rotation.y=o.look||0;r.head.rotation.z=(o.tilt??.45)+(o.twitch||0);r.head.rotation.x=Math.sin(t*1.3)*.04;
 r.jaw.rotation.x=.18+(o.jaw||0)*.75+Math.sin(t*9)*.03*(o.jaw||0);
 // arms hang too long and swing late; the reach lifts both hands toward you with the fingers spread
 for(const a of r.arms){const s=(a.s>0?-sw:sw)*mv,rr=Math.min(1.3,reach);
  a.sh.rotation.x=s*.35*(1-rr)+.12+run*.6-rr*1.25;a.sh.rotation.z=a.s*(.12+.1*mv+run*.2+rr*.1);a.sh.rotation.y=-a.s*rr*.25;
  a.el.rotation.x=-.25-run*.55-rr*.35+Math.sin(ph-.8)*.12*mv;a.wr.rotation.x=-.15-rr*.5+Math.sin(t*2.3+a.s)*.05;a.wr.rotation.z=a.s*(.1+rr*.3);}}
