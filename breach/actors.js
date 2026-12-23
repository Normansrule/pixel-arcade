// BREACH POINT — operators built from the Blender operator kit (js/chars3d/operators.js): rigid sculpted parts on
// joint pivots (hips, torso, head, arms with IK, legs), per-operator colourways, third-person weapons, the breach charge
// on the carrier's back and the defuse kit on a defender's belt. Also the hit volumes used by hitscan.
import * as THREE from '../vendor/three.module.min.js';
import {sTo,opLife,fallEase} from '../js/anim/loose.js';
import {OPS,OP_FITS,OP_SKEL} from '../js/chars3d/operators.js';
import {humanize,disposeHuman} from '../js/kit3d/humanop.js';
const V=THREE.Vector3;
const UA=OP_SKEL.UA,LA=OP_SKEL.LA,TH=OP_SKEL.TH,SH=OP_SKEL.SH,SHX=OP_SKEL.shoulder[0],SHY=OP_SKEL.shoulder[1],NECK=OP_SKEL.neck;

/* ---------- decoding + colouring */
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=OPS[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer)};DEC.set(name,d);return d;}
const GEOS=new Map();
// geometry for a kit part in a palette (array of 14 THREE.Color, linear); cached per part + palette key
export function partGeo(name,pal,key){const id=name+'|'+key;if(GEOS.has(id))return GEOS.get(id);const d=decode(name);if(!d)return null;
 const C=new Float32Array(d.n*3);for(let i=0;i<d.n;i++){const c=pal[d.S[i]]||pal[0],ao=.42+.58*Math.pow(d.A[i]/255,.7);C[i*3]=c.r*ao;C[i*3+1]=c.g*ao;C[i*3+2]=c.b*ao;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(d.P,3));g.setAttribute('normal',new THREE.BufferAttribute(d.N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(d.I,1));g.computeBoundingSphere();GEOS.set(id,g);return g;}

// palette slots: top pants gear skin hair accent boot metal dark white lip pouch mask lens
const SKINS=[0xb88466,0x7a5440,0xdcae8c,0x9c6a4c];
const LOOKS={
 cinA:{top:0x6d7178,pants:0x4b6894,gear:0x2a2a2a,hair:0x2a1d14,accent:0xff7a1a,boot:0x3a3a40,pouch:0x8e7a56,mask:0x2a2a2d,lens:0x30404c},
 cinB:{top:0x6a7a4c,pants:0x8c8164,gear:0x5c5c4e,hair:0x2a1d14,accent:0xe07020,boot:0x60442e,pouch:0x767056,mask:0x303032,lens:0x30404c},
 cinC:{top:0xa0342a,pants:0x2e3038,gear:0xa8966e,hair:0x2a1d14,accent:0xeeeae2,boot:0x303034,pouch:0x80724e,mask:0x383838,lens:0xd0922a},
 aegA:{top:0x36425e,pants:0x38404f,gear:0x2b3039,hair:0x2a1d14,accent:0x3f8fff,boot:0x1e1e22,pouch:0x323844,mask:0x18191c,lens:0x2a3646},
 aegB:{top:0x2e3548,pants:0x2e3548,gear:0x444a55,hair:0x1a120c,accent:0x3f8fff,boot:0x1e1e22,pouch:0x363b46,mask:0x18191c,lens:0x5c8ea6},
 aegC:{top:0x55688e,pants:0x363d4c,gear:0x2e333c,hair:0x4a3020,accent:0x3f8fff,boot:0x1e1e22,pouch:0x343a44,mask:0x18191c,lens:0x14161a}};
const lin=h=>new THREE.Color(h);// hex is sRGB; three r160 already converts to linear
function palette(look,skin){const s=lin(skin);return[lin(look.top),lin(look.pants),lin(look.gear),s,lin(look.hair),lin(look.accent),lin(look.boot),lin(0x8a8c90),lin(0x141416),lin(0xe4e6e8),s.clone().lerp(lin(0x8a4a44),.35),lin(look.pouch),lin(look.mask),lin(look.lens)];}
const GUNPAL={atk:palette({top:0x2a2d30,pants:0xc9b98e,gear:0x34383c,hair:0,accent:0xd0301c,boot:0,pouch:0x6e5634,mask:0,lens:0x3a6a8a},0),def:palette({top:0x2a2d30,pants:0xc9b98e,gear:0x30343a,hair:0,accent:0xd0301c,boot:0,pouch:0x26282c,mask:0,lens:0x3a6a8a},0)};
GUNPAL.atk[8]=lin(0x1a1b1e);GUNPAL.def[8]=lin(0x17181b);
// props: breach charge (putty bricks, dark tape, red/blue wires) and the defuse kit (navy pouch, yellow cutters)
export const PROPPAL={charge:palette({top:0x2a62d0,pants:0xc6b68c,gear:0x2c2f33,hair:0,accent:0xd2281a,boot:0,pouch:0,mask:0,lens:0x58d070},0),
 kit:palette({top:0,pants:0,gear:0x22324c,hair:0,accent:0xe6b422,boot:0,pouch:0,mask:0,lens:0},0)};
PROPPAL.charge[8]=lin(0x2e2e2a);PROPPAL.kit[9]=lin(0xe8e8e8);

const RIGMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.03,envMapIntensity:.7});
const GUNMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.55,envMapIntensity:1});
const PROPMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.15});
export function propMesh(name){const g=partGeo(name,PROPPAL[name]||PROPPAL.charge,'prop');const m=new THREE.Mesh(g,PROPMAT);m.castShadow=true;return m;}
export function gunGeo(cls,side='atk'){const n=GUN_PART[cls];return n?partGeo(n,GUNPAL[side],'gun'+side):null;}
export {GUNMAT};
const GUN_PART={rifle:'gRifle',smg:'gSmg',sniper:'gSniper',shotgun:'gShotgun',pistol:'gPistol',knife:'gKnife',nade:'gNade',bomb:'charge'};
// where the support hand grips each weapon (gun space), muzzle distance, and the gun's carry offset in the torso
const HOLD={rifle:{l:[0,.0,.26],mz:.66,two:true},smg:{l:[0,-.01,.19],mz:.39,two:true},sniper:{l:[0,.0,.28],mz:.84,two:true},shotgun:{l:[0,.0,.3],mz:.62,two:true},
 pistol:{l:[.0,-.05,.01],mz:.16},knife:{mz:.2},nade:{mz:.05},bomb:{mz:.1}};

