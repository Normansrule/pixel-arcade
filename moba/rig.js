// AEONFALL — Blender-built rigs. Decodes the champion kit (js/chars3d/champs.js: rigid sculpted parts with pivots at the
// joints, palette slot and baked ambient occlusion per vertex), paints each part from the champion's palette, assembles the
// skeleton and plays the kit's keyframed clips: idle and run blended by speed, an auto-attack per weapon style, one clip per
// ability (Q W E R), a recall channel and a death fall. Riders sit on a mount that gallops on its own.
// Minions and lane structures come from the same kit: minions are drawn instanced, one InstancedMesh per part and team.
import * as THREE from '../vendor/three.module.min.js';
import {CHAMP_PARTS,CHAMP_META,CHAMP_CLIPS} from '../js/chars3d/champs.js';

export const KIT_META=CHAMP_META;
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=CHAMP_PARTS[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer),flat:!!k.f,lo:k.lo,hi:k.hi};DEC.set(name,d);return d;}
export const hasPart=n=>!!CHAMP_PARTS[n];
// palette: slot order suit trim skin glow hair glove boot white dark acc. Each entry {c: colour, e: emissive or null}.
const SLOT=['suit','trim','skin','glow','hair','glove','boot','white','dark','acc'];
export function palette(p,over={}){const C=h=>new THREE.Color(h);const q={...p,...over};const out=SLOT.map(k=>({c:C(q[k]||'#888888'),e:null}));
 const g=out[3].c.clone();out[3].e=g.clone().multiplyScalar(1.6);out[3].c=g.clone().multiplyScalar(.45);if(q.hairGlow)out[4].e=out[4].c.clone().multiplyScalar(q.hairGlow);if(q.accGlow)out[9].e=out[9].c.clone().multiplyScalar(q.accGlow);return out;}
const GCACHE=new Map();
export function partGeo(name,pal,mir,key){const ck=name+'|'+(mir?1:0)+'|'+key;if(key&&GCACHE.has(ck))return GCACHE.get(ck);const d=decode(name);if(!d)return null;
 const n=d.n,P=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3),E=new Float32Array(n*3),sx=mir?-1:1,y0=d.lo[1],yr=Math.max(.001,d.hi[1]-d.lo[1]);
 for(let i=0;i<n;i++){P[i*3]*=sx;N[i*3]*=sx;const s=pal[d.S[i]]||pal[0],ao=.3+.7*Math.pow(d.A[i]/255,.9),g=ao*(.92+.16*(P[i*3+1]-y0)/yr);
  C[i*3]=s.c.r*g;C[i*3+1]=s.c.g*g;C[i*3+2]=s.c.b*g;if(s.e){const k=.6+.4*ao;E[i*3]=s.e.r*k;E[i*3+1]=s.e.g*k;E[i*3+2]=s.e.b*k;}}
 let I=d.I;if(mir){I=new Uint16Array(I.length);for(let i=0;i<I.length;i+=3){I[i]=d.I[i];I[i+1]=d.I[i+2];I[i+2]=d.I[i+1];}}
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('emi',new THREE.BufferAttribute(E,3));g.setIndex(new THREE.BufferAttribute(I,1));
 if(d.flat){g=g.toNonIndexed();g.computeVertexNormals();}
 g.computeBoundingSphere();if(key)GCACHE.set(ck,g);return g;}
// one shared material: vertex colour = palette x AO, per-vertex emissive for glowing slots, a cool rim so silhouettes read top-down
function kitMat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:o.rough??.58,metalness:o.metal??.12,envMapIntensity:.9});
 const U={uRim:{value:o.rim??.55},uGlow:{value:1}};m.userData.U=U;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 emi;varying vec3 vEmi;').replace('#include <begin_vertex>','#include <begin_vertex>\nvEmi=emi;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vEmi;uniform float uRim,uGlow;')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.6);totalEmissiveRadiance+=vEmi*uGlow+vec3(.62,.72,.9)*fr*uRim*.5+diffuseColor.rgb*fr*uRim*.35;}');};
 m.customProgramCacheKey=()=>'kitmat'+(o.inst?'i':'');return m;}
export const KMAT=kitMat(),KMAT_I=kitMat({inst:1,rim:.4});

