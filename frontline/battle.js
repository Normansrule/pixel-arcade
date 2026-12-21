// FRONTLINE OPS — the battle around the player: smoke columns from burning wrecks and ruins, flames and embers, ash on
// the wind, shell craters, distant anti-air tracers, artillery flashes and flares on the skyline; map pickups (ammo crates,
// med kits and bandages from js/kit3d/supplies.js, dropped and cached guns you can swap to); and the sentry gun killstreak.
import * as THREE from '../vendor/three.module.min.js';
import {Particles} from './fx.js';
import {makeSupplies,pickSpots,kinds} from '../js/kit3d/supplies.js';
import {WEAPONS,gunModel,handling} from './guns.js';
import * as HUD from './hud.js';
const V=THREE.Vector3,C=(r,g,b)=>new THREE.Color(r,g,b),rr=(a,b)=>a+Math.random()*(b-a),PI=Math.PI,UP=new V(0,1,0);

/* ================= atmosphere ================= */
let COL=null;
export function makeAtmos(G){const L=G.level,fx=G.fx;
 if(!COL){COL=new Particles(G.scene,1500,false,G.TX.puff);COL.pts.renderOrder=1;}
 COL.clear();COL.U.uFog.value.copy(fx.smoke.U.uFog.value);COL.U.uFogD.value=fx.smoke.U.uFogD.value*.55;COL.U.uLight.value.copy(fx.smoke.U.uLight.value);
 const fires=(L.fires||[]).map(f=>({x:f[0],z:f[1],s:f[2],y:f[3]??.2,acc:Math.random(),fl:Math.random()}));
 for(const[x,z,r]of L.craters||[])fx.scorch.add(new V(x,.02,z),UP,r*.85);
 const puff=f=>{const k=.2+Math.random()*.16;COL.emit(f.x+rr(-.6,.6)*f.s,f.y+.5,f.z+rr(-.6,.6)*f.s,wind.x*.3+rr(-.25,.25),1.5+f.s*.45+rr(0,.7),wind.z*.3+rr(-.25,.25),k,k*.93,k*.88,1.6*f.s,14+f.s*2.5,-.05,.015,.62*f.s+.25);};
 const wind=new V(.9,0,.35),pend=[],tv=new V(),tv2=new V();let ambT=3,ashAcc=0;const war=!!L.fires;
 const far=()=>{const a=Math.random()*6.283,r=rr(95,170);return new V(Math.cos(a)*r,0,Math.sin(a)*r);};
 const snd=(p,vol)=>{const d=G.cam.position.distanceTo(p);setTimeout(()=>{if(G.app==='play'||G.app==='menu')G.snd.play('boom',vol,0);},Math.min(2500,d/340*1000));};
 // prewarm so the columns already stand tall when the match starts
 for(let t=0;t<16;t+=.25){for(const f of fires){f.acc+=.25*(2.6+1.2*f.s)*.6;while(f.acc>1){f.acc-=1;puff(f);}}COL.update(.25);}
 return{fires,
  update(dt){const cam=G.cam.position,lv=G.gfx??1;COL.U.uScale.value=fx.smoke.U.uScale.value;
   for(const f of fires){const near=Math.hypot(f.x-cam.x,f.z-cam.z);f.acc+=dt*(2.6+1.2*f.s)*(lv>0?1:.6);
    while(f.acc>1){f.acc-=1;puff(f);}
    if(near<90){f.fl+=dt*(10+f.s*6);while(f.fl>1){f.fl-=1;fx.sparks.emit(f.x+rr(-.5,.5)*f.s,f.y+.15+rr(0,.3)*f.s,f.z+rr(-.5,.5)*f.s,rr(-.2,.2),rr(1,2.2)*Math.min(1.6,f.s),rr(-.2,.2),2.6,1.05,.28,.55*Math.min(2,f.s)+rr(0,.3),rr(.35,.7),-1.5,1.2,0);}
     if(Math.random()<dt*3*f.s)fx.sparks.emit(f.x+rr(-.4,.4),f.y+.6,f.z+rr(-.4,.4),rr(-.6,.6)+wind.x*.5,rr(2,4),rr(-.6,.6)+wind.z*.5,3,1.4,.4,.05,rr(1.2,2.6),-.4,.3,0);}}
   // ash drifting down around the camera
   ashAcc+=dt*(lv>0?14:6);while(ashAcc>1){ashAcc-=1;const c=.32+Math.random()*.12;COL.emit(cam.x+rr(-22,22),cam.y+rr(4,12),cam.z+rr(-22,22),wind.x*.6,-rr(.4,.9),wind.z*.6,c,c,c*.97,.07,8,0,.1,0);}
   COL.update(dt);
   // the wider war: AA tracer streams, artillery flashes, parachute flares
   ambT-=dt;if(ambT<=0&&war){ambT=rr(1.5,4.5);const r=Math.random();
    if(r<.45){const o=far();o.y=0;const dir=tv.set(-o.x,0,-o.z).normalize().multiplyScalar(.35).add(tv2.set(rr(-.4,.4),1,rr(-.4,.4))).normalize().clone();const n=6+(Math.random()*8|0);
     for(let i=0;i<n;i++)pend.push({t:i*.09,a:o.clone(),d:dir.clone().add(new V(rr(-.04,.04),rr(-.02,.02),rr(-.04,.04))).normalize(),col:Math.random()<.5?[7,2.6,1.2]:[7,5.4,2]});}
    else if(r<.85){const p=far();p.y=rr(0,6);fx.sparks.emit(p.x,p.y+2,p.z,0,0,0,9,4.6,1.6,rr(10,18),.32,0,0,0);fx.sparks.emit(p.x,p.y+4,p.z,0,1,0,4,1.6,.4,rr(18,28),.6,0,0,0);snd(p,.12);}
    else{const p=far().multiplyScalar(.6);p.y=rr(60,90);fx.sparks.emit(p.x,p.y,p.z,0,-1.2,0,9,7,4,3.5,9,0,0,0);}}
   for(let i=pend.length-1;i>=0;i--){const q=pend[i];q.t-=dt;if(q.t<=0){pend.splice(i,1);fx.tracers.fire(q.a,tv.copy(q.a).addScaledVector(q.d,rr(160,260)),220,9,3.5,q.col);}}},
  clear(){COL.clear();pend.length=0;}};}

