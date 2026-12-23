// KINDLEWILD — an open-world creature-collecting survival game. Wash up on a wild island, gather wood, stone and
// fibre, craft tools and Bond Stones, befriend Kindlings (weaken them with your partner, then throw a stone), build a
// base with a campfire, workbench, den and work stations where the Kindlings you send home chop, mine, gather and cook
// for you, survive the night when Gloomlings creep out of the dark, take on the alphas, and win the trust of the
// Ashdrake in the smoking crater before time runs out.
import * as THREE from '../vendor/three.module.min.js';
import {cinematic,bindQualityKey,quality} from '../js/fx3d.js';
import {buildWorld,skyAt,terrainH,biomeAt,inBounds,NODE,START,VOLCANO,HALF,SIZE} from './world.js';
import {PetRig} from '../pets/rig.js';
import {PalRig} from '../critters/rig.js';
import {VFX,glowDot} from '../critters/fx.js';
import {Sound} from './sound.js';
import {ID,ELEMENTS,mult,WORK,SPECIES,GLOOMLING,byId,BIOMES,ITEMS,RECIPES,BUILD,byBuild,GOALS,DIFF,DAY_SEC,mkKin,xpNeed} from './data.js';
import {addRound,bestScore,saveBest} from '../js/kit3d/score.js';
import {controls,gamepad,deadzone} from '../js/kit3d/input.js';
import {stored,pickers,postButton,toast as tline} from '../js/kit3d/ui.js';

const V=THREE.Vector3,$=id=>document.getElementById(id),cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,R=Math.random;
const fmt=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0');};
const angD=(a,b)=>{let d=b-a;return Math.atan2(Math.sin(d),Math.cos(d));};
const LOG='pxd_kindlewild_log',RIG_K=1.45;
const SKILL={ember:'fireball',tide:'jet',leaf:'leaves',spark:'bolt',stone:'rocks',frost:'wind',gale:'wind',gloom:'glare'};
const BIG={ember:'blast',tide:'wave',leaf:'roots',spark:'storm',stone:'slide',frost:'wind',gale:'dive',gloom:'glare'};
const elC=el=>ELEMENTS[el]?ELEMENTS[el].c:'#fff';
const nm=k=>byId[k.sp].n;

/* ================= renderer / scene ================= */
const canvas=$('c');const Rn=new THREE.WebGLRenderer({canvas,powerPreference:'high-performance'});Rn.setPixelRatio(Math.min(devicePixelRatio,1.25));Rn.shadowMap.enabled=true;Rn.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xb4cce4,90,420);
const cam=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,5200);
let gfx=quality();
const W=buildWorld(scene,Rn,gfx);
const hemi=new THREE.HemisphereLight(0xc8daf0,0x6a5a40,1.5);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d8,3);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:160});sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
const P={pos:new V(START.x,terrainH(START.x,START.z),START.z),yaw:Math.PI,spd:0,vy:0,air:0,swingT:0,hurtT:0,lastHit:9,stam:100};
const LIGHTS={sun,hemi,target:P.pos};
// a small pool of warm point lights handed each frame to the nearest campfires and torches
const PL=[];for(let i=0;i<4;i++){const l=new THREE.PointLight(0xff9a4a,0,14,1.6);scene.add(l);PL.push(l);}
const vfx=new VFX(scene);const snd=new Sound();

/* ================= options, log ================= */
let app='menu',opt={diff:1,fx:0,vol:.8};const saveOpt=stored('pxd_kindlewild_opt',opt);
let log={met:[],caught:[],runs:0,drakes:0};function loadLog(){try{Object.assign(log,JSON.parse(localStorage.getItem(LOG))||{});}catch(e){}return log;}function saveLog(){try{localStorage.setItem(LOG,JSON.stringify(log));}catch(e){}}loadLog();
let run=null,last=null;

/* ================= the player ================= */
const PLAYER_PAL=[0xf2c8a2,0x3a2418,0x3a8a5a,0x34405a,0xe89a2e,0xffffff,0xffb030,0xf4ead0];
const player=new PalRig('trainer',{pal:PLAYER_PAL,eye:0x3a2a1a});scene.add(player.root);player.root.scale.setScalar(1.12);
// the tool in the right hand
const toolG=new THREE.Group();player.nodes.armR.g.add(toolG);toolG.position.set(0,-.4,.06);toolG.rotation.x=-1.2;
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:o.r??.8,metalness:o.m??0,emissive:o.e??0,emissiveIntensity:o.ei??1});
const MAT={wood:M(0x8a5a34),dark:M(0x5a3a22),stone:M(0x8a8680,{r:.9}),straw:M(0xd8b860,{r:.95}),soil:M(0x5a3a24,{r:1}),leaf:M(0x4a8a3a),berry:M(0x4a3ac8,{r:.4}),ore:M(0xff8a2a,{e:0xff5a10,ei:.8,r:.4}),
 flame:new THREE.MeshBasicMaterial({color:0xffa040,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}),cloth:M(0xc84a3a),rope:M(0xc8b080)};
function toolMesh(kind){const g=new THREE.Group();const h=new THREE.Mesh(new THREE.CylinderGeometry(.03,.035,kind==='spear'?1.5:.62,6),MAT.wood);h.position.y=kind==='spear'?.4:.1;g.add(h);
 if(kind==='axe'){const b=new THREE.Mesh(new THREE.BoxGeometry(.04,.16,.2),MAT.stone);b.position.set(0,.36,.08);g.add(b);}
 else if(kind==='pick'){const b=new THREE.Mesh(new THREE.ConeGeometry(.04,.42,5),MAT.stone);b.rotation.x=Math.PI/2;b.position.set(0,.38,0);g.add(b);}
 else if(kind==='spear'){const b=new THREE.Mesh(new THREE.ConeGeometry(.06,.3,6),MAT.ore);b.position.y=1.28;g.add(b);}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}
function showTool(kind){toolG.clear();if(kind)toolG.add(toolMesh(kind));}

/* ================= Kindling actors ================= */
const WILD=[],HOMEA=[];let LEAD=null;
function rigFor(k){const S=byId[k.sp];const r=new PetRig(S.rig,{pal:S.pal,scale:RIG_K*S.s*(k.alpha?1.45:1),fur:gfx>0});return r;}
function actor(k,x,z,o={}){const rig=rigFor(k);const a={k,rig,pos:new V(x,terrainH(x,z),z),yaw:R()*6.28,state:'wander',t:R()*3,tgt:null,atkT:1+R(),skillT:3+R()*4,wild:!!o.wild,home:o.home?o.home.clone():new V(x,0,z),
 rad:.3*rig.scale+.15,aggro:0,leash:o.leash||0,dead:0,show:0,goal:null,spd:0,hitBy:null,workT:0,n:o.n||0};
 rig.root.position.copy(a.pos);rig.root.rotation.y=a.yaw;scene.add(rig.root);return a;}
function dropActor(a){scene.remove(a.rig.root);a.rig.dispose();a.gone=1;}
const S_=a=>byId[a.k.sp];

/* game-time timers: delayed hits, skill impacts and scene beats run on the game clock (so pause and tests stay in step) */
const LATER=[];function later(f,ms){LATER.push({t:ms/1000,f});}
function runLater(dt){const due=[];for(let i=LATER.length-1;i>=0;i--){LATER[i].t-=dt;if(LATER[i].t<=0)due.unshift(LATER.splice(i,1)[0]);}for(const L of due){try{L.f();}catch(e){console.error(e);}}}

/* ================= run ================= */
function newRun(){const D=DIFF[opt.diff];
 return{diff:opt.diff,clock:D.time,len:D.time,t:0,skip:0,hp:100,max:100,hunger:100,inv:{wood:0,stone:0,fiber:0,berry:3,ore:0,roast:0,bond:3,great:0,salve:1},tools:{},tool:null,
  party:[],home:[],got:{wood:0,stone:0,fiber:0,berry:0,ore:0},built:{},caughtN:0,species:new Set(),alphas:0,drake:false,nights:0,workingN:0,kos:0,lvls:0,thrown:0,faints:0,
  goals:new Set(),goalPts:0,night:false,base:null,over:false,id:Date.now()+'-'+(R()*1e6|0)};}
const BUILDS=[];
function start(o={}){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();if(o.diff!=null)opt.diff=o.diff;saveOpt();snd.init();snd.setVol(opt.vol);
 clearWorld();for(const a of MENU_KIN)dropActor(a);MENU_KIN.length=0;run=newRun();loadLog();
 // your first partner: an Emberkit who followed you out of the waves
 const st=mkKin('emberkit',3);st.nick='Partner';run.party.push(st);run.species.add('emberkit');meet('emberkit');
 P.pos.set(START.x,terrainH(START.x,START.z),START.z);P.yaw=Math.PI*.8;P.vy=0;P.stam=100;camS.yaw=P.yaw+Math.PI;camS.pitch=.36;camS.dist=9;camS.snap=true;
 showTool(null);setLead();spawnAlphas();for(let i=0;i<8;i++)spawnWild(true);
 hideAll();$('hud').hidden=false;document.body.classList.add('playing');app='play';snd.run(true);hudBuild();
 banner('KINDLEWILD','Gather, build, befriend · win the Ashdrake\'s trust','#ffb46a',3.6);toast('Punch a tree with <kbd>F</kbd> or click. Gather 10 wood and 6 stone.');}
function clearWorld(){for(const a of WILD)dropActor(a);WILD.length=0;for(const a of HOMEA)dropActor(a);HOMEA.length=0;if(LEAD){dropActor(LEAD);LEAD=null;}
 for(const b of BUILDS)scene.remove(b.g);BUILDS.length=0;for(const s of STONES)scene.remove(s.g);STONES.length=0;placing(null);LATER.length=0;
 for(const n of W.nodes){if(n.gone||n.hp!==n.info.hits){n.gone=0;n.hp=n.info.hits;W.setNode(n,1);}}vfx.clear();$('toasts').innerHTML='';}
function meet(sp){if(!log.met.includes(sp)){log.met.push(sp);saveLog();}}
const hour=()=>run?((8+(run.t+run.skip)/DAY_SEC*24)%24):15.5;
const isNight=()=>{const h=hour();return h>=20||h<5;};

/* ================= camera ================= */
const camS={yaw:Math.PI,pitch:.36,dist:9,snap:true,look:new V(),pos:new V(),drag:0};
function updateCam(dt,moving){const target=P.pos.clone().add(new V(0,1.5,0));
 if(moving&&!camS.drag&&!I.keys.ArrowLeft&&!I.keys.ArrowRight){const d=angD(camS.yaw,P.yaw+Math.PI);camS.yaw+=d*Math.min(1,dt*.6);}
 const off=new V(Math.sin(camS.yaw)*Math.cos(camS.pitch),Math.sin(camS.pitch),Math.cos(camS.yaw)*Math.cos(camS.pitch)).multiplyScalar(camS.dist);
 // a hill or crater wall in the way: first lift the camera over it, and only pull it in if lifting is not enough
 const clear=c=>{for(let k=.12;k<=1.001;k+=.08){const q=target.clone().lerp(c,k);if(q.y<terrainH(q.x,q.z)+.35)return k;}return 0;};
 let want=target.clone().add(off);for(const up of[0,1.5,3,4.5,6,8,11,14]){const c=target.clone().add(off).add(new V(0,up,0));const k=clear(c);if(!k){want=c;break;}if(up===14)want=target.clone().lerp(c,Math.max(.12,k-.08));}
 const gy=Math.max(terrainH(want.x,want.z),0)+.8;if(want.y<gy)want.y=gy;
 if(camS.snap){camS.pos.copy(want);camS.look.copy(target);camS.snap=false;}else{camS.pos.lerp(want,1-Math.exp(-dt*7));camS.look.lerp(target,1-Math.exp(-dt*12));}
 cam.position.copy(camS.pos);if(shake>0){cam.position.x+=(R()-.5)*shake;cam.position.y+=(R()-.5)*shake;shake=Math.max(0,shake-dt*2);}cam.lookAt(camS.look);}
let shake=0;

/* ================= input ================= */
const drag={on:false,x:0,y:0,moved:0};const touch={id:null,x:0,y:0};
const I=controls(canvas,{canLock:()=>false,look:()=>false,menu:()=>true,
 onKey:(e,first)=>{if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(!first)return;
  if(app==='menu'&&e.code==='Enter'){$('go').click();return;}
  if(e.code==='Escape'&&app==='panel'){closePanel();return;}
  if(e.code==='Escape'&&PLACE){placing(null);return;}
  if(e.code==='KeyP'||e.code==='Escape'){if(app==='play')pause(true);else if(app==='paused')pause(false);return;}
  if(app==='panel'){if(e.code==='KeyB'&&panelKind==='build'||e.code==='KeyC'&&panelKind==='craft'||e.code==='KeyK'&&panelKind==='kin')closePanel();return;}
  if(app!=='play')return;
  if(e.code==='Tab')cycleLead();const n={Digit1:0,Digit2:1,Digit3:2,Digit4:3}[e.code];if(n!=null)setLeadIdx(n);
  if(e.code==='KeyB')openBuild();if(e.code==='KeyC')openCraft();if(e.code==='KeyK')openKin();if(e.code==='KeyH')useSalve();
  if(e.code==='KeyR'){if(PLACE)PLACE.rot=(PLACE.rot+1)%4;else eat();}
  if(e.code==='KeyQ')throwStone();}});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;drag.on=true;drag.x=e.clientX;drag.y=e.clientY;drag.moved=0;drag.btn=e.button;});
