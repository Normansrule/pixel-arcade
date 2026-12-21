// ORBIT LAB — the crew and the detailed rocket hardware from tools/blender/spacekit.py (js/chars3d/space.js).
//  geo(o)            decode a packed mesh (quantised positions, normals, baked AO, masks, blend shapes) → BufferGeometry
//  Astronaut         rigid-part spacesuit with a sculpted head that has blend-shape expressions, blinking eyelids and
//                    eyes that look around; poses: seat, stand, wave, cheer, float, flag
//  CrewCam           a small capsule-interior scene rendered into a corner of the main canvas: three faces reacting live
//  Mood              per-astronaut personality: turns flight telemetry + events into expressions and radio captions
import * as THREE from '../vendor/three.module.min.js';
import {SPACE} from '../js/chars3d/space.js';
const V=THREE.Vector3,cl=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a=1)=>Math.random()*a,lerp=(a,b,k)=>a+(b-a)*k;
const bin=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;};

/* ---------- decoding ---------- */
const G={};
export function geo(o,key){if(key&&G[key])return G[key];const n=o.n,lo=o.lo,hi=o.hi;const q=new Int16Array(bin(o.p)),N=new Int8Array(bin(o.N)),A=new Uint8Array(bin(o.a)),I=new Uint16Array(bin(o.i));
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){pos[i*3+k]=lo[k]+(q[i*3+k]+32768)/65535*(hi[k]-lo[k]);nor[i*3+k]=N[i*3+k]/127;}const a=.32+.68*Math.pow(A[i]/255,.85);col[i*3]=col[i*3+1]=col[i*3+2]=a;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(new THREE.BufferAttribute(I,1));
 for(const m of['g','m','b']){if(!o[m])continue;const u=new Uint8Array(bin(o[m])),f=new Float32Array(n);for(let i=0;i<n;i++)f[i]=u[i]/255;g.setAttribute('mask_'+m,new THREE.BufferAttribute(f,1));}
 if(o.mt){const list=[],names=[];for(const[k,m]of Object.entries(o.mt)){const d=new Int8Array(bin(m.d)),f=new Float32Array(n*3);for(let i=0;i<n*3;i++)f[i]=d[i]*m.s;list.push(new THREE.BufferAttribute(f,3));names.push(k);}
  g.morphAttributes.position=list;g.morphTargetsRelative=true;g.userData.morphs=names;}
 g.computeBoundingSphere();if(key)G[key]=g;return g;}
export const part=k=>geo(SPACE.rocket[k],'r_'+k);
export const META=SPACE.meta;

/* ---------- shared materials ---------- */
const S=THREE.MeshStandardMaterial;
const M={suit:new S({color:0xeeeae2,roughness:.82,metalness:0,vertexColors:true}),hard:new S({color:0x8c9096,roughness:.35,metalness:.75,vertexColors:true}),
 pack:new S({color:0xdcdad4,roughness:.6,metalness:.05,vertexColors:true}),shell:new S({color:0xf2f2f0,roughness:.3,metalness:.1,vertexColors:true}),
 eyeLid:null,
 glass:new THREE.MeshPhysicalMaterial({color:0xd8e6f0,roughness:.04,metalness:0,transparent:true,opacity:.16,depthWrite:false,clearcoat:1,clearcoatRoughness:.03,side:THREE.FrontSide,envMapIntensity:2.2}),
 gold:new S({color:0xd9a441,roughness:.12,metalness:1,transparent:true,opacity:.92}),lamp:new THREE.MeshBasicMaterial({color:new THREE.Color(5,4.6,3.6)})};
export const CREW=[
 {id:'vega',name:'CMDR. ADA VEGA',role:'COMMANDER',skin:0x8d5a3b,cap:0x2b2f3a,accent:0xff4d00,iris:'#3b2a1d',brow:0x1c1410,calm:.85,thrill:.35,nerve:.15},
 {id:'juno',name:'RIO JUNO',role:'PILOT',skin:0xe0b394,cap:0x3a5fa8,accent:0x5fb4ff,iris:'#3f7a4a',brow:0x6b3a1e,calm:.4,thrill:1,nerve:.2},
 {id:'oskar',name:'OSKAR LUND',role:'ENGINEER',skin:0xf0c9a8,cap:0x5b4a2a,accent:0xffd166,iris:'#4a6fa8',brow:0xb08a4a,calm:.2,thrill:.2,nerve:.95}];
