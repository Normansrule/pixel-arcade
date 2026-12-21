// STARFALL VANGUARD — characters assembled from the Blender kit (tools/blender/vanguardkit.py -> js/chars3d/vanguard.js):
// rigid parts (pelvis, chest, head, upper arm, forearm, thigh, shin, foot) on joint pivots taken from each kind's rig.
// Vanguard-09 and the marine squad; the Kyrr: Skitters (grunts with gas sacs), Wardens (elites; Blademasters carry the arc
// blade), Ravagers (brutes), Vigils (shield bearers with a wrist-projected hex shield) and Overseer Vash. Energy-shield shell
// with hit ripple and break flare, idle/run/aim/melee poses and a ragdoll-lite death.
import * as THREE from '../vendor/three.module.min.js';
import {V,cl,damp} from './util.js';
import {hexTex} from './tex.js';
import {VK,kitMats,partGroup} from './vkit.js';
const PI=Math.PI;

const SHIELD_FS=`uniform sampler2D uHex;uniform float uHit,uT,uOver,uBreak;uniform vec3 uCol,uHP;varying vec3 vN,vV,vP;varying vec2 vU;
void main(){float f=pow(1.-abs(dot(vN,vV)),2.);float hx=texture2D(uHex,vU*vec2(6.,4.)).r;float d=length(vP-uHP);float ring=smoothstep(.22,0.,abs(d-(1.-uHit)*.9))*uHit;
 float a=(f*.9+hx*.55)*uHit*(.5+.5*smoothstep(1.2,0.,d))+ring*.8*hx+ring*.3;a+=uOver*(f*.8+hx*.25*(.6+.4*sin(uT*4.+vP.y*9.)));
 float bk=uBreak*(f*1.4+hx*.9*step(.5,fract(vU.y*8.+uT*3.)));gl_FragColor=vec4(uCol*(a+bk),1.);}`;
// the Vigil's hand shield: a curved hex plane that flickers when struck
const GUARD_FS=`uniform sampler2D uHex;uniform float uHit,uT,uA;uniform vec3 uCol;varying vec2 vU;varying vec3 vN,vV;
void main(){vec2 c=vU-.5;float r=length(c)*2.;if(r>1.)discard;float hx=texture2D(uHex,vU*vec2(3.,3.)).r;float rim=smoothstep(.75,1.,r);float f=pow(1.-abs(dot(vN,vV)),1.5);
 float a=(.18+hx*.35+rim*.9+f*.3+uHit*(.8+hx))*uA*(.85+.15*sin(uT*9.+r*6.));gl_FragColor=vec4(uCol*a,1.);}`;

// palettes: [armour, dark suit, metal, glow, skin/hide, visor]
export const LOOK={
 vanguard:{kit:'vanguard',pal:[0x4a6a3a,0x1d201c,0x8a9086,0xffb040,0x302a26,0xffa030],glow:0xffb040,visorE:0x3a1800,scale:1.02,shield:[.9,.75,.25],rough:.38,metal:.55},
 marine:{kit:'marine',pal:[0x5c6844,0x3e3c30,0x7a7e78,0x9fd8ff,0xc89070,0x203038],glow:0x9fd8ff,scale:.98,rough:.55,metal:.3},
 skitter:{kit:'skitter',pal:[0xc8742a,0x2a201c,0x6a6a70,0x40ffd0,0x6a5a7a,0x40ffd0],glow:0x40ffd0,scale:.7,rough:.3,metal:.6},
 warden:{kit:'warden',pal:[0x4a2a8a,0x1e1828,0x8a7aa8,0xffc040,0x5a4a68,0xe8dcc0],glow:0xffc040,scale:1.16,shield:[.6,.45,1.7],rough:.2,metal:.8},
 wardenR:{kit:'warden',pal:[0x9a2236,0x261216,0xa08a90,0xffd060,0x5a3a48,0xe8dcc0],glow:0xffd060,scale:1.18,shield:[1.6,.5,.4],rough:.2,metal:.8},
 blade:{kit:'warden',pal:[0x1e2228,0x0e1014,0xb8c0cc,0x70d0ff,0x4a4a60,0xe8dcc0],glow:0x70d0ff,scale:1.2,shield:[.4,1.1,1.8],rough:.16,metal:.9},
 ravager:{kit:'ravager',pal:[0x6a4a30,0x261a16,0x8a7a6a,0xff40c0,0x4a3a40,0xe0d0b0],glow:0xff40c0,scale:1.42,rough:.32,metal:.55},
 vigil:{kit:"vigil",pal:[0x3a6a5a,0x16201c,0x8aa0a0,0xff9040,0x7a6a50,0xff9040],glow:0xff9040,scale:1.06,shield:[1.4,.8,.3],guard:[1.6,.7,.2],rough:.3,metal:.6},
 overseer:{kit:'overseer',pal:[0x2a2230,0x120e16,0xc0a060,0xffc030,0x4a3a40,0xf0e0c0],glow:0xffc030,scale:1.75,shield:[1.6,1.1,.3],rough:.18,metal:.85}};
