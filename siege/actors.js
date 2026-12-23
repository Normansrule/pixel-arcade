// FORTRESS BREACH — specialists built from the Blender siege kit (js/chars3d/siegers.js): rigid sculpted parts on joint
// pivots (hips, torso + back gear, head + headgear, IK arms, legs, feet), per-specialist colourways, third-person weapons,
// lean / crouch / prone / death poses, the hostage's kneel / follow poses, kit props for gadgets, and the hit volumes.
import * as THREE from '../vendor/three.module.min.js';
import {sTo,opLife,fallEase} from '../js/anim/loose.js';
import {SG,SG_FITS,SG_SKEL} from '../js/chars3d/siegers.js';
import {humanize,disposeHuman} from '../js/kit3d/humanop.js';
const V=THREE.Vector3;
const UA=SG_SKEL.UA,LA=SG_SKEL.LA,TH=SG_SKEL.TH,SH=SG_SKEL.SH,SHX=SG_SKEL.shoulder[0],SHY=SG_SKEL.shoulder[1],NECK=SG_SKEL.neck;

/* ---------- decoding + colouring */
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=SG[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer)};DEC.set(name,d);return d;}
const GEOS=new Map();
export function partGeo(name,pal,key){const id=name+'|'+key;if(GEOS.has(id))return GEOS.get(id);const d=decode(name);if(!d)return null;
 const C=new Float32Array(d.n*3);for(let i=0;i<d.n;i++){const c=pal[d.S[i]]||pal[0],ao=.38+.62*Math.pow(d.A[i]/255,.75);C[i*3]=c.r*ao;C[i*3+1]=c.g*ao;C[i*3+2]=c.b*ao;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(d.P,3));g.setAttribute('normal',new THREE.BufferAttribute(d.N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(d.I,1));g.computeBoundingSphere();GEOS.set(id,g);return g;}
export const kitHas=n=>!!SG[n];

// palette slots: top pants gear skin hair accent boot metal dark white lip pouch mask lens
// THREE.Color(hex) already converts sRGB hex to linear (ColorManagement is on in r160): no second conversion
const lin=h=>new THREE.Color(h);
const SKINS=[0xb88466,0x7a5440,0xdcae8c,0x9c6a4c,0x5e3e2c];
const BASE={atk:{top:0x5f5a4a,pants:0x4f4a3c,gear:0x45473a,hair:0x2a1d14,boot:0x3a3026,pouch:0x6e6448,mask:0x26262a,lens:0x2c3a44},
 def:{top:0x34405a,pants:0x2e3646,gear:0x2b3039,hair:0x2a1d14,boot:0x1e1e22,pouch:0x343a46,mask:0x18191c,lens:0x2a3646}};
// specialist-specific overrides (accent is the specialist colour from ops.js unless given)
const LOOK={volt:{top:0x5a3a26,pouch:0x7a5a3a,gear:0x3a3a3c},forge:{pants:0xc6b48a,gear:0x4a4636},static:{top:0x4a5260,gear:0x3c4652},lark:{top:0x4e5a46,gear:0x56604a,lens:0x40d890},
 talon:{gear:0x3a3d40,top:0x4a4436,lens:0x0c1014},bastion:{gear:0x2c323c,lens:0x8ab0c8},thorn:{top:0x55604a,pants:0x3e4436,gear:0x4b5240},spark:{top:0x3a4050,lens:0x101418},
 hush:{gear:0x242830,top:0x2a2e38},warden:{top:0x40506a,gear:0x2e3440,lens:0x40e0ff},
 hostage:{top:0xdad6cc,pants:0x2c2e34,gear:0x2c2e34,boot:0x221a14,accent:0x7a1c22,hair:0x3a2618,pouch:0x2c2e34}};
function palette(side,op,skin){const base=BASE[side]||BASE.atk,o=Object.assign({},base,{accent:op.col},LOOK[op.fit]||{},op.look||{});const s=lin(skin);
 return[lin(o.top),lin(o.pants),lin(o.gear),s,lin(o.hair),lin(o.accent),lin(o.boot),lin(0x8a8c90),lin(0x141416),lin(0xe4e6e8),s.clone().lerp(lin(0x8a4a44),.35),lin(o.pouch),lin(o.mask),lin(o.lens)];}
const GUNPAL={atk:palette('atk',{col:0xd0301c,look:{top:0x2a2d30,pants:0xc9b98e,gear:0x34383c,pouch:0x6e5634,lens:0x3a6a8a}},0),def:palette('def',{col:0xd0301c,look:{top:0x2a2d30,pants:0xc9b98e,gear:0x30343a,pouch:0x26282c,lens:0x3a6a8a}},0)};
GUNPAL.atk[8]=lin(0x1a1b1e);GUNPAL.def[8]=lin(0x17181b);
// gadget props: slot colours per prop (see tools/blender/siegekit.py)
const P_=o=>palette('atk',{col:o.accent||0xff6a1a,look:o},0);
export const PROPPAL={pCharge:P_({pants:0xc8b890,gear:0x2c2f33,accent:0xff3018,lens:0x58d070}),pCutter:P_({accent:0xff7a1a,gear:0x9a9ea4,lens:0xff4020}),pRam:P_({accent:0xd8a020}),
 pDrone:P_({gear:0x2b2f36,lens:0x40ff70}),pShield:P_({gear:0x262a30,lens:0x4a6a88,accent:0xe0b020}),pCam:P_({gear:0x3a3d42,lens:0x203040}),pTrap:P_({lens:0x40a0ff}),pJammer:P_({gear:0x3e4630,lens:0xff3020}),
 pWire:P_({}),pBarricade:P_({top:0x8a6a48,pants:0x6e5236}),pRein:P_({gear:0x5a5e64,accent:0xd8b020}),pDefuser:P_({gear:0x2a2e34,accent:0xff4d00,lens:0x30ff90})};
PROPPAL.pWire[7]=lin(0xa8acb0);PROPPAL.pRein[7]=lin(0x7c8086);PROPPAL.pCam[9]=lin(0xd8d8d6);
const RIGMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.03,envMapIntensity:.7});
const GUNMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.55,envMapIntensity:1});
const PROPMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.25,envMapIntensity:.9});
export {PROPMAT,GUNMAT};
// a gadget prop as a mesh (null when the kit lacks it)
export function propMesh(name){const g=partGeo(name,PROPPAL[name]||PROPPAL.pCharge,'prop');if(!g)return null;const m=new THREE.Mesh(g,PROPMAT);m.castShadow=true;return m;}
export function propGeo(name){return partGeo(name,PROPPAL[name]||PROPPAL.pCharge,'prop');}
const GUN_PART={rifle:'gRifle',smg:'gSmg',sniper:'gSniper',dmr:'gSniper',shotgun:'gShotgun',pistol:'gPistol',knife:'gKnife',nade:'gNade',bomb:'pDefuser',gadget:'pTrap',tablet:'gPistol',ram:'pRam'};
const HOLD={rifle:{l:[0,.0,.26],mz:.66,two:true},smg:{l:[0,-.01,.19],mz:.39,two:true},sniper:{l:[0,.0,.28],mz:.84,two:true},dmr:{l:[0,.0,.28],mz:.84,two:true},shotgun:{l:[0,.0,.3],mz:.62,two:true},
 pistol:{l:[.0,-.05,.01],mz:.16},knife:{mz:.2},nade:{mz:.05},bomb:{mz:.1},gadget:{mz:.1},tablet:{mz:.1},ram:{l:[0,.07,.22],mz:.7,two:true}};

