// VANTAGE — the fighter cockpit seen from the pilot's eye: glare shield, two live multi-function displays (radar picture and
// stores page), up-front keypad, side stick and throttle that move with the controls, side consoles, canopy bow, and the
// top of the nose running out ahead. The group hangs at the airframe's eye point; update() redraws the displays a few times a second.
import * as THREE from '../vendor/three.module.min.js';
import {hazeMat} from '../sky/world.js';
import {WPN} from './stores.js';
const PI=Math.PI,V=THREE.Vector3;
function tex(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return {c,x:c.getContext('2d'),t};}
// rough-cast panel paint with screw heads and placard lines
function panelTex(){const T=tex(512,256),x=T.x;x.fillStyle='#24282d';x.fillRect(0,0,512,256);for(let i=0;i<2600;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*.035})`;x.fillRect(Math.random()*512,Math.random()*256,1,1);}
 x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=2;for(const [a,b,c,d] of[[6,6,500,244],[150,20,212,220]])x.strokeRect(a,b,c,d);
 x.fillStyle='#9aa1a8';x.font='bold 11px monospace';[['MASTER ARM',20,40],['ALT FLAPS',20,70],['LAND GEAR',20,200],['FUEL QTY',380,200],['ECM',400,40]].forEach(([t,a,b])=>x.fillText(t,a,b));
 for(let i=0;i<14;i++){const a=12+(i%7)*70,b=i<7?14:240;x.fillStyle='#111';x.beginPath();x.arc(a,b,3,0,7);x.fill();}
 x.fillStyle='#d9d2b0';for(let i=0;i<6;i++){x.fillRect(30+i*18,90,10,16);x.fillRect(420+(i%3)*22,70+(i>2?24:0),14,14);}return T.t;}
function keypadTex(){const T=tex(256,128),x=T.x;x.fillStyle='#1a1d21';x.fillRect(0,0,256,128);x.fillStyle='#0c1a10';x.fillRect(20,8,216,30);x.fillStyle='#5dff8a';x.font='bold 15px monospace';x.fillText('COM1 251.00  TCN 77X',26,29);
 for(let r=0;r<3;r++)for(let c=0;c<6;c++){x.fillStyle='#30353b';x.fillRect(22+c*36,48+r*26,28,20);x.fillStyle='#d0d4d8';x.font='bold 11px monospace';x.fillText('123456789*0#RCLENT'[r*6+c]||'',31+c*36,63+r*26);}T.t.needsUpdate=true;return T.t;}
export class JetCockpit{
 constructor(type){this.type=type;const g=this.g=new THREE.Group(),dark=hazeMat(new THREE.MeshStandardMaterial({color:0x1e2125,roughness:.75,metalness:.35}),'ck1'),
  panel=new THREE.MeshStandardMaterial({map:panelTex(),roughness:.7,metalness:.2}),grip=new THREE.MeshStandardMaterial({color:0x111214,roughness:.85}),
  paint=hazeMat(new THREE.MeshStandardMaterial({color:type==='warden'?0x5d6766:0x6f7a84,roughness:.5,metalness:.3}),'ck2');
  const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);g.add(m);return m;};
  // nose: the top of the forward fuselage and radome running out ahead, below the line of sight
  const L=type==='lancet'?6.2:type==='warden'?4.2:5.0,nose=new THREE.LatheGeometry([[0.001,-L],[.15,-L+.5],[.36,-L+1.6],[.52,-L+3],[.62,-.6],[.66,0]].map(([r,z])=>new THREE.Vector2(r,z)),24);
  nose.rotateX(PI/2);const nm=add(nose,paint,0,-1.02,-1.05);nm.scale.set(1.05,.7,1);
  add(new THREE.BoxGeometry(1.06,.08,.42),dark,0,-.22,-.72);                                        // glare shield
  const gs=add(new THREE.CylinderGeometry(.53,.53,.42,24,1,true,-PI/2,PI),dark,0,-.24,-.72,PI/2,0,0);gs.scale.set(1,.22,1);
  add(new THREE.BoxGeometry(1.0,.4,.06),panel,0,-.46,-.8,-.32);                                       // main instrument panel
  // multi-function displays
  this.mfd=[0,1].map(i=>{const T=tex(256,256);const scr=add(new THREE.PlaneGeometry(.2,.2),new THREE.MeshBasicMaterial({map:T.t,toneMapped:false}),(i?.25:-.25),-.47,-.758,-.32);
   const bz=add(new THREE.BoxGeometry(.26,.26,.03),dark,(i?.25:-.25),-.47,-.775,-.32);for(let k=0;k<5;k++)for(const sd of[-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(.016,.022,.012),grip);b.position.set(sd*.118,-.08+k*.04,.016);bz.add(b);}
   return {T,scr};});
  add(new THREE.PlaneGeometry(.2,.1),new THREE.MeshBasicMaterial({map:keypadTex(),color:0x9a9a9a}),0,-.38,-.72,-.5);
  // side consoles, stick and throttle
  for(const sd of[-1,1])add(new THREE.BoxGeometry(.2,.1,.8),panel,sd*.4,-.62,-.18);
  this.stick=new THREE.Group();this.stick.position.set(.36,-.56,-.22);g.add(this.stick);
  const sg=new THREE.Mesh(new THREE.CylinderGeometry(.022,.026,.13,10),grip);sg.position.y=.07;this.stick.add(sg);const st=new THREE.Mesh(new THREE.SphereGeometry(.028,10,8),grip);st.position.y=.14;this.stick.add(st);
  const trig=new THREE.Mesh(new THREE.BoxGeometry(.01,.03,.02),new THREE.MeshStandardMaterial({color:0x8a1d12,roughness:.5}));trig.position.set(0,.11,-.03);this.stick.add(trig);
  this.thr=new THREE.Group();this.thr.position.set(-.38,-.55,-.15);g.add(this.thr);const th=new THREE.Mesh(new THREE.BoxGeometry(.05,.1,.08),grip);th.position.y=.05;th.rotation.x=-.3;this.thr.add(th);
  // canopy bow + sill rails (the glass itself is the airframe's canopy, hidden in this view)
  const bow=add(new THREE.TorusGeometry(.6,.028,8,28,PI),dark,0,-.28,.45);bow.scale.set(1,1.05,1);
  for(const sd of[-1,1])add(new THREE.BoxGeometry(.06,.05,1.6),dark,sd*.6,-.3,-.25);
  // head-up display combiner: thin glass plate on two posts
  add(new THREE.BoxGeometry(.01,.09,.01),dark,-.1,-.17,-.66,.2);add(new THREE.BoxGeometry(.01,.09,.01),dark,.1,-.17,-.66,.2);
  const comb=add(new THREE.PlaneGeometry(.19,.15),new THREE.MeshBasicMaterial({color:0x2a6a44,transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),0,-.09,-.665,-.2);comb.renderOrder=5;
  this.edge=new THREE.Object3D();this.edge.position.set(0,-.18,-.93);g.add(this.edge);
  g.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});this.t=0;}
 update(dt,S){const pl=S.pl;if(!pl)return;const c=pl.ctrl;this.stick.rotation.set(-(c.pitch||0)*.3,0,-(c.roll||0)*.35);this.thr.position.z=-.15-(pl.thr||0)*.12-(pl.ab?.03:0);
  this.t-=dt;if(this.t>0)return;this.t=.2;this.radar(this.mfd[0].T,S);this.sms(this.mfd[1].T,S);}
 // fire-control radar page: plan view ahead, blips by range and bearing, the locked target boxed
 radar(T,S){const x=T.x,pl=S.pl,R=S.range||18000;x.fillStyle='#020804';x.fillRect(0,0,256,256);x.strokeStyle='#1f7a3a';x.lineWidth=1;
  for(let i=1;i<4;i++){x.beginPath();x.arc(128,236,i*64,PI*1.17,PI*1.83);x.stroke();}x.beginPath();x.moveTo(128,236);x.lineTo(128-220*Math.sin(.95),236-220*Math.cos(.95));x.moveTo(128,236);x.lineTo(128+220*Math.sin(.95),236-220*Math.cos(.95));x.stroke();
  x.fillStyle='#5dff8a';x.font='bold 13px monospace';x.fillText('FCR  RWS',8,18);x.fillText((R/1852|0)+' NM',200,18);
  const hd=Math.atan2(pl.v.x,-pl.v.z);for(const o of S.planes){if(o===pl||!o.alive)continue;const dx=o.p.x-pl.p.x,dz=o.p.z-pl.p.z,d=Math.hypot(dx,dz);if(d>R)continue;const b=Math.atan2(dx,-dz)-hd,bb=Math.atan2(Math.sin(b),Math.cos(b));if(Math.abs(bb)>.95)continue;
   const px=128+Math.sin(bb)*d/R*192,py=236-Math.cos(bb)*d/R*192;const hos=S.hostile(pl,o);x.fillStyle=hos?'#ff5a4a':'#59a8ff';x.fillRect(px-3,py-3,6,6);
   if(o===S.lockTgt){x.strokeStyle=S.lockT>=1?'#ff5a4a':'#ffd166';x.strokeRect(px-7,py-7,14,14);}x.fillStyle='#5dff8a';x.font='10px monospace';if(hos)x.fillText(String(Math.round(o.p.y/300)),px+6,py+3);}
  for(const m of S.missiles){if(m.target!==pl)continue;const dx=m.p.x-pl.p.x,dz=m.p.z-pl.p.z,d=Math.hypot(dx,dz);if(d>R)continue;const b=Math.atan2(dx,-dz)-hd,bb=Math.atan2(Math.sin(b),Math.cos(b));const px=128+Math.sin(bb)*d/R*192,py=236-Math.cos(bb)*d/R*192;x.fillStyle='#ff3b30';x.beginPath();x.arc(px,py,4,0,7);x.fill();}
  x.fillStyle='#5dff8a';x.font='bold 11px monospace';x.fillText(`ALT ${Math.round(pl.p.y*3.281)}`,8,250);T.t.needsUpdate=true;}
 // stores management page: top view of the jet, each pylon's store and count
 sms(T,S){const x=T.x,pl=S.pl;x.fillStyle='#020804';x.fillRect(0,0,256,256);x.fillStyle='#5dff8a';x.font='bold 13px monospace';x.fillText('SMS   '+(S.armed?'ARM':'SAFE'),8,18);
  x.strokeStyle='#5dff8a';x.lineWidth=1.5;x.beginPath();x.moveTo(128,40);x.lineTo(140,110);x.lineTo(230,160);x.lineTo(230,172);x.lineTo(140,160);x.lineTo(138,200);x.lineTo(165,222);x.lineTo(128,214);x.lineTo(91,222);x.lineTo(118,200);x.lineTo(116,160);x.lineTo(26,172);x.lineTo(26,160);x.lineTo(116,110);x.closePath();x.stroke();
  const hp=pl.mesh.userData.hpts||[];const span=Math.max(...hp.map(p=>Math.abs(p[0])),1);x.font='bold 10px monospace';x.textAlign='center';
  for(const t of pl.stores||[]){const p=hp[t.hp];const px=128+p[0]/span*100,py=150+p[2]*6;const Wd=WPN[t.w];const on=t.w===pl.wsel;x.fillStyle=t.gone||t.n<=0?'#2c4f36':on?'#ffffff':'#5dff8a';
   x.fillText(Wd.short,px,py);if(Wd.per>1)x.fillText(String(t.n),px,py+11);if(on){x.strokeStyle='#fff';x.strokeRect(px-17,py-8,34,Wd.per>1?24:14);}}
  x.textAlign='left';x.fillStyle='#5dff8a';x.fillText(`GUN ${pl.ammo}   CHAFF/FLR ${pl.flares}`,8,244);x.fillText(`FUEL ${Math.round((pl.fuel||0)/(pl.fuelMax||1)*100)}%  ${pl.ecm?'ECM ON':''}`,8,230);T.t.needsUpdate=true;}}
