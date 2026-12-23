// LONG SHOT — procedural people: one skinned mesh per person (rigid-skinned parts, vertex-coloured outfit),
// bone-attached props, a pose library (walk/run/talk/phone/drink/smoke/sit/guard/ski/cower…) and a verlet ragdoll.
import * as THREE from '../vendor/three.module.min.js';
import {makeHuman,humanBone,humanHeight,humanEye} from '../js/human3d.js';
const V=THREE.Vector3,Q=THREE.Quaternion,M4=THREE.Matrix4;
const C=h=>new THREE.Color(h);
const CY=(r1,r2,h,s=10,open=false)=>new THREE.CylinderGeometry(r1,r2,h,s,1,open),BX=(w,h,d)=>new THREE.BoxGeometry(w,h,d),SP=(r,a=12,b=10,t0=0,t1=Math.PI)=>new THREE.SphereGeometry(r,a,b,0,Math.PI*2,t0,t1);
const mtx=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new M4().compose(new V(x,y,z),new Q().setFromEuler(new THREE.Euler(rx,ry,rz)),new V(sx,sy,sz));
// bone ids
export const B={root:0,hips:1,spine:2,chest:3,head:4,uaL:5,faL:6,uaR:7,faR:8,thL:9,shL:10,thR:11,shR:12};
const PARENT=[-1,0,1,2,3,3,5,3,7,1,9,1,11];
const BIND=[[0,0,0],[0,.96,0],[0,.1,0],[0,.2,0],[0,.27,0],[.19,.22,0],[0,-.29,0],[-.19,.22,0],[0,-.29,0],[.095,-.02,0],[0,-.45,0],[-.095,-.02,0],[0,-.45,0]];
const SKIN=[0xf1c9a5,0xd9a47c,0xb07850,0x8a5a3a,0x5e3a24,0xe8b896];
const HAIR=[0x1a1410,0x3a2616,0x6a4422,0xb08a50,0x8a8a88,0xd8c49a,0x2a1a10];
export const pick=(a,r=Math.random)=>a[Math.floor(r()*a.length)];
export function randomLook(r=Math.random){return{skin:pick(SKIN,r),hair:pick(HAIR,r),hs:pick(['short','short','long','bun','bald','pony'],r)};}

const MAT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0});
function addPart(acc,g,col,bone,m){g=g.index?g.toNonIndexed():g.clone();if(m)g.applyMatrix4(m);acc.push({g,col:C(col),bone});}
// ---- people: the realistic skinned human (js/human3d.js) wears the outfit; hats, glasses, ties, medals, skirts and
// bun/pony hair stay small rigid pieces on the rig's pivots ----
const IRIS=[0x4a2e18,0x3a6a8a,0x4a6a3a,0x2a1a10,0x6a5030];
function humanFor(o,lod){const K=o.female?'f':'m',t=o.topT,top=o.top;
 const opt={body:K,lod,skin:o.skin,hair:o.hair,hairStyle:{long:'long',bald:'bald'}[o.hs]??'crop',iris:IRIS[((o.hair|0)>>>4)%IRIS.length],
  pants:o.pants,shirt:top,sleeve:'long',boots:o.boots??o.shoes??0x1c1a18,bootH:o.boots?undefined:humanBone(K,'footL').h[1]+.05,gloves:o.gloves??null};
 if(t==='tee')opt.sleeve='short';
 if(t==='suit'||t==='uniform'){const lt=C(top);opt.shirt=o.shirt??(lt.r+lt.g+lt.b>2.2?0x262a36:0xf2f2f2);opt.jacket=top;opt.tuck=true;{const a=C(top),b=C(o.pants);if(Math.abs(a.r-b.r)+Math.abs(a.g-b.g)+Math.abs(a.b-b.b)<.25)opt.pants=b.multiplyScalar(.5).getHex();}if(t==='uniform')opt.belt=0x2a2420;}
 if(t==='coat'){opt.shirt=o.shirt??0xe8e4dc;opt.jacket=top;opt.jacketHem=.1;opt.jacketV=.24;opt.belt=o.belt??0x2a2420;}
 if(t==='vest'){opt.shirt=o.shirt??0xf0f0f0;opt.vest=top;opt.tuck=true;}
 if(t==='hivis'||o.vest)opt.vest=o.vestC??0xff7a10;
 if(t==='dress'){opt.sleeve='none';opt.pants=top;opt.shorts=true;opt.tuck=true;}
 if(t==='ski')opt.pants=top;
 return makeHuman(opt);}
