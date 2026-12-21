// NOVA ARENA — the SKIFF light buggy: arcade four-wheel physics on the collision world (wheels sample the ground and
// ramps, the body pitches and rolls to the terrain, walls deflect it, jump pads and man cannons throw it), twin
// nose-mounted ion guns, a hull that takes explosion and gunfire damage and respawns at its pad, and splatter kills.
import * as THREE from '../vendor/three.module.min.js';
import {roundBox} from '../js/kit3d/rbox.js';
import {V,cl,damp,wrapA} from './util.js';

export const CAR={hp:450,acc:17,max:23,rev:8,turn:1.9,grip:7,respawn:25,rate:.11,dmg:9,speed:85};
const std=o=>new THREE.MeshStandardMaterial(o);
let MS=null;function mats(){if(MS)return MS;MS={hull:std({color:0x6f7684,roughness:.35,metalness:.7}),dark:std({color:0x1b1e24,roughness:.6,metalness:.5}),tire:std({color:0x15161a,roughness:.95,metalness:0}),
 rim:std({color:0xa8aeb8,roughness:.25,metalness:1}),seat:std({color:0x3a2a24,roughness:.8,metalness:.1}),glass:new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,2.4,1.9)})};return MS;}

export class Skiff{
 constructor(scene,team,p,yaw,glow){const M=mats();this.team=team;this.home={p:p.clone(),yaw};this.root=new THREE.Group();scene.add(this.root);
  const body=this.body=new THREE.Group();this.root.add(body);const add=(g,m,x,y,z,rx=0,ry=0,rz=0,par=body)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;par.add(o);return o;};
  const tm=std({color:new THREE.Color(glow).multiplyScalar(.6),roughness:.3,metalness:.6,emissive:new THREE.Color(glow),emissiveIntensity:.6});this.tm=tm;
  add(roundBox(1.5,.32,3.1,.08),M.hull,0,.62,0);add(roundBox(1.2,.22,1.1,.06),M.hull,0,.82,-1.05,-.22);add(roundBox(1.3,.2,.8,.06),M.dark,0,.9,1.15);
  add(roundBox(1.56,.05,2.6,.02),tm,0,.79,0);add(roundBox(.5,.5,.1,.04),M.seat,0,1.12,.42,-.25);add(roundBox(.55,.12,.55,.04),M.seat,0,.86,.2);
  // roll cage
  const tube=(a,b,r=.035)=>{const d=new V().subVectors(b,a),L=d.length();const g=new THREE.CylinderGeometry(r,r,L,8);const o=new THREE.Mesh(g,M.dark);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());o.castShadow=true;body.add(o);};
  for(const sx of[-1,1]){tube(new V(sx*.62,.8,.75),new V(sx*.5,1.55,.45));tube(new V(sx*.5,1.55,.45),new V(sx*.45,1.5,-.25));tube(new V(sx*.45,1.5,-.25),new V(sx*.62,.85,-.7));}
  tube(new V(-.5,1.55,.45),new V(.5,1.55,.45));tube(new V(-.45,1.5,-.25),new V(.45,1.5,-.25));
  // twin ion guns on the nose
  this.guns=[];for(const sx of[-1,1]){const g=new THREE.Group();g.position.set(sx*.42,1.0,-1.35);body.add(g);add(new THREE.CylinderGeometry(.07,.08,.6,10),M.dark,0,0,-.2,Math.PI/2,0,0,g);
   add(new THREE.CylinderGeometry(.04,.04,.12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(.6,3,1.8)}),0,0,-.52,Math.PI/2,0,0,g);this.guns.push(g);}
  for(const sx of[-1,1])add(new THREE.BoxGeometry(.22,.08,.04),M.glass,sx*.5,.7,-1.56);
  // wheels on short swing arms
  this.wheels=[];for(const[x,z]of[[-.92,-1.2],[.92,-1.2],[-.92,1.15],[.92,1.15]]){const w=new THREE.Group();w.position.set(x,.45,z);this.root.add(w);const spin=new THREE.Group();w.add(spin);
   add(new THREE.CylinderGeometry(.45,.45,.34,20),M.tire,0,0,0,0,0,Math.PI/2,spin);add(new THREE.CylinderGeometry(.26,.26,.36,12),M.rim,0,0,0,0,0,Math.PI/2,spin);
   for(let k=0;k<5;k++)add(new THREE.BoxGeometry(.37,.06,.06),M.dark,0,Math.cos(k*1.26)*.18,Math.sin(k*1.26)*.18,k*1.26,0,0,spin);
   this.wheels.push({g:w,spin,x,z,front:z<0,h:0});}
  this.pos=new V();this.vel=new V();this.reset();}
 reset(){this.pos.copy(this.home.p);this.yaw=this.home.yaw;this.vel.set(0,0,0);this.pitch=this.roll=0;this.hp=this.maxHp=CAR.hp;this.alive=true;this.driver=null;this.respawnT=0;this.air=false;this.fireCD=0;this.gi=0;this.steer=0;this.root.visible=true;this.burn=0;this.root.position.copy(this.pos);}
 get fwd(){return new V(-Math.sin(this.yaw),0,-Math.cos(this.yaw));}
 // ground height under a local (x,z) point
 _gh(W,lx,lz){const c=Math.cos(this.yaw),s=Math.sin(this.yaw);const x=this.pos.x+lx*c+lz*s,z=this.pos.z-lx*s+lz*c;return W.groundBelow(x,this.pos.y+1.1,z,0);}
 // in: {thr -1..1, steer -1..1, brake}; returns hit-wall impact speed (for sounds)
 step(dt,W,inp,pads){if(!this.alive)return 0;const f=this.fwd,r=new V(-f.z,0,f.x);let fs=this.vel.dot(f),ls=this.vel.dot(r);let impact=0;
  if(!this.air){const want=inp.thr>0?CAR.max:inp.thr<0?-CAR.rev:0;if(inp.thr!==0&&Math.sign(want)!==Math.sign(fs)&&Math.abs(fs)>1)fs+=Math.sign(want)*CAR.acc*1.6*dt;else if(inp.thr!==0)fs+=cl(want-fs,-CAR.acc*dt,CAR.acc*dt);else fs*=Math.exp(-dt*.9);
   if(inp.brake)fs*=Math.exp(-dt*3);ls*=Math.exp(-dt*CAR.grip*(inp.brake?.35:1));this.steer=damp(this.steer,inp.steer,8,dt);
   this.yaw+=this.steer*CAR.turn*cl(Math.abs(fs)/6,0,1)*Math.sign(fs||1)*dt;const nf=this.fwd,nr=new V(-nf.z,0,nf.x);this.vel.set(nf.x*fs+nr.x*ls,this.vel.y,nf.z*fs+nr.z*ls);}
  this.vel.y-=22*dt;
  // move with wall checks (try full, then each axis)
  const nx=this.pos.x+this.vel.x*dt,nz=this.pos.z+this.vel.z*dt,y=this.pos.y+.55;const ok=(x,z)=>W.free(x,y,z,1.05,1.1);
  if(ok(nx,nz)){this.pos.x=nx;this.pos.z=nz;}else{impact=Math.hypot(this.vel.x,this.vel.z);if(ok(nx,this.pos.z)){this.pos.x=nx;this.vel.z*=-.2;}else if(ok(this.pos.x,nz)){this.pos.z=nz;this.vel.x*=-.2;}else{this.vel.x*=-.3;this.vel.z*=-.3;}}
  this.pos.y+=this.vel.y*dt;
  // suspension: four ground samples -> height, pitch, roll
  const h=this.wheels.map(w=>{const g=this._gh(W,w.x,w.z);w.h=g;return g;});const gAvg=(h[0]+h[1]+h[2]+h[3])/4,gMax=Math.max(...h);
  if(this.pos.y<=gMax+.02&&this.vel.y<=.5){this.pos.y=Math.max(this.pos.y,gAvg);if(this.pos.y<gMax-.4)this.pos.y=gMax-.4;if(this.vel.y<0){impact=Math.max(impact,-this.vel.y*.6);this.vel.y=0;}this.air=false;}else this.air=this.pos.y>gMax+.15;
  if(!this.air){const tp=Math.atan2((h[2]+h[3])-(h[0]+h[1]),2*2.35),tr=Math.atan2((h[1]+h[3])-(h[0]+h[2]),2*1.84);this.pitch=damp(this.pitch,cl(tp,-.6,.6),10,dt);this.roll=damp(this.roll,cl(tr,-.5,.5),10,dt);}
  else{this.pitch=damp(this.pitch,cl(-this.vel.y*.03,-.4,.4),2,dt);}
  // pads and cannons throw the buggy too
  if(!this.padCD||this.padCD<0){for(const p of pads){if(Math.hypot(this.pos.x-p.x,this.pos.z-p.z)<1.8&&Math.abs(this.pos.y-p.y)<.6){this.vel.set(p.vx,p.vy,p.vz);this.pos.y+=.1;this.air=true;this.padCD=1;this.launched=true;break;}}}else this.padCD-=dt;
  this.fireCD-=dt;
  // visuals
  this.root.position.copy(this.pos);this.root.rotation.set(0,this.yaw,0);this.body.rotation.set(-this.pitch,0,this.roll);this.body.position.y=Math.sin(performance.now()*.03)*.01*Math.min(1,Math.abs(fs)/10);
  for(let i=0;i<4;i++){const w=this.wheels[i];w.spin.rotation.x-=fs*dt/.45;w.g.rotation.y=w.front?this.steer*.45:0;const loc=cl(w.h-this.pos.y,-.35,.3);w.g.position.y=.45+(this.air?-.15:loc*.8);}
  return impact;}
 muzzle(o){const g=this.guns[this.gi=(this.gi+1)%2];g.updateWorldMatrix(true,false);return o.set(0,0,-.55).applyMatrix4(g.matrixWorld);}
 seat(o){this.body.updateWorldMatrix(true,false);return o.set(0,.62,.22).applyMatrix4(this.body.matrixWorld);}
}
