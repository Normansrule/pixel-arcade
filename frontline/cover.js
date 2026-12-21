// FRONTLINE OPS — destructible cover: sandbag walls, crate stacks, concrete barriers and fuel drums that soak up gunfire
// and blasts, crumble to a damaged state, then collapse into low rubble (collision, bullets and the nav grid follow).
import * as THREE from '../vendor/three.module.min.js';
import {merge,prof,M4} from './world.js';
const PI=Math.PI,BX=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
// footprint [w, h, d] at rot 0, hit points, how much of a bullet's damage the material takes, impact surface
export const DCOVER={sandbag:{size:[2.4,1.1,.75],hp:520,bul:.45,surf:'sandbag',deb:0x8a7a5a},crates:{size:[2.5,1.3,1.2],hp:260,bul:1,surf:'wood',deb:0x8a6a44},
 barrier:{size:[3,.95,.66],hp:900,bul:.22,surf:'concrete',deb:0x9a968e},drums:{size:[1.5,.95,1.5],hp:160,bul:1,surf:'metal',deb:0x4a5a3a,boom:1}};

let GEO=null;
function rb(w,h,d,r){const g=new THREE.BoxGeometry(w,h,d,3,2,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/(w/2),y=p.getY(i)/(h/2),z=p.getZ(i)/(d/2);const k=1-r*(x*x*.35+z*z*.6+y*y*.2);p.setXYZ(i,p.getX(i)*(1-r*.4*y*y),p.getY(i)*(1-r*.15*x*x),p.getZ(i)*k);}g.computeVertexNormals();return g;}
function geos(){if(GEO)return GEO;let s=99;const R=()=>(s=(s*16807)%2147483647)/2147483647;
 // sandbag wall: staggered rows of plump bags; damaged = top row blown open; rubble = burst bags slumped low
 const bag=rb(.62,.2,.36,.5),bags=(rows,skip)=>{const L=[];for(let r=0;r<rows;r++)for(let i=0;i<4;i++){if(skip&&skip(r,i))continue;const x=-.9+i*.6+(r%2?.3:0);if(x>1.05)continue;for(const z of[-.17,.17])L.push({geo:bag,m:M4(x+(R()-.5)*.04,.1+r*.19,z,0,(R()-.5)*.12,(R()-.5)*.06),c:new THREE.Color().setHSL(.11,.22+R()*.08,.48+R()*.1).getHex()});}return merge(L);};
 const sb=[bags(6),bags(6,(r,i)=>r>=4&&(i===1||i===2)||r===5),(()=>{const L=[];for(let i=0;i<7;i++)L.push({geo:bag,m:M4(-1+i*.33+(R()-.5)*.1,.07+(i%2)*.08,(R()-.5)*.4,R()*.5,R(),R()*.4,1,.7,1),c:0x9a8a64});return merge(L);})()];
 // crate stack: two big crates and one small on top; damaged = top crate gone, one split; rubble = planks
 const cr=(w,h,d,x,y,z,ry=0)=>({geo:BX(w,h,d),m:M4(x,y+h/2,z,0,ry,0)});
 const ct=[merge([cr(1.15,1.15,1.1,-.62,0,0),cr(1.15,1.15,1.1,.6,0,.03,.05),cr(.8,.8,.8,-.3,1.15,0,.3)]),merge([cr(1.15,1.15,1.1,-.62,0,0),cr(1.15,.7,1.1,.6,0,.03,.12)]),
  merge(Array.from({length:9},(_,i)=>({geo:BX(1.1,.05,.16),m:M4(-1+R()*2,.05+R()*.2,-.5+R(),R()*.3,R()*3,R()*.3)})))];
 // jersey barrier (concrete): damaged = chunk out of the top; rubble = broken slabs + rebar
 const jp=[[-.33,0],[.33,0],[.33,.08],[.13,.3],[.09,.95],[-.09,.95],[-.13,.3],[-.33,.08]],jersey=(len)=>{const g=prof(jp,len,.02);g.rotateY(PI/2);return g;};
 const br=[jersey(3),merge([{geo:jersey(1.6),m:M4(-.7,0,0)},{geo:jersey(1.2),m:M4(.9,0,0,0,0,0,1,.62,1)},{geo:BX(.3,.25,.3),m:M4(.15,.3,.1,.4,.3,.2)}]),
  merge([{geo:jersey(1.3),m:M4(-.8,.33,0,0,0,PI/2-.1)},{geo:jersey(1),m:M4(.6,.12,.1,0,.4,PI/2)},{geo:BX(.4,.2,.35),m:M4(.1,.1,-.2,.3,.2,0)},{geo:new THREE.CylinderGeometry(.012,.012,.9,4),m:M4(.2,.25,0,.3,0,1.1),c:0x5a3a2a}])];
 // fuel drums: three upright + one on its side; explode when destroyed
 const dr=(x,z,y=0,rx=0)=>({geo:new THREE.CylinderGeometry(.3,.3,.9,16),m:M4(x,y+.45,z,rx)});
 const dm=[merge([dr(-.35,-.32),dr(.35,-.3),dr(0,.32),{geo:new THREE.CylinderGeometry(.31,.31,.04,16),m:M4(0,.66,.32)}]),merge([dr(-.35,-.32),dr(.35,-.3)]),merge([{geo:new THREE.CylinderGeometry(.3,.34,.4,12),m:M4(-.3,.2,0,.3)},{geo:new THREE.CylinderGeometry(.3,.3,.9,12),m:M4(.3,.3,.1,PI/2)}])];
 GEO={sandbag:sb,crates:ct,barrier:br,drums:dm};return GEO;}

