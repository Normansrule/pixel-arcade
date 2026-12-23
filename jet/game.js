// VANTAGE — full 3D arcade air combat over a procedural archipelago. Original game for Pixel Arcade.
import * as THREE from '../vendor/three.module.min.js';
import {cinematic,bindQualityKey,quality} from '../js/fx3d.js';
import * as W from '../sky/world.js';
import {makeCarrier,makeDestroyer,makePatrol} from '../sky/shipmodels.js';
import {AC,PLAYABLE,LIVERY,buildModel,buildCockpit,Plane,fly,instruct,GRAV,airAt} from './planes.js';
import {FX,Bullets,Ordnance,bombImpact} from './combat.js';
import {animateBlender} from './models.js';
import {Supplies,DROP} from '../sky/supply.js';
import {SKILL,think,hostile,leadPoint,gunnerAim} from '../sky/ai.js';
import {MISSIONS,DOGFIGHT,CARRIER_START,CARRIER_DIR,CARRIER_SPEED,PORT} from './missions.js';
import {HUD} from './hud.js';
import {WPN,SELECTABLE,STATIONS,PRESETS,DEFAULT_PRESET,presetLoad,expand,loadKg,hang,showCount} from './stores.js';
import {JetCockpit} from './cockpit.js';
import {makeVehicle} from './vehicles.js';
import {Sound} from '../sky/sound.js';
import {addRound,bestScore,saveBest} from '../js/kit3d/score.js';
import {controls,gamepad,deadzone} from '../js/kit3d/input.js';
import {stored,postButton,toast as line} from '../js/kit3d/ui.js';

const V=THREE.Vector3,Qt=THREE.Quaternion,$=id=>document.getElementById(id),cl=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a=1)=>Math.random()*a,rs=(a=1)=>(Math.random()*2-1)*a;
const DT=1/60,ID='vantage';
const ENEMY_NAMES=['MANTIS','JACKAL','COBALT','SABLE','WRAITH','RAZOR','MAKO','ONYX','VORTEX','CINDER','SCYTHE','BRAMBLE','HEX','GRIM','TALUS','QUILL','RUST','NETTLE'];
const ALLY_NAMES=['VIPER 2','VIPER 3','VIPER 4'];
const ACE_NAMES=['MAGPIE','BARON','HALBERD','WARLOCK','SPECTRE','NIGHTJAR','LYNX','CORSAIR'];

/* ================= renderer + world ================= */
const canvas=$('c');const R=new THREE.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false});
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:10,far:1600});sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0x99bbee,0x445544,1);scene.add(hemi);
const sky=W.makeSky(scene),ocean=W.makeOcean(scene);
const FANG=W.ISLANDS.find(i=>i.name==='FANG');W.keepClear(FANG.x,FANG.z,1500);
let gfx=quality();const DET=()=>gfx>=2?2:gfx;
let terrain=W.makeTerrain(scene,DET());
W.makeTown(scene,PORT.x,PORT.z,620,170,5);W.makeTown(scene,-8250,1100,380,45,6);W.makeTown(scene,1300,-8000,420,50,7);W.makeTown(scene,6350,4400,220,22,8);
const field=W.makeAirfield(scene);
let flora=W.makeFlora(scene,[1600,4200,7500][gfx]);
const carrierMesh=makeCarrier();scene.add(carrierMesh);
// parked aircraft: Blender airframes on the carrier deck and the airfield apron
function parkAt(type,parent,x,y,z,yaw){const m=buildModel(type,LIVERY.blue);const ud=m.userData;m.position.set(x,y+(ud.gearH||1.5),z);m.rotation.set(-(ud.pitch0||0),yaw,0,'YXZ');for(const pr of ud.props)pr.bl.rotation.z=Math.random()*3;for(const f of ud.flames)f.visible=false;for(const g of ud.glows)g.visible=false;if(ud.strobe)ud.strobe.visible=false;parent.add(m);return m;}
[[11,-128,-2.2],[9,-112,-2.2],[7,-96,-2.2]].forEach(([x,z,r],i)=>parkAt(i===1?'lancet':'kestrel',carrierMesh,x,W.DECK_Y+.6,z,r));
[['kestrel',-150,-60],['kestrel',-150,-20],['warden',-150,30],['lancet',-150,90]].forEach(([t,x,z])=>parkAt(t,field.group,x,.1,z,Math.PI/2));
const supplies=new Supplies(scene);
let clouds=null,env=null,curTOD=null,post=null,exposure=1;
const cam=new THREE.PerspectiveCamera(62,1,1,26000);
const fx=new FX(scene,gfx),bullets=new Bullets(3500),ord=new Ordnance(scene,fx),snd=new Sound(),hud=new HUD($('hudc'),$('radar'));
let cockpit=null;

/* ================= state ================= */
const opts={mode:'campaign',mi:0,plane:'kestrel',clock:480,diff:1,cpus:5,sens:1,ctrl:'assist',loads:{}};
const saveOpts=stored('pxd_vantage_opt',opts);if(!opts.loads)opts.loads={};
const prog={stars:{},best:{}},saveProg=stored('pxd_vantage_prog',prog);
const G={app:'menu',planes:[],sites:[],time:0,clock:0,mission:null,player:null,lives:0,stats:null,rng:Math.random,opts,attract:true,score:0,result:null,endT:0,ffa:false,landBonus:false};
const carrier={mesh:carrierMesh,p:new V(),dir:new V(),speed:CARRIER_SPEED,hp:100,max:100,target:null,ciwsT:[0,0,0,0]};
let playerDead=null,rigQ=new Qt(),look={yaw:0,pitch:0},camMode='chase',relCd=0,rkT=0,stick={x:0,y:0},flyby=null,lockT=0,lockTgt=null,mslCd=0,shake=0,dmgFlash=0,bounds=0,hudTarget=null,ccip=null,ccipT=0,menuCamT=0,menuFocus=null,menuSwitch=0,slowmo=1,warnState=0,lastWarn='';
const world={planes:G.planes,ord,time:0,clouds:null,humanBias:250,targets:G.sites,deckHit:p=>{const l=deckLocal(p);return W.onDeck(l.x,l.z)&&p.y<W.DECK_Y+1;}};

/* ================= sky / time of day / post ================= */
function setTOD(name,cfg={}){const T=W.applyTOD(name,sun,hemi);exposure=T.exp;if(env)env.dispose();env=W.skyEnv(R);scene.environment=env.texture;curTOD=name;
 if(clouds)clouds.dispose(scene);const cc=Object.assign({count:[40,62,80][gfx],base:1300,spread:900,seed:3+(cfg.seed||0)},cfg);if(cc.count>0)cc.count=Math.round(cc.count*[.6,1,1.25][gfx]);clouds=new W.Clouds(scene,cc);world.clouds=clouds;
 fx.alpha.U.uLight.value.copy(SKY_LIGHT());post=null;}
const SKY_LIGHT=()=>new THREE.Color().copy(W.SKYU.uSunCol.value).multiplyScalar(.55).add(new THREE.Color().copy(W.SKYU.uZen.value).multiplyScalar(.35)).add(new THREE.Color().copy(W.SKYU.uHor.value).multiplyScalar(.45));
function applyQuality(q){const det=DET();gfx=q;if(DET()!==det||!terrain){scene.remove(terrain);terrain.traverse(o=>o.geometry&&o.geometry.dispose());terrain=W.makeTerrain(scene,DET());flora.forEach(f=>{scene.remove(f);f.geometry.dispose();});flora=W.makeFlora(scene,[1600,4200,7500][gfx]);}
 R.setPixelRatio(Math.min(devicePixelRatio,[1,1.25,1.5][q]));sun.castShadow=q>0;sun.shadow.mapSize.set(q>=2?2048:1024,q>=2?2048:1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}ocean.U.uDetail.value=q>0?1:.5;post=null;}
bindQualityKey(()=>gfx,q=>applyQuality(q));R.setPixelRatio(Math.min(devicePixelRatio,[1,1.25,1.5][gfx]));sun.castShadow=gfx>0;if(gfx>=2)sun.shadow.mapSize.set(2048,2048);

/* ================= spawning ================= */
let nameI=0;
function livery(team,o){if(o.livery)return LIVERY[o.livery];if(team===0)return LIVERY.blue;if(team===-1&&o.ffa!==undefined){const t=LIVERY.ffa[o.ffa%LIVERY.ffa.length];return{top:t,bot:new THREE.Color(0x9a9a96),acc:new THREE.Color(0xe8e2d0)};}return LIVERY.red;}
function spawnPlane(type,team,pos,dir,speed,o={}){
 // enemy aces: veteran and ace difficulty mix painted aces into fighter waves
 if(team===1&&!o.ace&&!o.human&&(o.role||'fighter')==='fighter'&&['stiletto','anvil','lancet','kestrel'].includes(type)&&!G.attract&&Math.random()<[0,.1,.22][opts.diff]){o=Object.assign({},o,{ace:true,livery:'ace',skill:2,hpMul:1.35,name:ACE_NAMES[(Math.random()*ACE_NAMES.length)|0]});G.aceAlert=o.name;}
 const pl=new Plane(type,team,{name:o.name||(team===1||team===-1&&!o.human?ENEMY_NAMES[nameI++%ENEMY_NAMES.length]:'LANCER'),human:o.human});
 pl.mesh=buildModel(type,livery(team,o));pl.livery=livery(team,o);scene.add(pl.mesh);pl.place(pos,dir,speed);pl.hpMul=o.hpMul||1;applyHpMul(pl);
 pl.ace=!!o.ace;pl.kills=0;pl.deaths=0;pl.ffa=o.ffa;pl.trails=null;pl.smokeAcc=0;
 if(!o.human)pl.ai={skill:o.skill??1,role:o.role||'fighter',t:rnd(.5),pref:o.pref,leash:o.leash,route:o.route,wi:0,loop:o.loop,leader:o.leader,slot:o.slot};
 if(pl.s.stores)hangStores(pl,o.load||(o.human?loadFor(type):AI_LOAD[type]),true);
 if(type==='fortress'){pl.hpShow=true;}if(pl.ace)pl.flares+=12;if(speed>40&&pl.mesh.userData.blender)pl.mesh.userData.gearT=1;G.planes.push(pl);
 if(G.aceAlert&&pl.ace&&G.app==='play'){banner('ENEMY ACE','CALL-SIGN '+pl.name+' · GOLD MARKER',2.2,'#ffcf3f');G.aceAlert=null;}return pl;}
function applyHpMul(pl){const m=pl.hpMul||1;pl.hp*=m;for(const k in pl.parts)pl.parts[k].hp*=m;pl.maxHp=pl.hp;}
function addSite(kind,pos,o={}){const mesh=W.makeSite(kind);const y=W.height(pos.x,pos.z);mesh.position.set(pos.x,y,pos.z);mesh.rotation.y=rnd(6.28);scene.add(mesh);
 const HP={aa:70,sam:90,radar:100,fuel:120,hangar:160,bunker:200}[kind],R_={aa:11,sam:10,radar:10,fuel:19,hangar:17,bunker:12}[kind];
 const t={kind,p:new V(pos.x,y,pos.z),markP:new V(pos.x,y+12,pos.z),r:R_,hp:HP,max:HP,team:o.team??1,mesh,dead:false,gunT:rnd(2),cd:3+rnd(6),value:{aa:100,sam:130,radar:120,fuel:140,hangar:120,bunker:100}[kind],label:{aa:'AA',sam:'SAM',radar:'RADAR',fuel:'FUEL',hangar:'HANGAR',bunker:'BUNKER'}[kind],big:kind==='fuel'||kind==='hangar'};
 G.sites.push(t);return t;}
function addShip(pos,dir,speed,o={}){const mesh=o.kind==='patrol'?makePatrol(true):makeDestroyer(true);scene.add(mesh);const d=dir.clone().normalize();const t={kind:'ship',p:pos.clone().setY(0),markP:new V(),dir:d,speed,r:o.kind==='patrol'?16:34,hp:o.kind==='patrol'?380:650,max:o.kind==='patrol'?380:650,team:o.team??1,mesh,dead:false,gunT:0,cd:2,value:300,label:'DESTROYER',hpBar:true,big:true,ship:true};
 G.sites.push(t);return t;}
const raftGeo={ring:new THREE.TorusGeometry(1.6,.45,8,18).rotateX(Math.PI/2),m:new THREE.MeshStandardMaterial({color:0xff6a1a,roughness:.7})};
function addRaft(pos){const g=new THREE.Group();const r=new THREE.Mesh(raftGeo.ring,raftGeo.m);r.position.y=.3;g.add(r);const pil=new THREE.Mesh(new THREE.CapsuleGeometry(.3,.7,4,8),new THREE.MeshStandardMaterial({color:0x4f5236,roughness:.8}));pil.position.y=.7;g.add(pil);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),new THREE.MeshStandardMaterial({color:0x4a3020,roughness:.7}));head.position.y=1.35;g.add(head);g.position.set(pos.x,0,pos.z);scene.add(g);
 const t={kind:'raft',raft:true,p:new V(pos.x,1,pos.z),markP:new V(pos.x,30,pos.z),r:3,hp:1,max:1,team:0,mesh:g,dead:false,saved:false,label:'PILOT',smokeT:0};G.sites.push(t);return t;}
function removeRaft(t){t.dead=true;scene.remove(t.mesh);}
// convoy vehicles drive a path over the terrain; mobile flak and SAM carriers fight like their fixed sites
function addVehicle(kind,path,o={}){const mesh=makeVehicle(kind);scene.add(mesh);const p=path[0].clone();p.y=W.height(p.x,p.z);mesh.position.copy(p);
 const HP={truck:55,tank:150,aa:85,launcher:90}[kind];const t={kind:kind==='aa'?'aa':kind==='launcher'?'sam':'veh',vk:kind,p,markP:new V(p.x,p.y+10,p.z),r:kind==='tank'?6:5,hp:HP,max:HP,team:o.team??1,mesh,dead:false,gunT:rnd(2),cd:6+rnd(6),
  value:{truck:120,tank:220,aa:170,launcher:190}[kind],label:{truck:'TRUCK',tank:'TANK',aa:'MOBILE FLAK',launcher:'SAM CARRIER'}[kind],path,pi:0,speed:o.speed||9,delay:o.delay||0,vehicle:true,heading:0};G.sites.push(t);return t;}
function driveVehicle(t,dt){if(t.delay>0){t.delay-=dt;}else{const n=t.path[t.pi+1];if(n){const dx=n.x-t.p.x,dz=n.z-t.p.z,d=Math.hypot(dx,dz);if(d<3)t.pi++;else{const st=Math.min(d,t.speed*dt);t.p.x+=dx/d*st;t.p.z+=dz/d*st;const hd=Math.atan2(-dx,-dz);let dh=hd-t.heading;dh=Math.atan2(Math.sin(dh),Math.cos(dh));t.heading+=dh*Math.min(1,dt*2);}}else t.arrived=true;}
 t.p.y=Math.max(0,W.height(t.p.x,t.p.z));t.mesh.position.copy(t.p);t.mesh.rotation.y=t.heading;t.markP.set(t.p.x,t.p.y+10,t.p.z);
 if(t.mesh.userData.dish)t.mesh.userData.dish.rotation.z+=dt*2;if(t.p.distanceToSquared(cam.position)<4e6&&t.delay<=0&&Math.random()<dt*6)fx.alpha.emit(t.p.x+rs(1.5),t.p.y+.6,t.p.z+rs(1.5),rs(.5),1+rnd(1),rs(.5),.62,.56,.45,2,6,2.2,{drag:.8,a:.45});}