/* ================= pickups ================= */
const DROP_RING=new THREE.RingGeometry(.55,.75,32).rotateX(-PI/2);
export function makePickups(G){const L=G.level,scene=G.scene,THREE_=THREE;
 // supply spots: well spread free points from the map's hot spots, flags and cover lines
 const cands=[];const add=(x,z)=>{if(L.free(x,z)&&L.free(x+.8,z)&&L.free(x-.8,z)&&L.free(x,z+.8)&&L.free(x,z-.8))cands.push([x,L.ground(x,z,.2),z]);};
 for(const h of L.hot)for(let k=0;k<6;k++)add(h[0]+rr(-7,7),h[1]+rr(-7,7));for(const f of L.flags)add(f.x+rr(-6,6),f.z+rr(-6,6));for(let i=0;i<L.cover.length;i+=23)add(L.cover[i].x,L.cover[i].z);
 const spots=kinds(pickSpots(cands,12,13,L._s||7),['ammo','med','ammo','bandage']);
 const sup=makeSupplies(THREE_,scene,{spots,onTake:(it)=>{G.snd.play(it.kind==='ammo'?'magin':'ping');HUD.ann(G,it.D.label+(it.kind==='ammo'?' · RESUPPLIED':' · +'+it.D.heal+' HP'),1.2);}});
 const P=()=>G.player;
 const take=kind=>{const p=P();if(!p||!p.alive)return false;
  if(kind==='ammo'){let need=p.frags<2||p.smokes<1;for(const s of p.slots)if(s.res<WEAPONS[s.id].res)need=true;if(!need)return false;for(const s of p.slots)s.res=WEAPONS[s.id].res;p.frags=Math.min(2,p.frags+1);p.smokes=1;return true;}
  const D=kind==='med'?60:25;if(p.hp>=p.maxHp-1)return false;p.hp=Math.min(p.maxHp,p.hp+D);return true;};
 const takers=[{p:null,take}];
 // gun drops and caches: lie on the ground with a soft ring; hold E to swap your primary
 const guns=[];const ringMat=new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.3,.5),transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending});
 const place=(id,x,z,o={})=>{const g=new THREE.Group(),m=gunModel(id);m.rotation.set(0,rr(0,6.28),PI/2);m.position.y=.06;g.add(m);const ring=new THREE.Mesh(DROP_RING,ringMat);ring.position.y=.03;g.add(ring);
  const y=L.ground(x,z,.3);g.position.set(x,y,z);scene.add(g);const it={id,g,m,ring,x,z,y,t:o.life??25,cache:!!o.cache,resp:0,att:o.att||{}};guns.push(it);return it;};
 const caches=[];if(L.id==='ashfall')caches.push(['sniper',-45,-8.4],['lmg',40,-6],['shotgun',-2,-9],['smg',12,40]);else{const pts=L.hot.slice(1,4);const ids=['sniper','lmg','shotgun'];pts.forEach((h,i)=>{const c=L.nearestFree(h[0]+3,h[1]+3);if(c>=0)caches.push([ids[i],c%L.N-L.half+.5,(c/L.N|0)-L.half+.5]);});}
 for(const[id,x,z]of caches)place(id,x,z,{cache:true,life:1e9});
 let hold=0,near=null;
 return{sup,guns,
  drop(a){if(!a.weapon||!a.weapon.id||a.weapon.id==='pistol')return;if(guns.filter(g=>!g.cache).length>=6){const o=guns.find(g=>!g.cache);if(o)this.remove(o);}place(a.weapon.id,a.pos.x+rr(-.4,.4),a.pos.z+rr(-.4,.4),{att:a.att});},
  remove(it){scene.remove(it.g);guns.splice(guns.indexOf(it),1);},
  update(dt){const p=P();takers[0].p=p&&p.alive?p.pos:null;sup.update(dt,takers);near=null;
   for(let i=guns.length-1;i>=0;i--){const it=guns[i];if(it.resp>0){it.resp-=dt;if(it.resp<=0)it.g.visible=true;continue;}it.t-=dt;if(it.t<=0){this.remove(it);continue;}
    it.ring.material.opacity=.35+Math.sin(G.time*3+i)*.15;if(it.t<3)it.g.visible=(it.t*6|0)%2===0;
    if(p&&p.alive&&Math.hypot(p.pos.x-it.x,p.pos.z-it.z)<1.5&&Math.abs(p.pos.y-it.y)<1.3&&p.slots[0].id!==it.id)near=it;}
   if(p&&p.interact<=0&&hold<0)hold=0;
   if(near&&p&&hold>=0){hold=p.interact>0?hold+dt:0;HUD.prompt(G,'HOLD E · SWAP FOR '+WEAPONS[near.id].name,Math.min(1,hold/.45));
    if(hold>=.45){hold=-1;const old=p.slots[0];const w=WEAPONS[near.id],att={...near.att};const s={id:near.id,att,h:handling(w,att),mag:Math.round(w.mag*(att.ext?1.5:1)),res:w.res};p.slots[0]=s;
     if(near.cache){near.g.visible=false;near.resp=30;}else this.remove(near);place(old.id,p.pos.x+.6,p.pos.z+.6,{att:old.att});
     p.cur=0;p.reloadT=0;G.showGun();G.snd.play('swap');HUD.ann(G,'PICKED UP '+w.name,1.4);}}
   else if(hold>0){hold=0;}},
  nearGun(){return near;},
  dispose(){sup.dispose();for(const it of guns.slice())this.remove(it);}};}

