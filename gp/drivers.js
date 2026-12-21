// KART GRAND PRIX — the Blender-sculpted drivers and kart bodies (js/chars3d/gpdrivers.js, built by tools/blender/gpkit.py)
// as live rigs: seat → hips → waist → torso (lean, tuck, trick twist) → neck → head (look back, nod, dizzy) with blinking
// eyes or glowing visors, a springy top piece (hair puffs, mohawk, antenna, feelers), and two-bone IK arms that hold the
// wheel or handlebar grips — and leave them to wind up and throw an item, punch the air on a trick or strike a victory pose.
import * as THREE from '../vendor/three.module.min.js';
import {GPPARTS,GPDRIVER_META,GPKART_META} from '../js/chars3d/gpdrivers.js';
const V=THREE.Vector3,cl=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- palette per driver: suit trim skin glow hair glove boot white dark acc metal stripe ---------- */
export const LOOK={
 rio:{suit:0xff7a2a,trim:0xfff2e0,skin:0x8a5a3c,glow:0x5afff0,hair:0x24161a,glove:0xffffff,boot:0x2a7aff,acc:0x2a7aff,metal:0xc8ccd6,stripe:0xffd23a,iris:0x4a2a14},
 vexa:{suit:0x7a2aff,trim:0xff3a8a,skin:0xf0c8a8,glow:0xff3a8a,hair:0xff2a9a,glove:0x1a1a22,boot:0x1a1a22,acc:0xffd23a,metal:0xe8ecf4,stripe:0xff3a8a,iris:0x2a2a2a},
 brass:{suit:0x2a5a3a,trim:0xd8b070,skin:0xe8b08a,glow:0x9ae0ff,hair:0xb04a1a,glove:0x5a3a22,boot:0x3a2a1a,acc:0x7a4a2a,metal:0xd8b04a,stripe:0xf4f0e8,iris:0x3a6a9a},
 nova:{suit:0xf2f4f8,trim:0x2ad0ff,skin:0xf2f4f8,glow:0x3affd8,hair:0xffffff,glove:0x2a2c34,boot:0x2ad0ff,acc:0x2ad0ff,metal:0x9aa2b4,stripe:0x2ad0ff,iris:0},
 torq:{suit:0xffb21e,trim:0x3a3e4a,skin:0xffb21e,glow:0xff3a1a,hair:0,glove:0x2a2c34,boot:0x2a2c34,acc:0xff3a1a,metal:0x8a909c,stripe:0x1a1c22,iris:0},
 gloop:{suit:0x5aff6a,trim:0xffffff,skin:0x6aff5a,glow:0xaaff4a,hair:0x2aa84a,glove:0x6aff5a,boot:0x6aff5a,acc:0xff4a9a,metal:0xffd23a,stripe:0xff4a9a,iris:0xff3a8a},
 skitter:{suit:0x2a8a9a,trim:0xffd23a,skin:0x3a3a6a,glow:0x8afff0,hair:0,glove:0x1a1a2a,boot:0x1a1a2a,acc:0xffd23a,metal:0x9aa2b4,stripe:0xffd23a,iris:0xff3a3a},
 magmor:{suit:0x3a2a2a,trim:0xff6a1a,skin:0x4a3a3a,glow:0xff6a10,hair:0x1e1616,glove:0x4a3a3a,boot:0x4a3a3a,acc:0xffc21a,metal:0x6a5a50,stripe:0xff6a1a,iris:0}};
export const DRIVER_IDS=Object.keys(GPDRIVER_META);
const SLOT_KEYS=['suit','trim','skin','glow','hair','glove','boot','white','dark','acc','metal','stripe'];
const GLOW=3,METAL=10;

const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=GPPARTS[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer)};DEC.set(name,d);return d;}
// one geometry per (part, palette, side): vertex colour = palette × baked AO; index groups: matte, lacquer, metal, glow
const GEO=new Map();
function partGeo(name,pal,gloss,mir,key){const ck=name+'|'+key+(mir?'m':'');if(GEO.has(ck))return GEO.get(ck);const d=decode(name);if(!d)return null;const n=d.n,P=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3);
 for(let i=0;i<n;i++){if(mir){P[i*3]*=-1;N[i*3]*=-1;}const sl=d.S[i],s=pal[sl]||pal[0],ao=sl===GLOW?1:.28+.72*Math.pow(d.A[i]/255,.85);C[i*3]=s.r*ao;C[i*3+1]=s.g*ao;C[i*3+2]=s.b*ao;}
 const G=[[],[],[],[]];for(let i=0;i<d.I.length;i+=3){const a=d.I[i],b=mir?d.I[i+2]:d.I[i+1],c=mir?d.I[i+1]:d.I[i+2],sl=d.S[a];G[sl===GLOW?3:sl===METAL?2:gloss.has(sl)?1:0].push(a,b,c);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
 const idx=[];let o=0;G.forEach((L,j)=>{idx.push(...L);g.addGroup(o,L.length,j);o+=L.length;});g.setIndex(idx);g.computeBoundingSphere();GEO.set(ck,g);return g;}
