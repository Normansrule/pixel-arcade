// CRITTER KART — the Blender-sculpted drivers (js/chars3d/racers.js, built by tools/blender/racerkit.py) as live rigs:
// hips → torso (lean into turns, tuck on boosts) → neck → head (turn to look back, nod, dizzy wobble) with blinking eyes,
// expressive brows and mouth, spring ears and a wagging tail; two-bone IK keeps both gloves on the steering wheel, so the
// hands turn the wheel, and the arms leave it to wave when a driver celebrates or flails when hit.
import * as THREE from '../vendor/three.module.min.js';
import {RACERS,RACER_META} from '../js/chars3d/racers.js';
const V=THREE.Vector3,lerp=(a,b,k)=>a+(b-a)*k,cl=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- palette per driver: slots suit trim fur glow fur2 glove boot white dark helm beak stripe ---------- */
export const LOOK={
 foxy:{suit:0x2fd0c0,trim:0xf4f6fa,fur:0xff7a2a,fur2:0xfff3e0,glove:0x23252e,boot:0x23252e,helm:0xffffff,stripe:0xff5a2a,beak:0x1a1a1a,iris:0x4a8a2a},
 croak:{suit:0xff5a8a,trim:0xfff0f6,fur:0x48d86a,fur2:0xf6f0a0,glove:0xffffff,boot:0x2a2a34,helm:0xffd23a,stripe:0xff5a8a,beak:0xff8aa8,iris:0xc88a1a},
 waddle:{suit:0xffc23a,trim:0x22263a,fur:0x22263a,fur2:0xffffff,glove:0x22263a,boot:0xffa030,helm:0x3a7aff,stripe:0xffc23a,beak:0xffa030,iris:0x2a4aa8},
 bamboo:{suit:0x7ad84a,trim:0x1d1d22,fur:0xf6f6f2,fur2:0xffffff,glove:0x1d1d22,boot:0x1d1d22,helm:0x2f8a2a,stripe:0xffffff,beak:0x1a1a1a,iris:0x5a3a1a},
 thumper:{suit:0x4aa8ff,trim:0xffffff,fur:0xe4d8ff,fur2:0xfff4fa,glove:0xffffff,boot:0x6a4aa8,helm:0xff8ac0,stripe:0xffffff,beak:0xff8aa8,iris:0xb04a8a},
 snapper:{suit:0xff8a2a,trim:0x2a2a30,fur:0x3a9a48,fur2:0xd8e88a,glove:0x2a2a30,boot:0x2a2a30,helm:0x2a2a30,stripe:0xff8a2a,beak:0x1a1a1a,iris:0xe8c02a},
 hoot:{suit:0xb070ff,trim:0xffe08a,fur:0x9a6a3a,fur2:0xffe0b0,glove:0xffe08a,boot:0x4a2a6a,helm:0xffffff,stripe:0xb070ff,beak:0xffb030,iris:0xff9a1a},
 truffle:{suit:0x3ad8ff,trim:0xffffff,fur:0xffb0c8,fur2:0xff86a8,glove:0xffffff,boot:0x2a4a6a,helm:0xff4a6a,stripe:0xffffff,beak:0xff7aa0,iris:0x3a6aa8}};
const GLOSSY=new Set([1,9,11,8]);// trim, helmet, stripe, dark (visor peak, straps, soles): lacquer; everything else fabric / fur