/* ---------------- clips ---------------- */
const ease=t=>t*t*(3-2*t);
// sample a clip at time t: keys missing from a keyframe fall back to `base`
function sample(clip,t,base,out,w=1){const K=clip.k,d=clip.d;if(clip.loop)t=((t%d)+d)%d;else t=Math.max(0,Math.min(d,t));
 let i=0;while(i<K.length-2&&K[i+1][0]<=t)i++;const a=K[i],b=K[i+1]||a,span=b[0]-a[0],f=span>0?ease(Math.min(1,Math.max(0,(t-a[0])/span))):0;
 const keys=clip._keys||(clip._keys=[...new Set(K.flatMap(k=>Object.keys(k[1])))]);
 for(const k of keys){const va=a[1][k]??base[k]??0,vb=b[1][k]??base[k]??0,v=va+(vb-va)*f;out[k]=(base[k]??0)+(v-(base[k]??0))*w;}return out;}
const JOINTS=['y','lean','twist','roll','head','hyaw','shL','shR','abL','abR','rlL','rlR','elL','elR','hdL','hdR','hpL','hpR','spL','spR','knL','knR','fall'];

/* ---------------- champion rig ---------------- */
export function makeChamp(id,over={}){const M=CHAMP_META[id];if(!M)return null;const pal=palette(M.pal,over);const key=id+JSON.stringify(over);
 const style=CHAMP_CLIPS.styles[M.style]||CHAMP_CLIPS.styles.staff;
 const root=new THREE.Group(),fallG=new THREE.Group();root.add(fallG);
 const put=(par,name,mir,shadow=true)=>{const g=partGeo(name,pal,mir,key);if(!g)return null;const m=new THREE.Mesh(g,KMAT);m.castShadow=shadow;m.receiveShadow=false;par.add(m);return m;};
 const side=(par,base,s)=>{const nm=id+base;if(s<0&&CHAMP_PARTS[nm+'R'])return put(par,nm+'R',false);return put(par,nm,s<0);};
 let base=fallG,mount=null;
 if(M.mount){const mm=M.mount;mount={body:new THREE.Group(),head:new THREE.Group(),legs:[]};mount.body.position.y=mm.bodyY;fallG.add(mount.body);put(mount.body,id+'Mount');
  mount.head.position.fromArray(mm.head);mount.body.add(mount.head);put(mount.head,id+'MHead');
  for(const[nm,at,s,ph]of[['MLegF',mm.legF,1,0],['MLegF',mm.legF,-1,.5],['MLegB',mm.legB,1,.5],['MLegB',mm.legB,-1,0]]){const g=new THREE.Group();g.position.set(at[0]*s,at[1],at[2]);mount.body.add(g);put(g,id+nm,s<0);mount.legs.push({g,ph,front:nm==='MLegF'});}
  const seat=new THREE.Group();seat.position.fromArray(mm.seat);mount.body.add(seat);base=seat;}
 const hips=new THREE.Group();hips.position.y=M.mount?0:M.leg;base.add(hips);put(hips,id+'Hips');
 const torso=new THREE.Group();hips.add(torso);put(torso,id+'Torso');
 const neckG=new THREE.Group();neckG.position.y=M.torsoL;torso.add(neckG);
 const head=new THREE.Group();head.position.y=M.headY;neckG.add(head);put(head,id+'Head');
 const arm=s=>{const sh=new THREE.Group();sh.position.set(s*M.shX,M.shY,0);torso.add(sh);side(sh,'ArmU',s);const el=new THREE.Group();el.position.y=-M.upA;sh.add(el);side(el,'ArmF',s);
  const hand=new THREE.Group();hand.position.y=-M.hand;el.add(hand);return{sh,el,hand};};
 const aL=arm(1),aR=arm(-1);
 const leg=s=>{const hp=new THREE.Group();hp.position.set(s*M.hipX,0,0);hips.add(hp);side(hp,'Thigh',s);const kn=new THREE.Group();kn.position.y=-M.thigh;hp.add(kn);side(kn,'Shin',s);return{hp,kn};};
 const lL=leg(1),lR=leg(-1);
 if(M.wpn)put(aR.hand,id+M.wpn,false);
 if(M.off==='mirror')put(aL.hand,id+M.wpn,true);else if(M.off)put(aL.hand,id+M.off,false);
 const bones={head,torso,hips,root:fallG,handL:aL.hand,handR:aR.hand};const extras=[];
 for(const x of M.extra||[]){const g=new THREE.Group();g.position.fromArray(x.at||[0,0,0]);(bones[x.bone]||torso).add(g);put(g,id+x.part,!!x.mir,x.shadow!==0);extras.push({g,fx:x.fx,rest:g.rotation.clone(),ph:Math.random()*6});}
 root.traverse(o=>{if(o.isMesh)o.frustumCulled=true;});
 const r={kind:'bchamp',id,root,M,style,mount,P:{hips,torso,head,shL:aL.sh,shR:aR.sh,elL:aL.el,elR:aR.el,hdL:aL.hand,hdR:aR.hand,hpL:lL.hp,hpR:lR.hp,knL:lL.kn,knR:lR.kn,fall:fallG},extras,
  scale:M.scale||1.3,act:null,pose:{},base:{},tmp:{},recallW:0,runPh:Math.random(),
  play(name){const c=name==='attack'?style.attack:style[name]||null;if(c)this.act={c,t:0,name};},
  update(dt,st){update(this,dt,st);}};
 return r;}
