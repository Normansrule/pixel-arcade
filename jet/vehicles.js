// VANTAGE — ground vehicles for the convoy missions: cargo truck, main battle tank, mobile anti-aircraft gun and SAM carrier,
// built from bevelled boxes, wheels and track runs in olive drab with weathered grime. Forward is -Z; the AA gun's turret is
// exposed as userData.turret / userData.pitch so the site gunner code can train it on its target.
import * as THREE from '../vendor/three.module.min.js';
import {hazeMat} from '../sky/world.js';
let M=null;
function mats(){if(M)return M;const m=(c,r=.8,me=.1)=>hazeMat(new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:me}),'vh'+c);
 M={olive:m(0x4c5232),tan:m(0x7a6e4e),canvas:m(0x5d5a3c,.95,0),dark:m(0x202224,.7,.3),tyre:m(0x141414,.95,0),glass:m(0x2a3a44,.2,.4),steel:m(0x5a5e60,.5,.6),red:m(0x8a2a1e,.6,.1)};return M;}
// bevelled box: a w x h rectangle extruded along Z with a rounded bevel of radius r on every edge
function rb(w,h,d,r=.12){r=Math.min(r,w/3,h/3,d/3);const s=new THREE.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:2,curveSegments:2});g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();return g;}
function part(g,geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function wheels(g,xs,zs,r,w){const M_=mats(),geo=new THREE.CylinderGeometry(r,r,w,14).rotateZ(Math.PI/2);for(const x of xs)for(const z of zs)part(g,geo,M_.tyre,x,r,z);}
const BUILD={
 truck(){const g=new THREE.Group(),m=mats();part(g,rb(2.3,1.6,2.0,.18),m.olive,0,1.55,-2.6);part(g,new THREE.BoxGeometry(2.0,.5,.05),m.glass,0,1.95,-3.61);
  part(g,rb(2.4,.35,5.6,.06),m.dark,0,.85,.4);const cov=new THREE.CylinderGeometry(1.2,1.2,4.2,14,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateX(Math.PI/2);cov.rotateY(Math.PI/2);
  part(g,rb(2.4,1.2,4.2,.05),m.canvas,0,1.65,1.1);const top=part(g,new THREE.CylinderGeometry(1.2,1.2,4.2,14,1,false,-Math.PI/2,Math.PI).rotateX(Math.PI/2),m.canvas,0,2.25,1.1);top.scale.y=.45;
  wheels(g,[-1.1,1.1],[-2.6,.6,2.0],.5,.42);return g;},
 tank(){const g=new THREE.Group(),m=mats();part(g,rb(3.4,1.0,6.8,.15),m.olive,0,1.15,0);part(g,new THREE.BoxGeometry(3.6,.9,6.6),m.dark,0,.6,0).scale.set(1,1,1);
  for(const x of[-1.55,1.55])for(let i=0;i<6;i++)part(g,new THREE.CylinderGeometry(.38,.38,.35,12).rotateZ(Math.PI/2),m.steel,x,.48,-2.5+i);
  const tur=new THREE.Group();tur.position.set(0,1.95,.3);g.add(tur);part(tur,rb(2.4,.75,3.0,.2),m.olive,0,0,0);
  const gun=new THREE.Group();gun.position.set(0,.05,-1.45);tur.add(gun);part(gun,new THREE.CylinderGeometry(.09,.12,4.4,10).rotateX(Math.PI/2),m.olive,0,0,-2.1);part(gun,new THREE.CylinderGeometry(.16,.16,.5,10).rotateX(Math.PI/2),m.olive,0,0,-1.1);
  part(tur,new THREE.CylinderGeometry(.35,.35,.25,12),m.dark,.6,.48,.6);g.userData.turret=tur;return g;},
 aa(){const g=new THREE.Group(),m=mats();part(g,rb(3.0,1.0,6.0,.15),m.tan,0,1.15,0);part(g,new THREE.BoxGeometry(3.2,.9,5.8),m.dark,0,.6,0);
  for(const x of[-1.4,1.4])for(let i=0;i<5;i++)part(g,new THREE.CylinderGeometry(.36,.36,.3,12).rotateZ(Math.PI/2),m.steel,x,.46,-2.2+i*1.1);
  const tur=new THREE.Group();tur.position.set(0,2.0,.4);g.add(tur);part(tur,rb(2.2,1.0,2.4,.2),m.tan,0,0,0);const dish=part(tur,new THREE.CylinderGeometry(.6,.6,.08,16).rotateX(Math.PI/2.4),m.steel,0,1.0,.9);
  const pitch=new THREE.Group();pitch.position.set(0,.2,-.6);tur.add(pitch);for(const x of[-.85,.85])part(pitch,new THREE.CylinderGeometry(.06,.07,2.6,8).rotateX(Math.PI/2),m.dark,x,0,-1.2);
  g.userData.turret=tur;g.userData.pitch=pitch;g.userData.dish=dish;return g;},
 launcher(){const g=new THREE.Group(),m=mats();part(g,rb(2.5,1.4,2.0,.18),m.tan,0,1.5,-3.0);part(g,rb(2.6,.4,7.0,.06),m.dark,0,.9,0);
  const rack=new THREE.Group();rack.position.set(0,1.6,1.4);rack.rotation.x=.55;g.add(rack);for(const x of[-.55,.55])for(const y of[0,.6]){part(rack,new THREE.BoxGeometry(.5,.5,4.2),m.tan,x,y,0);part(rack,new THREE.CircleGeometry(.2,10),m.red,x,y,-2.11).rotation.y=Math.PI;}
  wheels(g,[-1.15,1.15],[-3,-.6,.8,2.2],.55,.45);g.userData.turret=rack;return g;}};
export function makeVehicle(kind){const g=BUILD[kind]();g.traverse(o=>{if(o.isMesh){o.castShadow=true;}});return g;}