let MATS=null;
function mats(){if(MATS)return MATS;const rim=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);totalEmissiveRadiance+=diffuseColor.rgb*(.06+fr*.35);}');};
 const mk=(o,key)=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,...o});m.onBeforeCompile=rim;m.customProgramCacheKey=()=>key;return m;};
 MATS=[mk({roughness:.78,metalness:0,envMapIntensity:.7},'gpdF'),mk({roughness:.24,metalness:.1,envMapIntensity:1.25},'gpdL'),mk({roughness:.28,metalness:.85,envMapIntensity:1.3},'gpdM'),
  new THREE.MeshBasicMaterial({vertexColors:true,color:new THREE.Color(2.2,2.2,2.2),toneMapped:true})];return MATS;}
const MM=new Map();function sm(c,o={}){const k=c+JSON.stringify(o);if(MM.has(k))return MM.get(k);const m=new THREE.MeshStandardMaterial({color:c,roughness:o.r??.4,metalness:0,emissive:o.e??0,emissiveIntensity:o.ei??1});MM.set(k,m);return m;}
const SPH=new THREE.SphereGeometry(1,16,12),ARC=new THREE.TorusGeometry(1,.2,6,14,Math.PI);
const palOf=L=>SLOT_KEYS.map(k=>new THREE.Color(k==='white'?0xf4f4f8:k==='dark'?0x1c1c24:L[k]??0x888888));

/* ---------- kart body + steering ---------- */
export const BODY_IDS=['std','bike','buggy'];
export const bodyMeta=id=>GPKART_META[id];
export function makeBody(id,paint,accent){const M=GPKART_META[id],L={suit:paint,trim:0xf4f4f8,skin:paint,glow:accent,hair:0,glove:0x1c1c24,boot:0x1c1c24,acc:accent,metal:0xc8ccd6,stripe:accent};
 const pal=palOf(L),key=paint+'_'+accent,ms=mats(),gloss=new Set([0,1,9,11,8]);
 const nm={std:['kStd','sStd'],bike:['kBike','sBike'],buggy:['kBuggy','sBuggy']}[id];
 const body=new THREE.Mesh(partGeo(nm[0],pal,gloss,false,key),ms);body.castShadow=true;body.receiveShadow=true;
 const steer=new THREE.Group();steer.position.set(...M.grip);const tilt=new THREE.Group();tilt.rotation.x=M.tilt||0;steer.add(tilt);
 const sw=new THREE.Mesh(partGeo(nm[1],pal,gloss,false,key),ms);sw.castShadow=true;tilt.add(sw);
 // grip markers the IK hands reach for
 const grips=[-1,1].map(s=>{const o=new THREE.Object3D();if(M.steer==='bar')o.position.set(s*M.gripW,.02,-.04);else o.position.set(s*M.gripW,0,0);sw.add(o);return o;});
 return{body,steer,tilt,sw,grips,M};}