function eyeTex(iris){const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');x.fillStyle='#f1ece6';x.fillRect(0,0,128,64);
 const g=x.createRadialGradient(32,32,0,32,32,14);g.addColorStop(0,'#000');g.addColorStop(.32,'#050505');g.addColorStop(.38,iris);g.addColorStop(.85,iris);g.addColorStop(1,'#1a1410');x.fillStyle=g;x.beginPath();x.ellipse(32,32,9.5,19,0,0,Math.PI*2);x.fill();
 x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.ellipse(29,26,1.8,3.2,0,0,Math.PI*2);x.fill();
 const r=x.createLinearGradient(0,0,0,64);r.addColorStop(0,'rgba(190,120,110,.35)');r.addColorStop(.3,'rgba(0,0,0,0)');r.addColorStop(.7,'rgba(0,0,0,0)');r.addColorStop(1,'rgba(190,120,110,.35)');x.fillStyle=r;x.fillRect(0,0,128,64);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
// skin: AO + lips + blush tint, and the lip gap darkens as the mouth opens
function skinMat(c){const m=new S({color:c.skin,roughness:.55,metalness:0,vertexColors:true});const U={uOpen:{value:0}};m.userData.U=U;
 m.onBeforeCompile=sh=>{sh.uniforms.uOpen=U.uOpen;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float mask_g,mask_m,mask_b;varying float vG,vM,vB;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=mask_g;vM=mask_m;vB=mask_b;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uOpen;varying float vG,vM,vB;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),vec3(.78,.5,.48),clamp(vM*1.4,0.,1.)*.55);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,.86,.84),vB*.5);diffuseColor.rgb*=1.-clamp(vG*2.2,0.,1.)*clamp(uOpen*1.6,0.,1.)*.88;');};
 m.customProgramCacheKey=()=>'orbitskin';return m;}
const mesh=(g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;return o;};

