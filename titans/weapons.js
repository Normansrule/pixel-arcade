// HARDFALL — arsenal: pilot weapons (VX rifle, Mauler shotgun, Seeker smart pistol), the grunt carbine, frame (mech) armaments,
// procedural gun models, the animated first-person viewmodel and the frame cockpit (frame struts, console, spinning chaingun).
import * as THREE from '../vendor/three.module.min.js';
import {V,cl,damp,ctex,merge,M4} from './util.js';
import {makeHand} from '../js/body3d.js';
import {armorGeo} from '../js/armor3d.js';

export const WPN={
 rifle:{name:'VX-7 RIFLE',mag:30,res:120,rate:.088,dmg:17,hs:1.5,spr:.011,sprMax:.045,sprAdd:.0042,range:110,fall:[26,70,.6],reload:1.8,zoom:1.45,col:0xffb860,tr:[2.6,1.6,.6],kick:.5,pref:[6,45],mech:.28,snd:'rifle'},
 shotgun:{name:'MAULER SHOTGUN',mag:8,res:32,rate:.6,pel:9,dmg:12,hs:1.25,spr:.068,range:36,fall:[7,20,.15],reload:2.3,zoom:1.15,col:0xff9040,tr:[2.8,1.3,.4],kick:1.5,pref:[0,9],mech:.3,snd:'shotgun'},
 seeker:{name:'SEEKER PISTOL',mag:12,res:48,rate:.15,dmg:13,lockDmg:36,hs:1.2,spr:.018,sprMax:.04,sprAdd:.006,range:45,lockR:32,lockCone:.33,reload:1.5,zoom:1.1,col:0x60e0ff,tr:[.6,1.8,3],kick:.6,pref:[0,22],mech:.15,snd:'seeker',smart:true},
 carbine:{name:'GRUNT CARBINE',mag:24,res:9999,rate:.15,dmg:9,hs:1.4,spr:.024,sprMax:.05,sprAdd:.004,range:80,fall:[20,60,.6],reload:2.2,zoom:1,col:0xffc880,tr:[2.2,1.5,.6],kick:.4,pref:[4,40],mech:.25,snd:'carbine'}};
