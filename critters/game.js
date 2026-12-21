// HARBOR PALS — a creature-collecting adventure in the harbour town of Brightwater. Pick a partner pal, roam the town and
// three routes through a full day and night, befriend wild pals hiding in rustling tall grass with Shellcaps, battle CPU
// trainers, evolve your team and win the Beacon Badge from the lighthouse keeper before the clock runs out.
import * as THREE from '../vendor/three.module.min.js';
import {cinematic,bindQualityKey,quality} from '../js/fx3d.js';
import {buildWorld,terrainH,walkH,blocked,PATCHES,inPatch,routeAt,ROUTE_NAMES,SPOTS,TOWN,BOUNDS} from './world.js';
import {Grass,RUSTLERS} from './grass.js';
import {PalRig} from './rig.js';
import {VFX,glowDot} from './fx.js';
import {Sound} from './sound.js';
import {Battle,Director} from './battle.js';
import {SPECIES,MOVES,TYPES,ITEMS,ROUTES,TRAINERS,LEADER,FOLK,ORDER,STARTERS,makePal,refresh,movesAt,xpNeed,S,eff} from './data.js';
import {addRound,bestScore,saveBest} from '../js/kit3d/score.js';
import {controls,gamepad,deadzone} from '../js/kit3d/input.js';
import {stored,pickers,postButton,toast as line} from '../js/kit3d/ui.js';

const V=THREE.Vector3,$=id=>document.getElementById(id),cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,R=Math.random;
const ID='harborpals',LOG='pxd_harborpals_log';
const fmt=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0');};
const DIFF=[{n:'EASY',time:720,mult:1,tok:2},{n:'NORMAL',time:540,mult:1.3,tok:3},{n:'HARD',time:420,mult:1.6,tok:4}];
const DAY_SEC=480; // one full in-game day in real seconds
const nm=p=>SPECIES[p.sp].n;

/* ================= renderer / scene ================= */
const canvas=$('c');const Rn=new THREE.WebGLRenderer({canvas,powerPreference:'high-performance'});Rn.setPixelRatio(Math.min(devicePixelRatio,1.25));Rn.shadowMap.enabled=true;Rn.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xbcd0e4,70,260);
const cam=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,1200);
let gfx=quality();
const W=buildWorld(scene,Rn,gfx);
// solid scenery the battle camera must see past (houses, signs, trees, boats); terrain, sea, sky and glows are skipped
const OCC=[];scene.traverse(o=>{if(!o.isMesh||o===W.terrain)return;const m=o.material;if(!m||Array.isArray(m)||m.isShaderMaterial||m.transparent)return;OCC.push(o);});
const ray=new THREE.Raycaster();
function sightClear(from,to){const d=to.clone().sub(from);const L=d.length();ray.set(from,d.divideScalar(L));ray.far=L;return ray.intersectObjects(OCC,false).length===0;}
const hemi=new THREE.HemisphereLight(0xc8daf0,0x7a6a50,1.6);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d8,2.8);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:140});sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
const LIGHTS={sun,hemi,sunDir:new V(0,1,0)};
const grass=new Grass(scene,gfx);
const vfx=new VFX(scene);const snd=new Sound();

/* ================= options, log ================= */
let app='menu',opt={diff:1,starter:'drizzlet',fx:0,vol:.8};const saveOpt=stored('pxd_harborpals_opt',opt);if(!STARTERS.includes(opt.starter))opt.starter='drizzlet';
let log={seen:[],caught:[],runs:0,badges:0};function loadLog(){try{Object.assign(log,JSON.parse(localStorage.getItem(LOG))||{});}catch(e){}return log;}function saveLog(){try{localStorage.setItem(LOG,JSON.stringify(log));}catch(e){}}loadLog();

let run=null,battle=null,last=null,evoD=null,talkT=0;
const isNight=()=>{const h=tod();return h>=19.5||h<5.5;};
const tod=()=>run?((9+run.t/DAY_SEC*24)%24):10.5;
/* ================= actors ================= */
const PLAYER_PAL=[0xffd2b0,0x4a2c1c,0x2fa4a8,0x2a3450,0xe8402e,0xffffff,0xffb030,0xf8f0e0];
const player=new PalRig('trainer',{pal:PLAYER_PAL,eye:0x3a2a1a});scene.add(player.root);
const P={pos:new V(0,TOWN.h,6),yaw:Math.PI,spd:0,stepT:0,trail:[]};
let follower=null;
function setFollower(){const lead=run&&run.team[0];if(follower){scene.remove(follower.root);follower.dispose();follower=null;}if(!lead)return;
 follower=new PalRig(lead.sp,{eye:SPECIES[lead.sp].eye});follower.pal=lead;scene.add(follower.root);const b=P.pos.clone().add(new V(Math.sin(P.yaw)*-1.4,0,Math.cos(P.yaw)*-1.4));follower.root.position.copy(b);follower.root.position.y=walkH(b.x,b.z);
 P.trail=[];for(let i=0;i<20;i++)P.trail.push(follower.root.position.clone());}
// trainers, the gym keeper and townsfolk
const NPC=[];
function makeNPC(d,kind){const r=new PalRig('trainer',{pal:d.look,eye:0x2a1a10,cap:d.cap!==0});const h=walkH(d.x,d.z);r.root.position.set(d.x,h,d.z);r.root.rotation.y=d.yaw||0;scene.add(r.root);
 const n={d,r,kind,home:new V(d.x,h,d.z),yaw:d.yaw||0,state:'idle',t:R()*5,target:null,beaten:false};NPC.push(n);CIRCLES.push(n);return n;}
const CIRCLES=[];
for(const t of TRAINERS)makeNPC(t,'trainer');const leaderN=makeNPC(LEADER,'leader');for(const f of FOLK)makeNPC({...f,cap:0,n:'Townsfolk'},'folk');
// wild pals hiding in the tall grass
const HIDERS=[];
function routePick(route){const R0=ROUTES[route],night=isNight();const tab=night?R0.night:R0.day;let sum=tab.reduce((a,b)=>a+b[1],0),x=R()*sum;for(const[sp,w]of tab){x-=w;if(x<=0)return sp;}return tab[0][0];}
function makeHider(pi){const P0=PATCHES[pi];const h={pi,route:P0.route,pos:new V(),vel:new V(),sp:null,lvl:3,t:R()*4,peek:0,peekT:3+R()*6,rig:null,cool:0,dart:0};spawnHider(h);HIDERS.push(h);return h;}
function spawnHider(h){const P0=PATCHES[h.pi];const a=R()*6.28,r=Math.sqrt(R())*.7;const c=Math.cos(P0.a),s=Math.sin(P0.a),u=Math.cos(a)*r*P0.rx,v=Math.sin(a)*r*P0.rz;
 h.pos.set(P0.x+u*c-v*s,0,P0.z+u*s+v*c);h.pos.y=terrainH(h.pos.x,h.pos.z);h.sp=routePick(h.route);const lv=ROUTES[h.route].lv[run?run.diff:1];h.lvl=lv[0]+Math.floor(R()*(lv[1]-lv[0]+1));
 if(SPECIES[h.sp].evo===undefined&&!STARTERS.includes(h.sp))h.lvl+=2;h.cool=2;if(h.rig){scene.remove(h.rig.root);h.rig.dispose();h.rig=null;}h.peek=0;}
PATCHES.forEach((p,i)=>{const n=Math.max(2,Math.round(p.rx*p.rz/14));for(let k=0;k<n;k++)makeHider(i);});
// pickups: Shellcaps, tonics, coins and tea lying around the routes
const PICK_SPOTS=[[-44,2,'cap'],[-60,6,'tonic'],[-86,-6,'coins'],[-72,-14,'cap'],[-38,14,'super'],[-6,-48,'cap'],[18,-42,'coins'],[-30,-62,'tonic'],[22,-70,'cap'],[-4,-86,'revive'],[10,-58,'coins'],
 [40,-12,'cap'],[50,-24,'tonic'],[60,0,'coins'],[84,-20,'super'],[74,8,'cap'],[-20,10,'coins'],[22,-2,'tonic'],[-12,32,'cap'],[11,29,'coins']];
