// STARWARDEN — characters built from the Blender warden kit (../js/chars3d/wardens.js via wardens3d.js): fireteam guardians
// in three class silhouettes (strider: hood + long cloak, bulwark: crested helm + massive plate + belt mark, seer: crowned
// helm + long coat + bond), the three enemy factions sharing four alien bodies (soldier, captain, brute, flying drone; the
// boss is a giant brute with a crown of spires), elemental shield shells, procedural locomotion and ragdoll-ish deaths.
import * as THREE from '../vendor/three.module.min.js';
import {V,cl,damp} from './util.js';
import {panelSet,hexTex} from './tex.js';
import {RIGS,wardenMat,joint,mesh} from './wardens3d.js';
const PI=Math.PI;

let shared=null;
function S(){if(shared)return shared;const pn=panelSet('#808080',41);pn.normalMap.repeat.set(2,2);
 shared={hex:hexTex(),pn,flameGeo:(()=>{const g=new THREE.ConeGeometry(.07,.5,10,1,true);g.translate(0,-.25,0);return g;})(),
  box:new THREE.BoxGeometry(1,1,1),oct:new THREE.OctahedronGeometry(1,0)};return shared;}

const SHIELD_FS=`uniform sampler2D uHex;uniform float uHit,uT,uOver,uBreak;uniform vec3 uCol,uHP;varying vec3 vN,vV,vP;varying vec2 vU;
void main(){float f=pow(1.-abs(dot(vN,vV)),2.);float hx=texture2D(uHex,vU*vec2(6.,4.)).r;float d=length(vP-uHP);float ring=smoothstep(.22,0.,abs(d-(1.-uHit)*.9))*uHit;
 float a=(f*.9+hx*.55)*uHit*(.5+.5*smoothstep(1.2,0.,d))+ring*.8*hx+ring*.3;
 a+=uOver*(f*.8+hx*.22*(.6+.4*sin(uT*4.+vP.y*9.)));
 float cr=step(.82,fract(vU.x*9.+sin(vU.y*20.)*.15))+step(.85,fract(vU.y*7.+vU.x*3.));a+=uBreak*(cr*1.6+f);
 gl_FragColor=vec4(uCol*a,1.);}`;
function shell(s){const U={uHex:{value:s.hex},uHit:{value:0},uT:{value:0},uOver:{value:0},uBreak:{value:0},uCol:{value:new THREE.Color(.45,.8,1.6)},uHP:{value:new V()}};
 const m=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:'varying vec3 vN,vV,vP;varying vec2 vU;void main(){vU=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',fragmentShader:SHIELD_FS}));
 m.visible=false;m.userData.U=U;return m;}
const setX=(g,v)=>{g.rotation.x=v;};

/* ================= guardians ================= */
export const CLS={
 strider:{n:'STRIDER',el:'arc',armor:0x5f6c84,glow:0x5fd8ff,cloth:0x2e4a62,accent:0x2e4a62,accM:.05,sub:'ARC · AGILE HUNTER',gren:'ARC SNARE',mel:'BLINK STRIKE',sup:'TEMPEST LANCE',cab:'PHASE DODGE',
  desc:'Fast and slippery. Arc grenades chain lightning, Blink Strike lunges across gaps, Phase Dodge reloads and turns you briefly invisible, and Tempest Lance fires chaining bolts.'},
 bulwark:{n:'BULWARK',el:'solar',armor:0x7a6a58,glow:0xff8a2a,cloth:0x8a2e1c,accent:0xd8a640,accM:.95,sub:'SOLAR · FRONTLINE VANGUARD',gren:'SUNFLARE',mel:'SOLAR FIST',sup:'FORGEFALL',cab:'WARD BARRICADE',
  desc:'Holds the line: tougher shields, a sticky Sunflare grenade, a fist that sends foes flying, a Ward Barricade that blocks fire, and Forgefall, a barrage of solar hammers.'},
 seer:{n:'SEER',el:'void',armor:0x6c6088,glow:0xb46bff,cloth:0x3e2c5a,accent:0xe0c890,accM:.85,sub:'VOID · RIFT MYSTIC',gren:'ENTROPY WELL',mel:'VOID PALM',sup:'NOVA ASCENT',cab:'MENDING RIFT',
  desc:'Bends the void. Entropy Well grinds foes in a vortex, Void Palm strikes at range, a Mending Rift heals allies inside it, and Nova Ascent hurls one huge void detonation.'}};
