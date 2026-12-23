// EXFIL — procedural humanoid rigs (articulated limbs, 2-bone IK arms on the gun, walk/run/crouch/lean/death), gear dressing and hit volumes.
import * as THREE from '../vendor/three.module.min.js';
import {sTo,opLife,fallEase} from '../js/anim/loose.js';
import {humanize,disposeHuman} from '../js/kit3d/humanop.js';
import {gunModel} from './weapons.js';
import {RAID,RAID_SKEL} from '../js/chars3d/raiders.js';
const V=THREE.Vector3;const UA=RAID_SKEL.UA,LA=RAID_SKEL.LA,TH=RAID_SKEL.TH,SH=RAID_SKEL.SH,SHX=RAID_SKEL.shoulder[0],SHY=RAID_SKEL.shoulder[1],NECK=RAID_SKEL.neck;
const _a=new V(),_e=new V(),_d=new V(),_p=new V(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),DOWN=new V(0,-1,0);
function ik(up,lo,S,T,pole,UA=RAID_SKEL.UA,LA=RAID_SKEL.LA){_d.subVectors(T,S);let d=_d.length();d=Math.min(d,UA+LA-.005);_d.normalize();const x=(UA*UA-LA*LA+d*d)/(2*d),h=Math.sqrt(Math.max(0,UA*UA-x*x));
 _p.copy(pole).addScaledVector(_d,-pole.dot(_d)).normalize();_e.copy(S).addScaledVector(_d,x).addScaledVector(_p,h);
 _a.subVectors(_e,S).normalize();up.quaternion.setFromUnitVectors(DOWN,_a);_a.subVectors(T,_e).normalize();_q.setFromUnitVectors(DOWN,_a);_q2.copy(up.quaternion).invert();lo.quaternion.copy(_q2.multiply(_q));}

/* ---------- Blender raid kit (js/chars3d/raiders.js): decode quantised parts, colour per palette with baked AO */
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map(),GEOS=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=RAID[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer)};DEC.set(name,d);return d;}
export function partGeo(name,pal,key){const id=name+'|'+key;if(GEOS.has(id))return GEOS.get(id);const d=decode(name);if(!d)return null;
 const C=new Float32Array(d.n*3);for(let i=0;i<d.n;i++){const c=pal[d.S[i]]||pal[0],ao=.4+.6*Math.pow(d.A[i]/255,.75);C[i*3]=c.r*ao;C[i*3+1]=c.g*ao;C[i*3+2]=c.b*ao;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(d.P,3));g.setAttribute('normal',new THREE.BufferAttribute(d.N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(d.I,1));g.computeBoundingSphere();GEOS.set(id,g);return g;}
const lin=h=>new THREE.Color(h);// hex is sRGB; three converts to linear working space
// palette slots: top pants gear skin hair accent boot metal dark white lip pouch mask lens
function palette(c,skin){const s=lin(skin);return[lin(c.top),lin(c.pants),lin(c.gear),s,lin(c.hair??0x2a1d14),lin(c.accent),lin(c.boot??0x2a2622),lin(0x7c7e80),lin(0x151618),lin(c.white??0xd8d8d2),s.clone().lerp(lin(0x8a4a44),.35),lin(c.pouch??c.gear),lin(c.mask??0x1c1d1f),lin(c.lens??0x2a3a44)];}
const RIGMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:.04,envMapIntensity:.6});
const PROPMAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.25,envMapIntensity:.8});
// loot props: weapon case, safe, duffel, med case, ammo can (origin on the floor, front +z)
const PROPPAL={pWeaponCase:{top:0,pants:0,gear:0x3e4632,accent:0xc8a028,pouch:0x3e4632},pSafe:{top:0,pants:0,gear:0x2c3034,accent:0xb89a4a},
 pDuffel:{top:0,pants:0,gear:0,accent:0,pouch:0x3c4a3a},pMedCase:{top:0,pants:0,gear:0,accent:0xc8282a,white:0xe8e6de},pAmmoCan:{top:0,pants:0,gear:0x4a5236,accent:0xd8c860}};