// rigid extras, merged per pivot into one vertex-coloured mesh
function mergeParts(list){let n=0;for(const p of list)n+=p.g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let k=0;
 for(const p of list){const pa=p.g.attributes.position.array,na=p.g.attributes.normal.array;pos.set(pa,k*3);nor.set(na,k*3);for(let i=0;i<pa.length/3;i++){col[(k+i)*3]=p.col.r;col[(k+i)*3+1]=p.col.g;col[(k+i)*3+2]=p.col.b;}k+=pa.length/3;p.g.dispose();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));return g;}
function extras(o,K){const P={head:[],face:[],chest:[],hips:[]};const add=(k,g,col,m)=>{g=g.clone();if(m)g.applyMatrix4(m);if(g.index)g=g.toNonIndexed();P[k].push({g,col:C(col)});};
 const f=K==='f',t=o.topT,top=o.top,hc=o.hair,fz=f?0:.066;// fz: how far this chest's front sits ahead of the old cast's
 // chest pieces (chest pivot space)
 if(o.tie)add('chest',BX(.034,.25,.014),o.tie,f?mtx(0,.05,.1,-.25):mtx(0,.01,.19,-.14));
 if(t==='uniform'){const a=humanBone(K,'armL').h,c=humanBone(K,'chest').h;for(const s of[-1,1])add('chest',BX(.1,.02,.08),0xd8b040,mtx(s*(a[0]-.035),a[1]-c[1]+.035,a[2]-c[2]));
  if(o.medals)for(let i=0;i<4;i++)add('chest',BX(.025,.04,.01),[0xd04030,0x3060d0,0xd8b040,0x30a050][i],mtx(.05+i*.026,f?.1:.07,f?.07:.165));}
 if(t==='coat')add('hips',CY(f?.19:.185,f?.26:.25,.52,14,true),top,mtx(0,-.2,f?.015:0,0,0,0,1,1,.78));
 if(t==='dress')add('hips',CY(.17,.28,.5,14,true),top,mtx(0,-.2,f?.0:.01,0,0,0,1,1,.82));
 if(o.scarf){add('head',new THREE.TorusGeometry(.072,.03,6,12),o.scarf,mtx(0,-.02,0,Math.PI/2,0,0,1,1,.9));add('chest',BX(.07,.2,.03),o.scarf,mtx(.06,.12,.13+fz*.5,0,0,.1));}
 // head pieces (placed as the old cast's head; the head group fits them to this head)
 if(o.hs==='bun')add('head',SP(.05,8,6),hc,mtx(0,.25,-.085));
 if(o.hs==='pony')add('head',CY(.028,.014,.22,6),hc,mtx(0,.08,-.125,.3));
 const hat=o.hat||'none',hC=o.hatC??0x2a2a2a,H=(g,c,m)=>add('head',g,c,m);
 if(hat==='fedora'){H(CY(.17,.17,.014,16),hC,mtx(0,.235,0));H(CY(.095,.11,.11,12),hC,mtx(0,.29,0));H(CY(.112,.112,.024,12),o.band??0x161210,mtx(0,.255,0));}
 else if(hat==='wide'){H(CY(.25,.25,.012,18),hC,mtx(0,.235,0));H(CY(.1,.115,.1,12),hC,mtx(0,.285,0));H(CY(.117,.117,.022,12),o.band??0x3a2a1a,mtx(0,.25,0));}
 else if(hat==='cap'){H(SP(.115,12,8,0,Math.PI*.5),hC,mtx(0,.19,0));H(BX(.16,.015,.11),hC,mtx(0,.195,.12,-.1));}
 else if(hat==='beanie'){H(SP(.116,12,8,0,Math.PI*.55),hC,mtx(0,.18,0,0,0,0,1,1.12,1));H(SP(.035,6,5),o.pom??0xf0f0f0,mtx(0,.31,0));}
 else if(hat==='hardhat'){H(SP(.125,14,8,0,Math.PI*.5),hC,mtx(0,.2,0));H(CY(.15,.15,.014,16),hC,mtx(0,.205,.02));H(BX(.03,.03,.24),hC,mtx(0,.32,0));}
 else if(hat==='helmet')H(SP(.13,14,8,0,Math.PI*.55),hC,mtx(0,.17,-.005));
 else if(hat==='skihelm')H(SP(.128,14,10,0,Math.PI*.62),hC,mtx(0,.16,-.01,-.2));
 else if(hat==='peaked'){H(CY(.13,.105,.07,14),hC,mtx(0,.28,.01,-.08));H(CY(.107,.107,.035,12),o.band??0x1a1a1a,mtx(0,.25,0));H(BX(.15,.012,.07),0x101010,mtx(0,.235,.11,-.25));H(BX(.05,.03,.01),0xd8b040,mtx(0,.285,.12,-.08));}
 else if(hat==='beret')H(SP(.12,12,6,0,Math.PI*.4),hC,mtx(.02,.2,0,0,0,-.2,1,.7,1));
 // glasses sit on this face's eyes (neck pivot space)
 const E=HUMAN_EYES(K),gl=o.glasses;
 if(gl==='sun'){for(const s of[-1,1])add('face',BX(.05,.028,.01),0x050505,mtx(s*E.x,E.y,E.z+.016));add('face',BX(.03,.008,.008),0x050505,mtx(0,E.y+.006,E.z+.018));}
 else if(gl==='goggles'){add('face',BX(.15,.05,.03),o.goggleC??0xd8a020,mtx(0,E.y,E.z+.01));add('head',CY(.118,.118,.03,14,true),0x1a1a1a,mtx(0,.18,0,0,0,0,1,1,1.05));}
 const out={};for(const k in P)if(P[k].length){const m=new THREE.Mesh(mergeParts(P[k]),MAT);m.castShadow=true;out[k]=m;}return out;}