/* ---------- two-bone IK (bones hang along -y) */
const _a=new V(),_e=new V(),_d=new V(),_p=new V(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),DOWN=new V(0,-1,0);
function ik(up,lo,S,T,pole,UA=SG_SKEL.UA,LA=SG_SKEL.LA){_d.subVectors(T,S);let d=_d.length();d=Math.min(d,UA+LA-.005);_d.normalize();const x=(UA*UA-LA*LA+d*d)/(2*d),h=Math.sqrt(Math.max(0,UA*UA-x*x));
 _p.copy(pole).addScaledVector(_d,-pole.dot(_d)).normalize();_e.copy(S).addScaledVector(_d,x).addScaledVector(_p,h);
 _a.subVectors(_e,S).normalize();up.quaternion.setFromUnitVectors(DOWN,_a);_a.subVectors(T,_e).normalize();_q.setFromUnitVectors(DOWN,_a);_q2.copy(up.quaternion).invert();lo.quaternion.copy(_q2.multiply(_q));}

const blobGeo=(()=>{const g=new THREE.CircleGeometry(.42,16);g.rotateX(-Math.PI/2);return g;})();
const blobMat=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.34,depthWrite:false});

// realistic people under each specialist (gear colours from the same looks; pronouns in the bios pick the body)
const HAIRS=[0x2a1d14,0x161210,0x5a3a22,0x8a6a40,0x3a2a1c];
const HEADOF={helmet:'helmet',cap:'cap',hood:'beanie',mask:'beanie'};
function personFor(side,op,skin,v){if(side==='hostage')return{skin,hair:HAIRS[v%5],top:0xdad6cc,pants:0x2c2e34,boots:0x221a14,belt:0x2a2420,head:'none'};
 const o=Object.assign({},BASE[side]||BASE.atk,LOOK[op.fit]||{},op.look||{}),fem=/\b(her|she)\b/i.test(op.bio||''),hd=HEADOF[op.head]||'helmet',heavy=(op.arm|0)>=3;
 return{female:fem,skin,hair:HAIRS[(v+op.n.length)%5],top:o.top,pants:o.pants,boots:o.boot,gloves:0x1c1c1e,vest:o.gear,pouches:o.pouch,head:hd,headC:hd==='helmet'?o.gear:hd==='beanie'?o.mask??0x26262a:o.top,
  mask:op.head==='mask'?o.mask:null,radio:side==='def'||op.role==='INTEL',kneepads:heavy||op.arm===2?0x2a2a28:null,belt:0x2a2420};}