/* ---------- two-bone IK (bones hang along -y) */
const _a=new V(),_e=new V(),_d=new V(),_p=new V(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),DOWN=new V(0,-1,0);
function ik(up,lo,S,T,pole,UA=OP_SKEL.UA,LA=OP_SKEL.LA){_d.subVectors(T,S);let d=_d.length();d=Math.min(d,UA+LA-.005);_d.normalize();const x=(UA*UA-LA*LA+d*d)/(2*d),h=Math.sqrt(Math.max(0,UA*UA-x*x));
 _p.copy(pole).addScaledVector(_d,-pole.dot(_d)).normalize();_e.copy(S).addScaledVector(_d,x).addScaledVector(_p,h);
 _a.subVectors(_e,S).normalize();up.quaternion.setFromUnitVectors(DOWN,_a);_a.subVectors(T,_e).normalize();_q.setFromUnitVectors(DOWN,_a);_q2.copy(up.quaternion).invert();lo.quaternion.copy(_q2.multiply(_q));}

const blobGeo=(()=>{const g=new THREE.CircleGeometry(.42,16);g.rotateX(-Math.PI/2);return g;})();
const blobMat=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.34,depthWrite:false});
export const OPERATOR_NAMES={cinA:'CINDER · HOODIE',cinB:'CINDER · BOMBER',cinC:'CINDER · RUNNER',aegA:'AEGIS · POINTMAN',aegB:'AEGIS · BREACHER',aegC:'AEGIS · PATROL'};
export function opFor(side,variant){return(side==='atk'?['cinA','cinB','cinC']:['aegA','aegB','aegC'])[variant%3];}