export class Guardian3D{
 constructor(cls){const s=S(),C=CLS[cls],GR=RIGS.guardian,O=GR.off,CP=GR.classes[cls],PP=GR.parts;this.cls=cls;
  const mat=this.mat=wardenMat({armor:C.armor,under:0x2a2d35,glow:C.glow,accent:C.accent,accM:C.accM,rim:.3});
  const cmat=this.cmat=wardenMat({armor:C.cloth,under:C.cloth,glow:C.glow,accent:cls==='strider'?0x9ab4c8:cls==='bulwark'?0xd8a640:0xd8c49a,rim:.25,cloth:true,accM:cls==='strider'?.1:.6});
  this.mats=[mat,cmat];
  const root=this.root=new THREE.Group();const body=this.body=new THREE.Group();root.add(body);
  const hips=this.hips=joint(body,O.hips,PP.hips,mat);this.hipY=O.hips[1];
  const spine=this.spine=joint(hips,O.spine,PP.spine,mat);const chest=this.chest=joint(spine,O.chest,CP.chest,mat);const head=this.head=joint(chest,O.head,CP.helm,mat);
  const shX=CP.sh||O.sh[0];
  const arm=(sx)=>{const m=sx<0;const sh=joint(chest,[shX,O.sh[1],O.sh[2]],PP.sh,mat,m);if(m)sh.position.x=-shX;
   const el=joint(sh,O.el,CP.farm,mat,m);const hand=joint(el,O.hand,PP.hand,mat,m);
   const pd=new THREE.Group();pd.position.set(sx*shX,O.sh[1]+.02,0);pd.add(mesh(CP.pauld,mat,m));chest.add(pd);return{sh,el,hand,pd};};
  this.armR=arm(1);this.armL=arm(-1);
  const leg=sx=>{const m=sx<0;const th=joint(hips,O.th,PP.th,mat,m);const kn=joint(th,O.kn,PP.kn,mat,m);const ft=joint(kn,O.ft,PP.ft,mat,m);
   let flap=null;if(CP.flap){flap=joint(th,O.flap,CP.flap,cmat,m);}return{th,kn,ft,flap};};
  this.legL=leg(-1);this.legR=leg(1);
  if(CP.cloak){this.cloak=joint(chest,O.cloak,CP.cloak[0],cmat);this.cloak2=joint(this.cloak,O.cloak2,CP.cloak[1],cmat);}
  if(CP.mark)this.mark=joint(hips,O.mark,CP.mark,cmat);
  if(CP.coat)this.coat=joint(hips,O.coat,CP.coat,cmat);
  if(CP.bond)this.bond=joint(this.armL.el,O.bond,CP.bond,mat,true);
  // jump-pack flames from the back of the chest
  this.flames=[];for(const sx of[-1,1]){const fl=new THREE.Mesh(s.flameGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(C.glow).multiplyScalar(1.6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));fl.position.set(sx*.1,-.1,.18);fl.visible=false;chest.add(fl);this.flames.push(fl);}
  this.gunMount=new THREE.Group();this.gunMount.position.set(.1,-.04,-.34);chest.add(this.gunMount);
  this.shell=shell(s);this.SU=this.shell.userData.U;this.shell.scale.set(.52,1.04,.44);this.shell.position.y=.98;root.add(this.shell);
  this.ph=0;this.st={air:0,jet:0,slide:0,kick:0,cast:0,sway:0,swv:0,lean:0};this.dead=null;this.vis=true;this.glowBase=new THREE.Color(C.glow).multiplyScalar(2.6);
  this.lite={color:mat.userData.U.uGlow.value};}
 setGun(m){if(this.gun)this.gunMount.remove(this.gun);this.gun=m;if(m){this.gunMount.add(m);m.traverse(o=>{if(o.isMesh)o.castShadow=true;});}}
 hit(lp,str=1){this.SU.uHP.value.copy(lp);this.SU.uHit.value=Math.min(.7,Math.max(this.SU.uHit.value,.3+str*.3));}
 pose(f,dt,t){const st=this.st,r=this.root;r.position.copy(f.pos);if(this.dead){this._dead(dt);return;}
  r.rotation.set(0,f.yaw,0);const cy=Math.cos(f.yaw),sy=Math.sin(f.yaw);const fwd=-(f.vel.x*sy+f.vel.z*cy),side=f.vel.x*cy-f.vel.z*sy,spd=Math.hypot(f.vel.x,f.vel.z);
  const ground=f.onGround&&!f.slideT;st.air=damp(st.air,f.onGround?0:1,10,dt);st.jet=damp(st.jet,f.jetting?1:0,12,dt);st.slide=damp(st.slide,f.slideT>0?1:0,14,dt);st.kick=Math.max(0,st.kick-dt*8);st.cast=damp(st.cast,f.castT>0||f.superT>0?1:0,10,dt);
  const run=ground?cl(spd/7,0,1.4):0;this.ph+=dt*spd*1.3*(ground?1:0);const p=this.ph,sw=Math.sin(p),A=.72*run;const dirF=spd>.3?fwd/spd:1,dirS=spd>.3?side/spd:0;
  const L=this.legL,Rr=this.legR;const leg=(g,s)=>{const ss=s*sw*(dirF>=-.2?1:-1);g.th.rotation.set(ss*A*.95+.04,0,-ss*A*dirS*.35);g.kn.rotation.x=-Math.max(0,Math.sin(p+(s>0?0:PI)+.9))*A*1.35-.08;g.ft.rotation.x=.04+Math.max(0,-ss)*A*.3;};
  leg(L,1);leg(Rr,-1);
  const a=st.air*(1-st.jet);L.th.rotation.x+=.7*a;L.kn.rotation.x+=-1.2*a;Rr.th.rotation.x+=-.1*a;Rr.kn.rotation.x+=-.5*a;
  L.th.rotation.x-=.2*st.jet;Rr.th.rotation.x-=.3*st.jet;
  // slide: lead leg out straight, trailing leg tucked
  L.th.rotation.x=L.th.rotation.x*(1-st.slide)+1.35*st.slide;L.kn.rotation.x*=1-st.slide;Rr.th.rotation.x=Rr.th.rotation.x*(1-st.slide)+.2*st.slide;Rr.kn.rotation.x=Rr.kn.rotation.x*(1-st.slide)-1.9*st.slide;
  const dn=f.downed?1:0;this.hips.position.y=this.hipY-Math.abs(Math.cos(p))*.05*run-.46*st.slide-.6*dn;this.hips.rotation.x=-.5*st.slide-.9*dn;
  if(dn){L.th.rotation.x=1.5;L.kn.rotation.x=-1.2;Rr.th.rotation.x=1.2;Rr.kn.rotation.x=-.5;}
  st.lean=damp(st.lean,-dirS*.08*run,6,dt);
  this.spine.rotation.set(.45*st.slide+.1*run-f.pitch*.3+(dn?.4:0),sw*.12*run,st.lean);this.chest.rotation.set(-f.pitch*.45+st.kick*.08,-sw*.06*run,0);this.head.rotation.set(-f.pitch*.25,0,0);
  // rifle hold: right hand on the grip, left on the fore-end
  const aR=this.armR,aL=this.armL;aR.sh.rotation.set(.62-st.kick*.12,0,-.22);aR.el.rotation.set(1.05,0,0);aR.hand.rotation.set(-.3,0,0);
  aL.sh.rotation.set(1.18+st.cast*.25,-.2,.62-st.cast*.5);aL.el.rotation.set(.42+st.cast*.5,0,-.15);aL.hand.rotation.set(-.2,0,0);
  if(st.cast>.05){aL.sh.rotation.z=damp(aL.sh.rotation.z,.2,8,dt);}
  if(f.meleeT>0){const k=Math.sin(Math.min(1,f.meleeT/.35)*PI);aR.sh.rotation.x+=k*.9;aR.el.rotation.x-=k*.8;this.chest.rotation.y=-k*.5;}
  if(dn){aR.sh.rotation.set(.3,0,-.1);aL.sh.rotation.set(.9,0,.2);}
  // cloth: lag behind motion with a spring
  const want=cl(spd*.07,0,.75)+st.air*.35+st.slide*.4+(dn?.1:0);st.swv+=((want-st.sway)*40-st.swv*7)*dt;st.sway+=st.swv*dt;const flut=Math.sin(t*7+p)*.04*cl(spd/8,0,1);
  if(this.cloak){this.cloak.rotation.x=.08+st.sway*.55+flut-f.pitch*.3;this.cloak2.rotation.x=st.sway*.45+flut*1.6;this.cloak.rotation.z=st.lean*-1.5;}
  if(this.mark){this.mark.rotation.x=-st.sway*.35*Math.sign(dirF||1)-Math.max(0,L.th.rotation.x,Rr.th.rotation.x)*.55+flut;}
  if(this.coat){this.coat.rotation.x=st.sway*.5+Math.max(0,-L.th.rotation.x,-Rr.th.rotation.x)*.6+flut;}
  for(const g of[L,Rr])if(g.flap)g.flap.rotation.x=-g.th.rotation.x*.25+st.sway*.2;
  if(this.gun){this.gun.position.z=st.kick*.06;this.gun.visible=!(f.superT>0)&&!dn;}
  for(const fl of this.flames){fl.visible=st.jet>.05&&this.vis;fl.scale.set(1,.6+st.jet*(.8+Math.random()*.5),1);}
  const U=this.SU;U.uT.value=t;U.uHit.value=Math.max(0,U.uHit.value-dt*3.2);U.uOver.value=f.superT>0?.6:f.invisT>0?.25:0;U.uCol.value.set(f.superT>0?f.glow:0x6fc8ff).multiplyScalar(1.1);
  this.shell.visible=this.vis&&(U.uHit.value>.01||U.uOver.value>0);this.shell.scale.y=1.04-.4*st.slide;this.shell.position.y=.98-.38*st.slide;
  const MU=this.mat.userData.U;MU.uGlow.value.copy(this.glowBase).multiplyScalar(f.downed?.25+Math.max(0,Math.sin(t*8))*.6:f.superT>0?1.6:1);MU.uFade.value=f.superT>0?.25+.15*Math.sin(t*9):0;
  this.body.visible=!(f.invisT>0&&Math.sin(t*30)>-.6);}
 kill(dir,force){this.dead={t:0,v:new V(dir.x*force,3+force*.25,dir.z*force),ax:new V(dir.z,0,-dir.x).normalize(),ang:0,av:2.5+force*.25};this.shell.visible=false;for(const fl of this.flames)fl.visible=false;}
 revive(){this.dead=null;this.root.rotation.set(0,0,0);this.body.position.set(0,0,0);this.body.rotation.set(0,0,0);this.root.visible=true;this.body.visible=true;}
 _dead(dt){const d=this.dead;d.t+=dt;d.ang=Math.min(PI/2,d.ang+d.av*dt);d.av+=dt*6;this.body.position.addScaledVector(d.v,dt);d.v.multiplyScalar(Math.exp(-dt*3));d.v.y-=dt*18;
  if(this.body.position.y<0){this.body.position.y=0;d.v.y=0;}this.body.quaternion.setFromAxisAngle(d.ax,d.ang);}}