const EYES={};
function HUMAN_EYES(K){if(EYES[K])return EYES[K];const L=humanEye(K),n=humanBone(K,'neck').h;return EYES[K]={x:L[0],y:L[1]-n[1],z:L[2]-n[2]+L[3]};}

// shared prop meshes
let PROPS=null;
function props(){if(PROPS)return PROPS;const std=o=>new THREE.MeshStandardMaterial(o);
 const m={metal:std({color:0xb8bcc2,metalness:.85,roughness:.3}),black:std({color:0x141414,roughness:.5}),brown:std({color:0x5a3a20,roughness:.7}),paper:std({color:0xf0f0ea,roughness:.9}),
  glass:std({color:0xd8f0ff,roughness:.05,metalness:.1,transparent:true,opacity:.45}),wine:std({color:0x8a1020,roughness:.2,emissive:0x200008}),cig:std({color:0xf0f0f0,roughness:.8}),ember:new THREE.MeshBasicMaterial({color:0xff6a20}),
  gun:std({color:0x1c1d20,metalness:.6,roughness:.45}),canopy:std({color:0x18181c,roughness:.6,side:THREE.DoubleSide}),canopyR:std({color:0x8a1a20,roughness:.6,side:THREE.DoubleSide}),ski:std({color:0xe8e8ea,roughness:.4}),skiR:std({color:0xd02a20,roughness:.4}),pole:std({color:0x30343a,metalness:.6,roughness:.4})};
 const G={briefcase:new THREE.Group(),clipboard:new THREE.Group(),drink:new THREE.Group(),phone:new THREE.Group(),cig:new THREE.Group(),umbrella:new THREE.Group(),rifle:new THREE.Group(),ski:new THREE.Group(),pole:new THREE.Group(),case:new THREE.Group()};
 const add=(grp,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;grp.add(o);return o;};
 add(G.briefcase,BX(.1,.3,.42),m.metal,0,-.18,0);add(G.briefcase,BX(.03,.05,.12),m.black,0,-.01,0);
 add(G.case,BX(.1,.3,.42),m.black,0,-.18,0);add(G.case,BX(.03,.05,.12),m.black,0,-.01,0);
 add(G.clipboard,BX(.23,.31,.012),m.brown,0,0,0);add(G.clipboard,BX(.2,.26,.004),m.paper,0,-.01,.008);
 add(G.drink,CY(.028,.022,.09,8),m.glass,0,0,0);add(G.drink,CY(.024,.02,.05,8),m.wine,0,-.015,0);
 add(G.phone,BX(.035,.075,.01),m.black,0,0,0);
 add(G.cig,CY(.004,.004,.07,5),m.cig,0,0,0,0,0,Math.PI/2);add(G.cig,SP(.006,5,4),m.ember,.036,0,0);
 add(G.umbrella,CY(.008,.008,.95,5),m.black,0,.47,0);const can=new THREE.ConeGeometry(.55,.22,8,1,true);add(G.umbrella,can,m.canopy,0,.98,0);
 add(G.rifle,BX(.05,.09,.62),m.gun,0,0,.08);add(G.rifle,CY(.014,.014,.34,6),m.gun,0,.02,.55,Math.PI/2);add(G.rifle,BX(.035,.15,.06),m.gun,0,-.1,.16,.25);add(G.rifle,BX(.045,.1,.24),m.gun,0,-.02,-.3);
 add(G.ski,BX(.08,.02,1.7),m.ski,0,0,0);add(G.ski,BX(.082,.025,.12),m.black,0,.015,0);
 add(G.pole,CY(.008,.008,1.15,5),m.pole,0,-.5,0);
 PROPS={G,m};return PROPS;}