// realistic people: Cinder attackers in street clothes with chest rigs, Aegis defenders in helmets and plate carriers
const HAIRS=[0x2a1d14,0x161210,0x5a3a22,0x8a6a40,0x3a2a1c];
const PEOPLE={
 cinA:(skin,v)=>({skin,hair:HAIRS[v%5],top:0x5d6168,pants:0x40587e,boots:0x3a3a40,gloves:0x232323,vest:0x2c2c2c,pouches:0x3a3a36,head:'beanie',headC:0x2a2a2d,mask:0x26262a}),
 cinB:(skin,v)=>({skin,hair:HAIRS[(v+1)%5],top:0x5e6c42,pants:0x8c8164,boots:0x60442e,gloves:0x4a4436,vest:0x5c5c4e,pouches:0x767056,head:'cap',headC:0x3c4030,radio:true,kneepads:0x3a3a30}),
 cinC:(skin,v)=>({female:true,skin,hair:HAIRS[(v+2)%5],top:0x9a3128,pants:0x2e3038,boots:0x303034,gloves:0x2a2a2a,vest:0xa8966e,pouches:0x80724e,head:'none',belt:0x2a2420}),
 aegA:(skin,v)=>({skin,hair:HAIRS[v%5],top:0x36425e,pants:0x38404f,boots:0x1e1e22,gloves:0x1a1a1c,vest:0x2b3039,pouches:0x323844,head:'helmet',headC:0x2a303a,radio:true,kneepads:0x22262c}),
 aegB:(skin,v)=>({skin,hair:HAIRS[(v+3)%5],top:0x2e3548,pants:0x2e3548,boots:0x1e1e22,gloves:0x1a1a1c,vest:0x444a55,pouches:0x363b46,head:'helmet',headC:0x3a404a,mask:0x18191c,kneepads:0x22262c}),
 aegC:(skin,v)=>({female:true,skin,hair:HAIRS[(v+4)%5],top:0x55688e,pants:0x363d4c,boots:0x1e1e22,gloves:0x1a1a1c,vest:0x2e333c,pouches:0x343a44,head:'cap',headC:0x232833,radio:true})};