function removeSite(t){t.dead=true;scene.remove(t.mesh);}
const callsignAlly=()=>ALLY_NAMES[G.planes.filter(p=>p.team===0&&!p.human).length%3];
Object.assign(G,{solidBoxes:()=>({islandBox,mastBox,hullBox}),spawnPlane,addSite,addShip,carrier,addRaft,removeRaft,addVehicle,removeSite,props:[],addProp(m){scene.add(m);G.props.push(m);},dropBomb:pl=>ord.dropBomb(pl),bombImpact,
 skillFor:d=>cl(opts.diff+d,0,2),diffSkill:d=>cl(opts.diff+d,0,2),
 startAt(pos,dir){G.spawnPos=pos.clone();G.spawnDir=dir.clone().normalize();const pl=spawnPlane(opts.plane,G.ffa?-1:0,pos,dir,AC[opts.plane].vmax*.72,{human:true,name:'YOU'});G.player=pl;resetRig(pl);},
 allies(n,type){for(let i=0;i<n;i++){const p=G.spawnPos.clone().add(new V((i?1:-1)*160,-40-i*20,140+i*60).applyAxisAngle(new V(0,1,0),Math.atan2(-G.spawnDir.x,-G.spawnDir.z)));spawnPlane(type,0,p,G.spawnDir,AC[type].vmax*.72,{skill:1,name:callsignAlly()});}},
 setObj(t,cls=''){setTxt('obj',t);$('obj').className=cls;},feed,banner,
 townHit(p,by){for(let i=0;i<3;i++){const q=new V(p.x+rs(380),0,p.z+rs(380));q.y=Math.max(2,W.height(q.x,q.z));setTimeout(()=>{fx.groundBlast(q,1.2);fx.burning(q,25,1.2);sndAt('boom',q,1.3);},i*260);}},
 board:()=>G.planes.filter(p=>p.human||p.ffa!==undefined).sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths)});

/* ================= session flow ================= */
function clearWorld(){for(const pl of G.planes){scene.remove(pl.mesh);if(pl.trails)pl.trails.forEach(r=>r.orphan=.01);}G.planes.length=0;for(const s of G.sites){scene.remove(s.mesh);}G.sites.length=0;for(const m of G.props)scene.remove(m);G.props.length=0;
 ord.clear();bullets.clear();fx.clear();playerDead=null;G.player=null;lockT=0;lockTgt=null;if(cockpit){cockpit.g.removeFromParent();}}
function resetCarrier(){carrier.p.copy(CARRIER_START);carrier.dir.copy(CARRIER_DIR);carrier.hp=carrier.max=100;carrier.target={kind:'carrier',p:new V(),markP:new V(),r:70,team:0,dead:false,hp:100,max:100,label:'CV-07',hpBar:true,big:true,carrier:true};G.sites.push(carrier.target);updCarrier(0);}
function attract(){clearWorld();G.app='menu';G.attract=true;G.mission=null;G.ffa=true;resetCarrier();setTOD('day',{seed:0});
 const c=new V(1600,0,2400);for(let i=0;i<5;i++){const a=i/5*6.28;const p=new V(c.x+Math.cos(a)*1400,900+i*120,c.z+Math.sin(a)*1400);spawnPlane(['kestrel','stiletto','lancet','anvil','warden'][i%5],-1,p,new V(-Math.sin(a),0,Math.cos(a)),200,{skill:2,ffa:i});}
 menuFocus=G.planes[0];menuSwitch=9;}
function brief(){const M=opts.mode==='ffa'?DOGFIGHT:MISSIONS[opts.mi];clearWorld();G.attract=false;G.mission=M;G.ffa=!!M.ffa;G.time=0;world.time=0;G.result=null;G.endT=0;slowmo=1;G.landBonus=false;nameI=(rnd(ENEMY_NAMES.length))|0;
 G.stats={kills:0,ground:0,assists:0,shots:0,hits:0,deaths:0,landings:0,mslFired:0,dmg:0,score:0,bonus:0,aces:0,rescued:0,supplies:0};world.order=null;world.orderTgt=null;G.score=0;G.lives=M.lives||0;G.clock=opts.clock;G.opts=opts;
 if(!G.ffa&&M.presets&&M.presets[opts.plane]&&opts.lastAuto!==M.id+opts.plane){opts.lastAuto=M.id+opts.plane;opts.loads[opts.plane]=presetLoad(opts.plane,M.presets[opts.plane]);saveOpts();}
 resetCarrier();setTOD(M.tod,M.clouds||{});M.init.call(M,G);world.player=G.player;setupSupplies();$('feed').innerHTML='';$('toasts').innerHTML='';
 G.land_carrier=G.land_field=G.land_water=false;G.app='brief';showPanel('brief');$('b-tag').textContent=(M.tag||'')+(opts.mode==='campaign'?` · MISSION ${opts.mi+1}/${MISSIONS.length}`:'');$('b-name').innerHTML=M.name+'<em>.</em>';$('b-text').textContent=M.brief;
 $('b-obj').innerHTML=`<b>OBJECTIVE</b> ${M.obj}<br><b>AIRCRAFT</b> ${AC[opts.plane].name}<br><b>TIME LIMIT</b> ${fmt(opts.clock)}${M.lives?` · <b>AIRFRAMES</b> ${M.lives}`:' · <b>RESPAWNS</b> unlimited'}${G.ffa?`<br><b>OPPONENTS</b> ${opts.cpus} · ${SKILL[opts.diff].n}`:''}`;
 menuCamT=0;renderHangar();}
function launch(){if(G.app!=='brief')return;snd.init();G.app='play';showPanel(null);$('hud').hidden=false;document.body.classList.add('playing');lock();banner(G.mission.name,G.mission.obj.toUpperCase(),2.6);snd.play('banner');resetRig(G.player);stick.x=stick.y=0;setCam(camMode);if(G.player&&G.player.wsel)setTimeout(()=>G.app==='play'&&toast('Z / WHEEL: WEAPON · V: VIEW'),2800);}
function start(o={}){Object.assign(opts,o);saveOpts();brief();launch();}
function toMenu(){unlock();attract();showPanel('menu');$('hud').hidden=true;document.body.classList.remove('playing');snd.off();renderMenu();}
function showPanel(id){for(const p of['menu','brief','pause','over'])$(p).hidden=p!==id;$('keys').hidden=id!=='menu';}
function pause(on){if(on&&G.app==='play'){G.app='paused';showPanel('pause');unlock();snd.suspend(true);}else if(!on&&G.app==='paused'){G.app='play';showPanel(null);lock();snd.suspend(false);}}
function endSortie(res){if(G.result)return;G.result=res;G.endT=0;slowmo=.35;const M=G.mission;
 if(res==='win'){G.stats.bonus=G.ffa?300:1000+Math.round(G.clock*2)+G.lives*150;addScore(G.stats.bonus,null);snd.play('win');}else snd.play('lose');
 banner(res==='win'?(G.ffa?'VICTORY':'MISSION COMPLETE'):G.clock<=0&&!G.ffa?'TIME UP':G.ffa?'DEFEAT':'MISSION FAILED',res==='win'?'RETURNING TO BASE':'',3,res==='win'?'#5dff9a':'#ff3b30');}
function showOver(){G.app='over';unlock();$('hud').hidden=true;document.body.classList.remove('playing');snd.off();const M=G.mission,s=G.stats,won=G.result==='win';
 const stars=won?1+(G.score>=M.stars[0]?1:0)+(G.score>=M.stars[1]?1:0):0;G.stars=stars;
 if(!G.ffa&&won){prog.stars[M.id]=Math.max(prog.stars[M.id]||0,stars);}prog.best[M.id]=Math.max(prog.best[M.id]||0,G.score);saveProg();
 $('o-eye').textContent=`${M.tag} · ${M.name}${G.ffa?` · ${SKILL[opts.diff].n}`:''}`;$('o-res').textContent=won?(G.ffa?'VICTORY':'MISSION COMPLETE'):(G.ffa?'DEFEAT':G.failWhy==='time'?'TIME UP':'MISSION FAILED');$('o-res').style.color=won?'#5dff9a':'#ff5a4a';
 $('o-stars').innerHTML=[0,1,2].map(i=>`<i class="${i<stars?'on':''}">★</i>`).join('');
 const acc=s.shots?Math.round(s.hits/s.shots*100):0;
 const rows=[['SCORE',G.score],['AIR KILLS',s.kills+(s.aces?` (${s.aces} ACE${s.aces>1?'S':''})`:'')],['GROUND / NAVAL',s.ground],['ASSISTS',s.assists],['ACCURACY',acc+'%'],['MISSILES FIRED',s.mslFired],['AIRFRAMES LOST',s.deaths],['LANDINGS',s.landings],['SUPPLY DROPS',s.supplies]];
 if(s.rescued)rows.push(['PILOTS RESCUED',s.rescued]);rows.push(['MISSION BONUS',s.bonus]);
 $('o-stats').innerHTML=rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
 if(G.ffa){$('o-board').innerHTML='<tr><th>PILOT</th><th>KILLS</th><th>DEATHS</th></tr>'+G.board().map((p,i)=>`<tr class="${p.human?'me':''}"><td>${i+1}. ${p.name}</td><td>${p.kills}</td><td>${p.deaths}</td></tr>`).join('');$('o-board').hidden=false;}else $('o-board').hidden=true;
 const tok=award(G.score,won);$('o-tok').textContent=`+${tok} TOKENS · BEST ${best()} PTS`;
 const next=opts.mode==='campaign'&&won&&opts.mi<MISSIONS.length-1;$('o-next').hidden=!next;showPanel('over');}
let lastAward=null;
function award(pts,won){lastAward={pts,won,mission:G.mission.name,stars:G.stars,kills:G.stats.kills,plane:AC[opts.plane].name,clock:opts.clock};const tok=5+Math.min(60,pts/60|0);
 addRound(tok,won);saveBest(ID,pts);return tok;}
function best(){return bestScore(ID);}

/* ================= scoring + damage ================= */
function addScore(n,why,pos){G.score+=n;G.stats.score=G.score;if(why)toast((n>0?'+':'')+n+' '+why,n<0);}
function damage(pl,part,dmg,by,point,instant){if(!pl.alive||pl.doomed&&!instant)return;if(pl.landed&&!instant)return;
 if(pl.human&&G.attract)return;const prt=pl.parts[part]||pl.parts.body;prt.hp-=dmg;pl.hp-=dmg*(part==='wingL'||part==='wingR'||part==='tail'?.7:part.startsWith('eng')&&pl.s.kind==='wing'?.05:1);
 if(by&&by!==pl){pl.dmgBy.set(by,(pl.dmgBy.get(by)||0)+dmg);pl.lastHit=by;pl.lastHitT=G.time;}
 if(pl.human){G.stats.dmg+=dmg;dmgFlash=Math.min(1,dmgFlash+dmg/40);shake=Math.max(shake,Math.min(.8,dmg/30));snd.play('hurt');}
 if(by&&by.human&&!pl.human){G.stats.hits++;hud.hit(false);snd.play('hit');}
 if(point&&pl.p.distanceToSquared(cam.position)<4e6)fx.hitSpark(point,pl.v);
 if((part==='engine'||part.startsWith('eng'))&&prt.hp<pl.s.hp*.25*(pl.hpMul||1)&&!pl.fire&&Math.random()<.25)pl.fire=6+rnd(6);
 if(prt.hp<=0&&!pl.lost[part]){if(part==='wingL'||part==='wingR'||part==='tail'){loseP(pl,part);doom(pl,by);return;}
  if(part==='engine'){pl.lost.engine=true;pl.fire=pl.fire||8;}
  if(part.startsWith('eng')){pl.lost[part]=true;pl.fire=Math.max(pl.fire,4);if(pl.s.kind==='wing'){const pod=pl.mesh.userData.pods[+part.slice(3)];if(pod){pod.children.forEach(c=>{if(c.material&&c.material.color&&c.geometry.type==='CircleGeometry')c.visible=false;});}const fl=pl.mesh.userData.flames[+part.slice(3)];if(fl)fl.visible=false;
    fx.explode(pod?pod.getWorldPosition(new V()):pl.p,1.3,{vel:pl.v,debris:true});sndAt('boom',pl.p,1);if(by&&by.human){addScore(150,'ENGINE DESTROYED');}feed(`${pl.name} ENGINE ${(+part.slice(3))+1} DOWN`,by&&by.human?'good':'');
    const n=Object.keys(pl.lost).filter(k=>k.startsWith('eng')).length;if(n>=4){doom(pl,by);return;}}
   else if(pl.engineFactor()<=.25){doom(pl,by);return;}}}
 if(pl.hp<=0){if(instant||dmg>60)destroy(pl,by,true);else doom(pl,by);}}
function loseP(pl,part){pl.lost[part]=true;const m=pl.mesh.userData.parts[part];if(m)fx.detach(m,pl.v,new V(rs(4),rs(4),rs(8)));fx.explode(pl.p,.6,{vel:pl.v,debris:false});}
function credit(pl,by){const killer=by&&G.time-pl.lastHitT<15?by:pl.lastHit&&G.time-pl.lastHitT<15?pl.lastHit:null;return killer;}
function doom(pl,by){if(pl.doomed)return;pl.doomed=.001;pl.fire=Math.max(pl.fire,20);const k=credit(pl,by);registerKill(pl,k);}
function registerKill(pl,k){pl.deaths++;if(k&&k!==pl&&k.kills!==undefined)k.kills++;
 const val=pl.ace?600:pl.s.kind==='wing'?1500:pl.s.kind==='prop4'?150:100;
 if(k&&k.human){G.stats.kills++;if(pl.ace)G.stats.aces++;addScore(val,(pl.ace?'ACE DOWN · ':pl.s.kind==='wing'?'FORTRESS DOWN · ':'SPLASH · ')+pl.name);hud.hit(true);snd.play('kill');}
 for(const [p,d] of pl.dmgBy)if(p!==k&&p.human&&d>pl.maxHp*.2){G.stats.assists++;addScore(40,'ASSIST');}
 if(pl.human){G.stats.deaths++;if(!G.attract)addScore(G.ffa?-50:-100,'AIRFRAME LOST');}
 feed(k?`${k.name} ✕ ${pl.name}`:`${pl.name} CRASHED`,k&&k.human?'good':pl.human?'bad':pl.team===0?'ally':'');
 // pilot bails out of fighters
 if(pl.s.kind!=='wing'&&!pl.ejected&&Math.random()<(pl.human?0:.7))pl.bailT=.6+Math.random()*1.4;}
function aiBail(pl){pl.bailT=0;if(pl.ejected)return;pl.ejected=true;jettison(pl);bailOut(pl);}
function destroy(pl,by,inAir){if(!pl.alive)return;if(pl.bailT>0&&inAir)aiBail(pl);if(!pl.doomed){pl.doomed=.001;registerKill(pl,credit(pl,by));}pl.alive=false;const size=pl.s.rad/8;
 fx.explode(pl.p,Math.min(4,size*(inAir?1:1.3)),{vel:inAir?pl.v:null});sndAt('boom',pl.p,size);pl.mesh.visible=false;if(pl.trails)pl.trails.forEach(r=>r.orphan=6);pl.trails=null;
 if(pl.human){playerDead={t:0,pos:pl.p.clone(),chute:pl.chute||null};lockT=0;}else pl.respawnT=G.ffa?4:-1;}
function crash(pl,water){if(!pl.alive)return;if(water){fx.splash(pl.p,pl.s.rad/5);sndAt('splash',pl.p,1);}if(!pl.doomed){pl.doomed=.001;registerKill(pl,credit(pl,null));}destroy(pl,null,!water);if(water)fx.explode(pl.p,pl.s.rad/10,{debris:false});}
function siteHit(t,dmg,by){if(t.dead||t.raft)return;if(t.carrier){if(by&&by.team===0)return;carrier.hp=Math.max(0,carrier.hp-dmg*.02);t.hp=carrier.hp;return;}
 t.hp-=dmg;if(by&&by.human){G.stats.hits++;hud.hit(false);}if(t.hp<=0){t.dead=true;const big=t.big?1.8:1.1;fx.groundBlast(t.p.clone().setY(t.p.y+2),big);fx.burning(t.p.clone().setY(t.p.y+1),t.kind==='fuel'?45:28,t.kind==='fuel'?2:1.1);sndAt('boom',t.p,1.5);
  if(t.kind==='fuel'){setTimeout(()=>{fx.groundBlast(t.p.clone().add(new V(8,4,0)),2.2);sndAt('boom',t.p,2);},300);}
  if(t.ship){t.sinking=0;}else{t.mesh.scale.y=.35;t.mesh.rotation.z=rs(.15);t.mesh.traverse(o=>{if(o.isMesh){o.material=o.material.clone();if(o.material.color)o.material.color.multiplyScalar(.25);}});}
  if(by&&by.human){G.stats.ground++;addScore(t.value,t.label+' DESTROYED');hud.hit(true);snd.play('kill');}feed(`${by?by.name:'?'} ✕ ${t.label}`,by&&by.human?'good':'');}}