export function propGeo(name,alt=0){const c={...PROPPAL[name]};if(name==='pDuffel')c.pouch=[0x3c4a3a,0x2a3442,0x4a3a2a,0x2a2a2c][alt%4];return partGeo(name,palette(c,0),'prop'+alt);}
export {PROPMAT};
const SKIN=[0xc89a78,0xa87858,0x7a5238,0xe0b896,0x5a3a28];
// colourways (original): raider crews in field camo tones, Halyard patrol in navy duty kit, drifters in worn civvies
const RAIDCOL=[{top:0x6e6a50,pants:0x6a6650,gear:0x6c6448,accent:0x8a8a7a,pouch:0x645c42,mask:0x2a2a26},{top:0x3e4436,pants:0x3a4032,gear:0x4a5040,accent:0x7a8a6a,pouch:0x434a38,mask:0x232523},
 {top:0x2a2c30,pants:0x2e3034,gear:0x1e2024,accent:0x6a7078,pouch:0x26282c,mask:0x18191b},{top:0x8a7a5c,pants:0x6e6450,gear:0x7a6a4c,accent:0x9a8a6a,pouch:0x6e5e42,mask:0x3a342a}];
const PATCOL=[{top:0x3e4a5c,pants:0x343a46,gear:0x2a3038,accent:0x2aa8a0,pouch:0x30363e,white:0xc8d0d4}];
const DRIFT=[0x4a4a3a,0x5a4a34,0x3a4048,0x6a5a48,0x2e3a2e,0x5a3a2e,0x4a4e54,0x6a6a5e],DPANT=[0x2a3448,0x4a4436,0x3a3a36,0x5a5040],DACC=[0x7a2a22,0x2a4a6a,0x5a5a2a,0x3a3a3a,0x6a4a2a];
const pk=(a,r)=>a[(r()*a.length)|0];
// a look from the gear an actor carries: fac 'raider' | 'patrol' | 'drifter' | 'player'; ids from data.js
export function lookFor(fac,armor,helmet,bag,r=Math.random){const ac=armor?+armor.replace(/\D/g,''):0,hc=helmet?+helmet.replace(/\D/g,''):0,bl=bag?+bag.replace(/\D/g,''):0;
 if(fac==='drifter'){const t=ac?'scvVest':pk(['scvJacket','scvHoodie'],r);const jacket=t==='scvJacket';const head=hc?'scvHelm':pk(['scvBeanie','scvHood','scvCap','scvBeanie'],r);
  return{fac,skin:pk(SKIN,r),col:{top:pk(DRIFT,r),pants:pk(DPANT,r),gear:pk([0x4a4e3a,0x3a3c34,0x55503e],r),accent:pk(DACC,r),pouch:pk([0x5a4a36,0x3e3e34,0x4a5040],r),mask:pk([0x3a3a34,0x5a2a22,0x2a2a2a],r),boot:pk([0x3a2a1e,0x2a2a2a,0x4a3a2a],r)},
   fit:{torso:t,hips:'scvHips',head,armU:jacket?'bombU':'hoodU',armF:jacket?'bombF':'hoodF',thigh:r()<.5?'jeansT':'cargoT',shin:r()<.5?'jeansS':'cargoS',boot:r()<.4?'trainer':'bootT',pack:bl>=2?'packRuck':bl?'packSling':null}};}
 if(fac==='patrol'){const heavy=ac>=5;const t=heavy?'rdHeavy':ac>=4?'rdPlate':'rdPatrol';const head=hc>=5?'rdVisor':hc>=4?'rdNvg':hc?'rdHelm':'rdPatrolCap';
  return{fac,skin:pk(SKIN,r),col:PATCOL[0],fit:{torso:t,hips:'rdHips',head,armU:heavy?'guardU':'dutyU',armF:heavy?'padF':'dutyF',thigh:'dutyTH',shin:'cargoS',boot:'bootT',pack:bl>=4?'packHauler':bl>=2?'packAssault':bl?'packSling':null}};}
 const heavy=ac>=5;const t=heavy?'rdHeavy':ac>=3?'rdPlate':'rdRig';const head=hc>=5?'rdVisor':hc>=4?'rdNvg':hc?'rdHelm':'rdCap';
 return{fac,skin:pk(SKIN,r),col:pk(RAIDCOL,r),fit:{torso:t,hips:'rdHips',head,armU:heavy?'guardU':t==='rdRig'?'bombU':'rdU',armF:heavy?'padF':t==='rdRig'?'bombF':'rdF',thigh:'rdT',shin:'cargoSP',boot:'bootT',pack:bl>=4?'packHauler':bl>=2?'packAssault':bl?'packSling':null}};}
