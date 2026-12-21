// STRIKE ZONE — block fighters: six chunky original characters built in Blender (tools/blender/blockkit.py ->
// js/chars3d/blockers.js) as rigid bevelled parts on joint pivots with baked AO and palette slots. Poses blend the baked
// clips (idle, run, crouch, slide, bunny-hop air, two deaths) by locomotion state; arms hold the weapon with two-bone IK.
// Team play recolours the glow slot and tints the main slot. Also: hit flash, spawn shimmer and precise hit volumes.
import * as THREE from '../vendor/three.module.min.js';
import {BLOCKERS as BK} from '../js/chars3d/blockers.js';
const V=THREE.Vector3,Q=THREE.Quaternion;
const UA=.29,LA=.28;
const L=h=>new THREE.Color(h).convertSRGBToLinear();

// a rig material with an emissive mask (glow slot shines in the accent colour) and a hit-flash / shimmer uniform
function rigMat(accent){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.08,envMapIntensity:1.1});m.userData.u={acc:{value:new THREE.Color(accent).convertSRGBToLinear().multiplyScalar(2.6)},flash:{value:0},shim:{value:0},light:{value:1}};
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,m.userData.u);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float emit;varying float vEmit;').replace('#include <begin_vertex>','#include <begin_vertex>\nvEmit=emit;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 acc;uniform float flash,shim,light;varying float vEmit;').replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( diffuse*light, opacity );')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=acc*vEmit+vec3(1.,.9,.85)*flash+acc*shim*.14*(.6+.4*sin(vViewPosition.y*14.));');};m.customProgramCacheKey=()=>'blockrig';return m;}