const MSKIN=[0xc89070,0x8a5a3c,0xe0b090,0x6a4430,0xb07850];let mskinI=0;
let HEX=null;const hex=()=>HEX||(HEX=hexTex());
const MATS={};

export class Actor3D{
 constructor(kind){const L=LOOK[kind]||LOOK.marine;this.kind=kind;const KD=VK.chars[L.kit],R=this.rig=KD.rig,P=KD.parts,LP=R.limbs?VK.chars[R.limbs].parts:P;
  let pal=L.pal;if(kind==='marine'){pal=pal.slice();pal[4]=MSKIN[mskinI++%MSKIN.length];}
  const mk=pal.join();const M=this.M=MATS[mk]||(MATS[mk]=kitMats({rough:L.rough,metal:L.metal,glow:L.glow,visorE:L.visorE}));
  const part=(name,parent,x=0,y=0,z=0,src=P)=>{const g=partGroup(src[name],pal,M);g.position.set(x,y,z);parent.add(g);return g;};
  const root=this.root=new THREE.Group();const body=this.body=new THREE.Group();root.add(body);body.scale.setScalar(L.scale);this.scale=L.scale;
  this.hipY=R.hipY;const hips=this.hips=part('pelvis',body,0,R.hipY,0);this.lean=R.lean;
  const leg=sx=>{const th=part('thigh',hips,sx*R.hipX,R.hipD,0,LP);if(sx<0)th.children.forEach(m=>{m.scale.x=-1;});const kn=part('shin',th,0,-R.thigh,0,LP);const ft=part('foot',kn,0,-R.shin,0,LP);
   if(sx<0)for(const g of[kn,ft])g.children.forEach(m=>{m.scale.x=-1;});return{th,kn,ft};};
  this.legL=leg(-1);this.legR=leg(1);
  const spine=this.spine=new THREE.Group();spine.position.y=R.spine;hips.add(spine);
  const chest=this.chest=part('chest',spine,0,R.chest,0);this.pack=chest;
  const head=this.head=part('head',chest,0,R.neck,kind==='skitter'?-.06:0);
  const arm=sx=>{const sh=part('uarm',chest,sx*R.sh[0],R.sh[1],R.sh[2],LP);const el=part('farm',sh,0,-R.ua,0,LP);if(sx<0)for(const g of[sh,el])g.children.forEach(m=>{m.scale.x=-1;});return{sh,el};};
  this.armR=arm(1);this.armL=arm(-1);
  // mirrored meshes need their winding flipped back: three handles negative scale on the object, so nothing else to do
  this.gunMount=new THREE.Group();this.gunMount.position.set(.1,-.02,-.3);chest.add(this.gunMount);
  if(kind==='blade'){this.sword=partGroup(VK.props.blade,pal,M,false);this.sword.position.set(0,-.31,-.04);this.sword.rotation.x=-PI/2+.25;this.armR.el.add(this.sword);}
  if(L.guard){this.GU={uHex:{value:hex()},uHit:{value:0},uT:{value:0},uA:{value:1},uCol:{value:new THREE.Color(...L.guard)}};
   const g=new THREE.SphereGeometry(.62,20,12,-PI/2-.8,1.6,PI/2-.8,1.6);// a curved cap centred in front (-z)
   this.guard=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.GU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vU.x=(vU.x-.5)*1.+.5;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',fragmentShader:GUARD_FS}));
   // remap uv over the cap so the hex pattern and the round rim centre on it
   const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),uv.getY(i));this.guard.position.set(-.1,-.02,.02);this.guardPivot=new THREE.Group();this.guardPivot.add(this.guard);chest.add(this.guardPivot);}
  // shield shell (vanguard + wardens + vigils + overseer)
  const bulk=kind==='ravager'||kind==='overseer'?1.35:kind==='skitter'?1.15:1;const sc=L.shield||[.4,.8,1.6];
  this.SU={uHex:{value:hex()},uHit:{value:0},uT:{value:0},uOver:{value:0},uBreak:{value:0},uCol:{value:new THREE.Color(...sc)},uHP:{value:new V()}};
  this.shell=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.ShaderMaterial({uniforms:this.SU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:'varying vec3 vN,vV,vP;varying vec2 vU;void main(){vU=uv;vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',fragmentShader:SHIELD_FS}));
  this.shell.scale.set(.5*bulk,1.02,.45*bulk);this.shell.position.y=.95;this.shell.visible=false;body.add(this.shell);
  this.ph=0;this.st={air:0,kick:0,crouch:0};this.dead=null;this.vis=true;this.mats=[M.body,M.glow,M.visor];}
 setGun(mesh){if(this.gun)this.gunMount.remove(this.gun);this.gun=mesh;if(mesh){this.gunMount.add(mesh);mesh.traverse(o=>{if(o.isMesh)o.castShadow=true;});}}
 hit(localPoint,strength=1){this.SU.uHP.value.copy(localPoint);this.SU.uHit.value=Math.min(1,Math.max(this.SU.uHit.value,.55+strength*.45));}
 shieldBreak(){this.SU.uBreak.value=1;}
 guardHit(k=1){if(this.GU)this.GU.uHit.value=Math.min(1.5,this.GU.uHit.value+.6*k);}
 pose(f,dt,t){const st=this.st,r=this.root;r.position.copy(f.pos);if(this.dead){this._dead(dt);return;}
  if(this.GU){this.GU.uT.value=t;this.GU.uHit.value=Math.max(0,this.GU.uHit.value-dt*3);const on=f.guardHp>0;this.GU.uA.value=damp(this.GU.uA.value,on?1:0,on?4:12,dt);this.guard.visible=this.GU.uA.value>.02;}
  if(f.seat){this._seat(f,dt,t);return;}
  r.rotation.set(0,f.yaw,0);const cy=Math.cos(f.yaw),sy=Math.sin(f.yaw);const fwd=-(f.vel.x*sy+f.vel.z*cy),side=f.vel.x*cy-f.vel.z*sy,spd=Math.hypot(f.vel.x,f.vel.z);
  st.air=damp(st.air,f.onGround?0:1,10,dt);st.kick=Math.max(0,st.kick-dt*8);st.crouch=damp(st.crouch,f.crouch?1:0,10,dt);
  const run=f.onGround?cl(spd/6.5,0,1.5):0;this.ph+=dt*spd*1.35/this.scale*(f.onGround?1:0);const p=this.ph,sw=Math.sin(p),A=.75*run;const dirF=spd>.3?fwd/spd:1,dirS=spd>.3?side/spd:0;
  const L=this.legL,R=this.legR;const leg=(g,s)=>{const ss=s*sw;g.th.rotation.x=ss*A*dirF*.9+st.crouch*1.1;g.th.rotation.z=-ss*A*dirS*.45;g.kn.rotation.x=-(Math.max(0,Math.sin(p+(s>0?0:PI)+.9))*A*1.25+.05+st.crouch*1.7);};
  leg(L,1);leg(R,-1);const a=st.air;L.th.rotation.x+=.7*a;L.kn.rotation.x-=1.1*a;R.th.rotation.x-=.15*a;R.kn.rotation.x-=.5*a;for(const g of[L,R])g.ft.rotation.x=-(g.th.rotation.x+g.kn.rotation.x)*.85;
  // breathing idle
  const br=Math.sin(t*2.1+this.ph*.0)*.012*(1-Math.min(1,run));
  this.hips.position.y=this.hipY-Math.abs(Math.cos(p))*.05*run-st.crouch*.3;
  const lean=this.lean+(f.flee?.3:0);this.spine.rotation.set(lean+.08*run+f.pitch*.35+st.crouch*.25+br,sw*.1*run,-dirS*.06*run);this.chest.rotation.set(f.pitch*.4-st.kick*.08,0,0);this.head.rotation.set(f.pitch*.25-lean*.8,0,0);
  if(f.flee){this.armR.sh.rotation.set(-2.6+Math.sin(t*14)*.4,0,.3);this.armL.sh.rotation.set(-2.6+Math.cos(t*14)*.4,0,-.3);this.armR.el.rotation.set(-.4,0,0);this.armL.el.rotation.set(-.4,0,0);}
  else if(this.sword){// blademaster: blade held low and forward, left arm out for balance
   this.armR.sh.rotation.set(-.5+Math.sin(p)*.25*run,0,.35);this.armR.el.rotation.set(-.9,0,0);this.armL.sh.rotation.set(.3-Math.sin(p)*.35*run,0,-.35);this.armL.el.rotation.set(-.5,0,0);}
  else if(this.guard){// shield bearer: left arm braced forward behind the hex shield
   this.armR.sh.rotation.set(-1.05-st.kick*.15,0,.25);this.armR.el.rotation.set(-.9,0,0);this.armL.sh.rotation.set(-1.35,0,-.25);this.armL.el.rotation.set(-.9,0,.6);}
  else{this.armR.sh.rotation.set(-1.05-st.kick*.15,0,.25);this.armR.el.rotation.set(-.9,0,0);this.armL.sh.rotation.set(-1.25,0,-.55);this.armL.el.rotation.set(-.55,0,.15);}
  if(f.meleeT>0){const k=Math.sin(Math.min(1,f.meleeT/.4)*PI);if(this.sword){this.armR.sh.rotation.set(-2.2+k*2.4,0,.6-k*.9);this.chest.rotation.y=k*.8-.4;}else{this.armR.sh.rotation.x-=k*1.2;this.armL.sh.rotation.x-=k*.9;this.chest.rotation.y=-k*.5;}}
  if(f.lunge&&this.sword){this.armR.sh.rotation.set(-2.3,0,.7);this.spine.rotation.x+=.35;}
  if(this.gun){this.gun.position.z=st.kick*.06;this.gun.visible=!f.flee;}
  const U=this.SU;U.uT.value=t;U.uHit.value=Math.max(0,U.uHit.value-dt*2.2);U.uBreak.value=Math.max(0,U.uBreak.value-dt*1.6);U.uOver.value=f.over>0?.4:0;this.shell.visible=this.vis&&(U.uHit.value>.01||U.uOver.value>0||U.uBreak.value>.01);}
 _seat(f,dt,t){const r=this.root;r.rotation.set(0,f.seatYaw??f.yaw,0);this.hips.position.y=this.hipY*.56;for(const g of[this.legL,this.legR]){g.th.rotation.set(1.4,0,0);g.kn.rotation.set(-1.3,0,0);g.ft.rotation.set(0,0,0);}
  this.spine.rotation.set(0,0,0);this.chest.rotation.set(f.pitch*.3,0,0);this.armR.sh.rotation.set(-1.2,0,.2);this.armL.sh.rotation.set(-1.2,0,-.2);this.armR.el.rotation.set(-.5,0,0);this.armL.el.rotation.set(-.5,0,0);if(this.gun)this.gun.visible=!f.seatHideGun;this.shell.visible=false;}
 kill(dir,force){this.dead={t:0,v:new V(dir.x*force,3.5+force*.25,dir.z*force),ax:new V(dir.z,0,-dir.x).normalize(),ang:0,av:2.5+force*.25};this.shell.visible=false;if(this.guard)this.guard.visible=false;}
 revive(){this.dead=null;this.root.visible=true;this.root.rotation.set(0,0,0);this.body.position.set(0,0,0);this.body.rotation.set(0,0,0);}
 _dead(dt){const d=this.dead;d.t+=dt;d.ang=Math.min(PI/2,d.ang+d.av*dt);d.av+=dt*6;this.body.position.addScaledVector(d.v,dt);d.v.multiplyScalar(Math.exp(-dt*3));d.v.y-=dt*18;
  if(this.body.position.y<0){this.body.position.y=0;d.v.y=0;}this.body.quaternion.setFromAxisAngle(d.ax,d.ang);
  this.legL.kn.rotation.x=damp(this.legL.kn.rotation.x,-.6,4,dt);this.legR.kn.rotation.x=damp(this.legR.kn.rotation.x,-.2,4,dt);this.armR.sh.rotation.x=damp(this.armR.sh.rotation.x,-2.6,3,dt);this.armL.sh.rotation.x=damp(this.armL.sh.rotation.x,.4,3,dt);this.hips.position.y=damp(this.hips.position.y,this.hipY*.76,3,dt);
  this.root.visible=d.t<6;}
}
