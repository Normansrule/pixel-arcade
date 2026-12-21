// HARDFALL — battle frames assembled from the Blender mech kit (tools/blender/mechkit.py -> js/chars3d/mechs.js).
// Three chassis (VESPER light, BULWARK medium, MONOLITH heavy) are rigid hard-surface parts hung on joint pivots: pelvis, thighs,
// shins, feet, torso with sensor head, cockpit hatch, shoulders, upper arms, a gun forearm with a spinning barrel cluster, a fist
// forearm and a shoulder weapon pod. Hydraulic pistons stretch between lugs on each thigh and shin and telescope as the knees
// bend. Legs are solved with two-bone IK against a stepping gait (planted stance feet, lifted swing feet, heel-strike hip dip
// and torso sway scaled by the chassis' weight), so the same rig walks, crouches to board, braces through an orbital drop,
// slams into a three-point landing, leans into a dash and slumps into a smoking wreck.
import * as THREE from '../vendor/three.module.min.js';
import {MECHS} from '../js/chars3d/mechs.js';
import {V,cl,damp} from './util.js';
import {panelSet,hexTex} from './tex.js';

export const CHASSIS_IDS=Object.keys(MECHS.chassis);
export const RIG=id=>MECHS.chassis[id].rig;
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(d){if(DEC.has(d))return DEC.get(d);const n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),Cc=raw(d.c),I=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
 const o={n,P,N:NN,A,C:Cc,I};DEC.set(d,o);return o;}