/* ================= sentry gun killstreak ================= */
export function makeSentry(G,pos,yaw){const scene=G.scene,g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0x3e4436,roughness:.6,metalness:.4}),dk=new THREE.MeshStandardMaterial({color:0x1c1e20,roughness:.45,metalness:.6});
 for(let i=0;i<3;i++){const a=i/3*PI*2,l=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.05,6),dk);l.position.set(Math.cos(a)*.32,.42,Math.sin(a)*.32);l.rotation.set(Math.sin(a)*.42,0,-Math.cos(a)*.42);l.castShadow=true;g.add(l);}
 const head=new THREE.Group();head.position.y=.86;g.add(head);const body=new THREE.Mesh(new THREE.BoxGeometry(.34,.26,.42),m);body.castShadow=true;head.add(body);
 const box=new THREE.Mesh(new THREE.BoxGeometry(.22,.2,.26),m);box.position.set(-.26,-.02,-.02);head.add(box);
 const gun=gunModel('lmg');gun.scale.setScalar(1.1);gun.position.set(0,.16,-.12);head.add(gun);
 const shield=new THREE.Mesh(new THREE.BoxGeometry(.46,.2,.03),m);shield.position.set(0,.02,.32);shield.rotation.x=-.2;head.add(shield);
 const led=new THREE.Mesh(new THREE.SphereGeometry(.03,6,4),new THREE.MeshBasicMaterial({color:new THREE.Color(.3,5,.6)}));led.position.set(.12,.16,.2);head.add(led);
 g.position.copy(pos);head.rotation.y=yaw;scene.add(g);
 const S={g,t:45,yaw,target:null,re:0,fireT:0,shots:0,pos:new V(pos.x,pos.y+1.05,pos.z),
  update(dt){S.t-=dt;led.visible=(G.time*3|0)%2===0;const P=G.player;S.re-=dt;
   if(S.re<=0){S.re=.25;S.target=null;let bd=40;for(const a of G.actors){if(!a.alive||a.team===0||a.ghost)continue;const d=a.pos.distanceTo(S.pos);if(d>=bd)continue;G.chestOf(a,tv);if(G.level.los(S.pos,tv)&&!G.fx.smokeBlocks(S.pos,tv)){bd=d;S.target=a;}}}
   const tgt=S.target;if(tgt&&tgt.alive){G.chestOf(tgt,tv);const want=Math.atan2(tv.x-S.pos.x,tv.z-S.pos.z);let d=want-S.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));S.yaw+=Math.sign(d)*Math.min(Math.abs(d),dt*4.5);head.rotation.y=S.yaw;
    S.fireT-=dt;if(Math.abs(d)<.12&&S.fireT<=0){S.fireT=.11;S.shots++;if(S.shots%12===0)S.fireT=.6;const dir=tv2.subVectors(tv,S.pos).normalize();dir.x+=rr(-.025,.025);dir.y+=rr(-.02,.02);dir.z+=rr(-.025,.025);dir.normalize();
     const mz=tv3.copy(S.pos).addScaledVector(dir,.9);const r=G.shootRay(P||{team:0,att:{},stats:{hits:0}},mz,dir,{dmg:[22,15],range:[25,60],head:1.4,name:'SENTRY'},120,1,'streak');
     G.fx.tracers.fire(mz,r.p,420,2.8,.9,[6,5,2.6]);G.fx.lights.flash(mz,0xffa050,4,7,.05);G.fx.sparks.burst(mz,2,3,C(3,2,.9),.08,.08,{dir,spread:.3,drag:6});
     G.snd.shot({f:1500,b:85,len:.14},false,G.cam.position.distanceTo(S.pos),0,false);}}
   else{S.yaw+=dt*.6;head.rotation.y=S.yaw;}
   return S.t>0;},
  dispose(){scene.remove(g);G.fx.smoke.burst(S.pos,6,1.5,C(.5,.5,.5),.5,1.4,{grow:1,drag:2});}};
 const tv=new V(),tv2=new V(),tv3=new V();return S;}