/* ================= enemy factions ================= */
export const FAC={
 hollow:{n:'THE HOLLOW',el:'void',bone:0xd8d0bc,suit:0x2a2030,glow:0xb46bff,cloth:0x3a2448,accent:0x6a4a8a,
  names:{grunt:'HOLLOW ACOLYTE',rusher:'HUSK',major:'HOLLOW WARDEN',heavy:'BONE COLOSSUS',drone:'GRIEF WISP',boss:'ARCHON VESH, THE UNLIT'}},
 lattice:{n:'THE LATTICE',el:'arc',bone:0xc09a54,suit:0x2a2c32,glow:0x5fe8ff,cloth:0xe4ded0,accent:0xe8e2d4,
  names:{grunt:'LATTICE FRAME',rusher:'SKITTERLING',major:'PRISM WARDEN',heavy:'AXIS COLOSSUS',drone:'SEEKER NODE',boss:'THE CONVERGENT MIND'}},
 cinder:{n:'THE CINDERKIN',el:'solar',bone:0x5a4440,suit:0x1e1719,glow:0xff7a22,cloth:0x9a3418,accent:0xb8762a,
  names:{grunt:'CINDER RAIDER',rusher:'EMBERHOUND',major:'FLAME BARON',heavy:'SLAGBRUTE',drone:'ASH SKIFF',boss:'WARLORD KHAROSS'}}};