// paint channels: 0 armour (team), 1 dark frame, 2 steel, 3 glow, 4 hazard, 5 glass
const BASE=[null,new THREE.Color(0x24272c),new THREE.Color(0x8c9098),null,new THREE.Color(0xd09a24),new THREE.Color(0x07090c)];
const GEO=new Map();
function partGeo(d,armorHex){const key=d.p.length+':'+d.p.slice(0,24)+armorHex;if(GEO.has(key))return GEO.get(key);const D=decode(d),arm=new THREE.Color(armorHex);
 const col=new Float32Array(D.n*3),uv=new Float32Array(D.n*2);
 for(let i=0;i<D.n;i++){const c=D.C[i],ao=.3+.7*Math.pow(D.A[i]/255,.85),b=c===0?arm:BASE[c]||BASE[1];col[i*3]=b.r*ao;col[i*3+1]=b.g*ao;col[i*3+2]=b.b*ao;
  const ax=Math.abs(D.N[i*3]),ay=Math.abs(D.N[i*3+1]),az=Math.abs(D.N[i*3+2]);let u,v;const x=D.P[i*3],y=D.P[i*3+1],z=D.P[i*3+2];
  if(ay>=ax&&ay>=az){u=x;v=z;}else if(ax>=az){u=z;v=y;}else{u=x;v=y;}uv[i*2]=u*.9;uv[i*2+1]=v*.9;}
 const main=[],glow=[];for(let t=0;t<D.I.length;t+=3){const a=D.I[t],b=D.I[t+1],c=D.I[t+2];(D.C[a]===3&&D.C[b]===3&&D.C[c]===3?glow:main).push(a,b,c);}
 const mk=idx=>{if(!idx.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(D.P,3));g.setAttribute('normal',new THREE.BufferAttribute(D.N,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();return g;};
 const o={main:mk(main),glow:mk(glow)};GEO.set(key,o);return o;}
let SH=null;function shared(){if(SH)return SH;const pn=panelSet('#808080',61);pn.normalMap.repeat.set(.35,.35);SH={pn,hex:hexTex()};return SH;}

const SHIELD_FS=`uniform sampler2D uHex;uniform float uA,uT,uHit;uniform vec3 uCol;varying vec3 vN,vV,vP;varying vec2 vU;
void main(){float f=pow(1.-abs(dot(vN,vV)),1.6);float hx=texture2D(uHex,vU*vec2(10.,5.)).r;float sw=smoothstep(.06,0.,abs(fract(vU.y*2.-uT*.6)-.5));
 float a=(f*.8+hx*(.25+uHit*.8)+sw*.15+.05)*uA;gl_FragColor=vec4(uCol*a*(1.+uHit*1.5),1.);}`;
const PISTON_UP=new V(0,-1,0),_a=new V(),_b=new V(),_q=new THREE.Quaternion(),_m=new THREE.Matrix4();

export class Frame3D{
 constructor(chassis,armorCol,glowCol){const K=MECHS.chassis[chassis],R=this.R=K.rig,Pt=K.parts,s=shared();this.id=chassis;
  this.vc=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.55,normalMap:s.pn.normalMap,normalScale:new THREE.Vector2(.55,.55),envMapIntensity:.9});
  const gc=new THREE.Color(glowCol);this.lite=new THREE.MeshBasicMaterial({color:gc.clone().multiplyScalar(2.6)});this.mats=[this.vc,this.lite];
  const add=(name,parent,x=0,y=0,z=0,src=Pt)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);const G=partGeo(src[name],armorCol);
   if(G.main){const m=new THREE.Mesh(G.main,this.vc);m.castShadow=true;m.receiveShadow=true;g.add(m);}if(G.glow)g.add(new THREE.Mesh(G.glow,this.lite));return g;};
  const root=this.root=new THREE.Group();const body=this.body=new THREE.Group();root.add(body);
  const hips=this.hips=add('pelvis',body,0,R.hipY,0);
  const leg=sx=>{const side=new THREE.Group();side.position.set(sx*R.hipX,0,0);side.scale.x=sx;hips.add(side);const th=add('thigh',side);const kn=add('shin',th,0,-R.thigh,0);const ft=add('foot',kn,0,-R.shin,0);
   const pist=R.pistons.map(p=>{const c=add('pcyl',th,p.a[0],p.a[1],p.a[2],MECHS.shared),r=add('prod',kn,p.b[0],p.b[1],p.b[2],MECHS.shared);return{c,r,a:new V(...p.a),b:new V(...p.b),rest:0};});
   return{side,th,kn,ft,pist,sx,lift:0,plant:1};};
  this.legL=leg(-1);this.legR=leg(1);
  // telescoping lengths from the straight-leg rest distance between the lugs
  for(const L of[this.legL,this.legR])for(const p of L.pist){const d=_a.set(p.b.x,p.b.y-R.thigh,p.b.z).distanceTo(p.a);p.rest=d;const k=d*.62/.6;p.c.scale.y=k;p.r.scale.y=k;}
  const torso=this.torso=add('torso',hips,0,R.waist,0);
  this.hatch=add('hatch',torso,...R.hatch);
  const arm=sx=>{const side=new THREE.Group();side.scale.x=sx;torso.add(side);const sh=add('shoulder',side,R.shoulder[0],R.shoulder[1],R.shoulder[2]);const up=add('upper',sh,...R.upper);
   const el=add(sx>0?'gun':'fist',up,0,-R.ua,0);return{side,sh,up,el};};
  this.armR=arm(1);this.armL=arm(-1);this.gun=this.armR.el;
  this.barrels=add('barrels',this.gun,...R.barrels);this.muzzle=new THREE.Object3D();this.muzzle.position.set(...R.muzzle);this.barrels.add(this.muzzle);
  this.pod=add('pod',this.armL.sh,...R.pod);this.podMuzzle=new THREE.Object3D();this.podMuzzle.position.set(...R.podMuzzle);this.pod.add(this.podMuzzle);
  if(chassis==='monolith'){this.pod2=add('pod',this.armR.sh,...R.pod);this.pod2Muzzle=new THREE.Object3D();this.pod2Muzzle.position.set(...R.podMuzzle);this.pod2.add(this.pod2Muzzle);}
  // thruster glow on the back (dash / drop burn)
  const tg=new THREE.MeshBasicMaterial({color:gc.clone().lerp(new THREE.Color(1,.7,.4),.5).multiplyScalar(3),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
  this.jets=[];for(const sx of[-1,1]){const j=new THREE.Mesh(new THREE.ConeGeometry(.28*(chassis==='monolith'?1.3:1),2.2,12,1,true).rotateX(Math.PI).translate(0,-1.1,0),tg);j.position.set(sx*R.shoulder[0]*.4,R.cz+.2,(chassis==='monolith'?1.3:1)*1.05);j.rotation.x=-.5;torso.add(j);this.jets.push(j);}this.jetMat=tg;
  // aegis shield dome
  this.SU={uHex:{value:s.hex},uA:{value:0},uT:{value:0},uHit:{value:0},uCol:{value:gc.clone().lerp(new THREE.Color(1,1,1),.3).multiplyScalar(.9)}};
  const sg=new THREE.SphereGeometry(3.4,32,16,Math.PI*.18+Math.PI/2,Math.PI*.64,Math.PI*.22,Math.PI*.56);
  this.shield=new THREE.Mesh(sg,new THREE.ShaderMaterial({uniforms:this.SU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
   vertexShader:'varying vec3 vN,vV,vP;varying vec2 vU;void main(){vU=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',fragmentShader:SHIELD_FS}));
  this.shield.position.set(0,1.1,1.3);this.shield.visible=false;torso.add(this.shield);
  const W={vesper:.7,bulwark:1,monolith:1.45}[chassis];this.weight=W;
  this.legLen=R.thigh+R.shin;this.ph=0;this.st={walk:0,kneel:1,hatch:1,dash:0,lean:0,spin:0,fire:0,step:0,dip:0,land:0,sway:0,brace:0};this.wreck=null;this.footEv=0;this.footSide=1;this.footPos=new V();this.vis=true;}
 // two-bone leg IK in the leg's sagittal plane. target (y down from the hip joint, z forward = negative) in leg space.
 _ik(L,ty,tz,lift,roll){const a=this.R.thigh,b=this.R.shin;let d=Math.hypot(ty,tz);d=cl(d,Math.abs(a-b)+.05,(a+b)*.995);
  const phi=Math.atan2(-tz,-ty),beta=Math.acos(cl((a*a+d*d-b*b)/(2*a*d),-1,1)),bend=Math.PI-Math.acos(cl((a*a+b*b-d*d)/(2*a*b),-1,1));
  L.th.rotation.x=phi+beta;L.kn.rotation.x=-bend;L.ft.rotation.x=-(phi+beta-bend)+roll;}
 _pistons(L){for(const p of L.pist){// cylinder on the thigh aims at the rod lug on the shin; rod aims back
   L.kn.updateMatrix();_b.copy(p.b).applyMatrix4(L.kn.matrix);_a.subVectors(_b,p.a).normalize();p.c.quaternion.setFromUnitVectors(PISTON_UP,_a);
   _m.copy(L.kn.matrix).invert();_a.copy(p.a).applyMatrix4(_m).sub(p.b).normalize();p.r.quaternion.setFromUnitVectors(PISTON_UP,_a);}}
 // m: frame state {pos,vel,yaw(aim),legYaw,pitch,state,dropT,embT,landT,...}
 pose(m,dt,t){const st=this.st,r=this.root,R=this.R,W=this.weight;r.position.copy(m.pos);if(this.wreck){this._wreck(dt);return;}
  r.rotation.set(0,m.legYaw,0);const cy=Math.cos(m.legYaw),sy=Math.sin(m.legYaw);const fwd=-(m.vel.x*sy+m.vel.z*cy),side=m.vel.x*cy-m.vel.z*sy,spd=Math.hypot(m.vel.x,m.vel.z);
  const kneelT=m.state==='idle'||m.state==='embark'&&m.embT<.75||m.state==='disembark'?1:0;st.kneel=damp(st.kneel,kneelT,m.state==='embark'||m.state==='disembark'?3.2:4,dt);
  st.hatch=damp(st.hatch,m.state==='idle'||m.state==='embark'&&m.embT<1||m.state==='disembark'||m.state==='eject'?1:0,5,dt);
  st.dash=damp(st.dash,m.dashT>0?1:0,10,dt);st.fire=damp(st.fire,m.firing?1:0,10,dt);st.spin+=dt*(m.spin||0)*40;
  const drop=m.state==='drop';st.brace=damp(st.brace,drop?1:0,6,dt);
  const lt=m.landT||0;st.land=lt>0?Math.min(1,lt/.25)*(lt>1.1?Math.max(0,1-(lt-1.1)/.9):1):damp(st.land,0,5,dt);// three-point landing crouch
  const walking=m.onGround&&!drop&&st.kneel<.5;const run=walking?cl(spd/6,0,1.4):0;
  // gait: stride grows with speed; phase rate keeps the stance foot planted
  const stride=cl(.45+spd*.13,.45,1.75)*(.85+.15*W);const prev=this.ph;if(walking&&spd>.4)this.ph+=dt*spd*Math.PI/(2*stride);else this.ph+=(Math.round(this.ph/Math.PI)*Math.PI-this.ph)*Math.min(1,dt*4);
  const p=this.ph;const sw=Math.sin(p);
  const kPrev=Math.floor(prev/Math.PI),kNow=Math.floor(p/Math.PI);if(kPrev!==kNow&&run>.12){this.footEv++;this.footSide=kNow%2?1:-1;st.dip=1;}
  st.dip=Math.max(0,st.dip-dt*(3.2/W));
  const dirF=spd>.3?fwd/spd:1,dirS=spd>.3?side/spd:0;
  const crouch=st.kneel*R.hipY*.42+st.land*R.hipY*.38+st.brace*.4,dipY=Math.sin(Math.min(1,st.dip)*Math.PI)*.16*W*run+Math.abs(Math.cos(p))*.05*run;
  const hipY=R.hipY-crouch-dipY;this.hips.position.y=hipY;
  const legs=[[this.legL,0],[this.legR,Math.PI]];
  for(const[L,off]of legs){const q=p+off,s=Math.sin(q),c=Math.cos(q);
   let fz=-c*stride*run*.5*dirF,lift=Math.max(0,-s)*Math.min(.9,.25+spd*.07)*run,fx=c*stride*run*.25*dirS*L.sx;// stance: foot slides back (planted); swing: forward + lifted
   let ty=-(hipY-R.ankle)+lift;
   if(st.kneel>.01||st.land>.01){const k=Math.max(st.kneel,st.land);const kz=off?.75:-.85;fz=fz*(1-k)+kz*k;}
   if(st.brace>.01){fz=fz*(1-st.brace)+(off?.5:-.4)*st.brace;ty=ty*(1-st.brace)+(-(R.hipY-R.ankle)*.7)*st.brace;}
   this._ik(L,ty,fz,lift,-lift*.4*(c>0?1:-.5));L.side.rotation.z=cl(fx*.08,-.15,.15)*L.sx+(st.brace*.08)*L.sx;this._pistons(L);}
  // weight: body sways over the stance leg, leans into speed and dashes
  st.sway=damp(st.sway,sw*.035*run*W,6,dt);this.body.rotation.z=-st.dash*(m.dashSide||0)*.14+st.sway;this.body.rotation.x=st.dash*.12*(m.dashFwd||0)-cl(fwd*.012,-.1,.1);
  this.hips.rotation.y=-sw*.07*run;
  // torso twist toward the aim; pitch splits between torso and gun arm
  const tw=cl(((m.yaw-m.legYaw+Math.PI*3)%(Math.PI*2))-Math.PI,-1.4,1.4);const k=Math.max(st.kneel,st.land*.8);
  this.torso.rotation.set(.32*k+m.pitch*.3*(1-k)+st.dip*.05*W*run-st.brace*.15,tw*(1-k)+sw*.07*run,-st.sway*.6);
  this.hatch.rotation.x=st.hatch*1.85;
  const ap=m.pitch*.7*(1-k),recoil=st.fire*.03*Math.sin(t*55);
  // gun arm: upper arm angled a little forward, forearm level with the aim
  this.armR.sh.rotation.set(.2*(1-k)+.5*k-st.brace*.9,0,-.05);this.armR.up.rotation.set(0,0,.04);this.armR.el.rotation.set(-.2*(1-k)+ap+recoil-.5*k+st.brace*.3,0,0);
  // fist arm: swings with the gait, punches, reaches to the ground on a hard landing
  const pu=m.punchT>0?Math.sin(m.punchT/.5*Math.PI):0;
  this.armL.sh.rotation.set(-sw*.2*run+pu*1.5+.15*k-st.brace*.9+st.land*.7,0,-.08-st.land*.1);this.armL.el.rotation.set(-.35-pu*.2-.3*k+st.land*.2,0,0);
  this.barrels.rotation.z=st.spin;
  const jet=Math.max(st.dash,st.brace*(m.dropT>2.4?1:.3));this.jetMat.opacity=damp(this.jetMat.opacity,jet*.9,12,dt);for(const j of this.jets){j.visible=this.jetMat.opacity>.02;j.scale.y=.6+jet*.6+Math.random()*.2;}
  // world position of the foot that just struck (for dust)
  if(this.footEv!==this._fe){this._fe=this.footEv;const L=this.footSide>0?this.legR:this.legL;L.ft.updateWorldMatrix(true,false);this.footPos.setFromMatrixPosition(L.ft.matrixWorld);this.footPos.y=m.pos.y;}
  const U=this.SU;U.uT.value=t;U.uHit.value=Math.max(0,U.uHit.value-dt*3);U.uA.value=damp(U.uA.value,m.shieldT>0?1:0,10,dt);this.shield.visible=U.uA.value>.02&&this.vis;}
 shieldHit(){this.SU.uHit.value=1;}
 kill(){this.wreck={t:0};this.shield.visible=false;this.vc.color.setRGB(.26,.23,.21);this.lite.color.setRGB(.06,.02,0);this.jetMat.opacity=0;for(const j of this.jets)j.visible=false;}
 revive(){this.wreck=null;}
 _wreck(dt){const w=this.wreck;w.t+=dt;const R=this.R;this.hips.position.y=damp(this.hips.position.y,R.hipY*.42,3,dt);this.body.rotation.x=damp(this.body.rotation.x,.32,2,dt);this.body.rotation.z=damp(this.body.rotation.z,.14,2,dt);
  for(const L of[this.legL,this.legR]){this._ik(L,-(this.hips.position.y-R.ankle),L===this.legL?-.9:.8,0,0);this._pistons(L);}
  this.armR.sh.rotation.x=damp(this.armR.sh.rotation.x,.8,2,dt);this.armR.el.rotation.x=damp(this.armR.el.rotation.x,-.9,2,dt);this.armL.sh.rotation.x=damp(this.armL.sh.rotation.x,.3,2,dt);this.torso.rotation.x=damp(this.torso.rotation.x,.6,2,dt);
  this.hatch.rotation.x=damp(this.hatch.rotation.x,.9,1,dt);if(w.t>9){this.body.position.y-=dt*.8;}}}