addEventListener('pointerup',e=>{if(!drag.on)return;drag.on=false;camS.drag=0;if(drag.moved<6&&app==='play'&&e.target===canvas){if(drag.btn===0){if(PLACE)confirmPlace();else swingQ=1;}else if(drag.btn===2){if(PLACE)placing(null);else throwStone();}}});
addEventListener('pointermove',e=>{if(!drag.on)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved+=Math.abs(dx)+Math.abs(dy);if(drag.moved>=6){camS.drag=1;camS.yaw-=dx*.006;camS.pitch=cl(camS.pitch+dy*.004,.05,1.25);}drag.x=e.clientX;drag.y=e.clientY;});
addEventListener('wheel',e=>{if(app==='play')camS.dist=cl(camS.dist+Math.sign(e.deltaY)*.9,4,22);},{passive:true});
let swingQ=0;
{const st=$('stick'),kn=$('knob');const mv=e=>{const r=st.getBoundingClientRect();const x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const l=Math.min(1,Math.hypot(x,y))/(Math.hypot(x,y)||1);touch.x=x*l;touch.y=y*l;kn.style.transform=`translate(${touch.x*40}px,${touch.y*40}px)`;};
 st.addEventListener('pointerdown',e=>{touch.id=e.pointerId;mv(e);e.stopPropagation();});addEventListener('pointermove',e=>{if(e.pointerId===touch.id)mv(e);});addEventListener('pointerup',e=>{if(e.pointerId===touch.id){touch.id=null;touch.x=touch.y=0;kn.style.transform='';}});
 // touch look: drag anywhere else on the canvas
 const tl={id:null,x:0,y:0,m:0};canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||tl.id!=null)return;tl.id=e.pointerId;tl.x=e.clientX;tl.y=e.clientY;tl.m=0;});
 addEventListener('pointermove',e=>{if(e.pointerId!==tl.id)return;const dx=e.clientX-tl.x,dy=e.clientY-tl.y;tl.m+=Math.abs(dx)+Math.abs(dy);camS.yaw-=dx*.008;camS.pitch=cl(camS.pitch+dy*.005,.05,1.25);tl.x=e.clientX;tl.y=e.clientY;});
 addEventListener('pointerup',e=>{if(e.pointerId===tl.id){tl.id=null;if(tl.m<8&&PLACE)confirmPlace();}});
 const tb=(id,f)=>{$(id).addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();f();});};
 tb('tAtk',()=>{if(PLACE)confirmPlace();else swingQ=1;});tb('tE',()=>{I.edge.KeyE=true;});tb('tQ',()=>throwStone());tb('tEat',()=>eat());tb('tB',()=>openBuild());tb('tC',()=>openCraft());tb('tK',()=>openKin());tb('tPause',()=>pause(app==='play'));}
let padPrev={};
function readPad(){const g=gamepad();if(!g)return{x:0,z:0};const b=i=>g.buttons[i]&&g.buttons[i].pressed,ed=i=>b(i)&&!padPrev[i];
 const o={x:deadzone(g.axes[0]||0),z:deadzone(g.axes[1]||0),a:ed(0),b:ed(1),x2:ed(2),y:ed(3),lb:ed(4),rb:ed(5),st:ed(9),bk:ed(8),run:b(10)||b(6)};for(const i of[0,1,2,3,4,5,8,9])padPrev[i]=b(i);
 camS.yaw-=deadzone(g.axes[2]||0)*.05;camS.pitch=cl(camS.pitch+deadzone(g.axes[3]||0)*.03,.05,1.25);return o;}

/* ================= movement and collision ================= */
const _f=new V(),_r=new V();
function solidAt(x,z,rad){if(!inBounds(x,z)||terrainH(x,z)<-.7)return true;
 for(const n of W.near(x,z,3)){if(n.info.soft)continue;const r=(n.kind==='rock'||n.kind==='ashrock'||n.kind==='ore'?n.info.r*n.s*.85:.42*n.s)+rad;if((n.x-x)**2+(n.z-z)**2<r*r)return true;}
 for(const b of BUILDS){if(!b.solid)continue;if(b.wall){const dx=x-b.x,dz=z-b.z,c=Math.cos(b.ang),s=Math.sin(b.ang),u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(u)<1.05+rad&&Math.abs(v)<.25+rad)return true;continue;}if((b.x-x)**2+(b.z-z)**2<(b.r+rad)**2)return true;}
 return false;}
function movePlayer(dt,inp){let mx=inp.x,mz=inp.z;const k=I.keys;if(k.KeyW||k.ArrowUp)mz-=1;if(k.KeyS||k.ArrowDown)mz+=1;if(k.KeyA)mx-=1;if(k.KeyD)mx+=1;
 if(k.ArrowLeft)camS.yaw+=dt*2.2;if(k.ArrowRight)camS.yaw-=dt*2.2;
 const L=Math.hypot(mx,mz);if(L>1){mx/=L;mz/=L;}
 _f.set(-Math.sin(camS.yaw),0,-Math.cos(camS.yaw));_r.set(Math.cos(camS.yaw),0,-Math.sin(camS.yaw));
 const dir=new V().addScaledVector(_r,mx).addScaledVector(_f,-mz);const sprint=(k.ShiftLeft||k.ShiftRight||inp.run)&&P.stam>1&&L>.2;
 const wade=P.pos.y<.2?.6:1;const sp=(sprint?7.4:4.6)*Math.min(1,L)*wade*(run&&run.hunger<=0?.75:1);
 if(sprint&&L>.2){P.stam=Math.max(0,P.stam-dt*18);}else P.stam=Math.min(100,P.stam+dt*12);
 let moving=sp>.1&&P.swingT<.25;if(moving){const want=Math.atan2(dir.x,dir.z);P.yaw+=angD(P.yaw,want)*Math.min(1,dt*12);
  const ahead=terrainH(P.pos.x+dir.x/Math.max(L,1e-3),P.pos.z+dir.z/Math.max(L,1e-3))-terrainH(P.pos.x,P.pos.z);const climb=ahead>.6?Math.max(.45,1-(ahead-.6)*.5):1;
  const nx=P.pos.x+dir.x/Math.max(L,1e-3)*sp*climb*dt,nz=P.pos.z+dir.z/Math.max(L,1e-3)*sp*climb*dt;const slope=(x,z)=>terrainH(x,z)-terrainH(P.pos.x,P.pos.z);
  const ok=(x,z)=>!solidAt(x,z,.35)&&slope(x,z)<sp*dt*2+.04;
  if(ok(nx,nz)){P.pos.x=nx;P.pos.z=nz;}else if(ok(nx,P.pos.z))P.pos.x=nx;else if(ok(P.pos.x,nz))P.pos.z=nz;else moving=false;}
 // jump and gravity
 const gy=floorAt(P.pos.x,P.pos.z);if((I.edge.Space)&&!P.air&&P.stam>8){P.vy=6.2;P.air=1;P.stam-=8;}
 if(P.air||P.pos.y>gy+.05){P.vy-=20*dt;P.pos.y+=P.vy*dt;if(P.pos.y<=gy){P.pos.y=gy;P.vy=0;P.air=0;}}else P.pos.y=lerp(P.pos.y,gy,Math.min(1,dt*16));
 P.spd=lerp(P.spd,moving?sp:0,Math.min(1,dt*10));player.speed=P.spd/4.2;player.root.position.copy(P.pos);player.root.rotation.y=P.yaw;
 if(moving&&!P.air){P.stepT-=dt*sp;if(P.stepT<0){P.stepT=2.6;snd.play('step',.8);}}
 return moving;}
function floorAt(x,z){let h=terrainH(x,z);for(const b of BUILDS)if(b.id==='floor'&&Math.abs(x-b.x)<1.05&&Math.abs(z-b.z)<1.05)h=Math.max(h,b.y+.14);return h;}

/* ================= gathering and fighting ================= */
const COLS={wood:0x8a5a34,stone:0x9a948a,ore:0xff8a2a,berry:0x5a4ad8,fiber:0xd8c87a};
function give(item,n,at){run.inv[item]=(run.inv[item]||0)+n;if(run.got[item]!=null)run.got[item]+=n;hudInv();if(at)floatTag(at,`+${n} ${ITEMS[item].i}`,'#ffe8b0');}
function swing(){if(P.swingT>0)return;P.swingT=.42;const tool=run.tool;player.play('attack');snd.play('swing');
 const fwd=new V(Math.sin(P.yaw),0,Math.cos(P.yaw));
 // face the nearest wild Kindling or node in reach
 let best=null,bd=1e9;for(const a of WILD){if(a.dead||a.cap)continue;const d=a.pos.distanceTo(P.pos)-a.rad;if(d<(tool==='spear'?3.4:2.4)&&d<bd){bd=d;best={a};}}
 if(!best){for(const n of W.near(P.pos.x,P.pos.z,4)){const d=Math.hypot(n.x-P.pos.x,n.z-P.pos.z)-(n.info.soft?.4:n.info.r*n.s*.6);if(d<1.7&&d<bd){bd=d;best={n};}}}
 if(best){const p=best.a?best.a.pos:new V(best.n.x,0,best.n.z);P.yaw=Math.atan2(p.x-P.pos.x,p.z-P.pos.z);}
 later(()=>{if(!run||run.over||!best)return;
  if(best.a){const a=best.a;if(a.dead)return;const dmg=(tool==='spear'?13:tool==='axe'?7:tool==='pick'?6:4)+(R()*2|0);hurtKin(a,dmg,'player',null);}
  else hitNode(best.n,1);},170);}
function hitNode(n,who){if(n.gone)return;const info=n.info,tool=run.tool;const at=new V(n.x,terrainH(n.x,n.z)+Math.min(2,info.h*.5),n.z);
 if(info.need&&tool!==info.need&&who===1){toast(`Ember ore needs a <b>Stone Pick</b> (craft with <kbd>C</kbd>).`,'deny');snd.play('deny');return;}
 const dmg=who===1?(tool&&tool===info.tool?2:1):1;n.hp-=dmg;n.shake=1;
 const col=new THREE.Color(COLS[info.give]);vfx.puff.burst(at,info.soft?6:10,2.6,col,.16,.6,{grav:7,up:true});
 snd.play(info.give==='wood'?'chop':info.soft?'rustle':'clink');
 if(info.soft||n.hp<=0){const amt=info.n+(who===1&&tool&&tool===info.tool?1:0);give(info.give,amt,at);if(info.give==='wood'&&R()<.35)give('fiber',1);if(info.give==='stone'&&R()<.12)give('ore',1);
  n.gone=info.regrow*(.8+R()*.4);n.fall=info.give==='wood'?1:.001;if(info.give==='wood')snd.play('fell');else if(!info.soft)vfx.puff.burst(at,14,3,col,.3,.8,{grav:5,up:true});
  if(who===1&&LEAD)LEAD.help=null;}
 else if(who===1&&LEAD&&workFits(LEAD.k,info.give))LEAD.help=n;}
function workFits(k,item){const w=k.work;return w==='chop'&&item==='wood'||w==='mine'&&(item==='stone'||item==='ore')||w==='dig'&&(item==='ore'||item==='stone')||w==='gather'&&item==='berry'||w==='weave'&&item==='fiber'||w==='kindle'&&item==='wood';}
function updateNodes(dt){for(const n of W.nodes){if(n.shake>0){n.shake=Math.max(0,n.shake-dt*4);W.setNode(n,1);}
  if(n.gone>0){if(n.fall>0){n.fall=Math.max(0,n.fall-dt*2.2);W.setNode(n,n.fall);continue;}n.gone-=dt;if(n.gone<=0){n.gone=0;n.hp=n.info.hits;n.grow=1;}else continue;}
  if(n.grow){n.grow=Math.max(0,n.grow-dt*.8);W.setNode(n,1-n.grow*n.grow);}}}