/* ---------- decode the Blender export ---------- */
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;};
const RAW=new Map();
function raw(pk){let r=RAW.get(pk);if(r)return r;const n=pk.n,q=new Int16Array(b64(pk.p)),N=new Int8Array(b64(pk.N)),S=new Uint8Array(b64(pk.s)),A=new Uint8Array(b64(pk.a)),I=new Uint16Array(b64(pk.i));
 const P=new Float32Array(n*3),NN=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++){P[i*3+k]=pk.lo[k]+(q[i*3+k]+32768)/65535*(pk.hi[k]-pk.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
 r={n,P,N:NN,S,A,I};RAW.set(pk,r);return r;}
// geometry with colours from a palette (slot -> linear colour) times baked AO; the glow slot also writes the emissive mask
function paint(pk,pal){const r=raw(pk),n=r.n,C=new Float32Array(n*3),E=new Float32Array(n);
 for(let i=0;i<n;i++){const s=r.S[i],c=pal[s]||pal[0];const ao=.34+.66*Math.pow(r.A[i]/255,.8);const glow=s===6;C[i*3]=c.r*(glow?1:ao);C[i*3+1]=c.g*(glow?1:ao);C[i*3+2]=c.b*(glow?1:ao);E[i]=glow?1:0;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(r.P,3));g.setAttribute('normal',new THREE.BufferAttribute(r.N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('emit',new THREE.BufferAttribute(E,1));g.setIndex(new THREE.BufferAttribute(r.I,1));g.computeBoundingSphere();return g;}

// first-person arm colours per fighter: [sleeve slot, hand slot]
const VMS={shade:['main','dark'],cosmo:['main','second'],brine:['main','skin'],unit9:['main','metal'],riot:['skin','skin'],valor:['metal','metal']};
export const CHARS=BK.chars.map((c,i)=>({i,id:c.id,name:c.name,glow:new THREE.Color(c.pal.glow).getHex(),main:new THREE.Color(c.pal.main).getHex(),vm:(VMS[c.id]||['main','skin']).map(k=>c.pal[k])}));
// one palette entry per CPU slot: character index + accent (name colour, glow). FFA cycles through all six.
export const PALETTES=[0,1,2,3,4,5,0,1,2].map((c,k)=>({char:c,acc:k<6?CHARS[c].glow:[0xffd03a,0x56ff8a,0xff9a3a][k-6],alt:k>=6}));

const SETS={};
function rigSet(key,pal){if(SETS[key])return SETS[key];const ch=BK.chars[pal.char??0];const slots=BK.slots;
 const P=slots.map(s=>L(ch.pal[s]));P[6]=L(pal.acc);
 if(pal.team!==undefined){const t=L(pal.acc);P[0]=P[0].clone().lerp(t,.42);P[1]=P[1].clone().lerp(t,.18);}
 else if(pal.alt){P[0]=P[0].clone().lerp(L(pal.acc),.3);}
 const S={};for(const k in ch.parts)S[k]=paint(ch.parts[k],P);
 const gp=BK.gunPal,GP=slots.map(s=>L(gp[s]||'#3a3d44'));GP[6]=L(pal.acc);for(const k in BK.guns)S['gun_'+k]=paint(BK.guns[k],GP);
 return SETS[key]=S;}

/* ---------- clips ---------- */
const CL=BK.clips;
const _qa=new Q(),_qb=new Q();
function sampleQ(c,j,t,out){const tr=c.q[j];if(!tr)return null;let f=t*c.fps;if(c.loop){f%=(c.n-1);if(f<0)f+=c.n-1;}else f=Math.max(0,Math.min(c.n-1,f));const i=Math.min(c.n-2,Math.floor(f)),k=f-i;
 _qa.fromArray(tr,i*4);_qb.fromArray(tr,(i+1)*4);return out.copy(_qa).slerp(_qb,k);}
function sampleP(c,j,t,out){const tr=c.p[j];if(!tr)return null;let f=t*c.fps;if(c.loop){f%=(c.n-1);if(f<0)f+=c.n-1;}else f=Math.max(0,Math.min(c.n-1,f));const i=Math.min(c.n-2,Math.floor(f)),k=f-i;
 return out.set(tr[i*3]+(tr[i*3+3]-tr[i*3])*k,tr[i*3+1]+(tr[i*3+4]-tr[i*3+1])*k,tr[i*3+2]+(tr[i*3+5]-tr[i*3+2])*k);}
const JN=['root','hips','spine','neck','upR','upL','loR','loL','thR','thL','knR','knL'];
const RUN_LEN=CL.run.len;

const _a=new V(),_e=new V(),_d=new V(),_p=new V(),_q=new Q(),_q2=new Q(),DOWN=new V(0,-1,0);
function ik(up,lo,S,T,pole){_d.subVectors(T,S);let d=_d.length();d=Math.min(d,UA+LA-.005);_d.normalize();const x=(UA*UA-LA*LA+d*d)/(2*d),h=Math.sqrt(Math.max(0,UA*UA-x*x));
 _p.copy(pole).addScaledVector(_d,-pole.dot(_d)).normalize();_e.copy(S).addScaledVector(_d,x).addScaledVector(_p,h);
 _a.subVectors(_e,S).normalize();up.quaternion.setFromUnitVectors(DOWN,_a);_a.subVectors(T,_e).normalize();_q.setFromUnitVectors(DOWN,_a);_q2.copy(up.quaternion).invert();lo.quaternion.copy(_q2.multiply(_q));}
const GUNLEN={rifle:.66,smg:.38,shotgun:.66,sniper:.84,lmg:.72,pistol:.17,revolver:.26,rl:.63,knife:.24};
const CLSOF={ar:'rifle',smg:'smg',shotgun:'shotgun',sniper:'sniper',lmg:'lmg',pistol:'pistol',revolver:'revolver',rl:'rl',knife:'knife'};
const blobGeo=(()=>{const g=new THREE.CircleGeometry(.45,16);g.rotateX(-Math.PI/2);return g;})();const blobMat=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.35,depthWrite:false});
const JOFF={};for(const[n,,o]of BK.joints)JOFF[n]=o;
const PART_J=BK.parts;

export class Rig{
 constructor(pal,key){this.root=new THREE.Group();this.pal=pal;const S=rigSet(key,pal);this.mat=rigMat(pal.acc);const mk=(g,p)=>{const o=new THREE.Mesh(g,this.mat);o.castShadow=true;p.add(o);return o;};
  const J={};const grp=(n,parent)=>{const g=new THREE.Group();g.position.fromArray(JOFF[n]);parent.add(g);g.userData.rest=g.position.clone();J[n]=g;return g;};
  this.body=grp('root',this.root);this.hips=grp('hips',this.body);this.spine=grp('spine',this.hips);this.neck=grp('neck',this.spine);
  this.arms=[];for(const[s,k]of[[-1,'R'],[1,'L']]){const sh=grp('sh'+k,this.spine);const up=grp('up'+k,sh);const lo=grp('lo'+k,up);this.arms.push({sh,up,lo,s});}
  this.legs=[];for(const k of['R','L']){const th=grp('th'+k,this.hips);const kn=grp('kn'+k,th);this.legs.push({th,kn});}
  J.root=this.body;this.J=J;
  const PJ={pelvis:'hips',torso:'spine',head:'neck',padR:'shR',padL:'shL',upR:'upR',upL:'upL',loR:'loR',loL:'loL',thR:'thR',thL:'thL',shinR:'knR',shinL:'knL'};
  for(const p in S){if(p.startsWith('gun_'))continue;const j=J[PJ[p]||PART_J[p]];if(j)mk(S[p],j);}
  this.gun=new THREE.Group();this.spine.add(this.gun);this.gunMeshes={};for(const k in GUNLEN){if(!S['gun_'+k])continue;const m=mk(S['gun_'+k],this.gun);m.visible=false;this.gunMeshes[k]=m;}this.muzzle=new THREE.Object3D();this.gun.add(this.muzzle);
  this.flash=new THREE.Mesh(new THREE.PlaneGeometry(.35,.35),Rig.flashMat());this.flash.visible=false;this.muzzle.add(this.flash);const f2=this.flash.clone();f2.rotation.y=Math.PI/2;this.flash.add(f2);
  this.blob=new THREE.Mesh(blobGeo,blobMat);this.blob.position.y=.03;this.blob.renderOrder=1;this.root.add(this.blob);
  this.tq={};this.sq={};this.tp={};for(const n of JN){this.tq[n]=new Q();this.sq[n]=new Q();}this.tp.hips=new V();this.tp.root=new V();
  this.runT=Math.random()*RUN_LEN;this.idleT=Math.random()*2;this.airT=0;this.slideT=0;this.die=0;this.dieDir=new V(0,0,1);this.dieClip=null;this.flinch=0;this.kick=0;this._s=new V();this._t=new V();this._pole=new V();this.cls='rifle';this.reloadT=0;this.throwT=0;this.flashT=0;this.twist=0;this.setGun('ar');}
 static flashMat(){if(!Rig._fm){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,250,220,1)');g.addColorStop(.3,'rgba(255,190,90,.8)');g.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;Rig._fm=new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(3,2.4,1.6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});}return Rig._fm;}
 setGun(id){const cls=CLSOF[id]||'rifle';if(this.cls===cls&&this._set)return;this._set=true;this.cls=cls;for(const k in this.gunMeshes)this.gunMeshes[k].visible=k===cls;this.muzzle.position.set(0,.02,GUNLEN[cls]);
  const one=cls==='pistol'||cls==='revolver'||cls==='knife';this.one=one;this.gun.position.set(one?-.02:-.1,one?.36:.38,one?.4:.24);if(cls==='rl'){this.gun.position.set(-.17,.53,.1);}this.poseArms(0);}
 poseArms(reload){const g=this.gun.position,one=this.one;
  for(const a of this.arms){const S=this._s.copy(a.sh.position),T=this._t;
   if(this.throwT>0&&a.s<0)T.set(a.sh.position.x,a.sh.position.y+.35,a.sh.position.z-.1+this.throwT*.5);
   else if(one){if(a.s<0)T.set(g.x-.03,g.y-.07,g.z-.02);else T.set(g.x+.05,g.y-.08,g.z-.04);}
   else if(a.s<0)T.set(g.x,g.y-.07,g.z+.02);else if(reload>0)T.set(g.x+.02,g.y-.2,g.z+.12+Math.sin(reload*9)*.04);else T.set(g.x+.01,g.y-.04,g.z+(this.cls==='rl'?.0:.3));
   ik(a.up,a.lo,S,T,this._pole.set(a.s*.9,-.6,-.2));}}
 // target pose from the clips, by weights
 blendPose(st,dt){const tq=this.tq,tp=this.tp;const fwd=st.fwd||0,side=st.side||0,sp=Math.hypot(fwd,side);
  if(st.dead){const c=this.dieClip||CL.dieB;for(const n of JN){if(!sampleQ(c,n,this.die,tq[n]))tq[n].identity();}if(!sampleP(c,'hips',this.die,tp.hips))tp.hips.set(0,0,0);return;}
  const rw=Math.min(1,sp/5.2);const back=fwd<-.3?-1:1;this.runT+=dt*Math.max(.55,sp/7.3)*back*(st.air||st.slide?0:1);this.idleT+=dt;
  const cr=st.slide?0:(st.crouch||0),aw=st.air?1:0,sw=st.slide?1:0;
  for(const n of JN){const q=tq[n];if(!sampleQ(CL.idle,n,this.idleT,q))q.identity();
   if(rw>0&&sampleQ(CL.run,n,this.runT,_qb))q.slerp(_qb,rw*(1-cr*.45));
   if(cr>0&&sampleQ(CL.crouch,n,0,_qb))q.slerp(_qb,cr*(rw>.3?.62:1));
   if(aw>0&&sampleQ(CL.air,n,this.airT,_qb))q.slerp(_qb,aw);
   if(sw>0&&sampleQ(CL.slide,n,this.slideT,_qb))q.slerp(_qb,sw);}
  const h=tp.hips.set(0,0,0);if(sampleP(CL.idle,'hips',this.idleT,_p))h.copy(_p);if(rw>0&&sampleP(CL.run,'hips',this.runT,_p))h.lerp(_p,rw*(1-cr*.45));if(cr>0)h.lerp(sampleP(CL.crouch,'hips',0,_p),cr*(rw>.3?.75:1));
  if(aw>0&&sampleP(CL.air,'hips',this.airT,_p))h.lerp(_p,aw);if(sw>0)h.lerp(sampleP(CL.slide,'hips',this.slideT,_p),sw);}
 // st: {fwd, side (local velocity m/s), crouch, slide, air, pitch, dead, reload, light, shim}
 update(dt,st){const u=this.mat.userData.u;u.light.value=st.light??1;u.flash.value=Math.max(0,u.flash.value-dt*9);u.shim.value=st.shim||0;this.flashT-=dt;this.flash.visible=this.flashT>0&&!st.dead;if(this.flash.visible)this.flash.rotation.z=Math.random()*6;
  if(st.dead){if(this.die===0){this.dieClip=this.dieDir.z>=0?CL.dieB:CL.dieF;this.dieYaw=Math.max(-.6,Math.min(.6,this.dieDir.x*.7));}this.die+=dt;}else if(this.die){this.die=0;this.dieClip=null;}
  this.gun.visible=!(st.dead&&this.die>.12);
  if(st.air){this.airT+=dt;}else this.airT=0;if(st.slide)this.slideT+=dt;else this.slideT=0;
  this.blendPose(st,dt);
  const k=st.dead?1:Math.min(1,dt*16);const J=this.J;
  for(const n of JN){const g=J[n];if(!g)continue;const q=this.sq[n].slerp(this.tq[n],k);if(st.dead||(n!=='upR'&&n!=='upL'&&n!=='loR'&&n!=='loL'))g.quaternion.copy(q);}
  if(st.dead)this.body.quaternion.premultiply(_q.setFromAxisAngle(_e.set(0,1,0),this.dieYaw||0));
  this.hips.position.copy(this.hips.userData.rest).add(_p.copy(this.tp.hips).multiplyScalar(1));
  this.blob.visible=!st.dead||this.die<.8;
  if(st.dead)return;
  // strafe: twist the hips toward the motion; aim pitch on spine + neck; recoil kick; flinch
  const fwd=st.fwd||0,side=st.side||0,sp=Math.hypot(fwd,side);const tw=sp>.5&&!st.slide?Math.atan2(side,Math.abs(fwd)+.01)*.5:0;this.twist+=(tw-this.twist)*Math.min(1,dt*8);
  this.hips.quaternion.multiply(_q.setFromAxisAngle(_e.set(0,1,0),this.twist));this.spine.quaternion.premultiply(_q.setFromAxisAngle(_e.set(0,1,0),-this.twist*.9));
  this.flinch=Math.max(0,this.flinch-dt*5);this.kick=Math.max(0,this.kick-dt*8);
  this.spine.quaternion.multiply(_q.setFromAxisAngle(_e.set(1,0,0),-st.pitch*.7+this.flinch*.35-this.kick*.06));this.neck.quaternion.multiply(_q.setFromAxisAngle(_e.set(1,0,0),-st.pitch*.3));
  this.gun.rotation.x=-this.kick*.15;
  if(this.throwT>0)this.throwT=Math.max(0,this.throwT-dt*2.5);this.poseArms(st.reload||0);}
 hit(){this.mat.userData.u.flash.value=.6;this.flinch=1;}
 fired(){this.kick=1;this.flashT=.05;}
 muzzleWorld(out=new V()){this.root.updateMatrixWorld(true);return this.muzzle.getWorldPosition(out);}
 // world-space centres of the body parts, for the kill shatter effect
 chunks(out=[]){this.root.updateMatrixWorld(true);for(const o of[this.hips,this.spine,this.neck,...this.arms.map(a=>a.lo),...this.arms.map(a=>a.up),...this.legs.map(l=>l.th),...this.legs.map(l=>l.kn)])out.push(o.getWorldPosition(new V()));return out;}
 colors(){const ch=BK.chars[this.pal.char??0];return[ch.pal.main,ch.pal.second,ch.pal.trim,ch.pal.skin,'#'+new THREE.Color(this.pal.acc).getHexString()];}
 dispose(){this.mat.dispose();}}

// ray vs actor hit volumes. a: {pos, crouchV, slideV}; returns {t, part} or null. Blocky heads are big: a sphere of .2 at 1.78.
export const HEAD_Y=1.78;
export function hitActor(a,ox,oy,oz,dx,dy,dz,maxT){const p=a.pos,cr=Math.max(a.crouchV||0,a.slideV||0),hy=HEAD_Y-cr*.46,top=1.58-cr*.46;let best=null;
 {const cx=p.x-ox,cy=p.y+hy-oy,cz=p.z-oz,b=cx*dx+cy*dy+cz*dz,c=cx*cx+cy*cy+cz*cz-.2*.2,disc=b*b-c;if(disc>0){const t=b-Math.sqrt(disc);if(t>0&&t<maxT)best={t,part:'head'};}}
 const fx=ox-p.x,fz=oz-p.z,A=dx*dx+dz*dz,B=fx*dx+fz*dz,C=fx*fx+fz*fz-.3*.3,D=B*B-A*C;if(D>0&&A>1e-9){const t=(-B-Math.sqrt(D))/A;if(t>0&&t<maxT&&(!best||t<best.t)){const y=oy+dy*t-p.y;if(y>0&&y<top)best={t,part:y<.8-cr*.3?'legs':'body'};}}
 // steep shots from above/below: test the top/bottom caps
 if(!best&&Math.abs(dy)>.3){const ty=(p.y+top-oy)/dy;if(ty>0&&ty<maxT){const x=ox+dx*ty-p.x,z=oz+dz*ty-p.z;if(x*x+z*z<.09)best={t:ty,part:'body'};}}
 return best;}
