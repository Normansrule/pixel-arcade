// NOVA ARENA — fighters on the Blender rig (nova3d.js): AEGIS power armour in team colours and the SKARN / VEYL aliens.
// Keyframed clips (run, crouch, melee, shield flare, death) blend with procedural layers: hips turn toward the
// movement, the torso aims, two-bone IK keeps both hands on the weapon, knees tuck in the air, legs trail under the
// jetpack. The energy-shield shell shades hex shimmer, a hit ripple, a rising recharge band, the overshield and camo.
import * as THREE from '../vendor/three.module.min.js';
import {V,cl,damp} from './util.js';
import {panelSet,hexTex} from './tex.js';
import {NovaRig,SPECIES,clipLen,ikArm} from './nova3d.js';

let shared=null;
function S(){if(shared)return shared;const pn=panelSet('#808080',41);pn.map.repeat.set(2,2);pn.normalMap.repeat.set(2,2);shared={hex:hexTex(),pn};return shared;}

const SHIELD_FS=`uniform sampler2D uHex;uniform float uHit,uT,uOver,uCamo,uCharge,uFlare;uniform vec3 uCol,uHP;varying vec3 vN,vV,vP;varying vec2 vU;
void main(){float f=pow(1.-abs(dot(vN,vV)),2.);vec2 hu=vU*vec2(6.,4.);float hx=texture2D(uHex,hu+vec2(0.,uT*.05)).r;float sh=.6+.4*sin(uT*7.+vP.y*14.+vP.x*9.);
 float d=length(vP-uHP);float ring=smoothstep(.22,0.,abs(d-(1.-uHit)*.9))*uHit;
 float a=(f*.9+hx*.55*sh)*uHit*(.5+.5*smoothstep(1.2,0.,d))+ring*.8*hx+ring*.3;
 a+=uOver*(f*.8+hx*.25*(.6+.4*sin(uT*4.+vP.y*9.)));a+=uCamo*(f*.35+hx*.05);
 float band=smoothstep(.12,0.,abs(vP.y-(uCharge*2.4-1.2)));a+=uCharge>0.?band*(hx*.9+.2)*(1.-uCharge*.5)+f*.15*sh:0.;
 a+=uFlare*(f*1.6+hx*1.2*sh+.15);
 gl_FragColor=vec4(uCol*a,1.);}`;