function update(r,dt,st){const S=r.style,carry=S.carry||{},base=r.base,pose=r.pose,mv=st.mv||0;
 for(const k of JOINTS)base[k]=carry[k]||0;
 // locomotion: idle and run blended by speed (the run plays faster when hasted)
 const idle=sample(CHAMP_CLIPS.idle,st.t,{},r.tmp),ib={};for(const k in idle)ib[k]=idle[k];
 r.runPh+=dt*(st.spd||1)*(mv>.05?1:0);const run=CHAMP_CLIPS.run;
 if(r.mount){for(const k in ib)base[k]+=k==='lean'||k==='head'?ib[k]:0;}
 else{const rn=sample(run,r.runPh,{},{});for(const k of JOINTS){const a=ib[k]||0,b=rn[k]||0;base[k]+=a+(b-a)*mv;}
  // weapon arms swing less while carrying
  for(const k of['shL','shR','elL','elR'])if(carry[k]!=null)base[k]-=((rn[k]||0)*.65)*mv;}
 for(const k of JOINTS)pose[k]=base[k];
 // action clip (attack or ability)
 if(r.act){r.act.t+=dt*(r.act.speed||1);if(r.act.t>=r.act.c.d)r.act=null;else sample(r.act.c,r.act.t,base,pose);}
 // recall channel
 r.recallW+=((st.recall&&mv<.1?1:0)-r.recallW)*Math.min(1,dt*5);if(r.recallW>.01&&!r.mount){const rc=sample(CHAMP_CLIPS.recall,st.t,{},{});for(const k in rc)pose[k]=pose[k]+(rc[k]-pose[k])*r.recallW;}
 if(st.dead>0){const dc=sample(CHAMP_CLIPS.death,st.dead*CHAMP_CLIPS.death.d,base,{});for(const k in dc)pose[k]=dc[k];}
 apply(r,pose,dt,st);}
function apply(r,p,dt,st){const P=r.P,M=r.M;
 P.hips.position.y=(r.mount?0:M.leg)*(1+p.y);P.hips.rotation.set(p.lean*.25,0,0);
 P.torso.rotation.set(p.lean*.75,p.twist,p.roll);P.head.rotation.set(p.head-p.lean*.6,p.hyaw-p.twist*.4,0);
 P.shL.rotation.set(-p.shL,p.rlL,p.abL);P.shR.rotation.set(-p.shR,-p.rlR,-p.abR);P.elL.rotation.x=-p.elL;P.elR.rotation.x=-p.elR;P.hdL.rotation.x=p.hdL;P.hdR.rotation.x=r.style.hdAbs?p.hdR+p.shR+p.elR-p.lean:p.hdR;
 P.hpL.rotation.set(-p.hpL,0,p.spL);P.hpR.rotation.set(-p.hpR,0,-p.spR);P.knL.rotation.x=p.knL;P.knR.rotation.x=p.knR;
 P.fall.rotation.x=-p.fall;P.fall.position.y=0;
 const mv=st.mv||0,t=st.t;
 if(r.mount){const m=r.mount,mm=r.M.mount,ph=r.runPh*(1/.64)*Math.PI*2*.9;const gal=mv;
  m.body.position.y=mm.bodyY+Math.abs(Math.sin(ph))*.12*gal+Math.sin(t*2)*.015;m.body.rotation.x=Math.sin(ph)*.06*gal-(st.dead>0?st.dead*.2:0);
  for(const L of m.legs){const s=Math.sin(ph+L.ph*Math.PI*2);L.g.rotation.x=-s*.75*gal+(st.dead>0?st.dead*(L.front?-1.2:1.2):0);}
  m.head.rotation.x=Math.sin(ph+1)*.1*gal+Math.sin(t*1.3)*.05;
  // the rider rocks with the gallop
  P.hips.rotation.x+=Math.sin(ph+.6)*.1*gal;}
 for(const x of r.extras){if(x.fx==='spin')x.g.rotation.z+=dt*.6;else if(x.fx==='orbit')x.g.rotation.y+=dt*1.6;
  else if(x.fx==='cape'){const target=.12+mv*.55+Math.sin(t*2.2+x.ph)*.04+p.lean*-.3;x.g.rotation.x=x.g.rotation.x+(target-x.g.rotation.x)*Math.min(1,dt*6);}
  else if(x.fx==='bob')x.g.position.y=x.rest.y+Math.sin(t*2+x.ph)*.04;}}