const PICKS=[];const capGeoRig=()=>new PalRig('shellcap',{still:true,scale:1.4});
const bottleG=new THREE.CapsuleGeometry(.09,.18,4,10),coinG=new THREE.CylinderGeometry(.15,.15,.04,18).rotateX(Math.PI/2);
for(const[x,z,k]of PICK_SPOTS){const g=new THREE.Group();let m;if(k==='cap'){m=capGeoRig();m.root.position.y=-.14;g.add(m.root);}else if(k==='coins'){m=new THREE.Mesh(coinG,new THREE.MeshStandardMaterial({color:0xffc840,metalness:.8,roughness:.3,emissive:0x402800}));g.add(m);}
 else{m=new THREE.Mesh(bottleG,new THREE.MeshStandardMaterial({color:k==='tonic'?0x5ad860:k==='super'?0x7ad0ff:0xffa040,roughness:.2,emissive:k==='tonic'?0x0a3010:0x0a2030,transparent:true,opacity:.9}));g.add(m);}
 const glow=glowDot(vfx.orbM.map,k==='coins'?0xffd860:0x9ff8e8,{opacity:.55});glow.scale.setScalar(.9);g.add(glow);
 g.position.set(x,walkH(x,z)+.45,z);scene.add(g);PICKS.push({x,z,k,g,t:0,cool:0});}
// thrown Shellcaps
const CAPS=[];
function capsule(from,to,dur,auto){const r=new PalRig('shellcap',{still:true,scale:1.6});r.root.position.copy(from);scene.add(r.root);const c={rig:r,root:r.root,from:from.clone(),to:to.clone(),dur,t:0,auto,open:0,glow:0,landed:false};CAPS.push(c);return c;}
function dropCapsule(c){c.drop=1;}

/* ================= run ================= */
function newRun(){const D=DIFF[opt.diff];const st=makePal(opt.starter,5,{met:'partner'});
 return{diff:opt.diff,clock:D.time,len:D.time,t:0,team:[st],box:[],items:{cap:5,tonic:3,super:0,revive:0},coins:80,badge:false,beaten:{},caught:0,thrown:0,wild:0,trainers:0,evos:0,levelups:0,seen:new Set([opt.starter]),species:new Set([opt.starter]),whiteouts:0,picks:0,done:false,id:Date.now()+'-'+(R()*1e6|0)};}
function start(o={}){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();if(o.diff!=null)opt.diff=o.diff;if(o.starter)opt.starter=o.starter;saveOpt();snd.init();snd.setVol(opt.vol);
 if(battle){battle.cleanup();battle=null;}evoD=null;run=newRun();loadLog();
 P.pos.copy(SPOTS.spawn);P.pos.y=walkH(P.pos.x,P.pos.z);P.yaw=Math.PI;camS.yaw=0;camS.pitch=.42;camS.dist=8;camS.snap=true;
 for(const n of NPC){n.beaten=false;n.state='idle';n.r.root.position.copy(n.home);n.r.root.rotation.y=n.yaw;}
 for(const h of HIDERS)spawnHider(h);for(const p of PICKS){p.cool=0;p.g.visible=true;}
 setFollower();vfx.clear();$('toasts').innerHTML='';hideAll();$('hud').hidden=false;document.body.classList.add('playing');app='play';snd.run(true);snd.setMode('town');hudBuild();
 banner('BRIGHTWATER HARBOUR','Win the Beacon Badge at the lighthouse before the day is out','#ffd27a',3.4);setTimeout(()=>snd.play('horn'),600);}
function seen(sp){if(!run)return;run.seen.add(sp);if(!log.seen.includes(sp)){log.seen.push(sp);saveLog();}}

/* ================= camera ================= */
const camS={yaw:0,pitch:.42,dist:8,snap:true,look:new V(),pos:new V(),drag:0};
function updateCam(dt,moving){if(battle||evoD)return;const target=P.pos.clone().add(new V(0,1.2,0));
 // drift behind the player while walking
 if(moving&&!camS.drag){let d=(P.yaw+Math.PI)-camS.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));camS.yaw+=d*Math.min(1,dt*.8);}
 const off=new V(Math.sin(camS.yaw)*Math.cos(camS.pitch),Math.sin(camS.pitch),Math.cos(camS.yaw)*Math.cos(camS.pitch)).multiplyScalar(camS.dist);
 let want=target.clone().add(off);for(let k=.15;k<=1.001;k+=.05){const q=target.clone().addScaledVector(off,k);if(camHit(q.x,q.z,q.y)){want=target.clone().addScaledVector(off,Math.max(.12,k-.08));break;}}const gy=terrainH(want.x,want.z);if(want.y<gy+1)want.y=gy+1;
 if(camS.snap){camS.pos.copy(want);camS.look.copy(target);camS.snap=false;}else{const k=1-Math.exp(-dt*6);camS.pos.lerp(want,k);camS.look.lerp(target,1-Math.exp(-dt*10));}
 cam.position.copy(camS.pos);cam.lookAt(camS.look);}

function camHit(x,z,y){for(const b of W.BOX)if(x>b.x0-.3&&x<b.x1+.3&&z>b.z0-.3&&z<b.z1+.3&&y<TOWN.h+9)return true;return false;}
/* ================= input ================= */
const drag={on:false,x:0,y:0};const touch={id:null,x:0,y:0};
const I=controls(canvas,{canLock:()=>false,look:e=>drag.on,menu:()=>true,
 onKey:(e,first)=>{if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(!first)return;
  if(app==='menu'&&e.code==='Enter'){$('go').click();return;}
  if(e.code==='KeyP'||(e.code==='Escape'&&app==='play'&&$('panel').hidden&&!battle)){if(app==='play')pause(true);else if(app==='paused')pause(false);return;}
  if(e.code==='Escape'&&!$('panel').hidden){closePanel();return;}
  if(app==='play'&&battle){if(e.code==='Escape'||e.code==='Backspace'){battle.back();return;}const n={Digit1:0,Digit2:1,Digit3:2,Digit4:3}[e.code];if(n!=null)battle.key(n);return;}
  if(app==='play'&&!battle&&!evoD&&$('panel').hidden){if(e.code==='Tab')cycleLead();const n={Digit1:0,Digit2:1,Digit3:2}[e.code];if(n!=null)setLead(n);}}});
canvas.addEventListener('pointerdown',e=>{drag.on=true;drag.x=e.clientX;drag.y=e.clientY;camS.drag=1;});
addEventListener('pointerup',()=>{drag.on=false;camS.drag=0;});
addEventListener('pointermove',e=>{if(!drag.on||battle)return;camS.yaw-=(e.clientX-drag.x)*.006;camS.pitch=cl(camS.pitch+(e.clientY-drag.y)*.004,.12,1.2);drag.x=e.clientX;drag.y=e.clientY;});
addEventListener('wheel',e=>{if(app==='play'&&!battle)camS.dist=cl(camS.dist+Math.sign(e.deltaY)*.8,4,16);},{passive:true});
// touch stick and buttons
{const st=$('stick'),kn=$('knob');const mv=e=>{const r=st.getBoundingClientRect();const x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const l=Math.min(1,Math.hypot(x,y))/(Math.hypot(x,y)||1);touch.x=x*l;touch.y=y*l;kn.style.transform=`translate(${touch.x*40}px,${touch.y*40}px)`;};
 st.addEventListener('pointerdown',e=>{touch.id=e.pointerId;mv(e);e.stopPropagation();});addEventListener('pointermove',e=>{if(e.pointerId===touch.id)mv(e);});addEventListener('pointerup',e=>{if(e.pointerId===touch.id){touch.id=null;touch.x=touch.y=0;kn.style.transform='';}});
 $('tE').onclick=()=>{I.edge.KeyE=true;};$('tTab').onclick=()=>cycleLead();$('tCam').onclick=()=>{camS.yaw=P.yaw+Math.PI;};$('tPause').onclick=()=>pause(app==='play');}