// s = scale, r = radius, h = height, hy = head-crit height (scaled), body = kit rig
export const FTYPE={grunt:{s:1.08,r:.4,h:1.85,hy:1.56,hf:.16,body:'grunt'},rusher:{s:.98,r:.38,h:1.6,hy:1.3,hf:.3,body:'grunt'},major:{s:1.18,r:.48,h:2.2,hy:2.0,hf:.04,body:'captain'},
 heavy:{s:1.6,r:.75,h:3.2,hy:2.62,hf:.35,body:'brute'},drone:{s:1.5,r:.45,h:.9,hy:.9,hf:.27,body:'drone'},boss:{s:3.4,r:1.5,h:6.4,hy:5.5,hf:.7,body:'brute'}};
const FMAT={};
function foeMat(fac,kind){const F=FAC[fac],s=S();return wardenMat({armor:kind==='boss'?new THREE.Color(F.bone).lerp(new THREE.Color(F.glow),.12):F.bone,under:F.suit,glow:F.glow,glowK:kind==='boss'?3.4:2.8,accent:F.accent,accM:fac==='lattice'?.9:.3,rim:.35,
 metal:fac==='lattice'?[.4,.85]:fac==='cinder'?[.3,.6]:[.15,.1],rough:fac==='lattice'?[.6,.28]:fac==='cinder'?[.7,.45]:[.75,.5]});}