function onBullet(tgt,part,dmg,by,point){if(tgt.kind)siteHit(tgt,dmg,by);else{if(tgt.human&&by)dmg*=by.ai?[.32,.62,1][by.ai.skill??1]:[.5,.75,1][opts.diff];damage(tgt,part,dmg,by,point);}}
function onOrd(type,a,p,b,obj){if(type==='missile'){const m=a,own=m.owner;
  for(const pl of G.planes){if(!pl.alive||pl===own||own&&own.team===pl.team&&pl.team>=0)continue;const d=pl.p.distanceTo(p);const r=pl.s.rad+20;if(pl===b||d<r){const f=pl===b?1:Math.max(0,1-(d-pl.s.rad*.5)/r);if(f<=0)continue;
   // missiles shred the closest parts of big aircraft, and are lethal to fighters
   if(pl.s.kind==='wing'||pl.s.kind==='prop4'){let bp='body',bd=1e9;for(const h of pl.mesh.userData.hit){if(pl.lost[h[4]])continue;const w=new V(h[0],h[1],h[2]).applyQuaternion(pl.q).add(pl.p);const dd=w.distanceTo(p);if(dd<bd){bd=dd;bp=h[4];}}damage(pl,bp,(m.kind==='sam'?200:170)*f,own,p,true);}
   else damage(pl,['body','engine','wingL','wingR','tail'][Math.random()*5|0],((m.kind==='sam'?120:115)*f+20)*(pl.human?(own&&own.ai?[.5,.68,.85][own.ai.skill??1]:.75):1),own,p,true);if(own&&own.human)hud.hit(false);}}
  for(const t of G.sites){if(t.dead||own&&own.team===t.team)continue;const d=t.p.distanceTo(p);if(d<t.r+(m.kind==='ash'?30:22))siteHit(t,(m.kind==='ash'?(t.ship?560:300):m.kind==='agm'?(t.ship?240:170):70)*(1-d/(t.r+(m.kind==='ash'?40:30))),own);}
  sndAt('boom',p,.8);}
 else if(type==='rocket'){const own=a;for(const t of G.sites){if(t.dead||t.carrier||own&&own.team===t.team)continue;const d=t.p.distanceTo(p);if(d<t.r+12)siteHit(t,58*Math.max(.25,1-d/(t.r+14)),own);}
  for(const pl of G.planes){if(pl.alive&&pl!==own&&pl.p.distanceTo(p)<10)damage(pl,'body',30,own,p);}sndAt('boom',p,.5);}
 else if(type==='bomb'){const own=a;const big=obj&&obj.big;for(const t of G.sites){if(t.dead||own&&own.team===t.team)continue;const d=Math.hypot(t.p.x-p.x,t.p.z-p.z);if(t.carrier){const l=deckLocal(p);if(W.onDeck(l.x,l.z)||d<60){carrier.hp=Math.max(0,carrier.hp-7);t.hp=carrier.hp;fx.burning(p,15,.8);feed('CARRIER HIT','bad');}continue;}
   if(d<t.r+(big?55:40))siteHit(t,(big?460:280)*Math.max(.15,1-d/(t.r+(big?60:45))),own);}
  for(const pl of G.planes){if(pl.alive&&pl.p.distanceTo(p)<40&&pl!==own)damage(pl,'body',60,own,p);}sndAt('boom',p,1.4);}}

/* ================= supply canisters (ammo + repair) ================= */
function setupSupplies(){const sp=[],add=(x,y,z,kind)=>sp.push({x,y,z,kind});const s=G.spawnPos||new V(1200,1500,600),d=G.spawnDir||new V(0,0,-1);
 add(s.x+d.x*1500+d.z*500,Math.max(500,s.y-150),s.z+d.z*1500-d.x*500,'ammo');add(s.x+d.x*1800-d.z*600,Math.max(500,s.y+100),s.z+d.z*1800+d.x*600,'repair');
 add(W.AIRFIELD.x+300,650,W.AIRFIELD.z-300,'ammo');add(W.AIRFIELD.x-400,750,W.AIRFIELD.z+500,'repair');add(carrier.p.x-500,520,carrier.p.z-1800,'ammo');add(carrier.p.x+600,560,carrier.p.z-2400,'repair');
 const R=W.rng(7+opts.mi*13+(G.ffa?99:0));for(let i=0;i<6;i++)add((R()*2-1)*6500,900+R()*1500,(R()*2-1)*6500,i%2?'repair':'ammo');supplies.setup(sp);}
function takeSupply(pl,kind){const s=pl.s;if(kind==='ammo'&&s.stores){const need=pl.ammo<s.gun.ammo*.85||pl.fuel<pl.fuelMax*.8||pl.stores.some(t=>t.n<t.max&&!t.gone)||pl.flares<s.flares*.7;if(!need)return false;pl.ammo=s.gun.ammo;pl.flares=s.flares;pl.heat=0;pl.overheat=false;pl.fuel=Math.min(pl.fuelMax,pl.fuel+.5);for(const t of pl.stores)if(!t.gone&&t.w!=='tank'){t.n=Math.min(t.max,t.n+Math.max(1,Math.ceil(t.max/2)));showCount(t);}applyLoad(pl);return true;}
 if(kind==='ammo'){const need=(s.gun&&pl.ammo<s.gun.ammo*.85)||pl.msl<s.msl||pl.bombs<s.bombs||pl.flares<s.flares*.7;if(!need)return false;
  if(s.gun)pl.ammo=s.gun.ammo;pl.msl=Math.min(s.msl,pl.msl+2);pl.bombs=s.bombs;pl.flares=s.flares;pl.heat=0;pl.overheat=false;restock(pl);return true;}
 const hurt=pl.hp<pl.maxHp*.95||pl.fire>0;if(!hurt)return false;pl.hp=Math.min(pl.maxHp,pl.hp+pl.maxHp*.45);for(const k in pl.parts){const mx=pl.s.hp*({body:.9,engine:.55,wingL:.5,wingR:.5,tail:.45}[k]||.3)*(pl.hpMul||1);pl.parts[k].hp=Math.min(mx,pl.parts[k].hp+mx*.45);}pl.fire=0;return true;}
const takers=[{p:new V(),take:k=>{const pl=G.player;return pl&&pl.alive&&!pl.doomed&&takeSupply(pl,k);}}];

/* ================= carrier ================= */
const _yaw=new Qt(),_iy=new Qt();
function updCarrier(dt){carrier.p.addScaledVector(carrier.dir,carrier.speed*dt);const yaw=Math.atan2(-carrier.dir.x,-carrier.dir.z);carrierMesh.position.copy(carrier.p);carrierMesh.rotation.set(0,yaw,0);_yaw.setFromAxisAngle(new V(0,1,0),yaw);_iy.copy(_yaw).invert();
 if(carrier.target){carrier.target.p.set(carrier.p.x,W.DECK_Y,carrier.p.z);carrier.target.markP.set(carrier.p.x,W.DECK_Y+60,carrier.p.z);carrier.target.dead=carrier.hp<=0;carrier.target.hp=carrier.hp;}}
function deckLocal(p){return p.clone().sub(carrier.p).applyQuaternion(_iy);}
function deckWorld(l){return l.clone().applyQuaternion(_yaw).add(carrier.p);}

/* ================= input ================= */
let padMode=false;
const I=controls(canvas,{canLock:()=>G.app==='play',clickThrough:true,menu:()=>G.app==='play',onLock:(on,was)=>{if(was&&!on&&G.app==='play')pause(true);},
 onDown:e=>{if(G.app!=='play')return true;if(e.button===2)edge.Fire2=true;if(e.button===1){e.preventDefault();cycleWeapon();}},
 look:e=>{if(G.app!=='play')return false;if(Math.abs(e.movementX)+Math.abs(e.movementY)>2)padMode=false;return true;},
 onKey:e=>{if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 if(e.code==='Escape'){if(G.app==='play')pause(true);else if(G.app==='paused')pause(false);}
 if(e.code==='Enter'&&G.app==='brief')launch();
 if(G.app!=='play')return;if(e.code==='KeyV')toggleCam();if(e.code==='KeyM'){snd.on=!snd.on;toast(snd.on?'SOUND ON':'SOUND OFF');}if(e.code==='KeyL'&&G.player)G.player.gearManual=!G.player.gearManual;if(e.code==='KeyZ'||e.code==='KeyT')cycleWeapon();
 const ord_={Digit1:'attack',Digit2:'cover',Digit3:'form',Digit4:null};if(e.code in ord_)orderWingmen(ord_[e.code]);}});
// wingman orders: 1 attack my target · 2 cover me · 3 form up · 4 engage at will
function orderWingmen(o){if(G.ffa||!G.player)return;const wing=G.planes.filter(p=>p.team===0&&!p.human&&p.alive&&p.ai&&p.ai.role==='fighter');if(!wing.length){toast('NO WINGMEN',true);return;}
 world.order=o;world.orderTgt=o==='attack'?(lockTgt&&!lockTgt.kind?lockTgt:hudTarget):null;if(o==='attack'&&!world.orderTgt){toast('NO TARGET — AIM AT A BANDIT',true);world.order=null;return;}
 for(const w of wing){w.ai.t=0;w.ai.forceTgt=null;}feed({attack:`LANCERS · ENGAGING ${world.orderTgt?world.orderTgt.name:''}`,cover:'LANCERS · COVERING YOU',form:'LANCERS · FORMING ON YOU',null:'LANCERS · WEAPONS FREE'}[o],'ally');snd.play('ui');}
const {keys,edge,mouse}=I,{lock,unlock}=I;
const padPrev={};
function readPad(){const gp=gamepad();if(!gp)return null;const a=gp.axes,b=gp.buttons,dz=v=>deadzone(v,.15,true);
 const P={lx:dz(a[0]||0),ly:dz(a[1]||0),rx:dz(a[2]||0),ry:dz(a[3]||0),rt:b[7]?.value||0,lt:b[6]?.value||0,A:b[0]?.pressed,B:b[1]?.pressed,X:b[2]?.pressed,Y:b[3]?.pressed,LB:b[4]?.pressed,RB:b[5]?.pressed,back:b[8]?.pressed,start:b[9]?.pressed,up:b[12]?.pressed,down:b[13]?.pressed};
 const ed=k=>P[k]&&!padPrev[k];P.e={};for(const k of['A','B','X','Y','back','start','up','down'])P.e[k]=ed(k);for(const k of['A','B','X','Y','back','start','up','down'])padPrev[k]=P[k];P.e.LT=P.lt>.5&&!padPrev.LT;padPrev.LT=P.lt>.5;
 if(Math.abs(P.lx)+Math.abs(P.ly)>.05)padMode=true;return P;}

/* ================= camera rig (mouse aim) ================= */
const _m=new THREE.Matrix4(),UPW=new V(0,1,0),_f=new V(),_u=new V(),_r=new V(),_t=new V(),_t2=new V(),_qa=new Qt(),_qb=new Qt();
function resetRig(pl){if(!pl)return;const f=pl.fwd(new V());_m.lookAt(new V(),f,Math.abs(f.y)<.9?UPW:pl.up(new V()));rigQ.setFromRotationMatrix(_m);look.yaw=look.pitch=0;}
const aimDir=()=>_t.set(0,0,-1).applyQuaternion(rigQ);
function rotateRig(dx,dy){const up=_u.set(0,1,0).applyQuaternion(rigQ),rt=_r.set(1,0,0).applyQuaternion(rigQ);_qa.setFromAxisAngle(up,-dx);_qb.setFromAxisAngle(rt,-dy);rigQ.premultiply(_qa).premultiply(_qb).normalize();
 const f=_f.set(0,0,-1).applyQuaternion(rigQ);_m.lookAt(new V(),f,Math.abs(f.y)<.92?UPW:up);rigQ.setFromRotationMatrix(_m);}
const CAMS=['chase','cockpit','flyby'],CAM_NAME={chase:'CHASE VIEW',cockpit:'COCKPIT VIEW',flyby:'FLYBY CAMERA'};
function toggleCam(){setCam(CAMS[(CAMS.indexOf(camMode)+1)%CAMS.length]);toast(CAM_NAME[camMode]);}
function setCam(m){camMode=m;const pl=G.player;if(!pl)return;const ud=pl.mesh.userData;
 if(m==='cockpit'){if(!cockpit||cockpit.type!==pl.type)cockpit=new JetCockpit(pl.type);pl.mesh.add(cockpit.g);cockpit.g.position.copy(ud.eye);if(ud.canopy)ud.canopy.visible=false;ud.parts.body.visible=false;}
 else{if(cockpit)cockpit.g.removeFromParent();if(ud.canopy)ud.canopy.visible=true;ud.parts.body.visible=true;}
 flyby=null;}

/* ================= player control ================= */
let thrSet=.85;
function playerInput(pl,dt,P){const c=pl.ctrl;
 if(padMode&&P){c.pitch=-P.ly;c.roll=P.lx;c.yaw=(P.RB?1:0)-(P.LB?1:0);}
 else instruct(pl,aimDir(),c);
 if(keys.KeyA||keys.KeyD)c.roll=(keys.KeyD?1:0)-(keys.KeyA?1:0);if(keys.KeyQ||keys.KeyE)c.yaw=(keys.KeyE?1:0)-(keys.KeyQ?1:0);
 if(keys.ArrowLeft||keys.ArrowRight)c.roll=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);if(keys.ArrowUp||keys.ArrowDown)c.pitch=(keys.ArrowDown?1:0)-(keys.ArrowUp?.6:0);
 if(keys.KeyW)thrSet=Math.min(1,thrSet+dt*.7);if(keys.KeyS)thrSet=Math.max(0,thrSet-dt*.7);if(P&&P.up)thrSet=Math.min(1,thrSet+dt*.7);if(P&&P.down)thrSet=Math.max(0,thrSet-dt*.7);
 c.thr=thrSet;c.ab=!!(keys.ShiftLeft||keys.ShiftRight||P&&P.A);c.brake=!!(keys.ControlLeft||keys.ControlRight||P&&P.lt>.5&&!P.X);
 c.fire=mouse.l||!!keys.KeyK||!!(P&&P.rt>.3);c.flare=!!(keys.KeyF||keys.KeyX||P&&P.B);c.bomb=false;c.mslPress=!!(edge.Fire2||edge.KeyR||edge.Space||P&&P.e.Y);c.relHold=!!(mouse.r||keys.KeyR||keys.Space||P&&P.Y);
 if(P&&P.e.X)cycleWeapon();if(mouse.wheel){cycleWeapon(mouse.wheel>0?1:-1);mouse.wheel=0;}
 if(pl.fuel<=0){c.thr=0;c.ab=false;}
 if(opts.ctrl==='stick'&&!padMode){c.pitch=cl(stick.y,-1,1);c.roll=cl(stick.x,-1,1);if(keys.KeyA||keys.KeyD)c.roll=(keys.KeyD?1:0)-(keys.KeyA?1:0);}
 if((edge.KeyJ||P&&P.e.back)&&pl.alive&&!pl.doomed&&!pl.landed)eject(pl);}
function eject(pl){pl.ejected=true;jettison(pl);pl.chute=bailOut(pl);snd.play('eject');doom(pl,null);toast('EJECTED',true);}
// canopy flies off, the pilot (the Blender figure) rides the parachute down
function jettison(pl){const ud=pl.mesh.userData;if(!ud.canopy||!ud.canopy.parent)return;if(ud.blender){fx.detach(ud.canopy,pl.v.clone().add(_t.set(0,14,0).applyQuaternion(pl.q)),new V(rs(4),rs(2),rs(6)));const d=fx.debris[fx.debris.length-1];d.smoke=d.fire=false;d.life=6;}else ud.canopy.visible=false;}
function bailOut(pl){const ud=pl.mesh.userData,c=fx.chute(pl.p.clone().add(_t.set(0,4,0).applyQuaternion(pl.q)),pl.v,pl.team);
 if(ud.blender&&ud.pilot&&ud.head){const g=new THREE.Group();g.add(ud.pilot.clone(),ud.head.clone());g.children.forEach(o=>o.visible=true);g.position.set(-ud.eye.x,-ud.eye.y-.5,-ud.eye.z);c.g.add(g);c.g.children.forEach(o=>{if(o.geometry&&o.geometry.type==='CapsuleGeometry')o.visible=false;});}return c;}