function hurtKin(a,dmg,by,el){if(a.dead)return 0;const k=a.k;dmg=Math.max(1,Math.round(dmg));
 // your partner holds back on a worn-out wild Kindling so you can befriend it (Gloomlings get no mercy)
 if(by==='lead'&&a.wild&&!S_(a).hostile&&k.hp-dmg<=0){dmg=Math.max(0,k.hp-1);if(!a.spared){a.spared=1;toast(`${nm(k)} is worn out! Throw a Bond Stone with <kbd>Q</kbd>.`,'good');floatTag(a.pos.clone().add(new V(0,a.rig.h+.7,0)),'WEAK!','#9ae8ff');}if(!dmg)return 0;}
 k.hp=Math.max(0,k.hp-dmg);a.rig.play('hit');a.show=4;
 const top=a.pos.clone().add(new V(0,a.rig.h+.3,0));dmgTag(top,dmg,el?mult(el,S_(a).el):1);vfx.impact(a.pos.clone().add(new V(0,a.rig.h*.5,0)),el?elC(el):0xffffff,.6);snd.play('hit',.8);
 if(a.wild){a.hitBy=by;if(S_(a).temper==='shy'&&!a.k.alpha)a.state='flee',a.t=5;else{a.state='fight';a.aggro=12;a.tgt=by==='player'||!LEAD?'player':'lead';}}
 if(k.hp<=0)koKin(a,by);return dmg;}
function koKin(a,by){a.dead=1;a.state='ko';a.rig.set('faint');a.koT=1.4;snd.cry(a.k.sp,.7);
 if(a.wild){run.kos++;const S=S_(a);const lootN=1+(a.k.alpha?3:0);const drops=S.hostile?['fiber','ore']:{ember:['ore','wood'],tide:['berry','fiber'],leaf:['berry','fiber'],spark:['fiber','ore'],stone:['stone','ore'],frost:['stone','fiber'],gloom:['fiber','berry']}[S.el]||['fiber'];
  for(let i=0;i<lootN;i++){const it=drops[R()*drops.length|0];give(it,1+(R()*2|0),a.pos.clone().add(new V(0,1+i*.4,0)));}
  if(LEAD&&LEAD.k.hp>0)gainXP(LEAD,6+a.k.lv*3*(a.k.alpha?3:1));if(a.alphaSpot)a.alphaSpot.respawn=90;}}
function gainXP(A,x){const k=A.k;k.xp+=x;while(k.xp>=xpNeed(k.lv)){k.xp-=xpNeed(k.lv);k.lv++;const S=byId[k.sp];const om=k.max;k.max=Math.round((S.hp+k.lv*S.hp*.16)*(k.alpha?2.2:1));k.hp+=k.max-om;k.atk=Math.round((S.atk+k.lv*S.atk*.14)*(k.alpha?1.4:1));run.lvls++;
  A.rig.play('level');snd.play('level');floatTag(A.pos.clone().add(new V(0,A.rig.h+.6,0)),`LEVEL ${k.lv}!`,'#ffd050');vfx.glow.burst(A.pos.clone().add(new V(0,.5,0)),26,2.2,new THREE.Color(0xffd050),.3,.8,{up:true});}hudBuild();}
function hurtPlayer(d){if(!run||run.over||P.downT)return;d=Math.round(d);run.hp=Math.max(0,run.hp-d);P.lastHit=0;player.play('hit');snd.play('hurt');shake=.25;dmgTag(P.pos.clone().add(new V(0,2.1,0)),d,1,true);$('hurtfx').classList.remove('on');void $('hurtfx').offsetWidth;$('hurtfx').classList.add('on');
 if(run.hp<=0)collapse();}
function collapse(){P.downT=2.2;run.faints++;player.play('faint');snd.play('lose');banner('YOU COLLAPSED','You wake by the fire, a little lighter','#ff8a6a',2.4);
 later(()=>{if(!run||run.over)return;for(const k of['wood','stone','fiber','berry','ore'])run.inv[k]=Math.floor(run.inv[k]/2);const b=run.base||START;P.pos.set(b.x+1.5,terrainH(b.x+1.5,b.z+1.5),b.z+1.5);run.hp=60;run.hunger=Math.max(run.hunger,50);run.clock=Math.max(1,run.clock-20);P.downT=0;camS.snap=true;player.set('idle');
  for(const a of WILD)if(a.state==='fight'){a.state='wander';a.tgt=null;}setLead();hudInv();},2000);}

/* ================= companion: the lead Kindling follows, fights and helps ================= */
function setLead(){if(LEAD){dropActor(LEAD);LEAD=null;}if(!run)return;const k=run.party.find(p=>p.hp>0);if(!k)return;if(run.party[0]!==k){run.party.splice(run.party.indexOf(k),1);run.party.unshift(k);}
 const b=P.pos.clone().add(new V(Math.sin(P.yaw+2.4)*2,0,Math.cos(P.yaw+2.4)*2));LEAD=actor(k,b.x,b.z);LEAD.state='follow';LEAD.rig.play('spawn');vfx.glow.burst(LEAD.pos.clone().add(new V(0,.5,0)),20,2,new THREE.Color(elC(byId[k.sp].el)),.3,.6,{up:true});hudBuild();}
function cycleLead(){if(!run||run.party.length<2)return;const alive=run.party.filter(p=>p.hp>0);if(alive.length<2)return;do run.party.push(run.party.shift());while(run.party[0].hp<=0);setLead();snd.cry(run.party[0].sp);toast(`${nm(run.party[0])} is your partner now.`);}
function setLeadIdx(i){if(!run||!run.party[i]||i===0)return;if(run.party[i].hp<=0){toast(`${nm(run.party[i])} needs rest (salve or campfire).`,'deny');return;}const p=run.party.splice(i,1)[0];run.party.unshift(p);setLead();snd.cry(p.sp);toast(`${nm(p)} is your partner now.`);}
function threatFor(){let best=null,bd=1e9;for(const a of WILD){if(a.dead||a.cap)continue;const d=a.pos.distanceTo(P.pos);if(d>20)continue;const hostile=a.state==='fight'||S_(a).hostile;if(!hostile&&a.hitBy==null)continue;if(!S_(a).hostile&&a.k.hp<=1)continue;if(d<bd){bd=d;best=a;}}return best;}
function updateLead(dt){const A=LEAD;if(!A)return;const k=A.k;if(k.hp<=0){toast(`${nm(k)} is worn out and returns to its Bond Stone.`,'deny');vfx.stream(A.pos.clone().add(new V(0,.5,0)),P.pos.clone().add(new V(0,1.2,0)),elC(byId[k.sp].el));dropActor(A);LEAD=null;setLead();return;}
 A.atkT-=dt;A.skillT-=dt;const S=byId[k.sp];let goal=null,speed=0,face=null;
 const foe=threatFor();
 if(foe){const d=A.pos.distanceTo(foe.pos);face=foe.pos;
  if(A.skillT<=0&&d<10){A.skillT=7/S.spd;A.rig.play('cast');snd.play('skill',S.el==='spark'?1.5:1);const from=A.pos.clone().add(new V(0,A.rig.h*.6,0)),to=foe.pos.clone().add(new V(0,foe.rig.h*.5,0));
   const T=vfx.play(SKILL[S.el],from,to,elC(S.el),{ground:foe.pos.y});later(()=>{if(!foe.dead&&run&&!run.over)hurtKin(foe,k.atk*1.9*mult(S.el,S_(foe).el)*(.9+R()*.2),'lead',S.el);},T*1000);}
  else if(d>A.rad+foe.rad+.5){goal=foe.pos;speed=5.6*S.spd;}
  else if(A.atkT<=0){A.atkT=1.25/S.spd;A.rig.play('attack');later(()=>{if(!foe.dead&&run&&!run.over&&A.pos.distanceTo(foe.pos)<A.rad+foe.rad+1.2)hurtKin(foe,k.atk*mult(S.el,S_(foe).el)*(.85+R()*.3),'lead',S.el);},260);}}
 else if(A.help&&!A.help.gone){const n=A.help,d=Math.hypot(n.x-A.pos.x,n.z-A.pos.z);face=new V(n.x,0,n.z);if(d>n.info.r*n.s*.7+A.rad+.4){goal=new V(n.x,0,n.z);speed=5*S.spd;}else if(A.atkT<=0){A.atkT=1.6/S.spd;A.rig.play('attack');later(()=>{if(run&&!n.gone)hitNode(n,2);},240);}}
 else{A.help=null;const back=P.pos.clone().add(new V(Math.sin(P.yaw+2.5)*2.3,0,Math.cos(P.yaw+2.5)*2.3));const d=Math.hypot(back.x-A.pos.x,back.z-A.pos.z);if(d>1.2){goal=back;speed=Math.min(8.5,d*1.6+1)*(d>14?1.4:1);}
  if(d>40){A.pos.copy(back);A.pos.y=terrainH(back.x,back.z);}}
 steer(A,goal,speed,dt,face);}
function steer(A,goal,speed,dt,face){let moving=false;
 if(goal){const dx=goal.x-A.pos.x,dz=goal.z-A.pos.z,d=Math.hypot(dx,dz);if(d>.2){const want=Math.atan2(dx,dz);A.yaw+=angD(A.yaw,want)*Math.min(1,dt*8);const s=Math.min(speed,d/dt)*dt;
  const nx=A.pos.x+Math.sin(A.yaw)*s,nz=A.pos.z+Math.cos(A.yaw)*s;if(!solidAt(nx,nz,A.rad*.6)&&terrainH(nx,nz)>-.4){A.pos.x=nx;A.pos.z=nz;moving=true;}else{A.yaw+=(R()-.5)*1.5;}}}
 else if(face){const want=Math.atan2(face.x-A.pos.x,face.z-A.pos.z);A.yaw+=angD(A.yaw,want)*Math.min(1,dt*6);}
 A.spd=lerp(A.spd,moving?speed:0,Math.min(1,dt*8));A.rig.speed=A.spd/(3.2*A.rig.scale/RIG_K);
 const gy=terrainH(A.pos.x,A.pos.z)+(A.rig.fly?A.rig.fly*A.rig.scale*1.4+Math.sin(A.t*2)*.15:0);A.pos.y=lerp(A.pos.y,gy,Math.min(1,dt*10));A.rig.root.position.copy(A.pos);A.rig.root.rotation.y=A.yaw;A.rig.update(dt);A.t+=dt;}

/* ================= wild Kindlings ================= */
const ALPHA_DEF=[{sp:'thornback',biome:'forest',lv:8,near:[-70,-20]},{sp:'frostmane',biome:'highland',lv:12,near:[-60,-95]},{sp:'cindertusk',biome:'ash',lv:15,near:[60,-50]},{sp:'ashdrake',biome:'crater',lv:14,near:[VOLCANO.x,VOLCANO.z],legend:1}];
let ALPHAS=[];
function findSpot(biome,nx,nz){let best=null,bd=1e9;for(let i=0;i<900;i++){const x=nx+(R()-.5)*90,z=nz+(R()-.5)*90;if(!inBounds(x,z))continue;const h=terrainH(x,z);if(h<.5||biomeAt(x,z,h)!==biome)continue;if(solidAt(x,z,1.2))continue;const d=Math.hypot(x-nx,z-nz);if(d<bd){bd=d;best=[x,z];}}return best;}
function spawnAlphas(){ALPHAS=[];for(const d of ALPHA_DEF){const s=d.legend?[VOLCANO.x+6,VOLCANO.z+3]:findSpot(d.biome,d.near[0],d.near[1]);if(!s)continue;const spot={...d,x:s[0],z:s[1],respawn:0,a:null,caught:false};ALPHAS.push(spot);alphaAppear(spot);}}
function alphaAppear(spot){const k=mkKin(spot.sp,spot.lv+opt.diff*2,{alpha:!spot.legend});if(spot.legend)k.alpha=true;const a=actor(k,spot.x,spot.z,{wild:1,home:new V(spot.x,0,spot.z),leash:spot.legend?7:16});a.alphaSpot=spot;spot.a=a;WILD.push(a);}
function pickSpecies(biome,night){const B=BIOMES[biome];if(!B)return null;let tab=B.spawn.filter(([sp])=>night||!byId[sp].night);if(night)tab=tab.map(([sp,w])=>[sp,byId[sp].night?w*3:w]);const sum=tab.reduce((a,b)=>a+b[1],0);let x=R()*sum;for(const[sp,w]of tab){x-=w;if(x<=0)return sp;}return tab[0]&&tab[0][0];}
function lightAt(x,z,pad=0){for(const b of BUILDS)if(b.light&&(b.x-x)**2+(b.z-z)**2<(b.light+pad)**2)return true;return false;}
function spawnWild(nearStart){if(!run)return;const D=DIFF[run.diff],night=isNight();
 for(let tries=0;tries<12;tries++){const a=R()*6.283,r=nearStart?14+R()*40:38+R()*34;const x=P.pos.x+Math.cos(a)*r,z=P.pos.z+Math.sin(a)*r;if(!inBounds(x,z))continue;const h=terrainH(x,z);if(h<.4)continue;
  const b=biomeAt(x,z,h);if(b==='crater')continue;if(run.base&&Math.hypot(x-run.base.x,z-run.base.z)<22)continue;const sp=pickSpecies(b,night);if(!sp||solidAt(x,z,.8))continue;
  const L=BIOMES[b].lv;let lv=L[0]+(R()*(L[1]-L[0]+1)|0);if(nearStart)lv=Math.min(lv,3);const k=mkKin(sp,lv);WILD.push(actor(k,x,z,{wild:1}));meet(sp);return true;}return false;}
