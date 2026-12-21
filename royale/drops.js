// STORM ROYALE — supply drops and map supplies.
// Supply drops: a striped crate under a party balloon floats down into the next safe circle a few times a match,
// trailing a coloured smoke flare and a sky beam so everyone can see it. It opens like a chest once it lands and
// holds epic/legendary loot. Map supplies: ammo crates, med packs and bandages from the shared kit
// (js/kit3d/supplies.js), spread across the island and respawning, so no fight ever runs dry.
import * as THREE from '../vendor/three.module.min.js';
import {makeSupplies,pickSpots,kinds} from '../js/kit3d/supplies.js';

const M=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.55,metalness:.05},o));
let K=null;
function kit(){if(K)return K;
 const stripe=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#2f7bff';x.fillRect(0,0,128,128);x.fillStyle='#ffd23a';
  for(let i=-128;i<256;i+=32){x.beginPath();x.moveTo(i,0);x.lineTo(i+16,0);x.lineTo(i+16+128,128);x.lineTo(i+128,128);x.fill();}
  x.fillStyle='#fff';x.fillRect(40,40,48,48);x.fillStyle='#2f7bff';x.font='bold 46px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('★',64,66);
  x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=6;x.strokeRect(3,3,122,122);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
 K={box:new THREE.BoxGeometry(1.3,1.0,1.3),rim:new THREE.BoxGeometry(1.38,.12,1.38),balloon:new THREE.SphereGeometry(1.25,20,14),knot:new THREE.ConeGeometry(.22,.35,10),
  beam:new THREE.CylinderGeometry(.5,.9,60,12,1,true).translate(0,30,0),
  mBox:M(0xffffff,{map:stripe,roughness:.5}),mRim:M(0x1d2a44,{roughness:.4,metalness:.4}),mBal:[M(0xff3d6a,{roughness:.3}),M(0x33d0ff,{roughness:.3}),M(0xffd23a,{roughness:.3})],
  mLine:new THREE.LineBasicMaterial({color:0x222222}),mBeam:new THREE.MeshBasicMaterial({color:new THREE.Color(.5,1.1,2.4),transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})};
 return K;}

export function dropMesh(n=0){const k=kit(),g=new THREE.Group();
 const crate=new THREE.Group();g.add(crate);
 const b=new THREE.Mesh(k.box,k.mBox);b.position.y=.5;b.castShadow=true;crate.add(b);
 for(const y of[.06,.94]){const r=new THREE.Mesh(k.rim,k.mRim);r.position.y=y;crate.add(r);}
 const lid=new THREE.Group();lid.position.set(0,1.0,-.65);crate.add(lid);const lt=new THREE.Mesh(k.rim,k.mRim);lt.position.set(0,.06,.65);lid.add(lt);
 const bal=new THREE.Group();bal.position.y=4.2;g.add(bal);const sph=new THREE.Mesh(k.balloon,k.mBal[n%3]);sph.scale.set(1,1.12,1);sph.castShadow=true;bal.add(sph);
 const kn=new THREE.Mesh(k.knot,k.mBal[n%3]);kn.position.y=-1.45;kn.rotation.x=Math.PI;bal.add(kn);
 const pts=[];for(const[x,z]of[[-.6,-.6],[.6,-.6],[.6,.6],[-.6,.6]])pts.push(new THREE.Vector3(x,1.02,z),new THREE.Vector3(0,2.55,0));
 const ln=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),k.mLine);g.add(ln);
 const beam=new THREE.Mesh(k.beam,k.mBeam);g.add(beam);
 g.userData={lid,bal,lines:ln,beam,crate};return g;}

// a candidate list of open ground points for map supplies: outside each house door plus spots along the paths
export function supplySpots(world,rnd){const c=[];for(const h of world.houses){const d=world.doorOut(h);const y=world.heightAt(d.x,d.z);if(y>.6)c.push([d.x+(rnd()-.5)*2,y,d.z+(rnd()-.5)*2]);}
 for(let i=0;i<600;i++){const x=(rnd()*2-1)*260,z=(rnd()*2-1)*260,y=world.heightAt(x,z);if(y<1||!world.clearOf(x,z,2.5))continue;c.push([x,y,z]);}
 return kinds(pickSpots(c,34,22,7),['ammo','bandage','ammo','med','ammo','bandage']);}

export {makeSupplies};