export const PILOT_KIT=['rifle','shotgun','seeker'];
export const NADE={fuse:2,dmg:120,r:5.4,push:12,mechDmg:420};
// BULWARK frame
// battle frames: one spec per chassis (geometry from the Blender mech kit, see frames.js). MECH stays the BULWARK for old callers.
const AEGIS={dur:5.5,cd:14,absorb:1600};
export const CHASSIS={
 vesper:{id:'vesper',name:'VESPER',cls:'LIGHT',hp:1900,sh:650,shDelay:3.4,shRate:210,walk:7.8,run:10.6,accel:7.5,r:1.35,h:6.2,eye:4.55,step:1.15,stomp:.55,
  cg:{name:'ARC CARBINE',mag:84,rate:.082,dmg:17,mechDmg:29,spin:.12,spr:.008,sprMax:.02,range:150,reload:2.1,tr:[1.3,2.3,3.4],snd:'carbine',tw:2},
  rk:{name:'SWARM RACK',n:6,gap:.07,cd:8,speed:62,dmg:55,mechDmg:120,r:3.2,seek:1},aegis:{dur:4,cd:12,absorb:1100},dash:{v:23,n:3,regen:3.4},punch:{cd:.9,dmg:340,range:5},
  core:{name:'OVERDRIVE',dur:8,blurb:'SPEED, FIRE RATE, ENDLESS DASHES'},blurb:'Fast and fragile. Three dashes, seeking swarm missiles, overdrive core.'},
 bulwark:{id:'bulwark',name:'BULWARK',cls:'MEDIUM',hp:2600,sh:700,shDelay:4,shRate:180,walk:6.3,run:8.4,accel:6,r:1.5,h:6.4,eye:4.75,step:1.15,stomp:1,
  cg:{name:'XO-16 CHAINGUN',mag:160,rate:.064,dmg:22,mechDmg:34,spin:.4,spr:.014,sprMax:.03,range:150,reload:2.8,tr:[3,1.8,.6],snd:'chaingun'},
  rk:{name:'SALVO ROCKETS',n:4,gap:.11,cd:7,speed:58,dmg:85,mechDmg:220,r:4.2},aegis:AEGIS,dash:{v:19,n:2,regen:4.2},punch:{cd:1.1,dmg:420,range:5.5},
  core:{name:'SALVO STORM',dur:2.6,n:18,blurb:'EIGHTEEN ROCKETS ON THE AIM POINT'},blurb:'All-rounder. Rotary chaingun, rocket pod, aegis shield, salvo storm core.'},
 monolith:{id:'monolith',name:'MONOLITH',cls:'HEAVY',hp:3600,sh:900,shDelay:4.5,shRate:170,walk:5.2,run:6.6,accel:4.5,r:1.65,h:6.6,eye:4.85,step:1.15,stomp:1.6,
  cg:{name:'SLAG CANNON',mag:10,rate:.62,dmg:90,mechDmg:250,spin:.05,spr:.004,sprMax:.012,range:170,reload:3.2,tr:[3.4,1.4,.4],snd:'cannon',proj:{speed:95,r:3.8,grav:3}},
  rk:{name:'MORTAR BOX',n:4,gap:.18,cd:9,speed:38,dmg:95,mechDmg:210,r:4.8,arc:1},aegis:{dur:6.5,cd:15,absorb:2200},dash:{v:15,n:1,regen:6},punch:{cd:1.3,dmg:560,range:5.8},
  core:{name:'FORTRESS',dur:10,blurb:'TAKE A THIRD OF THE DAMAGE, FIRE FASTER'},blurb:'Slow and huge. Slag cannon, mortar box, thick hull, fortress core.'}};
export const MECH=CHASSIS.bulwark;
/* ---------- gun models ---------- */
let MS=null;
function mats(){if(MS)return MS;const std=o=>new THREE.MeshStandardMaterial(o);
 MS={body:std({color:0x4a4e55,roughness:.38,metalness:.55}),dark:std({color:0x24272c,roughness:.45,metalness:.5}),light:std({color:0x767a80,roughness:.35,metalness:.6}),
  grip:std({color:0x24262a,roughness:.85,metalness:.1}),tan:std({color:0x8a7a5e,roughness:.7,metalness:.15}),glove:std({color:0x2c2e30,roughness:.75,metalness:.2}),
  armor:std({color:0x4c5562,roughness:.35,metalness:.6}),lens:std({color:0x1a3a4a,roughness:.05,metalness:.9,emissive:0x0a3040,emissiveIntensity:.8})};for(const k in MS)MS[k].envMapIntensity=.9;return MS;}
const glowM=c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(1.4)});
function build(parts){const g=new THREE.Group(),by=new Map();for(const[geo,mat,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1]of parts){let a=by.get(mat);if(!a)by.set(mat,a=[]);a.push([geo,M4(x,y,z,rx,ry,rz,sx,sy,sz)]);}
 for(const[m,a]of by){const o=new THREE.Mesh(merge(a),m);g.add(o);}return g;}
// rounded box: a rounded-rectangle profile extruded along z with a small bevel
const RB=(w,h,d,r)=>{const s=new THREE.Shape(),x=-w/2+r,y=-h/2+r,W=w-2*r,H=h-2*r;s.moveTo(x,y-r);s.lineTo(x+W,y-r);s.quadraticCurveTo(x+W+r,y-r,x+W+r,y);s.lineTo(x+W+r,y+H);s.quadraticCurveTo(x+W+r,y+H+r,x+W,y+H+r);s.lineTo(x,y+H+r);s.quadraticCurveTo(x-r,y+H+r,x-r,y+H);s.lineTo(x-r,y);s.quadraticCurveTo(x-r,y-r,x,y-r);
 const b=Math.min(r*.6,d*.2);const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b*.8,bevelSegments:2,curveSegments:3});g.translate(0,0,-(d-2*b)/2);g.deleteAttribute('uv');g.computeVertexNormals();return g;};