const propGeo=k=>props().G[k];

const _v=new V(),_v2=new V(),_q=new Q(),_q2=new Q(),_m=new M4();
export class Rig{
 constructor(o,height=1,lod='hi'){this.o=o;const K=o.female?'f':'m';this.K=K;const bones=[];for(let i=0;i<13;i++){const b=new THREE.Bone();b.position.fromArray(BIND[i]);bones.push(b);if(PARENT[i]>=0)bones[PARENT[i]].add(b);}
  this.bones=bones;this.mesh=new THREE.Group();this.mesh.add(bones[0]);
  const hu=humanFor(o,lod);this.human=hu;this.mesh.add(hu.root);
  hu.link({hips:bones[1],spine:bones[2],chest:bones[3],neck:bones[4],armL:bones[5],foreL:bones[6],armR:bones[7],foreR:bones[8],legL:bones[9],kneeL:bones[10],legR:bones[11],kneeR:bones[12]});
  this.hipY=bones[1].position.y;
  // where the hands and feet sit in their pivots' rest space, and each segment's rest direction (for the ragdoll)
  const bh=n=>new V().fromArray(humanBone(K,n).h),rel=(a,b)=>bh(b).sub(bh(a));
  this.off={hL:rel('foreL','handL'),hR:rel('foreR','handR'),fL:rel('kneeL','footL'),fR:rel('kneeR','footR'),head:new V(0,humanBone(K,'head').h[1]-humanBone(K,'neck').h[1]+.07,.03)};
  this.rd={uaL:rel('armL','foreL').normalize(),faL:rel('foreL','handL').normalize(),uaR:rel('armR','foreR').normalize(),faR:rel('foreR','handR').normalize(),
   thL:rel('legL','kneeL').normalize(),shL:rel('kneeL','footL').normalize(),thR:rel('legR','kneeR').normalize(),shR:rel('kneeR','footR').normalize()};
  const X=extras(o,K);this.extras=X;
  if(X.chest){X.chest.position.z=K==='f'?0:0;bones[3].add(X.chest);}if(X.hips)bones[1].add(X.hips);if(X.face)bones[4].add(X.face);
  if(X.head){// the old cast's head pieces: scale to this head and lift to its crown
   const crown=humanHeight(K)-humanBone(K,'neck').h[1],hz=humanBone(K,'head').h[2]-humanBone(K,'neck').h[2];X.head.scale.set(.86,.9,.92);X.head.position.set(0,crown-.267*.9+.004,hz-.012);bones[4].add(X.head);}
  this.root=new THREE.Group();this.root.add(this.mesh);this.root.scale.setScalar(height);this.h=height;
  this.P=new Float32Array(24);this.T=new Float32Array(24);this.props={};
  const fz=K==='f'?-.01:.066,at=(side,x,y,z)=>this.off['h'+side].clone().addScaledVector(this.rd['fa'+side],.075).add(new V(x,y+.3,z));
  if(o.umbrella){const u=propGeo('umbrella').clone();u.position.set(-.16,.12,.26+fz);this.bones[B.chest].add(u);this.props.umbrella=u;if(o.umbrellaC)u.children[1].material=props().m.canopyR;}
  if(o.rifle){const r=propGeo('rifle').clone();r.position.set(-.1,.05,.2+fz);r.rotation.set(.45,0,0);this.bones[B.chest].add(r);this.props.rifle=r;}
  if(o.briefcase){const b=propGeo(o.briefcase==='black'?'case':'briefcase').clone();b.position.copy(at('R',0,-.31,0));this.bones[B.faR].add(b);this.props.briefcase=b;}
  if(o.clipboard){const c=propGeo('clipboard').clone();c.position.copy(at('L',-.02,-.3,.06));c.rotation.set(-1.3,0,1.45);this.bones[B.faL].add(c);this.props.clipboard=c;}
  if(o.drink){const d=propGeo('drink').clone();d.position.copy(at('R',0,-.33,.04));this.bones[B.faR].add(d);this.props.drink=d;}
  if(o.skis){for(const[b,sd]of[[B.shL,'L'],[B.shR,'R']]){const s=propGeo('ski').clone();s.position.copy(this.off['f'+sd]).add(new V(0,-.065,.21));this.bones[b].add(s);(this.props.skis=this.props.skis||[]).push(s);}
   for(const[b,sd]of[[B.faL,'L'],[B.faR,'R']]){const p=propGeo('pole').clone();p.position.copy(at(sd,0,-.3,0));p.rotation.x=.5;this.bones[b].add(p);(this.props.poles=this.props.poles||[]).push(p);}}
  const ph=propGeo('phone').clone();ph.position.copy(at('R',.02,-.31,.03));ph.visible=false;this.bones[B.faR].add(ph);this.props.phone=ph;
  const cg=propGeo('cig').clone();cg.position.copy(at('R',0,-.33,.03));cg.visible=false;this.bones[B.faR].add(cg);this.props.cig=cg;
  this.rag=null;}
 dispose(){this.human.dispose();for(const k in this.extras)this.extras[k].geometry.dispose();}
 setProp(k,on){const p=this.props[k];if(p&&p.visible!==on)p.visible=on;}
 // apply pose array (smoothed) to bones
 apply(dt,rate=10){const P=this.P,T=this.T,k=dt<0?1:Math.min(1,dt*rate);for(let i=0;i<24;i++)P[i]+=(T[i]-P[i])*k;const b=this.bones;
  b[1].position.y=this.hipY+P[0];b[1].rotation.set(P[1],0,P[22]);b[2].rotation.set(P[2],P[3],P[23]);b[3].rotation.set(P[4],P[3]*.6,0);b[4].rotation.set(P[5],P[6],0);
  b[5].rotation.set(P[7],P[8],P[9]);b[6].rotation.set(P[10],0,0);b[7].rotation.set(P[11],P[12],P[13]);b[8].rotation.set(P[14],0,0);
  b[9].rotation.set(P[15],0,P[16]);b[10].rotation.set(P[17],0,0);b[11].rotation.set(P[18],0,P[19]);b[12].rotation.set(P[20],0,0);this.mesh.rotation.z=P[21];this.human.sync();}
 // ---- ragdoll ----
 startRagdoll(world,imp,hitPart,extra){const b=this.bones;this.root.updateMatrixWorld(true);const wp=i=>b[i].getWorldPosition(new V());const loc=(i,x,y,z)=>new V(x,y,z).applyMatrix4(b[i].matrixWorld),lv=(i,v)=>v.clone().applyMatrix4(b[i].matrixWorld);
  const pts=[wp(B.hips),loc(B.thL,0,0,0),loc(B.thR,0,0,0),wp(B.head),loc(B.uaL,0,0,0),loc(B.uaR,0,0,0),lv(B.head,this.off.head),loc(B.faL,0,0,0),loc(B.faR,0,0,0),lv(B.faL,this.off.hL),lv(B.faR,this.off.hR),loc(B.shL,0,0,0),loc(B.shR,0,0,0),lv(B.shL,this.off.fL),lv(B.shR,this.off.fR)];
  // 0 pelvis 1 hipL 2 hipR 3 neck 4 shL 5 shR 6 head 7 elbL 8 elbR 9 handL 10 handR 11 kneeL 12 kneeR 13 footL 14 footR
  const vel=pts.map(()=>new V());const weight=[.7,.5,.5,.9,.8,.8,1,.9,.9,1,1,.4,.4,.2,.2];const hitIdx={head:6,torso:3,arm:8,leg:12}[hitPart]??3;
  pts.forEach((p,i)=>{const d=p.distanceTo(pts[hitIdx]);const f=Math.max(.15,1-d*.7)*weight[i];vel[i].copy(imp).multiplyScalar(f);if(extra)vel[i].add(extra);});
  const prev=pts.map((p,i)=>p.clone().addScaledVector(vel[i],-1/60));
  const L=[[0,1],[0,2],[1,2],[0,3],[3,4],[3,5],[4,5],[0,4],[0,5],[1,4],[2,5],[1,3],[2,3],[3,6],[4,6],[5,6],[4,7],[7,9],[5,8],[8,10],[1,11],[11,13],[2,12],[12,14],[4,9,1],[5,10,1],[1,13,1],[2,14,1],[11,12,2],[13,14,2],[9,10,2],[0,6,1]];
  const cons=L.map(([a,c,t])=>({a,c,d:pts[a].distanceTo(pts[c]),t:t||0}));
  this.rag={pts,prev,cons,t:0,sleep:0,world,inv:new M4(),wet:false,ground:false};this.mesh.rotation.z=0;}
 stepRagdoll(dt){const r=this.rag;if(!r||r.sleep>1.5)return false;r.t+=dt;const g=9.81;let maxv=0;const h=Math.min(dt,1/40);const W=r.world;
  for(let i=0;i<r.pts.length;i++){const p=r.pts[i],q=r.prev[i];let vx=(p.x-q.x)*.995,vy=(p.y-q.y)*.995,vz=(p.z-q.z)*.995;q.copy(p);
   const wy2=W.waterAt(p.x,p.z);const inW=wy2!==null&&p.y<wy2-.1;if(inW){vx*=.9;vy*=.9;vz*=.9;vy+=(1.2*g)*h*h;r.wet=true;}p.x+=vx;p.y+=vy-g*h*h;p.z+=vz;maxv=Math.max(maxv,Math.abs(vx)+Math.abs(vy)+Math.abs(vz));}
  for(let it=0;it<6;it++){for(const c of r.cons){const A=r.pts[c.a],Bp=r.pts[c.c];_v.subVectors(Bp,A);const d=_v.length()||1e-6;
    if(c.t===1&&d>=c.d*.55)continue;if(c.t===2&&d>=.16)continue;const tgt=c.t===1?c.d*.55:c.t===2?.16:c.d;const k=(d-tgt)/d*.5;A.addScaledVector(_v,k);Bp.addScaledVector(_v,-k);}
   for(let i=0;i<r.pts.length;i++){const p=r.pts[i];const gy=r.world.groundAt(p.x,p.z,p.y+.3)+(i===6?.11:.06);if(p.y<gy){p.y=gy;const q=r.prev[i];q.x+=(p.x-q.x)*.35;q.z+=(p.z-q.z)*.35;r.ground=true;}r.world.pushOut&&r.world.pushOut(p,.08);}}
  if(maxv<.004&&r.t>.6)r.sleep+=dt;else r.sleep=0;this.poseFromRag();return true;}
 poseFromRag(){const r=this.rag,b=this.bones,P=r.pts;this.mesh.updateMatrixWorld(true);r.inv.copy(this.mesh.matrixWorld).invert();const L=P.map(p=>p.clone().applyMatrix4(r.inv));
  const up=_v.subVectors(L[3],L[0]).normalize(),side=_v2.subVectors(L[1],L[2]);side.addScaledVector(up,-side.dot(up)).normalize();const fw=new V().crossVectors(side,up);
  _m.makeBasis(side,up,fw);const hq=new Q().setFromRotationMatrix(_m);b[1].position.copy(L[0]);b[1].quaternion.copy(hq);b[2].quaternion.identity();b[3].quaternion.identity();b[0].quaternion.identity();b[0].position.set(0,0,0);
  const chestQ=hq,inv=chestQ.clone().invert();const dirQ=(from,to,rest)=>{_v.subVectors(L[to],L[from]).normalize();return new Q().setFromUnitVectors(rest,_v);},rd=this.rd;
  b[4].quaternion.copy(inv).multiply(dirQ(3,6,new V(0,1,0)));
  // each segment turns from its rest direction to where the ragdoll put it (the human's arms and shins don't rest straight down)
  for(const[ua,fa,s,e,h,u,f]of[[5,6,4,7,9,rd.uaL,rd.faL],[7,8,5,8,10,rd.uaR,rd.faR]]){const uw=dirQ(s,e,u);b[ua].quaternion.copy(inv).multiply(uw);const ui=uw.clone().invert();b[fa].quaternion.copy(ui).multiply(dirQ(e,h,f));}
  for(const[th,sh,hp,kn,ft,u,f]of[[9,10,1,11,13,rd.thL,rd.shL],[11,12,2,12,14,rd.thR,rd.shR]]){const thw=dirQ(hp,kn,u);b[th].quaternion.copy(inv).multiply(thw);const ti=thw.clone().invert();b[sh].quaternion.copy(ti).multiply(dirQ(kn,ft,f));}
  this.human.sync();}
 get ragPelvis(){return this.rag?this.rag.pts[0]:null;}
}