export class Rig{
 // side: 'atk' | 'def' | 'hostage'; op: an OPS entry (needs fit + col) or null for the hostage
 constructor(side,op,variant=0){this.root=new THREE.Group();this.side=side;const fitK=op&&op.fit||'hostage';const fit=SG_FITS[fitK]||SG_FITS.hostage;this.fitK=fitK;
  const sk=(variant*7+(side==='atk'?1:2)+(op?op.n.length:3))%SKINS.length;const pal=palette(side==='hostage'?'atk':side,op||{col:0x7a1c22,fit:'hostage'},SKINS[sk]),key=side+fitK+(op?op.col:0)+sk;
  const mk=(name,p,x=0,y=0,z=0,mir=false)=>{const g=partGeo(name,pal,key);if(!g)return null;const o=new THREE.Mesh(g,RIGMAT);o.position.set(x,y,z);if(mir)o.scale.x=-1;o.castShadow=true;p.add(o);return o;};
  this.hips=new THREE.Group();this.hips.position.y=.95;this.root.add(this.hips);
  this.spine=new THREE.Group();this.spine.position.y=.05;this.hips.add(this.spine);
  this.neck=new THREE.Group();this.neck.position.set(0,NECK,0);this.spine.add(this.neck);
  // the objective device strapped to the carrier's back
  this.pack=propMesh('pDefuser');if(this.pack){this.pack.rotation.set(-Math.PI/2,0,0);this.pack.position.set(0,.3,-.3);this.pack.scale.setScalar(.75);this.spine.add(this.pack);this.pack.visible=false;}
  this.arms=[];for(const s of[-1,1]){const sh=new THREE.Group();sh.position.set(s*SHX,SHY,0);this.spine.add(sh);const up=new THREE.Group();sh.add(up);
   const lo=new THREE.Group();lo.position.y=-UA;up.add(lo);this.arms.push({sh,up,lo,s});}
  this.legs=[];for(const s of[-1,1]){const th=new THREE.Group();th.position.set(s*.1,0,0);this.hips.add(th);const kn=new THREE.Group();kn.position.y=-TH;th.add(kn);
   const an=new THREE.Group();an.position.y=-SH;kn.add(an);this.legs.push({th,kn,an});}
  humanize(this,personFor(side,op,SKINS[sk],variant));if(this.pack)this.pack.position.y+=this.gunDy;
  this.gun=new THREE.Group();this.spine.add(this.gun);this.gunMeshes={};
  if(side!=='hostage')for(const k in GUN_PART){const n=GUN_PART[k];const isProp=n[0]==='p';const g=isProp?propGeo(n):partGeo(n,GUNPAL[side],'gun'+side);if(!g)continue;const m=new THREE.Mesh(g,isProp?PROPMAT:GUNMAT);m.castShadow=true;this.gun.add(m);m.visible=false;this.gunMeshes[k]=m;}
  if(this.gunMeshes.bomb){this.gunMeshes.bomb.scale.setScalar(.6);this.gunMeshes.bomb.rotation.x=-.4;}if(this.gunMeshes.gadget){this.gunMeshes.gadget.scale.setScalar(.7);this.gunMeshes.gadget.rotation.x=-1.2;}
  if(this.gunMeshes.tablet){this.gunMeshes.tablet.visible=false;}
  this.muzzle=new THREE.Object3D();this.gun.add(this.muzzle);
  this.blob=new THREE.Mesh(blobGeo,blobMat);this.blob.renderOrder=1;this.blob.position.y=.02;this.root.add(this.blob);
  this.phase=Math.random()*6;this.die=0;this.dieDir=1;this.flinch=0;this._s=new V();this._t=new V();this._pole=new V();this.kneel=0;this.throwT=0;this.cls='rifle';this.V={};if(side!=='hostage')this.setGun('rifle');}
 setGun(cls){if(this.side==='hostage')return;if(this.cls===cls&&this._set)return;this._set=true;this.cls=cls;for(const k in this.gunMeshes)this.gunMeshes[k].visible=k===cls;const H=HOLD[cls]||HOLD.rifle;this.muzzle.position.set(0,.04,H.mz);
  const one=!H.two;this.gun.position.set(one?-.05:-.085,(one?.3:.31)+(this.gunDy||0),one?.4:.2);this.gun.rotation.set(0,0,0);this.poseArms(0);}
 poseArms(reload){if(this.side==='hostage')return;const g=this.gun.position,H=HOLD[this.cls]||HOLD.rifle,one=!H.two;
  for(const a of this.arms){const S=this._s.copy(a.sh.position);const T=this._t;
   if(this.throwT>0&&a.s>0){T.set(a.sh.position.x,a.sh.position.y+.3,a.sh.position.z-.12+this.throwT*.55);}
   else if(a.s<0)T.set(g.x,g.y-.045,g.z);
   else if(one){if(this.cls==='pistol')T.set(g.x+.035,g.y-.06,g.z+.0);else if(this.cls==='tablet'||this.cls==='gadget'||this.cls==='bomb')T.set(g.x+.12,g.y-.05,g.z);else T.set(SHX*.6,g.y-.2,g.z-.12);}
   else if(reload>0)T.set(g.x+.04,g.y-.18,g.z+.12+Math.sin(reload*9)*.04);else T.set(g.x+H.l[0]+.012,g.y+H.l[1]-.035,g.z+H.l[2]);
   ik(a.up,a.lo,S,T,this._pole.set(a.s*.9,-.6,-.25),this.ua,this.la);}}
 // hostage arms: tied behind the back
 tiedArms(){for(const a of this.arms){const T=this._t.set(a.s*.06,.02+this.gunDy,-.2);ik(a.up,a.lo,this._s.copy(a.sh.position),T,this._pole.set(a.s,-.3,.5),this.ua,this.la);}}
 // st: {speed, crouch, prone, lean, pitch, dead, reload, kneel, hostage:'kneel'|'walk'}
 update(dt,st){this._update(dt,st);this.hu.sync();}
 dispose(){disposeHuman(this);}
 _update(dt,st){const r=this.root,Vv=this.V;
  if(st.dead){this.die=Math.min(1,this.die+dt*2.4);const e=fallEase(this.die);r.rotation.x=-e*1.5*this.dieDir;this.hips.position.y=this.hipY-e*.68*this.hk;this.spine.rotation.x=e*.25;for(const l of this.legs){l.th.rotation.x=-e*.4;l.kn.rotation.x=e*.8;l.an.rotation.x=0;}this.arms[0].up.rotation.z=-e*.6;this.blob.visible=false;return;}
  this.die=0;this.blob.visible=true;
  // lean (shoulders roll, hips slide) and prone
  this.lean=(this.lean||0)+((st.lean||0)-(this.lean||0))*Math.min(1,dt*10);
  this.pr=(this.pr||0)+((st.prone||0)-(this.pr||0))*Math.min(1,dt*6);r.rotation.x=-this.pr*1.35;
  if(this.pr>.05){this.hips.position.y=this.hipY-this.pr*.72*this.hk;this.hips.position.x=0;this.spine.rotation.set(-st.pitch*.5+this.pr*1.25,0,0);this.neck.rotation.set(-this.pr*1.1,0,0);
   for(const l of this.legs){l.th.rotation.x=this.pr*.1;l.kn.rotation.x=Math.sin(this.phase+(l===this.legs[0]?0:3))*.25*Math.min(1,st.speed);l.an.rotation.x=.6*this.pr;}this.phase+=dt*st.speed*3;this.blob.visible=false;this.poseArms(0);return;}
  const host=this.side==='hostage';const kneelH=host&&st.hostage==='kneel';
  const sp=st.speed,cr=Math.max(st.crouch,st.kneel||0,kneelH?1:0);this.phase+=dt*(sp>.2?(2.6+sp*1.25):0);const amp=Math.min(1,sp/3.5)*(sp>4?.7:.5),ph=this.phase;
  const hy=this.hipY-cr*(kneelH?.5:.38)*this.hk+(sp>.3?Math.abs(Math.sin(ph))*.035:0);this.hips.position.y=sTo(Vv,'hp',this.hips.position.y,hy,14,.45,dt);this.hips.position.x=this.lean*.12;
  this.legs.forEach((l,i)=>{const p=ph+i*Math.PI;let th=Math.sin(p)*amp,kn=Math.max(0,Math.sin(p+1.2))*amp*1.4+.05;th=th*(1-cr)+(-1.15+Math.sin(p)*amp*.4)*cr;kn=kn*(1-cr)+(1.55+Math.max(0,Math.sin(p+1.2))*.3)*cr;
   if(kneelH){th=-.15;kn=1.75;}else{if(cr>.5&&i===0){th=-1.25;kn=1.6;}if(cr>.5&&i===1&&sp<.3){th=-.4;kn=2.3;}}
   l.th.rotation.x=sTo(Vv,'t'+i,l.th.rotation.x,th,16,.6,dt);l.kn.rotation.x=sTo(Vv,'k'+i,l.kn.rotation.x,kn,15,.55,dt);
   l.an.rotation.x=kneelH?.9:-(l.th.rotation.x+l.kn.rotation.x)*(cr>.5&&i===1&&sp<.3?.2:.85);});
  this.flinch=Math.max(0,this.flinch-dt*4);const lean=(sp>4.5?.12:sp>.3?.05:0)+cr*.1+(st.kneel||0)*.35+(kneelH?.15:0);
  this.spine.rotation.x=sTo(Vv,'sx',this.spine.rotation.x,-(st.pitch||0)*.75+lean+this.flinch*.35,10,.5,dt);this.spine.rotation.y=Math.sin(ph)*amp*.07;this.spine.rotation.z=-this.lean*.32;this.neck.rotation.x=-(st.pitch||0)*.25-lean*.6+(kneelH?.35:0);
  if(this.throwT>0)this.throwT=Math.max(0,this.throwT-dt*2.5);
  if(host){opLife(this,dt,st,sp,amp,ph,cr,null,null);this.tiedArms();return;}
  opLife(this,dt,st,sp,amp,ph,cr,this.gun,()=>this.poseArms(st.reload||0));}
}