let padPrev={};
function readPad(){const g=gamepad();if(!g)return{x:0,z:0,a:0};const b=i=>g.buttons[i]&&g.buttons[i].pressed,ed=i=>b(i)&&!padPrev[i];
 const o={x:deadzone(g.axes[0]||0),z:deadzone(g.axes[1]||0),a:ed(0),lb:ed(4),rb:ed(5),st:ed(9),b:ed(1),rx:deadzone(g.axes[2]||0)};for(const i of[0,1,4,5,9])padPrev[i]=b(i);camS.yaw-=o.rx*.05;return o;}

/* ================= overworld ================= */
function cycleLead(){if(!run||run.team.length<2)return;const alive=run.team.filter(p=>p.hp>0);if(alive.length<2&&run.team[0].hp>0)return;run.team.push(run.team.shift());let g=0;while(run.team[0].hp<=0&&g++<4)run.team.push(run.team.shift());setFollower();hudBuild();snd.cry(run.team[0].sp);toast(`${nm(run.team[0])} takes the lead.`);}
function setLead(i){if(!run||!run.team[i]||i===0)return;const p=run.team.splice(i,1)[0];run.team.unshift(p);setFollower();hudBuild();snd.cry(p.sp);toast(`${nm(p)} takes the lead.`);}
const _f=new V(),_r=new V();
function movePlayer(dt,inp){let mx=inp.x,mz=inp.z;const k=I.keys;if(k.KeyW||k.ArrowUp)mz-=1;if(k.KeyS||k.ArrowDown)mz+=1;if(k.KeyA||k.ArrowLeft)mx-=1;if(k.KeyD||k.ArrowRight)mx+=1;
 if(k.KeyZ)camS.yaw+=dt*2;if(k.KeyC)camS.yaw-=dt*2;
 const L=Math.hypot(mx,mz);if(L>1){mx/=L;mz/=L;}
 _f.set(-Math.sin(camS.yaw),0,-Math.cos(camS.yaw));_r.set(Math.cos(camS.yaw),0,-Math.sin(camS.yaw));
 const dir=new V().addScaledVector(_r,mx).addScaledVector(_f,-mz);const run_=k.ShiftLeft||k.ShiftRight||Math.hypot(mx,mz)>.95&&inp.x!==0;const sp=(run_?6.6:4.2)*Math.min(1,Math.hypot(mx,mz));
 let moving=sp>.1;if(moving){const want=Math.atan2(dir.x,dir.z);let d=want-P.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));P.yaw+=d*Math.min(1,dt*12);
  const step=dir.normalize().multiplyScalar(sp*dt);const nx=P.pos.x+step.x,nz=P.pos.z+step.z;
  const ok=(x,z)=>!blocked(x,z,.35)&&Math.abs(walkH(x,z)-walkH(P.pos.x,P.pos.z))<.7&&!npcBlock(x,z);
  if(ok(nx,nz)){P.pos.x=nx;P.pos.z=nz;}else if(ok(nx,P.pos.z))P.pos.x=nx;else if(ok(P.pos.x,nz))P.pos.z=nz;else moving=false;}
 P.spd=lerp(P.spd,moving?sp:0,Math.min(1,dt*10));const gy=walkH(P.pos.x,P.pos.z);P.pos.y=lerp(P.pos.y,gy,Math.min(1,dt*14));
 player.root.position.copy(P.pos);player.root.rotation.y=P.yaw;player.speed=P.spd/2.4;
 if(P.spd>.5){P.stepT-=dt*P.spd*.5;if(P.stepT<0){P.stepT=.55;snd.play(inPatch(P.pos.x,P.pos.z)?'stepg':'step',.8);}}
 return moving;}
function npcBlock(x,z){for(const n of NPC){const p=n.r.root.position;if((x-p.x)**2+(z-p.z)**2<.5)return true;}return false;}
function updateFollower(dt){if(!follower)return;const last=P.trail[P.trail.length-1];if(!last||last.distanceTo(P.pos)>.45){P.trail.push(P.pos.clone());if(P.trail.length>24)P.trail.shift();}
 const tgt=P.trail[Math.max(0,P.trail.length-4)];const fp=follower.root.position;const d=Math.hypot(tgt.x-fp.x,tgt.z-fp.z);
 if(d>.25){const s=Math.min(d,dt*Math.max(3,d*3.2));fp.x+=(tgt.x-fp.x)/d*s;fp.z+=(tgt.z-fp.z)/d*s;follower.root.rotation.y=Math.atan2(tgt.x-fp.x,tgt.z-fp.z);follower.speed=s/dt/2.2;}else follower.speed=0;
 if(fp.distanceTo(P.pos)>9){fp.copy(P.pos);}
 fp.y=lerp(fp.y,walkH(fp.x,fp.z),Math.min(1,dt*10));follower.update(dt);}
// wild pals: drift in the grass, rustle, peek out, dart at the player, start a battle on contact
function updateHiders(dt){const night=isNight();const near=[];
 for(const h of HIDERS){h.t+=dt;h.cool=Math.max(0,h.cool-dt);const P0=PATCHES[h.pi];const dP=Math.hypot(P.pos.x-h.pos.x,P.pos.z-h.pos.z);
  // wander inside the patch, dart toward a nearby player now and then
  if(dP<5&&h.cool<=0&&R()<dt*.5)h.dart=1.2;
  let tx=Math.sin(h.t*.37+h.pi)*1.1,tz=Math.cos(h.t*.29+h.pi*2)*1.1;if(h.dart>0){h.dart-=dt;tx=(P.pos.x-h.pos.x)*.9;tz=(P.pos.z-h.pos.z)*.9;}
  const nx=h.pos.x+tx*dt*(h.dart>0?2.2:.6),nz=h.pos.z+tz*dt*(h.dart>0?2.2:.6);if(inPatch(nx,nz)&&inPatch(nx,nz).p===P0){h.pos.x=nx;h.pos.z=nz;h.pos.y=terrainH(nx,nz);}
  near.push([h,dP]);
  // peeking: the pal pops its head out of the grass for a moment
  if(dP<16){h.peekT-=dt;if(h.peekT<0&&!h.rig){h.rig=new PalRig(h.sp,{eye:SPECIES[h.sp].eye,scale:.9});scene.add(h.rig.root);h.peek=0;h.peekDir=1;h.peekT=1.6+R()*1.2;}}
  if(h.rig){h.peek=cl(h.peek+dt*(h.peekDir>0?2.5:-2.5),0,1);if(h.peekDir>0){h.peekT-=dt;if(h.peekT<0)h.peekDir=-1;}const r=h.rig;r.root.position.set(h.pos.x,h.pos.y-r.h*(1-.62*h.peek)-.15,h.pos.z);r.root.rotation.y=Math.atan2(P.pos.x-h.pos.x,P.pos.z-h.pos.z);r.update(dt);
   if(h.peek<=0&&h.peekDir<0){scene.remove(r.root);r.dispose();h.rig=null;h.peekT=4+R()*7;}}
  if(dP<1.05&&h.cool<=0&&app==='play'&&!battle&&!evoD&&run.team.some(p=>p.hp>0)){startWild(h);return;}}
 near.sort((a,b)=>a[1]-b[1]);for(let i=0;i<RUSTLERS;i++){const n=near[i];if(!n||n[1]>40){grass.rustle(i,0,0,1,0);continue;}const h=n[0];const s=(.5+.5*Math.max(0,Math.sin(h.t*3.1+h.pi)))*(h.dart>0?1.6:1)*(night?.8:1);grass.rustle(i,h.pos.x,h.pos.z,1.3,s);
  if(R()<dt*1.2*s)vfx.leaf.emit(new V(h.pos.x+(R()-.5)*.6,h.pos.y+.7,h.pos.z+(R()-.5)*.6),new V((R()-.5)*1.5,1.5+R(),(R()-.5)*1.5),new THREE.Color(0x8ad05a),.16,.8,2.5,1,6);
  if(n[1]<7&&R()<dt*.4)snd.play('rustle',cl(1-n[1]/7,.1,1));}}
