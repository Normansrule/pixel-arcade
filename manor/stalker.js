// HOLLOW MANOR — "the Mourner": a tall veiled thing in a torn shroud with a cracked porcelain face. It hunts by sound and sight:
// roam → investigate (a noise) → search (look around where it lost you, opening wardrobes and peering under beds on the
// harder nights) → check (it tears a hiding place open) → chase (it has seen you) → drag (it saw you hide).
import * as THREE from '../vendor/three.module.min.js';
import {makeRig,pose} from './creature.js';
const V=THREE.Vector3,R=Math.random,cl=(v,a,b)=>v<a?a:v>b?b:v;
export const SKILL=[ // easy, normal, hard
 {n:'EASY',walk:1.2,inv:1.8,run:3.3,range:11,hear:.75,notice:.8,lose:2.6,search:7,err:2.6,grace:45,drift:0,checkHide:.25,breath:.12,cool:32,wounds:4,see:.5,checks:0,peek:.15},
 {n:'NORMAL',walk:1.35,inv:2.15,run:3.95,range:14,hear:1,notice:1.25,lose:4,search:10,err:1.4,grace:30,drift:75,checkHide:.6,breath:.28,cool:24,wounds:3,see:.42,checks:1,peek:.35},
 {n:'HARD',walk:1.5,inv:2.5,run:4.55,range:17,hear:1.3,notice:1.8,lose:6,search:13,err:.6,grace:18,drift:40,checkHide:1,breath:.45,cool:16,wounds:2,see:.35,checks:2,peek:.6}];