/* ---------- astronaut ---------- */
const HEAD_S=.112;
export class Astronaut{
 constructor(ci,o={}){const c=typeof ci==='number'?CREW[ci]:ci;this.c=c;const g=this.g=new THREE.Group();this.o=o;
  const su=SPACE.suit,cr=SPACE.crew[c.id],meta=SPACE.meta.crew[c.id];const acc=new S({color:c.accent,roughness:.6,metalness:.1});
  const J=this.J={};const grp=(name,parent,x,y,z)=>{const j=new THREE.Group();j.position.set(x,y,z);parent.add(j);J[name]=j;return j;};
  const hips=grp('hips',g,0,1.04,0),spine=grp('spine',hips,0,0,0);
  spine.add(mesh(geo(su.torso,'s_torso'),M.suit),mesh(geo(su.hard,'s_hard'),M.hard),mesh(geo(su.pack,'s_pack'),M.pack));
  const band=new THREE.Mesh(new THREE.TorusGeometry(.2,.012,6,32),acc);band.rotation.x=Math.PI/2;band.scale.set(1,.73,1);band.position.y=.34;spine.add(band);
  // head inside the helmet
  const neck=grp('neck',spine,0,.66,0),head=grp('head',neck,0,.13,0);const hs=new THREE.Group();hs.scale.setScalar(HEAD_S);head.add(hs);
  this.skin=skinMat(c);const hm=this.headMesh=mesh(geo(cr.head,'h_'+c.id),this.skin);hs.add(hm);
  const bm=this.browMesh=mesh(geo(cr.brows,'b_'+c.id),new S({color:c.brow,roughness:.9}));hs.add(bm);
  hs.add(mesh(geo(cr.cap,'c_'+c.id),new S({color:c.cap,roughness:.85,vertexColors:true})));
  const mic=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.55,6),M.hard);mic.position.set(.62,-.55,.45);mic.rotation.set(.9,0,.5);hs.add(mic);
  const eyeM=new S({map:eyeTex(c.iris),roughness:.15}),lidM=new S({color:c.skin,roughness:.6});this.eyes=[];this.lids=[];
  for(const k of['eyeL','eyeR']){const e=meta[k];const eg=new THREE.Group();eg.position.set(e[0],e[1]+.005,e[2]-.04);hs.add(eg);
   const ball=new THREE.Mesh(new THREE.SphereGeometry(.115,20,14),eyeM);const look=new THREE.Group();look.add(ball);eg.add(look);this.eyes.push(look);
   const lid=new THREE.Mesh(new THREE.SphereGeometry(.124,18,8,0,Math.PI*2,0,Math.PI/2),lidM);const lp=new THREE.Group();lp.add(lid);eg.add(lp);
   const low=new THREE.Mesh(new THREE.SphereGeometry(.121,18,6,0,Math.PI*2,Math.PI*.62,Math.PI*.38),lidM);eg.add(low);this.lids.push(lp);}
  // helmet (fixed to the neck ring) with a clear bubble visor and an optional gold sun visor
  const hel=grp('helmet',spine,0,.79,0);hel.add(mesh(geo(su.helmet,'s_helmet'),M.shell));
  const bub=new THREE.Mesh(new THREE.SphereGeometry(.188,36,24,0,Math.PI*2,0,Math.PI*.78),M.glass);bub.renderOrder=3;hel.add(bub);this.visor=bub;
  const sun=new THREE.Mesh(new THREE.SphereGeometry(.193,28,14,Math.PI*.1,Math.PI*.8,Math.PI*.18,Math.PI*.3),M.gold);sun.rotation.y=Math.PI;sun.visible=false;hel.add(sun);this.sunVisor=sun;
  for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.CircleGeometry(.016,10),M.lamp);l.position.set(s*.19,.03,.081);hel.add(l);}
  this.lampOn=true;
  // arms and legs
  for(const s of[-1,1]){const n=s<0?'R':'L';
   const sh=grp('sh'+n,spine,s*.255,.53,0);sh.add(mesh(geo(su.upper,'s_upper'),M.suit));const el=grp('el'+n,sh,0,-.29,0);el.add(mesh(geo(su.fore,'s_fore'),M.suit));
   const ab=new THREE.Mesh(new THREE.TorusGeometry(.062,.01,6,20),acc);ab.rotation.x=Math.PI/2;ab.position.y=-.12;sh.add(ab);
   const wr=grp('wr'+n,el,0,-.26,0);const gl=mesh(geo(su.glove,'s_glove'),M.hard.clone());gl.material.color.set(0xd8d4cc);gl.material.metalness=.1;gl.material.roughness=.7;if(s<0)gl.scale.x=-1;wr.add(gl);
   const hp=grp('hp'+n,hips,s*.1,-.08,0);hp.add(mesh(geo(su.thigh,'s_thigh'),M.suit));const kn=grp('kn'+n,hp,0,-.42,0);kn.add(mesh(geo(su.shin,'s_shin'),M.suit));
   const an=grp('an'+n,kn,0,-.4,0);an.add(mesh(geo(su.boot,'s_boot'),M.pack));}
  this.ex={smile:0,open:0,frown:0,browUp:0,knit:0};this.tgt={...this.ex};this.lid=-.5;this.lidT=-.5;this.blinkT=1+rnd(3);this.look=[0,0];this.lookT=[0,0];this.lookTimer=0;this.t=rnd(10);this.pose='stand';this.poseK={};
  this.setPose('stand',1);}
 // expression targets: {smile,open,frown,browUp,knit,wide(0..1),squint(0..1)}
 express(e){Object.assign(this.tgt,{smile:0,open:0,frown:0,browUp:0,knit:0},e);this.wide=e.wide||0;this.squint=e.squint||0;}
 lookAt(x,y){this.lookT=[x,y];this.lookTimer=2;}
 static POSES={
  stand:{hpL:[0,0,.04],hpR:[0,0,-.04],shL:[0,0,.18],shR:[0,0,-.18],elL:[-.25,0,0],elR:[-.25,0,0]},
  seat:{hpL:[-1.45,0,.08],hpR:[-1.45,0,-.08],knL:[1.5,0,0],knR:[1.5,0,0],anL:[-.1,0,0],anR:[-.1,0,0],shL:[-.35,0,.22],shR:[-.35,0,-.22],elL:[-1.2,0,0],elR:[-1.2,0,0],spine:[.08,0,0]},
  wave:{hpL:[0,0,.06],hpR:[0,0,-.06],shL:[0,0,.2],shR:[0,0,-2.6],elL:[-.2,0,0],elR:[-.6,0,0],spine:[0,0,.04]},
  cheer:{hpL:[0,0,.1],hpR:[0,0,-.1],shL:[0,0,2.7],shR:[0,0,-2.7],elL:[-.35,0,0],elR:[-.35,0,0]},
  float:{hpL:[-.35,0,.15],hpR:[-.1,0,-.2],knL:[.6,0,0],knR:[.3,0,0],shL:[-.4,0,.7],shR:[.3,0,-.9],elL:[-.7,0,0],elR:[-.5,0,0],spine:[.15,0,0]},
  flag:{hpL:[-.1,0,.05],hpR:[.15,0,-.05],knL:[.15,0,0],shL:[0,0,.2],shR:[-.6,0,-.55],elL:[-.3,0,0],elR:[-.9,0,0]},
  sit:{hpL:[-1.5,0,.25],hpR:[-1.5,0,-.25],knL:[1.25,0,0],knR:[1.35,0,0],shL:[-.2,0,.25],shR:[0,0,-2.5],elL:[-.6,0,0],elR:[-.5,0,0],spine:[-.05,0,0]}};
 setPose(p,k=0){this.pose=p;if(k>=1)this._applyPose(1);}
 _applyPose(k){const P=Astronaut.POSES[this.pose]||{};for(const n in this.J){if(['hips','head','helmet','neck'].includes(n))continue;const r=P[n]||[0,0,0];const j=this.J[n];j.rotation.x=lerp(j.rotation.x,r[0],k);j.rotation.y=lerp(j.rotation.y,r[1],k);j.rotation.z=lerp(j.rotation.z,r[2],k);}}
 update(dt,o={}){this.t+=dt;const k=1-Math.exp(-dt*7);
  for(const n in this.ex)this.ex[n]=lerp(this.ex[n],this.tgt[n]+(n==='open'&&o.talk?Math.max(0,Math.sin(this.t*17)*.35+Math.sin(this.t*7.3)*.2):0),k);
  const hm=this.headMesh,names=hm.geometry.userData.morphs||[];if(!hm.morphTargetInfluences)hm.updateMorphTargets();const bm=this.browMesh;if(!bm.morphTargetInfluences)bm.updateMorphTargets();
  names.forEach((nm,i)=>{const v=cl(this.ex[nm]||0,-.3,1.2);hm.morphTargetInfluences[i]=v;bm.morphTargetInfluences[i]=v;});this.skin.userData.U.uOpen.value=this.ex.open;
  // eyelids: open/wide/squint + blinking
  this.blinkT-=dt;let lt=-.55-(this.wide||0)*.5+(this.squint||0)*.65;if(this.blinkT<0){lt=1.45;if(this.blinkT<-.13)this.blinkT=1.5+rnd(3.5);}this.lid=lerp(this.lid,lt,1-Math.exp(-dt*(this.blinkT<0?40:14)));
  for(const l of this.lids)l.rotation.x=this.lid;
  this.lookTimer-=dt;if(this.lookTimer<0){this.lookT=[rnd(.7)-.35,rnd(.3)-.12];this.lookTimer=1+rnd(2.5);}this.look[0]=lerp(this.look[0],this.lookT[0],1-Math.exp(-dt*12));this.look[1]=lerp(this.look[1],this.lookT[1],1-Math.exp(-dt*12));
  for(const e of this.eyes){e.rotation.y=this.look[0];e.rotation.x=-this.look[1];}
  const hd=this.J.head;hd.rotation.y=lerp(hd.rotation.y,this.look[0]*.5+(o.headY||0),k*.5);hd.rotation.x=lerp(hd.rotation.x,(o.headX||0)-this.look[1]*.3,k*.5);hd.rotation.z=lerp(hd.rotation.z,o.headZ||0,k*.5);
  this._applyPose(1-Math.exp(-dt*4));
  if(this.pose==='wave'){this.J.elR.rotation.x=-.6+Math.sin(this.t*7)*.35;this.J.shR.rotation.x=Math.sin(this.t*7)*.15;}
  if(this.pose==='cheer'){const b=Math.abs(Math.sin(this.t*5));this.J.shL.rotation.z=2.5+b*.3;this.J.shR.rotation.z=-2.5-b*.3;}
  if(this.pose==='float'){this.J.hips.rotation.z=Math.sin(this.t*.6)*.15;this.J.hips.rotation.x=Math.sin(this.t*.45)*.12;this.J.shL.rotation.z=.7+Math.sin(this.t*.8)*.2;this.J.knL.rotation.x=.6+Math.sin(this.t*.7)*.2;}}}