let KEYN=0;
// the realistic person under a look: helmets, caps and beanies from the head piece, a plate carrier for vests and plates
const HEADOF={scvHelm:'helmet',rdHelm:'helmet',rdNvg:'helmet',rdVisor:'helmet',scvBeanie:'beanie',scvHood:'beanie',scvCap:'cap',rdCap:'cap',rdPatrolCap:'cap'};
const HAIR=[0x2a1d14,0x161210,0x5a3a22,0x8a6a40,0x3a2a1c,0x6a4a2a];
function personFor(look){const c=look.col,f=look.fit,t=f.torso||'',plate=/Plate|Heavy|Vest|Rig|Patrol/.test(t);if(look.female==null)look.female=look.fac!=='player'&&Math.random()<.3;
 if(look.hair==null)look.hair=HAIR[(Math.random()*HAIR.length)|0];
 return{female:look.female,skin:look.skin,hair:look.hair,top:c.top,pants:c.pants,boots:c.boot??0x2a2622,gloves:look.fac==='drifter'?null:0x1e1e1c,vest:plate?c.gear:null,pouches:plate?c.pouch??c.gear:null,
  ...(t==='scvJacket'?{jacket:c.top,top:0xd8d4c8,jacketHem:.12}:{}),
  head:HEADOF[f.head]||'none',headC:f.head==='rdVisor'||f.head==='rdNvg'?0x2a2e30:c.gear,mask:look.fac==='raider'&&/Heavy|Visor/.test(t+f.head)?c.mask:null,radio:look.fac==='patrol',kneepads:/Heavy|Plate/.test(t)?0x2a2a28:null,belt:0x2a2420};}