/* ================= stores: loadouts, fuel, weapon release ================= */
const AI_LOAD={kestrel:['fang','fang','none','none','none'],lancet:['fang','fang','lance','none','none'],warden:['fang','storm','iron','none','none']};
function loadFor(type){const l=opts.loads[type];return l&&l.length===STATIONS[type].length?l.slice():presetLoad(type,DEFAULT_PRESET[type]);}
// hang a loadout on the airframe; full=true restocks every pylon and the fuel
function hangStores(pl,load,full){const ud=pl.mesh.userData;if(!ud.hpts)return;const prev=full?null:pl.stores;pl.load=load.slice();
 pl.stores=hang(pl.mesh,pl.type,expand(pl.type,load),ud.hpts);if(prev&&prev.length===pl.stores.length)pl.stores.forEach((t,i)=>{t.n=prev[i].n;t.gone=prev[i].gone;});
 ud.msl.length=0;for(const t of pl.stores){if(t.w==='fang'||t.w==='lance')ud.msl.push(t.mesh);showCount(t);if(t.gone)t.mesh.visible=false;}
 pl.ecm=pl.stores.some(t=>t.w==='ecm');if(full||pl.fuelMax===undefined){pl.fuelMax=1+pl.stores.filter(t=>t.w==='tank').length*WPN.tank.fuel;pl.fuel=pl.fuelMax;}
 if(!pl.human){pl.msl=pl.stores.filter(t=>t.w==='fang'||t.w==='lance').length;pl.s.msl=pl.msl;}
 applyLoad(pl);const l=weaponsOf(pl);if(!l.includes(pl.wsel))pl.wsel=l[0]||null;}
function refill(pl){if(!pl.s.stores||!pl.load)return;hangStores(pl,pl.load,true);}
// weight on the pylons: heavy loads cost thrust, roll rate and G
function applyLoad(pl){if(!pl.base){pl.base=pl.s;pl.s=Object.assign({},pl.s);}const b=pl.base;const kg=loadKg(pl.stores.filter(t=>!t.gone&&t.w!=='tank'))+pl.stores.filter(t=>t.w==='tank'&&!t.gone).length*Math.min(1,Math.max(0,(pl.fuel-1)/Math.max(.01,pl.fuelMax-1)))*WPN.tank.kg;
 const k=kg/(pl.type==='warden'?17000:11500);pl.s.thrust=b.thrust*(1-Math.min(.28,k*.9));pl.s.roll=b.roll*(1-Math.min(.35,k*1.2));pl.s.gmax=b.gmax*(1-Math.min(.3,k));pl.s.vmax=b.vmax*(1-Math.min(.1,k*.35));pl.loadKg=kg;}
const weaponsOf=pl=>pl.stores?SELECTABLE.filter(w=>pl.stores.some(t=>t.w===w&&t.n>0&&!t.gone)):[];
const countOf=(pl,w)=>pl.stores?pl.stores.reduce((a,t)=>a+(t.w===w&&!t.gone?t.n:0),0):0;
function cycleWeapon(d=1){const pl=G.player;if(!pl||!pl.stores)return;const l=weaponsOf(pl);if(!l.length)return;const i=(l.indexOf(pl.wsel)+d+l.length)%l.length;if(l[i]!==pl.wsel){pl.wsel=l[i];lockT=0;lockTgt=null;toast(WPN[pl.wsel].name+' · '+countOf(pl,pl.wsel));snd.play('ui');}}
// take one round of weapon w, alternating left and right pylons; returns the world point it leaves from
function takeStore(pl,w){const c=pl.stores.filter(t=>t.w===w&&t.n>0&&!t.gone);if(!c.length)return null;pl.sideI=(pl.sideI||0)+1;
 const t=c.find(q=>(pl.mesh.userData.hpts[q.hp][0]<0)===(pl.sideI%2===0))||c[0];const from=new V();
 if(w==='iron'){const bs=t.mesh.children.filter(q=>q.userData.bomb&&q.visible);(bs[bs.length-1]||t.mesh).getWorldPosition(from);}else t.mesh.getWorldPosition(from);
 if(w==='storm'){from.add(_t.set(0,0,-1.1).applyQuaternion(pl.q));}t.n--;showCount(t);applyLoad(pl);
 const l=weaponsOf(pl);if(!l.includes(pl.wsel)){pl.wsel=l[0]||null;if(pl.wsel)toast(WPN[pl.wsel].name+' SELECTED');lockT=0;lockTgt=null;}return from;}
function release(pl,hold){const w=pl.wsel;if(!w||pl.landed||pl.doomed||!pl.alive)return;const Wp=WPN[w];
 if(w==='storm'){if(rkT>0)return;const from=takeStore(pl,w);if(!from)return;rkT=.075;ord.rocket(pl,from,pl.fwd(new V()));G.stats.shots++;snd.play('flare');return;}
 if(hold||relCd>0)return;const tg=lockT>=1?lockTgt:null;
 if(Wp.kind==='bomb'){const from=takeStore(pl,w);if(!from)return;relCd=.22;ord.dropBomb(pl,{w:'iron',from});snd.play('bomb');return;}
 if(Wp.kind==='gbu'){const from=takeStore(pl,w);if(!from)return;relCd=.5;ord.dropBomb(pl,{w:'hammer',from,tgt:tg&&tg.kind?tg:null,big:true});snd.play('bomb');toast(tg&&tg.kind?'HAMMER AWAY · GUIDING TO '+tg.label:'HAMMER AWAY · NO LASER LOCK',!tg);return;}
 if(!tg&&(w==='lance'||w==='tide'||w==='spear')){toast(w==='lance'?'NO RADAR LOCK':'NO TARGET LOCK',true);relCd=.35;return;}
 const from=takeStore(pl,w);if(!from)return;relCd=.55;G.stats.mslFired++;ord.launch(pl,tg,Wp.kind,{w,from});snd.play('msl');if(!tg)toast('NO LOCK · DUMBFIRE',true);
 if(tg&&!tg.kind)feed(`${w==='lance'?'FOX THREE':'FOX TWO'} · ${tg.name}`,'good');else if(tg)feed(`${Wp.short} AWAY · ${tg.label}`,'good');}
// fuel: afterburner drinks it, empty tanks drop off, a dry jet flames out and glides
function burnFuel(pl,dt){const burn=(.12+.88*Math.pow(pl.thr,1.6))*(pl.ab&&pl.s.wep>1?3.4:1)/(8.5*60);pl.fuel=Math.max(0,pl.fuel-burn*dt);
 const tanks=pl.stores.filter(t=>t.w==='tank'&&!t.gone);if(tanks.length&&pl.fuel<1+(tanks.length-1)*WPN.tank.fuel){const t=tanks[tanks.length-1];t.gone=true;fx.detach(t.mesh,pl.v,new V(rs(1),rs(1),rs(2)));const d=fx.debris[fx.debris.length-1];d.smoke=d.fire=false;d.life=8;toast('TANK DRY · JETTISONED');}
 applyLoad(pl);if(pl.fuel<=0&&!pl.flameout){pl.flameout=true;toast('FLAMEOUT · GLIDE TO HAVEN FIELD OR A SUPPLY DROP',true);}else if(pl.fuel>0)pl.flameout=false;}
function rocketImpact(pl){const q=pl.p.clone(),w=pl.v.clone().addScaledVector(pl.fwd(new V()),640);for(let i=0;i<120;i++){const dt=.04;w.y-=GRAV*.35*dt;q.addScaledVector(w,dt);if(q.y<Math.max(0,W.hAt(q.x,q.z)))return{p:q,t:i*dt};}return null;}

/* ================= weapons ================= */
const COL={0:[2.4,1.5,.45],1:[2.6,.5,.35],ffa:[2.2,1.9,.9],turret:[2.4,.6,.4]};
function weapons(pl,dt){const s=pl.s,c=pl.ctrl;pl.gunT-=dt;pl.flareT-=dt;pl.bombT-=dt;pl.mslT-=dt;
 if(s.gun){const firing=c.fire&&pl.ammo>0&&!pl.overheat&&!pl.doomed&&!pl.landed;if(firing){const g=s.gun,f=pl.fwd(_f),ud=pl.mesh.userData;let n=0;while(pl.gunT<=0&&n<4){pl.gunT+=1/g.rof;n++;const gp=ud.gun[(pl.gunI=(pl.gunI||0)+1)%ud.gun.length];
    const o=_t2.copy(gp).applyQuaternion(pl.q).add(pl.p);const v=_t.copy(f).add(new V(rs(g.spread),rs(g.spread),rs(g.spread))).normalize().multiplyScalar(g.spd).add(pl.v);
    bullets.fire(pl,o,v,g.dmg,pl.human?g.tr:pl.team===0?[1.5,1.6,2.2]:pl.team<0?COL.ffa:COL[1]);pl.ammo--;pl.heat+=g.heat;if(pl.human){G.stats.shots++;}
    if(pl.p.distanceToSquared(cam.position)<1e6)fx.add.emit(o.x+f.x*1.5,o.y+f.y*1.5,o.z+f.z*1.5,pl.v.x,pl.v.y,pl.v.z,3,2,.8,s.kind==='prop'?.9:1.5,.2,.05,{drag:0});}
   if(pl.human&&n){snd.play(s.kind==='prop'?'mg':s.id==='anvil'?'heavy':'cannon');shake=Math.max(shake,s.id==='anvil'?.18:.08);}else if(n&&!pl.human){const d=pl.p.distanceTo(cam.position);if(d<900&&Math.random()<.4)snd.play('enemyGun',1-d/900);}
   if(pl.heat>=1){pl.overheat=true;if(pl.human)toast('GUNS OVERHEATED',true);}}
  else{pl.gunT=Math.max(pl.gunT,0);}pl.heat=Math.max(0,pl.heat-s.gun.cool*dt*(c.fire?.25:1));if(pl.overheat&&pl.heat<.35)pl.overheat=false;}
 if(c.flare&&pl.flareT<=0&&pl.flares>0&&!pl.doomed){pl.flareT=pl.human?.45:.6;pl.flares--;ord.dropFlares(pl);if(pl.human||pl.p.distanceToSquared(cam.position)<6e5)snd.play('flare');}
 if(c.bomb&&pl.bombT<=0&&pl.bombs>0&&!pl.doomed&&!pl.landed){pl.bombT=.25;pl.bombs--;ord.dropBomb(pl);if(pl.human)snd.play('bomb');}
 if(c.msl&&pl.msl>0&&pl.mslT<=0){pl.mslT=1;pl.msl--;ord.launch(pl,c.msl,'ir');sndAt('msl',pl.p,.8);}
 if(pl.human&&pl.s.stores){relCd-=dt;rkT-=dt;if(c.mslPress)release(pl);if(c.relHold&&pl.wsel==='storm')release(pl,true);return;}
 if(pl.human&&c.mslPress&&pl.msl>0&&mslCd<=0&&!pl.landed&&!pl.doomed){mslCd=.6;pl.msl--;G.stats.mslFired++;const tg=lockT>=1?lockTgt:null;ord.launch(pl,tg,tg&&tg.kind?'agm':'ir');snd.play('msl');if(!tg)toast('NO LOCK · DUMBFIRE',true);}}

/* ================= turrets: bomber/fortress gunners, carrier CIWS, AA + SAM sites, destroyer ================= */
const turretOwner=team=>({team,name:team===0?'CV-07':'GUNNER',human:false,alive:true,p:new V(),kills:undefined});
const TO={0:turretOwner(0),1:turretOwner(1)};const _ga=new V(),_gb=new V();
function gunners(dt){for(const pl of G.planes){if(!pl.alive||pl.doomed||!pl.mesh.userData.turrets.length)continue;const ud=pl.mesh.userData;pl.turT=(pl.turT||0)-dt;if(pl.turT>0)continue;pl.turT=pl.s.kind==='wing'?.07:.1;
  const range=pl.s.kind==='wing'?1100:750;for(const t of ud.turrets){t.getWorldPosition(_ga);const tgt=gunnerAim(_ga,world,pl.team,range,_gb);if(!tgt)continue;t.lookAt(_gb);t.rotateY(Math.PI);
   if(Math.random()<.55){const sp=.022*(1.6-.5*(G.opts.diff));const d=_t.subVectors(_gb,_ga).normalize().add(new V(rs(sp),rs(sp),rs(sp))).normalize().multiplyScalar(850).add(pl.v);bullets.fire(TO[pl.team===0?0:1],_ga,d,2.6,COL.turret,1.6);}}}
 // carrier CIWS
 if(carrier.target&&carrier.hp>0&&!G.ffa)carrierMesh.userData.ciws.forEach((c,i)=>{carrier.ciwsT[i]-=dt;if(carrier.ciwsT[i]>0)return;carrier.ciwsT[i]=.05;c.getWorldPosition(_ga);_ga.y+=2;const tgt=gunnerAim(_ga,world,0,1500,_gb);if(!tgt)return;c.lookAt(_gb.x,_ga.y,_gb.z);c.rotateY(Math.PI);
  const d=_t.subVectors(_gb,_ga).normalize().add(new V(rs(.012),rs(.012),rs(.012))).normalize().multiplyScalar(1100);bullets.fire(TO[0],_ga,d,1.6,[1.8,1.2,.5],1.5);});
 // ground sites + ships
 for(const t of G.sites){if(t.vehicle&&!t.dead)driveVehicle(t,dt);if(t.dead){if(t.ship&&t.sinking!==undefined&&t.sinking<30){t.sinking+=dt;t.mesh.position.y-=dt*.45;t.mesh.rotation.z+=dt*.012;}continue;}
  if(t.ship){t.p.addScaledVector(t.dir,t.speed*dt);t.mesh.position.copy(t.p);t.mesh.rotation.y=Math.atan2(-t.dir.x,-t.dir.z);t.markP.set(t.p.x,40,t.p.z);}
  if(t.kind==='radar'&&t.mesh.userData.spin)t.mesh.userData.spin.rotation.y+=dt*1.2;
  const radarUp=G.sites.some(s=>s.kind==='radar'&&!s.dead&&s.team===t.team);
  if(t.kind==='aa'||t.ship){t.gunT-=dt;if(t.gunT>0)continue;t.gunT=(t.ship?.8:1.15)*(radarUp?1:1.6)*(1.25-G.opts.diff*.15);
   _ga.copy(t.p);_ga.y+=t.ship?14:4;const tgt=gunnerAim(_ga,world,t.team,t.ship?2600:3000,_gb);if(!tgt||tgt.p.y<60)continue;const tu=t.mesh.userData.turret;if(tu){_t.subVectors(_gb,_ga);tu.rotation.y=Math.atan2(-_t.x,-_t.z)-t.mesh.rotation.y;if(t.mesh.userData.pitch)t.mesh.userData.pitch.rotation.x=Math.atan2(_t.y,Math.hypot(_t.x,_t.z));}
   if(t.ship)for(const tt of t.mesh.userData.turrets){tt.lookAt(_gb.x,tt.getWorldPosition(_t2).y,_gb.z);tt.rotateY(Math.PI);}
   const dist=_ga.distanceTo(_gb),err=(28+dist*.016)*(radarUp?1:1.5)*(tgt.human?1:1.4);const burst=_gb.clone().add(new V(rs(err),rs(err),rs(err)));
   const flight=dist/700;setTimeout(()=>{if(G.app!=='play'&&G.app!=='menu')return;fx.flak(burst);sndAt('flak',burst,.7);for(const pl of G.planes){if(!pl.alive||pl.team===t.team&&pl.team>=0)continue;const d=pl.p.distanceTo(burst);if(d<30)damage(pl,['body','wingL','wingR','tail','engine'][Math.random()*5|0],26*(1-d/30),null,burst);}},flight*1000);
   if(t.ship&&tgt.p.distanceTo(_ga)<1400){for(let k=0;k<6;k++){const d=_t.subVectors(tgt.p,_ga).normalize().add(new V(rs(.02),rs(.02),rs(.02))).normalize().multiplyScalar(900);bullets.fire(TO[1],_ga,d,2,COL.turret,1.8);}}}
  if(t.kind==='sam'){t.cd-=dt;if(t.cd>0)continue;_ga.copy(t.p);_ga.y+=4;let tgt=null,bd=5200;for(const pl of G.planes){if(!pl.alive||pl.doomed||pl.team===t.team||pl.p.y<120)continue;const d=pl.p.distanceTo(_ga);if(d<bd&&(pl.human?1:Math.random()<.4)){bd=d;tgt=pl;}}
   if(!tgt){t.cd=1;continue;}t.cd=(radarUp?13:20)-G.opts.diff*2;const src={team:t.team,p:_ga.clone(),v:null,q:new Qt(),name:'SAM SITE',mesh:null,alive:true};ord.launch(src,tgt,'sam');sndAt('msl',_ga,1.2);if(tgt.human)toast('SAM LAUNCH!',true);}}}