/* ---------- personalities: telemetry + events → expressions and radio lines ---------- */
const LINES={
 ignite:[['Engines lit. Here we go.','Ignition! Hold on to something!','Oh. Oh, that is LOUD.']],
 liftoff:[['Clear of the tower.','WE HAVE LIFT-OFF! Yeeehaw!','We are... actually... going up.']],
 maxq:[['Max-Q. Steady.','Feel that rattle? Love it!','Is it meant to shake like this?!']],
 sep:[['Staging confirmed.','Bye-bye, booster!','Something just fell off. On purpose, right?']],
 space:[['Edge of space. Beautiful.','Look at that curve!','The sky... is black. Huh.']],
 orbit:[['We are in orbit. Good work.','We\'re FLOATING! Woo!','My pen is floating. My lunch is floating.']],
 reentry:[['Heat shield first. Hold attitude.','We\'re a shooting star!','Is it... very warm in here?']],
 chute:[['Good chute.','Canopy! Nice and slow.','Oh thank goodness.']],
 splash:[['Splashdown. Welcome home.','Best. Flight. Ever.','Solid ground! Well. Water.']],
 land:[['Contact. We\'re down.','Touchdown!','We landed. We actually landed.']],
 lune:[['LUNE ahead. Steady hands.','Look at those craters!','So many craters. So many.']],
 eva:[['Tether secure.','Wheee! Space walk!','Don\'t let go. Don\'t let go.']],
 warn:[['Check your speed.','Uh, a bit quick?','We\'re going to crash. We\'re going to crash!']],
 crash:[['Brace!','Whoa whoa whoa!','AAAAAH!']],
 node:[['Burn complete.','Nailed the burn!','Did we... do the math right?']],
 contract:[['Contract fulfilled.','Ka-ching!','The accountants will be pleased.']]};