// ---------- pose library: writes target angles into rig.T ----------
// indices: 0 hipsY 1 hipsX 2 spineX 3 spineY 4 chestX 5 headX 6 headY 7-9 uaL xyz 10 faL 11-13 uaR xyz 14 faR 15 thLx 16 thLz 17 shL 18 thRx 19 thRz 20 shR 21 roll 22 hipsZ 23 spineZ
export function pose(rig,act,ph,sp,t,o={}){const T=rig.T;T.fill(0);const s=Math.sin(ph),c=Math.cos(ph);
 // base: relaxed arms
 T[7]=.05;T[9]=.03;T[10]=-.18;T[11]=.05;T[13]=-.03;T[14]=-.18;T[5]=.02;
 const breathe=Math.sin(t*1.7+ph*.1)*.02;T[4]=breathe;
 if(sp>.15&&act!=='ski'&&act!=='ride'){const run=sp>2.6,A=run?.75:.42+sp*.03;T[15]=-s*A;T[18]=s*A;T[17]=Math.max(0,Math.sin(ph-1.3))*(run?1.5:.85)+.08;T[20]=Math.max(0,Math.sin(ph+Math.PI-1.3))*(run?1.5:.85)+.08;
  T[0]=-Math.abs(c)*(run?.05:.025)-(run?.06:0);T[3]=s*.08;T[2]=run?.22:.04;T[7]=s*(run?.8:.38);T[11]=-s*(run?.8:.38);T[10]=run?-1.45:-.3;T[14]=run?-1.45:-.3;
  if(o.panic){T[9]=2.2;T[13]=-2.2;T[10]=-1.6;T[14]=-1.6;T[7]=-.4;T[11]=-.4;}
  if(o.rifle){T[11]=-.45;T[13]=-.1;T[14]=-1.15;T[7]=-.85;T[9]=.32;T[10]=-.75;}
  if(o.briefcase){T[11]=-s*.15;T[14]=-.1;}
  if(o.umbrella){T[11]=-.5;T[13]=-.15;T[14]=-1.5;}
  if(o.clipboard){T[7]=-.25;T[9]=.12;T[10]=-1.75;}
  return;}
 switch(act){
  case'talk':{const g=Math.max(0,Math.sin(t*1.3+ph))*.5;T[11]=-.25-g*.4;T[13]=-.2;T[14]=-1.1-g*.5+Math.sin(t*4.1)*.12;T[5]=Math.sin(t*.9+ph)*.08;T[6]=Math.sin(t*.4+ph)*.25;T[7]=-.1;T[10]=-.5;break;}
  case'phone':T[11]=-.35;T[13]=-.55;T[12]=.3;T[14]=-2.35;T[6]=-.25+Math.sin(t*.5)*.15;T[5]=.1;T[7]=-.15;T[10]=-1.2;T[9]=.3;break;
  case'drink':{const sip=(t*.25+ph)%1<.12;T[11]=sip?-.6:-.25;T[13]=-.15;T[14]=sip?-2.2:-1.45;T[5]=sip?-.25:.04;T[6]=Math.sin(t*.4+ph)*.2;break;}
  case'smoke':{const puff=(t*.2+ph)%1<.15;T[11]=puff?-.55:-.15;T[13]=-.2;T[14]=puff?-2.25:-1.25;T[7]=-.3;T[9]=.2;T[10]=-1.6;T[6]=Math.sin(t*.3+ph)*.3;break;}
  case'guard':T[11]=-.45;T[13]=-.1;T[14]=-1.15;T[7]=-.85;T[9]=.32;T[10]=-.75;T[6]=Math.sin(t*.35+ph)*.7;break;
  case'arms':T[7]=-.35;T[9]=.25;T[10]=-1.95;T[11]=-.35;T[13]=-.25;T[14]=-1.95;T[6]=Math.sin(t*.3+ph)*.5;break;
  case'sit':T[0]=-.47;T[15]=-1.55;T[18]=-1.55;T[17]=1.5;T[20]=1.5;T[2]=-.1;T[7]=-.5;T[11]=-.5;T[10]=-.6;T[14]=-.6;T[6]=Math.sin(t*.3+ph)*.3;break;
  case'lounge':T[0]=-.6;T[1]=-1.1;T[15]=-.4;T[18]=-.3;T[17]=.2;T[20]=.4;T[7]=-.2;T[9]=1.2;T[10]=-1.8;T[11]=-.2;T[13]=-1.2;T[14]=-1.8;T[5]=.4;break;
  case'lean':T[2]=.55;T[4]=.15;T[7]=-1.2;T[10]=-.9;T[11]=-1.2;T[14]=-.9;T[9]=.15;T[13]=-.15;T[5]=-.4;T[15]=.1;T[18]=-.12;break;
  case'inspect':T[0]=-.38;T[15]=-1.45;T[17]=2;T[18]=-.3;T[20]=2.1;T[2]=.45;T[5]=.45;T[11]=-1;T[14]=-.3;T[7]=-.3;T[10]=-1.6;break;
  case'clip':T[7]=-.25;T[9]=.12;T[10]=-1.75;T[11]=-.3;T[13]=-.1;T[14]=-1.5+Math.sin(t*6)*.08;T[5]=.35;break;
  case'dance':{const b=Math.sin(t*6.3+ph);T[0]=-.05-Math.abs(b)*.06;T[22]=b*.12;T[23]=-b*.1;T[7]=-1.6+b*.3;T[9]=.5;T[10]=-.9;T[11]=-1.6-b*.3;T[13]=-.5;T[14]=-.9;T[15]=-.2+b*.15;T[18]=-.2-b*.15;T[17]=.3;T[20]=.3;T[5]=b*.12;break;}
  case'wave':T[11]=-.2;T[13]=-2.4;T[14]=-.5+Math.sin(t*9)*.35;break;
  case'cower':T[0]=-.52;T[15]=-1.9;T[18]=-1.9;T[17]=2.25;T[20]=2.25;T[2]=.85;T[5]=.5;T[7]=-2.4;T[9]=.4;T[10]=-1.8;T[11]=-2.4;T[13]=-.4;T[14]=-1.8;break;
  case'kneel':T[0]=-.42;T[15]=-1.5;T[17]=1.9;T[18]=.25;T[20]=1.95;T[2]=.2;T[7]=-.6;T[10]=-1.4;T[11]=-.45;T[14]=-1.1;break;
  case'ski':{const k=o.carve||0;T[0]=-.2;T[1]=.15;T[15]=-.65;T[18]=-.65;T[17]=1;T[20]=1;T[2]=.35;T[7]=-.45;T[9]=.35;T[10]=-.6;T[11]=-.45;T[13]=-.35;T[14]=-.6;T[21]=k*.35;T[16]=k*.1;T[19]=k*.1;break;}
  case'ride':T[0]=-.47;T[15]=-1.45;T[18]=-1.45;T[17]=1.2;T[20]=1.2;T[2]=-.05;T[7]=-.3;T[11]=-.3;T[10]=-.9;T[14]=-.9;T[6]=Math.sin(t*.2+ph)*.4;break;
  case'drive':T[0]=-.47;T[15]=-1.45;T[18]=-1.45;T[17]=1.3;T[20]=1.3;T[7]=-1.1;T[11]=-1.1;T[10]=-.5;T[14]=-.5;T[9]=.1;T[13]=-.1;break;
  case'slump':T[0]=-.47;T[15]=-1.45;T[18]=-1.45;T[17]=1.3;T[20]=1.3;T[2]=.7;T[5]=.8;T[3]=.3;T[7]=.3;T[11]=.3;T[9]=.2;T[13]=-.3;break;
  case'aim':T[11]=-1.45;T[13]=-.15;T[14]=-.5;T[7]=-1.5;T[9]=.45;T[10]=-.25;T[5]=-.05;T[3]=-.25;break;
  case'look':T[6]=Math.sin(t*.8+ph)*.9;T[5]=-.1;break;
  default:T[6]=Math.sin(t*.25+ph)*.35;T[22]=Math.sin(t*.4+ph)*.03;T[15]=.04;T[18]=-.04;}
 if(o.rifle&&act!=='guard'&&act!=='aim'&&act!=='sit'&&act!=='cower'){T[11]=-.45;T[13]=-.1;T[14]=-1.15;T[7]=-.85;T[9]=.32;T[10]=-.75;}
 if(o.umbrella&&act!=='phone'&&act!=='drink'&&act!=='smoke'){T[11]=-.5;T[13]=-.15;T[14]=-1.5;}
 if(o.clipboard&&act!=='inspect'&&act!=='clip'&&act!=='phone'){T[7]=-.25;T[9]=.12;T[10]=-1.75;}
 if(o.headY!==undefined)T[6]=o.headY;}