/* ---------------- minions: instanced parts ---------------- */
// META.minion[type] = {parts:[{name, at, joint, side}], pal:{...}}; team colours replace the suit and glow slots.
export const TEAM_PAL=[{suit:'#2f6fd6',glow:'#7cc8ff',acc:'#bfe0ff'},{suit:'#c8323e',glow:'#ff8a6a',acc:'#ffd0c0'}];
export function minionKit(scene,cap=80){const out={};const MM=CHAMP_META.minions||{};
 for(const type in MM){const def=MM[type];for(const team of[0,1]){const pal=palette(def.pal,TEAM_PAL[team]);const parts=[];
   for(const p of def.parts){for(const s of p.mirror?[1,-1]:[1]){const g=partGeo(p.name,pal,s<0,'m'+team);if(!g)continue;const m=new THREE.InstancedMesh(g,KMAT_I,cap);m.count=0;m.castShadow=true;m.frustumCulled=false;m.visible=false;scene.add(m);
     parts.push({m,at:[p.at[0]*s,p.at[1],p.at[2]],joint:p.joint,s});}}
   out[type+team]={parts,def};}}
 return out;}
const _m=new THREE.Matrix4(),_l=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_one=new THREE.Vector3(1,1,1);
// st: {t, mv, atk (0..1), dead (0..1)}; root: Matrix4 of the minion
export function minionPose(kit,n,root,st){for(const p of kit.parts){let rx=0,ry=0,rz=0;const ph=st.t*9,sw=Math.sin(ph)*st.mv;const k=st.atk>0?Math.sin(st.atk*Math.PI):0;
  switch(p.joint){case'leg':rx=sw*.7*p.s;break;case'armL':rx=-sw*.5-k*.3;break;case'armR':rx=sw*.5-k*1.6+.2;rz=-k*.3;break;case'wheel':rx=st.t*st.mv*4;break;case'barrel':_v.set(0,0,-k*.25);break;case'body':rx=k*.15;break;case'staff':rx=-k*1.2+sw*.15;break;}
  if(st.dead>0){if(p.joint==='armL'||p.joint==='armR')rz+=(p.s||1)*st.dead*.8;}
  _e.set(rx,ry,rz);_q.setFromEuler(_e);if(p.joint!=='barrel')_v.set(0,0,0);_v.x+=p.at[0];_v.y+=p.at[1];_v.z+=p.at[2];_l.compose(_v,_q,_one);_m.multiplyMatrices(root,_l);p.m.setMatrixAt(n,_m);}}
export function minionCommit(kit,count){for(const p of kit.parts){p.m.count=count;p.m.visible=count>0;p.m.instanceMatrix.needsUpdate=true;}}

/* ---------------- structures ---------------- */
// META.structs[kind] = {parts:[{name, at, fx}]}; fx 'spin' parts float and turn (tower crystals, the core's heart)
export function structRig(kind,team){const def=(CHAMP_META.structs||{})[kind];if(!def)return null;const pal=palette(def.pal,TEAM_PAL[team]);const root=new THREE.Group(),P={};
 for(const p of def.parts){const g=new THREE.Group();g.position.fromArray(p.at||[0,0,0]);root.add(g);const geo=partGeo(p.name,pal,false,'s'+team);if(!geo)continue;const m=new THREE.Mesh(geo,KMAT);m.castShadow=p.fx!=='spin';m.receiveShadow=true;g.add(m);if(p.fx)P[p.fx]=g;P[p.name]=g;}
 return{root,P,kind,def};}