export class Rig{
 constructor(look,wid,mods,flashTex){this.root=new THREE.Group();this.look=look;const fit=look.fit,pal=palette(look.col,look.skin),key=look.key||(look.key='k'+(KEYN++));
  const mk=(name,p,x=0,y=0,z=0,mir=false)=>{if(!name)return null;const g=partGeo(name,pal,key);if(!g)return null;const o=new THREE.Mesh(g,RIGMAT);o.position.set(x,y,z);if(mir)o.scale.x=-1;o.castShadow=true;p.add(o);return o;};
  this.hips=new THREE.Group();this.hips.position.y=.95;this.root.add(this.hips);
  this.spine=new THREE.Group();this.spine.position.y=.05;this.hips.add(this.spine);const pack=mk(fit.pack,this.spine);
  this.neck=new THREE.Group();this.neck.position.set(0,NECK,0);this.spine.add(this.neck);
  this.arms=[];for(const s of[-1,1]){const sh=new THREE.Group();sh.position.set(s*SHX,SHY,0);this.spine.add(sh);const up=new THREE.Group();sh.add(up);
   const lo=new THREE.Group();lo.position.y=-UA;up.add(lo);this.arms.push({sh,up,lo,s});}
  this.legs=[];for(const s of[-1,1]){const th=new THREE.Group();th.position.set(s*.1,0,0);this.hips.add(th);const kn=new THREE.Group();kn.position.y=-TH;th.add(kn);
   const an=new THREE.Group();an.position.y=-SH;kn.add(an);this.legs.push({th,kn,an});}
  humanize(this,personFor(look));if(pack){pack.position.y+=this.gunDy;pack.position.z-=.035;}
  this.phase=Math.random()*6;this.die=0;this.dieDir=1;this.dieSide=0;this.flinch=0;this._s=new V();this._t=new V();this._pole=new V();this.lastPose='';
  this.gunG=new THREE.Group();this.gunG.position.set(.0,.36+this.gunDy,.22);this.spine.add(this.gunG);this.setGun(wid,mods,flashTex);}
 setGun(wid,mods,flashTex){if(this.gun)this.gunG.remove(this.gun.g);this.gun=null;if(!wid)return;this.gun=gunModel(wid,mods||{},flashTex);mergeGun(this.gun);this.gun.g.rotation.y=Math.PI;this.gunG.add(this.gun.g);this.wid=wid;this.pose(0);}
 // gun-space hand targets -> spine space
 pose(reload){const gp=this.gunG.position;if(!this.gun){for(const a of this.arms){ik(a.up,a.lo,this._s.copy(a.sh.position),this._t.set(a.s*.25,.0,.05),this._pole.set(a.s,-.3,-.5),this.ua,this.la);}return;}
  const P=this.gun.P;for(const a of this.arms){const S=this._s.copy(a.sh.position);const h=a.s<0?P.hands[0]:P.hands[1];
   // gun is rotated PI around Y: local (x,y,z) -> (-x,y,-z)
   const T=this._t.set(gp.x-h.x,gp.y+h.y,gp.z-h.z);if(reload>0&&a.s>0){T.set(gp.x+.04,gp.y-.18,gp.z+.12+Math.sin(reload*9)*.04);}
   ik(a.up,a.lo,S,T,this._pole.set(a.s*.9,-.6,-.2),this.ua,this.la);}}
 flash(){if(this.gun&&this.gun.P.flash){this.gun.P.flash.visible=true;this.gun.P.flash.rotation.z=Math.random()*6;this.flT=.05;}}
 // st: {speed, crouch, pitch, lean, reload, dead, sprint, aim}
 update(dt,st){this._update(dt,st);this.hu.sync();}
 dispose(){disposeHuman(this);}
 _update(dt,st){if(this.flT>0){this.flT-=dt;if(this.flT<=0&&this.gun&&this.gun.P.flash)this.gun.P.flash.visible=false;}
  const r=this.root;if(st.dead){if(this.die===0){this.dieDir=Math.random()<.5?1:-1;}this.die=Math.min(1,this.die+dt*2.4);const e=fallEase(this.die);
   r.rotation.x=-e*1.48*this.dieDir;r.rotation.z=e*.2*this.dieDir;this.hips.position.y=this.hipY-e*.72*this.hk;this.spine.rotation.x=e*.25;this.neck.rotation.x=e*.4*this.dieDir;
   for(let i=0;i<2;i++){const l=this.legs[i];l.th.rotation.x=-e*(.3+i*.4);l.kn.rotation.x=e*(.6+i*.5);}
   for(const a of this.arms){a.up.rotation.set(-e*1.2,0,a.s*e*.6);a.lo.rotation.set(-e*.4,0,0);}if(this.gun&&e>.4){this.gunG.position.set(.25*this.dieDir,.1,.5);this.gunG.rotation.set(1.2,.5,1.4);}return;}
  this.die=0;r.rotation.x=0;r.rotation.z=0;const sp=st.speed,cr=st.crouch;this.phase+=dt*(sp>.2?(2.6+sp*1.15):0);const run=sp>4.6,amp=Math.min(1,sp/3.4)*(run?.85:.55),ph=this.phase;
  const hy=this.hipY-cr*.38*this.hk+(sp>.3?Math.abs(Math.sin(ph))*.04:0)-(run?.04:0);this.hips.position.y=sTo(this.V||(this.V={}),'hp',this.hips.position.y,hy,14,.45,dt);
  this.legs.forEach((l,i)=>{const p=ph+i*Math.PI;let th=Math.sin(p)*amp,kn=Math.max(0,Math.sin(p+1.2))*amp*1.4+.05;th=th*(1-cr)+(-1.15+Math.sin(p)*amp*.4)*cr;kn=kn*(1-cr)+(1.55+Math.max(0,Math.sin(p+1.2))*.3)*cr;
   if(cr>.5&&sp<.3){th=i===0?-1.3:-.35;kn=i===0?1.65:2.3;}l.th.rotation.x=sTo(this.V,'t'+i,l.th.rotation.x,th,16,.6,dt);l.kn.rotation.x=sTo(this.V,'k'+i,l.kn.rotation.x,kn,15,.55,dt);});
  this.flinch=Math.max(0,this.flinch-dt*4);const lean=(run?.25:sp>.3?.08:0)+cr*.12;const ln=st.lean||0;
  this.spine.rotation.x=sTo(this.V,'sx',this.spine.rotation.x,-(st.pitch||0)*.75+lean+this.flinch*.35,10,.5,dt);this.spine.rotation.y=Math.sin(ph)*amp*.08;this.lz=sTo(this.V,'lz',this.lz||0,-ln*.35,10,.6,dt);this.spine.rotation.z=this.lz;this.hips.position.x=0;this.neck.rotation.x=-(st.pitch||0)*.25-lean*.6;
  if(this.gun){const low=run||st.lower;this.gunG.rotation.set(low?.55:0,low?.5:0,0);this.gunG.position.set(low?-.05:0,low?.3:.36,low?.18:.22);if(this.gs)this.gs.x=this.gs.y=this.gs.z=0;}
  opLife(this,dt,st,sp,amp,ph,cr,this.gun?this.gunG:null,()=>this.pose(st.reload||0));}
 muzzleWorld(out){if(!this.gun)return out.copy(this.root.position).setY(this.root.position.y+1.4);return out.copy(this.gun.P.muzzle).applyMatrix4(this.gun.g.matrixWorld);}
}

