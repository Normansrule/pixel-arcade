// ABYSS DIVER — the Blender-built wildlife (abyss/sea.js rigs): SCYTHEFIN reef sharks that circle and charge,
// DRIFTWING mantas gliding over the shoals and the plateau, INKWEAVER octopuses that ink and jet away, LANTERNJAW
// anglerfish whose lures light the deep, and new bodies for the SHELLBACK turtles that life.js steers.
import * as THREE from '../vendor/three.module.min.js';
import {cl,lerp,sm,mulberry} from './util.js';
import {heightAt} from './world.js';
import {makeShark,makeManta,makeTurtle,makeOctopus,makeAngler} from './sea.js';

const V=THREE.Vector3,TAU=Math.PI*2,UP=new V(0,1,0);
const wrap=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a;};
function glowTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}

export class Fauna{
 constructor(scene,diff,cave){this.scene=scene;this.diff=diff;this.cave=cave;this.R=mulberry(4242);this.list=[];this.t=0;this.tmp=new V();this.tmp2=new V();this.q=new THREE.Quaternion();this.inks=[];
  const R=this.R,add=(kind,rig,home,o={})=>{rig.root.position.copy(home);rig.root.rotation.order='YXZ';scene.add(rig.root);const c=Object.assign({kind,rig,home:home.clone(),pos:rig.root.position,vel:new V(R()-.5,0,R()-.5),state:'patrol',t:R()*20,cd:0,scare:0,yaw:R()*TAU,pitch:0,ang:R()*TAU,size:rig.len*.6,visR:90},o);this.list.push(c);return c;};
  const at=(x,z,up)=>new V(x,Math.min(heightAt(x,z)+up,-4),z);
  // SCYTHEFIN: three reef sharks, each with a hunting ground
  for(const[x,z,col]of[[62,-212,0x52687a],[-18,172,0x5a5a62],[96,-66,0x4a6070]])add('scythefin',makeShark({scale:1.25,top:col}),at(x,z,6),{rad:16+R()*10,visR:110});
  // DRIFTWING: mantas gliding in wide loops
  for(const[x,z,s]of[[48,-52,1.6],[-62,-196,1.5],[38,-232,1.2],[78,188,1.7],[-84,158,1.4]])add('driftwing',makeManta({scale:s}),at(x,z,12),{rad:26+R()*16,dir:R()<.5?1:-1,visR:130});
  // INKWEAVER: octopuses at the wreck, in the grotto and on the reef
  const oct=[[-50,74],[-70,46],[28,-34]];const cs=[0xb0442e,0xa85a3a,0x9a3a52,0xb8603a];
  oct.forEach(([x,z],i)=>add('inkweaver',makeOctopus({scale:1.35,col:cs[i]}),new V(x,heightAt(x,z)+.15,z),{state:'sit',visR:70}));
  if(cave){const p=cave.floorAt(.56);add('inkweaver',makeOctopus({scale:1.45,col:cs[3]}),new V(p.x,p.y+.15,p.z),{state:'sit',visR:60,inCave:1});}
  // LANTERNJAW: anglers in the Lumen Hollow and the Drop
  this.glow=glowTex();
  for(const[x,z,s,g]of[[-125,-140,1.6,0x8afff0],[-108,-122,1.3,0xb0ff9a],[-142,-156,1.4,0x9ad8ff],[232,-96,2,0x8afff0],[204,104,1.8,0xffc87a],[244,40,2.2,0x9ad8ff]]){
   const rig=makeAngler({scale:s,glow:g});const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:this.glow,color:g,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.9}));sp.scale.setScalar(.62);sp.position.set(.5,.16,0);rig.lure.add(sp);
   add('lanternjaw',rig,at(x,z,2.5),{rad:6,visR:85,sprite:sp});}
  // ink clouds
  const im=new THREE.SpriteMaterial({map:this.glow,color:0x05040a,transparent:true,depthWrite:false,opacity:.8});this.inkMat=im;
  for(let i=0;i<24;i++){const s=new THREE.Sprite(im.clone());s.visible=false;scene.add(s);this.inks.push({s,t:0,v:new V()});}}
 /* give the SHELLBACK turtles (steered by life.js) their Blender bodies */
 dressTurtles(life){this.turtles=[];for(const c of life.turtles){const rig=makeTurtle({scale:2.3});rig.root.rotation.y=-Math.PI/2;c.g.add(rig.root);this.scene.add(c.g);this.turtles.push({c,rig,last:c.pos.clone()});}
  life.tBody.visible=false;life.tFront.visible=false;life.tBody.frustumCulled=true;}
 setLOD(low){this.low=low;for(const c of this.list){c.baseR=c.baseR||c.visR;c.visR=c.baseR*(low?.65:1);c.rig.root.traverse(o=>{if(o.isMesh)o.castShadow=!low;});}}
 ink(p){let n=0;for(const k of this.inks){if(k.t>0)continue;k.t=4+this.R()*2;k.s.visible=true;k.s.position.copy(p).add(this.tmp.set(this.R()-.5,this.R()-.3,this.R()-.5).multiplyScalar(1.2));k.v.set(this.R()-.5,this.R()*.4,this.R()-.5).multiplyScalar(2.2);k.s.scale.setScalar(.5);if(++n>=9)break;}}
 /* how thick the ink is at the player (0..1) */
 inkAt(p){let k=0;for(const c of this.inks){if(c.t<=0)continue;const r=c.s.scale.x*.5;const d=c.s.position.distanceTo(p);if(d<r)k=Math.max(k,(1-d/r)*Math.min(1,c.t/2));}return k;}
 scare(p,r,t){let n=0;for(const c of this.list){if(c.kind!=='scythefin')continue;if(c.pos.distanceTo(p)<r){if(c.state==='charge'||c.state==='circle')n++;c.scare=t;c.state='flee';c.cd=12;}}return n;}
 knife(p,dir){let n=0;for(const c of this.list){const v=this.tmp.copy(c.pos).sub(p);const d=v.length();if(d>4.2||v.normalize().dot(dir)<.3)continue;
  if(c.kind==='scythefin'){c.scare=7;c.state='flee';c.cd=10;n++;}else if(c.kind==='inkweaver'&&c.state==='sit'){this.jet(c,p);}else if(c.kind==='lanternjaw'){c.cd=6;c.flee=3;n++;}}return n;}
 jet(c,from){c.state='jet';c.st=0;c.cd=6;const away=this.tmp2.copy(c.pos).sub(from);away.y=0;if(away.lengthSq()<.01)away.set(1,0,0);away.normalize();
  if(c.pos.distanceTo(c.home)>18)away.copy(c.home).sub(c.pos).setY(0).normalize();c.vel.copy(away).multiplyScalar(8);c.vel.y=2.2;this.ink(c.pos);this.G&&this.G.inked&&this.G.inked(c);}
 targets(){return this.list.map(c=>({kind:c.kind,pos:c.pos,size:c.size}));}
 orient(c,dt,turnK=2.2,bank=.6){const v=c.vel,h=Math.hypot(v.x,v.z);if(h<.05)return 0;const yaw=Math.atan2(-v.z,v.x);const dy=wrap(yaw-c.yaw);c.yaw+=dy*Math.min(1,dt*turnK);const pit=Math.atan2(v.y,h);c.pitch+=(cl(pit,-.6,.6)-c.pitch)*Math.min(1,dt*2);
  const r=c.rig.root;r.rotation.set(cl(-dy*bank,-.5,.5),c.yaw,c.pitch,'YXZ');return cl(dy*3,-1,1);}
 step(dt,P,G){this.t+=dt;this.G=G;const D=this.diff,pp=P.pos;
  for(const c of this.list){const dist=c.pos.distanceTo(pp);const vis=dist<c.visR;c.rig.root.visible=vis;c.dist=dist;const far=!vis&&((this.t*7|0)+c.home.x|0)%5;if(far)continue;const sdt=vis?dt:dt*5;c.t+=sdt;
   if(c.cd>0)c.cd-=sdt;
   if(c.kind==='scythefin')this.shark(c,sdt,P,G,dist,vis);else if(c.kind==='driftwing')this.manta(c,sdt,vis);else if(c.kind==='inkweaver')this.octo(c,sdt,P,G,dist,vis);else this.angler(c,sdt,P,G,dist,vis);}
  if(this.turtles)for(const T of this.turtles){const c=T.c;const d=c.pos.distanceTo(pp);T.rig.root.visible=d<95;if(!T.rig.root.visible)continue;const sp=c.vel.length();T.rig.update(dt,sp,{look:c.state==='curious'?.6*Math.sin(c.t*.5):0});}
  for(const k of this.inks){if(k.t<=0)continue;k.t-=dt;k.v.multiplyScalar(Math.exp(-dt*1.2));k.s.position.addScaledVector(k.v,dt);const s=k.s.scale.x+dt*(2.6-k.s.scale.x*.25);k.s.scale.setScalar(s);k.s.material.opacity=Math.min(.85,k.t*.35);if(k.t<=0)k.s.visible=false;}}
 shark(c,dt,P,G,dist,vis){const D=this.diff;const safe=G.safe||P.inSub&&false;const nearPod=Math.hypot(P.pos.x,P.pos.z)<16&&P.depth<12;const caveK=this.cave?this.cave.inside(P.pos):0;
  let target=this.tmp,sp=4.2*D.speed,open=0;
  if(c.scare>0){c.scare-=dt;c.state='flee';if(c.scare<=0)c.state='patrol';}
  const canHunt=G.app==='play'&&!safe&&!nearPod&&caveK<.3&&P.depth>4&&!G.god2;
  if(c.state==='patrol'){c.ang+=dt*sp/c.rad;target.set(c.home.x+Math.cos(c.ang)*c.rad,0,c.home.z+Math.sin(c.ang)*c.rad);target.y=Math.min(heightAt(target.x,target.z)+5+Math.sin(c.t*.3)*2.5,-4);
   const nr=24*D.notice*(P.light?1.2:1)*(P.inSub?1.3:1);if(canHunt&&dist<nr&&c.cd<=0){c.state='circle';c.st=0;G.alert&&G.alert('SCYTHEFIN',c);}}
  else if(c.state==='circle'){c.st+=dt;const a=c.t*.9;target.set(P.pos.x+Math.cos(a)*8,P.pos.y+1.2,P.pos.z+Math.sin(a)*8);sp=7*D.speed;if(!canHunt||dist>55)c.state='patrol';else if(c.st>4.8/D.notice){c.state='charge';c.st=0;G.sharkCharge&&G.sharkCharge(c);}}
  else if(c.state==='charge'){c.st+=dt;target.copy(P.pos);sp=(P.inSub?8.5:10.2)*D.speed;open=dist<9?1:.2;
   if(dist<(P.inSub?4.4:2.4)){G.hurt(P.inSub?7*D.dmg:18*D.dmg,'SCYTHEFIN',c.pos);c.state='retreat';c.st=0;c.cd=7;open=1;}else if(!canHunt||c.st>7){c.state='retreat';c.st=0;c.cd=5;}}
  else if(c.state==='retreat'||c.state==='flee'){c.st=(c.st||0)+dt;target.copy(c.pos).add(this.tmp2.copy(c.pos).sub(P.pos).setY(0).setLength(30));target.y=c.pos.y+2;sp=(c.state==='flee'?13:8)*D.speed;if(c.state==='retreat'&&c.st>6)c.state='patrol';}
  const want=this.tmp2.copy(target).sub(c.pos);if(want.lengthSq()>1e-4)want.normalize();if(c.home.distanceTo(c.pos)>90)want.add(this.tmp.copy(c.home).sub(c.pos).normalize().multiplyScalar(.8)).normalize();
  const fy=heightAt(c.pos.x,c.pos.z);if(c.pos.y<fy+1.8)want.y+=1;if(c.pos.y>-3)want.y-=1;
  c.vel.lerp(want.multiplyScalar(sp),Math.min(1,dt*(c.state==='charge'?2.6:1.6)));c.pos.addScaledVector(c.vel,dt);if(c.pos.y<fy+1.2)c.pos.y=fy+1.2;
  if(!vis)return;const turn=this.orient(c,dt,c.state==='charge'?4:2.4);c.rig.update(dt,c.vel.length(),{open,turn,pitch:c.pitch});}
 manta(c,dt,vis){c.ang+=dt*c.dir*3.4/c.rad;const x=c.home.x+Math.cos(c.ang)*c.rad,z=c.home.z+Math.sin(c.ang)*c.rad;const ty=Math.min(heightAt(x,z)+10+Math.sin(c.t*.15)*5,-6);
  const want=this.tmp.set(x,ty,z).sub(c.pos);c.vel.lerp(want.multiplyScalar(.8).clampLength(0,4.2),Math.min(1,dt*.8));c.pos.addScaledVector(c.vel,dt);
  if(!vis)return;const turn=this.orient(c,dt,1.4,1.2);c.rig.update(dt,c.vel.length(),{bank:-turn*.3});}
 octo(c,dt,P,G,dist,vis){const r=c.rig.root;
  if(c.state==='sit'){c.vel.multiplyScalar(Math.exp(-dt*3));if(G.app==='play'&&dist<5.2&&!P.inSub&&c.cd<=0)this.jet(c,P.pos);
   const fy=heightAt(c.pos.x,c.pos.z)+.15;c.pos.y+=(fy-c.pos.y)*Math.min(1,dt*2);
   this.q.setFromAxisAngle(UP,c.yaw);r.quaternion.slerp(this.q,Math.min(1,dt*2));if(vis)c.rig.update(dt,.3,{sit:1,jet:0});return;}
  c.st+=dt;c.vel.multiplyScalar(Math.exp(-dt*(c.st<2?.6:2)));c.vel.y-=dt*1.2;c.pos.addScaledVector(c.vel,dt);const fy=heightAt(c.pos.x,c.pos.z)+.15;if(c.pos.y<fy){c.pos.y=fy;c.vel.y=0;}
  if(this.cave&&c.inCave)this.cave.collide(c.pos,.6);
  const sp=c.vel.length();if(sp>.4){const d=this.tmp.copy(c.vel).normalize();this.q.setFromUnitVectors(UP,d);r.quaternion.slerp(this.q,Math.min(1,dt*5));c.yaw=Math.atan2(-c.vel.z,c.vel.x);}
  if(c.st>3.2&&c.pos.y<fy+.4){c.state='sit';}
  if(vis)c.rig.update(dt,sp,{jet:c.st<2.2?1:0,sit:c.st>2.4?1:0});}
 angler(c,dt,P,G,dist,vis){const D=this.diff;let open=.15;c.flee=Math.max(0,(c.flee||0)-dt);
  const lured=G.app==='play'&&dist<15&&(P.light||P.inSub)&&!P.inSub&&c.flee<=0;let target=this.tmp;
  if(lured){target.copy(P.pos);}else{c.ang+=dt*.25;target.set(c.home.x+Math.cos(c.ang)*c.rad,0,c.home.z+Math.sin(c.ang)*c.rad);target.y=heightAt(target.x,target.z)+2.4+Math.sin(c.t*.4);}
  if(c.flee>0)target.copy(c.pos).add(this.tmp2.copy(c.pos).sub(P.pos).setLength(10));
  if(c.snap>0){c.snap-=dt;open=1;}
  if(G.app==='play'&&!P.inSub&&dist<3.4*c.rig.rig.scale.x&&c.cd<=0&&!G.safe){c.snap=.45;c.cd=3.6;c.vel.add(this.tmp2.copy(P.pos).sub(c.pos).setLength(7));if(dist<2.6*c.rig.rig.scale.x)G.hurt(14*D.dmg,'LANTERNJAW',c.pos);}
  const want=this.tmp2.copy(target).sub(c.pos);const wl=want.length();if(wl>.01)want.multiplyScalar(1/wl);const sp=(lured?1.9:.9)*(c.flee>0?3:1)*Math.min(1,wl/3+.2);c.vel.lerp(want.multiplyScalar(sp),Math.min(1,dt*1.2));c.pos.addScaledVector(c.vel,dt);
  const fy=heightAt(c.pos.x,c.pos.z);if(c.pos.y<fy+1)c.pos.y=fy+1;if(lured&&c.pos.distanceTo(c.home)>40)c.flee=4;
  if(!vis)return;if(c.vel.lengthSq()>.01)this.orient(c,dt,1.5,.3);else{}c.rig.update(dt,c.vel.length(),{open});c.sprite.material.opacity=.55+.2*Math.sin(this.t*2.3+c.home.x);}
}