/* ================= simulation step ================= */
function collide(pl,dt){if(!pl.alive||pl.landed)return;const p=pl.p,ud=pl.mesh.userData,gh=ud.gearH||1.2;
 // carrier deck
 if(carrier.target&&p.y<W.DECK_Y+12&&p.y>W.DECK_Y-6){const l=deckLocal(p);if(W.onDeck(l.x,l.z)){if(p.y<W.DECK_Y+gh){if(pl.s.float){crash(pl,false);if(pl.human)toast('FLOATS — LAND ON THE WATER',true);return;}touchDeck(pl,l);return;}}}
 // airfield runway
 if(p.y<W.AIRFIELD.y+gh+.4&&p.y>W.AIRFIELD.y-4){const r=W.onRunway(p.x,p.z);if(r){if(pl.s.float){crash(pl,false);if(pl.human)toast('FLOATS — LAND ON THE WATER',true);return;}touchField(pl);return;}}
 // seaplane on the water
 if(pl.s.float&&p.y<(ud.float||2.5)+.6&&W.hAt(p.x,p.z)<-1){touchWater(pl);return;}
 // solid world: sweep the path flown this step so a fast jet never passes through a hillside, a building, a ship hull or
 // the carrier island. It crashes and explodes at the first point of contact, on the surface.
 {const hit=sweepSolid(pl,dt);if(hit){p.copy(hit.p);if(pl.human&&hit.what)toast(hit.what,true);crash(pl,hit.water);return;}}
 if(p.y<1.2){crash(pl,true);return;}
 if(p.y<1500){const h=W.height(p.x,p.z);if(p.y<h+1.2){crash(pl,false);return;}}
 if(carrier.target){const l=deckLocal(p);if(Math.abs(l.x)<20&&Math.abs(l.z)<150&&p.y<W.DECK_Y-1){crash(pl,false);}}}
// ---- solid bodies for flight: local bounding boxes of buildings, ships and the carrier island, tested along the swept path
const _qi=new Qt(),_sa=new V(),_sb=new V(),_ss=new V(),_sl=new V(),_inv=new THREE.Matrix4(),_cm=new THREE.Matrix4();
function localBoxes(obj,pick){obj.updateMatrixWorld(true);_inv.copy(obj.matrixWorld).invert();const out=new THREE.Box3();let any=false;
 obj.traverse(o=>{if(!o.isMesh||!o.geometry)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();_cm.multiplyMatrices(_inv,o.matrixWorld);const b=o.geometry.boundingBox.clone().applyMatrix4(_cm);if(pick&&!pick(b))return;out.union(b);any=true;});return any?out:null;}
// carrier island + mast and the hull below the deck, in the carrier's local frame (from the Blender ship kit's measurements)
const islandBox=new THREE.Box3(new V(18,W.DECK_Y-.5,5),new V(26.8,W.DECK_Y+23.5,43)),mastBox=new THREE.Box3(new V(20,W.DECK_Y+21,14.5),new V(24.5,W.DECK_Y+37.5,19.5)),hullBox=new THREE.Box3(new V(-30,-9,-150),new V(28,W.DECK_Y-.5,150));
function carrierBoxes(){}
function solidAt(s,pl){// returns a label when point s is inside something solid
 for(const t of G.sites){if(t.dead||t.carrier)continue;const dx=s.x-t.p.x,dz=s.z-t.p.z,rr=(t.r||12)*3+40;if(dx*dx+dz*dz>rr*rr)continue;
  if(!t.lbox||t.vehicle&&!t.lboxV){t.lbox=localBoxes(t.mesh)||false;t.lboxV=true;}if(!t.lbox)continue;_sl.copy(s).sub(t.mesh.position).applyQuaternion(_qi.copy(t.mesh.quaternion).invert()).divide(t.mesh.scale);if(t.lbox.containsPoint(_sl))return t.ship?'HIT '+(t.label||'A SHIP'):'CRASHED INTO '+(t.label||'A BUILDING');}
 if(carrier.mesh.visible){const dx=s.x-carrier.p.x,dz=s.z-carrier.p.z;if(dx*dx+dz*dz<250*250){_sl.copy(s).sub(carrier.mesh.position).applyQuaternion(_qi.copy(carrier.mesh.quaternion).invert());
  if(islandBox.containsPoint(_sl)||mastBox.containsPoint(_sl))return 'HIT THE CARRIER ISLAND';if(hullBox.containsPoint(_sl))return 'HIT THE CARRIER HULL';}}
 return null;}
function sweepSolid(pl,dt){const ud=pl.mesh.userData;_sb.copy(pl.p);_sa.copy(pl.p).addScaledVector(pl.v,-dt);const len=_sa.distanceTo(_sb),n=Math.max(1,Math.ceil(len/1.5));
 const half=(pl.s.rad||9)*.48,clear=1.0;
 for(let i=1;i<=n;i++){_ss.lerpVectors(_sa,_sb,i/n);
  const h=W.height(_ss.x,_ss.z);if(h>0&&_ss.y<h+clear){const q=_ss.clone();q.y=h+.3;return{p:q,water:false,what:'CRASHED INTO THE GROUND'};}
  if(_ss.y<.8&&h<=0){const q=_ss.clone();q.y=.5;return{p:q,water:true,what:null};}
  if(_ss.y<400){const w=solidAt(_ss,pl);if(w){// back off to just outside the surface
    const q=_ss.clone();const step=_sb.clone().sub(_sa).divideScalar(n*4);for(let k=0;k<4&&solidAt(q,pl);k++)q.sub(step);return{p:q,water:false,what:w};}}}
 // wingtips: a banked jet low over a ridge catches a wing first
 if(_sb.y<h0(_sb)+half+4){const r=pl.right(new V());for(const sd of[-1,1]){const tip=_sb.clone().addScaledVector(r,sd*half);const th=W.height(tip.x,tip.z);if(th>0&&tip.y<th){return{p:_sb.clone(),water:false,what:'WINGTIP STRIKE'};}}}
 return null;}
const h0=v=>Math.max(0,W.height(v.x,v.z));
// landing attitude + speed check shared by the deck, the runway and the water
function landOK(pl,vmax,vsink){const up=pl.up(_u),f=pl.fwd(_f);const roll=Math.abs(Math.asin(cl(pl.right(_r).y,-1,1))),pitch=Math.asin(cl(f.y,-1,1));return pl.sp<vmax&&pl.v.y>-vsink&&roll<.45&&pitch>-.2&&pitch<.45&&up.y>.7&&!pl.doomed;}
function touchField(pl){const s=pl.s,ok=pl.gear&&landOK(pl,s.kind==='prop'?110:140,12);
 if(!ok){fx.explode(pl.p,1.2);crash(pl,false);if(pl.human)toast(pl.gear?'TOO FAST / TOO STEEP':'GEAR UP!',true);return;}
 const f=pl.fwd(_f);pl.landed={base:'field',yaw:Math.atan2(-f.x,-f.z),sp:pl.sp,t:0,done:false,go:false,trap:false};snd.play('land');if(pl.human){shake=.45;toast('TOUCHDOWN · HAVEN FIELD');resetRig(pl);}}
function touchWater(pl){const s=pl.s,ok=landOK(pl,s.stall*1.9,7);
 if(!ok){fx.splash(pl.p,1.4);crash(pl,true);if(pl.human)toast('TOO FAST FOR THE FLOATS',true);return;}
 const f=pl.fwd(_f);pl.landed={base:'water',yaw:Math.atan2(-f.x,-f.z),sp:pl.sp,t:0,done:false,go:false,trap:false,wake:0};fx.splash(pl.p,.8);sndAt('splash',pl.p,1);if(pl.human){shake=.35;toast('ON THE WATER');resetRig(pl);}}
// rolling out / taxiing / taking off from the runway or the sea
function groundRoll(pl,dt){const L=pl.landed,s=pl.s,ud=pl.mesh.userData,water=L.base==='water';L.t+=dt;
 if(pl.human&&(water||L.sp<25)){const ad=aimDir();const want=Math.atan2(-ad.x,-ad.z);let dy=want-L.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));L.yaw+=cl(dy,-1,1)*dt*(L.sp<40?.6:.25);}
 const fx_=-Math.sin(L.yaw),fz=-Math.cos(L.yaw);
 if(L.go){L.sp+=dt*s.thrust*Math.max(.3,pl.thr)*(pl.ab?s.wep:1)*airAt(0,s).pw*(water?.75:1);const vr=s.stall*1.22;
  if(L.sp>vr){pl.landed=null;pl.v.set(fx_,.13,fz).normalize().multiplyScalar(L.sp);pl.sp=L.sp;pl.p.y+=1.5;pl.w.set(0,0,0);pl.q.setFromEuler(new THREE.Euler(.13,L.yaw,0,'YXZ'));if(pl.human){toast('AIRBORNE');resetRig(pl);thrSet=Math.max(thrSet,.9);}return;}
  if(!water&&!onField(pl.p.x+fx_*L.sp*dt,pl.p.z+fz*L.sp*dt)){pl.landed=null;pl.v.set(fx_,.05,fz).multiplyScalar(L.sp);pl.sp=L.sp;pl.p.y+=1;if(pl.human)resetRig(pl);return;}}
 else{L.sp=Math.max(0,L.sp-dt*(water?7+L.sp*.06:16));if(!water&&!onField(pl.p.x+fx_*L.sp*dt,pl.p.z+fz*L.sp*dt))L.sp=0;}
 pl.p.x+=fx_*L.sp*dt;pl.p.z+=fz*L.sp*dt;const baseY=water?0:W.AIRFIELD.y;const bob=water?Math.sin(L.t*1.7)*.12:0;pl.p.y=baseY+(water?(ud.float||2.5)-.35:ud.gearH||1.2)+bob;
 const att=L.go?Math.min(.1,L.sp/(s.stall*1.2)*.12):L.sp<s.stall*.6?(ud.pitch0||0):.03;pl.q.setFromEuler(new THREE.Euler(att+(water?Math.sin(L.t*1.3)*.02:0),L.yaw,water?Math.sin(L.t*1.1)*.025:0,'YXZ'));
 pl.v.set(fx_*L.sp,0,fz*L.sp);pl.sp=L.sp;pl.g=1;pl.w.set(0,0,0);
 if(water&&L.sp>6&&pl.p.distanceToSquared(cam.position)<4e6){L.wake+=dt;if(L.wake>.08){L.wake=0;for(const sx of[-1.7,1.7]){const q=_w.set(sx,-(ud.float||2.5)+.2,2).applyQuaternion(pl.q).add(pl.p);fx.alpha.emit(q.x,.4,q.z,(Math.random()-.5)*3,1.5+Math.random()*2,(Math.random()-.5)*3,.95,.97,1,1,4,1.2,{g:6,drag:1.2,a:.6});}}}
 if(!L.done&&L.sp<1.5){L.stopT=(L.stopT||0)+dt;if(L.stopT>(water?1.2:.6)){L.done=true;resupply(pl,water?'water':'field');}}
 // downed pilots: taxi up to a raft on the water to pull them aboard
 if(water&&pl.human&&L.sp<6){for(const t of G.sites){if(!t.raft||t.dead||t.saved)continue;if(Math.hypot(t.p.x-pl.p.x,t.p.z-pl.p.z)<75){L.rescue=(L.rescue||0)+dt;if(L.rescue>2.2){L.rescue=0;t.saved=true;removeRaft(t);G.stats.rescued++;addScore(450,'PILOT RESCUED');snd.play('kill');}break;}}}
 if(L.done&&pl.ctrl.thr>.92&&!L.go){L.go=true;L.sp=Math.max(L.sp,2);if(pl.human)toast(water?'TAKE-OFF RUN':'ROLLING');}}
const onField=(x,z)=>Math.abs(W.hAt(x,z)-W.AIRFIELD.y)<1.5&&Math.hypot(x-W.AIRFIELD.x,z-W.AIRFIELD.z)<W.AIRFIELD.len*.6;
function resupply(pl,where){const L=pl.landed;pl.hp=pl.maxHp;pl.reset();applyHpMul(pl);pl.landed=L;if(Object.keys(pl.lost).length)rebuild(pl);pl.gear=true;restock(pl);
 if(pl.human){G.stats.landings++;const key='land_'+where;if(!G[key]){G[key]=true;addScore(where==='carrier'?300:where==='water'?220:200,where==='carrier'?'CARRIER LANDING BONUS':where==='water'?'WATER LANDING BONUS':'FIELD LANDING BONUS');}else toast('REARMED · REPAIRED');toast('FULL THROTTLE (W) TO TAKE OFF');}}
function restock(pl){if(pl.s.stores){refill(pl);return;}const ud=pl.mesh.userData;ud.msl.forEach((m,i)=>m.visible=i<pl.msl);ud.bombs.forEach((m,i)=>m.visible=i<pl.bombs);}
function touchDeck(pl,l){const rel=pl.v.clone().addScaledVector(carrier.dir,-carrier.speed),s=pl.s;const up=pl.up(_u),f=pl.fwd(_f);const roll=Math.abs(Math.asin(cl(pl.right(_r).y,-1,1))),pitch=Math.asin(cl(f.y,-1,1));
 const ok=pl.gear&&rel.length()<(s.kind==='prop'?95:120)&&pl.v.y>-11&&roll<.4&&pitch>-.2&&pitch<.4&&up.y>.7&&!pl.doomed;
 if(!ok){fx.explode(pl.p,1.2);crash(pl,false);if(pl.human)toast(pl.gear?'TOO FAST / TOO STEEP':'GEAR UP!',true);return;}
 const yaw=Math.atan2(-f.x,-f.z)-Math.atan2(-carrier.dir.x,-carrier.dir.z);pl.landed={base:'carrier',lx:l.x,lz:l.z,yaw,sp:rel.length(),trap:l.z>30&&l.z<140,t:0,done:false,cat:false};
 snd.play('land');shake=.6;if(pl.landed.trap){snd.play('trap');toast('TRAPPED · WIRE 3');}else toast('TOUCHDOWN');}
function deckRoll(pl,dt){const L=pl.landed;L.t+=dt;const yaw=Math.atan2(-carrier.dir.x,-carrier.dir.z)+L.yaw;const fwdL=new V(-Math.sin(L.yaw),0,-Math.cos(L.yaw));
 if(L.cat){L.sp+=dt*(pl.s.kind==='prop'?28:45);L.lx+=fwdL.x*L.sp*dt;L.lz+=fwdL.z*L.sp*dt;if(L.lz<-150||!W.onDeck(L.lx,L.lz)){const d=new V(-Math.sin(yaw),.08,-Math.cos(yaw)).normalize();pl.landed=null;pl.v.copy(d).multiplyScalar(L.sp).addScaledVector(carrier.dir,carrier.speed);pl.sp=pl.v.length();pl.p.y=W.DECK_Y+4;pl.w.set(0,0,0);toast('LAUNCH!');snd.play('msl');resetRig(pl);return;}}
 else{L.sp=Math.max(0,L.sp-dt*(L.trap?28:14));L.lx+=fwdL.x*L.sp*dt;L.lz+=fwdL.z*L.sp*dt;if(!W.onDeck(L.lx,L.lz)){pl.landed=null;pl.p.y=W.DECK_Y+1;return;}}
 const wp=deckWorld(new V(L.lx,W.DECK_Y+(pl.mesh.userData.gearH||1.2),L.lz));pl.p.copy(wp);pl.q.setFromEuler(new THREE.Euler(.03,yaw,0,'YXZ'));pl.v.copy(carrier.dir).multiplyScalar(carrier.speed).add(fwdL.clone().applyQuaternion(_yaw).multiplyScalar(L.sp));pl.sp=pl.v.length();pl.g=1;pl.w.set(0,0,0);
 if(!L.done&&L.sp<1.5){L.done=true;resupply(pl,'carrier');}
 if(L.done&&pl.ctrl.thr>.92&&!L.cat){L.cat=true;L.sp=2;toast('CATAPULT');}}