// ray vs operator hit volumes. a: {pos, yaw, crouchV, proneV, leanV}; returns {t, part} or null. Parts: head chest stomach legs
export function hitActor(a,ox,oy,oz,dx,dy,dz,maxT){const p=a.pos,cr=a.crouchV||0,pr=a.proneV||0;
 if(pr>.5){const fx=-Math.sin(a.yaw),fz=-Math.cos(a.yaw);let best=null;for(let i=0;i<4;i++){const k=.55-i*.42,cx=p.x+fx*k,cz=p.z+fz*k,cy=p.y+.22,r=i===0?.15:.22;const ex=cx-ox,ey=cy-oy,ez=cz-oz,b=ex*dx+ey*dy+ez*dz,c=ex*ex+ey*ey+ez*ez-r*r,dd=b*b-c;if(dd>0){const t=b-Math.sqrt(dd);if(t>0&&t<maxT&&(!best||t<best.t))best={t,part:i===0?'head':i===1?'chest':'legs'};}}return best;}
 const ln=a.leanV||0,lx=Math.cos(a.yaw)*ln*.32,lz=-Math.sin(a.yaw)*ln*.32,hk=a.rig&&a.rig.hk||1;const top=(1.5-cr*.42)*hk,hy=(1.67-cr*.44)*hk;
 let best=null;{const cx=p.x+lx-ox,cy=p.y+hy-oy,cz=p.z+lz-oz,b=cx*dx+cy*dy+cz*dz,c=cx*cx+cy*cy+cz*cz-.15*.15,disc=b*b-c;if(disc>0){const t=b-Math.sqrt(disc);if(t>0&&t<maxT)best={t,part:'head'};}}
 const fx=ox-p.x-lx*.5,fz=oz-p.z-lz*.5,A=dx*dx+dz*dz,B=fx*dx+fz*dz,C=fx*fx+fz*fz-.27*.27,D=B*B-A*C;if(D>0&&A>1e-9){const t=(-B-Math.sqrt(D))/A;if(t>0&&t<maxT&&(!best||t<best.t)){const y=oy+dy*t-p.y;if(y>0&&y<top)best={t,part:y<(.86-cr*.32)*hk?'legs':y<(1.1-cr*.38)*hk?'stomach':'chest'};}}
 return best;}