export class Rig{
 constructor(side,variant=0,skin){this.root=new THREE.Group();this.side=side;this.op=opFor(side,variant);const fit=OP_FITS[this.op];const sk=skin??(variant*7+(side==='atk'?1:2))%SKINS.length;
  const pal=palette(LOOKS[this.op],SKINS[sk]),key=this.op+sk;
  const mk=(name,p,x=0,y=0,z=0,mir=false)=>{const g=partGeo(name,pal,key);if(!g)return null;const o=new THREE.Mesh(g,RIGMAT);o.position.set(x,y,z);if(mir)o.scale.x=-1;o.castShadow=true;p.add(o);return o;};
  this.hips=new THREE.Group();this.hips.position.y=.95;this.root.add(this.hips);
  this.spine=new THREE.Group();this.spine.position.y=.05;this.hips.add(this.spine);
  this.neck=new THREE.Group();this.neck.position.set(0,NECK,0);this.spine.add(this.neck);
  // breach charge strapped to the back (hidden unless this operator carries it)
  this.pack=propMesh('charge');this.pack.rotation.set(-Math.PI/2,0,Math.PI/2);this.pack.position.set(0,.3,-.16);this.pack.scale.setScalar(1.1);this.spine.add(this.pack);this.pack.visible=false;
  // defuse kit on the belt
  this.kit=propMesh('kit');this.kit.position.set(.12,-.04,-.13);this.kit.rotation.y=Math.PI*.8;this.hips.add(this.kit);this.kit.visible=false;
  this.arms=[];for(const s of[-1,1]){const sh=new THREE.Group();sh.position.set(s*SHX,SHY,0);this.spine.add(sh);const up=new THREE.Group();sh.add(up);
   const lo=new THREE.Group();lo.position.y=-UA;up.add(lo);this.arms.push({sh,up,lo,s});}
  this.legs=[];for(const s of[-1,1]){const th=new THREE.Group();th.position.set(s*.1,0,0);this.hips.add(th);const kn=new THREE.Group();kn.position.y=-TH;th.add(kn);
   const an=new THREE.Group();an.position.y=-SH;kn.add(an);this.legs.push({th,kn,an});}
  humanize(this,PEOPLE[this.op](SKINS[sk],variant));
  this.gun=new THREE.Group();this.spine.add(this.gun);this.gunMeshes={};for(const k in GUN_PART){const g=k==='bomb'?partGeo('charge',PROPPAL.charge,'prop'):gunGeo(k,side);const m=new THREE.Mesh(g,k==='bomb'?PROPMAT:GUNMAT);m.castShadow=true;this.gun.add(m);m.visible=false;this.gunMeshes[k]=m;}
  this.gunMeshes.bomb.scale.setScalar(.9);this.gunMeshes.bomb.rotation.x=-.4;
  this.muzzle=new THREE.Object3D();this.gun.add(this.muzzle);
  this.blob=new THREE.Mesh(blobGeo,blobMat);this.blob.renderOrder=1;this.blob.position.y=.02;this.root.add(this.blob);
  this.phase=Math.random()*6;this.die=0;this.dieDir=1;this.flinch=0;this._s=new V();this._t=new V();this._pole=new V();this.kneel=0;this.throwT=0;this.cls='rifle';this.setGun('rifle');}
 setGun(cls){if(this.cls===cls&&this._set)return;this._set=true;this.cls=cls;for(const k in this.gunMeshes)this.gunMeshes[k].visible=k===cls;const H=HOLD[cls]||HOLD.rifle;this.muzzle.position.set(0,.04,H.mz);
  const one=!H.two;this.gun.position.set(one?-.05:-.085,(one?.3:.31)+(this.gunDy||0),one?.4:.2);this.gun.rotation.set(0,0,0);this.poseArms(0);}
 setKit(on){this.kit.visible=!!on;}
 poseArms(reload){const g=this.gun.position,H=HOLD[this.cls]||HOLD.rifle,one=!H.two;
  for(const a of this.arms){const S=this._s.copy(a.sh.position);const T=this._t;
   if(this.throwT>0&&a.s>0){T.set(a.sh.position.x,a.sh.position.y+.3,a.sh.position.z-.12+this.throwT*.55);}
   else if(a.s<0)T.set(g.x,g.y-.045,g.z);                                   // trigger hand on the grip
   else if(one){if(this.cls==='pistol')T.set(g.x+.035,g.y-.06,g.z+.0);else T.set(SHX*.6,g.y-.2,g.z-.12);}
   else if(reload>0)T.set(g.x+.04,g.y-.18,g.z+.12+Math.sin(reload*9)*.04);else T.set(g.x+H.l[0]+.012,g.y+H.l[1]-.035,g.z+H.l[2]);
   ik(a.up,a.lo,S,T,this._pole.set(a.s*.9,-.6,-.25),this.ua,this.la);}}
 // st: {speed, crouch, pitch, dead, reload, kneel}
 update(dt,st){this._update(dt,st);this.hu.sync();}
 _update(dt,st){const r=this.root;if(st.dead){this.die=Math.min(1,this.die+dt*2.4);const e=fallEase(this.die);r.rotation.x=-e*1.5*this.dieDir;this.hips.position.y=this.hipY-e*.68*this.hk;this.spine.rotation.x=e*.25;for(const l of this.legs){l.th.rotation.x=-e*.4;l.kn.rotation.x=e*.8;}this.arms[0].up.rotation.z=-e*.6;this.blob.visible=false;return;}
  this.die=0;r.rotation.x=0;this.blob.visible=true;this.hips.position.x=0;this.spine.rotation.z=0;const sp=st.speed,cr=Math.max(st.crouch,st.kneel||0);this.phase+=dt*(sp>.2?(2.6+sp*1.25):0);const amp=Math.min(1,sp/3.5)*(sp>4?.7:.5),ph=this.phase;
  const hy=this.hipY-cr*.38*this.hk+(sp>.3?Math.abs(Math.sin(ph))*.035:0);this.hips.position.y=sTo(this.V||(this.V={}),'hp',this.hips.position.y,hy,14,.45,dt);
  this.legs.forEach((l,i)=>{const p=ph+i*Math.PI;let th=Math.sin(p)*amp,kn=Math.max(0,Math.sin(p+1.2))*amp*1.4+.05;th=th*(1-cr)+(-1.15+Math.sin(p)*amp*.4)*cr;kn=kn*(1-cr)+(1.55+Math.max(0,Math.sin(p+1.2))*.3)*cr;if(cr>.5&&i===0){th=-1.25;kn=1.6;}if(cr>.5&&i===1&&sp<.3){th=-.4;kn=2.3;}
   l.th.rotation.x=sTo(this.V,'t'+i,l.th.rotation.x,th,16,.6,dt);l.kn.rotation.x=sTo(this.V,'k'+i,l.kn.rotation.x,kn,15,.55,dt);
   // keep the sole roughly flat: the ankle undoes the leg's pitch (toes pointed when kneeling on that knee)
   l.an.rotation.x=-(l.th.rotation.x+l.kn.rotation.x)*(cr>.5&&i===1&&sp<.3?.2:.85);});
  this.flinch=Math.max(0,this.flinch-dt*4);const lean=(sp>4.5?.12:sp>.3?.05:0)+cr*.1+(st.kneel||0)*.35;
  this.spine.rotation.x=sTo(this.V,'sx',this.spine.rotation.x,-st.pitch*.75+lean+this.flinch*.35,10,.5,dt);this.spine.rotation.y=Math.sin(ph)*amp*.07;this.neck.rotation.x=-st.pitch*.25-lean*.6;
  if(this.throwT>0)this.throwT=Math.max(0,this.throwT-dt*2.5);
  opLife(this,dt,st,sp,amp,ph,cr,this.gun,()=>this.poseArms(st.reload||0));}
 dispose(){disposeHuman(this);}
}