// CPU trainers spot the player in a cone in front of them and walk over
function updateNPCs(dt){for(const n of NPC){const r=n.r,p=r.root.position;n.t+=dt;
  if(n.kind==='folk'){if(!n.target||p.distanceTo(n.target)<.4||n.t>8){n.t=0;const a=R()*6.28;n.target=new V(n.home.x+Math.cos(a)*5,0,n.home.z+Math.sin(a)*5);if(blocked(n.target.x,n.target.z,.4))n.target=n.home.clone();}
   const d=new V(n.target.x-p.x,0,n.target.z-p.z);const L=d.length();if(L>.3){const s=Math.min(L,dt*1.4);const nx=p.x+d.x/L*s,nz=p.z+d.z/L*s;if(!blocked(nx,nz,.3)&&Math.hypot(nx-P.pos.x,nz-P.pos.z)>1){p.x=nx;p.z=nz;r.speed=.6;}else{r.speed=0;n.target=null;}r.root.rotation.y=Math.atan2(d.x,d.z);}else r.speed=0;p.y=walkH(p.x,p.z);}
  else if(n.state==='walk'&&app==='play'){const d=new V(P.pos.x-p.x,0,P.pos.z-p.z);const L=d.length();if(L>1.9){const s=dt*3.2;p.x+=d.x/L*s;p.z+=d.z/L*s;p.y=walkH(p.x,p.z);r.speed=1.3;r.root.rotation.y=Math.atan2(d.x,d.z);}
   else{r.speed=0;n.state='talk';startTrainer(n);}}
  else if(n.kind==='trainer'&&!n.beaten&&app==='play'&&!battle&&!evoD&&$('panel').hidden&&n.state==='idle'){const d=new V(P.pos.x-p.x,0,P.pos.z-p.z),L=d.length();if(L<9){const f=new V(Math.sin(n.yaw),0,Math.cos(n.yaw));if(d.normalize().dot(f)>.8||L<2.2){n.state='walk';snd.play('spot');n.bang=1.6;P.spd=0;player.speed=0;camS.yaw=Math.atan2(P.pos.x-p.x,P.pos.z-p.z)+.6;}}
   r.speed=0;r.root.rotation.y=n.yaw+Math.sin(n.t*.4)*.5;}
  else if(n.state==='idle')r.speed=0;
  if(n.bang)n.bang=Math.max(0,n.bang-dt);
  r.update(dt);}}
function updatePicks(dt,t){for(const p of PICKS){if(p.cool>0){p.cool-=dt;if(p.cool<=0)p.g.visible=true;continue;}p.g.rotation.y=t*1.6;p.g.position.y=walkH(p.x,p.z)+.45+Math.sin(t*2+p.x)*.08;
  if(Math.hypot(P.pos.x-p.x,P.pos.z-p.z)<1.1&&app==='play'&&!battle){p.g.visible=false;p.cool=100;run.picks++;snd.play('pickup');vfx.glow.burst(p.g.position.clone(),16,2,new THREE.Color(0x9ff8e8),.3,.5,{up:true});
   if(p.k==='coins'){const c=20+Math.floor(R()*3)*10;run.coins+=c;toast(`Found ${c} coins!`);}else{const n=p.k==='cap'?2:1;run.items[p.k]+=n;toast(`Found ${n>1?n+' ':'a '}${ITEMS[p.k].n}${n>1?'s':''}!`);}hudBuild();}}}
function updateCaps(dt){for(let i=CAPS.length-1;i>=0;i--){const c=CAPS[i];c.t+=dt;const k=Math.min(1,c.t/c.dur);if(!c.landed){c.root.position.copy(c.from).lerp(c.to,k);c.root.position.y+=Math.sin(k*Math.PI)*1.4;c.root.rotation.x=-k*Math.PI*4;if(k>=1){c.landed=true;c.root.rotation.x=0;if(c.auto){c.open=1;c.life=.5;}}}
  c.rig.lidOpen=lerp(c.rig.lidOpen,c.open,Math.min(1,dt*12));if(c.glow)c.rig.flash=.6;c.rig.update(dt);
  if(c.auto&&c.landed){c.life-=dt;c.rig.setFade(Math.max(0,c.life*2));if(c.life<=0){scene.remove(c.root);c.rig.dispose();CAPS.splice(i,1);}}
  else if(c.drop){c.drop+=dt;c.rig.setFade(Math.max(0,1-c.drop));if(c.drop>1){scene.remove(c.root);c.rig.dispose();CAPS.splice(i,1);}}}}

/* ================= interactions: doors, talking ================= */
function nearThing(){const p=P.pos;if(p.distanceTo(new V(SPOTS.centre.x,p.y,SPOTS.centre.z))<2.2)return{k:'centre',t:'Enter the Pal Centre (heal your pals)'};
 if(p.distanceTo(new V(SPOTS.shop.x,p.y,SPOTS.shop.z))<2.2)return{k:'shop',t:'Enter the Harbour Mart'};
 for(const n of NPC){const q=n.r.root.position;if(Math.hypot(q.x-p.x,q.z-p.z)<2.4){if(n.kind==='leader')return{k:'leader',n,t:run.badge?'Talk to Keeper Isolde':'Challenge Keeper Isolde'};return{k:'talk',n,t:'Talk to '+(n.d.n||'them')};}}
 return null;}
const FOLK_LINES=['Rustling grass means a wild pal is hiding there. Walk into it!','Weaken a wild pal before you throw a Shellcap. A burn or a stun helps too.','The Pal Centre heals your whole team for free.','TIDE beats EMBER, EMBER beats LEAF, LEAF beats TIDE. SPARK zaps TIDE and GALE!','At night different pals come out. Fizzbulbs love the lamps.','Keeper Isolde\'s last pal is a Torrentail. LEAF and SPARK work well on it.','Pals that reach level 8 evolve into something much stronger!'];
function interact(){const th=nearThing();if(!th)return;
 if(th.k==='centre'){openCentre();return;}if(th.k==='shop'){openShop();return;}
 if(th.k==='leader'){if(run.badge){toast('“The light will always guide you home.”');return;}startTrainer(th.n);return;}
 if(th.k==='talk'){const n=th.n;n.r.root.rotation.y=Math.atan2(P.pos.x-n.r.root.position.x,P.pos.z-n.r.root.position.z);if(n.kind==='folk'){toast('“'+FOLK_LINES[(NPC.indexOf(n)+Math.floor(run.t/20))%FOLK_LINES.length]+'”');n.r.play('cheer');}
  else if(n.beaten)toast(`“${n.d.lose}”`);else startTrainer(n);}}
/* panels */
let panelSel=null;
function openPanel(eye,title,body){$('peye').textContent=eye;$('ptitle').innerHTML=title;$('pbody').innerHTML=body;$('panel').hidden=false;app='panel';}
function closePanel(){$('panel').hidden=true;if(app==='panel')app='play';panelSel=null;hudBuild();}
$('pclose').onclick=closePanel;
function openCentre(){snd.play('door');for(const p of[...run.team,...run.box]){p.hp=p.max;p.st=null;}snd.play('heal');flash('evo');renderCentre();setFollower();}
function renderCentre(){const card=(p,where,i)=>`<button class="pc ${panelSel&&panelSel[0]===where&&panelSel[1]===i?'sel':''}" data-w="${where}" data-i="${i}" style="--tc:${TYPES[SPECIES[p.sp].t].c}">${nm(p)} · Lv${p.lvl}<span>${TYPES[SPECIES[p.sp].t].n} · ${p.hp}/${p.max} HP${i===0&&where==='t'?' · LEAD':''}</span></button>`;
 openPanel('PAL CENTRE · YOUR TEAM IS FULLY HEALED','TEAM &amp; HARBOUR BOX<em style="color:#2bb3a6">.</em>',`<div class="slots">${run.team.map((p,i)=>card(p,'t',i)).join('')}</div><p class="note">Up to 3 pals travel with you. Pick a pal, then another, to swap them or change the order. The first pal leads.</p><div class="box">${run.box.length?run.box.map((p,i)=>card(p,'b',i)).join(''):'<p class="note">The Harbour Box is empty. Pals you catch with a full team wait here.</p>'}</div>`);
 $('pbody').querySelectorAll('.pc').forEach(b=>b.onclick=()=>{const w=b.dataset.w,i=+b.dataset.i;snd.play('click');if(!panelSel){panelSel=[w,i];renderCentre();return;}
  const [w0,i0]=panelSel;panelSel=null;const A=w0==='t'?run.team:run.box,B=w==='t'?run.team:run.box;const a=A[i0],c=B[i];A[i0]=c;B[i]=a;setFollower();renderCentre();});}