export class Foe3D{
 constructor(fac,type){const s=S(),F=FAC[fac],T=FTYPE[type];this.type=type;this.fac=fac;const RG=RIGS[T.body],O=RG.off,PP=RG.parts;this.rig=RG;
  const mat=this.mat=foeMat(fac,type);this.mats=[mat];
  const root=this.root=new THREE.Group();const body=this.body=new THREE.Group();root.add(body);body.scale.setScalar(T.s);this.rest=RG.rest||{};
  if(T.body==='drone'){const hull=this.hull=new THREE.Group();hull.position.y=.6;body.add(hull);hull.add(mesh(PP.body,mat));this.ring=mesh(PP.ring,mat);hull.add(this.ring);
   this.gunMount=new THREE.Group();this.gunMount.position.set(0,-.25,0);hull.add(this.gunMount);this.head=hull;this.chest=hull;
   const lt=new THREE.Sprite(new THREE.SpriteMaterial({color:new THREE.Color(F.glow).multiplyScalar(1.5),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.7}));lt.scale.setScalar(.5);lt.position.set(0,-.01,-.2);hull.add(lt);}
  else{const hips=this.hips=joint(body,O.hips,PP.hips,mat);this.hipY=O.hips[1];
   const spine=this.spine=joint(hips,O.spine,null,mat);const chest=this.chest=joint(spine,O.chest,PP.chest,mat);const head=this.head=joint(chest,O.head,PP.head,mat);
   const arm=sx=>{const m=sx<0;const sh=joint(chest,O.sh,PP.sh,mat,m);const el=joint(sh,O.el,PP.el,mat,m);return{sh,el};};
   this.armR=arm(1);this.armL=arm(-1);
   const leg=sx=>{const m=sx<0;const th=joint(hips,O.th,PP.th,mat,m);const kn=joint(th,O.kn,PP.kn,mat,m);const ft=joint(kn,O.ft,PP.ft,mat,m);return{th,kn,ft};};
   this.legL=leg(-1);this.legR=leg(1);
   this.gunMount=new THREE.Group();this.gunMount.position.set(0,-.24,-.05);this.armR.el.add(this.gunMount);
   if(type==='boss'){const cr=new THREE.Group();cr.add(mesh('bs_crown',mat));head.add(cr);this.crown=cr;
    for(const sx of[-1,1]){const sp=mesh('bs_spire',mat,sx<0);sp.position.set(sx*(O.sh[0]+.04),O.sh[1]+.12,0);chest.add(sp);}
    this.core=new THREE.Mesh(new THREE.IcosahedronGeometry(.07,1),new THREE.MeshBasicMaterial({color:new THREE.Color(F.glow).multiplyScalar(4)}));this.core.position.set(0,.02,-.22);chest.add(this.core);
    this.plates=[];for(const sx of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.1,.18,.03),mat);p.geometry.setAttribute('ao',new THREE.BufferAttribute(new Float32Array(24).fill(.8),1));for(const k of['pm','pe','pc'])p.geometry.setAttribute(k,new THREE.BufferAttribute(new Float32Array(24).fill(k==='pm'?1:0),1));p.position.set(sx*.05,.02,-.23);chest.add(p);this.plates.push(p);}}}
  // enemy sidearm: a small glowing emitter (rushers fight with claws, brutes with fists)
  if(type==='grunt'||type==='major'||type==='drone'){const gg=new THREE.Group();const gm=new THREE.MeshStandardMaterial({color:F.suit,roughness:.5,metalness:.6});const gl=new THREE.MeshBasicMaterial({color:new THREE.Color(F.glow).multiplyScalar(2.6)});
   const L=type==='major'?.9:.7;const a=new THREE.Mesh(s.box,gm);a.scale.set(.08,.1,.42*L);a.position.z=-.12;gg.add(a);const b=new THREE.Mesh(s.oct,gl);b.scale.setScalar(.05);b.position.z=-.36*L;gg.add(b);
   if(type==='drone'){gg.rotation.x=0;gg.scale.setScalar(.6);}this.gunMount.add(gg);this.gun=gg;}
  this.shell=shell(s);this.SU=this.shell.userData.U;const big=type==='heavy'||type==='boss';
  if(type==='drone'){this.shell.scale.setScalar(.36);this.shell.position.y=.6;}else{this.shell.scale.set(big?.62:.52,T.body==='grunt'?.92:1.02,big?.56:.46);this.shell.position.y=T.body==='grunt'?.86:.95;}
  body.add(this.shell);
  this.ph=Math.random()*6;this.dead=null;this.kick=0;this.flash=0;this.spawnK=0;this.brk=0;}
 setShield(col,on){if(!on){this.shellOn=false;this.brk=1;return;}this.shellOn=true;this.SU.uCol.value.set(col).multiplyScalar(1.5);}
 hit(lp,str=1){this.flash=.12;this.SU.uHP.value.copy(lp);this.SU.uHit.value=Math.min(1,Math.max(this.SU.uHit.value,.5+str*.5));}
 pose(f,dt,t){const r=this.root;r.position.copy(f.pos);if(this.dead){this._dead(dt);return;}
  r.rotation.set(0,f.yaw,0);this.kick=Math.max(0,this.kick-dt*7);this.flash=Math.max(0,this.flash-dt);const MU=this.mat.userData.U;MU.uFlash.value=this.flash*6;
  MU.uFade.value=f.burnT>0?.3+.2*Math.sin(t*20):f.joltT>0?.25*Math.max(0,Math.sin(t*40)):0;
  const U=this.SU;U.uT.value=t;U.uHit.value=Math.max(0,U.uHit.value-dt*2.2);this.brk=Math.max(0,this.brk-dt*2.5);U.uBreak.value=this.brk;U.uOver.value=this.shellOn?.22+.08*Math.sin(t*3):0;this.shell.visible=this.shellOn||U.uHit.value>.02||this.brk>.02;
  if(this.spawnK<1){this.spawnK=Math.min(1,this.spawnK+dt*1.8);this.body.position.y=-(1-this.spawnK)*.6;}
  if(this.type==='drone'){this.hull.position.y=.6+Math.sin(t*2.6+this.ph)*.08;this.hull.rotation.set(f.pitch*.6+cl(-(f.vel.x*Math.sin(f.yaw)+f.vel.z*Math.cos(f.yaw))*-.04,-.4,.4),0,Math.sin(t*1.7+this.ph)*.08);
   this.ring.rotation.y=t*3.2;this.ring.rotation.x=Math.sin(t*1.3)*.25;if(this.gun)this.gun.position.z=this.kick*.05;return;}
  const spd=Math.hypot(f.vel.x,f.vel.z),ru=this.type==='rusher',big=this.type==='heavy'||this.type==='boss',R0=this.rest;
  const run=f.onGround?cl(spd/(ru?6:4),0,1.4):0;this.ph+=dt*spd*(big?.55:1.2)*(f.onGround?1:0)/Math.max(.7,FTYPE[this.type].s*.7);const p=this.ph,sw=Math.sin(p),A=.6*run;
  const L=this.legL,R=this.legR;
  for(const[g,s]of[[L,1],[R,-1]]){g.th.rotation.set((R0.th||0)+s*sw*A,0,0);g.kn.rotation.x=(R0.kn||0)-Math.max(0,Math.sin(p+(s>0?0:PI)+.9))*A*1.1;g.ft.rotation.x=R0.ft||0;}
  if(!f.onGround&&!f.fly){L.th.rotation.x+=.6;L.kn.rotation.x-=.8;R.th.rotation.x+=.1;}
  const hunch=ru?.45:0,stag=f.stagger>0?Math.sin(Math.min(1,f.stagger)*PI)*.5:0,kn=f.kneel||0;
  this.hips.position.y=this.hipY-Math.abs(Math.cos(p))*.04*run-kn*.35;
  if(kn>0){L.th.rotation.x+=kn*1.2;L.kn.rotation.x-=kn*1.6;R.th.rotation.x+=kn*.3;R.kn.rotation.x-=kn*1.9;R.ft.rotation.x+=kn*.9;}
  this.spine.rotation.set((R0.spine||0)-hunch-.08*run+stag*.6-kn*.45,sw*.08*run,0);this.chest.rotation.set((R0.chest||0)-f.pitch*.4+this.kick*.1,0,0);this.head.rotation.set((R0.head||0)+hunch*.8-f.pitch*.2,0,0);
  const aR=this.armR,aL=this.armL;
  if(ru){const k=f.atkT>0?Math.sin(Math.min(1,f.atkT/.5)*PI):0;aR.sh.rotation.set(.6+k*1.7-sw*.6*run,0,-.25);aL.sh.rotation.set(.6+k*1.3+sw*.6*run,0,.25);aR.el.rotation.x=.9;aL.el.rotation.x=.9;}
  else if(this.type==='heavy'||this.type==='boss'){const k=f.atkT>0?Math.sin(Math.min(1,f.atkT/(this.type==='boss'?1.1:.9))*PI):0;aR.sh.rotation.set((R0.sh||0)+.5+k*2-sw*.3*run+this.kick*.2,0,-.25);aR.el.rotation.x=.8-k*.6;
   aL.sh.rotation.set((R0.sh||0)+.3+k*2.1+sw*.3*run,0,.3);aL.el.rotation.x=.7-k*.5;}
  else{const k=f.atkT>0?Math.sin(Math.min(1,f.atkT/.6)*PI):0;aR.sh.rotation.set(1.15-this.kick*.2-f.pitch*.2,0,-.15);aR.el.rotation.set(.35,0,0);aL.sh.rotation.set(.9+k*1.2,0,.45-k*.3);aL.el.rotation.set(.7,0,0);}
  if(this.gun)this.gun.position.z=this.kick*.05;if(this.crown){this.crown.rotation.y=Math.sin(t*.6)*.1;}
  if(this.core){this.core.rotation.y=t*2;this.core.scale.setScalar(f.exposed?1.7+Math.sin(t*10)*.25:.7);for(const pl of this.plates)pl.position.z=f.exposed?-.1:-.23;}}
 kill(dir,force){this.dead={t:0,v:new V(dir.x*force,2.5+force*.2,dir.z*force),ax:new V(dir.z,0,-dir.x).normalize(),ang:0,av:2+force*.2};this.shell.visible=false;this.mat.userData.U.uFade.value=0;}
 _dead(dt){const d=this.dead;d.t+=dt;const fly=this.type==='drone';d.ang=Math.min(PI/2,d.ang+d.av*dt);d.av+=dt*5;this.body.position.addScaledVector(d.v,dt);d.v.multiplyScalar(Math.exp(-dt*3));d.v.y-=dt*(fly?24:16);
  if(this.body.position.y<(fly?-.5:0)){this.body.position.y=fly?-.5:0;d.v.y=0;}this.body.quaternion.setFromAxisAngle(d.ax,d.ang*(fly?2:1));const k=cl(1-(d.t-.9)/.7,0,1);
  this.body.scale.setScalar(FTYPE[this.type].s*(k*.9+.1));this.mat.userData.U.uFade.value=(1-k)*2;this.root.visible=d.t<1.6;}}