const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=RACERS[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer)};DEC.set(name,d);return d;}
const GEO=new Map();
// one geometry per (part, driver, side): vertex colour = palette × baked AO, two index groups (fabric, lacquer)
function partGeo(name,pal,mir,key,G2=GLOSSY){const ck=name+key+(mir?'m':'');if(GEO.has(ck))return GEO.get(ck);const d=decode(name);if(!d)return null;const n=d.n,P=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3);
 for(let i=0;i<n;i++){if(mir){P[i*3]*=-1;N[i*3]*=-1;}const s=pal[d.S[i]]||pal[0],ao=.3+.7*Math.pow(d.A[i]/255,.8);C[i*3]=s.r*ao;C[i*3+1]=s.g*ao;C[i*3+2]=s.b*ao;}
 const A=[],B=[];for(let i=0;i<d.I.length;i+=3){const a=d.I[i],b=mir?d.I[i+2]:d.I[i+1],c=mir?d.I[i+1]:d.I[i+2];(G2.has(d.S[a])?B:A).push(a,b,c);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
 g.setIndex([...A,...B]);g.addGroup(0,A.length,0);g.addGroup(A.length,B.length,1);g.computeBoundingSphere();GEO.set(ck,g);return g;}
let MATS=null;
function mats(){if(MATS)return MATS;const rim=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);totalEmissiveRadiance+=diffuseColor.rgb*(.12+fr*.42);}');};
 const fab=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0,envMapIntensity:.7});fab.onBeforeCompile=rim;fab.customProgramCacheKey=()=>'racerfab';
 const lac=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.22,metalness:.08,envMapIntensity:1.25});lac.onBeforeCompile=rim;lac.customProgramCacheKey=()=>'racerlac';
 MATS=[fab,lac];return MATS;}
const MM=new Map();function sm(c,o={}){const k=c+JSON.stringify(o);if(MM.has(k))return MM.get(k);const m=new THREE.MeshStandardMaterial({color:c,roughness:o.r??.4,metalness:0,emissive:o.e??0,emissiveIntensity:o.ei??1});MM.set(k,m);return m;}
const SPH=new THREE.SphereGeometry(1,18,12),CAPS=new THREE.CapsuleGeometry(.5,1,4,10),ARC=new THREE.TorusGeometry(1,.2,6,16,Math.PI);