function rebuild(pl){const vis=pl.mesh.visible;scene.remove(pl.mesh);pl.mesh=buildModel(pl.type,pl.livery);pl.mesh.visible=vis;scene.add(pl.mesh);if(pl.s.stores)hangStores(pl,pl.load,false);if(pl.human&&camMode!=='chase')setCam(camMode);}
function sim(dt){G.time+=dt;world.time=G.time;updCarrier(dt);const P=G.app==='play'?readPad():null;if(P&&P.e.start)pause(true);mslCd-=dt;
 for(const pl of G.planes){if(!pl.alive){continue;}
  if(pl.doomed){pl.doomed+=dt;if(pl.bailT>0){pl.bailT-=dt;if(pl.bailT<=0)aiBail(pl);}const c=pl.ctrl;c.fire=c.flare=c.bomb=false;c.msl=null;c.mslPress=false;if(!pl.lost.wingL&&!pl.lost.wingR){c.pitch=Math.sin(pl.doomed*.7+pl.id)*.3-.25;c.roll=pl.id%2?.6:-.6;}c.thr=pl.lost.engine?0:.4;if(pl.doomed>(pl.s.kind==='wing'?25:9))destroy(pl,null,true);continue;}
  if(pl.human){if(G.app==='play'&&!G.result)playerInput(pl,dt,P);else{instruct(pl,aimDir(),pl.ctrl);pl.ctrl.fire=false;pl.ctrl.mslPress=false;}}
  else think(pl,world,dt);}
 for(const pl of G.planes){if(!pl.alive)continue;weapons(pl,dt);
  // auto gear near the carrier, slow and low
  if(pl.human){const slow=pl.sp<(pl.s.kind==='prop'?120:150);const near=slow&&(carrier.target&&pl.p.distanceTo(carrier.p)<3500&&pl.p.y<450||Math.hypot(pl.p.x-W.AIRFIELD.x,pl.p.z-W.AIRFIELD.z)<3500&&pl.p.y<W.AIRFIELD.y+450);pl.gear=!!pl.landed||(pl.gearManual!==undefined&&pl.gearManual)||near;}
  if(pl.landed){if(pl.landed.base==='carrier')deckRoll(pl,dt);else groundRoll(pl,dt);}else fly(pl,dt);
  if(pl.human&&pl.s.stores&&!pl.landed&&!pl.doomed)burnFuel(pl,dt);
  if(pl.fire>0){pl.fire-=dt;damage(pl,'body',dt*(pl.s.kind==='wing'?2:3.2),null,null,false);}
  collide(pl,dt);}
 bullets.update(dt,G.planes,G.sites,fx,onBullet,cam);ord.update(dt,world,onOrd);gunners(dt);
 if(G.player)takers[0].p.copy(G.player.p);supplies.update(dt,G.app==='play'?takers:[],(it)=>{G.stats.supplies++;addScore(25,it.kind==='ammo'?'REARMED':'PATCHED UP');snd.play('land');});
 // rafts: red smoke flares
 for(const t of G.sites)if(t.raft&&!t.dead){t.smokeT-=dt;if(t.smokeT<=0){t.smokeT=.15;fx.alpha.emit(t.p.x+rs(1),2,t.p.z+rs(1),rs(1)+2,5+rnd(3),rs(1),.85,.15,.1,3,26,7,{g:-.4,drag:.4,a:.7});}}
 // respawns (dogfight CPUs) + cleanup
 for(let i=G.planes.length-1;i>=0;i--){const pl=G.planes[i];if(pl.alive||pl.human)continue;if(pl.respawnT>0){pl.respawnT-=dt;if(pl.respawnT<=0)respawnCPU(pl);}else if(pl.respawnT<0){scene.remove(pl.mesh);G.planes.splice(i,1);}}}
function farSpot(minD=2500){const c=new V(1200,0,600);for(let k=0;k<20;k++){const a=rnd(6.28),r=1800+rnd(2400);const p=new V(c.x+Math.cos(a)*r,1200+rnd(1200),c.z+Math.sin(a)*r);if(G.planes.every(o=>!o.alive||o.p.distanceTo(p)>minD))return p;}return new V(c.x+rs(3000),1600,c.z+rs(3000));}
function respawnCPU(pl){pl.bailT=0;pl.reset();applyHpMul(pl);pl.ejected=false;pl.lastHit=null;pl.dmgBy.clear();rebuild(pl);refill(pl);pl.mesh.visible=true;const p=farSpot();pl.place(p,new V(1200-p.x,0,600-p.z),220);pl.ai.t=0;pl.ai.tgt=null;}
function respawnPlayer(){const pl=G.player;pl.reset();applyHpMul(pl);pl.ejected=false;pl.chute=null;pl.lastHit=null;pl.dmgBy.clear();rebuild(pl);refill(pl);pl.mesh.visible=true;
 if(G.ffa){const p=farSpot(2000);pl.place(p,new V(1200-p.x,0,600-p.z),pl.s.vmax*.75);}else{const p=carrier.p.clone().add(new V(0,900,0)).addScaledVector(carrier.dir,-1200);pl.place(p,carrier.dir,pl.s.vmax*.75);}
 thrSet=.85;resetRig(pl);playerDead=null;banner(G.ffa?'RESPAWN':'NEW AIRFRAME',G.ffa?'':`${G.lives} AIRFRAME${G.lives>1?'S':''} REMAINING`,1.6);}

/* ================= per-frame update ================= */
function frame(dt){const playing=G.app==='play'||G.app==='brief'||G.app==='menu';
 if(G.app==='play'||G.app==='menu'){
  const sdt=dt*slowmo;G.acc=(G.acc||0)+sdt;let n=0;while(G.acc>=DT&&n<6){sim(DT);G.acc-=DT;n++;}if(n>=6)G.acc=0;
  if(G.app==='play'){flow(dt);}else{menuDirector(dt);}}
 // mouse aim
 if(G.app==='play'&&G.player){const sens=.0021*(opts.sens||1);if(keys.KeyC){look.yaw-=mouse.dx*sens*1.4;look.pitch=cl(look.pitch-mouse.dy*sens*1.4,-1.2,1.2);}else if(opts.ctrl==='stick'&&!padMode){stick.x=cl(stick.x+mouse.dx*sens*1.5,-1,1);stick.y=cl(stick.y+mouse.dy*sens*1.5,-1,1);const k=Math.exp(-dt*2.4);stick.x*=k;stick.y*=k;look.yaw*=Math.exp(-dt*6);look.pitch*=Math.exp(-dt*6);if(G.player.alive)rigQ.slerp(G.player.q,Math.min(1,dt*5));}else{if(!padMode)rotateRig(mouse.dx*sens,mouse.dy*sens);look.yaw*=Math.exp(-dt*6);look.pitch*=Math.exp(-dt*6);}
  if(padMode&&G.player.alive){const f=G.player.fwd(_f);_m.lookAt(new V(),f,Math.abs(f.y)<.92?UPW:_u.set(0,1,0).applyQuaternion(rigQ));_qa.setFromRotationMatrix(_m);rigQ.slerp(_qa,Math.min(1,dt*5));}}
 mouse.dx=mouse.dy=0;I.flush();
 visuals(dt);camera(dt);hudUpdate(dt);updateGlare(dt);}
function flow(dt){const M=G.mission,pl=G.player;
 if(!G.result){G.clock-=dt;if(G.clock<=0){G.clock=0;const r=M.clockEnd(G);G.failWhy='time';endSortie(r);}else{const r=M.tick(G,dt);if(r){G.failWhy=r==='lose'?'obj':'';endSortie(r);}}}
 if(G.result){G.endT+=dt;slowmo=G.endT<2.2?.35:1;if(G.endT>3.6){slowmo=1;showOver();return;}}
 // player death + respawn
 if(playerDead){playerDead.t+=dt;if(playerDead.t>4&&!G.result){if(G.ffa||G.lives>1){if(!G.ffa)G.lives--;respawnPlayer();}else{G.lives=0;G.failWhy='lives';endSortie('lose');}}}
 else if(pl&&!pl.alive&&!playerDead){playerDead={t:0,pos:pl.p.clone(),chute:pl.chute};}
 else if(pl&&pl.doomed&&!playerDead&&pl.doomed>(pl.ejected?3.5:6)){destroy(pl,null,true);}
 // combat area
 if(pl&&pl.alive&&!pl.doomed){const out=Math.abs(pl.p.x)>W.WORLD||Math.abs(pl.p.z)>W.WORLD||pl.p.y>9500;bounds=out?bounds+dt:Math.max(0,bounds-dt*2);if(bounds>10){bounds=0;doom(pl,null);destroy(pl,null,true);toast('LEFT THE COMBAT AREA',true);}}}
// menu: cinematic cameras on the CPU dogfight
function menuDirector(dt){menuSwitch-=dt;if(!menuFocus||!menuFocus.alive||menuSwitch<=0){const al=G.planes.filter(p=>p.alive&&!p.doomed);menuFocus=al[(Math.random()*al.length)|0]||null;menuSwitch=8+rnd(4);menuCamT=0;}}

/* ================= visuals ================= */
const _pv=new V(),_iq=new Qt(),_w=new V();
function planeVis(pl,dt){const m=pl.mesh,ud=m.userData;if(!pl.alive){return;}m.position.copy(pl.p);m.quaternion.copy(pl.q);const near=pl.p.distanceToSquared(cam.position);
 for(const pr of ud.props){const on=!pl.lost.engine;const rpm=on?(18+pl.thr*40):Math.max(0,(pr.rpm||0)-dt*20);pr.rpm=rpm;pr.bl.rotation.z+=rpm*dt;pr.disc.visible=rpm>25;pr.bl.visible=rpm<45||near<900;}
 ud.flames.forEach((f,i)=>{if(!f.visible&&pl.s.kind==='wing')return;const on=pl.engineFactor()>0;const k=on?Math.pow(pl.thr,1.4):0;f.material.uniforms.uP.value=k;f.material.uniforms.uAB.value=pl.ab?1:0;f.material.uniforms.uT.value=G.time;f.scale.set(1,1,(.35+k*.65)*(pl.ab?1.7:1)*(.92+rnd(.16)));const g=ud.glows[i];if(g)g.material.opacity=on?.25+k*.5+(pl.ab?.4:0):0;});
 if(ud.gear)ud.gear.visible=!!pl.gear;if(ud.strobe)ud.strobe.visible=(G.time*1.1+pl.id*.37)%1<.06;
 if(ud.blender&&near<4e6){const lt=pl.human?(hudTarget&&hudTarget.alive?hudTarget.p:null):pl.ai&&pl.ai.tgt&&pl.ai.tgt.alive&&!pl.ai.tgt.kind?pl.ai.tgt.p:null;animateBlender(pl,dt,lt);}
 // condensation: vapour sheets over the wings in hard pulls, a shock collar near the speed limit
 if(near<1.2e6&&!pl.doomed&&pl.alive&&!pl.landed){const gk=Math.abs(pl.g);if(gk>5.2&&pl.sp>110){const n=gk>7?3:1;for(let i=0;i<n;i++){const t=Math.random(),side=Math.random()<.5?0:1,tip=ud.tips[side];_w.set(tip.x*(.2+t*.75),tip.y+.35,tip.z+(Math.random()-.3)*1.6).applyQuaternion(pl.q).add(pl.p);
    fx.alpha.emit(_w.x,_w.y,_w.z,pl.v.x*.92,pl.v.y*.92,pl.v.z*.92,.97,.98,1,.6+gk*.08,1.8+gk*.15,.22+Math.random()*.15,{drag:3,a:.35+Math.min(.35,(gk-5)*.08)});}}
  if(pl.sp>pl.s.vne*.92&&pl.s.kind.startsWith('jet')){for(let i=0;i<2;i++){const a=Math.random()*6.28;_w.set(Math.cos(a)*pl.s.rad*.25,Math.sin(a)*pl.s.rad*.25,pl.s.rad*.05).applyQuaternion(pl.q).add(pl.p);fx.alpha.emit(_w.x,_w.y,_w.z,pl.v.x*.95,pl.v.y*.95,pl.v.z*.95,.97,.98,1,1.5,3,.18,{drag:4,a:.4});}}}
 // trails: wingtip vortices when pulling G, engine contrails up high, missile-like smoke when damaged
 const far=near>36e6;if(!pl.trails&&!far){pl.trails=[fx.ribbon(40,.3,new THREE.Color(1,1,1),.38,1.4),fx.ribbon(40,.3,new THREE.Color(1,1,1),.38,1.4),fx.ribbon(70,1.1,new THREE.Color(1,1,1),.38,12)];}
 if(pl.trails){const vort=Math.abs(pl.g)>4.2&&pl.sp>90&&!pl.doomed;for(let i=0;i<2;i++){_w.copy(ud.tips[i]).applyQuaternion(pl.q).add(pl.p);pl.trails[i].push(_w,vort&&!pl.lost[i?'wingR':'wingL'],dt,2.5);}
  const ce=ud.engines[0]?_w.copy(ud.engines[0]).applyQuaternion(pl.q).add(pl.p):pl.p;pl.trails[2].push(ce,pl.p.y>4000,dt,6);}
 // damage smoke + fire
 if(near<64e6){pl.smokeAcc+=dt;const hpk=pl.hp/pl.maxHp;const rate=pl.doomed?.012:pl.fire>0?.02:hpk<.3?.03:hpk<.6?.06:0;
  if(rate){while(pl.smokeAcc>rate){pl.smokeAcc-=rate;const e=ud.engines[(Math.random()*ud.engines.length)|0];const ep=e?_w.copy(e).applyQuaternion(pl.q).add(pl.p):pl.p;fx.smokePuff(ep,pl.v,pl.fire>0||pl.doomed?.9:hpk<.3?.6:.25,pl.s.rad>15?2:1);if(pl.fire>0||pl.doomed)fx.firePuff(ep,pl.v);}}else pl.smokeAcc=0;
  if(pl.s.kind==='wing')for(const [k,v] of Object.entries(pl.lost))if(k.startsWith('eng')&&v&&Math.random()<.5){const pod=ud.pods[+k.slice(3)];pod.getWorldPosition(_w);fx.smokePuff(_w,pl.v,.9,2.5);fx.firePuff(_w,pl.v);}}}
function visuals(dt){for(const pl of G.planes)planeVis(pl,dt);fx.update(dt,cam);if(clouds)clouds.update(cam);ocean.update(cam);sky.position.copy(cam.position);W.SKYU.uTime.value=performance.now()/1000%10000;
 carrierMesh.userData.radar.rotation.y+=dt*1.4;carrierMesh.userData.radar2.rotation.y-=dt*.9;for(const s of G.sites)if(s.ship&&!s.dead&&s.mesh.userData.radar)s.mesh.userData.radar.rotation.y+=dt*2.2;
 const ships=[carrier.target?{p:carrier.p,d:carrier.dir,L:300}:null,...G.sites.filter(s=>s.ship&&!s.dead).map(s=>({p:s.p,d:s.dir,L:s.mesh.userData.L||120}))].filter(Boolean);ocean.U.uShips.value.forEach((v,i)=>{const s=ships[i];if(s){v.set(s.p.x,s.p.z,s.d.x,s.d.z);ocean.U.uShipL.value[i]=s.L;}else ocean.U.uShipL.value[i]=0;});
 const fc=G.player&&G.player.alive?G.player.p:cam.position;const sd=W.SKYU.uSun.value;sun.position.copy(fc).addScaledVector(sd,800);sun.target.position.copy(fc);}