const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),Cy=(r,l,s=12,r2)=>{const g=new THREE.CylinderGeometry(r,r2??r,l,s);g.rotateX(Math.PI/2);return g;};
export function gunModel(id){const M=mats(),w=WPN[id],gl=glowM(w.col);const P=[];let muzzle=new V(0,0,-.6);
 if(id==='rifle'||id==='carbine'){const b=id==='rifle'?M.body:M.tan;
  // receiver, upper and handguard: softened boxes so the edges catch the light
  P.push([RB(.078,.11,.4,.012),b,0,0,-.08],[RB(.07,.045,.46,.01),M.light,0,.075,-.12],[RB(.074,.085,.26,.014),b,0,.01,-.46]);
  // picatinny rail teeth along the top, vent slots down the handguard
  for(let i=0;i<20;i++)P.push([B(.042,.008,.009),M.dark,0,.101,.04-i*.021]);
  for(const sx of[-1,1])for(let i=0;i<5;i++)P.push([RB(.006,.026,.03,.004),M.dark,sx*.037,.012,-.37-i*.045]);
  // barrel with a ported muzzle brake
  P.push([Cy(.015,.22,12),M.dark,0,.02,-.66],[Cy(.026,.075,14),M.dark,0,.02,-.79],[B(.054,.012,.016),M.grip,0,.02,-.79],[B(.054,.012,.016),M.grip,0,.02,-.765]);
  // curved magazine (three stacked segments), angled grip with finger grooves, trigger guard
  for(let i=0;i<3;i++)P.push([RB(.05,.075,.085,.01),M.dark,0,-.085-i*.06,-.15-i*.022,-.18-i*.12]);
  P.push([RB(.055,.16,.075,.014),M.grip,0,-.12,.06,.32]);for(let i=0;i<3;i++)P.push([B(.058,.006,.07),M.dark,0,-.1-i*.04,.065+i*.012,.32]);
  P.push([B(.012,.012,.1),M.dark,0,-.07,-.02],[B(.012,.05,.012),M.dark,0,-.095,-.07]);
  // skeleton stock: top bar, lower strut, rubber butt pad, plus charging handle and ejection port
  P.push([RB(.05,.04,.26,.01),b,0,.03,.28],[RB(.03,.03,.24,.008),M.dark,0,-.04,.27,-.18],[RB(.06,.14,.03,.01),M.grip,0,-.01,.41],
   [B(.02,.018,.04),M.light,.045,.06,.06],[B(.002,.03,.07),M.dark,.04,.02,-.03],[B(.083,.008,.2),gl,0,.03,-.26]);
  if(id==='rifle'){// variable scope: rings, tube, bells, turrets and a tinted lens
   P.push([Cy(.022,.2,16),M.dark,0,.15,-.1],[Cy(.031,.06,18,.022),M.dark,0,.15,-.225],[Cy(.027,.045,18,.022),M.dark,0,.15,.02],
    [Cy(.012,.03,10),M.light,0,.18,-.1,-Math.PI/2],[Cy(.011,.026,10),M.light,.03,.15,-.1,0,Math.PI/2],
    [RB(.05,.035,.025,.006),M.dark,0,.118,-.16],[RB(.05,.035,.025,.006),M.dark,0,.118,-.04],[B(.004,.008,.03),gl,.024,.15,-.02]);
   P.push([Cy(.026,.004,18),M.lens,0,.15,-.256],[Cy(.022,.004,18),M.lens,0,.15,.044]);}
  muzzle.set(0,.02,-.83);}
 else if(id==='shotgun'){// boxy receiver, heat-shielded barrel over a mag tube, ribbed pump, padded stock
  P.push([RB(.11,.14,.4,.02),M.body,0,0,-.04],[RB(.114,.04,.34,.01),M.light,0,.085,-.04],[Cy(.032,.48),M.dark,0,.04,-.46],[Cy(.028,.44),M.dark,0,-.03,-.42],[RB(.084,.034,.4,.012),M.light,0,.08,-.48]);
  for(let i=0;i<6;i++)P.push([B(.056,.008,.02),M.dark,0,.1,-.32-i*.058]);for(let i=0;i<6;i++)P.push([RB(.1,.085,.024,.012),M.grip,0,-.03,-.33-i*.03]);
  P.push([Cy(.038,.03,14),M.dark,0,.04,-.71],[RB(.055,.16,.075,.014),M.grip,0,-.12,.08,.32],[B(.012,.05,.012),M.dark,0,-.09,-.02],[RB(.1,.11,.2,.02),M.body,0,-.01,.26],[RB(.104,.13,.035,.012),M.grip,0,-.015,.37],
   [B(.112,.01,.26),gl,0,-.03,-.2],[RB(.03,.03,.04,.006),M.light,0,.12,-.1]);muzzle.set(0,.04,-.74);}
 else if(id==='seeker'){// smart pistol: slide with serrations, tracking optic, glowing lock emitter
  P.push([RB(.058,.075,.26,.012),M.body,0,0,-.08],[RB(.054,.045,.25,.01),M.light,0,.055,-.09],[RB(.05,.15,.07,.014),M.grip,0,-.1,.04,.25],[Cy(.016,.05,12),M.dark,0,.03,-.23]);
  for(let i=0;i<5;i++)P.push([B(.056,.03,.006),M.dark,0,.06,.0+i*.012]);for(let i=0;i<3;i++)P.push([B(.052,.005,.06),M.dark,0,-.08-i*.035,.045+i*.009,.25]);
  P.push([RB(.07,.05,.07,.01),M.dark,0,.11,-.04],[B(.06,.036,.004),M.lens,0,.11,-.077],[B(.008,.008,.004),gl,0,.112,-.08],[B(.012,.012,.08),M.dark,0,-.045,-.06],[B(.06,.008,.18),gl,0,-.01,-.09]);muzzle.set(0,.03,-.26);}
 const g=build(P);g.userData={muzzle,glow:gl};return g;}