export class Mood{constructor(crew){this.crew=crew;this.say=null;this.sayT=0;this.ev=null;this.evT=0;this.flags={};this.cool=0;}
 // event reactions: who speaks is picked by personality, everyone's face reacts
 event(type){const L=LINES[type];if(!L)return;const who=type==='warn'||type==='crash'?2:type==='ignite'||type==='orbit'||type==='lune'?(Math.random()<.5?1:2):Math.floor(Math.random()*3);
  if(this.cool>0&&!['crash','warn','splash','land','orbit','contract'].includes(type))return;
  this.say={who,text:L[0][who]};this.sayT=3.6;this.ev=type;this.evT=2.4;this.cool=2.2;}
 once(type){if(this.flags[type])return;this.flags[type]=1;this.event(type);}
 // s: {g, shake, heat, micro(0..1), alt, danger(0..1), dark}
 update(dt,s){this.sayT-=dt;this.evT-=dt;this.cool-=dt;if(this.sayT<0)this.say=null;
  this.crew.forEach((a,i)=>{const c=a.c,g=s.g||1,stress=cl((g-1.3)/3,0,1),shake=cl(s.shake||0,0,1),heat=cl(s.heat||0,0,1),dang=cl(s.danger||0,0,1);
   let e={smile:.12*c.thrill,open:0,frown:0,browUp:0,knit:0,wide:0,squint:0};
   // g-load: grimace (pilot grins instead), the engineer goes wide-eyed
   e.knit+=stress*(.8-c.thrill*.4);e.squint+=stress*.6;e.open+=stress*.25*(1-c.calm);e.smile+=stress*(c.thrill-.5)*.9;e.frown+=stress*c.nerve*.6;
   e.wide+=(shake*.6+heat*.6+dang)*c.nerve;e.browUp+=(shake*.4+heat*.5+dang*.8)*c.nerve;e.open+=dang*c.nerve*.8+heat*c.nerve*.3;e.smile+=heat*c.thrill*.5;
   if(s.micro>.5){e.smile+=.35+c.thrill*.4;e.browUp+=.25;}
   if(this.evT>0){const k=Math.min(1,this.evT);const ev=this.ev;
    if(['splash','land','orbit','contract','chute','node','space','lune'].includes(ev)){e.smile+=k*(.6+c.thrill*.4);e.open+=k*(c.thrill*.5);e.browUp+=k*.3;e.frown=0;e.knit*=.3;}
    if(['crash','warn'].includes(ev)){e.wide+=k;e.open+=k*.8;e.browUp+=k*.8;e.smile=0;e.frown+=k*.5;}
    if(['sep','ignite','liftoff','maxq'].includes(ev)){e.wide+=k*(.3+c.nerve*.6);e.open+=k*(.25+c.thrill*.35);e.smile+=k*c.thrill*.6;}}
   a.express(e);a.talk=this.say&&this.say.who===i;});}}