// ray vs operator hit volumes. a: {pos, crouchV}; returns {t, part} or null. Parts: head chest stomach legs
export function hitActor(a,ox,oy,oz,dx,dy,dz,maxT){const p=a.pos,cr=a.crouchV||0,hk=a.rig&&a.rig.hk||1,top=(1.5-cr*.42)*hk,hy=(1.67-cr*.44)*hk;
 let best=null;{const cx=p.x-ox,cy=p.y+hy-oy,cz=p.z-oz,b=cx*dx+cy*dy+cz*dz,c=cx*cx+cy*cy+cz*cz-.15*.15,disc=b*b-c;if(disc>0){const t=b-Math.sqrt(disc);if(t>0&&t<maxT)best={t,part:'head'};}}
 const fx=ox-p.x,fz=oz-p.z,A=dx*dx+dz*dz,B=fx*dx+fz*dz,C=fx*fx+fz*fz-.27*.27,D=B*B-A*C;if(D>0&&A>1e-9){const t=(-B-Math.sqrt(D))/A;if(t>0&&t<maxT&&(!best||t<best.t)){const y=oy+dy*t-p.y;if(y>0&&y<top)best={t,part:y<(.86-cr*.32)*hk?'legs':y<(1.1-cr*.38)*hk?'stomach':'chest'};}}
 return best;}
