// NIGHTFALL — the undead: shamblers, sprinters, ironclad brutes, lurkers (the four-legged runners of a hollow night) and
// the Gravekeeper boss. Bodies are the Blender undead (corpse.js); the rig is procedural: a lurching, foot-dragging walk,
// sprints, a four-legged gallop, board-tearing, window climbing, swipes, directional staggers, knee buckles, a crawl once a
// leg is shot away, torn-off arms and heads, and a ragdoll-ish fall (topple, crumple or blast) before the ash dissolve.
import * as THREE from '../vendor/three.module.min.js';
import {buildCorpse,gib,disposeGib} from './corpse.js';
const V=THREE.Vector3,R=Math.random,TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const angDiff=(a,b)=>((b-a+Math.PI*3)%TAU)-Math.PI;
const ZTOP=1.25,ZCLAW=1.3;// undead clamber onto props up to ZTOP m and claw at feet up to ZCLAW m above their own

export const ZT={
 walker:{name:'SHAMBLER',kit:'shambler',r:.32,reach:1.25,dmg:1,atk:.95,hit:.48,tear:1.15},
 runner:{name:'SPRINTER',kit:'runner',r:.3,reach:1.3,dmg:1,atk:.7,hit:.3,tear:.75},
 brute:{name:'IRONCLAD',kit:'brute',r:.42,reach:1.45,dmg:1.6,atk:1.1,hit:.6,tear:.9},
 lurker:{name:'LURKER',kit:'runner',r:.34,reach:1.35,dmg:.75,atk:.6,hit:.24,tear:.5},
 boss:{name:'THE GRAVEKEEPER',kit:'brute',r:.85,reach:3.0,dmg:1,atk:1.7,hit:.95,tear:.3}};
let NID=0;const T0=new V(),T1=new V(),T2=new V();
// hit spheres from bone transforms: bone, local offset, radius, part
const HIT=[['head',0,.1,.02,.15,'head'],['chest',0,.12,0,.26,'body'],['spine',0,0,0,.2,'body'],['hips',0,-.05,0,.2,'body'],['knL',0,-.12,0,.12,'legL'],['knR',0,-.12,0,.12,'legR'],['thL',0,-.2,0,.13,'legL'],['thR',0,-.2,0,.13,'legR'],
 ['elL',0,-.12,0,.08,'armL'],['elR',0,-.12,0,.08,'armR']];