// merge meshes into one vertex-coloured mesh (one draw call per bone / per gun)
const VCM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.1});
function bake(list,parentInv){let n=0;const parts=[];for(const[o,m]of list){let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(m);parts.push([geo,o.material.color||new THREE.Color(1,1,1)]);n+=geo.attributes.position.count;}
 const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);let k=0;for(const[q,c]of parts){const c2=q.attributes.position.count;P.set(q.attributes.position.array,k*3);N.set(q.attributes.normal.array,k*3);for(let i=0;i<c2;i++){C[(k+i)*3]=c.r;C[(k+i)*3+1]=c.g;C[(k+i)*3+2]=c.b;}k+=c2;q.dispose();}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.setAttribute('color',new THREE.BufferAttribute(C,3));const m=new THREE.Mesh(geo,VCM);m.castShadow=true;return m;}
function mergeKids(grp){const list=[];for(const o of grp.children.slice()){if(!o.isMesh||o.children.length)continue;o.updateMatrix();list.push([o,o.matrix.clone()]);grp.remove(o);}if(list.length)grp.add(bake(list));}
function mergeGun(gm){const g=gm.g;g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert();const list=[];
 g.traverse(o=>{if(!o.isMesh||(gm.P.flash&&o.parent===gm.P.flash))return;list.push([o,new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld)]);});
 for(const[o]of list)o.parent.remove(o);if(gm.P.mag&&gm.P.mag.parent)gm.P.mag.parent.remove(gm.P.mag);g.add(bake(list));}
/* ---------- hit volumes ---------- */
// a: {pos, yaw, crouch(0..1), lean}; ray o+d*t; returns {t, part} or null. part: head | thorax | stomach | arm | leg
export function hitActor(a,ox,oy,oz,dx,dy,dz,maxT){const p=a.pos,cr=a.crouchV||0,s=(1-cr*.36)*(a.rig&&a.rig.hk||1),lx=Math.cos(a.yaw)*(a.leanV||0)*.3,lz=-Math.sin(a.yaw)*(a.leanV||0)*.3;let best=null;
 // head
 {const hx=p.x+lx,hy=p.y+1.63*s,hz=p.z+lz;const cx=hx-ox,cy=hy-oy,cz=hz-oz,b=cx*dx+cy*dy+cz*dz,c=cx*cx+cy*cy+cz*cz-.15*.15,disc=b*b-c;if(disc>0){const t=b-Math.sqrt(disc);if(t>0&&t<maxT)best={t,part:'head'};}}
 // body cylinder
 const R=.3,fx=ox-p.x-lx*.5,fz=oz-p.z-lz*.5,A=dx*dx+dz*dz,B=fx*dx+fz*dz,C=fx*fx+fz*fz-R*R,D=B*B-A*C;
 if(D>0&&A>1e-9){for(const t of[(-B-Math.sqrt(D))/A,(-B+Math.sqrt(D))/A]){if(t<=0||t>=maxT||(best&&t>=best.t))continue;const y=(oy+dy*t-p.y)/s;if(y<0||y>1.5)continue;
   const hx=ox+dx*t-p.x,hz=oz+dz*t-p.z,side=hx*Math.cos(a.yaw)-hz*Math.sin(a.yaw);let part=y<.84?'leg':y<1.1?'stomach':'thorax';if(y>.9&&y<1.46&&Math.abs(side)>.19)part='arm';best={t,part};break;}}
 return best;}
// first-person forearms (gloved fists from the raid kit) for the viewmodel: [left, right]; the hand sits at the group origin
export function fpArms(){const look=lookFor('raider','vest3','hlm3','bag2',()=>.3);const pal=palette(look.col,SKIN[0]);const g=partGeo('rdF',pal,'fp');
 const L=new THREE.Mesh(g,RIGMAT),R=new THREE.Mesh(g,RIGMAT);R.scale.x=-1;for(const m of[L,R]){m.position.y=LA-.02;m.castShadow=false;}return[L,R];}