function openShop(){snd.play('door');renderShop();}
function renderShop(){openPanel('HARBOUR MART · EVERYTHING A TRAINER NEEDS','THE HARBOUR MART<em style="color:#d84a3a">.</em>',`<p class="coins">YOUR COINS: ${run.coins}</p>`+['cap','tonic','super','revive'].map(k=>{const I=ITEMS[k];return`<div class="it"><span class="ic">${I.i}</span><span class="tx"><b>${I.n} · ${I.price}c</b>${I.d} You have ${run.items[k]}.</span><button data-k="${k}" ${run.coins<I.price?'disabled':''}>BUY</button></div>`;}).join(''));
 $('pbody').querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.k,I=ITEMS[k];if(run.coins<I.price){snd.play('no');return;}run.coins-=I.price;run.items[k]++;snd.play('buy');renderShop();});}

/* ================= battles ================= */
const G={scene,vfx,snd,H:walkH,get run(){return run;},get diff(){return run?run.diff:1;},player,capsule,dropCapsule,seen,get reduced(){return!!opt.fx;},onChoose:null};
// would the battle cameras (wide shot and over-the-shoulder) see both pals from this stage?
function stageClear({A,B,d}){const s=new V(-d.z,0,d.x),y=(walkH(A.x,A.z)+walkH(B.x,B.z))/2,mid=A.clone().lerp(B,.5);mid.y=y+.7;
 const wide=mid.clone().addScaledVector(s,6).addScaledVector(d,-1.2);wide.y=y+2.1+.6;const sh=A.clone().addScaledVector(d,-2.3).addScaledVector(s,1.7);sh.y=y+1.6;
 const a=A.clone();a.y=walkH(A.x,A.z)+.6;const b=B.clone();b.y=walkH(B.x,B.z)+.6;
 const me=A.clone().addScaledVector(d,-3.2).addScaledVector(s,2.6);me.y=y+2.0;const m2=mid.clone();m2.y+=1.2;
 for(const c of[wide,sh,me])for(const t of[a,b,m2])if(!sightClear(c,t))return false;
 // nothing big right in front of the lens either (a sign or a trunk filling a corner of the frame)
 for(const c of[wide,sh,me]){const f=m2.clone().sub(c).normalize(),r=new V(-f.z,0,f.x);for(const k of[-1.6,1.6]){const q=c.clone().addScaledVector(f,3.5).addScaledVector(r,k);q.y+=.4;if(!sightClear(c,q))return false;}}
 return true;}
function stageFor(from,toward,len=4.8){let dir=toward.clone().sub(from).setY(0);if(dir.lengthSq()<.01)dir.set(Math.sin(P.yaw),0,Math.cos(P.yaw));dir.normalize();
 let best=null;for(const a of[0,.5,-.5,1,-1,1.6,-1.6,2.2,-2.2,Math.PI]){const d=dir.clone().applyAxisAngle(new V(0,1,0),a);const A=from.clone().addScaledVector(d,1.2),B=A.clone().addScaledVector(d,len);
  const okB=walkH(B.x,B.z)>.35&&Math.abs(walkH(B.x,B.z)-walkH(A.x,A.z))<1.6&&walkH(A.x,A.z)>.35;if(!okB)continue;const st={A,B,d};if(!best)best=st;if(stageClear(st)){best=st;break;}}
 if(!best){const d=dir;best={A:from.clone(),B:from.clone().addScaledVector(d,len),d};}return best;}
function enterBattle(kind,foe,trainer,stage){app='play';flash('go');snd.setMode('battle');P.spd=0;player.speed=0;
 const d=stage.d,side=new V(-d.z,0,d.x);
 // the trainer steps behind their pal
 P.pos.copy(stage.A).addScaledVector(d,-1.7).addScaledVector(side,-1.3);P.pos.y=walkH(P.pos.x,P.pos.z);player.root.position.copy(P.pos);P.yaw=Math.atan2(d.x,d.z);player.root.rotation.y=P.yaw;
 if(trainer){const q=stage.B.clone().addScaledVector(d,2).addScaledVector(side,-1.2);q.y=walkH(q.x,q.z);trainer.rig.root.position.copy(q);trainer.rig.root.rotation.y=P.yaw+Math.PI;}
 if(follower)follower.root.visible=false;
 grass.flatten(0,stage.A.x,stage.A.z,2.6);grass.flatten(1,stage.B.x,stage.B.z,2.8);
 document.body.classList.add('inbattle');battle=new Battle(G,{kind,foe,trainer,A:stage.A,B:stage.B});}
function startWild(h){const foe=makePal(h.sp,h.lvl);if(h.rig){scene.remove(h.rig.root);h.rig.dispose();h.rig=null;}run.wildH=h;seen(h.sp);
 const st=stageFor(P.pos,h.pos);enterBattle('wild',[foe],null,st);}
function startTrainer(n){if(battle||n.beaten)return;const L=n.d.lv[run.diff],team=n.d.team.map(([sp,o])=>{const p=makePal(sp,L+o);return p;});
 const tr={n:n.d.n,rig:n.r,lose:n.d.lose,pay:n.d.pay,npc:n};toast(`“${n.d.hi}”`);
 let st;if(n.kind==='leader'){const G0=SPOTS.gym,ax=new V(1,0,-.4).normalize();const A=G0.clone().addScaledVector(ax,-2.9),B=G0.clone().addScaledVector(ax,2.9);st={A,B,d:ax};}
 else st=stageFor(P.pos,n.r.root.position,5);
 enterBattle(n.kind==='leader'?'gym':'trainer',team,tr,st);}
function endBattle(){const b=battle,res=b.result;b.cleanup();battle=null;grass.flatten(0,0,0,0);grass.flatten(1,0,0,0);snd.setMode('town');
 const tr=b.foeT;if(follower)follower.root.visible=true;
 if(res==='caught'){const p=b.caught;p.hp=Math.max(1,p.hp);p.st=null;p.caught=1;run.caught++;run.species.add(p.sp);if(!log.caught.includes(p.sp)){log.caught.push(p.sp);saveLog();}
  if(run.team.length<3){run.team.push(p);toast(`${nm(p)} joined your team!`);}else{run.box.push(p);toast(`${nm(p)} was sent to the Harbour Box. Swap at the Pal Centre.`);}}
 if(res==='win'){if(tr){tr.npc.beaten=true;tr.npc.state='done';run.trainers++;if(tr.npc.kind==='leader'){run.badge=true;log.badges++;saveLog();}}else run.wild++;}
 if(res==='lose'){run.whiteouts++;const lost=Math.floor(run.coins*.3);run.coins-=lost;for(const p of run.team){p.hp=p.max;p.st=null;}P.pos.set(SPOTS.centre.x,TOWN.h,SPOTS.centre.z+2.5);P.yaw=0;camS.snap=true;camS.yaw=0;
  toast(`You rushed back to the Pal Centre${lost?` and dropped ${lost} coins`:''}.`);if(tr)tr.npc.state='idle',tr.npc.r.root.position.copy(tr.npc.home);}
 if(tr&&res!=='lose'){tr.npc.r.root.position.copy(tr.npc.home);tr.npc.r.root.rotation.y=tr.npc.yaw;}
 if(run.wildH){const h=run.wildH;run.wildH=null;spawnHider(h);h.cool=4;}
 for(const p of run.team){p.mods={atk:0,def:0,spd:0};}
 // the lead may have fainted: put a healthy pal first
 if(run.team[0].hp<=0){const i=run.team.findIndex(p=>p.hp>0);if(i>0){const p=run.team.splice(i,1)[0];run.team.unshift(p);}}
 setFollower();camS.snap=true;if(res!=='lose')camS.yaw=P.yaw+Math.PI;hudBuild();document.body.classList.remove('inbattle');
 // evolutions, then the badge
 const evo=run.team.find(p=>SPECIES[p.sp].evo&&p.lvl>=SPECIES[p.sp].evo[1]&&p.hp>0);if(evo)evolve(evo);
 if(run.badge&&!run.done){if(evoD)evoD.call(()=>badgeWin());else badgeWin();}}