/* ================= camera ================= */
let camShakeV=new V(),fovNow=62;
function camera(dt){const pl=G.player;let fov=62;
 if(G.app==='menu'||G.app==='brief'&&!pl){const f=menuFocus||G.planes[0];menuCamT+=dt;if(f){const fw=f.fwd(_f),side=_r.set(-fw.z,0,fw.x).normalize();const ph=menuCamT*.12;const off=_t.copy(side).multiplyScalar(Math.cos(ph)*38).addScaledVector(fw,-30+Math.sin(ph)*44).add(_u.set(0,9+Math.sin(ph*.7)*5,0));
   const want=_t2.copy(f.p).add(off);if(menuCamT<.05)cam.position.copy(want);else cam.position.lerp(want,1-Math.exp(-dt*3));cam.lookAt(f.p);}fov=48;}
 else if(G.app==='brief'&&pl){menuCamT+=dt;const fw=pl.fwd(_f),side=_r.set(-fw.z,0,fw.x).normalize();const a=menuCamT*.18;const off=_t.copy(side).multiplyScalar(Math.cos(a)*24).addScaledVector(fw,Math.sin(a)*30+6).add(_u.set(0,6,0));cam.position.copy(pl.p).add(off);cam.lookAt(pl.p);fov=42;}
 else if(pl){if(playerDead||!pl.alive||pl.ejected&&pl.chute){const tgt=pl.chute?pl.chute.g.position:playerDead?playerDead.pos:pl.p;const a=G.time*.25;const want=_t2.set(tgt.x+Math.cos(a)*60,tgt.y+25,tgt.z+Math.sin(a)*60);cam.position.lerp(want,1-Math.exp(-dt*2));cam.lookAt(tgt);fov=55;}
  else if(camMode==='cockpit'){const ud=pl.mesh.userData;cam.position.copy(ud.eye).applyQuaternion(pl.q).add(pl.p);cam.quaternion.copy(pl.q);if(look.yaw||look.pitch){_qa.setFromEuler(new THREE.Euler(look.pitch,look.yaw,0,'YXZ'));cam.quaternion.multiply(_qa);}fov=74;
   if(ud.pilot)ud.pilot.visible=ud.head.visible=false;if(cockpit)cockpit.update(dt,{pl,planes:G.planes,missiles:ord.missiles,hostile,lockTgt,lockT,armed:!pl.landed});}
  else if(camMode==='flyby'){if(!flyby||flyby.t>7||flyby.p.distanceTo(pl.p)>1500||pl.landed&&flyby.t>4){const vd=pl.v.lengthSq()>1?_f.copy(pl.v).normalize():pl.fwd(_f);const side=_r.set(-vd.z,0,vd.x).normalize();
    flyby={p:pl.p.clone().addScaledVector(vd,pl.landed?60:Math.min(900,pl.sp*2.8+40)).addScaledVector(side,(Math.random()<.5?-1:1)*(14+pl.s.rad*2.2)).add(_u.set(0,rs(10)-3,0)),t:0};const gh=Math.max(W.hAt(flyby.p.x,flyby.p.z),0)+4;if(flyby.p.y<gh)flyby.p.y=gh;}
   flyby.t+=dt;cam.position.copy(flyby.p);cam.lookAt(pl.p);const dd=Math.max(1,cam.position.distanceTo(pl.p));fov=cl(2*Math.atan(pl.s.rad*2.4/dd)*57.3,6,55);}
  else{const dist=pl.s.rad*2.3+9,hgt=pl.s.rad*.45+2.6;const q=_qb.copy(rigQ);if(look.yaw||look.pitch){_qa.setFromEuler(new THREE.Euler(look.pitch,look.yaw,0,'YXZ'));q.multiply(_qa);}
   const back=_t.set(0,0,-1).applyQuaternion(q),up=_u.set(0,1,0).applyQuaternion(q);cam.position.copy(pl.p).addScaledVector(back,-dist).addScaledVector(up,hgt);cam.quaternion.copy(q);
   // keep above water / terrain
   const gh=Math.max(W.hAt(cam.position.x,cam.position.z),0)+3;if(cam.position.y<gh)cam.position.y=gh;fov=62+cl((pl.sp-150)/250,0,1)*8+(pl.ab?3:0);}
  shake=Math.max(0,shake-dt*2.2)+(pl.alive&&!pl.doomed?(pl.over?.15:0)+(pl.stall>.4?.08:0)+(pl.ab?.04:0):0)*dt*4;}
 fovNow+=(fov-fovNow)*Math.min(1,dt*3);cam.fov=fovNow;cam.near=camMode==='cockpit'&&G.app==='play'?.25:1;cam.updateProjectionMatrix();
 if(shake>0.001){const s=shake*shake*.6;cam.position.x+=rs(s);cam.position.y+=rs(s);cam.position.z+=rs(s);_qa.setFromEuler(new THREE.Euler(rs(s*.01),rs(s*.01),rs(s*.01)));cam.quaternion.multiply(_qa);}}

/* ================= sun glare: bloom disc, streak and lens ghosts when the sun is in view and not behind cloud or terrain ================= */
const glareEl=$('glare'),glB=glareEl.querySelector('b'),glU=glareEl.querySelector('u'),glI=[...glareEl.querySelectorAll('i')];let glareK=0;
function updateGlare(dt){const sd=W.SKYU.uSun.value;let k=0,sx=0,sy=0;
 if(sd.y>-.02){_t.copy(cam.position).addScaledVector(sd,5000);const v=_t2.copy(_t).project(cam);const ahead=_f.set(0,0,-1).applyQuaternion(cam.quaternion).dot(sd);
  if(ahead>0&&Math.abs(v.x)<1.3&&Math.abs(v.y)<1.3){sx=(v.x*.5+.5)*innerWidth;sy=(-v.y*.5+.5)*innerHeight;let vis=1;
   if(clouds)for(const d of[150,500,1100,2000,3200])vis*=1-Math.min(1,clouds.density(_t.copy(cam.position).addScaledVector(sd,d))*1.6);
   for(const d of[200,600,1400,2600]){_t.copy(cam.position).addScaledVector(sd,d);if(_t.y<W.hAt(_t.x,_t.z))vis=0;}
   k=vis*Math.pow(ahead,3)*Math.min(1,(sd.y+.02)*12)*(1-Math.max(0,Math.max(Math.abs(v.x),Math.abs(v.y))-1)/.3);}}
 glareK+=(k-glareK)*Math.min(1,dt*6);if(glareK<.01){if(glareEl.style.display!=='none')glareEl.style.display='none';return;}glareEl.style.display='block';
 glB.style.transform=`translate(${sx}px,${sy}px) scale(${.7+glareK*.5})`;glB.style.opacity=glareK;glU.style.opacity=glareK*glareK*.08;
 const cx=innerWidth/2,cy=innerHeight/2;[.55,-.25,-.6,-1.1].forEach((t,i)=>{const e=glI[i];e.style.transform=`translate(${cx+(sx-cx)*t}px,${cy+(sy-cy)*t}px)`;e.style.opacity=glareK*.9;});}

/* ================= HUD ================= */
const ovc={};function ov(id,v){v=Math.round(v*50)/50;if(ovc[id]===v)return;ovc[id]=v;const e=$(id);e.style.display=v>0?'block':'none';e.style.opacity=v;}
const hc={};function setTxt(id,v){if(hc[id]!==v){hc[id]=v;$(id).textContent=v;}}
const fmt=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0');};
function feed(t,cls=''){const d=line($('feed'),'',5000,6);d.textContent=t;d.className=cls;}
let banT=0;function banner(t,s,dur=2.4,col){$('bt').textContent=t;$('bt').style.color=col||'';$('bs').textContent=s||'';$('bs').hidden=!s;$('banner').classList.add('on');banT=dur;if(G.app==='play')snd.play('banner');}
function toast(t,bad){const d=line($('toasts'),'',1800,4,false);d.textContent=t;if(bad)d.className='bad';}
function sndAt(k,p,a=1){const d=p.distanceTo(cam.position);if(d<6000)snd.play(k,a*Math.min(1,500/(d+150)));}
const SEEK=.21;
function hudUpdate(dt){if(banT>0){banT-=dt;if(banT<=0)$('banner').classList.remove('on');}
 const pl=G.player,playing=G.app==='play'&&pl;
 if(!playing){hud.draw({hidden:true});ov('gfx',0);ov('dmg',0);ov('cloudfx',clouds?Math.min(.85,clouds.density(cam.position)*1.6):0);return;}
 const alive=pl.alive&&!pl.doomed,f=pl.fwd(new V());
 // missile seeker: candidate closest to the nose
 const Ws=pl.s.stores&&pl.wsel?WPN[pl.wsel]:null,cone=Ws&&Ws.cone?Ws.cone:SEEK;let cand=null,ca=cone;
 if(pl.s.stores){if(alive&&Ws&&Ws.cone&&countOf(pl,pl.wsel)>0){
   if(Ws.cls==='air'){for(const o of G.planes){if(!hostile(pl,o)||o.doomed)continue;const d=o.p.distanceTo(pl.p);if(d>Ws.range||d<180)continue;const a=f.angleTo(_t.subVectors(o.p,pl.p));if(a<ca&&!(Ws.kind==='ir'&&clouds&&clouds.density(o.p)>.45)){ca=a;cand=o;}}}
   else for(const t of G.sites){if(t.dead||t.team===pl.team||t.carrier||t.raft)continue;if(Ws.cls==='ship'&&!t.ship)continue;const d=t.p.distanceTo(pl.p);if(d>Ws.range||d<220)continue;const a=f.angleTo(_t.subVectors(t.p,pl.p));if(a<ca){ca=a;cand=t;}}}
  if(cand&&cand===lockTgt)lockT=Math.min(1,lockT+dt/(Ws.lockT||1));else{lockTgt=cand;lockT=0;}}
 else{if(alive&&pl.msl>0){for(const o of G.planes){if(!hostile(pl,o)||o.doomed)continue;const d=o.p.distanceTo(pl.p);if(d>4200||d<200)continue;const a=f.angleTo(_t.subVectors(o.p,pl.p));if(a<ca&&!(clouds&&clouds.density(o.p)>.45)){ca=a;cand=o;}}
  if(pl.s.agm)for(const t of G.sites){if(t.dead||t.team===pl.team||t.carrier)continue;const d=t.p.distanceTo(pl.p);if(d>5500||d<250)continue;const a=f.angleTo(_t.subVectors(t.p,pl.p));if(a<ca){ca=a;cand=t;}}}
 if(cand&&cand===lockTgt)lockT=Math.min(1,lockT+dt/1.05);else{lockTgt=cand;lockT=cand?.0:0;}}
 // gun target + lead pipper
 let gt=null,ga=.45;for(const o of G.planes){if(!hostile(pl,o)||o.doomed)continue;const d=o.p.distanceTo(pl.p);if(d>1600)continue;const a=f.angleTo(_t.subVectors(o.p,pl.p));if(a<ga){ga=a;gt=o;}}if(!gt&&lockTgt&&!lockTgt.kind)gt=lockTgt;hudTarget=gt;
 let lead=null,leadIn=false;if(gt&&pl.s.gun){lead=leadPoint(pl,gt,pl.s.gun.spd,new V());const ld=_t.subVectors(lead,pl.p).normalize();leadIn=f.angleTo(ld)<Math.atan2(gt.s.rad*.7,gt.p.distanceTo(pl.p))+.008;}
 // bombs: CCIP when nose low
 ccipT-=dt;let ccipLabel='BOMB';if(pl.s.stores){const w=pl.wsel;if(alive&&(w==='iron'||w==='hammer'&&!(lockT>=1&&lockTgt&&lockTgt.kind))&&pl.p.y<4000&&(f.y<-.12||pl.p.y-Math.max(0,W.hAt(pl.p.x,pl.p.z))<1500)){if(ccipT<=0){ccipT=.08;const r=bombImpact(pl.p,pl.v);ccip=r?r.p:null;}}else if(alive&&w==='storm'){ccipLabel='RKT';if(ccipT<=0){ccipT=.06;const r=rocketImpact(pl);ccip=r&&r.t<4?r.p:null;}}else ccip=null;}
 else if(pl.bombs>0&&alive&&pl.p.y<3000&&(f.y<-.22||f.y<-.06&&pl.p.y-Math.max(0,W.hAt(pl.p.x,pl.p.z))<1300)){if(ccipT<=0){ccipT=.08;const r=bombImpact(pl.p,pl.v);ccip=r?r.p:null;}}else ccip=null;
 const incoming=ord.missiles.filter(m=>m.target===pl&&m.seek);const nearM=incoming.reduce((a,m)=>Math.min(a,m.p.distanceTo(pl.p)),1e9);
 // terrain warning
 let pullUp=false;if(alive&&!pl.landed&&pl.v.y<-5){const t=Math.min(4,(pl.p.y)/Math.max(1,-pl.v.y));const q=_t2.copy(pl.p).addScaledVector(pl.v,Math.min(3.5,t));if(q.y<Math.max(0,W.hAt(q.x,q.z))+20)pullUp=true;}
 // landing guide
 let landing=null;const lmsg=(ok,vm)=>pl.landed?(pl.landed.done?(pl.landed.go?'ROLLING':'W = TAKE OFF'):'BRAKING'):!pl.gear&&!pl.s.float?'SLOW BELOW '+((pl.s.kind==='prop'?120:150)*3.6|0)+' KM/H':ok?'GEAR DOWN · GOOD SPEED':'SLOW BELOW '+(vm*3.6|0)+' KM/H';
 if(alive||pl.landed){if(pl.s.float){if(pl.p.y<500&&W.hAt(pl.p.x,pl.p.z)<-5){const vm=pl.s.stall*1.9,ok=pl.sp<vm;landing={p:_t2.copy(pl.p).addScaledVector(pl.fwd(_f).setY(0).normalize(),260).setY(1).clone(),ok,msg:pl.landed?lmsg(ok,vm):ok?'WATER LANDING OK':'TOO FAST FOR WATER'};}}
  else if(carrier.target&&pl.p.distanceTo(carrier.p)<4000&&pl.p.y<600){const vm=pl.s.kind==='prop'?95:118,ok=pl.gear&&pl.sp<vm;landing={p:deckWorld(new V(-6.5,W.DECK_Y+2,80)),ok,msg:lmsg(ok,vm)};}
  else if(Math.hypot(pl.p.x-W.AIRFIELD.x,pl.p.z-W.AIRFIELD.z)<4500&&pl.p.y<W.AIRFIELD.y+700){const vm=pl.s.kind==='prop'?110:140,ok=pl.gear&&pl.sp<vm;const f=pl.fwd(_f),dd=f.x*W.AIRFIELD.dx+f.z*W.AIRFIELD.dz>0?1:-1;landing={p:new V(W.AIRFIELD.x-W.AIRFIELD.dx*dd*600,W.AIRFIELD.y+2,W.AIRFIELD.z-W.AIRFIELD.dz*dd*600),ok,msg:lmsg(ok,vm),label:'HAVEN FIELD'};}}
 const aimPt=_t2.copy(pl.p).addScaledVector(aimDir(),1500).clone();
 let clipY=0;if(camMode==='cockpit'&&cockpit&&cockpit.g.parent){const e=cockpit.edge.getWorldPosition(new V()).project(cam);clipY=Math.max(innerHeight*.45,(1-e.y)/2*innerHeight);}
 hud.draw({clipY,cam,pl,dt,time:G.time,planes:G.planes,sites:G.sites.filter(s=>!s.carrier||G.mission&&!G.ffa),hostile,target:gt,lead,leadIn,seeker:alive&&(pl.s.stores?Ws&&Ws.cone&&countOf(pl,pl.wsel)>0:pl.msl>0)?{center:pl.p.clone().addScaledVector(f,1000),r:Math.tan(cone)/Math.tan(cam.fov*Math.PI/360)*innerHeight/2}:null,ccipLabel,sim:camMode==='cockpit',lockTgt,lockT,
  ccip,incoming,landing,gunPt:pl.p.clone().addScaledVector(f,700),aimPt:(camMode==='chase'||!padMode)&&opts.ctrl!=='stick'?aimPt:null,wsel:pl.s.stores&&pl.wsel?WPN[pl.wsel].short+' '+countOf(pl,pl.wsel):null,missiles:ord.missiles,carrier:carrier.target&&!G.ffa?carrier:null,pullUp,radarRange:6000,
  supplies:supplies.active(),field:W.AIRFIELD,order:world.order});
 // warnings
 let warn='',wl=0;if(alive){if(incoming.length){warn='MISSILE';wl=nearM<1500?2:1;}else if(pullUp){warn='PULL UP';wl=1;}else if(pl.spin>.3){warn='SPIN · CENTRE STICK, NOSE DOWN';wl=2;}else if(pl.stall>.35){warn='STALL';wl=1;}else if(pl.over){warn='OVERSPEED';}else if(bounds>0){warn='RETURN TO COMBAT AREA '+Math.ceil(10-bounds);wl=1;}else if(pl.fire>0){warn='FIRE';}else if(pl.s.stores&&pl.fuel<=0){warn='FLAMEOUT · GLIDE TO A RUNWAY';wl=2;}else if(pl.s.stores&&pl.fuel<.15){warn='BINGO FUEL · RTB';wl=1;}else if(pl.overheat){warn='GUNS OVERHEATED';}}
 else if(playerDead||pl.doomed){warn=pl.ejected?'EJECTED':'AIRFRAME LOST';if(!G.result)warn+=G.ffa||G.lives>1?' · RESPAWN '+Math.max(0,Math.ceil(4-(playerDead?playerDead.t:0))):' · NO AIRFRAMES LEFT';}
 setTxt('warn',warn);$('warn').className=wl===2?'hot':wl?'on':warn?'soft':'';
 snd.engine({on:alive||pl.landed,kind:pl.s.kind==='prop'?'prop':'jet',speed:pl.sp,thr:pl.thr,boost:pl.ab,g:pl.g,shake:shake,lock:alive&&lockTgt?(lockT>=1?2:1):0,warn:wl});
 // weapons + status panel
 const s=pl.s;setTxt('w-gun',s.gun?pl.ammo:'—');$('w-heat').style.width=(pl.heat*100).toFixed(0)+'%';$('w-heat').className=pl.overheat?'hot':'';if(s.stores){setTxt('w-sel-l',Ws?Ws.short:'—');setTxt('w-msl',Ws?countOf(pl,pl.wsel):0);setTxt('w-bmb',Math.round(pl.fuel/pl.fuelMax*100)+'%');$('w-bmb-row').className=pl.fuel<.15?'low':'';
  const lst=weaponsOf(pl).map(w=>`<span class="${w===pl.wsel?'on':''}">${WPN[w].short} ${countOf(pl,w)}</span>`).join('')+(pl.ecm?'<span class="pod">ECM</span>':'');if(hc.wl!==lst){hc.wl=lst;$('w-list').innerHTML=lst;}}
 else{setTxt('w-msl',pl.msl+(s.agm?' · AGM':''));setTxt('w-bmb',pl.bombs);}setTxt('w-flr',pl.flares);
 $('w-msl-row').className=lockT>=1?'lock':lockTgt?'seek':'';setTxt('w-plane',s.name);
 for(const k of['body','engine','wingL','wingR','tail']){const pr=pl.parts[k],mx=pl.s.hp*({body:.9,engine:.55,wingL:.5,wingR:.5,tail:.45}[k])*(pl.hpMul||1);const r=pl.lost[k]?-1:cl(pr.hp/mx,0,1);const el=$('d-'+k);const c=r<0?'#000':r>.66?'rgba(255,255,255,.75)':r>.33?'#ffd166':'#ff3b30';if(el.dataset.c!==c){el.dataset.c=c;el.setAttribute('fill',c);}}
 setTxt('hp',Math.max(0,Math.round(pl.hp/pl.maxHp*100))+'%');
 setTxt('clock',fmt(G.clock));$('clock').className=G.clock<=30?'low':'';setTxt('score',G.score);setTxt('kills',G.ffa?`${pl.kills} K · ${pl.deaths} D`:`${G.stats.kills} AIR · ${G.stats.ground} GND`);
 setTxt('lives',G.ffa?'':'✈'.repeat(Math.max(0,G.lives))+(G.lives?'':'—'));$('gear').hidden=!pl.gear||!!pl.s.float;
 // fullscreen overlays: G-vignette / redout, damage flash, cloud
 const bo=pl.blackout,red=pl.gs<-2.5;ov('gfx',cl(bo*1.1+(alive&&pl.gs>7?(pl.gs-7)*.08:0),0,1));$('gfx').className=red?'red':'';dmgFlash=Math.max(0,dmgFlash-dt*1.8);ov('dmg',dmgFlash);
 ov('cloudfx',clouds?Math.min(.85,clouds.density(cam.position)*1.6):0);
 if(G.ffa&&keys.Tab){$('board').hidden=false;$('board').innerHTML='<tr><th>PILOT</th><th>K</th><th>D</th></tr>'+G.board().map(p=>`<tr class="${p.human?'me':''}"><td>${p.name}</td><td>${p.kills}</td><td>${p.deaths}</td></tr>`).join('');}else $('board').hidden=true;}