/* ---------- first-person viewmodel (pilot) ---------- */
export class Viewmodel{
 constructor(cam){this.root=new THREE.Group();cam.add(this.root);this.hold=new THREE.Group();this.hold.scale.setScalar(.7);this.root.add(this.hold);this.guns={};const M=mats();
  for(const id of['rifle','shotgun','seeker']){const g=gunModel(id);g.visible=false;this.hold.add(g);this.guns[id]=g;}
  const bracer=armorGeo('bracer');const sleeve=new THREE.MeshStandardMaterial({color:0x2a2d33,roughness:.85,metalness:.05});const plate=new THREE.MeshStandardMaterial({color:0x56606e,roughness:.38,metalness:.65,envMapIntensity:1});
  const hand=(sx)=>{const g=new THREE.Group();
   // forearm runs back toward the camera (+z); the bracer is a Blender armour plate hanging from the elbow, turned to lie along the arm
   const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.042,.36,4,12),sleeve);arm.rotation.x=Math.PI/2;arm.position.set(0,-.005,.27);g.add(arm);
   const br=new THREE.Mesh(bracer,plate);br.scale.setScalar(.95);br.rotation.x=-Math.PI/2;br.position.set(0,0,.09);g.add(br);
   const h=makeHand(sx>0?-1:1,0x2c2e31,{r:.7});h.scale.setScalar(.17);h.rotation.set(Math.PI/2,0,sx*.25);h.position.set(0,0,.05);g.add(h);
   const st=new THREE.Mesh(new THREE.BoxGeometry(.006,.022,.06),glowM(0x3a7fb0));st.position.set(sx*.052,.008,.2);g.add(st);return g;};
  this.handR=hand(1);this.handL=hand(-1);this.hold.add(this.handR,this.handL);
  const fm=new THREE.MeshBasicMaterial({map:flashTex(),color:new THREE.Color(3,2.2,1.3),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  this.flash=new THREE.Mesh(new THREE.PlaneGeometry(.3,.3),fm);this.flash.visible=false;this.hold.add(this.flash);this.flashSide=this.flash.clone();this.flashSide.rotation.y=Math.PI/2;this.flash.add(this.flashSide);
  this.light=new THREE.PointLight(0xffb070,0,4,1.6);this.root.add(this.light);
  this.cur=null;this.sw={x:0,y:0};this.t=0;this.kick=0;this.flashT=0;this.bobP=0;this.base=new V(.16,-.16,-.3);this.pos=new V();}
 set(id){if(this.cur)this.guns[this.cur].visible=false;this.cur=id;if(!id)return;const g=this.guns[id];g.visible=true;const w=WPN[id];
  this.flash.material.color.set(w.col).lerp(new THREE.Color(1,1,1),.4).multiplyScalar(3);this.light.color.set(w.col);
  const hp={rifle:[[0,-.12,.08],[0,-.06,-.4]],shotgun:[[0,-.13,.1],[0,-.06,-.42]],seeker:[[0,-.1,.05],[-.02,-.12,.02]]}[id];
  this.handR.position.set(...hp[0]);this.handR.rotation.set(-.15,.05,0);this.handL.position.set(...hp[1]);this.handL.rotation.set(-.1,.25,.4);this.handL.position.x-=.04;this.handL.visible=id!=='seeker';
  this.base.set(id==='seeker'?.14:.16,id==='seeker'?-.15:-.16,id==='seeker'?-.34:-.3);}
 fire(){this.kick=1;this.flashT=.045;this.flash.rotation.z=Math.random()*3;}
 // o: {dt,mdx,mdy,speed,ground,sprint,slide,air,wall,reload,swap,melee,zoom}
 update(o){const dt=o.dt;this.t+=dt;const g=this.cur&&this.guns[this.cur];if(!g)return;
  this.sw.x=damp(this.sw.x,cl(-o.mdx*.0016,-.06,.06),9,dt);this.sw.y=damp(this.sw.y,cl(o.mdy*.0016,-.05,.05),9,dt);
  if((o.ground||o.wall)&&o.speed>.5)this.bobP+=dt*o.speed*(o.sprint?1.15:1.35);const bA=o.ground||o.wall?Math.min(1,o.speed/8)*(o.sprint?1.6:1):0;
  this.kick=Math.max(0,this.kick-dt*(this.cur==='shotgun'?5:12));const k=this.kick*(WPN[this.cur].kick||1);
  const z=o.zoom,sp=o.sprint&&!o.slide?1:0;this.spr=damp(this.spr||0,sp,8,dt);this.sld=damp(this.sld||0,o.slide?1:0,10,dt);this.air=damp(this.air||0,o.air?1:0,6,dt);this.wl=damp(this.wl||0,o.wall||0,8,dt);
  const p=this.pos.copy(this.base);p.x+=this.sw.x-z*(this.cur==='seeker'?.14:.16)+Math.cos(this.bobP)*.012*bA-this.spr*.04;p.y+=this.sw.y+Math.abs(Math.sin(this.bobP))*.012*bA+z*.06-this.spr*.05-this.air*.025-this.sld*.03;p.z+=k*.06+z*.06;
  let rx=k*.12+this.spr*.4-this.air*.06,ry=this.sw.x*2+this.spr*.75,rz=Math.cos(this.bobP)*.02*bA+this.sld*.35+this.spr*.2+this.wl*.25;
  if(o.reload>=0){const r=o.reload,dip=Math.sin(Math.min(1,r)*Math.PI);p.y-=dip*.12;rx-=dip*.5;rz+=dip*.6;}
  if(o.swap>0){p.y-=o.swap*.35;rx-=o.swap*.9;}
  if(o.melee>0){const m=Math.sin(o.melee*Math.PI);p.y-=.18*m;rx-=.6*m;}
  this.hold.position.copy(p);this.hold.rotation.set(rx,ry,rz);
  if(g.userData.glow){g.userData.glow.color.set(WPN[this.cur].col).multiplyScalar(1.4+(o.lock||0)*1.6);}
  this.flashT-=dt;const fv=this.flashT>0;this.flash.visible=fv;if(fv){const m=g.userData.muzzle;this.flash.position.copy(m);this.flash.scale.setScalar(this.cur==='shotgun'?1.7:this.cur==='seeker'?.8:1);}
  this.light.intensity=fv?1.8:0;this.light.position.set(p.x,p.y,p.z-.6);}}