function spawnGloom(){const D=DIFF[run.diff];for(let tries=0;tries<10;tries++){const a=R()*6.283,r=24+R()*16;const x=P.pos.x+Math.cos(a)*r,z=P.pos.z+Math.sin(a)*r;if(!inBounds(x,z)||terrainH(x,z)<.3||lightAt(x,z,4))continue;
  const k=mkKin('gloomling',3+run.nights*3+run.diff*2);const A=actor(k,x,z,{wild:1});A.state='fight';A.tgt='player';A.aggro=99;A.gloom=1;A.rig.fade=0;WILD.push(A);return;}}
let spawnT=0,gloomT=0;
function updateWild(dt){const D=DIFF[run.diff],night=isNight();spawnT-=dt;
 const cap=Math.round(11*D.wild);if(spawnT<=0){spawnT=1.4;if(WILD.filter(a=>!a.alphaSpot&&!a.gloom).length<cap)spawnWild(false);}
 if(night){gloomT-=dt;if(gloomT<=0){gloomT=(6-Math.min(3,run.nights))/D.gloom;if(WILD.filter(a=>a.gloom).length<Math.min(9,Math.round((3+run.nights*2)*D.gloom))&&!lightAt(P.pos.x,P.pos.z,2))spawnGloom();}}
 for(const s of ALPHAS){if(!s.a&&!s.caught&&s.respawn>0){s.respawn-=dt;if(s.respawn<=0)alphaAppear(s);}}
 for(let i=WILD.length-1;i>=0;i--){const a=WILD[i];const d=a.pos.distanceTo(P.pos);
  if(a.gone){WILD.splice(i,1);continue;}
  if(a.cap){a.rig.update(dt);continue;}
  if(a.dead){a.koT-=dt;a.rig.update(dt);a.rig.fade=Math.max(0,a.koT/1.4);if(a.koT<=0){if(a.alphaSpot)a.alphaSpot.a=null;dropActor(a);WILD.splice(i,1);}continue;}
  if(a.gloom){if(a.rig.fade<1)a.rig.fade=Math.min(1,a.rig.fade+dt);if(!night){a.koT=1;a.dead=1;continue;}}
  if(d>110&&!a.alphaSpot){dropActor(a);WILD.splice(i,1);continue;}
  if(d>70){a.rig.root.visible=false;continue;}a.rig.root.visible=true;
  wildAI(a,dt,d);}}
function wildAI(a,dt,d){const S=S_(a),k=a.k;a.t+=dt;a.atkT-=dt;a.skillT-=dt;let goal=null,speed=0,face=null;
 const tired=k.hp<k.max*.3;
 // fierce Kindlings and Gloomlings pick a fight when you come close
 if(a.state!=='fight'&&!P.downT&&(S.temper==='fierce'&&d<(k.alpha?13:10)||a.gloom)){a.state='fight';a.aggro=10;a.tgt=LEAD&&(LEAD.pos.distanceTo(a.pos)<d||k.alpha&&R()<.7)?'lead':'player';if(!a.gloom){snd.cry(k.sp,.8);floatTag(a.pos.clone().add(new V(0,a.rig.h+.5,0)),'!','#ff7a5a');}}
 if(S.temper==='shy'&&a.state==='wander'&&d<4.5&&!k.alpha){a.state='flee';a.t=0;}
 if(a.state==='flee'){const away=a.pos.clone().sub(P.pos).setY(0).normalize();goal=a.pos.clone().addScaledVector(away,6);speed=(tired?3.4:6.4)*S.spd;if(d>18||a.t>6){a.state='wander';}}
 else if(a.state==='fight'){a.aggro-=dt;const tgt=a.tgt==='lead'&&LEAD?LEAD:null;const tp=tgt?tgt.pos:P.pos,trad=tgt?tgt.rad:.4;const dd=a.pos.distanceTo(tp);face=tp;
  if(a.gloom&&lightAt(a.pos.x,a.pos.z)){const away=a.pos.clone().sub(P.pos).setY(0).normalize();goal=a.pos.clone().addScaledVector(away,5);speed=6;}
  else if((k.alpha||a.gloom)&&a.skillT<=0&&dd<11&&dd>2.5){a.skillT=(k.alpha?5:8)+R()*3;a.rig.play('cast');const from=a.pos.clone().add(new V(0,a.rig.h*.6,0)),to=tp.clone().add(new V(0,tgt?tgt.rig.h*.5:1,0));
   const T=vfx.play(k.alpha?BIG[S.el]:SKILL[S.el],from,to,elC(S.el),{ground:tp.y});later(()=>{if(!run||run.over||a.dead)return;const now=tgt?tgt.pos:P.pos;if(now.distanceTo(to)>3)return;const dmg=k.atk*1.6*(tgt?mult(S.el,byId[tgt.k.sp].el):1);tgt?hurtKin(tgt,dmg,'wild',S.el):hurtPlayer(dmg*.45);},T*1000);}
  else if(dd>a.rad+trad+.5){goal=tp;speed=(tired?3:5.2)*S.spd;}
  else if(a.atkT<=0){a.atkT=1.4/S.spd;a.rig.play('attack');later(()=>{if(!run||run.over||a.dead)return;const now=tgt?tgt.pos:P.pos;if(a.pos.distanceTo(now)>a.rad+trad+1.3)return;const dmg=k.atk*(tgt?mult(S.el,byId[tgt.k.sp].el):1)*(.85+R()*.3);tgt?hurtKin(tgt,dmg,'wild',S.el):hurtPlayer(dmg*.42);},260);}
  if(a.tgt==='lead'&&!LEAD)a.tgt='player';
  if((a.aggro<=0&&dd>14)||d>40||P.downT){a.state='wander';a.tgt=null;a.hitBy=null;}}
 else{// wander around home
  if(!a.goal||a.t>a.next){a.t=0;a.next=3+R()*5;const r=a.leash||10;a.goal=R()<.35?null:a.home.clone().add(new V((R()-.5)*r*2,0,(R()-.5)*r*2));}
  if(a.goal){goal=a.goal;speed=1.4*S.spd;if(Math.hypot(a.goal.x-a.pos.x,a.goal.z-a.pos.z)<.6)a.goal=null;}}
 if(a.leash&&Math.hypot(a.pos.x-a.home.x,a.pos.z-a.home.z)>a.leash*1.6){goal=a.home;speed=4;if(a.state==='fight'&&d>a.leash){a.state='wander';}}
 steer(a,goal,speed,dt,face);}

/* ================= Bond Stones ================= */
const STONES=[];const stoneG=new THREE.SphereGeometry(.17,20,14);
const stoneM={bond:M(0x3a8ad8,{r:.25,m:.2,e:0x1a4aa0,ei:.6}),great:M(0x9a5ad8,{r:.25,m:.2,e:0x5a1aa0,ei:.6})};
function stoneMesh(kind){const g=new THREE.Group();const m=new THREE.Mesh(stoneG,stoneM[kind]);m.castShadow=true;g.add(m);const band=new THREE.Mesh(new THREE.TorusGeometry(.172,.025,8,24),MAT.rope);band.rotation.x=Math.PI/2;g.add(band);
 const glow=glowDot(vfx.orbM.map,kind==='great'?0xd0a0ff:0x9ad8ff,{opacity:.6});glow.scale.setScalar(.8);g.add(glow);scene.add(g);return g;}
function throwStone(){if(!run||app!=='play'||P.downT)return;const kind=pickStone();if(!kind){toast('No Bond Stones. Craft them with <kbd>C</kbd> (2 stone + 1 fibre).','deny');snd.play('deny');return;}
 // aim: the nearest wild Kindling in front, else straight ahead
 const fwd=new V(Math.sin(camS.yaw+Math.PI),0,Math.cos(camS.yaw+Math.PI));let best=null,bs=-1e9;
 for(const a of WILD){if(a.dead||a.cap||a.gone)continue;const v=a.pos.clone().sub(P.pos).setY(0);const d=v.length();if(d>18)continue;const dot=v.normalize().dot(fwd);if(dot<.55)continue;const s=dot*2-d/18;if(s>bs){bs=s;best=a;}}
 run.inv[kind]--;run.thrown++;hudInv();P.yaw=best?Math.atan2(best.pos.x-P.pos.x,best.pos.z-P.pos.z):Math.atan2(fwd.x,fwd.z);player.play('throw');snd.play('throw');
 const from=P.pos.clone().add(new V(Math.sin(P.yaw)*.4,1.6,Math.cos(P.yaw)*.4));const to=best?best.pos.clone().add(new V(0,best.rig.h*.5,0)):P.pos.clone().add(new V(Math.sin(P.yaw)*11,0,Math.cos(P.yaw)*11));if(!best)to.y=terrainH(to.x,to.z)+.2;
 STONES.push({g:stoneMesh(kind),kind,from,to,t:0,dur:.3+from.distanceTo(to)*.035,tgt:best,state:'fly'});}
function pickStone(){if(!run)return null;const t=nearestWildAhead();const want=t&&(t.k.alpha||t.k.lv>((LEAD&&LEAD.k.lv)||3)+3)?'great':'bond';if(run.inv[want]>0)return want;const other=want==='great'?'bond':'great';return run.inv[other]>0?other:null;}
function nearestWildAhead(){let best=null,bd=18;for(const a of WILD){if(a.dead||a.cap)continue;const d=a.pos.distanceTo(P.pos);if(d<bd){bd=d;best=a;}}return best;}
function chanceFor(a,kind){const k=a.k,S=S_(a);if(S.hostile)return 0;const hpK=1-k.hp/k.max;let c=.07+hpK*.75;if(kind==='great')c*=1.7;if(k.alpha)c*=.42;if(S.legend)c*=.6;
 const gap=k.lv-((LEAD&&LEAD.k.lv)||3);if(gap>3)c*=Math.max(.35,1-(gap-3)*.08);if(a.state==='wander'&&!k.alpha)c*=1.15;return Math.min(.95,c);}
function updateStones(dt){for(let i=STONES.length-1;i>=0;i--){const s=STONES[i];s.t+=dt;
  if(s.state==='fly'){const k=Math.min(1,s.t/s.dur);if(s.tgt&&!s.tgt.dead)s.to.copy(s.tgt.pos).add(new V(0,s.tgt.rig.h*.5,0));const p=s.from.clone().lerp(s.to,k);p.y+=Math.sin(k*Math.PI)*(1+s.from.distanceTo(s.to)*.12);s.g.position.copy(p);s.g.rotation.x+=dt*14;
   if(k>=1){const a=s.tgt;if(a&&!a.dead&&!a.cap&&!a.gone){s.state='absorb';s.t=0;s.a=a;a.cap=1;s.chance=chanceFor(a,s.kind);s.ok=R()<s.chance;s.shakes=s.ok?3:(R()*3|0);vfx.stream(a.pos.clone().add(new V(0,a.rig.h*.5,0)),p,s.kind==='great'?0xc8a0ff:0x9ad8ff,.4);snd.play('wobble');
     s.rest=new V(p.x,terrainH(p.x,p.z)+.17,p.z);}else{s.state='drop';s.t=0;s.vy=1;}}}
  else if(s.state==='absorb'){const a=s.a,k=Math.min(1,s.t/.4);a.rig.root.scale.setScalar(Math.max(.001,1-k));a.rig.root.position.lerp(s.g.position,k*.3);s.g.position.lerp(s.rest,Math.min(1,dt*6));
   if(k>=1){a.rig.root.visible=false;s.state='wobble';s.t=0;s.n=0;}}
  else if(s.state==='wobble'){s.g.position.copy(s.rest);const ph=s.t%.75;s.g.rotation.z=ph<.35?Math.sin(ph/.35*Math.PI*2)*.5:0;if(s.t>(s.n+1)*.75){s.n++;if(s.n<=s.shakes){snd.play('wobble');}
    if(s.n>=Math.max(1,s.shakes)){if(s.ok)befriend(s);else breakOut(s);}}}
  else if(s.state==='drop'){s.vy-=9*dt;s.g.position.y+=s.vy*dt;const gy=terrainH(s.g.position.x,s.g.position.z)+.17;if(s.g.position.y<gy){s.g.position.y=gy;s.state='done';s.t=0;}}
  else if(s.state==='done'){if(s.t>1.2){scene.remove(s.g);STONES.splice(i,1);}else s.g.scale.setScalar(Math.max(.01,1-s.t/1.2));}}}