/* ---------- driver ---------- */
export const hasDriver=id=>!!GPDRIVER_META[id];
export function makeDriver(id){const M=GPDRIVER_META[id],L=LOOK[id],pal=palOf(L),ms=mats();
 const gloss=new Set(M.robot?[0,1,4,6,9,11]:M.golem?[9]:M.slime?[2,4,9,0]:[1,9,11,8]);
 const put=(par,name,mir)=>{const g=partGeo(id+name,pal,gloss,mir,id);if(!g)return null;const m=new THREE.Mesh(g,ms);m.castShadow=true;par.add(m);return m;};
 const root=new THREE.Group(),hips=new THREE.Group();root.add(hips);put(hips,'Hips');
 const torso=new THREE.Group();torso.position.y=M.torsoY;hips.add(torso);put(torso,'Torso');
 const neck=new THREE.Group();neck.position.set(...M.neck);torso.add(neck);const head=new THREE.Group();neck.add(head);put(head,'Head');
 // eyes (organic drivers): white, iris, pupil, highlight, blinking lid
 const eyes=[],lids=[],pupils=[];
 if(M.eyes){const iris=L.iris;for(const[ex,ey,ez,es]of M.eyes){const er=M.hr*.19*es,e=new THREE.Group();e.position.set(ex,ey,ez-er*.3);e.rotation.y=Math.atan2(ex,.6)*.6;head.add(e);
  const w=new THREE.Mesh(SPH,sm(0xffffff,{r:.15,e:0xffffff,ei:.08}));w.scale.set(er*.9,er*1.05,er*.6);e.add(w);
  const pg=new THREE.Group();pg.position.z=er*.36;e.add(pg);const ir=new THREE.Mesh(SPH,sm(iris,{r:.2}));ir.scale.set(er*.55,er*.62,er*.28);pg.add(ir);
  const pu=new THREE.Mesh(SPH,sm(0x0e0c14,{r:.1}));pu.scale.set(er*.3,er*.36,er*.2);pu.position.z=er*.08;pg.add(pu);const hl=new THREE.Mesh(SPH,sm(0xffffff,{e:0xffffff,ei:1}));hl.scale.setScalar(er*.14);hl.position.set(er*.18,er*.22,er*.22);pg.add(hl);
  const lid=new THREE.Mesh(SPH,sm(new THREE.Color(L.skin).getHex(),{r:.7}));lid.scale.set(er*.95,er*.3,er*.66);lid.position.set(0,er*1.0,er*.02);lid.userData.er=er;e.add(lid);
  eyes.push(e);lids.push(lid);pupils.push(pg);}}
 let mouth=null;if(M.mouth){const[mx,my,mz,mw]=M.mouth,w=M.hr*.16*mw;mouth=new THREE.Mesh(ARC,sm(0x3a1018,{r:.5}));mouth.scale.set(w,w*.8,w*.8);mouth.position.set(mx,my,mz-M.hr*.01);mouth.rotation.z=Math.PI;head.add(mouth);mouth.userData.w=w;}
 let top=null;if(M.top){top=new THREE.Group();top.position.set(...M.top);head.add(top);put(top,'Top');}
 // arms: shoulder → elbow pivots
 const arms=[1,-1].map(s=>{const sh=new THREE.Group();sh.position.set(s*M.sh[0],M.sh[1],M.sh[2]);torso.add(sh);put(sh,'ArmU',s<0);const el=new THREE.Group();el.position.y=-M.upA;sh.add(el);put(el,'ArmF',s<0);return{s,sh,el};});
 return{id,root,hips,torso,neck,head,eyes,lids,pupils,mouth,top,arms,M,blinkT:1+Math.random()*3,topA:0,topV:0,lean:0,look:0};}

/* ---------- two-bone IK in the torso frame ---------- */
const _S=new V(),_D=new V(),_E=new V(),_P=new V(),_T=new V(),_q=new THREE.Quaternion(),_qi=new THREE.Quaternion(),DOWN=new V(0,-1,0);
function ik(arm,T,a,b,pole){_S.copy(arm.sh.position);_D.subVectors(T,_S);let d=_D.length();d=cl(d,.05,(a+b)*.995);_D.normalize();
 const x=(a*a-b*b+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-x*x));_P.copy(pole).addScaledVector(_D,-pole.dot(_D)).normalize();
 _E.copy(_S).addScaledVector(_D,x).addScaledVector(_P,h);
 _T.subVectors(_E,_S).normalize();arm.sh.quaternion.setFromUnitVectors(DOWN,_T);
 _T.copy(_S).addScaledVector(_D,d).sub(_E).normalize();_qi.copy(arm.sh.quaternion).invert();_T.applyQuaternion(_qi);arm.el.quaternion.setFromUnitVectors(DOWN,_T);}