function badgeWin(){snd.play('badge');banner('BEACON BADGE!','Keeper Isolde lights the lamp for you','#ffd050',3);run.done=true;setTimeout(()=>finish(true),2600);}
/* evolution cutscene */
let evoRig=null,evoNew=null;
function evolve(p){const to=SPECIES[p.sp].evo[0],from=p.sp;const D=new Director();evoD=D;const fwd=new V(Math.sin(P.yaw),0,Math.cos(P.yaw));const at=P.pos.clone().addScaledVector(fwd,2.2);at.y=walkH(at.x,at.z);
 if(follower)follower.root.visible=false;
 D.call(()=>{evoRig=new PalRig(from,{eye:SPECIES[from].eye,scale:1.2});evoRig.root.position.copy(at);evoRig.root.rotation.y=P.yaw+Math.PI;scene.add(evoRig.root);evoNew=new PalRig(to,{eye:SPECIES[to].eye,scale:1.2});evoNew.root.position.copy(at);evoNew.root.rotation.y=P.yaw+Math.PI;evoNew.root.visible=false;scene.add(evoNew.root);
  banner('WHAT?',`${SPECIES[from].n} is evolving!`,'#ffffff',2.2);snd.play('evolve');player.play('cheer');});
 D.add(3.2,null,k=>{const rate=2+k*k*14;const show=Math.sin(D.t*rate*Math.PI)>0||k>.97;evoRig.root.visible=!show||k<.15;evoNew.root.visible=show&&k>=.15;for(const r of[evoRig,evoNew]){r.flash=.4+k*.6;r.flashC.set(0xffffff);}
  if(R()<.5)vfx.glow.emit(at.clone().add(new V((R()-.5)*2,R()*2,(R()-.5)*2)),new V(0,1,0),new THREE.Color(0xfff8e0),.3,.6);});
 D.add(2.4,()=>{flash('evo');scene.remove(evoRig.root);evoRig.dispose();evoRig=null;evoNew.root.visible=true;evoNew.flash=1;evoNew.play('happy');snd.play('evolved');snd.cry(to);
  const ratio=p.hp/p.max;p.sp=to;refresh(p);p.hp=Math.max(1,Math.round(p.max*ratio));p.moves=movesAt(to,p.lvl);run.evos++;run.species.add(to);seen(to);
  vfx.star.burst(at.clone().add(new V(0,1,0)),24,3,new THREE.Color(0xfff0a0),.4,1,{up:true,spin:6});banner(`${SPECIES[to].n.toUpperCase()}!`,`${SPECIES[from].n} evolved into ${SPECIES[to].n}!`,'#ffd050',2.4);hudBuild();});
 D.call(()=>{scene.remove(evoNew.root);evoNew.dispose();evoNew=null;evoD=null;setFollower();camS.snap=true;
  const more=run.team.find(q=>SPECIES[q.sp].evo&&q.lvl>=SPECIES[q.sp].evo[1]&&q.hp>0);if(more)evolve(more);});}
function evoCam(dt){if(!evoD)return;const fwd=new V(Math.sin(P.yaw),0,Math.cos(P.yaw)),side=new V(-fwd.z,0,fwd.x);const at=P.pos.clone().addScaledVector(fwd,2.2);const t=performance.now()/1000;
 cam.position.copy(P.pos).addScaledVector(fwd,-.6).addScaledVector(side,1.6+Math.sin(t*.3)*.3);cam.position.y=at.y+1.9;cam.lookAt(at.x,walkH(at.x,at.z)+.8,at.z);}

/* ================= HUD ================= */
let banT=0;
function banner(t,s,col,dur=2.4){$('bt').textContent=t;$('bt').style.color=col||'#fff';$('bs').textContent=s||'';$('bs').style.display=s?'':'none';$('banner').classList.add('on');banT=dur;}
function toast(t){const h=$('toasts');for(const c of[...h.children])if(c.textContent===t)c.remove();const d=line(h,'',3600,3);d.textContent=t;}
function flash(k){const f=$('flash');f.className='';void f.offsetWidth;f.className=k;}
function hudBuild(){if(!run)return;$('team').innerHTML=run.team.map((p,i)=>{const T=TYPES[SPECIES[p.sp].t],k=p.hp/p.max,ev=SPECIES[p.sp].evo;return`<div class="tp ${i===0?'lead':''} ${p.hp<=0?'out':''}" style="--tc:${T.c}"><b>${i===0?'▲ ':''}${nm(p)} <small>Lv${p.lvl}</small></b>${T.i} ${T.n} · ${Math.ceil(p.hp)}/${p.max}${ev&&p.lvl>=ev[1]-1?' <span class="ev">✦</span>':''}<div class="hp"><i class="${k>.5?'':k>.2?'mid':'low'}" style="width:${k*100}%"></i></div></div>`;}).join('');
 $('wallet').innerHTML=`<span>◉ <b>${run.coins}</b></span><span>◒ <b>${run.items.cap}</b></span><span>✚ <b>${run.items.tonic+run.items.super}</b></span><span class="${run.badge?'badge':'nob'}">✪ BADGE</span>`;}
function goalText(){const lead=run.team[0],beaten=TRAINERS.filter(t=>NPC.find(n=>n.d===t).beaten).length;
 if(run.badge)return'<b>Beacon Badge won!</b>';
 const avg=run.team.reduce((a,p)=>a+p.lvl,0)/run.team.length;
 if(run.team.length<2)return'<b>Goal:</b> catch a second pal: weaken one in the tall grass, then throw a Shellcap.';
 if(avg<LEADER.lv[run.diff]-1)return`<b>Goal:</b> train your team (avg Lv ${avg.toFixed(1)}) on the routes · trainers beaten ${beaten}/${TRAINERS.length}`;
 return'<b>Goal:</b> challenge <b>Keeper Isolde</b> at the Beacon Gym (lighthouse, east along Cliff Walk).';}
const mctx=$('mini').getContext('2d');
function hudTick(){if(!run)return;const left=run.clock;$('tleft').textContent=fmt(left);$('tfill').style.transform=`scaleX(${cl(left/run.len,0,1)})`;$('clock').classList.toggle('urgent',left<45);
 const h=tod();$('tod').textContent=(h>=6&&h<18.5?'☀ ':'☾ ')+String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor((h%1)*60)).padStart(2,'0');
 $('area').textContent=ROUTE_NAMES[routeAt(P.pos.x,P.pos.z)];$('goal').innerHTML=goalText();
 const th=!battle&&!evoD&&app==='play'?nearThing():null;$('prompt').hidden=!th;if(th)$('ptext').textContent=th.t;
 // minimap
 const M=W.minimap,c=mctx,S=M.S;c.save();c.clearRect(0,0,160,132);const[px,pz]=M.toPx(P.pos.x,P.pos.z);c.translate(80,66);c.translate(-px*.95,-pz*.95);c.scale(.95,.95);c.drawImage(M.canvas,0,0);
 const dot=(x,z,col,r=3)=>{const[a,b]=M.toPx(x,z);c.fillStyle=col;c.beginPath();c.arc(a,b,r,0,7);c.fill();};
 dot(SPOTS.centre.x,SPOTS.centre.z,'#2bb3a6',4);dot(SPOTS.shop.x,SPOTS.shop.z,'#e84a3a',4);dot(SPOTS.gym.x,SPOTS.gym.z,'#ffd050',5);
 for(const n of NPC)if(n.kind!=='folk')dot(n.r.root.position.x,n.r.root.position.z,n.beaten?'#888':'#ff6a4a',2.5);
 c.restore();c.save();c.translate(80,66);c.rotate(-P.yaw+Math.PI);c.fillStyle='#fff';c.beginPath();c.moveTo(0,-6);c.lineTo(4,5);c.lineTo(-4,5);c.closePath();c.fill();c.restore();}