function befriend(s){const a=s.a,k=a.k,S=S_(a);s.state='done';s.t=0;vfx.star.burst(s.rest,24,2.6,new THREE.Color(0xffe27a),.35,.9,{up:true,spin:6});vfx.glow.burst(s.rest,30,2,new THREE.Color(elC(S.el)),.3,.8,{up:true});snd.play('bond');
 const i=WILD.indexOf(a);if(i>=0)WILD.splice(i,1);dropActor(a);k.hp=Math.max(1,Math.round(k.max*.5));k.xp=0;
 run.caughtN++;run.species.add(k.sp);if(k.alpha)run.alphas++;if(a.alphaSpot){a.alphaSpot.caught=true;a.alphaSpot.a=null;}if(!log.caught.includes(k.sp)){log.caught.push(k.sp);saveLog();}
 const where=addKin(k);banner(`${S.n.toUpperCase()} BEFRIENDED`,`${k.alpha?'ALPHA · ':''}Lv ${k.lv} ${ELEMENTS[S.el].n} · ${where}`,elC(S.el),2.6);
 if(S.legend){run.drake=true;log.drakes++;saveLog();later(()=>finish(true),2600);}}
function addKin(k){if(run.party.length<4){run.party.push(k);if(!LEAD)setLead();hudBuild();return'joined your party';}run.home.push(k);syncBase();hudBuild();return run.built.den?'sent to your den':'resting in its stone until you build a den';}
function breakOut(s){const a=s.a;s.state='done';s.t=0;snd.play('break');vfx.puff.burst(s.rest,16,2.4,new THREE.Color(0xd8e8ff),.25,.6,{up:true});a.cap=0;a.rig.root.visible=true;a.rig.root.scale.setScalar(1);a.rig.play('happy');
 a.state=S_(a).temper==='shy'?'flee':'fight';a.t=0;a.aggro=10;a.tgt='player';toast(`${nm(a.k)} broke free! (${Math.round(s.chance*100)}% chance) Weaken it more first.`,'deny');}

/* ================= building ================= */
let PLACE=null;const ghostM=new THREE.MeshBasicMaterial({color:0x7aff9a,transparent:true,opacity:.42,depthWrite:false});const ghostBad=new THREE.MeshBasicMaterial({color:0xff6a5a,transparent:true,opacity:.42,depthWrite:false});
function cyl(r0,r1,h,mat,seg=10){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,h,seg),mat);m.castShadow=m.receiveShadow=true;return m;}
function box(w,h,d,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.castShadow=m.receiveShadow=true;return m;}
function rock(r,mat=MAT.stone){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),mat);m.castShadow=m.receiveShadow=true;return m;}
function flame(g,y,s=1){const f=new THREE.Group();for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(.22*s*(1-i*.22),.8*s*(1-i*.15),8),MAT.flame);c.position.y=y+.35*s;c.rotation.y=i*1.1;f.add(c);}
 const gl=glowDot(vfx.orbM.map,0xffa050,{opacity:.8});gl.scale.setScalar(2.4*s);gl.position.y=y+.4*s;f.add(gl);f.userData.flame=1;g.add(f);return f;}
function makeBuilding(id){const g=new THREE.Group();const add=(m,x,y,z,ry=0)=>{m.position.set(x,y,z);m.rotation.y=ry;g.add(m);return m;};
 switch(id){
  case'campfire':{for(let i=0;i<9;i++){const a=i/9*6.283;const r=rock(.2+R()*.06);add(r,Math.cos(a)*.75,.1,Math.sin(a)*.75,R()*6);}for(let i=0;i<4;i++){const l=cyl(.08,.07,1.1,MAT.dark,7);l.rotation.z=1.15;l.rotation.y=i*.8;l.position.y=.25;g.add(l);}flame(g,.15,1.1);
   const log1=cyl(.2,.2,1.4,MAT.wood,9);log1.rotation.z=Math.PI/2;add(log1,0,.2,1.9,.3);const log2=cyl(.2,.2,1.4,MAT.wood,9);log2.rotation.z=Math.PI/2;add(log2,1.7,.2,-.8,1.9);break;}
  case'bench':{add(box(1.8,.12,.9,MAT.wood),0,.85,0);for(const[x,z]of[[-.8,-.36],[.8,-.36],[-.8,.36],[.8,.36]])add(box(.1,.85,.1,MAT.dark),x,.42,z);add(box(1.6,.06,.7,MAT.dark),0,.3,0);
   add(box(.3,.18,.22,MAT.stone),-.4,1,0);const h=cyl(.03,.03,.5,MAT.wood,6);h.rotation.z=1.4;add(h,.3,.95,.15);add(box(.12,.1,.18,MAT.stone),.55,.97,.15);add(cyl(.12,.12,.06,MAT.rope,10),.1,.94,-.25);break;}
  case'den':{const th=MAT.straw;for(const s of[-1,1]){const r=box(.12,3.2,4.2,th);r.rotation.z=s*.62;add(r,s*.95,1.35,0);}
   add(box(.1,.1,4.4,MAT.dark),0,2.65,0);const back=new THREE.Mesh(new THREE.CylinderGeometry(0,1.9,2.6,3,1),MAT.wood);back.rotation.y=Math.PI/2;back.scale.set(1,1,.08);back.castShadow=true;add(back,0,1.3,-2);
   const door=new THREE.Mesh(new THREE.CircleGeometry(.62,20),new THREE.MeshStandardMaterial({color:0x1a120c,roughness:1}));add(door,0,.62,2.02);const fr=new THREE.Mesh(new THREE.TorusGeometry(.65,.07,6,20,Math.PI),MAT.dark);add(fr,0,.62,2.04);
   for(let i=0;i<4;i++){const l=cyl(.11,.11,4.4,MAT.dark,7);l.rotation.x=Math.PI/2;add(l,(i<2?-1:1)*(1.72-(i%2)*.85),(i%2)*1.1+.1,0);}add(box(.5,.35,.05,MAT.cloth),0,2.25,2.06);break;}
  case'lumber':{for(let r=0;r<3;r++)for(let i=0;i<3-r;i++){const l=cyl(.2,.2,1.6,MAT.wood,9);l.rotation.x=Math.PI/2;add(l,(i-(2-r)/2)*.42,.2+r*.36,0);}
   const st=cyl(.35,.32,.45,MAT.dark,10);add(st,1.2,.22,.4);const ax=toolMesh('axe');ax.rotation.z=.5;add(ax,1.2,.45,.4);break;}
  case'quarry':{const pit=new THREE.Mesh(new THREE.CylinderGeometry(.85,.7,.12,16),new THREE.MeshStandardMaterial({color:0x3a3432,roughness:1}));add(pit,0,.04,0);for(let i=0;i<10;i++){const a=i/10*6.283;add(rock(.22+R()*.12),Math.cos(a)*1.05,.12,Math.sin(a)*1.05,R()*6);}
   for(let i=0;i<4;i++)add(rock(.18,MAT.stone),(R()-.5)*.6,.15+i*.05,(R()-.5)*.6);const pk=toolMesh('pick');pk.rotation.z=-.6;add(pk,.9,.3,-.6);break;}
  case'garden':{add(box(1.9,.18,1.9,MAT.soil),0,.09,0);for(const[x,z]of[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(.34,1),MAT.leaf);b.castShadow=true;add(b,x,.42,z);for(let i=0;i<4;i++){const be=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),MAT.berry);const a=R()*6.28;add(be,x+Math.cos(a)*.3,.45+R()*.2,z+Math.sin(a)*.3);}}
   for(let i=0;i<4;i++){const p=box(.08,.3,.08,MAT.wood);add(p,(i%2?1:-1)*.95,.25,(i<2?1:-1)*.95);}break;}
  case'bed':{add(box(1,.22,2,MAT.dark),0,.11,0);add(box(.9,.2,1.85,MAT.straw),0,.32,0);add(box(.6,.14,.35,M(0xf4ead6)),0,.48,-.7);add(box(.92,.05,1.1,MAT.cloth),0,.44,.35);break;}
  case'wall':{for(let i=0;i<5;i++){const l=cyl(.17,.15,2.2,MAT.wood,8);add(l,-.84+i*.42,1.1,0);const tip=new THREE.Mesh(new THREE.ConeGeometry(.15,.35,8),MAT.wood);tip.castShadow=true;add(tip,-.84+i*.42,2.37,0);}
   add(box(2,.12,.1,MAT.dark),0,1.5,.17);add(box(2,.12,.1,MAT.dark),0,.6,.17);break;}
  case'floor':{for(let i=0;i<5;i++)add(box(.38,.12,2,i%2?MAT.wood:M(0x9a6a40)),-.8+i*.4,.06,0);break;}
  case'torch':{add(cyl(.06,.05,1.9,MAT.dark,7),0,.95,0);add(cyl(.1,.13,.26,MAT.rope,8),0,1.9,0);flame(g,1.95,.55);break;}}
 return g;}
function placing(id){if(PLACE){scene.remove(PLACE.g);PLACE=null;}$('buildhint').hidden=true;if(!id)return;const g=makeBuilding(id);g.traverse(o=>{if(o.isMesh){o.material=ghostM;o.castShadow=false;}});scene.add(g);
 PLACE={id,g,rot:Math.round((P.yaw)/(Math.PI/2))&3,ok:false,x:0,z:0,y:0};$('buildhint').hidden=false;$('bhname').textContent=byBuild[id].n;}
function canAfford(cost){for(const k in cost)if((run.inv[k]||0)<cost[k])return false;return true;}
function costTx(cost){return Object.entries(cost).map(([k,n])=>`<span class="${(run.inv[k]||0)>=n?'':'no'}">${ITEMS[k].i}${n}</span>`).join(' ');}
function updatePlace(){if(!PLACE)return;const B=byBuild[PLACE.id];const fwd=new V(Math.sin(P.yaw),0,Math.cos(P.yaw));const d=B.w>1?4.2:3;let x=P.pos.x+fwd.x*d,z=P.pos.z+fwd.z*d;x=Math.round(x/2)*2;z=Math.round(z/2)*2;if(B.w>1){x+=0;}
 const ang=PLACE.rot*Math.PI/2;let hmin=1e9,hmax=-1e9;const half=B.w>1?2:1;for(const[ox,oz]of[[-half,-half],[half,-half],[-half,half],[half,half],[0,0]]){const h=terrainH(x+ox*.9,z+oz*.9);hmin=Math.min(hmin,h);hmax=Math.max(hmax,h);}
 const r=B.w>1?2.4:B.id==='torch'?.3:1;let ok=hmax-hmin<1.4&&hmin>.3&&inBounds(x,z);
 if(ok)for(const b of BUILDS){if(b.id==='floor'&&PLACE.id!=='floor')continue;if(PLACE.id==='floor'&&b.id!=='floor')continue;if(Math.hypot(b.x-x,b.z-z)<(b.r+r)*.8){ok=false;break;}}
 if(ok)for(const n of W.near(x,z,4)){if(n.info.soft)continue;if(Math.hypot(n.x-x,n.z-z)<r+n.info.r*n.s*.6){ok=false;break;}}
 if(ok&&Math.hypot(x-P.pos.x,z-P.pos.z)<r+.3)ok=false;
 const y=PLACE.id==='floor'?hmax-.05:(hmin+hmax)/2-.05;PLACE.g.position.set(x,y,z);PLACE.g.rotation.y=ang;PLACE.x=x;PLACE.z=z;PLACE.y=y;PLACE.ok=ok;
 const afford=canAfford(B.cost);const m=ok&&afford?ghostM:ghostBad;if(PLACE.m!==m){PLACE.m=m;PLACE.g.traverse(o=>{if(o.isMesh)o.material=m;});}
 $('bhcost').innerHTML=costTx(B.cost)+(ok?'':' · <span class="no">blocked</span>');}
function confirmPlace(){if(!PLACE||!run)return;const B=byBuild[PLACE.id];if(!PLACE.ok){snd.play('deny');toast('Can\'t build there: find flatter, clear ground.','deny');return;}if(!canAfford(B.cost)){snd.play('deny');toast(`Not enough materials for a ${B.n}.`,'deny');return;}
 for(const k in B.cost)run.inv[k]-=B.cost[k];hudInv();const id=PLACE.id,rot=PLACE.rot;const b=addBuilding(id,PLACE.x,PLACE.z,rot,PLACE.y);
 vfx.puff.burst(new V(b.x,b.y+.5,b.z),24,3,new THREE.Color(0xc8b090),.35,.8,{up:true,grav:4});snd.play('build');shake=.15;
 if(!canAfford(B.cost)||['campfire','bench','den','bed'].includes(id))placing(null);}
function addBuilding(id,x,z,rot=0,y=null){const B=byBuild[id];const g=makeBuilding(id);if(y==null)y=terrainH(x,z)-.05;g.position.set(x,y,z);g.rotation.y=rot*Math.PI/2;scene.add(g);
 const b={id,x,z,y,g,rot,ang:rot*Math.PI/2,r:B.w>1?2.2:id==='torch'?.25:.9,solid:!['floor'].includes(id),wall:id==='wall',light:B.light||0,flame:g.children.find(c=>c.userData.flame)};
 if(id==='campfire'){b.r=1.1;}BUILDS.push(b);run.built[id]=(run.built[id]||0)+1;if(id==='campfire'&&!run.base){run.base=new V(x,y,z);toast('Your base is set. Gloomlings won\'t come near the firelight.');}
 b.g.scale.setScalar(.01);vfx.add(t=>{const k=Math.min(1,t/.35);b.g.scale.setScalar(.01+.99*(1-Math.pow(1-k,3))*(1+Math.sin(k*Math.PI)*.08));if(k>=1){b.g.scale.setScalar(1);return false;}});
 syncBase();return b;}