function flashTex(){return ctex(128,128,(x,w,h)=>{x.translate(w/2,h/2);for(let i=0;i<6;i++){x.rotate(Math.PI/3);const g=x.createLinearGradient(0,0,0,-h/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,200,120,0)');x.fillStyle=g;x.beginPath();x.moveTo(-7,0);x.lineTo(0,-h/2+4);x.lineTo(7,0);x.fill();}
 const r=x.createRadialGradient(0,0,0,0,0,w/3);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,180,90,0)');x.fillStyle=r;x.beginPath();x.arc(0,0,w/3,0,7);x.fill();},{clamp:true});}

/* ---------- frame cockpit (first person inside the mech) ---------- */
export class Cockpit{
 constructor(cam){const M=mats();this.root=new THREE.Group();this.root.visible=false;cam.add(this.root);const fr=new THREE.Group();this.frame=fr;this.root.add(fr);
  const dark=new THREE.MeshStandardMaterial({color:0x1b1d21,roughness:.55,metalness:.7}),mid=new THREE.MeshStandardMaterial({color:0x3a3f46,roughness:.4,metalness:.8});
  this.glow=new THREE.MeshBasicMaterial({color:new THREE.Color(.4,1.4,2.6)});const warn=new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,1.2,.25)});
  const P=[];// struts: top bar, angled pillars, lower console
  P.push([B(1.6,.09,.2),dark,0,.36,-.62],[B(.09,.95,.16),dark,-.6,0,-.6,0,0,-.22],[B(.09,.95,.16),dark,.6,0,-.6,0,0,.22],[B(1.5,.16,.4),dark,0,-.38,-.55,-.4],[B(.6,.06,.3),mid,0,-.3,-.62,-.5]);
  for(const s of[-1,1])P.push([B(.04,.6,.05),mid,s*.53,.02,-.66,0,0,s*.22],[B(.35,.1,.25),mid,s*.42,.33,-.6,0,0,s*.1]);
  fr.add(build(P));const L=[];L.push([B(1.3,.006,.01),this.glow,0,.31,-.6],[B(.006,.7,.01),this.glow,-.55,.0,-.58,0,0,-.22],[B(.006,.7,.01),this.glow,.55,.0,-.58,0,0,.22],[B(.5,.005,.01),warn,0,-.27,-.6]);fr.add(build(L));
  // console screens
  this.scr=document.createElement('canvas');this.scr.width=256;this.scr.height=64;this.scrTex=new THREE.CanvasTexture(this.scr);
  const sm=new THREE.Mesh(new THREE.PlaneGeometry(.36,.09),new THREE.MeshBasicMaterial({map:this.scrTex,color:new THREE.Color(1.3,1.3,1.3)}));sm.position.set(0,-.29,-.57);sm.rotation.x=-.6;fr.add(sm);
  // chaingun (lower right) + barrels
  const gun=this.gun=new THREE.Group();gun.position.set(.42,-.36,-.85);this.root.add(gun);
  gun.add(build([[B(.24,.24,.6),dark,0,0,.1],[Cy(.12,.25,16),mid,0,0,-.3],[B(.06,.08,.5),this.glow,.13,.04,.1],[B(.18,.1,.3),mid,0,-.16,.15]]));
  const br=this.barrels=new THREE.Group();br.position.z=-.45;gun.add(br);const bp=[];for(let i=0;i<6;i++){const a=i/6*Math.PI*2;bp.push([Cy(.024,.75,8),M.light,Math.cos(a)*.065,Math.sin(a)*.065,-.35]);}bp.push([Cy(.1,.05,14),dark,0,0,-.68],[Cy(.1,.05,14),dark,0,0,-.1]);br.add(build(bp));
  // per-chassis barrels: VESPER twin rails, MONOLITH a single slag cannon with a muzzle brake
  const tw=new THREE.Group();tw.position.z=-.45;gun.add(tw);tw.add(build([[Cy(.03,.8,10),M.light,-.05,0,-.36],[Cy(.03,.8,10),M.light,.05,0,-.36],[B(.2,.07,.08),dark,0,0,-.74],[B(.012,.012,.6),this.glow,0,.04,-.36]]));
  const cn=new THREE.Group();cn.position.z=-.45;gun.add(cn);cn.add(build([[Cy(.075,.8,16),M.light,0,0,-.36],[Cy(.1,.12,16),dark,0,0,-.05],[B(.26,.13,.14),dark,0,0,-.78],[B(.28,.04,.06),mid,0,0,-.78]]));
  this.sets={bulwark:br,vesper:tw,monolith:cn};
  const fm=new THREE.MeshBasicMaterial({map:flashTex(),color:new THREE.Color(3,2,1.1),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});this.flash=new THREE.Mesh(new THREE.PlaneGeometry(.5,.5),fm);this.flash.position.set(0,0,-1.25);this.flash.visible=false;gun.add(this.flash);
  this.light=new THREE.PointLight(0xffb060,0,6,1.6);this.light.position.set(.3,-.2,-1.2);this.root.add(this.light);
  this.spin=0;this.kick=0;this.t=0;this.sw={x:0,y:0};this.flashT=0;this.last='';this.setChassis('bulwark');}
 fire(){this.kick=this.chassis==='monolith'?2.4:1;this.flashT=this.chassis==='monolith'?.09:.04;this.flash.rotation.z=Math.random()*3;this.flash.scale.setScalar(this.chassis==='monolith'?2:1);}
 setChassis(id){this.chassis=id;for(const k in this.sets)this.sets[k].visible=k===id;this.barrels=this.sets[id];}
 screen(lines){const s=lines.join('|');if(s===this.last)return;this.last=s;const x=this.scr.getContext('2d');x.fillStyle='#03101a';x.fillRect(0,0,256,64);x.font='bold 15px "JetBrains Mono",monospace';
  lines.forEach((l,i)=>{x.fillStyle=l.startsWith('!')?'#ffb040':'#7fe8ff';x.fillText(l.replace('!',''),8,18+i*16);});this.scrTex.needsUpdate=true;}
 // o: {dt,mdx,mdy,speed,spin,dash,step,shield}
 update(o){const dt=o.dt;this.t+=dt;this.spin+=dt*o.spin*42;this.barrels.rotation.z=this.spin;this.kick=Math.max(0,this.kick-dt*14);
  this.sw.x=damp(this.sw.x,cl(-o.mdx*.0009,-.04,.04),6,dt);this.sw.y=damp(this.sw.y,cl(o.mdy*.0009,-.03,.03),6,dt);
  const bob=Math.sin(o.step*Math.PI)*.012*Math.min(1,o.speed/6);this.root.position.set(this.sw.x*.5,-Math.abs(bob)+this.sw.y*.5,0);
  this.gun.position.set(.42+this.sw.x,-.36+this.sw.y-Math.abs(bob)*1.5+this.kick*.008*(Math.random()-.5),-.85+this.kick*.03);this.gun.rotation.set(o.punch?-.2:0,this.sw.x*2,0);
  this.flashT-=dt;const fv=this.flashT>0;this.flash.visible=fv;this.light.intensity=fv?2.5:0;
  this.glow.color.setRGB(.4,1.4,2.6).multiplyScalar(o.alarm?(Math.sin(this.t*12)>0?1.6:.4):1);}}