const _t=new V();
function tagsTick(){const host=$('tags');if(app!=='play'||battle||evoD){host.innerHTML='';return;}let h='';const w=innerWidth,hh=innerHeight;
 const put=(p,html)=>{_t.copy(p);_t.project(cam);if(_t.z>1||Math.abs(_t.x)>1.1||Math.abs(_t.y)>1.1)return;h+=`<div class="tag" style="left:${((_t.x*.5+.5)*w)|0}px;top:${((-_t.y*.5+.5)*hh)|0}px">${html}</div>`;};
 for(const n of NPC){const p=n.r.root.position;const d=p.distanceTo(P.pos);if(d>22)continue;const top=p.clone().add(new V(0,1.75,0));
  if(n.bang)put(top,'<b class="bang">!</b>');else if(n.kind!=='folk'&&d<12)put(top,`<b class="nm ${n.beaten?'done':''}">${n.beaten?'✓ ':''}${n.d.n}</b>`);}
 h+='';host.innerHTML=h;}

/* ================= main step ================= */
let T=0;
function step(dt){T+=dt;const pad=readPad();
 if(app==='play'||app==='panel'){if(app==='play'&&run&&!run.done){run.clock-=dt;run.t+=dt;if(run.clock<=0){run.clock=0;finish(false);}}}
 if(app==='play'&&run){
  if(battle){battle.update(dt,cam);if(battle&&battle.state==='done'){battle.doneT=(battle.doneT||0)+dt;if(battle.doneT>.6)endBattle();}player.update(dt);}
  else if(evoD){evoD.update(dt);player.speed=0;player.update(dt);if(evoRig)evoRig.update(dt);if(evoNew)evoNew.update(dt);evoCam(dt);}
  else{const stick={x:(touch.id!=null?touch.x:0)+pad.x,z:(touch.id!=null?touch.y:0)+pad.z};const spotted=NPC.some(n=>n.state==='walk'||n.state==='talk');
   const moving=spotted?false:movePlayer(dt,stick);if(spotted){player.speed=0;}player.update(dt);updateFollower(dt);updateCam(dt,moving);
   if(!spotted){if(I.edge.KeyE||I.edge.Space||I.edge.Enter||pad.a)interact();if(pad.lb||pad.rb)cycleLead();}
   updateHiders(dt);updatePicks(dt,T);}
  if(pad.st)pause(true);
  updateNPCs(dt);updateCaps(dt);}
 else if(app==='panel'){player.update(dt);}
 else if(app==='menu'||app==='over'){menuCam(dt);player.update(dt);if(follower)follower.update(dt);}
 if(battle||app==='play')I.flush();else I.flush();
 const h=tod();W.update(dt,T,app==='menu'||app==='over'?16.6:h,cam,P.pos,LIGHTS);snd.night=isNight()?1:0;grass.U.uNight.value=W.sample(h).night;
 sun.position.copy(P.pos).addScaledVector(LIGHTS.sunDir,70);sun.target.position.copy(P.pos);
 grass.update(T,P.pos);vfx.update(dt,innerHeight*.9);
 if(banT>0){banT-=dt;if(banT<=0)$('banner').classList.remove('on');}
 if(app==='play'||app==='panel'){hudTick();if(!battle)hudBuildThrottle(dt);}tagsTick();}
let hbT=0;function hudBuildThrottle(dt){hbT-=dt;if(hbT<0){hbT=.5;hudBuild();}}
function menuCam(dt){const t=T*.04;cam.position.set(1.4+Math.sin(t)*.8,3.1,8.4+Math.cos(t)*.5);cam.lookAt(7.8,1.7,15.2);}

/* ================= round end ================= */
function finish(won){if(!run||run.over)return;run.over=true;run.done=true;if(battle){battle.cleanup();battle=null;}
 const D=DIFF[run.diff];const species=run.species.size;
 const parts=[['Badge',run.badge?1500:0],['Trainers beaten',run.trainers*150],['Wild pals beaten',run.wild*40],['Pals befriended',run.caught*120],['Species in your crew',species*60],['Evolutions',run.evos*250],['Levels gained',run.levelups*25],['Time to spare',won?Math.round(run.clock*3):0]];
 const raw=parts.reduce((a,b)=>a+b[1],0),pts=Math.round(raw*D.mult);const tokens=won?D.tok+1:Math.max(1,Math.min(D.tok,run.trainers));
 addRound(tokens,won);saveBest(ID,pts);log.runs++;saveLog();
 last={won,pts,tokens,parts,diff:D.n,mult:D.mult,time:run.t,team:run.team.map(p=>({sp:p.sp,lvl:p.lvl})),box:run.box.length,caught:run.caught,trainers:run.trainers,badge:run.badge,species};
 snd.play(won?'win':'lose');app='ending';banner(won?'CHAMPION OF BRIGHTWATER':'THE DAY IS DONE',won?'The Beacon Badge is yours':'The lighthouse keeper will wait for tomorrow',won?'#ffd050':'#9ad2f2',2.4);setTimeout(showResults,2300);}
function showResults(){if(app!=='ending')return;app='over';$('banner').classList.remove('on');hideAll();$('hud').hidden=true;$('battle').hidden=true;$('over').hidden=false;document.body.classList.remove('playing');snd.run(false);
 const L=last;$('oeye').textContent=L.won?'BEACON BADGE WON · '+L.diff:'TIME UP · '+L.diff;$('ores').innerHTML=L.won?'CHAMPION<em>!</em>':'DAY\'S END<em>.</em>';
 $('ostats').innerHTML=L.parts.filter(p=>p[1]).map(([a,b])=>`<span>${a}</span><b>+${b}</b>`).join('')+`<span>Difficulty ×${L.mult}</span><b></b><span>SCORE</span><b class="tot">${L.pts.toLocaleString()}</b>`;
 $('opals').innerHTML=L.team.map(p=>{const T=TYPES[SPECIES[p.sp].t];return`<div style="--tc:${T.c}"><b>${SPECIES[p.sp].n}</b>Lv${p.lvl} · ${T.n}</div>`;}).join('')+(L.box?`<div style="--tc:#888"><b>+${L.box} in the box</b>Harbour Box</div>`:'');
 $('otok').textContent=`+${L.tokens} TOKENS · BEST ${bestScore(ID).toLocaleString()} · PAL LOG ${log.caught.length}/${ORDER.length} befriended`;menuScene();}
function hideAll(){for(const id of['menu','keys','over','pause','panel'])$(id).hidden=true;}
function toMenu(){if(battle){battle.cleanup();battle=null;}run=null;app='menu';hideAll();$('menu').hidden=false;$('keys').hidden=false;$('hud').hidden=true;$('battle').hidden=true;document.body.classList.remove('playing');snd.run(false);menuScene();menuBest();}
function pause(on){if(on&&app==='play'&&!battle){app='paused';$('pause').hidden=false;snd.run(false);}else if(!on&&app==='paused'){app='play';$('pause').hidden=true;snd.run(true);}}
function menuBest(){loadLog();const b=bestScore(ID);$('mbest').textContent=`PAL LOG: ${log.caught.length}/${ORDER.length} befriended · ${log.seen.length} seen`+(log.badges?` · ${log.badges} badge${log.badges>1?'s':''}`:'')+(b?` · BEST ${b.toLocaleString()}`:'');}
function menuScene(){P.pos.set(4.6,TOWN.h,13.4);P.yaw=-2.3;player.root.position.copy(P.pos);player.root.rotation.y=P.yaw;player.speed=0;
 if(follower){scene.remove(follower.root);follower.dispose();}follower=new PalRig(opt.starter,{eye:SPECIES[opt.starter].eye});follower.root.position.set(5.9,TOWN.h,13);follower.root.rotation.y=-2.6;scene.add(follower.root);follower.play('happy');}