const near=(id,r=6)=>BUILDS.find(b=>b.id===id&&Math.hypot(b.x-P.pos.x,b.z-P.pos.z)<r);

/* ================= base work ================= */
function stationFor(k){const w=WORK[k.work];return w?BUILDS.find(b=>b.id===w.st):null;}
function syncBase(){if(!run)return;const dens=run.built.den||0,cap=dens*6;let n=0;
 for(const k of run.home){k.working=n<cap&&!!stationFor(k);if(n<cap)n++;}
 run.workingN=run.home.filter(k=>k.working).length;
 // show up to 8 of them around the base
 const want=run.home.filter((k,i)=>i<cap).slice(0,8);for(let i=HOMEA.length-1;i>=0;i--){if(!want.includes(HOMEA[i].k)){dropActor(HOMEA[i]);HOMEA.splice(i,1);}}
 const den=BUILDS.find(b=>b.id==='den');if(!den)return;for(const k of want){if(HOMEA.find(a=>a.k===k))continue;const A=actor(k,den.x+(R()-.5)*3,den.z+2.6+R());A.state='work';A.workT=WORK[k.work].every*(.5+R()*.5);HOMEA.push(A);}}
function updateBase(dt){if(!run)return;const den=BUILDS.find(b=>b.id==='den');
 for(const k of run.home){if(!k.working)continue;const w=WORK[k.work];if(!w.item)continue;k.wt=(k.wt??w.every*R())-dt;if(k.wt<=0){k.wt=w.every*(.85+R()*.3);if(k.work==='kindle'){if(run.inv.berry>=3){run.inv.berry-=3;give('roast',1);}else continue;}else give(w.item,1);
   const A=HOMEA.find(a=>a.k===k);if(A){A.rig.play('happy');if(A.pos.distanceTo(P.pos)<30)floatTag(A.pos.clone().add(new V(0,A.rig.h+.4,0)),`+1 ${ITEMS[w.item].i}`,'#c8ffb0');}}}
 for(const A of HOMEA){const k=A.k,st=k.working?stationFor(k):null;A.atkT-=dt;let goal=null,speed=0,face=null;
  if(k.work==='guard'&&k.working){const g=WILD.find(a=>a.gloom&&!a.dead&&den&&a.pos.distanceTo(den.g.position)<20);if(g){face=g.pos;const d=A.pos.distanceTo(g.pos);if(d>A.rad+g.rad+.5){goal=g.pos;speed=5;}else if(A.atkT<=0){A.atkT=1.3;A.rig.play('attack');later(()=>{if(!g.dead)hurtKin(g,A.k.atk*1.2,'lead',byId[k.sp].el);},250);}}
   else{if(!A.goal||A.t>A.next){A.t=0;A.next=4+R()*4;A.goal=(den?den.g.position:A.pos).clone().add(new V((R()-.5)*12,0,(R()-.5)*12));}goal=A.goal;speed=1.6;}}
  else if(st){const d=Math.hypot(st.x-A.pos.x,st.z-A.pos.z);face=st.g.position;if(d>2){goal=st.g.position;speed=2.4;}else if(A.atkT<=0){A.atkT=1.4+R();A.rig.play(R()<.7?'attack':'eat');if(R()<.4&&A.pos.distanceTo(P.pos)<25)vfx.puff.burst(st.g.position.clone().add(new V(0,.6,0)),5,1.6,new THREE.Color(COLS[WORK[k.work].item]||0xd8c890),.12,.5,{up:true,grav:5});}}
  else{if(!A.goal||A.t>A.next){A.t=0;A.next=3+R()*4;A.goal=(den?den.g.position:A.pos).clone().add(new V((R()-.5)*8,0,(R()-.5)*8+3));}goal=A.goal;speed=1.3;if(Math.hypot(A.goal.x-A.pos.x,A.goal.z-A.pos.z)<.6)A.goal=null;}
  steer(A,goal,speed,dt,face);}}

/* ================= survival ================= */
function eat(){if(!run)return;const it=run.inv.roast>0?'roast':run.inv.berry>0?'berry':null;if(!it){toast('Nothing to eat. Pick berries from bushes (purple dots).','deny');snd.play('deny');return;}if(run.hunger>97&&run.hp>=run.max){toast('You\'re full.');return;}
 run.inv[it]--;run.hunger=Math.min(100,run.hunger+ITEMS[it].eat);if(ITEMS[it].heal)run.hp=Math.min(run.max,run.hp+ITEMS[it].heal);player.play('happy');snd.play('eat');hudInv();floatTag(P.pos.clone().add(new V(0,2.2,0)),`${ITEMS[it].i} +${ITEMS[it].eat}`,'#ffd890');}
function useSalve(){if(!run)return;if(run.inv.salve<=0){toast('No Herb Salve. Craft one: 2 fibre + 3 berries.','deny');snd.play('deny');return;}run.inv.salve--;run.hp=Math.min(run.max,run.hp+45);
 let revived=0;for(const k of run.party){if(k.hp<=0)revived++;k.hp=Math.min(k.max,k.hp+Math.round(k.max*.5));}vfx.play('heal',P.pos.clone().add(new V(0,1,0)),P.pos,0x9affc8);if(LEAD)vfx.play('heal',LEAD.pos.clone().add(new V(0,.6,0)),LEAD.pos,0x9affc8);
 snd.play('craft');hudInv();hudBuild();if(!LEAD)setLead();toast(`Healed${revived?`, ${revived} Kindling${revived>1?'s':''} back on their feet`:''}.`);}
function survival(dt){const D=DIFF[run.diff];const sprint=I.keys.ShiftLeft||I.keys.ShiftRight;run.hunger=Math.max(0,run.hunger-dt*(100/330)*D.hunger*(sprint?1.4:1));
 if(run.hunger<=0)run.hp=Math.max(0,run.hp-dt*1.4);else if(run.hunger>55&&P.lastHit>5)run.hp=Math.min(run.max,run.hp+dt*.9);
 if(run.hp<=0&&!P.downT)collapse();P.lastHit+=dt;
 // resting by a fire heals the party and wakes fainted Kindlings
 const fire=BUILDS.find(b=>b.id==='campfire'&&Math.hypot(b.x-P.pos.x,b.z-P.pos.z)<7);if(fire){for(const k of run.party){const was=k.hp;k.hp=Math.min(k.max,k.hp+k.max*.035*dt);if(was<=0&&k.hp>0&&!LEAD)setLead();}if(!$('team').dataset.t||T-$('team').dataset.t>.5){$('team').dataset.t=T;hudBuild();}}
 // day and night
 const night=isNight();if(night!==run.night){run.night=night;if(night){banner('NIGHTFALL','Gloomlings stir · stay near firelight or sleep in a bed','#a08aff',2.6);snd.play('night');}else{run.nights++;banner('DAWN',`Night ${run.nights} survived`,'#ffd27a',2.4);snd.play('dawn');for(const k of run.party)k.hp=Math.max(k.hp,Math.round(k.max*.3));if(!LEAD)setLead();}}}
function sleep(){if(!isNight()){toast('You can only sleep at night.');return;}const h=hour();const add=((6-h+24)%24)/24*DAY_SEC;app='sleep';$('fade').classList.add('on');snd.play('night');
 later(()=>{if(!run)return;run.skip+=add;run.hp=run.max;run.hunger=Math.max(20,run.hunger-15);for(const k of run.party)k.hp=k.max;for(const a of WILD)if(a.gloom){a.dead=1;a.koT=.1;}setLead();hudBuild();},700);
 later(()=>{$('fade').classList.remove('on');if(app==='sleep')app='play';},1700);}

/* ================= interaction ================= */
function interactTarget(){if(!run)return null;let best=null,bd=2.6;
 for(const n of W.near(P.pos.x,P.pos.z,3)){if(!n.info.soft)continue;const d=Math.hypot(n.x-P.pos.x,n.z-P.pos.z);if(d<bd){bd=d;best={kind:'node',n,tx:n.info.give==='berry'?'Pick berries':'Pull fibre'};}}
 const bed=near('bed',2.6);if(bed&&isNight())return{kind:'bed',tx:'Sleep until morning'};
 if(!best){const bench=near('bench',2.6)||near('campfire',2.6);if(bench)return{kind:'craft',tx:bench.id==='bench'?'Use the workbench':'Cook at the campfire'};const den=near('den',3.6);if(den)return{kind:'kin',tx:'Manage your Kindlings'};}
 return best;}
function interact(){const t=interactTarget();if(!t)return;if(t.kind==='node')hitNode(t.n,1);else if(t.kind==='bed')sleep();else if(t.kind==='craft')openCraft();else if(t.kind==='kin')openKin();}

/* ================= panels: build, craft, Kindlings ================= */
let panelKind='';
function openPanel(kind,eye,title){panelKind=kind;app='panel';$('panel').hidden=false;$('peye').textContent=eye;$('ptitle').innerHTML=title;placing(null);snd.play('click');}
function closePanel(){$('panel').hidden=true;panelKind='';if(app==='panel')app='play';snd.play('click');}
function openBuild(){if(!run||app!=='play')return;openPanel('build','BUILD · B','YOUR BASE<em>.</em>');
 $('pbody').innerHTML=`<div class="grid">${BUILD.map(b=>`<button class="bi ${canAfford(b.cost)?'':'dim'}" data-b="${b.id}"><b>${b.n}</b><span class="cost">${costTx(b.cost)}</span><span>${b.tx}</span>${run.built[b.id]?`<i>×${run.built[b.id]}</i>`:''}</button>`).join('')}</div><p class="note">Pick a building, then place it in front of you: <kbd>R</kbd> rotate · click or <kbd>E</kbd> place · <kbd>Esc</kbd> cancel.</p>`;
 $('pbody').querySelectorAll('[data-b]').forEach(el=>el.onclick=()=>{const id=el.dataset.b;closePanel();placing(id);});}
function openCraft(){if(!run||app!=='play')return;openPanel('craft','CRAFT · C','CRAFTING<em>.</em>');renderCraft();}
function renderCraft(){const st=id=>!id||!!near(id,7);
 $('pbody').innerHTML=RECIPES.map(r=>{const owned=r.tool&&run.tools[r.id],ok=canAfford(r.need)&&st(r.at)&&!owned;
  return`<div class="it"><div class="ic">${ITEMS[r.id].i}</div><div class="tx"><b>${r.n}${r.out>1?` ×${r.out}`:''}</b>${r.tx}<br><span class="cost">${costTx(r.need)}</span>${r.at?` <span class="${st(r.at)?'':'no'}">· at a ${byBuild[r.at].n}</span>`:''}</div><button data-r="${r.id}" ${ok?'':'disabled'}>${owned?'OWNED':'CRAFT'}</button></div>`;}).join('')
  +`<p class="note">You have: ${Object.entries(run.inv).filter(([k,n])=>n>0).map(([k,n])=>`${ITEMS[k].i} ${n}`).join(' · ')||'nothing yet'}</p>`;
 $('pbody').querySelectorAll('[data-r]').forEach(el=>el.onclick=()=>craft(el.dataset.r));}
function craft(id){const r=RECIPES.find(x=>x.id===id);if(!r||!canAfford(r.need))return;for(const k in r.need)run.inv[k]-=r.need[k];
 if(r.tool){run.tools[id]=1;const rank={spear:3,axe:2,pick:2};if(!run.tool||rank[id]>=rank[run.tool])run.tool=id;showTool(run.tool);}else run.inv[id]=(run.inv[id]||0)+r.out;
 snd.play('craft');hudInv();toast(`Crafted ${r.n}${r.out>1?` ×${r.out}`:''}.`);renderCraft();}
function openKin(){if(!run||app!=='play')return;openPanel('kin','KINDLINGS · K','YOUR KINDLINGS<em>.</em>');renderKin();}
function kinCard(k,i,where){const S=byId[k.sp],w=WORK[k.work];const hp=k.hp/k.max;
 return`<div class="pc" style="--tc:${elC(S.el)}"><b>${k.alpha?'👑 ':''}${S.n}</b><span>Lv ${k.lv} · ${ELEMENTS[S.el].n} · ${w.n}${where==='home'?(k.working?' · working':run.built.den?` · needs a ${w.st?byBuild[w.st].n:'den'}`:' · build a den'):''}</span>
 <div class="hpb"><i style="width:${Math.max(0,hp*100)}%" class="${hp<.3?'low':hp<.6?'mid':''}"></i></div>
 ${where==='party'?`${i?`<button data-lead="${i}">LEAD</button>`:'<em>PARTNER</em>'}<button data-home="${i}">SEND HOME</button>`:`<button data-join="${i}" ${run.party.length>=4?'disabled':''}>JOIN PARTY</button>`}</div>`;}