/* ================= rendering ================= */
function render(){const w=innerWidth,h=innerHeight;if(R.domElement.width!==Math.floor(w*R.getPixelRatio())||R.domElement.height!==Math.floor(h*R.getPixelRatio())){R.setSize(w,h,false);post=null;}
 cam.aspect=w/h;cam.updateProjectionMatrix();fx.add.U.uScale.value=fx.alpha.U.uScale.value=h*R.getPixelRatio()/(2*Math.tan(cam.fov*Math.PI/360));
 if(!post){post=cinematic(R,scene,cam,{exposure,bloom:.45,bloomThreshold:.93,bloomRadius:.55,vignette:.28,saturation:1.2,grain:.018,ao:false,quality:gfx});post.setSize(w,h);}
 R.toneMappingExposure=exposure;post.render();}
addEventListener('resize',()=>{post=null;});

/* ================= hangar: loadout per pylon pair, presets, weight and fuel ================= */
function renderHangar(){const pl=G.player,el=$('hangar');if(!pl||!pl.s.stores){el.hidden=true;return;}el.hidden=false;const type=pl.type,load=pl.load;
 $('hg-planes').innerHTML=PLAYABLE.map(id=>`<button data-id="${id}" class="${id===type?'on':''}">${AC[id].name}</button>`).join('');
 $('hg-planes').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.id===opts.plane)return;opts.plane=b.dataset.id;saveOpts();snd.play('ui');brief();});
 const pre=PRESETS[type],cur=Object.keys(pre).find(k=>pre[k].join()===load.join());
 $('hg-presets').innerHTML=Object.keys(pre).map(k=>`<button data-k="${k}" class="${k===cur?'on':''}">${k}</button>`).join('');
 $('hg-presets').querySelectorAll('button').forEach(b=>b.onclick=()=>setLoad(pre[b.dataset.k].slice()));
 $('hg-st').innerHTML=STATIONS[type].map((st,i)=>`<div class="st"><label>${st.n}<small>×${st.idx.length}</small></label><div class="seg">${st.o.map(w=>`<button data-i="${i}" data-w="${w}" class="${load[i]===w?'on':''}" title="${w==='none'?'Empty':WPN[w].name+' — '+WPN[w].desc}">${w==='none'?'—':WPN[w].short}</button>`).join('')}</div></div>`).join('');
 $('hg-st').querySelectorAll('button').forEach(b=>b.onclick=()=>{const l=load.slice();l[+b.dataset.i]=b.dataset.w;setLoad(l);});
 const kg=Math.round(pl.loadKg||0),tot={};for(const t of pl.stores)if(WPN[t.w].per&&t.w!=='tank'&&t.w!=='ecm')tot[t.w]=(tot[t.w]||0)+t.n;
 $('hg-info').innerHTML=`<b>${Object.entries(tot).map(([w,n])=>n+' × '+WPN[w].name.replace(/ ×3$/,'')).join(' · ')||'GUN ONLY'}</b><br>STORES ${kg} KG · FUEL ${Math.round(pl.fuelMax*100)}%${pl.ecm?' · ECM POD':''} · THRUST ${Math.round(pl.s.thrust/pl.base.thrust*100)}% · ROLL ${Math.round(pl.s.roll/pl.base.roll*100)}%`;}
function setLoad(l){const pl=G.player;if(!pl)return;opts.loads[pl.type]=l;saveOpts();hangStores(pl,l,true);snd.play('ui');renderHangar();}

/* ================= menu UI ================= */
const unlocked=id=>{const u=AC[id].unlock;return!u||(prog.stars[MISSIONS[u-1].id]||0)>0;};
const ctrlSeg=()=>$('o-ctrl').querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.v===opts.ctrl);b.onclick=()=>{opts.ctrl=b.dataset.v;saveOpts();renderMenu();};});
const mUnlocked=i=>i===0||(prog.stars[MISSIONS[i-1].id]||0)>0;
function renderMenu(){if(!AC[opts.plane]||!PLAYABLE.includes(opts.plane))opts.plane='kestrel';ctrlSeg();if(!mUnlocked(opts.mi))opts.mi=0;
 $('o-mode').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===opts.mode));$('campaign').hidden=opts.mode!=='campaign';$('dogfight').hidden=opts.mode!=='ffa';
 $('missions').innerHTML=MISSIONS.map((m,i)=>{const st=prog.stars[m.id]||0,ok=mUnlocked(i);return`<button data-i="${i}" class="${i===opts.mi?'on':''} ${ok?'':'locked'}"><small>${String(i+1).padStart(2,'0')} · ${m.tag}</small><b>${m.name}</b><span>${ok?[0,1,2].map(k=>`<i class="${k<st?'on':''}">★</i>`).join(''):'LOCKED'}</span></button>`;}).join('');
 $('missions').querySelectorAll('button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(!mUnlocked(i)){snd.init();return;}opts.mi=i;const rec=MISSIONS[i].plane;if(unlocked(rec))opts.plane=rec;saveOpts();renderMenu();});
 const M=MISSIONS[opts.mi];$('m-brief').innerHTML=opts.mode==='campaign'?`<b>${M.name}</b> — ${M.brief} <em>Recommended: ${AC[M.plane].name}</em>`:DOGFIGHT.brief;
 $('planes').innerHTML=PLAYABLE.map(id=>{const a=AC[id],ok=unlocked(id);return`<button data-id="${id}" class="${id===opts.plane?'on':''} ${ok?'':'locked'}"><small>${a.role}</small><b>${a.name}</b>${Object.entries(a.stats).map(([k,v])=>`<div class="bar"><span>${k}</span><i style="--v:${v}"></i></div>`).join('')}<p>${ok?a.blurb:'CLEAR MISSION '+a.unlock+' TO UNLOCK'}</p></button>`;}).join('');
 $('planes').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(!unlocked(b.dataset.id))return;opts.plane=b.dataset.id;saveOpts();renderMenu();});
 const seg=(id,key,num=true)=>$(id).querySelectorAll('button').forEach(b=>{const v=num?+b.dataset.v:b.dataset.v;b.classList.toggle('on',opts[key]===v);b.onclick=()=>{opts[key]=v;saveOpts();renderMenu();};});
 seg('o-clock','clock');seg('o-diff','diff');seg('o-cpus','cpus');seg('o-mode','mode',false);seg('o-sens','sens');
 $('go').textContent=opts.mode==='campaign'?'FLY MISSION '+(opts.mi+1):'START DOGFIGHT';}
$('go').onclick=()=>{snd.init();snd.play('ui');brief();};$('launch').onclick=()=>launch();$('b-back').onclick=()=>toMenu();
$('resume').onclick=()=>pause(false);$('quit').onclick=()=>toMenu();$('again').onclick=()=>{brief();};$('o-menu').onclick=()=>toMenu();
$('o-next').onclick=()=>{opts.mi=Math.min(MISSIONS.length-1,opts.mi+1);const rec=MISSIONS[opts.mi].plane;if(unlocked(rec))opts.plane=rec;saveOpts();brief();};
postButton($('post'),ID,()=>{const a=lastAward||{};
 return[a.pts||0,`Game: Vantage\nPoints: ${a.pts||0}\nResult: ${a.won?'win':'loss'} · ${a.mission||''} · ${'★'.repeat(a.stars||0)}\nAir kills: ${a.kills||0}\nAircraft: ${a.plane||''} · Time limit ${fmt(a.clock||0)}`];});

/* ================= loop ================= */
attract();renderMenu();showPanel('menu');
let last=performance.now();function loop(now){const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;frame(dt);render();requestAnimationFrame(loop);}requestAnimationFrame(loop);

/* ================= test hooks ================= */
window.VANTAGE={ord,prog,camera:cam,get cockpit(){return cockpit;},setLoad,cycleWeapon,release:()=>G.player&&release(G.player),get wsel(){return G.player&&G.player.wsel;},weaponsOf:()=>G.player?weaponsOf(G.player):[],countOf:w=>G.player?countOf(G.player,w):0,setCam,get flyby(){return flyby;},get state(){return G.app;},G,opts,step:frame,render,start(o={}){start(o);},brief(o={}){Object.assign(opts,o);brief();},launch,toMenu,pause,
 get player(){return G.player;},get planes(){return G.planes;},get sites(){return G.sites;},carrier,get mission(){return G.mission;},get stats(){return G.stats;},get score(){return G.score;},get result(){return G.result;},
 setClock(s){G.clock=s;},get clock(){return G.clock;},keys,edge,setMouse(l,r){mouse.l=l;if(r&&!mouse.r)edge.Fire2=true;mouse.r=r;},aim(dx,dy){mouse.dx+=dx;mouse.dy+=dy;},setAim(dir){const f=dir.clone().normalize();_m.lookAt(new V(),f,UPW);rigQ.setFromRotationMatrix(_m);},
 killAll(team=1){for(const p of G.planes)if(p.alive&&(team===null||p.team===team||team===-1&&!p.human&&p.team===-1))destroy(p,G.player,true);},killSites(){for(const s of G.sites)if(!s.dead&&s.team===1)siteHit(s,9999,G.player);},
 killPlayer(){if(G.player&&G.player.alive){doom(G.player,null);destroy(G.player,null,true);}},win(){endSortie('win');},lose(){endSortie('lose');},
 unlockAll(){MISSIONS.forEach(m=>prog.stars[m.id]=Math.max(1,prog.stars[m.id]||0));renderMenu();},get prog(){return prog;},setQuality:applyQuality,toggleCam,get camMode(){return camMode;},
 scene,R,cam,fx,ord,bullets,W,AC,MISSIONS,damage,supplies,field,orderWingmen,get order(){return world.order;},takeSupply,get glare(){return glareK;},
 landAt(where='field'){const pl=G.player;if(!pl||!pl.alive)return;if(where==='carrier'){pl.gear=true;const l=new V(-6.5,W.DECK_Y+(pl.mesh.userData.gearH||1.2)-.3,95),f=carrier.dir;pl.p.copy(deckWorld(l));pl.q.setFromEuler(new THREE.Euler(.04,Math.atan2(-f.x,-f.z)+.125,0,'YXZ'));pl.v.copy(pl.fwd(new V())).multiplyScalar(60).addScaledVector(f,carrier.speed);pl.v.y=-2;pl.sp=60;touchDeck(pl,deckLocal(pl.p));return pl.landed;}
  if(where==='water'){pl.p.y=(pl.mesh.userData.float||2.5)+.2;pl.v.set(0,-1,-30);pl.sp=30;pl.q.setFromEuler(new THREE.Euler(.05,0,0));touchWater(pl);}
  else{const A=W.AIRFIELD;pl.p.set(A.x-A.dx*500,A.y+(pl.mesh.userData.gearH||1.5)+.2,A.z-A.dz*500);pl.gear=true;const yaw=Math.atan2(-A.dx,-A.dz);pl.q.setFromEuler(new THREE.Euler(.04,yaw,0,'YXZ'));pl.v.set(A.dx,-.05,A.dz).multiplyScalar(60);pl.sp=60;touchField(pl);}return pl.landed;},get lockT(){return lockT;},get ccip(){return ccip;},get lockTgt(){return lockTgt;},deckLocal,deckWorld,eject:()=>eject(G.player),THREE};