const _g=new V(),_m=new THREE.Matrix4(),_pole=new V(),_tgt=new V();
// s: {steer, spdF, boost, air, trick (0..1 phase or 0), trickKind, throw (0..1 phase), throwBack, celebrate (0..1), victory kind,
//     hurt, lookBack, glide, lean (bike), t}
export function poseDriver(d,s,grips,dt,t){const M=d.M,cel=s.celebrate||0;
 // torso: lean into turns, tuck on boosts, twist through tricks, bounce when celebrating
 const leanT=-s.steer*.22*Math.min(1,s.spdF+.25)+(s.bikeLean||0)*s.steer*-.25;d.lean+=(leanT-d.lean)*Math.min(1,dt*8);
 let tx=(s.boost?.16:0)+(s.bikeLean?.18:0),ty=0,tz=d.lean;
 if(s.trick>0){const f=s.trick;ty=Math.sin(f*Math.PI)*.6*(s.trickKind?1:-1);tx-=Math.sin(f*Math.PI)*.25;}
 if(s.throw>0){const f=s.throw;ty+=(f<.45?-.5*f/.45:-.5+(f-.45)/.55*.9)*(s.throwBack?-1:1);}
 if(cel>0){const v=s.victory||'arms';tz=tz*(1-cel)+Math.sin(t*(v==='spin'?3:5))*.12*cel;tx-=cel*.15;if(v==='bounce')d.hips.position.y=Math.abs(Math.sin(t*7))*.12*cel;else d.hips.position.y=0;}else d.hips.position.y=0;
 if(s.hurt>0){tz+=Math.sin(t*12)*.25;}
 d.torso.rotation.set(-tx,ty,tz,'YXZ');
 // head: look back / at the camera, dizzy wobble, nod with the throw
 let look=s.lookBack?2.4:0;if(s.hurt>0)look=Math.sin(t*10)*.7;if(cel>0)look=Math.sin(t*1.4)*.5*cel;d.look+=(look-d.look)*Math.min(1,dt*8);
 d.neck.rotation.set((s.hurt>0?Math.sin(t*9)*.25:0)+(cel?-.2*cel:0)+tx*.6,d.look-ty*.5,-tz*.5-(s.lookBack?0:s.steer*.12),'YXZ');
 // blink, pupils follow the steering
 d.blinkT-=dt;let bl=1;if(d.blinkT<0){bl=.1;if(d.blinkT<-.12)d.blinkT=2+Math.random()*4;}if(s.hurt>0)bl=.3;
 for(const l of d.lids){const er=l.userData.er;l.position.y=er*(.35+.65*bl);l.scale.y=er*(.3+(1-bl)*.75);}
 for(const p of d.pupils){p.position.x=s.steer*.012*-1;}
 if(d.mouth){const w=d.mouth.userData.w,open=s.hurt>0||cel>0||s.trick>0;d.mouth.scale.set(w,w*(open?1.3:.8),w*.8);d.mouth.rotation.z=s.hurt>0?0:Math.PI;}
 // top piece: spring
 if(d.top){const tgt=-(s.spdF||0)*.35-(s.air?-.3:0)+(s.boost?-.25:0);d.topV+=((tgt-d.topA)*90-d.topV*7)*dt;d.topA+=d.topV*dt;d.top.rotation.x=cl(d.topA,-1,.8);d.top.rotation.z=Math.sin(t*6)*.06*(1+(s.spdF||0))+(cel?Math.sin(t*9)*.25*cel:0);}
 // arms: targets in torso space
 d.torso.updateMatrixWorld(true);_m.copy(d.torso.matrixWorld).invert();
 for(const a of d.arms){const s0=a.s,side=s0>0?1:0;let T=_tgt;
  if(grips){grips[side].getWorldPosition(_g);_g.applyMatrix4(_m);T.copy(_g);}else T.set(s0*.16,M.sh[1]-.25,.35);
  let free=0;const sx=a.sh.position.x,sy=a.sh.position.y;
  // a raised fist on trick landings and in the air on tricks (the outer hand)
  if(s.trick>0&&s0===(s.trickKind?1:-1)){free=Math.sin(s.trick*Math.PI);_P.set(sx+s0*.12,sy+.42,.05);}
  // throw: right hand winds back then whips forward (or over the shoulder for a backward throw)
  if(s.throw>0&&s0<0){const f=s.throw;free=Math.sin(Math.min(1,f*1.3)*Math.PI*.5+.0)*(1-Math.max(0,(f-.75)/.25));
   if(s.throwBack)_P.set(sx-.1,sy+.25-.1*f,f<.45?.25:-.35);else _P.set(sx-.05,sy+.18+(f<.45?.15:-.1),f<.45?-.3:.5);}
  if(cel>0){const v=s.victory||'arms';free=Math.max(free,cel);
   if(v==='arms'||v==='bounce')_P.set(sx+s0*.18,sy+.48+Math.sin(t*8+s0)*.04,.05);
   else if(v==='pump'){const up=s0>0?1:Math.abs(Math.sin(t*6));_P.set(sx+s0*.08,sy+(s0>0?.1:.48*up),s0>0?.25:.1);}
   else if(v==='wave'){_P.set(sx+s0*(s0>0?.1:.3+Math.sin(t*9)*.12),sy+(s0>0?.05:.45),s0>0?.3:.1);}
   else if(v==='flex'){_P.set(sx+s0*.32,sy+.18,.02);}
   else if(v==='spin'){_P.set(sx+s0*.4,sy+.05,Math.sin(t*4+s0)*.15);}
   else if(v==='salute'){_P.set(s0>0?sx+.05:sx+.12,s0>0?sy+.05:sy+.42,s0>0?.3:.2);}
   else _P.set(sx+s0*.25,sy+.4,.15);}
  if(s.hurt>0){free=Math.max(free,.8);_P.set(sx+s0*.3,sy+.3+Math.sin(t*14+s0*2)*.12,.1+Math.cos(t*12)*.1);}
  if(!grips&&!free){free=1;_P.set(sx+s0*.1,sy-.3,.3);}
  if(free>0)T.lerp(_P,cl(free,0,1));
  _pole.set(s0*.9,-.6,-.4);
  ik(a,T,M.upA,M.foA,_pole);}}

/* ---------- a whole racer's drivers + body, for menus and thumbnails ---------- */
export function driverHeight(id){const M=GPDRIVER_META[id];return M.torsoY+M.neck[1]+M.hr*2;}