function renderKin(){$('pbody').innerHTML=`<p class="lbl">PARTY ${run.party.length}/4 · <kbd>Tab</kbd> or <kbd>1</kbd>–<kbd>4</kbd> to swap your partner</p><div class="slots">${run.party.map((k,i)=>kinCard(k,i,'party')).join('')}</div>
 <p class="lbl">AT HOME ${run.home.length} · ${run.workingN} working · dens hold ${(run.built.den||0)*6}</p><div class="slots">${run.home.map((k,i)=>kinCard(k,i,'home')).join('')||'<p class="note">Kindlings you send home live in your den and work at the matching station: Lumber Post (chop), Quarry Pit (mine, dig), Berry Garden (gather, weave), Campfire (cook), Den (guard).</p>'}</div>`;
 const B=$('pbody');B.querySelectorAll('[data-lead]').forEach(el=>el.onclick=()=>{setLeadIdx(+el.dataset.lead);renderKin();});
 B.querySelectorAll('[data-home]').forEach(el=>el.onclick=()=>{if(run.party.length<2){toast('Keep at least one Kindling with you.','deny');return;}const k=run.party.splice(+el.dataset.home,1)[0];run.home.push(k);if(LEAD&&LEAD.k===k)setLead();syncBase();hudBuild();renderKin();snd.play('click');});
 B.querySelectorAll('[data-join]').forEach(el=>el.onclick=()=>{if(run.party.length>=4)return;const k=run.home.splice(+el.dataset.join,1)[0];run.party.push(k);if(!LEAD)setLead();syncBase();hudBuild();renderKin();snd.play('click');});}

/* ================= HUD ================= */
const fltHost=$('tags');
function floatTag(p,html,col){const d=document.createElement('b');d.className='flt';d.innerHTML=html;d.style.color=col;fltHost.appendChild(d);FLT.push({d,p:p.clone(),t:0});}
function dmgTag(p,n,m,me){floatTag(p,String(n),me?'#ff8a7a':m>1.2?'#ffd050':m<.9?'#b8c8d8':'#ffffff');const f=FLT[FLT.length-1];f.d.classList.add(m>1.2?'sup':m<.9?'wk':'n');}
const FLT=[];
function toast(html,kind){const d=tline($('toasts'),html,3600,4);if(kind)d.className=kind;}
let banT=0;function banner(t,s,c,dur=2.4){$('bt').textContent=t;$('bt').style.color=c||'#fff';$('bs').textContent=s||'';$('banner').classList.add('on');banT=dur;}
function hudInv(){if(!run)return;const keys=['wood','stone','fiber','berry','ore','roast','bond','great','salve'];
 $('inv').innerHTML=keys.map(k=>`<div class="sl ${run.inv[k]?'':'zero'}"><i>${ITEMS[k].i}</i><b>${run.inv[k]||0}</b></div>`).join('')+['axe','pick','spear'].map(t=>run.tools[t]?`<div class="sl tool ${run.tool===t?'on':''}"><i>${ITEMS[t].i}</i></div>`:'').join('');}
function hudBuild(){if(!run)return;$('team').innerHTML=run.party.map((k,i)=>{const S=byId[k.sp],hp=k.hp/k.max;return`<div class="tp ${i===0?'lead':''} ${k.hp<=0?'out':''}" style="--tc:${elC(S.el)}"><b>${k.alpha?'👑':''}${S.n}</b>Lv${k.lv} · ${ELEMENTS[S.el].n}<div class="hp"><i style="width:${Math.max(0,hp*100)}%" class="${hp<.3?'low':hp<.6?'mid':''}"></i></div><div class="xp"><i style="width:${k.xp/xpNeed(k.lv)*100}%"></i></div></div>`;}).join('');
 const todo=GOALS.filter(g=>!run.goals.has(g.id)).slice(0,3);$('goal').innerHTML=`<b>GOALS ${run.goals.size}/${GOALS.length}</b>`+todo.map(g=>`<div>○ ${g.n} <em>+${g.pts}</em></div>`).join('');}
function hudTick(){if(!run)return;const c=$('clock');$('tleft').textContent=fmt(run.clock);$('tfill').style.transform=`scaleX(${run.clock/run.len})`;c.classList.toggle('urgent',run.clock<60);
 const h=hour();$('tod').textContent=isNight()?'☾':h<7||h>18?'◐':'☀';$('hrs').textContent=`${String(Math.floor(h)).padStart(2,'0')}:${String(Math.floor(h%1*60)).padStart(2,'0')}`;
 const b=biomeAt(P.pos.x,P.pos.z);$('area').textContent=(BIOMES[b]?BIOMES[b].n:'').toUpperCase();
 $('hpf').style.width=run.hp/run.max*100+'%';$('hgf').style.width=run.hunger+'%';$('stf').style.width=P.stam+'%';$('vitals').classList.toggle('starve',run.hunger<=0);
 const t=PLACE?null:interactTarget();$('prompt').hidden=!t;if(t)$('ptext').textContent=t.tx;}
// labels above Kindlings
function tagsTick(){const host=$('ktags');let h='';const w=innerWidth,hh=innerHeight;const v=new V();
 const put=(p,html)=>{v.copy(p).project(cam);if(v.z>1||v.x<-1.1||v.x>1.1||v.y<-1.1||v.y>1.1)return;h+=`<div class="tag" style="left:${(v.x+1)/2*w}px;top:${(1-v.y)/2*hh}px">${html}</div>`;};
 if(run&&app!=='over')for(const a of WILD){if(a.dead||a.cap||!a.rig.root.visible)continue;const d=a.pos.distanceTo(P.pos);if(d>(a.k.alpha?40:22))continue;const S=S_(a),k=a.k,hp=k.hp/k.max;
  const top=a.pos.clone().add(new V(0,a.rig.h+.35,0));const bar=a.show>0||hp<1?`<span class="hb"><i style="width:${hp*100}%" class="${hp<.3?'low':hp<.6?'mid':''}"></i></span>`:'';
  const ch=hp<1&&!S.hostile&&d<16?`<em class="ch">${Math.round(chanceFor(a,pickStone()||'bond')*100)}%</em>`:'';
  put(top,`<b class="nm ${a.state==='fight'?'mad':''}" style="--tc:${elC(S.el)}">${k.alpha?'👑 ':''}${S.legend?'LEGEND · ':''}Lv${k.lv} ${S.n}${ch}</b>${bar}`);}
 if(LEAD&&LEAD.rig.root.visible){const top=LEAD.pos.clone().add(new V(0,LEAD.rig.h+.3,0));put(top,`<b class="nm me" style="--tc:${elC(byId[LEAD.k.sp].el)}">${byId[LEAD.k.sp].n}</b>`);}
 host.innerHTML=h;
 for(let i=FLT.length-1;i>=0;i--){const f=FLT[i];f.t+=1/60;v.copy(f.p).add(new V(0,f.t*1.4,0)).project(cam);if(f.t>1.3||v.z>1){f.d.remove();FLT.splice(i,1);continue;}f.d.style.left=(v.x+1)/2*w+'px';f.d.style.top=(1-v.y)/2*hh+'px';f.d.style.opacity=Math.min(1,(1.3-f.t)*2);}}
// minimap: the island drawn once, then dots
const MINI=document.createElement('canvas');MINI.width=MINI.height=200;{const x=MINI.getContext('2d'),img=x.createImageData(200,200);const BC={beach:[232,212,166],meadow:[122,184,74],forest:[62,122,52],highland:[150,146,130],ash:[74,58,54],crater:[255,110,40]};
 for(let j=0;j<200;j++)for(let i=0;i<200;i++){const wx=(i/200-.5)*SIZE,wz=(j/200-.5)*SIZE,h=terrainH(wx,wz),o=(j*200+i)*4;let c;if(h<-.3){const k=cl(-h/6,0,1);c=[40-k*20,140-k*60,170-k*40];}else{c=BC[biomeAt(wx,wz,h)]||[120,120,120];const s=1+cl(h/40,0,.25);c=c.map(v=>v*s);}
  img.data[o]=c[0];img.data[o+1]=c[1];img.data[o+2]=c[2];img.data[o+3]=255;}x.putImageData(img,0,0);}
function miniTick(){const cv=$('mini'),x=cv.getContext('2d'),S=cv.width;x.drawImage(MINI,0,0,S,S);const m=v=>(v/SIZE+.5)*S;
 for(const b of BUILDS){x.fillStyle=b.id==='campfire'?'#ffb040':'#e8d8b0';x.fillRect(m(b.x)-2,m(b.z)-2,4,4);}
 for(const a of WILD){if(a.dead||a.cap)continue;x.fillStyle=a.gloom?'#a070ff':a.k.alpha?'#ffd050':elC(S_(a).el);const r=a.k.alpha?3.5:2;x.beginPath();x.arc(m(a.pos.x),m(a.pos.z),r,0,6.3);x.fill();}
 for(const s of ALPHAS)if(!s.caught){x.strokeStyle='#ffd050';x.lineWidth=1.5;x.beginPath();x.arc(m(s.x),m(s.z),5,0,6.3);x.stroke();}
 x.save();x.translate(m(P.pos.x),m(P.pos.z));x.rotate(-P.yaw+Math.PI);x.fillStyle='#fff';x.strokeStyle='#000';x.beginPath();x.moveTo(0,-6);x.lineTo(4,4);x.lineTo(-4,4);x.closePath();x.fill();x.stroke();x.restore();}

/* ================= goals and the main step ================= */
let goalT=0;function checkGoals(dt){goalT-=dt;if(goalT>0)return;goalT=.4;for(const g of GOALS){if(run.goals.has(g.id))continue;if(g.test(run)){run.goals.add(g.id);run.goalPts+=g.pts;snd.play('goal');toast(`✓ <b>${g.n}</b> +${g.pts}`,'good');hudBuild();}}}
let T=0;
function step(dt){T+=dt;const pad=readPad();
 if((app==='play'||app==='panel'||app==='sleep')&&run&&!run.over){run.clock-=dt;run.t+=dt;if(run.clock<=0){run.clock=0;finish(false);}}
 if(app==='play'&&run){const stick={x:(touch.id!=null?touch.x:0)+pad.x,z:(touch.id!=null?touch.y:0)+pad.z,run:pad.run};
  P.swingT=Math.max(0,P.swingT-dt);let moving=false;
  if(!P.downT){moving=movePlayer(dt,stick);if(swingQ||I.edge.KeyF||pad.x2){swingQ=0;if(PLACE)confirmPlace();else swing();}if(I.edge.KeyE||pad.a){if(PLACE)confirmPlace();else interact();}if(pad.b)throwStone();if(pad.y)eat();if(pad.rb||pad.lb)cycleLead();if(pad.bk)openBuild();}
  else{P.downT=Math.max(0,P.downT-dt);player.speed=0;}
  swingQ=0;player.update(dt);updateCam(dt,moving);updatePlace();survival(dt);checkGoals(dt);
  if(pad.st)pause(true);}
 else if(app==='panel'||app==='sleep'){player.speed=0;player.update(dt);if(run)survival(dt);}
 else if(app==='menu'||app==='over'||app==='ending'){menuCam(dt);player.update(dt);if(LEAD)steer(LEAD,null,0,dt,P.pos);}
 if(run&&(app==='play'||app==='panel'||app==='sleep'||app==='ending')){runLater(dt);updateLead(dt);updateWild(dt);updateStones(dt);updateBase(dt);updateNodes(dt);}
 I.flush();
 const h=app==='menu'||app==='over'?(hour()):hour();const L=skyAt(W,h,LIGHTS,scene);
 sun.target.position.copy(P.pos);sun.target.updateMatrixWorld();if(W.seeU)W.seeU.uP.value.copy(P.pos).add(new V(0,1.1,0));W.sea.material.uniforms.uT.value=T;if(W.windT)W.windT.value=T;if(W.lavaT)W.lavaT.value=T;W.grass.update(P.pos.x,P.pos.z,T);
 // smoke from the crater
 for(const m of W.smoke){const k=(m.userData.t+T*.025)%1;m.position.set(VOLCANO.x+Math.sin(k*9+m.userData.t*20)*3*k+k*18,VOLCANO.h-6+k*60,VOLCANO.z+Math.cos(k*7)*3*k-k*6);m.scale.setScalar(6+k*26);m.material.uniforms.uOp.value=.7*(1-k)*Math.min(1,k*6);m.quaternion.copy(cam.quaternion);}
 // warm lights on the nearest fires; flames flicker
 const lit=BUILDS.filter(b=>b.light).sort((a,b)=>Math.hypot(a.x-P.pos.x,a.z-P.pos.z)-Math.hypot(b.x-P.pos.x,b.z-P.pos.z));
 PL.forEach((l,i)=>{const b=lit[i];if(!b){l.intensity=0;return;}l.position.set(b.x,b.y+(b.id==='torch'?2.1:.9),b.z);l.distance=b.light*1.9;l.intensity=(b.id==='torch'?14:30)*(1.15-L.day*.75)*(.85+.15*Math.sin(T*13+i)*Math.sin(T*7.3));});
 for(const b of BUILDS)if(b.flame){b.flame.children.forEach((c,i)=>{if(c.isMesh){c.scale.set(1+Math.sin(T*11+i)*.12,1+Math.sin(T*9+i*2)*.2,1+Math.cos(T*12+i)*.12);}});if(R()<dt*6)vfx.glow.emit(b.flame.getWorldPosition(new V()).add(new V((R()-.5)*.3,.5,(R()-.5)*.3)),new V((R()-.5)*.4,1.4+R(),(R()-.5)*.4),new THREE.Color(0xffa040),.12,1.2,-.5,1);}
 snd.night=L.night?1:0;snd.danger=WILD.some(a=>(a.state==='fight'||a.gloom)&&!a.dead&&a.pos.distanceTo(P.pos)<20)?1:0;
 if(run&&T%.5<dt){const sea=cl(1-terrainH(P.pos.x,P.pos.z)/6,0,1)*(Math.hypot(P.pos.x,P.pos.z)>HALF*.6?1:.4);snd.amb(sea,cl(P.pos.y/30,0,1));}
 vfx.update(dt,innerHeight*.9);
 if(banT>0){banT-=dt;if(banT<=0)$('banner').classList.remove('on');}
 if(run&&(app==='play'||app==='panel'))hudTick();if(app==='play'&&run&&T%.25<dt){miniTick();}tagsTick();}