export const hasRacer=id=>!!RACER_META[id];
export function makeRacer(d){const id=d.id,M=RACER_META[id];if(!M)return null;const L=LOOK[id]||LOOK.foxy,col=c=>new THREE.Color(c);
 const pal=[col(L.suit),col(L.trim),col(L.fur),col(L.suit),col(L.fur2),col(L.glove),col(L.boot),col(0xf4f4f8),col(0x1c1c24),col(L.helm),col(L.beak),col(L.stripe)];
 const ms=mats(),put=(par,name,mir)=>{const g=partGeo(id+name,pal,mir,id);if(!g)return null;const m=new THREE.Mesh(g,ms);m.castShadow=true;m.receiveShadow=true;par.add(m);return m;};
 const root=new THREE.Group(),hips=new THREE.Group();root.add(hips);put(hips,'Hips');
 const torso=new THREE.Group();torso.position.y=M.torsoY;hips.add(torso);put(torso,'Torso');
 const neck=new THREE.Group();neck.position.set(...M.neck);torso.add(neck);const head=new THREE.Group();neck.add(head);put(head,'Head');
 /* face */
 const hr=M.hr,[ex,ey,ez,es]=M.eye,er=hr*.2*es,iris=col(L.iris);const eyes=new THREE.Group();head.add(eyes);const lids=[],pupils=[],brows=[];
 for(const s of[-1,1]){const e=new THREE.Group();e.position.set(s*ex,ey,ez-er*.35);e.rotation.y=s*.35;eyes.add(e);
  const w=new THREE.Mesh(SPH,sm(0xffffff,{r:.15,e:0xffffff,ei:.08}));w.scale.set(er*.86,er*1.1,er*.6);e.add(w);
  const pg=new THREE.Group();pg.position.z=er*.38;e.add(pg);const ir=new THREE.Mesh(SPH,sm(iris.getHex(),{r:.2}));ir.scale.set(er*.56,er*.7,er*.28);pg.add(ir);
  const pu=new THREE.Mesh(SPH,sm(0x0e0c14,{r:.1}));pu.scale.set(er*.32,er*.42,er*.2);pu.position.z=er*.08;pg.add(pu);const hl=new THREE.Mesh(SPH,sm(0xffffff,{e:0xffffff,ei:1}));hl.scale.setScalar(er*.13);hl.position.set(er*.18,er*.24,er*.22);pg.add(hl);pupils.push(pg);
  const lid=new THREE.Mesh(SPH,sm(new THREE.Color(L.fur).getHex(),{r:.7}));lid.scale.set(er*.92,er*.3,er*.66);lid.position.set(0,er*1.0,er*.02);e.add(lid);lid.userData.er=er;lids.push(lid);
  const b=new THREE.Mesh(CAPS,sm(0x1c1820,{r:.6}));b.scale.set(er*.28,er*.95,er*.28);b.rotation.z=Math.PI/2;b.position.set(s*ex*1.02,ey+er*1.45,ez-er*.1);b.userData.s=s;head.add(b);brows.push(b);}
 let mouth=null,open=null;if(M.mouth&&!M.beakMouth){const[mx,my,mz,mw]=M.mouth;mouth=new THREE.Mesh(ARC,sm(0x3a1018,{r:.5}));const w=hr*.16*mw;mouth.scale.set(w,w*.8,w*.8);mouth.position.set(mx,my,mz-hr*.01);mouth.rotation.z=Math.PI;head.add(mouth);
  open=new THREE.Mesh(SPH,sm(0x4a0e1a,{r:.6}));open.scale.set(w*.75,w*.5,w*.3);open.position.set(mx,my-w*.2,mz-hr*.04);open.visible=false;head.add(open);mouth.userData.w=w;}
 /* ears and tail */
 const ears=[];if(M.ears)for(const[p,r]of M.ears)for(const s of[1,-1]){const base=new THREE.Group();base.position.set(s*p[0],p[1],p[2]);base.rotation.set(r[0],s*r[1],s*r[2]);head.add(base);const flap=new THREE.Group();base.add(flap);put(flap,'Ear',s<0);ears.push({flap,s,a:0,v:0});}
 let tail=null;if(M.tail){tail=new THREE.Group();tail.position.set(...M.tail);hips.add(tail);put(tail,'Tail');}
 /* arms: shoulder → elbow, left mirrored for the right */
 const arms=[];for(const s of[1,-1]){const sh=new THREE.Group();sh.position.set(s*M.sh[0],M.sh[1],M.sh[2]);torso.add(sh);put(sh,'ArmU',s<0);const el=new THREE.Group();el.position.y=-M.upA;sh.add(el);put(el,'ArmF',s<0);arms.push({sh,el,s});}
 root.userData={rig:true,id,M,hips,torso,neck,head,eyes,lids,pupils,brows,mouth,open,ears,tail,arms,S:{blink:2+Math.random()*3,lid:0,look:0,lean:0,tail:0,tailV:0,cheer:0,wave:0,ik:1,hurt:0}};
 return root;}

/* ---------- two-bone IK in the torso's space ---------- */
const _g=new V(),_d=new V(),_p=new V(),_e=new V(),_q=new THREE.Quaternion(),_qi=new THREE.Quaternion(),DOWN=new V(0,-1,0),_f=new V(),_qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),_eu=new THREE.Euler(),_pq=new THREE.Quaternion(),_pqe=new THREE.Quaternion();
function ik(arm,G,M,w,poseQ,poseQe){const S=arm.sh.position,a=M.upA,b=M.foA;_d.subVectors(G,S);let L=_d.length();L=cl(L,Math.abs(a-b)+.01,(a+b)*.995);_d.normalize();
 _p.set(arm.s*.9,-1,-.15).normalize();_p.addScaledVector(_d,-_p.dot(_d)).normalize();const x=(a*a+L*L-b*b)/(2*L),h=Math.sqrt(Math.max(0,a*a-x*x));
 _e.copy(S).addScaledVector(_d,x).addScaledVector(_p,h);_f.subVectors(_e,S).normalize();_qa.setFromUnitVectors(DOWN,_f);
 _f.copy(_d).multiplyScalar(L).add(S).sub(_e).normalize();_qi.copy(_qa).invert();_f.applyQuaternion(_qi);_qb.setFromUnitVectors(DOWN,_f);
 if(w<1){_qa.slerp(poseQ,1-w);_qb.slerp(poseQe,1-w);}arm.sh.quaternion.copy(_qa);arm.el.quaternion.copy(_qb);}