export class Stalker{
 constructor(scene,T,house){this.house=house;this.pos=new V();this.L=2;this.yaw=0;this.state='dormant';this.path=null;this.alert=0;this.t=0;this.gait=0;this.anim={run:0,lean:0,look:0,reach:0,jaw:0,tw:0,tilt:.45,nod:0};this.root=this._model(T);scene.add(this.root);this.reset(2,5,6);}
 _model(){const r=makeRig();this.rig=r;this.head=r.head;this.body=r.torso;this.eyes=r.eyes;r.root.traverse(o=>{if(o.isMesh)o.frustumCulled=true;});return r.root;}
 reset(L,x,z){this.L=L;this.pos.set(x,this.house.groundAt(L,x,z),z);this.state='dormant';this.path=null;this.alert=0;this.target=null;this.lastSeen=null;this.loseT=0;this.searchT=0;this.waitT=0;this.repathT=0;this.cool=0;this.sawHide=null;this.dormantT=0;this.driftT=0;this.stuckT=0;this.stuckP=new V(x,0,z);this.root.visible=true;this.seeing=false;this.dist=99;this.stepAcc=0;this.doorWait=null;this.speed=0;this.toCheck=[];this.checking=null;this.checked=new Set();}
 get chasing(){return this.state==='chase'||this.state==='drag';}
 // start searching around a point; on normal and hard nights pick the nearest hiding places there to tear open
 _search(G,at,t){this.state='search';this.searchT=t;this.searchAt=at;this.path=null;const n=G.skill.checks;this.toCheck=[];if(!n||!at)return;
  const hs=this.house.hides.filter(h=>h.L===at.L&&!this.checked.has(h.id)&&Math.hypot(h.ex-at.x,h.ez-at.z)<9).sort((a,b)=>Math.hypot(a.ex-at.x,a.ez-at.z)-Math.hypot(b.ex-at.x,b.ez-at.z));
  const p=G.player;if(p.hidden&&p.hidden.L===at.L&&Math.hypot(p.hidden.ex-at.x,p.hidden.ez-at.z)<9&&!hs.slice(0,n).includes(p.hidden)&&Math.random()<G.skill.checkHide*.5)hs.unshift(p.hidden);
  this.toCheck=hs.slice(0,n);this.searchT+=this.toCheck.length*4;}
 /* ---------- perception ---------- */
 sees(G){const p=G.player,S=G.skill;if(p.hidden||this.state==='retreat'||!this.root.visible)return false;const dy=Math.abs(p.y-this.pos.y);if(p.L!==this.L&&dy>1.9)return false;if(dy>2.4)return false;
  const dx=p.pos.x-this.pos.x,dz=p.pos.z-this.pos.z,d=Math.hypot(dx,dz);let range=S.range*(p.flash?1:p.lit?.8:.5)*(p.crouch?.78:1);const fx=Math.sin(this.yaw),fz=Math.cos(this.yaw);const dot=(dx*fx+dz*fz)/(d||1);
  const beam=p.flash&&p.beamAt(this.pos)>.6&&d<15;if(d>range&&!beam)return false;if(dot<S.see&&d>2.4&&!beam)return false;return this.house.los(this.L,this.pos.x,this.pos.z,p.pos.x,p.pos.z);}
 hear(G,pos,L,r){const S=G.skill;if(this.state==='chase'||this.state==='drag'||this.state==='retreat'||this.state==='check'||this.cool>0)return false;if(this.state==='dormant'&&this.dormantT<S.grace*.6)return false;
  const d=Math.hypot(pos.x-this.pos.x,pos.z-this.pos.z)+Math.abs(pos.y-this.pos.y)*1.6,eff=r*S.hear*(L!==this.L?.6:1);if(d>eff)return false;
  const e=S.err*(1+d/eff*2);this.state='investigate';this.target={L,x:pos.x+(R()-.5)*e,z:pos.z+(R()-.5)*e};this.path=null;this.waitT=R()*.4;return true;}
 /* ---------- think + move ---------- */
 update(dt,G){const S=G.skill,p=G.player,H=this.house;this.t+=dt;this.cool=Math.max(0,this.cool-dt);
  if(this.state==='retreat'){this.root.visible=false;this.waitT-=dt;if(this.waitT<=0)G.respawnStalker(this);return;}
  if(this.state==='scare'){this.root.visible=true;return;}
  if(this.state==='dormant'){this.dormantT+=dt;if(this.dormantT>S.grace){this.state='roam';this.path=null;}}
  const dx=p.pos.x-this.pos.x,dz=p.pos.z-this.pos.z;this.dist=Math.hypot(dx,dz)+Math.abs(p.y-this.pos.y)*1.5;
  // sight → alert meter
  const see=this.state!=='dormant'&&this.cool<=0&&this.sees(G);this.seeing=see;
  if(see){const d=Math.hypot(dx,dz);this.alert+=dt*S.notice*(d<4?6:1.6-d/(S.range*1.2))*(p.flash?1.25:.8);this.lastSeen={L:p.L,x:p.pos.x,z:p.pos.z};this.loseT=0;
   if(this.alert>=1&&!this.chasing){this.state='chase';this.path=null;G.onSpotted();}else if(!this.chasing&&this.alert>.35&&this.state!=='investigate'){this.state='investigate';this.target={L:p.L,x:p.pos.x,z:p.pos.z};this.path=null;this.waitT=.6;G.onNotice();}}
  else this.alert=Math.max(0,this.alert-dt*(this.chasing?.08:.22));this.alert=Math.min(this.alert,1.2);
  let speed=0;
  switch(this.state){
   case 'dormant':case 'roam':{speed=S.walk*(this.state==='dormant'?.8:1);if(this.waitT>0){this.waitT-=dt;speed=0;break;}
    if(!this.path||!this.path.length){this.target=G.roamTarget(this);this.path=this.target&&H.path(this.L,this.pos.x,this.pos.z,this.target.L,this.target.x,this.target.z);if(!this.path)this.waitT=1;else this.waitT=R()<.35?1.5+R()*3:0;}
    if(this.state==='roam'&&S.drift){this.driftT+=dt;if(this.driftT>S.drift){this.driftT=0;this.state='investigate';this.target={L:p.L,x:p.pos.x+(R()-.5)*6,z:p.pos.z+(R()-.5)*6};this.path=null;}}break;}
   case 'investigate':{speed=S.inv;if(this.waitT>0){this.waitT-=dt;speed=0;this._face(this.target,dt*3);break;}
    if(!this.path){this.path=H.path(this.L,this.pos.x,this.pos.z,this.target.L,this.target.x,this.target.z);if(!this.path)this._search(G,this.target,S.search*.5);}
    else if(!this.path.length){this._search(G,{L:this.L,x:this.pos.x,z:this.pos.z},S.search*.6);this.waitT=1.2;}break;}
   case 'search':{speed=S.walk*.9;this.searchT-=dt;if(this.waitT>0){this.waitT-=dt;speed=0;break;}
    if(this.toCheck.length&&(!this.path||!this.path.length)){const h=this.toCheck[0];const d=Math.hypot(h.ex-this.pos.x,h.ez-this.pos.z);
     if(d<.8&&h.L===this.L){this.toCheck.shift();this.checked.add(h.id);this.state='check';this.checking=h;this.waitT=1.5;this.path=null;G.onCheckHide&&G.onCheckHide(h,this);break;}
     this.path=H.path(this.L,this.pos.x,this.pos.z,h.L,h.ex,h.ez);if(!this.path){this.toCheck.shift();this.path=[];}else break;}
    if(!this.path||!this.path.length){const a=this.searchAt||{L:this.L,x:this.pos.x,z:this.pos.z};const tx=a.x+(R()-.5)*7,tz=a.z+(R()-.5)*7;this.path=H.path(this.L,this.pos.x,this.pos.z,a.L,tx,tz);this.waitT=1+R()*1.8;if(!this.path)this.path=[];}
    // a hidden player close by may give itself away by breathing, or by peeking out while it looks that way
    if(p.hidden&&this.dist<2.6&&!p.holding&&R()<dt*S.breath*(p.panic?2:1)*(p.peek?2:1)||p.hidden&&p.peek&&this.dist<5&&this._facing(p.hidden)>.8&&R()<dt*S.peek){this.sawHide=p.hidden;this.state='drag';this.path=null;G.onSpotted(true);}
    if(this.searchT<=0){this.state='roam';this.path=null;this.alert=0;this.toCheck=[];this.checked.clear();}break;}
   case 'check':{speed=0;const h=this.checking;this._face({x:h.x,z:h.z},dt*6);this.waitT-=dt;
    // it pulls the doors wide (or drops to look under the bed); you survive a normal night only if you hold your breath
    if(this.waitT<=0){this.state='search';this.checking=null;this.waitT=.6;if(p.hidden===h){if(S.checks>=2||!p.holding||R()<.25){this.sawHide=h;G.caught(this,true);}else G.onCheckSurvive&&G.onCheckSurvive(h);}}break;}
   case 'chase':{speed=S.run;this.repathT-=dt;const tgt=see?{L:p.L,x:p.pos.x,z:p.pos.z}:this.loseT<(S.n==='HARD'?2:.6)?{L:p.L,x:p.pos.x,z:p.pos.z}:this.lastSeen;
    if(!see)this.loseT+=dt;if(p.hidden&&this.sawHide===p.hidden){this.state='drag';this.path=null;break;}
    if(this.repathT<=0||!this.path){this.repathT=.3;this.path=tgt&&H.path(this.L,this.pos.x,this.pos.z,tgt.L,tgt.x,tgt.z);}
    if(this.loseT>S.lose||(!see&&this.path&&!this.path.length)){this._search(G,this.lastSeen,S.search);this.alert=.5;this.sawHide=null;G.onLost();}
    if(see&&this.dist<1.15&&!p.hidden&&p.L===this.L)G.caught(this);break;}
   case 'drag':{speed=S.run*.9;const h=p.hidden||G.hideById(this.sawHide);if(!h){this._search(G,{L:this.L,x:this.pos.x,z:this.pos.z},S.search);break;}
    if(!this.path){this.path=H.path(this.L,this.pos.x,this.pos.z,h.L,h.ex,h.ez);if(!this.path)this._search(G,{L:h.L,x:h.ex,z:h.ez},S.search);}
    const d=Math.hypot(h.ex-this.pos.x,h.ez-this.pos.z);if(d<.9||(this.path&&!this.path.length&&d<1.6)){if(p.hidden===h)G.caught(this,true);else this._search(G,{L:h.L,x:h.ex,z:h.ez},S.search);}break;}}
  this.speed=this._follow(dt,speed,G);
  // stuck → new plan
  if(speed>0){this.stuckT+=dt;if(this.stuckT>2.5){if(this.stuckP.distanceTo(new V(this.pos.x,0,this.pos.z))<.3){this.path=null;if(this.state==='investigate'||this.state==='search'){this.state='roam';}this.waitT=.3;}this.stuckT=0;this.stuckP.set(this.pos.x,0,this.pos.z);}}
  this._animate(dt,G);}
 _facing(t){const dx=t.x-this.pos.x,dz=t.z-this.pos.z,d=Math.hypot(dx,dz)||1;return(dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw))/d;}
 _face(t,k){if(!t)return;const a=Math.atan2(t.x-this.pos.x,t.z-this.pos.z);let d=a-this.yaw;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;this.yaw+=d*Math.min(1,k);}
 _follow(dt,speed,G){const H=this.house;if(!this.path||!this.path.length||speed<=0)return 0;const nx=this.path[0];let dx=nx.x-this.pos.x,dz=nx.z-this.pos.z;const d=Math.hypot(dx,dz);
  if(d<.22){this.path.shift();return speed*.5;}dx/=d;dz/=d;
  // a closed door ahead: open it (a loud shove when chasing), wait for it to swing
  const ax=Math.floor(this.pos.x+dx*.55),az=Math.floor(this.pos.z+dz*.55);const dr=H.door(this.L,ax,az);if(dr&&!dr.pass){if(dr.locked){this.path=null;return 0;}if(!dr.open)G.openDoor(dr,this);this._face({x:nx.x,z:nx.z},.2);return 0;}
  const step=Math.min(d,speed*dt);this.pos.x+=dx*step;this.pos.z+=dz*step;this._face({x:this.pos.x+dx,z:this.pos.z+dz},dt*(this.chasing?10:5));
  this.pos.y=H.groundAt(this.L,this.pos.x,this.pos.z);this.L=H.levelAt(this.L,this.pos.x,this.pos.y,this.pos.z);
  this.stepAcc+=step;const stride=this.chasing?1.25:.85;if(this.stepAcc>stride){this.stepAcc=0;G.stalkerStep(this);}return speed;}
 _animate(dt,G){this.at=(this.at||0)+dt;const a=this.anim,run=this.chasing?1:0,mv=cl(this.speed/1.4,0,1),k=x=>Math.min(1,dt*x);a.run+=(run-a.run)*k(4);a.lean+=((run?.25:0)-a.lean)*k(3);
  this.gait+=dt*(this.speed>0?(1.9+this.speed*1.35):0);
  // the head: slow searching sweeps, a heavy tilt that deepens when it listens, sudden jerks; it locks on when it sees you
  const listen=this.state==='search'||this.state==='investigate'&&this.waitT>0||this.state==='check';
  const look=this.state==='check'?0:listen?Math.sin(this.at*.9)*.9:this.seeing?0:Math.sin(this.at*.35)*.3;a.look+=(look-a.look)*k(2);
  if(R()<dt*(listen?1.4:.5))a.tw=(R()-.5)*(listen?1.1:.6);a.tw*=Math.exp(-dt*9);a.tilt+=((listen?.75:this.chasing?.2:.45)+Math.sin(this.at*.6)*.12-a.tilt)*k(2);
  a.nod+=((listen?-.15:0)-a.nod)*k(2);a.jaw+=((this.state==='scare'&&G.app==='play'?1:this.state==='scare'?.3:this.chasing?.55+.35*Math.sin(this.at*7):listen?.25:.08)-a.jaw)*k(5);
  const rc=this.state==='check'?.85+.15*Math.sin(this.at*6):a.reach;
  this.root.position.copy(this.pos);this.root.rotation.y=this.yaw;
  pose(this.rig,{ph:this.gait,mv,run:a.run,lean:a.lean,reach:rc,look:a.look+a.tw*.4,tilt:a.tilt,twitch:a.tw,nod:a.nod,jaw:a.jaw,t:this.at});
  const gl=this.chasing?1.6:this.seeing?1.2:.7;this.rig.eyeM.color.setRGB(3.2*gl,2.4*gl*(this.chasing?.45:1),2*gl*(this.chasing?.35:1));}
}