/* ---------- crew cam: capsule interior with the three crew ---------- */
export class CrewCam{
 constructor(){const sc=this.scene=new THREE.Scene();sc.background=new THREE.Color(0x05070a);
  this.cam=new THREE.PerspectiveCamera(30,1.8,.05,20);this.cam.position.set(0,2.17,1.5);this.cam.lookAt(0,2.07,0);this.base=this.cam.position.clone();
  // cabin shell + seats + panels
  const wall=new S({color:0x3a3f48,roughness:.8,metalness:.2,side:THREE.BackSide});const shell=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.45,3,32,1,true),wall);shell.position.y=1.4;sc.add(shell);
  const pad=new S({color:0x22262e,roughness:.9});for(const x of[-.52,0,.52]){const seat=new THREE.Mesh(new THREE.BoxGeometry(.56,1.0,.1),pad);seat.position.set(x,1.75,-.7);seat.rotation.x=-.12;sc.add(seat);const hr=new THREE.Mesh(new THREE.BoxGeometry(.4,.3,.1),pad);hr.position.set(x,2.38,-.62);sc.add(hr);}
  const panel=new S({color:0x262a31,roughness:.6,metalness:.3});for(let i=0;i<14;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.18+rnd(.3),.1+rnd(.2),.06),panel);const a=-1.2+i/13*2.4;b.position.set(Math.sin(a)*1.15,2.1+rnd(.6),-Math.cos(a)*1.0);b.lookAt(0,2.2,0);sc.add(b);}
  this.screens=[];for(let i=0;i<5;i++){const m=new THREE.MeshBasicMaterial({color:new THREE.Color().setHSL(.33+rnd(.25),.7,.35)});const s=new THREE.Mesh(new THREE.PlaneGeometry(.14,.09),m);const a=-1+i*.5;s.position.set(Math.sin(a)*1.13,2.25+rnd(.3),-Math.cos(a)*.98);s.lookAt(0,2.2,.3);sc.add(s);this.screens.push(m);}
  // window: a bright disc whose colour follows the outside (sky, black space, reentry fire)
  this.winM=new THREE.MeshBasicMaterial({color:0x6688aa});const win=new THREE.Mesh(new THREE.CircleGeometry(.2,24),this.winM);win.position.set(-1.12,2.0,.15);win.lookAt(0,2.0,.15);sc.add(win);
  const frame=new THREE.Mesh(new THREE.TorusGeometry(.21,.03,8,24),new S({color:0x5a5f66,metalness:.7,roughness:.4}));frame.position.copy(win.position);frame.lookAt(0,2.0,.15);sc.add(frame);
  this.winL=new THREE.SpotLight(0xbfd8ff,14,6,.9,.7,1.2);this.winL.position.set(-1.05,2.0,.25);this.winL.target.position.set(.4,1.4,0);sc.add(this.winL,this.winL.target);
  this.cabin=new THREE.PointLight(0xffd6a8,4,5,1.4);this.cabin.position.set(.2,2.5,.9);sc.add(this.cabin);
  this.fill=new THREE.HemisphereLight(0x8fa8d0,0x201814,.55);sc.add(this.fill);
  this.key=new THREE.DirectionalLight(0xfff1e0,.9);this.key.position.set(.6,2.6,2);sc.add(this.key);
  this.crew=CREW.map((c,i)=>{const a=new Astronaut(i);a.g.position.set((i-1)*.52,.26+(i===1?.03:0),i===1?-.32:-.2);a.baseZ=a.g.position.z;a.baseY=a.g.position.y;a.setPose('seat',1);a.g.traverse(o=>{if(o.isMesh)o.castShadow=false;});sc.add(a.g);return a;});
  this.mood=new Mood(this.crew);
  // a pen that floats in microgravity
  this.pen=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.14,6),new S({color:0xff4d00,roughness:.4}));this.pen.position.set(.3,1.45,.3);sc.add(this.pen);this.penV=new V();this.t=0;this.env={};}
 // env: {g, shake, heat, micro, sky:THREE.Color, sun:0..1, danger}
 update(dt,env){this.t+=dt;this.env=env;const sh=(env.shake||0)*.012+(Math.max(0,(env.g||1)-1)*.0015);
  this.cam.position.set(this.base.x+(rnd(2)-1)*sh,this.base.y+(rnd(2)-1)*sh-Math.max(0,(env.g||1)-1)*.004,this.base.z);
  this.winM.color.copy(env.sky||new THREE.Color(0x0a0c12));this.winL.color.copy(env.sky||new THREE.Color(0));this.winL.intensity=6+18*(env.sun||0)+40*(env.heat||0)*(.7+.3*Math.sin(this.t*40));
  for(const m of this.screens)if(rnd()<.02)m.color.offsetHSL(0,0,(rnd()-.5)*.08);
  this.mood.update(dt,env);const micro=env.micro||0;
  this.crew.forEach((a,i)=>{const fl=micro*.04;a.g.position.y=a.baseY+Math.sin(this.t*.9+i*2)*fl+fl;a.update(dt,{talk:a.talk,headX:-Math.max(0,(env.g||1)-1)*.05+Math.sin(this.t*.7+i)*micro*.15,headZ:Math.sin(this.t*.5+i*1.7)*micro*.2});});
  // pen: pinned to the floor under g, drifts in orbit
  if(micro>.5){this.penV.x+=(Math.sin(this.t*.3)*.002);this.penV.y+=(Math.cos(this.t*.23)*.002);this.pen.position.addScaledVector(this.penV,dt);this.penV.multiplyScalar(.995);
   const p=this.pen.position;if(Math.abs(p.x)>.7)this.penV.x*=-1;if(p.y<1.2||p.y>1.95)this.penV.y*=-1;p.x=cl(p.x,-.7,.7);p.y=cl(p.y,1.2,1.95);this.pen.rotation.z+=dt*.6;this.pen.rotation.x+=dt*.4;}
  else{this.pen.position.y=lerp(this.pen.position.y,.95,dt*3);}}
 render(R,x,y,w,h){const pr=R.getPixelRatio();this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
  R.setScissorTest(true);R.setViewport(x,y,w,h);R.setScissor(x,y,w,h);const ac=R.autoClear;R.autoClear=true;R.render(this.scene,this.cam);R.autoClear=ac;
  R.setScissorTest(false);const s=R.getSize(new THREE.Vector2());R.setViewport(0,0,s.x,s.y);}}

/* ---------- a flag for LUNE landings ---------- */
export function makeFlag(){const g=new THREE.Group();g.add(mesh(new THREE.CylinderGeometry(.015,.015,1.9,6),M.hard));g.children[0].position.y=.95;
 const c=document.createElement('canvas');c.width=128;c.height=80;const x=c.getContext('2d');x.fillStyle='#10141c';x.fillRect(0,0,128,80);x.fillStyle='#ff4d00';x.fillRect(0,60,128,20);x.fillStyle='#fff';x.font='bold 26px sans-serif';x.fillText('ORBIT',12,40);x.fillStyle='#ff4d00';x.beginPath();x.arc(104,30,12,0,Math.PI*2);x.fill();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const cloth=new THREE.Mesh(new THREE.PlaneGeometry(.9,.56,8,1),new S({map:t,side:THREE.DoubleSide,roughness:.8}));cloth.position.set(.46,1.6,0);g.add(cloth);
 const bar=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,.92,5),M.hard);bar.rotation.z=Math.PI/2;bar.position.set(.46,1.88,0);g.add(bar);return g;}