/* Pose a driver. s: {t, dt, steer, v, air, spin, boost, mood:'race'|'cheer'|'sad', look(-1..1 back over a shoulder), drift, trick, accel, grips:[V,V] world or null, item} */
export function poseRacer(g,s){const U=g.userData,S=U.S,dt=s.dt,t=s.t,M=U.M;
 // blink
 S.blink-=dt;if(S.blink<0){S.lid=1;if(S.blink<-.12)S.blink=1.6+Math.random()*3.4;}else S.lid=Math.max(0,S.lid-dt*12);
 const cheer=s.mood==='cheer',sad=s.mood==='sad',hurt=s.spin>0;S.hurt=lerp(S.hurt,hurt?1:0,Math.min(1,dt*8));
 const close=hurt?0:cheer?.5*Math.max(0,Math.sin(t*3.2)):sad?.5:S.lid;
 for(const l of U.lids){const e=l.userData.er;l.scale.y=e*lerp(.26,1.12,close);l.position.y=e*lerp(1.1,.15,close);}
 const ps=hurt?1+.25*Math.sin(t*30):s.boost?1.15:1;U.pupils.forEach((p,k)=>{p.scale.setScalar(ps);p.position.x=lerp(p.position.x,cl(s.steer*.3+S.look*.6,-.8,.8)*U.M.hr*.06*(k?1:1),Math.min(1,dt*8));});
 // brows: determined while racing hard, raised when cheering, knotted when hit, sagging when sad
 const det=cl(s.v/30,0,1)*(s.boost||s.drift?1:.5);U.brows.forEach(b=>{const sd=b.userData.s;const tilt=hurt?-.5:sad?.45:cheer?-.15:-.32*det-(s.item?.25:0);b.rotation.y=0;b.rotation.x=0;
  b.rotation.set(0,0,Math.PI/2+tilt*sd);b.position.y=lerp(b.position.y,M.eye[1]+M.hr*.2*M.eye[3]*(cheer||hurt?1.75:sad?1.3:1.45-det*.12),Math.min(1,dt*10));});
 if(U.mouth){const w=U.mouth.userData.w,happy=cheer||s.trick||s.boost;U.mouth.rotation.z=sad||hurt?0:Math.PI;U.open.visible=cheer||hurt||s.trick;U.open.scale.y=w*(.5+(cheer?.25*Math.abs(Math.sin(t*8)):0));
  const k=happy?1.35:sad?.8:1;U.mouth.scale.x=lerp(U.mouth.scale.x,w*k,Math.min(1,dt*10));}
 // head: look into turns and back over the shoulder, nod on bumps, wobble when dizzy, droop when sad
 S.look=lerp(S.look,s.look||0,Math.min(1,dt*6));const dz=hurt?Math.sin(t*15)*.5:0;
 U.head.rotation.y=lerp(U.head.rotation.y,s.steer*.3+(s.drift||0)*.25+S.look*1.55+dz,Math.min(1,dt*9));
 U.head.rotation.x=lerp(U.head.rotation.x,sad?.4:cheer?-.3:s.boost?.08:-(cl(s.accel||0,-20,20))*.004,Math.min(1,dt*6));U.head.rotation.z=dz*.5+(cheer?Math.sin(t*6)*.18:0)-s.steer*.08;
 // torso: lean into the turn, tuck forward on a boost, twist round when looking back, bounce when cheering
 const lean=-(s.steer*.22+(s.drift||0)*.16);S.lean=lerp(S.lean,lean,Math.min(1,dt*7));
 U.torso.rotation.set(lerp(U.torso.rotation.x,(s.boost?.36:.24)+(sad?.22:0)+(cheer?-.12:0)+(s.air?-.08:0),Math.min(1,dt*6)),lerp(U.torso.rotation.y,S.look*.45,Math.min(1,dt*6)),S.lean+(hurt?Math.sin(t*12)*.12:0));
 U.hips.position.y=cheer?Math.abs(Math.sin(t*7))*.07:Math.sin(t*10)*.006*cl(s.v/30,0,1)+(s.air?.03:0);
 // ears: spring back with speed, bounce on landings and acceleration
 const spd=cl(s.v/30,0,1.3),acc=cl((s.accel||0)/20,-1,1);for(const e of U.ears){const tgt=-(spd*.7)+(s.air?.4:0)+(sad?.8:0)+(s.squash||0)*.8;e.v+=((tgt-e.a)*90-e.v*9-acc*18)*dt;e.a+=e.v*dt;e.flap.rotation.x=e.a*(M.earK==='long'?1:.5);e.flap.rotation.z=(M.earK==='flop'?.3:0)*e.s+Math.sin(t*9+e.s)*.05*spd;}
 if(U.tail){const wag=cheer?Math.sin(t*14)*.9:Math.sin(t*(4+spd*6))*(.2+.2*spd)-s.steer*.35-(s.drift||0)*.5;S.tailV+=((wag-S.tail)*80-S.tailV*8)*dt;S.tail+=S.tailV*dt;U.tail.rotation.set(-.1+spd*.25-(sad?-.4:0),S.tail,0);}
 // arms: IK onto the wheel grips; wave both arms when cheering, one fist pump for tricks, flail when hit
 const free=cheer?1:hurt?.8:s.trick?.55:0;S.wave=lerp(S.wave,free,Math.min(1,dt*(free?7:9)));
 if(!s.grips&&U.gripObjs){if(U.veh)U.veh.updateMatrixWorld(true);s.grips=U.gripObjs.map((o,k)=>(U.gw||(U.gw=[new V(),new V()]))[k].setFromMatrixPosition(o.matrixWorld));}else if(s.grips)g.updateMatrixWorld(true);
 U.arms.forEach((a,k)=>{const sd=a.s;let rx,rz;
  if(cheer){rx=Math.PI*.92+Math.sin(t*9+k*2.2)*.25;rz=sd*(.35+Math.sin(t*9+k)*.15);}else if(hurt){rx=2.2+Math.sin(t*20+k*3)*.6;rz=sd*.9;}else{rx=k?2.5:.4;rz=sd*(k?.3:.2);}
  _eu.set(-rx,0,rz,'XYZ');_pq.setFromEuler(_eu);_pqe.setFromEuler(_eu.set(cheer?-.5:-.3,0,0));
  if(s.grips&&s.grips[k]){_g.copy(s.grips[k]);U.torso.worldToLocal(_g);ik(a,_g,M,1-S.wave,_pq,_pqe);}
  else{a.sh.quaternion.slerp(_pq,Math.min(1,dt*8));a.el.quaternion.slerp(_pqe,Math.min(1,dt*8));}});}

/* ---------- the sculpted kart chassis: group 0 = lacquered paint (body, stripes, roundels), group 1 = black and chrome ---------- */
const KART_HARD=new Set([8,12]);
export const hasKartBody=()=>!!RACERS.kartBody;
export function kartBodyGeo(d,kc,acc){const L=LOOK[d.id]||{},col=c=>new THREE.Color(c);const paint=col(kc),stripe=col(acc??L.stripe??0xffffff);
 const pal=[paint,col(0xf2f2f6),paint,paint,paint,paint,paint,col(0xf4f4f8),col(0x1a1a20),paint,paint,stripe,col(0xd8dae2)];
 return partGeo('kartBody',pal,false,'k'+kc+'_'+(acc??L.stripe),KART_HARD);}