/* ================= rendering ================= */
let fxStack=null,fxSize='';
function applyQuality(q){gfx=q;Rn.setPixelRatio(Math.min(devicePixelRatio,q>=2?1.5:q===1?1.15:.85));fxStack=null;fxSize='';sun.castShadow=q>0;sun.shadow.mapSize.set(q>=2?2048:1024,q>=2?2048:1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}
 W.M.stone.bumpMap=q>0?W.M.stone.bumpMap:null;W.M.stone.needsUpdate=true;scene.fog.far=q===0?180:260;}
applyQuality(gfx);bindQualityKey(()=>gfx,q=>applyQuality(q));
function render(){const w=innerWidth,h=innerHeight;if(Rn.domElement.width!==Math.floor(w*Rn.getPixelRatio())||Rn.domElement.height!==Math.floor(h*Rn.getPixelRatio()))Rn.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 scene.fog.near=60;if(!fxStack){fxStack=cinematic(Rn,scene,cam,{quality:gfx,bloom:opt.fx?.3:.5,bloomRadius:.5,bloomThreshold:.88,exposure:1.0,saturation:1.1,vignette:.25,grain:opt.fx?0:.015,aoStrength:.7});fxSize='';}
 const key=w+'x'+h;if(fxSize!==key){fxSize=key;fxStack.setSize(w,h);}fxStack.render();}

/* ================= menus ================= */
const pick=pickers(opt,saveOpt);pick('o-diff','diff',true,()=>snd.play('click'));pick('o-pal','starter',false,v=>{snd.init();snd.cry(v);menuPal();menuScene();});pick('o-fx','fx',true,()=>{fxStack=null;});
function menuPal(){const s=SPECIES[opt.starter];$('mpal').textContent=`${s.n} · ${TYPES[s.t].n} · ${s.d} Evolves into ${SPECIES[s.evo[0]].n} at Lv ${s.evo[1]}.`;}
document.querySelectorAll('#o-pal button').forEach(b=>{const id=b.dataset.v,s=SPECIES[id],T=TYPES[s.t];b.innerHTML=`<i class="sw" style="--pc:${T.c}"></i><b>${s.n}</b><span>${T.i} ${T.n}</span>`;b.style.setProperty('--pc',T.c);});
menuPal();
$('go').onclick=()=>{snd.init();start({});};
$('wipe').onclick=()=>{if($('wipe').dataset.arm){try{localStorage.removeItem(LOG);}catch(e){}log={seen:[],caught:[],runs:0,badges:0};menuBest();$('wipe').textContent='PAL LOG CLEARED';delete $('wipe').dataset.arm;}else{$('wipe').dataset.arm=1;$('wipe').textContent='CLICK AGAIN TO CLEAR';}};
$('resume').onclick=()=>pause(false);$('pmenu').onclick=toMenu;$('prestart').onclick=()=>{$('pause').hidden=true;start({});};
$('again').onclick=()=>start({});$('omenu').onclick=toMenu;
$('bmenu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||!battle)return;snd.play('blip');battle.input(b.dataset.a,b.dataset.i??b.dataset.k);});
postButton($('post'),ID,()=>{const L=last||{};return[L.pts||0,`Game: Harbor Pals\nScore: ${L.pts||0}\n${L.won?'Beacon Badge won':'Time up'} · ${L.diff||''}\nTrainers beaten ${L.trainers||0} · pals befriended ${L.caught||0} · species ${L.species||0}\nTeam: ${(L.team||[]).map(p=>SPECIES[p.sp].n+' Lv'+p.lvl).join(', ')}`];});

/* ================= boot + loop ================= */
let lastT=performance.now();
function loop(now){const dt=Math.max(0,Math.min(.05,(now-lastT)/1000));lastT=now;try{step(dt);render();}catch(e){console.error(e);}requestAnimationFrame(loop);}
async function boot(){try{await Promise.race([Promise.all([document.fonts.load("400 80px Anton"),document.fonts.load("700 30px 'JetBrains Mono'")]),new Promise(r=>setTimeout(r,1500))]);}catch(e){}
 toMenu();requestAnimationFrame(loop);}
boot();

/* ================= test hook ================= */
window.HARBOR={get state(){return app;},get app(){return app;},step,render,start:(o={})=>start(o),toMenu,pause,finish:w=>finish(!!w),
 get run(){return run;},get last(){return last;},get score(){return last?last.pts:0;},get battle(){return battle;},get evolving(){return!!evoD;},P,W,NPC,HIDERS,PICKS,cam,SPOTS,walkH,
 get tod(){return tod();},setTime(h){if(run)run.t=((h-9+24)%24)/24*DAY_SEC;},setClock(s){if(run)run.clock=s;},
 teleport(x,z,yaw){P.pos.set(x,walkH(x,z),z);if(yaw!=null)P.yaw=yaw;camS.snap=true;setFollower();},
 // walk toward (x,z) by steering the virtual stick; returns true on arrival
 walk(x,z,maxT=30,tol=.6){const dt=1/30;for(let t=0;t<maxT;t+=dt){const dx=x-P.pos.x,dz=z-P.pos.z,d=Math.hypot(dx,dz);if(d<tol||battle||app!=='play'){touch.id=null;touch.x=touch.y=0;return d<tol;}
  const f=new V(-Math.sin(camS.yaw),0,-Math.cos(camS.yaw)),r=new V(Math.cos(camS.yaw),0,-Math.sin(camS.yaw));touch.id=-1;touch.x=(dx*r.x+dz*r.z)/d;touch.y=-(dx*f.x+dz*f.z)/d;step(dt);}touch.id=null;touch.x=touch.y=0;return false;},
 wait(sec,dt=1/30){for(let t=0;t<sec;t+=dt)step(dt);},
 /** start a wild battle with species at level next to the player */
 encounter(sp='cobblin',lvl=4){const h=HIDERS[0];h.sp=sp;h.lvl=lvl;h.pos.set(P.pos.x+Math.sin(P.yaw)*2,0,P.pos.z+Math.cos(P.yaw)*2);startWild(h);return battle;},
 trainer(i=0){const n=i==='leader'?leaderN:NPC.filter(n=>n.kind==='trainer')[i];P.pos.copy(n.r.root.position).add(new V(2.5,0,0));P.pos.y=walkH(P.pos.x,P.pos.z);startTrainer(n);return battle;},
 cmd(a,arg){return battle?battle.input(a,arg):false;},
 /** play the current battle out: pick the strongest move (or throw a capsule at a weak wild pal) until it ends */
 autoBattle(o={},maxSec=240){const dt=1/30;for(let t=0;t<maxSec&&battle;t+=dt){if(battle.state==='choose'){const b=battle;
   if(b.menu==='forced'){const i=run.team.findIndex(p=>p.hp>0);b.input('switch',i);}
   else if(b.me.hp<b.me.max*.3&&run.items.tonic>0&&!o.noHeal){b.menu='bag';b.input('item','tonic');b.input('use',b.my);}
   else if(o.catch&&b.kind==='wild'&&b.fp.hp<b.fp.max*.5&&run.items.cap>0){b.menu='bag';b.input('item','cap');}
   else{b.menu='fight';const me=b.me;let bi=0,bs=-1;me.moves.forEach((k,i)=>{const M=MOVES[k];const s=M.p*eff(M.t,SPECIES[b.fp.sp].t)*(M.t===SPECIES[me.sp].t?1.25:1)+(o.weak&&M.p>45?-100:0);if(s>bs){bs=s;bi=i;}});b.input('move',bi);}}
   step(dt);}return battle?'running':last&&app!=='play'?'over':'done';},
 give(k,n=5){if(run)run.items[k]+=n;},addPal(sp,lvl=5){const p=makePal(sp,lvl);if(run.team.length<3)run.team.push(p);else run.box.push(p);setFollower();hudBuild();return p;},
 levelUp(i=0,n=3){const p=run.team[i];p.lvl+=n;refresh(p);p.hp=p.max;p.moves=movesAt(p.sp,p.lvl);hudBuild();return p;},
 openCentre,openShop,closePanel,interact,
 get info(){const i=Rn.info.render;return{calls:i.calls,tris:i.triangles,progs:Rn.info.programs.length,grass:grass.count};},setQuality:q=>applyQuality(q),get gfx(){return gfx;},opt,snd,DIFF};