let menuT=0;function menuCam(dt){menuT+=dt*.03;const cx=START.x+6,cz=START.z-6;cam.position.set(cx+Math.sin(menuT)*30,terrainH(cx,cz)+16+Math.sin(menuT*.7)*3,cz+Math.cos(menuT)*30);cam.lookAt(VOLCANO.x*.35,12,VOLCANO.z*.35);}

/* ================= round end ================= */
function finish(won){if(!run||run.over)return;run.over=true;placing(null);if(app==='panel')closePanel();
 const D=DIFF[run.diff];const totalGot=Object.values(run.got).reduce((a,b)=>a+b,0),builtN=Object.values(run.built).reduce((a,b)=>a+b,0);
 const parts=[['Goals reached',run.goalPts],['Kindlings befriended',run.caughtN*80],['Different species',run.species.size*60],['Alphas befriended',run.alphas*300],['Wild Kindlings calmed',run.kos*15],['Buildings',builtN*30],['Resources gathered',Math.floor(totalGot/2)],['Kindlings working',run.workingN*60],['Levels gained',run.lvls*20],['Nights survived',run.nights*150],['Ashdrake trust',run.drake?1500:0],['Time to spare',won?Math.round(run.clock*2):0]];
 const raw=parts.reduce((a,b)=>a+b[1],0),pts=Math.round(raw*D.mult);const tokens=won?D.tok+2:Math.max(1,Math.min(D.tok,Math.floor(run.goals.size/2)));
 addRound(tokens,won);saveBest(ID,pts);log.runs++;saveLog();
 last={won,pts,tokens,parts,diff:D.n,mult:D.mult,time:run.t,party:run.party.map(k=>({sp:k.sp,lv:k.lv,alpha:k.alpha})),home:run.home.length,caught:run.caughtN,species:run.species.size,goals:run.goals.size,nights:run.nights};
 snd.play(won?'win':'lose');app='ending';banner(won?'THE ISLAND IS CALM':'TIME\'S UP',won?'The Ashdrake trusts you':'The tide carries you home',won?'#ffd050':'#9ad2f2',2.4);later(showResults,2300);}
function showResults(){if(app!=='ending')return;app='over';$('banner').classList.remove('on');hideAll();$('hud').hidden=true;$('over').hidden=false;document.body.classList.remove('playing');snd.run(false);
 const L=last;$('oeye').textContent=(L.won?'ASHDRAKE BEFRIENDED · ':'TIME UP · ')+L.diff;$('ores').innerHTML=L.won?'ISLAND<br>KEEPER<em>!</em>':'CAMP\'S<br>END<em>.</em>';
 $('ostats').innerHTML=L.parts.filter(p=>p[1]).map(([a,b])=>`<span>${a}</span><b>+${b}</b>`).join('')+`<span>Difficulty ×${L.mult}</span><b></b><span>SCORE</span><b class="tot">${L.pts.toLocaleString()}</b>`;
 $('opals').innerHTML=L.party.map(p=>{const S=byId[p.sp];return`<div style="--tc:${elC(S.el)}"><b>${p.alpha?'👑 ':''}${S.n}</b>Lv${p.lv} · ${ELEMENTS[S.el].n}</div>`;}).join('')+(L.home?`<div style="--tc:#888"><b>+${L.home} at home</b>your den</div>`:'');
 $('otok').textContent=`+${L.tokens} TOKENS · BEST ${bestScore(ID).toLocaleString()} · KINDLEDEX ${log.caught.length}/${SPECIES.length} befriended`;}
function hideAll(){for(const id of['menu','keys','over','pause','panel'])$(id).hidden=true;}
function toMenu(){clearWorld();run=null;app='menu';hideAll();$('menu').hidden=false;$('keys').hidden=false;$('hud').hidden=true;document.body.classList.remove('playing');snd.run(false);menuScene();menuBest();}
function pause(on){if(on&&app==='play'){app='paused';$('pause').hidden=false;snd.run(false);}else if(!on&&app==='paused'){app='play';$('pause').hidden=true;snd.run(true);}}
function menuBest(){loadLog();const b=bestScore(ID);$('mbest').textContent=`KINDLEDEX: ${log.caught.length}/${SPECIES.length} befriended · ${log.met.length} met`+(log.drakes?` · Ashdrake ×${log.drakes}`:'')+(b?` · BEST ${b.toLocaleString()}`:'');
 $('dex').innerHTML=SPECIES.map(s=>{const c=log.caught.includes(s.id),m=log.met.includes(s.id);return`<span class="${c?'c':m?'m':''}" style="--tc:${elC(s.el)}" title="${m?s.n+' · '+ELEMENTS[s.el].n+' · '+s.tx:'???'}">${m?s.n:'???'}</span>`;}).join('');}
// the title screen: a little camp scene on the meadow
const MENU_KIN=[];function menuScene(){for(const a of MENU_KIN)dropActor(a);MENU_KIN.length=0;const cx=START.x,cz=START.z;
 P.pos.set(cx,terrainH(cx,cz),cz);P.yaw=.6;player.root.position.copy(P.pos);player.root.rotation.y=P.yaw;player.speed=0;
 [['emberkit',2.2,1.2],['mossmunk',-2.5,2.4],['blossoe',1,3.4],['sparkhop',-1,-2.6]].forEach(([sp,dx,dz])=>{const a=actor(mkKin(sp,3),cx+dx,cz+dz);a.yaw=Math.atan2(-dx,-dz);MENU_KIN.push(a);a.rig.play('happy');});}
function menuKin(dt){for(const a of MENU_KIN){a.t+=dt;if(R()<dt*.25)a.rig.play(R()<.5?'happy':'eat');steer(a,null,0,dt,null);}}

/* ================= rendering ================= */
let fxStack=null,fxSize='';
function applyQuality(q){gfx=q;Rn.setPixelRatio(Math.min(devicePixelRatio,q>=2?1.5:q===1?1.15:.85));fxStack=null;fxSize='';sun.castShadow=q>0;sun.shadow.mapSize.set(q>=2?2048:1024,q>=2?2048:1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}scene.fog.far=q===0?260:420;}
applyQuality(gfx);bindQualityKey(()=>gfx,q=>applyQuality(q));
function render(){const w=innerWidth,h=innerHeight;if(Rn.domElement.width!==Math.floor(w*Rn.getPixelRatio())||Rn.domElement.height!==Math.floor(h*Rn.getPixelRatio()))Rn.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 if(!fxStack){fxStack=cinematic(Rn,scene,cam,{quality:gfx,bloom:opt.fx?.3:.55,bloomRadius:.55,bloomThreshold:.86,exposure:1.0,saturation:1.12,vignette:.24,haze:.16,shafts:.3,grain:opt.fx?0:.015,aoStrength:.75});fxSize='';}
 const key=w+'x'+h;if(fxSize!==key){fxSize=key;fxStack.setSize(w,h);}fxStack.render();}

/* ================= menus ================= */
const pick=pickers(opt,saveOpt);pick('o-diff','diff',true,()=>snd.play('click'));pick('o-fx','fx',true,()=>{fxStack=null;});
$('go').onclick=()=>{snd.init();start({});};
$('wipe').onclick=()=>{if($('wipe').dataset.arm){try{localStorage.removeItem(LOG);}catch(e){}log={met:[],caught:[],runs:0,drakes:0};menuBest();$('wipe').textContent='KINDLEDEX CLEARED';delete $('wipe').dataset.arm;}else{$('wipe').dataset.arm=1;$('wipe').textContent='CLICK AGAIN TO CLEAR';}};
$('resume').onclick=()=>pause(false);$('pmenu').onclick=toMenu;$('prestart').onclick=()=>{$('pause').hidden=true;start({});};
$('again').onclick=()=>start({});$('omenu').onclick=toMenu;$('pclose').onclick=closePanel;$('bhx').onclick=()=>placing(null);
postButton($('post'),ID,()=>{const L=last||{};return[L.pts||0,`Game: Kindlewild\nScore: ${L.pts||0}\n${L.won?'Ashdrake befriended':'Time up'} · ${L.diff||''}\nKindlings befriended ${L.caught||0} · species ${L.species||0} · goals ${L.goals||0}/${GOALS.length} · nights ${L.nights||0}\nParty: ${(L.party||[]).map(p=>byId[p.sp].n+' Lv'+p.lv).join(', ')}`];});

/* ================= boot + loop ================= */
let lastT=performance.now();
function loop(now){const dt=Math.max(0,Math.min(.05,(now-lastT)/1000));lastT=now;try{step(dt);if(app==='menu')menuKin(dt);render();}catch(e){console.error(e);}requestAnimationFrame(loop);}
async function boot(){try{await Promise.race([Promise.all([document.fonts.load("400 80px Anton"),document.fonts.load("700 30px 'JetBrains Mono'")]),new Promise(r=>setTimeout(r,1500))]);}catch(e){}
 toMenu();requestAnimationFrame(loop);}
boot();

/* ================= test hook ================= */
window.KINDLE={get state(){return app;},get app(){return app;},step,render,start:(o={})=>start(o),toMenu,pause,finish:w=>finish(!!w),
 get run(){return run;},get last(){return last;},get score(){return last?last.pts:0;},P,W,WILD,BUILDS,get LEAD(){return LEAD;},get ALPHAS(){return ALPHAS;},cam,terrainH,
 get hour(){return hour();},setHour(h){if(run)run.skip+=((h-hour()+24)%24)/24*DAY_SEC;},setClock(s){if(run)run.clock=s;},
 teleport(x,z,yaw){P.pos.set(x,terrainH(x,z),z);if(yaw!=null)P.yaw=yaw;camS.yaw=P.yaw+Math.PI;camS.snap=true;if(LEAD){LEAD.pos.set(x+2,terrainH(x+2,z+1),z+1);}},
 wait(sec,dt=1/30){for(let t=0;t<sec;t+=dt)step(dt);},
 give(k,n=5){if(run){run.inv[k]=(run.inv[k]||0)+n;hudInv();}},tool(t){run.tools[t]=1;run.tool=t;showTool(t);},
 /** a wild Kindling d metres in front of the player */
 spawn(sp='mossmunk',lv=3,d=4,o={}){const x=P.pos.x+Math.sin(P.yaw)*d,z=P.pos.z+Math.cos(P.yaw)*d;const a=actor(mkKin(sp,lv,o),x,z,{wild:1});a.yaw=P.yaw+Math.PI;WILD.push(a);return a;},
 hurt(a,frac=.85){a.k.hp=Math.max(1,Math.round(a.k.max*(1-frac)));return a;},
 throwAt(a){P.yaw=Math.atan2(a.pos.x-P.pos.x,a.pos.z-P.pos.z);camS.yaw=P.yaw+Math.PI;throwStone();},
 swing,hitNearest(){let best=null,bd=1e9;for(const n of W.nodes){if(n.gone)continue;const d=Math.hypot(n.x-P.pos.x,n.z-P.pos.z);if(d<bd){bd=d;best=n;}}return best;},hitNode:n=>hitNode(n,1),
 build(id,x,z,rot=0){return addBuilding(id,x,z,rot);},placing,confirmPlace,get PLACE(){return PLACE;},craft,eat,useSalve,sleep,addKin:(sp,lv=5,o={})=>addKin(mkKin(sp,lv,o)),
 openBuild,openCraft,openKin,closePanel,syncBase,interact,
 get info(){const i=Rn.info.render;return{calls:i.calls,tris:i.triangles,progs:Rn.info.programs.length};},setQuality:q=>applyQuality(q),get gfx(){return gfx;},opt,snd,DIFF,GOALS};