export class Zombie{
 constructor(type,o,G){this.id=NID++;this.type=type;this.def=ZT[type];this.gait=o.gait??(type==='runner'||type==='lurker'?2:0);this.hpMax=this.hp=o.hp;this.speed=o.speed;this.dmg=o.dmg*this.def.dmg;
  const sc=type==='boss'?2.05:type==='brute'?1.16:type==='runner'?.92+R()*.08:type==='lurker'?.95:.93+R()*.14;
  this.rig=buildCorpse(this.def.kit,{scale:sc,eye:type==='boss'?new THREE.Color(3.6,2.3,.6):type==='lurker'?new THREE.Color(.6,2.6,3.4):undefined,pal:type==='boss'?{1:0x1e1c1a,2:0x1a1816,5:0x2a241e,0:0x6a7a6a}:undefined});
  this.root=this.rig.root;this.B=this.rig.bones;this.U=this.rig.U;
  this.pos=new V().copy(o.pos);this.vel=new V();this.yaw=o.yaw??R()*TAU;this.state=o.state||'rise';this.st=0;this.alive=true;this.deadT=0;this.win=o.win||null;this.phase=R()*TAU;this.flinch=0;this.flinchV=0;this.headSnap=0;this.flash=0;
  this.armStyle=R();this.limp=.45+R()*.45;this.limpSide=R()<.5?1:-1;this.tilt=(R()-.5)*.5;this.atkT=0;this.atkHit=false;this.target=null;this.losT=R()*.3;this.see=false;this.groanT=1+R()*5;this.tearT=0;this.wait=0;this.stuckT=0;this.lastPos=this.pos.clone();this.knock=new V();this.y=0;
  this.crawl=false;this.limbHp={legL:this.hpMax*.42,legR:this.hpMax*.42,armL:this.hpMax*.3,armR:this.hpMax*.3};this.stag=0;this.stagS=1;this.buckle=0;this.twist=0;this.gibs=[];
  this.armor=null;if(type==='brute'){this.armor={helm:this.hpMax*.28,plate:this.hpMax*.4};this.addArmor();}
  if(type==='boss'){this.addBossGear();this.slamCd=3;this.chargeCd=6;this.charging=0;}
  this.root.position.copy(this.pos);this.root.rotation.y=this.yaw;if(this.state==='rise'){this.root.position.y=-1.8;}this.sph=null;}
 get r(){return this.def.r;}
 addArmor(){const M=new THREE.MeshStandardMaterial({color:0x5a5850,roughness:.45,metalness:.85});M.envMapIntensity=.6;const M2=new THREE.MeshStandardMaterial({color:0x1a1a1a,roughness:.3,metalness:.6});
  const helm=new THREE.Group();const hb=new THREE.Mesh(new THREE.BoxGeometry(.27,.3,.28),M);hb.position.set(0,.11,.02);helm.add(hb);const vis=new THREE.Mesh(new THREE.BoxGeometry(.2,.04,.02),new THREE.MeshBasicMaterial({color:new THREE.Color(3,1.1,.2)}));vis.position.set(0,.13,.165);helm.add(vis);
  const rim=new THREE.Mesh(new THREE.BoxGeometry(.29,.04,.3),M2);rim.position.set(0,-.03,.02);helm.add(rim);this.B.head.add(helm);
  const plate=new THREE.Group();const pf=new THREE.Mesh(new THREE.BoxGeometry(.5,.4,.06),M);pf.position.set(0,.1,.2);pf.rotation.x=-.08;plate.add(pf);const pb=pf.clone();pb.position.z=-.17;plate.add(pb);for(const s of[-1,1]){const st=new THREE.Mesh(new THREE.BoxGeometry(.05,.06,.38),M2);st.position.set(s*.16,.3,0);plate.add(st);}
  for(const s of[-1,1]){const pad=new THREE.Mesh(new THREE.SphereGeometry(.14,10,6,0,TAU,0,1.3),M);pad.position.set(s*.25,.22,0);pad.rotation.z=s*-.5;plate.add(pad);}this.B.chest.add(plate);
  for(const m of[helm,plate])m.traverse(o=>{if(o.isMesh){o.castShadow=true;}});this.helm=helm;this.plate=plate;}
 addBossGear(){const wood=new THREE.MeshStandardMaterial({color:0x4a3220,roughness:.7}),iron=new THREE.MeshStandardMaterial({color:0x3a3a3a,roughness:.4,metalness:.9});
  const sh=new THREE.Group();const handle=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.3,8),wood);handle.position.y=-.35;sh.add(handle);const blade=new THREE.Mesh(new THREE.BoxGeometry(.26,.32,.03),iron);blade.position.y=-1.08;sh.add(blade);sh.rotation.x=1.2;sh.position.set(0,-.08,0);this.B.haR.add(sh);this.shovel=sh;
  const ln=new THREE.Group();const cage=new THREE.Mesh(new THREE.CylinderGeometry(.07,.08,.16,8,1,true),iron);ln.add(cage);const glass=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2,.6)}));ln.add(glass);
  const hook=new THREE.Mesh(new THREE.TorusGeometry(.04,.008,6,12),iron);hook.position.y=.12;ln.add(hook);ln.position.set(0,-.22,0);this.B.haL.add(ln);this.lantern=ln;sh.traverse(o=>o.isMesh&&(o.castShadow=true));
  // a long gravedigger's coat and a wide hat
  const coatM=new THREE.MeshStandardMaterial({color:0x221d18,roughness:.95,side:THREE.DoubleSide});const coat=new THREE.Mesh(new THREE.CylinderGeometry(.2,.34,.75,14,1,true),coatM);coat.position.set(0,-.38,0);coat.castShadow=true;this.B.hips.add(coat);this.coat=coat;
  const hat=new THREE.Group();const brim=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.02,16),coatM);brim.position.y=.2;const crown=new THREE.Mesh(new THREE.CylinderGeometry(.1,.125,.16,12),coatM);crown.position.y=.28;hat.add(brim,crown);this.B.head.add(hat);}
 spheres(){const h=this.rig;if(!this.sph)this.sph=HIT.map(e=>({p:new V(),r:e[4],part:e[5]}));h.root.updateMatrixWorld(true);const sc=h.scale;
  HIT.forEach((e,k)=>{const s=this.sph[k];const lost=e[5]!=='body'&&e[5]!=='head'&&(e[0]==='knL'&&h.lost.knL||e[0]==='knR'&&h.lost.knR||e[0]==='elL'&&h.lost.elL||e[0]==='elR'&&h.lost.elR)||e[0]==='head'&&h.lost.head;
   s.p.set(e[1],e[2],e[3]).applyMatrix4(this.B[e[0]].matrixWorld);s.r=lost?0:e[4]*sc;});return this.sph;}
 lowK(){return this.crawl?.34:this.type==='lurker'?.62:1;}
 center(out=new V()){const s=this.rig.scale;return out.set(this.pos.x,this.pos.y+1.15*s*this.lowK(),this.pos.z);}
 head(out=new V()){const s=this.rig.scale;return out.set(this.pos.x,this.pos.y+(this.crawl?.5:this.type==='lurker'?1.0:1.65)*s,this.pos.z);}
 // returns {dmg applied, killed, armorHit}
 damage(G,amt,part,kind,dir){if(!this.alive)return{killed:false};let armorHit=null;const limb=part&&part!=='body'&&part!=='head'?part:null;if(limb)part=limb.startsWith('leg')?'leg':'body';
  if(this.armor&&kind!=='splash'&&kind!=='volt'&&kind!=='nuke'){if(part==='head'&&this.armor.helm>0){this.armor.helm-=amt;armorHit='helm';amt*=.15;if(this.armor.helm<=0)this.dropArmor(G,'helm',dir);}
   else if(part==='body'&&!limb&&this.armor.plate>0){this.armor.plate-=amt;armorHit='plate';amt*=.25;if(this.armor.plate<=0)this.dropArmor(G,'plate',dir);}}
  if(kind==='insta'&&this.type!=='boss')amt=this.hp+1;else if(kind==='insta')amt=Math.max(amt,this.hpMax*.06);
  if(limb==='armL'||limb==='armR')amt*=.7;
  this.hp-=amt;this.flash=.12;const k=amt/this.hpMax;const heavy=this.type==='boss'?.15:this.type==='brute'?.5:1;
  this.flinchV-=Math.min(3.5,k*14+(part==='head'?2:.6))*(this.type==='boss'?.2:1);if(part==='head')this.headSnap=1;
  // directional stagger: twist away from the hit, arms thrown out
  if(dir){const side=Math.cos(this.yaw)*dir.x-Math.sin(this.yaw)*dir.z;this.stagS=side>=0?1:-1;}
  if(k>.1||kind==='knife'||kind==='splash')this.stag=Math.min(1,this.stag+(kind==='knife'?.8:k*3)*heavy);
  if(part==='leg'){this.buckle=Math.min(1,this.buckle+.5*heavy+k);}
  if(dir&&this.type!=='boss'){this.knock.x+=dir.x*Math.min(2.5,k*4);this.knock.z+=dir.z*Math.min(2.5,k*4);}
  // limbs wear out and tear off
  if(this.type!=='boss'&&this.hp>0){if(limb&&this.limbHp[limb]!==undefined){this.limbHp[limb]-=amt;if(this.limbHp[limb]<=0)this.sever(G,limb,dir);}
   if(kind==='splash'&&R()<.4){const legs=['legL','legR'].filter(l=>this.limbHp[l]>0);if(legs.length&&R()<.6)this.sever(G,legs[(R()*legs.length)|0],dir);else this.sever(G,R()<.5?'armL':'armR',dir);}}
  if(this.hp<=0){this.die(G,kind,part,dir,amt);return{killed:true,armorHit,amt};}
  if(this.type==='boss'&&!this.enraged&&this.hp<this.hpMax*.4){this.enraged=true;G.onBossEnrage&&G.onBossEnrage(this);}
  return{killed:false,armorHit,amt};}
 // tear a limb away: legs make it crawl, arms just hang off
 sever(G,limb,dir){const bone={legL:'knL',legR:'knR',armL:'elL',armR:'elR',head:'head'}[limb];if(!bone||this.rig.lost[bone])return;this.limbHp[limb]=-1;
  const m=gib(this.rig,bone);if(!m)return;const d=dir||new V(R()-.5,0,R()-.5);const up=limb==='head'?4.5:2.5;
  G.fx.debris.add(m,new V(d.x*3+(R()-.5)*2,up+R()*2,d.z*3+(R()-.5)*2),new V((R()-.5)*14,(R()-.5)*14,(R()-.5)*14),limb==='head'?2.6:3.6,{r:.08,done:()=>disposeGib(m)});
  const at=this.B[{knL:'thL',knR:'thR',elL:'shL',elR:'shR',head:'neck'}[bone]];at.updateMatrixWorld(true);const wp=m.position.clone();
  G.fx.blood&&G.fx.blood(wp,d,limb==='head'?2:1.2);G.snd&&G.snd.splat&&G.snd.splat(wp);
  if(limb.startsWith('leg')&&this.alive){this.crawl=true;this.speed*=this.gait===2?.42:.6;this.state=this.state==='attack'?'chase':this.state;G.onCrawl&&G.onCrawl(this);}}
 dropArmor(G,which,dir){const m=which==='helm'?this.helm:this.plate;if(!m)return;const d=dir||new V(0,0,1);G.fx.debris.add(m,new V(d.x*3+(R()-.5)*2,3+R()*2,d.z*3+(R()-.5)*2),new V(R()*12,R()*12,R()*12),3,{r:.1});
  G.fx.sparks.burst(this.head(T0),20,6,[new THREE.Color(3,2.4,1.4),new THREE.Color(2.4,1.2,.3)],.05,.4,{grav:9});G.snd&&G.snd.clang(this.pos);if(which==='helm')this.helm=null;else this.plate=null;
  if(!this.helm&&!this.plate){this.enraged=true;}}
 die(G,kind,part,dir,amt=0){if(!this.alive)return;this.alive=false;this.hp=0;this.state='dead';this.deadT=0;
  // how it goes down: a head shot crumples, a heavy blow topples it away from the hit, a blast throws it
  this.fallDir=R()<.6?-1:1;if(dir){const fwd=Math.sin(this.yaw)*dir.x+Math.cos(this.yaw)*dir.z;this.fallDir=fwd>0?-1:1;}
  const big=amt>this.hpMax*.6;this.mode=kind==='splash'?'blast':part==='head'&&!big?'crumple':kind==='dawn'||kind==='nuke'?'crumple':'topple';if(this.crawl)this.mode='flat';
  this.rv=new V(dir?dir.x:0,0,dir?dir.z:0).multiplyScalar(kind==='splash'?5:big?2.4:1.2);if(kind==='splash')this.rv.y=4+R()*2;this.ry=this.y;this.ang=0;this.angV=(this.mode==='blast'?6:this.mode==='topple'?1.6+(big?1.5:0):.4)*(1+R()*.3);
  this.twistV=(R()-.5)*(this.mode==='blast'?8:2);this.limp2=[R(),R(),R(),R()];
  if(this.type!=='boss'&&kind==='bullet'&&part==='head'&&(big||R()<.35))this.sever(G,'head',dir);
  if(this.type!=='boss'&&kind==='splash'){if(R()<.5)this.sever(G,R()<.5?'armL':'armR',dir);if(R()<.4)this.sever(G,R()<.5?'legL':'legR',dir);}
  if(this.win&&this.win.busy===this)this.win.busy=null;this.killKind=kind;this.killPart=part;G.onZombieDeath&&G.onZombieDeath(this,kind,part);}

 /* ------------------------------ AI ------------------------------ */
 update(dt,G){this.st+=dt;this.flash=Math.max(0,this.flash-dt);this.U.uFlash.value=this.flash>0?this.flash*3.5:0;
  // flinch spring, stagger and knee buckle decay
  this.flinchV+=(-this.flinch*90-this.flinchV*11)*dt;this.flinch+=this.flinchV*dt;this.headSnap=Math.max(0,this.headSnap-dt*4);this.stag=Math.max(0,this.stag-dt*2.2);this.buckle=Math.max(0,this.buckle-dt*2.6);
  if(!this.alive){this.deadT+=dt;this.animDeath(dt,G);return;}
  const map=G.map;const s=this.state;let mx=0,mz=0,spd=this.speed*(this.enraged&&this.type!=='boss'?1.7:1)*(G.speedMul||1)*(1-this.stag*.6)*(1-this.buckle*.5);
  if(this.gait===0&&!this.crawl)spd*=.55+.75*Math.max(0,Math.sin(this.phase*2+.6));// the lurch: weight thrown forward each step
  this.groanT-=dt;if(this.groanT<=0){this.groanT=(this.gait===2?2:3.5)+R()*5;G.snd&&G.snd.groan(this.pos,this.type==='lurker'?'runner':this.type,this.gait);}
  if(s==='rise'){const k=Math.min(1,this.st/1.5);this.root.position.y=-1.8*(1-k*k*(3-2*k));if(this.st<1.3&&R()<.3)G.fx.dirt(T0.set(this.pos.x,0,this.pos.z),2);if(k>=1){this.root.position.y=0;this.state=this.win?'approach':'chase';this.st=0;}}
  else if(s==='approach'){const w=this.win;const dx=w.outPos.x-this.pos.x,dz=w.outPos.z-this.pos.z,d=Math.hypot(dx,dz);
   if(d<.45&&(!w.busy||w.busy===this||!w.busy.alive)){w.busy=this;this.state=w.boards>0?'tear':'climb';this.st=0;this.tearT=this.def.tear*.6;}
   else{if(w.busy&&w.busy!==this&&w.busy.alive&&d<1.6){this.wait+=dt;mx=0;mz=0;this.face(w.inPos.x,w.inPos.z,dt,4);}else if(map.descend(w.field,this.pos.x,this.pos.z,T1)&&(T1.x||T1.z)){mx=T1.x;mz=T1.z;}else if(d>.01){mx=dx/d;mz=dz/d;}}
   if(this.gait===0)spd*=.85;}
  else if(s==='tear'){const w=this.win;this.face(w.inPos.x,w.inPos.z,dt,6);this.pos.x+=(w.outPos.x-this.pos.x)*Math.min(1,dt*4);this.pos.z+=(w.outPos.z-this.pos.z)*Math.min(1,dt*4);
   // swipe through the window at anyone standing at it
   const tg=this.pickTarget(G);if(tg&&Math.hypot(tg.pos.x-w.inPos.x,tg.pos.z-w.inPos.z)<1.25&&this.atkT<=0&&!tg.downed&&!this.crawl){this.state='attack';this.st=0;this.atkHit=false;this.target=tg;this.atkFrom='tear';}
   else{this.tearT-=dt;if(this.tearT<=0){if(w.boards>0){G.tearBoard(w,this);this.tearT=this.def.tear*(this.gait===2?.8:1)*(this.crawl?1.6:1)*(.85+R()*.3);this.pull=1;}if(w.boards<=0){this.state='climb';this.st=0;}}}}
  else if(s==='climb'){const w=this.win;const dur=(this.type==='brute'?1.4:this.gait===2?.8:1.15)*(this.crawl?1.5:1);const k=Math.min(1,this.st/dur);const e=k*k*(3-2*k);
   this.pos.x=lerp(w.outPos.x,w.inPos.x,e);this.pos.z=lerp(w.outPos.z,w.inPos.z,e);this.y=Math.sin(k*Math.PI)*(this.crawl?.9:.75);this.face(w.inPos.x,w.inPos.z,dt,8);
   if(w.boards>0&&k<.35){this.state='tear';this.st=0;this.y=0;}else if(k>=1){this.y=0;this.state='chase';this.st=0;if(w.busy===this)w.busy=null;this.win=null;G.fx.dirt(T0.set(this.pos.x,.1,this.pos.z),4);}}
  else if(s==='chase'){const tg=this.pickTarget(G);this.target=tg;
   if(tg){const dx=tg.pos.x-this.pos.x,dz=tg.pos.z-this.pos.z,d=Math.hypot(dx,dz);this.losT-=dt;if(this.losT<=0){this.losT=.25+R()*.15;this.see=d<10&&map.los(this.pos.x,this.pos.y+1.5*this.lowK(),this.pos.z,tg.pos.x,(tg.y||0)+1.2,tg.pos.z);}
    if(this.type==='boss')this.bossThink(dt,G,tg,d);
    const reach=this.def.reach*(this.crawl?.75:1);
    if(d<reach*(this.type==='boss'?1:.92)&&this.atkT<=0&&!tg.downed&&(tg.y||0)-this.pos.y<(this.crawl?.6:ZCLAW)&&Math.abs(angDiff(this.yaw,Math.atan2(dx,dz)))<.9&&(this.type!=='boss'||!this.charging)&&this.stag<.5){this.state='attack';this.st=0;this.atkHit=false;this.atkFrom='chase';}
    else if(this.charging>0){mx=Math.sin(this.yaw);mz=Math.cos(this.yaw);spd=6.2;}
    else if(this.see||d<1.5){mx=dx/(d||1);mz=dz/(d||1);}
    else{const f=tg===G.player?G.fieldP:G.fieldA;if(f&&map.descend(f,this.pos.x,this.pos.z,T1)&&(T1.x||T1.z)){mx=T1.x;mz=T1.z;}else{mx=dx/(d||1);mz=dz/(d||1);}}
    // lurkers circle in before they pounce
    if(this.type==='lurker'&&d>2.5&&d<7&&this.see){const sg=(this.id&1)?1:-1;mx+=-dz/(d||1)*.55*sg;mz+=dx/(d||1)*.55*sg;const l=Math.hypot(mx,mz)||1;mx/=l;mz/=l;}
    if(d<reach*.6&&!tg.downed){mx*=.1;mz*=.1;}}
   else{this.wanderT=(this.wanderT||0)-dt;if(this.wanderT<=0){this.wanderT=2+R()*3;this.wa=R()*TAU;}mx=Math.sin(this.wa)*.4;mz=Math.cos(this.wa)*.4;}}
  else if(s==='attack'){const D=this.def;const tg=this.target;if(tg)this.face(tg.pos.x,tg.pos.z,dt,this.type==='boss'?2.5:7);const hitAt=D.hit*(this.gait===2?.85:1),dur=D.atk*(this.gait===2?.85:1);
   if(!this.atkHit&&this.st>=hitAt){this.atkHit=true;if(this.type==='boss'){G.bossSlam(this);}
    else if(tg&&!tg.downed){const dx=tg.pos.x-this.pos.x,dz=tg.pos.z-this.pos.z,d=Math.hypot(dx,dz);const reach=this.atkFrom==='tear'?2.1:D.reach*1.3*(this.crawl?.8:1);if(d<reach&&(tg.y||0)-this.pos.y<ZCLAW+.25&&Math.abs(angDiff(this.yaw,Math.atan2(dx,dz)))<1.3)G.hurt(tg,this.dmg*(this.crawl?.6:1),this);else G.snd&&G.snd.whiff(this.pos);}}
   if(this.atkFrom!=='tear'&&this.st<hitAt+.1&&this.type!=='boss'){const lunge=this.type==='lurker'?1.6:.35;mx=Math.sin(this.yaw)*lunge;mz=Math.cos(this.yaw)*lunge;}
   if(this.st>=dur){this.atkT=this.type==='boss'?1.2:.15+R()*.25;this.state=this.atkFrom==='tear'&&this.win?'tear':'chase';this.st=0;}}
  this.atkT=Math.max(0,this.atkT-dt);
  // integrate
  const acc=this.gait===2||this.charging>0?10:6;this.vel.x+=(mx*spd-this.vel.x)*Math.min(1,dt*acc);this.vel.z+=(mz*spd-this.vel.z)*Math.min(1,dt*acc);
  if(s!=='climb'&&s!=='rise'){this.pos.x+=(this.vel.x+this.knock.x)*dt;this.pos.z+=(this.vel.z+this.knock.z)*dt;this.knock.multiplyScalar(Math.exp(-dt*6));
   if(s!=='tear'&&s!=='approach'||!this.win){// climb low props (<=ZTOP) only while up on one or after a perched target, so normal pathing is untouched
    const up=this.type!=='boss'&&!this.crawl&&(this.pos.y>.02||!!this.target&&(this.target.y||0)>.2);map.collide(this.pos,this.def.r,up?ZTOP:undefined);
    const gy=up?map.floorAt(this.pos.x,this.pos.z,this.def.r*.6,ZTOP):0;this.pos.y=gy>this.pos.y?Math.min(gy,this.pos.y+dt*4.5):Math.max(gy,this.pos.y-dt*6);this.y=this.pos.y;}
   else this.collideOutside(map);
   const v=Math.hypot(this.vel.x,this.vel.z);if(v>.2&&s!=='attack'&&s!=='tear')this.face(this.pos.x+this.vel.x,this.pos.z+this.vel.z,dt,this.gait===2?9:5);
   // stuck detection: nudge sideways
   this.stuckT+=dt;if(this.stuckT>1.2){this.stuckT=0;if(this.lastPos.distanceTo(this.pos)<.25&&(s==='chase'||s==='approach')&&v>.1){this.knock.x+=(R()-.5)*3;this.knock.z+=(R()-.5)*3;}this.lastPos.copy(this.pos);}}
  if(this.charging>0){this.charging-=dt;if(map.blocked(Math.floor(this.pos.x+Math.sin(this.yaw)*1.2),Math.floor(this.pos.z+Math.cos(this.yaw)*1.2)))this.charging=0;}
  this.root.position.set(this.pos.x,(s==='rise'?this.root.position.y:this.y),this.pos.z);this.root.rotation.y=this.yaw;
  this.anim(dt,G);}
 collideOutside(map){// outside the walls: only walls/trees block (window tiles too)
  map.collide(this.pos,this.def.r);}
 face(tx,tz,dt,rate){const want=Math.atan2(tx-this.pos.x,tz-this.pos.z);const d=angDiff(this.yaw,want);this.yaw+=cl(d,-rate*dt,rate*dt);}
 pickTarget(G){let best=null,bd=1e9;for(const t of G.targets()){if(!t||t.downed||t.dead)continue;let d;const f=t===G.player?G.fieldP:G.fieldA;const i=G.map.idx(this.pos.x,this.pos.z);d=f&&i>=0&&f[i]>=0?f[i]*.5:Math.hypot(t.pos.x-this.pos.x,t.pos.z-this.pos.z)*1.4+(this.win?50:0);if(t===G.player)d-=1.5;if(d<bd){bd=d;best=t;}}return best;}
 bossThink(dt,G,tg,d){this.slamCd-=dt;this.chargeCd-=dt;if(this.charging>0)return;
  if(this.chargeCd<=0&&d>7&&this.see){this.charging=1.6;this.chargeCd=(this.enraged?5:8)+R()*2;this.face(tg.pos.x,tg.pos.z,1,99);G.snd&&G.snd.bossRoar(this.pos);}}

 /* ------------------------------ animation ------------------------------ */
 anim(dt,G){const B=this.B,s=this.state,rest=this.rig.rest;const sp=Math.hypot(this.vel.x,this.vel.z);const run=this.gait===2||this.charging>0;const brute=this.type==='brute'||this.type==='boss';const quad=this.type==='lurker';
  const stride=(this.crawl?.9:quad?2.0:run?2.3:this.gait===1?1.7:1.25)*this.rig.scale;this.phase+=dt*Math.max(s==='tear'||s==='attack'?0:.4,sp)/stride*TAU*(s==='approach'||s==='chase'?1:.0);
  const ph=this.phase,sn=Math.sin(ph),cs=Math.cos(ph);const mv=cl(sp/(this.speed*.6+.01),0,1);
  // defaults: the lurch. Hips roll and sway over the dragged leg, the head lolls, arms reach.
  let lean=run?.48:brute?.22:.3,hipY=0,hipX=0,hipZ=sn*(this.gait===0?.12:.07)*mv,hipYaw=sn*.12*mv,spineZ=0,chestY=0;let shL=-1.25,shR=-1.15,elL=-.25,elR=-.3,szL=.12,szR=-.12,headX=.15+this.tilt*.2,headZ=this.tilt+Math.sin(ph*.5)*.14,headY=Math.sin(ph*.37+this.id)*.25,jaw=.15+Math.max(0,Math.sin(this.st*7+this.id))*.12;
  const A=run?.95:this.gait===1?.7:.5;const drag=this.gait===0?this.limp:1;const L=this.limpSide>0;// the stiff leg barely bends and its foot scuffs along
  let thL=-sn*A*mv*(L?drag:1),thR=sn*A*mv*(L?1:drag),knL=.12+Math.max(0,cs)*A*1.3*mv*(L&&this.gait===0?.35:1),knR=.12+Math.max(0,-cs)*A*1.3*mv*(!L&&this.gait===0?.35:1),ftL=L&&this.gait===0?.35*mv:0,ftR=!L&&this.gait===0?.35*mv:0;
  hipY=-Math.abs(cs)*(run?.06:.05)*mv;if(this.gait===0)spineZ=-hipZ*1.4;
  if(this.armStyle<.25&&!run){shR=-.15+sn*.15;elR=-.1;szR=-.05;}else if(this.armStyle>.85&&!run){shL=-.2-sn*.12;elL=-.15;}
  else if(!run){shL+=Math.sin(ph*.5+1)*.18;shR+=Math.sin(ph*.5+2.2)*.18;}
  if(run){shL=-.9-sn*.7;shR=-.9+sn*.7;elL=-.9;elR=-.9;szL=.2;szR=-.2;jaw=.35;}
  if(brute){shL=-.35+sn*.25*mv;shR=-.35-sn*.25*mv;elL=-.35;elR=-.4;szL=.28;szR=-.28;lean=.2;chestY=sn*.18*mv;hipY*=1.4;}
  if(this.type==='boss'){shL=-.5+sn*.15;elL=-.6;szL=.25;shR=-.35-sn*.12;elR=-.4;lean=.18;jaw=.05;}
  if(s==='tear'||s==='approach'&&this.wait>0&&sp<.2){const p=this.pull=Math.max(0,(this.pull||0)-dt*2.2);const reach=Math.sin(this.st*5+this.id)*.25;shL=-1.55+p*1.1+reach;shR=-1.5+p*1.0-reach;elL=-.2-p*.9;elR=-.25-p*.8;lean=.45-p*.35;jaw=.4;thL=-.1;thR=.15;knL=.2;knR=.25;}
  if(s==='climb'){const k=Math.min(1,this.st/(this.type==='brute'?1.4:this.gait===2?.8:1.15));lean=.7*Math.sin(k*Math.PI)+.2;thL=-1.3*Math.sin(Math.min(1,k*2)*Math.PI);thR=-1.2*Math.sin(cl(k*2-.6,0,1)*Math.PI);knL=1.6*Math.sin(Math.min(1,k*2)*Math.PI);knR=1.4*Math.sin(cl(k*2-.6,0,1)*Math.PI);shL=shR=-1.9+k*.6;elL=elR=-.3;}
  if(s==='attack'){const D=this.def,hitAt=D.hit*(this.gait===2?.85:1),dur=D.atk*(this.gait===2?.85:1);const t=this.st;
   if(this.type==='boss'){const up=cl(t/hitAt,0,1),down=cl((t-hitAt)/.15,0,1),rec=cl((t-hitAt-.15)/(dur-hitAt-.15),0,1);shR=-2.8*up+2.3*down*(1-rec)-.4*rec;elR=-.6*up;lean=-.15*up+.55*down*(1-rec);shL=-.4-up*.6;jaw=.4*up;}
   else{const up=cl(t/hitAt,0,1),dn=cl((t-hitAt)/.14,0,1),rec=cl((t-hitAt-.14)/Math.max(.1,dur-hitAt-.14),0,1);
    shL=lerp(lerp(-1.2,-2.6,up),-.9,dn);shR=lerp(lerp(-1.1,-2.5,up),-.8,dn);if(rec>0){shL=lerp(shL,-1.2,rec);shR=lerp(shR,-1.1,rec);}elL=elR=-.2-up*.5+dn*.4;lean=lerp(lerp(.25,-.05,up),.65,dn*(1-rec))+.2*rec;jaw=.2+up*.5;szL=.25*up;szR=-.25*up;thL=-.4*dn*(1-rec);knL=.3*dn;}}
  // a hollow night's lurker runs on all fours: body pitched over, arms as forelegs
  if(quad&&!this.crawl&&s!=='climb'&&s!=='tear'){const g=Math.sin(ph),g2=Math.cos(ph);const atk=s==='attack'?cl(this.st/this.def.hit,0,1):0;
   hipX=1.05-atk*.5;hipY=-.32+Math.abs(g2)*.06*mv+atk*.12;lean=-.15;spineZ=0;hipZ=g*.05;headX=-.9+atk*.2;headY=0;headZ=0;jaw=.45+atk*.4;
   thL=-.75-g*.7*mv;thR=-.75+g*.7*mv;knL=1.1+Math.max(0,g2)*.8*mv;knR=1.1+Math.max(0,-g2)*.8*mv;ftL=ftR=.3;
   shL=-1.25+Math.sin(ph+1.6)*.75*mv-atk*1.2;shR=-1.25-Math.sin(ph+1.6)*.75*mv-atk*1.2;elL=-.35-Math.max(0,Math.cos(ph+1.6))*.6;elR=-.35-Math.max(0,-Math.cos(ph+1.6))*.6;szL=.1;szR=-.1;}
  // crawling: face down, dragging the body forward hand over hand
  if(this.crawl){const g=Math.sin(ph),g2=Math.cos(ph);const atk=s==='attack'?Math.sin(cl(this.st/this.def.atk,0,1)*Math.PI):0;const k2=s==='climb'?.5:1;
   hipX=1.42*k2;hipY=-.72*k2+.03*Math.abs(g);hipZ=g*.1;hipYaw=g*.15;lean=-.25-atk*.2;spineZ=-g*.12;chestY=g*.2;headX=-.75;headY=Math.sin(ph*.5)*.2;headZ=0;jaw=.5;
   shL=-2.55+g*.55-atk*.3;shR=-2.55-g*.55-atk*.3;elL=-.25-Math.max(0,g2)*.9;elR=-.25-Math.max(0,-g2)*.9;szL=.35;szR=-.35;
   thL=.15+g*.15;thR=.15-g*.15;knL=.25+Math.max(0,g)*.5;knR=.25+Math.max(0,-g)*.5;ftL=ftR=.6;}
  // hit reactions: flinch, a twist away from the hit with flung arms, knees giving way, head snapped back
  const st2=this.stag*this.stag,bk=this.buckle;
  lean+=this.flinch-st2*.35;headX-=this.headSnap*.9;chestY+=st2*.7*this.stagS;spineZ+=st2*.25*this.stagS;shL-=st2*.9;shR-=st2*.7;szL+=st2*.6;szR-=st2*.6;elL-=st2*.4;elR-=st2*.4;
  if(!this.crawl&&!quad){hipY-=bk*.18;knL+=bk*.9;knR+=bk*.7;thL-=bk*.5;thR-=bk*.4;lean+=bk*.25;}
  const k=Math.min(1,dt*14);const S=(b,x,y,z)=>{b.rotation.x+=(x-b.rotation.x)*k;b.rotation.y+=(y-b.rotation.y)*k;b.rotation.z+=(z-b.rotation.z)*k;};
  B.hips.position.y+=(rest.hips.y+hipY-B.hips.position.y)*Math.min(1,dt*10);S(B.hips,hipX,hipYaw,hipZ);S(B.spine,lean*.55,-hipYaw*.6+chestY*.4,spineZ-hipZ*.6);S(B.chest,lean*.45,-hipYaw*.5+chestY*.6,spineZ*.5);S(B.neck,-lean*.4+.05,headY*.4,0);S(B.head,headX,headY*.6,headZ);B.jaw.rotation.x+=(jaw-B.jaw.rotation.x)*k;
  S(B.shL,shL,0,szL);S(B.shR,shR,0,szR);S(B.elL,elL,0,0);S(B.elR,elR,0,0);S(B.thL,thL,0,.04);S(B.thR,thR,0,-.04);S(B.knL,knL,0,0);S(B.knR,knR,0,0);S(B.ftL,ftL-knL*.3,0,0);S(B.ftR,ftR-knR*.3,0,0);
  if(this.lantern){this.lantern.rotation.x=Math.sin(this.st*3)*.3;}if(this.coat){this.coat.rotation.x=-B.hips.rotation.x*.6+Math.sin(ph)*.05;}}
 // ragdoll-ish fall: the body pivots over its feet under gravity (topple), folds at the knees first (crumple) or is thrown
 // (blast); it bounces once on the ground, slides to a stop, and every limb flops after the body on its own damped spring.
 animDeath(dt,G){const B=this.B,t=this.deadT,sc=this.rig.scale,m=this.mode||'topple';
  const ground=this.win?0:this.pos.y;if(this.ry===undefined)this.ry=this.y||0;
  if(m==='blast'){this.rv.y-=14*dt;this.ry+=this.rv.y*dt;if(this.ry<ground){this.ry=ground;this.rv.y=Math.abs(this.rv.y)>2?-this.rv.y*.25:0;this.rv.x*=.5;this.rv.z*=.5;this.angV*=.4;}this.ang+=this.angV*dt*this.fallDir*-1;this.angV*=Math.exp(-dt*.8);
   if(this.ry<=ground+.01&&Math.abs(this.ang)>1.1){this.ang=cl(this.ang,-1.5,1.5);}}
  else if(m==='crumple'||m==='flat'){this.ry=Math.max(ground,this.ry-dt*5);if(t>.3||m==='flat'){this.angV+=dt*7*Math.sin(Math.max(.15,Math.abs(this.ang)));this.ang+=this.angV*dt;}}
  else{this.angV+=dt*9*Math.sin(Math.max(.12,Math.abs(this.ang)));this.ang+=this.angV*dt;this.ry=Math.max(ground,this.ry-dt*5);}
  const lim=m==='flat'?.1:1.5;if(m!=='blast'&&Math.abs(this.ang)>=lim){this.ang=lim*Math.sign(this.ang||1);if(this.angV>2.2){this.angV=-this.angV*.22;this.ang=lim-.01;G.fx.dirt&&!this.landed&&G.fx.dirt(T0.set(this.pos.x,.1,this.pos.z),5);this.landed=true;G.snd&&G.snd.thud(this.pos);}else this.angV=0;}
  this.pos.x+=this.rv.x*dt;this.pos.z+=this.rv.z*dt;const fr=this.ry<=ground+.02?Math.exp(-dt*5):1;this.rv.x*=fr;this.rv.z*=fr;
  if(G.map&&m!=='blast')G.map.collide(this.pos,.25);
  const a=m==='blast'?this.ang:-this.fallDir*Math.abs(this.ang);this.twist=(this.twist||0)+(this.twistV||0)*dt*(Math.abs(this.ang)<1.4?1:0);
  this.root.rotation.order='YXZ';this.root.rotation.x=a;this.root.rotation.z=this.twist*.4;this.root.position.set(this.pos.x,this.ry+(.16*sc)*Math.min(1,Math.abs(this.ang)/1.5),this.pos.z);
  // limbs: knees fold for a crumple, arms trail the fall then fling out on impact, the head lolls toward the ground
  const fall=cl(Math.abs(this.ang)/1.5,0,1),L=this.limp2;const k=Math.min(1,dt*(this.landed?6:10));const S=(b,x,y,z)=>{b.rotation.x+=(x-b.rotation.x)*k;b.rotation.y+=(y-b.rotation.y)*k;b.rotation.z+=(z-b.rotation.z)*k;};
  const fwd=this.fallDir<0;const cr=m==='crumple'?cl(t/.4,0,1):0;
  B.hips.position.y+=(this.rig.rest.hips.y-cr*.35*(1-fall)-B.hips.position.y)*k;
  S(B.hips,0,0,0);S(B.spine,(fwd?.3:-.2)*fall+cr*.4,0,(L[0]-.5)*.4*fall);S(B.chest,(fwd?.2:-.25)*fall,(L[1]-.5)*.5,0);S(B.neck,(fwd?-.3:.4)*fall,(L[2]-.5)*.8,0);S(B.head,(fwd?-.2:.5)*fall,(L[3]-.5)*1.2*fall,(L[0]-.5)*.6);B.jaw.rotation.x+=(.55-B.jaw.rotation.x)*k;
  const arm=this.landed?(fwd?-2.8:-.2):(fwd?-.4:-2.4);S(B.shL,arm+L[1]*.6,0,.25+L[2]*.9*fall);S(B.shR,arm+L[3]*.6,0,-.25-L[0]*.9*fall);S(B.elL,-.2-L[2]*.9,0,0);S(B.elR,-.2-L[1]*.9,0,0);
  S(B.thL,-cr*1.3-(fwd?.1:.5)*fall*L[0],0,.1+L[3]*.2);S(B.thR,-cr*1.1-(fwd?.2:.4)*fall*L[1],0,-.1-L[2]*.2);S(B.knL,cr*2+.3*fall*L[2],0,0);S(B.knR,cr*1.8+.5*fall*L[3],0,0);S(B.ftL,.4,0,0);S(B.ftR,.3,0,0);
  if(this.landed&&!this.pooled){this.pooled=true;G.fx.pool&&G.fx.pool(new V(this.pos.x-Math.sin(this.yaw)*this.fallDir*.6*sc,.01,this.pos.z-Math.cos(this.yaw)*this.fallDir*.6*sc),.9+R()*.5);}
  const D=2.6;if(t>D){const d=Math.min(1,(t-D)/1.4);this.U.uDis.value=d;if(!this.crumbled){this.crumbled=true;G.fx.crumble(this.pos,1.8*sc*.4);}if(R()<.5)G.fx.smoke.emit(this.pos.x+(R()-.5)*.8,.2+R()*.4,this.pos.z+(R()-.5)*.8,(R()-.5)*.3,.3+R()*.4,(R()-.5)*.3,.3,.29,.28,.25,1.2,-.2,1,.3,.5);}
  if(t>D+1.45)this.gone=true;}
 dispose(){this.rig.mesh.geometry.dispose();this.rig.mat.dispose();}
}