export function makeCover(scene,L,TX,hooks){const G=geos(),root=new THREE.Group();scene.add(root);
 const std=o=>new THREE.MeshStandardMaterial(o);
 const mats={sandbag:std({map:TX.sandbag.map,normalMap:TX.sandbag.normalMap,roughness:1,vertexColors:true}),crates:std({map:TX.crate.map,normalMap:TX.crate.normalMap,roughness:.85}),
  barrier:std({map:TX.concrete.map,normalMap:TX.concrete.normalMap,roughness:.92,color:0xd8d4cc}),drums:std({map:TX.metal.map,roughness:.5,metalness:.5,color:0x9a3a26})};
 mats.sandbag.color.setRGB(1.25,1.2,1.1);
 const pieces=[],bySi=new Map();
 for(const d of L.dests||[]){const D=DCOVER[d.kind],m=new THREE.Mesh(G[d.kind][0],mats[d.kind]);m.position.set(d.x,0,d.z);m.rotation.y=d.rot;m.castShadow=m.receiveShadow=true;root.add(m);
  const pc={d,D,m,hp:D.hp,state:0,si:L.solid.indexOf(d.box),top0:d.box.y1};pieces.push(pc);if(pc.si>=0)bySi.set(pc.si,pc);}
 const setState=(pc,st,p)=>{if(st<=pc.state)return;pc.state=st;pc.m.geometry=G[pc.d.kind][st];const c=new THREE.Vector3(pc.d.x,.6,pc.d.z);
  hooks.burst(p||c,pc.D,st);if(st===2){L.breakBox(pc.si,pc.d.kind==='barrier'?.4:.3);if(hooks.broke)hooks.broke(pc);}};
 const hurt=(pc,dm,p)=>{if(pc.state>=2)return;pc.hp-=dm;if(pc.hp<=0)setState(pc,2,p);else if(pc.hp<pc.D.hp*.5)setState(pc,1,p);};
 return{pieces,root,
  // a bullet struck solid box si at p: chew the cover if it is destructible
  hit(si,dm,p){const pc=bySi.get(si);if(!pc)return null;hurt(pc,dm*pc.D.bul,p);return pc;},
  blast(p,r,dm){for(const pc of pieces){if(pc.state>=2)continue;const d=Math.hypot(pc.d.x-p.x,pc.d.z-p.z);if(d>r+1.2)continue;hurt(pc,dm*3*(1-Math.max(0,d-1.2)/r),p);}},
  surf(si){const pc=bySi.get(si);return pc?pc.D.surf:null;},
  intact(){return pieces.filter(p=>p.state<2).length;},
  dispose(){scene.remove(root);}};}
