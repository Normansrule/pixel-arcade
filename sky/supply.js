// SKY LANCERS — air-dropped supply canisters: ammunition and repair kits drift down under small parachutes around friendly
// ground and the combat zone. Fly through one (within 32 m) to take it; it only helps when needed, and a fresh one drops after
// a delay. A strobe beacon keeps them visible at range. Timing uses only the dt given, so a step-driven test is repeatable.
import * as THREE from '../vendor/three.module.min.js';
import {hazeMat} from './world.js';
const V=THREE.Vector3,C=THREE.Color;
export const DROP={ammo:{col:0xffc640,label:'AMMO',respawn:24},repair:{col:0x52ff9a,label:'REPAIR',respawn:32}};
let K=null;
function kit(){if(K)return K;const tex=(draw)=>{const c=document.createElement('canvas');c.width=c.height=128;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
 const ammo=tex(x=>{x.fillStyle='#4f5a2e';x.fillRect(0,0,128,128);x.fillStyle='#e8c040';x.fillRect(0,44,128,40);x.fillStyle='#1a1a10';x.font='bold 26px monospace';x.textAlign='center';x.fillText('AMMO',64,73);x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=6;x.strokeRect(3,3,122,122);});
 const rep=tex(x=>{x.fillStyle='#e8e6de';x.fillRect(0,0,128,128);x.fillStyle='#1d9a52';x.fillRect(50,18,28,92);x.fillRect(18,50,92,28);x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=6;x.strokeRect(3,3,122,122);});
 const glow=tex(x=>{const g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
 K={box:new THREE.BoxGeometry(2.2,1.6,2.2),can:new THREE.SphereGeometry(4.2,14,6,0,Math.PI*2,0,Math.PI/2.4).scale(1,.55,1),
  mats:{ammo:hazeMat(new THREE.MeshStandardMaterial({map:ammo,roughness:.75}),'supA'),repair:hazeMat(new THREE.MeshStandardMaterial({map:rep,roughness:.6}),'supR')},
  canM:{ammo:hazeMat(new THREE.MeshStandardMaterial({color:0xf0b030,roughness:.8,side:THREE.DoubleSide}),'supCA'),repair:hazeMat(new THREE.MeshStandardMaterial({color:0xf2f2ea,roughness:.8,side:THREE.DoubleSide}),'supCR')},
  line:new THREE.LineBasicMaterial({color:0x333333}),glow};return K;}
export class Supplies{
 constructor(scene){this.scene=scene;this.root=new THREE.Group();scene.add(this.root);this.items=[];this.t=0;}
 clear(){for(const it of this.items)this.root.remove(it.g);this.items=[];}
 // spots: [{x,y,z,kind}] — y is the hover altitude the canister descends to and then holds (a tethered balloon look)
 setup(spots){this.clear();const k=kit();
  for(const s of spots){const g=new THREE.Group();const box=new THREE.Mesh(k.box,k.mats[s.kind]);box.castShadow=true;g.add(box);const can=new THREE.Mesh(k.can,k.canM[s.kind]);can.position.y=7.5;g.add(can);
   const lp=[];for(let i=0;i<6;i++){const a=i/6*6.28;lp.push(0,.8,0,Math.cos(a)*4,7.4,Math.sin(a)*4);}const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));g.add(new THREE.LineSegments(lg,k.line));
   const bc=new THREE.Sprite(new THREE.SpriteMaterial({map:k.glow,color:new C(DROP[s.kind].col).multiplyScalar(3),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));bc.scale.setScalar(14);bc.position.y=1;g.add(bc);
   this.root.add(g);this.items.push({...s,kind:s.kind,g,bc,p:new V(s.x,s.y+600,s.z),home:new V(s.x,s.y,s.z),t:0,ph:this.items.length*1.37,label:DROP[s.kind].label});}}
 // takers: [{p, take(kind)=>bool}]
 update(dt,takers,onTake){this.t+=dt;for(const it of this.items){
   if(it.t>0){it.t-=dt;it.g.visible=false;if(it.t<=0){it.p.copy(it.home);it.p.y+=700;it.g.visible=true;}continue;}
   // descend to the hover altitude, then drift in a slow circle
   if(it.p.y>it.home.y)it.p.y=Math.max(it.home.y,it.p.y-dt*14);
   const a=this.t*.05+it.ph;it.g.position.set(it.p.x+Math.cos(a)*40,it.p.y+Math.sin(this.t*.7+it.ph)*3,it.p.z+Math.sin(a)*40);it.g.rotation.y+=dt*.3;it.g.rotation.z=Math.sin(this.t*.9+it.ph)*.08;
   it.bc.material.opacity=.55+.45*Math.max(0,Math.sin(this.t*5+it.ph));
   for(const tk of takers){if(tk.p.distanceToSquared(it.g.position)<32*32&&tk.take(it.kind)){it.t=DROP[it.kind].respawn;if(onTake)onTake(it,tk);break;}}}}
 active(){return this.items.filter(i=>i.t<=0);}}