const ZERO=new Float32Array(47);
export class Fighter3D{
 constructor(color,accent,species='aegis'){const s=S();this.species=species;const sp=SPECIES[species];
  this.rig=new NovaRig(species,color,accent,{map:s.pn.map,normalMap:s.pn.normalMap});const rig=this.rig,J=rig.J;
  this.root=rig.root;this.body=rig.body;this.gunMount=rig.gunMount;this.mats=rig.mats.slice();this.flames=rig.flames;this.J=J;
  this.SU={uHex:{value:s.hex},uHit:{value:0},uT:{value:0},uOver:{value:0},uCamo:{value:0},uCharge:{value:0},uFlare:{value:0},uCol:{value:species==='aegis'?new THREE.Color(.45,.8,1.6):species==='skarn'?new THREE.Color(1.5,.8,.3):new THREE.Color(.6,.5,1.7)},uHP:{value:new V()}};
  this.shell=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),new THREE.ShaderMaterial({uniforms:this.SU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:'varying vec3 vN,vV,vP;varying vec2 vU;void main(){vU=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',fragmentShader:SHIELD_FS}));
  const sc=sp.shell;this.shell.scale.set(sc[0],sc[1],sc[2]);this.shellY=sc[1]*.93;this.shell.position.y=this.shellY;this.shell.visible=false;this.root.add(this.shell);
  this.st={air:0,jet:0,slide:0,crouch:0,kick:0,run:0};this.dead=null;this.camo=0;this.vis=true;this.runT=0;this.crT=0;this.hipYaw=0;}
 setGun(mesh){if(this.gun)this.gunMount.remove(this.gun);this.gun=mesh;if(mesh){this.gunMount.add(mesh);mesh.traverse(o=>{if(o.isMesh)o.castShadow=true;});}}
 hit(localPoint,strength=1){this.SU.uHP.value.copy(localPoint);this.SU.uHit.value=Math.min(1,Math.max(this.SU.uHit.value,.55+strength*.45));}
 // shields popped: flare the shell, flash the suit lights and play the flinch clip
 flare(){this.SU.uFlare.value=1;this.rig.play('flare');}
 setCamo(k){if(Math.abs(k-this.camo)<.01)return;this.camo=k;const op=1-k*.93;for(const m of this.mats){m.transparent=k>0.01;m.opacity=op;m.depthWrite=k<.5;}if(this.gun)this.gun.traverse(o=>{if(o.isMesh){o.material.transparent=k>.01;o.material.opacity=op;}});}
 // f: fighter state
 pose(f,dt,t){const st=this.st,r=this.root,rig=this.rig,J=this.J;r.position.copy(f.pos);this.SU.uT.value=t;if(this.dead){this._dead(dt);return;}
  const ry=f.car?f.car.yaw:f.yaw;r.rotation.set(0,ry,0);const cy=Math.cos(ry),sy=Math.sin(ry);const fwd=-(f.vel.x*sy+f.vel.z*cy),side=f.vel.x*cy-f.vel.z*sy,spd=Math.hypot(f.vel.x,f.vel.z);
  const ground=f.onGround&&!(f.slideT>0);st.air=damp(st.air,f.onGround?0:1,10,dt);st.jet=damp(st.jet,f.jetting?1:0,12,dt);st.slide=damp(st.slide,f.slideT>0?1:0,14,dt);
  st.crouch=damp(st.crouch,f.crouching&&!(f.slideT>0)?1:0,10,dt);st.kick=Math.max(0,st.kick-dt*8);st.run=damp(st.run,ground?cl(spd/6,0,1):0,8,dt);
  // movement direction relative to facing: hips turn toward it (backpedal plays the clip in reverse)
  const back=fwd<-.5;let ang=spd>1?Math.atan2(side,back?-fwd:fwd):0;ang=cl(ang,-1.1,1.1);this.hipYaw=damp(this.hipYaw,-ang*.75*st.run,8,dt);
  const cyc=spd/5.4*clipLen('run');this.runT+=dt*cyc*(back?-1:1);this.crT+=dt*spd/2.2*(back?-1:1);
  const o=rig.out;o.set(ZERO);rig.mix('run',this.runT,st.run*(1-st.crouch));rig.mix('crouch',this.crT,Math.max(st.crouch,st.slide*.8));
  for(const k of['melee','flare']){const L=clipLen(k),tt=rig.clipT[k];if(tt<L){rig.clipT[k]+=dt;rig.mix(k,tt,Math.min(1,Math.min(tt,L-tt)*12));}}
  rig._apply(o);
  // procedural layers
  const a=st.air*(1-st.jet)*(1-st.slide);J.thL.rotation.x+=.85*a;J.knL.rotation.x+=-1.3*a;J.thR.rotation.x+=.2*a;J.knR.rotation.x+=-.6*a;
  J.thL.rotation.x+=-.25*st.jet;J.thR.rotation.x+=-.35*st.jet;J.knL.rotation.x+=-.3*st.jet;J.knR.rotation.x+=-.45*st.jet;J.ftL.rotation.x+=.4*st.jet;J.ftR.rotation.x+=.4*st.jet;
  if(st.slide>.01){const s=st.slide;J.thL.rotation.x=J.thL.rotation.x*(1-s)+1.3*s;J.knL.rotation.x=J.knL.rotation.x*(1-s)-.15*s;J.thR.rotation.x=J.thR.rotation.x*(1-s)-.2*s;J.knR.rotation.x=J.knR.rotation.x*(1-s)-1.9*s;J.spine.rotation.x+=.35*s;J.hips.position.y-=.4*s;}
  J.hips.rotation.y=this.hipYaw;J.spine.rotation.y-=this.hipYaw*.6;J.chest.rotation.y-=this.hipYaw*.4;
  J.chest.rotation.x+=f.pitch*.42-st.kick*.07;J.head.rotation.x+=f.pitch*.3;
  if(f.car){// seated at the wheel: legs forward, hands on the bars, head follows the aim
   const tw=Math.atan2(Math.sin(f.yaw-ry),Math.cos(f.yaw-ry));J.hips.position.y=this.rig.R.off.hips[1];J.hips.rotation.set(0,0,0);J.spine.rotation.set(-.1,0,0);J.chest.rotation.set(f.pitch*.2,tw*.35,0);J.head.rotation.set(f.pitch*.3,tw*.5,0);
   for(const s of['L','R']){const sx=s==='L'?-1:1;J['th'+s].rotation.set(1.5,0,sx*.12);J['kn'+s].rotation.set(-1.3,0,0);J['ft'+s].rotation.set(.3,0,0);J['sh'+s].rotation.set(1.1,0,sx*.25);J['el'+s].rotation.set(.5,0,0);}}
  // hands on the weapon unless a clip owns the arms
  if(this.gun)this.gun.visible=!f.car&&this.vis;
  const own=f.car?1:Math.max(rig.clipT.melee<clipLen('melee')?1:0,rig.clipT.flare<clipLen('flare')*.8?1:0);if(this.gun&&own<1){this.gun.position.z=st.kick*.06;
   J.chest.updateMatrix();const gm=this.gunMount.position;const w=1-own;
   const gr=this.gunMount.rotation;ikArm(J.shR,J.elR,rig.L1,rig.L2,tv.set(0,-.1,.07).applyEuler(gr).add(gm),POLE_R,w);ikArm(J.shL,J.elL,rig.L1,rig.L2,tv2.set(-.01,-.05,-.28).applyEuler(gr).add(gm),POLE_L,w);}
  for(const fl of this.flames){fl.visible=st.jet>.05&&this.vis;fl.scale.set(1,.6+st.jet*(.8+Math.random()*.5),1);}
  rig.mat.userData.U.uFlash.value=this.SU.uFlare.value*.6;
  // shield shell
  const U=this.SU;U.uHit.value=Math.max(0,U.uHit.value-dt*2.2);U.uFlare.value=Math.max(0,U.uFlare.value-dt*1.6);U.uOver.value=f.over>0?.35+Math.min(.4,f.over/250):0;U.uCamo.value=this.camo>0?.9:0;
  U.uCharge.value=f.shield>0&&f.shield<f.shMax-.5&&f.shDelay<=0?f.shield/f.shMax:0;
  this.shell.visible=this.vis&&(U.uHit.value>.01||U.uOver.value>0||U.uCamo.value>0||U.uCharge.value>0||U.uFlare.value>.01);const low=Math.max(st.slide,st.crouch*.6);this.shell.scale.y=SPECIES[this.species].shell[1]*(1-.38*low);this.shell.position.y=this.shellY*(1-.38*low);}
 kill(dir,force){const yaw=this.root.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw);const lx=dir.x*c-dir.z*s,lz=dir.x*s+dir.z*c;// world -> local
  this.dead={t:0,v:new V(lx*force*.35,force>5?3+force*.3:0,lz*force*.35),fwd:lz<-.2?-1:1,spin:force>5?(Math.random()-.5)*4:0};this.shell.visible=false;for(const fl of this.flames)fl.visible=false;if(this.gun)this.gun.visible=false;this.rig.clipT.death=0;}
 revive(){this.dead=null;this.root.rotation.set(0,0,0);this.body.position.set(0,0,0);this.body.rotation.set(0,0,0);this.rig.clipT.melee=this.rig.clipT.flare=9;this.root.visible=true;}
 _dead(dt){const d=this.dead,rig=this.rig;d.t+=dt;const o=rig.out;o.set(ZERO);rig.mix('death',d.t,1);rig._apply(o);const N=o.length;
  d.px=(d.px||0)+d.v.x*dt;d.pz=(d.pz||0)+d.v.z*dt;d.v.x*=Math.exp(-dt*2.5);d.v.z*=Math.exp(-dt*2.5);d.lift=(d.lift||0)+d.v.y*dt;d.v.y-=dt*20;if(d.lift<0){d.lift=0;d.v.y=0;}
  this.body.position.set(d.px,o[N-3]+d.lift,d.pz+o[N-2]*d.fwd);this.body.rotation.x=o[N-1]*d.fwd;this.body.rotation.z+=d.spin*dt*Math.max(0,1-d.t);
  this.root.visible=d.t<3.4;}
}
const tv=new V(),tv2=new V(),POLE_R=new V(.55,-1,.45).normalize(),POLE_L=new V(-.7,-1,.2).normalize();
