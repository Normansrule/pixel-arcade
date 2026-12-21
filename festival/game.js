// LANTERN STREET — entry module: renderer and follow camera, the night's state machine (seven neighbours, five quests, twelve
// cardboard parts, four costumes and their field abilities, four shadow packs that keep their districts dark, the gloom knot,
// the Grand Snuffer, the parade), dialogue, shops and the workbench, battle presentation (timing rings, hero forms, effects),
// HUD, save/load, menus, results and the window.LANTERN test hook. The authoritative state is S (serialisable).
import * as THREE from '../vendor/three.module.min.js';
import {cinematic,bindQualityKey,quality} from '../js/fx3d.js';
import {addRound,bestScore,saveBest} from '../js/kit3d/score.js';
import {controls,gamepad,deadzone} from '../js/kit3d/input.js';
import {$,stored,pickers,postButton,toast} from '../js/kit3d/ui.js';
import {V3,cl,lerp,damp,dampAng,angDiff,sstep,fmtT,rnd,Particles} from './util.js';
import {DIFF,PARTS,RES,RES_ORDER,COSTUMES,COSTUME_ORDER,ZONES,PACKS,BOSS,QUESTS,QUEST_ORDER,SHOP,CANDIES,STASHES,PUMPKINS,CAT,CRATE,HERO_GLOW} from './data.js';
import {buildWorld,ground,setLight,updateWorld,litCount,setPumpkin,hideCandy,LOFT,KNOT,BENCH,BELL,START} from './world.js';
import {makeKid,makeHero,makeAdult,makeFoe,pose,animFoe} from './cast.js';
import {Battle} from './battle.js';
import {Sound} from './sound.js';

const ID='lanternstreet',SAVE='lanternstreet_save2',DONE='lanternstreet_done';
const opt={diff:1,assist:0,fx:1};const saveOpt=stored('lanternstreet_opts',opt);
const PART_KEYS=Object.keys(PARTS),NPOST=16;
/* ================= renderer / scene ================= */
const canvas=$('c'),ov=$('ov'),ox=ov.getContext('2d');
const R=new THREE.WebGLRenderer({canvas,powerPreference:'high-performance'});let gfx=quality();
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const FOG_C=new THREE.Color(0x2a1c3a);
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(FOG_C.getHex(),.021);scene.background=new THREE.Color(0x120e22);
const camera=new THREE.PerspectiveCamera(46,1,.3,400);
const hemi=new THREE.HemisphereLight(0x7a86d8,0x3a2430,1.0);scene.add(hemi);
const moon=new THREE.DirectionalLight(0x9aacff,.95);moon.position.set(-14,30,-8);moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);moon.shadow.bias=-.0006;moon.shadow.normalBias=.04;
Object.assign(moon.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:90});scene.add(moon,moon.target);
const dusk=new THREE.DirectionalLight(0xff8a50,.35);dusk.position.set(30,8,-40);scene.add(dusk);
const LIGHTS=[];for(let i=0;i<7;i++){const l=new THREE.PointLight(0xffa050,0,12,1.4);scene.add(l);LIGHTS.push(l);}
const plight=new THREE.PointLight(0xffa860,3.2,7.5,1.4);scene.add(plight);
const spot=new THREE.SpotLight(0xfff0c0,0,18,.36,.5,1.1);scene.add(spot,spot.target);
const POST={bloom:.85,bloomRadius:.6,bloomThreshold:.68,vignette:.45,saturation:1.16,grain:.018,exposure:1.04};
let fxStack=null;
const W=buildWorld(scene,gfx);
const parts=new Particles(scene,3000,'add'),smoke=new Particles(scene,900,'alpha');
const colC={};const col=s=>colC[s]||(colC[s]=new THREE.Color(s));
const snd=new Sound();
/* ================= characters ================= */
const wren=makeKid('wren');scene.add(wren.root);
const NPC={};for(const k of RES_ORDER){const r=k==='juno'?makeKid('juno'):makeAdult(k);scene.add(r.root);NPC[k]={r,x:0,z:0,y:0,ry:0};}
const HERO={};for(const k of COSTUME_ORDER){HERO[k]=makeHero(k);HERO[k].root.visible=false;scene.add(HERO[k].root);}
// shadow packs on the street and the boss on the loft
const PK=PACKS.map((p,i)=>({i,def:p,rigs:p.foes.map(makeFoe),x:ZONES[p.zone].c[0],z:ZONES[p.zone].c[1],cool:0}));
const BOSS_PK={i:4,def:BOSS,rigs:BOSS.foes.map(makeFoe),x:13,z:-20,cool:0,boss:1};
for(const p of[...PK,BOSS_PK])p.rigs.forEach(r=>{scene.add(r.root);if(r.k==='snuffer')r.root.scale.setScalar(.82);});
const ARENA=[{x:0,z:19.5},{x:0,z:4.5},{x:0,z:-16.5},{x:-1.2,z:-28.6}];
const BOSS_HERO=new V3(9.3,4.5,-23.4),BOSS_FOES=[new V3(12,4.5,-18),new V3(14,4.5,-19.8),new V3(12.9,4.5,-22.6)];
// field ability visuals: lighthouse beam cone, dragon breath, owl sight tint
const beamM=new THREE.MeshBasicMaterial({color:0xfff0b0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const beamMesh=new THREE.Mesh(new THREE.ConeGeometry(1.5,7.5,24,1,true).translate(0,-3.75,0).rotateX(-Math.PI/2),beamM);beamMesh.position.set(0,1.05,.25);beamMesh.rotation.x=.12;beamMesh.renderOrder=4;wren.root.add(beamMesh);
const hbeamM=beamM.clone();const hbeam=new THREE.Mesh(new THREE.ConeGeometry(2.4,12,24,1,true).translate(0,-6,0).rotateX(-Math.PI/2),hbeamM);hbeam.renderOrder=4;scene.add(hbeam);
/* ================= state ================= */
let app='menu',S=null,B=null,paused=false,dlg=null,cine=null,lastAward=null,FAST=false,noHud=false,shake=0,saveT=0,menuT=0,lastDt=1/60,panel=null,curPack=null,hero=null;
const P={x:START.x,z:START.z,y:0,ry:Math.PI,spd:0,abil:false,stepT:0,pushT:0};
let near=null,floats=[],battleSel=0,tgt=0,act=null,sightT=0;
function freshState(diff,assist){const o={};PART_KEYS.forEach(k=>o[k]=0);return{v:2,run:Date.now().toString(36)+Math.floor(Math.random()*1e4),diff,assist:assist?1:0,phase:'street',t:0,limit:DIFF[diff].clock,
 parts:{...o},hint:{...o},met:Object.fromEntries(RES_ORDER.map(k=>[k,0])),talk:Object.fromEntries(RES_ORDER.map(k=>[k,[0,0,0]])),q:Object.fromEntries(QUEST_ORDER.map(k=>[k,0])),
 letters:[0,0,0,0,0,0,0,0],knock:[0,0,0,0,0,0,0,0],cat:0,loaf:0,blueprint:0,suits:{light:0,robo:0,drag:0,owl:0},wear:null,zones:[0,0,0,0],knot:0,gate:0,boss:0,bell:0,
 treats:0,treatsAll:0,items:{dumpling:0,bun:0},tape:0,pump:[0,0,0,0,0],candy:CANDIES.map(()=>0),stash:STASHES.map(()=>0),crate:0,tries:[0,0,0,0,0],grades:[null,null,null,null,null],gsc:[0,0,0,0,0],
 pos:{x:START.x,z:START.z,ry:Math.PI},awarded:0};}
const D=()=>DIFF[S.diff];
const nParts=c=>COSTUMES[c].parts.filter(k=>S.parts[k]).length,nMet=()=>RES_ORDER.filter(k=>S.met[k]).length,nSuits=()=>COSTUME_ORDER.filter(k=>S.suits[k]).length,nZones=()=>S.zones.filter(Boolean).length,nQuests=()=>QUEST_ORDER.filter(k=>S.q[k]===3).length;
const ph=()=>S.boss?2:nSuits()?1:0;
const owned=()=>COSTUME_ORDER.filter(k=>S.suits[k]);
/* ================= input ================= */
const I=controls(canvas,{canLock:()=>false,onKey:(e,first)=>onKey(e,first)});
const touch={x:0,z:0,id:null,abil:false};let padPrev={};
function onKey(e,first){if(!first)return;snd.init();if(app==='menu'||app==='over')return;const c=e.code;
 if(c==='Escape'||c==='KeyP'){if(panel){closePanel();return;}if($('lose').hidden)togglePause();return;}
 if(paused){if(c==='KeyR')unstuck();return;}
 if(panel){panelKey(c);if(c==='Space')e.preventDefault();return;}
 if(dlg){if(['KeyE','Space','Enter','NumpadEnter'].includes(c)){e.preventDefault();advance();}return;}
 if(S&&S.phase==='battle'&&B){battleKey(c);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(c))e.preventDefault();return;}
 if(['KeyE','Space','Enter'].includes(c)){e.preventDefault();interact();return;}
 const n=['Digit1','Digit2','Digit3','Digit4'].indexOf(c);if(n>=0){wear(COSTUME_ORDER[n]);return;}
 if(c==='KeyC'||c==='Tab'){e.preventDefault&&e.preventDefault();cycleSuit();}}
function battleKey(c){if(B.ring&&!B.ring.res){if(['Space','KeyE','Enter','NumpadEnter','KeyF'].includes(c))doPress();return;}
 if(B.phase!=='menu')return;const n=['Digit1','Digit2','Digit3','Digit4'].indexOf(c);if(n>=0){doMove(n);return;}
 if(c==='Digit5'||c==='KeyH')doItem('dumpling');else if(c==='Digit6'||c==='KeyB')doItem('bun');else if(c==='KeyC'||c==='Digit7'){const o=owned().filter(k=>k!==B.hero.form);if(o.length)doSwap(o[0]);}
 else if(c==='ArrowLeft'||c==='KeyA')cycleT(-1);else if(c==='ArrowRight'||c==='KeyD'||c==='Tab')cycleT(1);else if(c==='ArrowUp'||c==='KeyW'||c==='ArrowDown'||c==='KeyS'){battleSel=(battleSel+2)%4;menuSig='';}
 else if(c==='Space'||c==='Enter'||c==='KeyE')doMove(battleSel);}
function pollPad(){const g=gamepad();if(!g)return null;const b=i=>!!(g.buttons[i]&&g.buttons[i].pressed),e=i=>b(i)&&!padPrev[i];
 const out={x:deadzone(g.axes[0]||0),z:deadzone(g.axes[1]||0),abil:b(2)};
 if(e(9))togglePause();else if(app==='play'&&!paused){if(panel){if(e(1))closePanel();if(e(0))panelKey('Digit1');}else if(dlg){if(e(0))advance();}else if(S&&S.phase==='battle'&&B){if(e(0))battleKey('Space');if(e(14))battleKey('ArrowLeft');if(e(15))battleKey('ArrowRight');if(e(12)||e(13))battleKey('ArrowUp');if(e(3))battleKey('KeyH');}else{if(e(0))interact();if(e(3))cycleSuit();}}
 padPrev={};g.buttons.forEach((x,i)=>padPrev[i]=x.pressed);return out;}
{const st=$('stick'),knob=st.querySelector('i');const mv=e=>{const r=st.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width/2),dz=(e.clientY-r.top-r.height/2)/(r.height/2),l=Math.hypot(dx,dz),k=l>1?1/l:1;touch.x=dx*k;touch.z=dz*k;knob.style.transform=`translate(${touch.x*36}px,${touch.z*36}px)`;};
 st.addEventListener('pointerdown',e=>{touch.id=e.pointerId;st.setPointerCapture(e.pointerId);mv(e);snd.init();});st.addEventListener('pointermove',e=>{if(e.pointerId===touch.id)mv(e);});
 const up=e=>{if(e.pointerId!==touch.id)return;touch.id=null;touch.x=touch.z=0;knob.style.transform='';};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 $('bAct').addEventListener('pointerdown',e=>{e.preventDefault();snd.init();if(dlg)advance();else if(S&&S.phase==='battle'&&B)battleKey('Space');else interact();});
 $('bSuit').addEventListener('pointerdown',e=>{e.preventDefault();cycleSuit();});
 const bb=$('bBeam');bb.addEventListener('pointerdown',e=>{e.preventDefault();touch.abil=true;bb.classList.add('on');});const bu=()=>{touch.abil=false;bb.classList.remove('on');};bb.addEventListener('pointerup',bu);bb.addEventListener('pointercancel',bu);bb.addEventListener('pointerleave',bu);
 addEventListener('touchstart',()=>document.body.classList.add('touch'),{passive:true});if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');}
canvas.addEventListener('pointerdown',()=>{snd.init();if(app!=='play'||paused)return;if(dlg){advance();return;}if(S&&S.phase==='battle'&&B&&B.ring&&!B.ring.res)doPress();});
$('dlg').addEventListener('pointerdown',e=>{e.stopPropagation();advance();});
/* ================= movement & collision ================= */
function blocked(x,z,y){const g=ground(x,z);return g===null||Math.abs(g-y)>.8;}
function colliders(){const L=W.colliders.filter(c=>c!==W.crate.col||!S||!S.crate);if(!S||!S.gate)L.push({x:KNOT.x,z:KNOT.z,r:1.25});for(const k in NPC)L.push({x:NPC[k].x,z:NPC[k].z,r:.42,y:NPC[k].y||0});return L;}
function movePlayer(dt,mx,mz,spd){let nx=P.x+mx*spd*dt,nz=P.z+mz*spd*dt;
 for(const c of colliders()){if(Math.abs((c.y||0)-P.y)>2)continue;const dx=nx-c.x,dz=nz-c.z,d=Math.hypot(dx,dz),rr=c.r+.32;if(d<rr&&d>1e-4){nx=c.x+dx/d*rr;nz=c.z+dz/d*rr;}}
 if(!blocked(nx,nz,P.y)){P.x=nx;P.z=nz;}else if(!blocked(nx,P.z,P.y))P.x=nx;else if(!blocked(P.x,nz,P.y))P.z=nz;
 const g=ground(P.x,P.z);if(g!==null)P.y=damp(P.y,g,18,dt);}
/* ================= costumes in the field ================= */
function wear(k,quiet){if(!S||!S.suits[k]||S.phase!=='street'||cine)return;if(S.wear===k)return;S.wear=k;wren.setCostume(k);if(!quiet){burst(P.x,P.y+1,P.z,26,2.5,['#ffd27a','#c79a62','#ffffff'],.35,.7);snd.play('whoosh');note(COSTUMES[k].n+' · '+COSTUMES[k].fieldD,'');}}
function cycleSuit(){if(!S||S.phase!=='street')return;const o=owned();if(!o.length)return;const i=o.indexOf(S.wear);wear(o[(i+1)%o.length]);}
/* ================= interactions ================= */
const NOTE_T=new Map();
function targets(){const L=[];if(!S)return L;
 for(const id of RES_ORDER){const n=NPC[id];L.push({k:'res',id,x:n.x,z:n.z,y:n.y||0,r:2.3,label:'TALK · '+RES[id].n});}
 for(const k of PART_KEYS){const p=PARTS[k];if(S.parts[k]||!p.pos)continue;if(p.crate&&!S.crate)continue;const[x,z]=p.pos;L.push({k:'part',id:k,x,z,y:ground(x,z),r:1.8,label:'PICK UP · '+p.n});}
 L.push({k:'bench',x:BENCH.x,z:BENCH.z,y:0,r:2.5,deny:!S.blueprint,label:S.blueprint?'WORKBENCH · MAKE A COSTUME':'WORKBENCH · ASK TEODOR FOR A PLAN'});
 if(!S.gate)L.push({k:'knot',x:KNOT.x,z:KNOT.z,y:0,r:3.6,deny:S.wear!=='light',label:S.wear==='light'?'HOLD Q / ABILITY · SHINE ON THE GLOOM KNOT':S.suits.light?'GLOOM KNOT · WEAR THE LIGHTHOUSE (1) AND SHINE':'A GLOOM KNOT BLOCKS THE STAIRS · YOU NEED A REAL LIGHT'});
 L.push({k:'bell',x:BELL.x,z:BELL.z,y:0,r:2.6,deny:!S.boss,label:S.boss?'RING THE PARADE BELL':'PARADE BELL · BEAT THE GRAND SNUFFER FIRST'});
 W.porches.forEach((p,i)=>{const due=p.letter&&S.q.post===1&&!S.letters[i];L.push({k:'porch',id:i,x:p.front.x,z:p.front.z,y:0,r:1.9,deny:!due&&S.knock[i],label:due?'DELIVER THE LETTER · '+p.who.toUpperCase():S.knock[i]?'NOBODY ANSWERS NOW':'KNOCK · TRICK OR TREAT?'});});
 if(!S.crate)L.push({k:'crate',x:CRATE.x+1,z:CRATE.z,y:ground(CRATE.x+1,CRATE.z),r:2,deny:S.wear!=='robo',label:S.wear==='robo'?'SHOVE THE HEAVY CRATE':'A HEAVY CRATE · TOO HEAVY FOR A KID'});
 if(!S.cat&&W.cat.visible)L.push({k:'cat',x:CAT.x,z:CAT.z,y:0,r:1.8,deny:S.q.cat!==1,label:S.q.cat===1?'PICK UP PICKLE':'A GINGER CAT WITH A BELL · HE WON\'T COME WITH A STRANGER'});
 S.stash.forEach((g,i)=>{if(!g&&W.stash[i].seen)L.push({k:'stash',id:i,x:W.stash[i].x,z:W.stash[i].z,y:ground(W.stash[i].x,W.stash[i].z),r:1.6,label:'GRAB THE HIDDEN TREATS'});});
 W.pumpkins.forEach((p,i)=>{if(!S.pump[i])L.push({k:'pump',id:i,x:p.x,z:p.z,y:p.y,r:2.6,deny:S.wear!=='drag',label:S.wear==='drag'?'HOLD Q · BREATHE ON THE PUMPKIN':'A DARK PUMPKIN · A DRAGON COULD LIGHT IT'});});
 return L;}
function findNear(){let best=null,bd=1e9;for(const t of targets()){const d=Math.hypot(t.x-P.x,t.z-P.z);const w=t.k==='res'?0:t.k==='bench'?-.8:t.k==='pump'?-.3:0;if(d<t.r&&Math.abs((t.y||0)-P.y)<1.6&&d+w<bd){bd=d+w;best=t;}}return best;}
function interact(){if(!S||S.phase!=='street'||cine||dlg||panel)return;const t=near;if(!t)return;
 if(t.k==='res')talk(t.id);
 else if(t.k==='part')pickPart(t.id);
 else if(t.k==='bench'){if(t.deny){note('Teodor has the plans. Talk to him first.','bad');snd.play('deny');}else openCraft();}
 else if(t.k==='knot'){if(t.deny){note(S.suits.light?'Press 1 to wear the lighthouse, then hold Q.':'Too dark to untie. Teodor will know what to do.','bad');snd.play('deny');}else note('Hold Q (or ABILITY) and face the knot','');}
 else if(t.k==='bell'){if(t.deny){note('The bell waits until the Snuffer is gone.','bad');snd.play('deny');}else ringBell();}
 else if(t.k==='porch')knock(t.id);
 else if(t.k==='crate'){if(t.deny){note(S.suits.robo?'Wear the tin robot (2) to shove it.':'Far too heavy. A robot could move it.','bad');snd.play('deny');}else shoveCrate();}
 else if(t.k==='cat'){if(t.deny){note('Pickle hisses politely. Maybe his owner is looking for him.','bad');snd.play('deny');}else{S.cat=1;W.cat.visible=false;snd.play('pickup');note('You scoop up Pickle. Take him home to Mira in the courtyard.','good');save();}}
 else if(t.k==='stash')grabStash(t.id);
 else if(t.k==='pump'){if(t.deny){note(S.suits.drag?'Wear the paper dragon (3) and hold Q.':'It needs a flame. A dragon, perhaps.','bad');snd.play('deny');}else note('Hold Q and breathe on it','');}}
function addTreats(n,why,x,y,z){S.treats+=n;S.treatsAll+=n;if(x!==undefined)float(x,y,z,'+'+n+' TREATS','#ffd27a');if(why)note(why,'good');snd.play('treat');}
function pickPart(k){if(S.parts[k])return;S.parts[k]=1;const m=W.partMesh[k];if(m){m.g.visible=false;const p=m.g.position;burst(p.x,p.y+.8,p.z,40,3,['#ffd27a','#fff0c0','#ff9a40'],.5,1);}snd.play('pickup');
 const c=PARTS[k].c;banner(PARTS[k].n,`${PARTS[k].d.toUpperCase()} · ${COSTUMES[c].n} ${nParts(c)}/3`);if(nParts(c)===3)note(`All three ${COSTUMES[c].n} parts! Build it at Teodor's workbench.`,'good');save();}
function knock(i){const p=W.porches[i];if(S.q.post===1&&p.letter&&!S.letters[i]){S.letters[i]=1;const n=S.letters.filter(Boolean).length;snd.play('knock');addTreats(1,`${p.who}: "A letter? In this dark? Bless you." (${n}/3 delivered)`,p.front.x,1.8,p.front.z);if(n>=3){S.q.post=2;note('All three letters delivered. Tell Bertram at the gate.','good');}save();return;}
 if(S.knock[i]){snd.play('deny');return;}S.knock[i]=1;snd.play('knock');const lines=['"Ooh, a little lantern! Here you go, love."','"Trick or treat? Treat, I think. Take a handful."','"Shadows about tonight. Keep these for courage."','"Is that Wren? Here. Mind you share."'];
 setTimeout(()=>{if(S)addTreats(p.t,p.who+': '+lines[i%4],p.front.x,1.8,p.front.z);},FAST?0:350);save();}
function shoveCrate(){S.crate=1;W.crate.moved=1;snd.play('shove');burst(CRATE.x,ground(CRATE.x,CRATE.z)+.4,CRATE.z,30,3,['#c8a070','#8a6a40'],.4,.8);puff(CRATE.x,ground(CRATE.x,CRATE.z),CRATE.z,14,'#9a8a7a',1.2,1.2);shake=Math.max(shake,.25);note('The crate scrapes aside. Something is under it!','good');save();}
function grabStash(i){if(S.stash[i])return;S.stash[i]=1;W.stash[i].g.visible=false;addTreats(6,'A hidden stash of treats!',W.stash[i].x,1.4,W.stash[i].z);burst(W.stash[i].x,ground(W.stash[i].x,W.stash[i].z)+.6,W.stash[i].z,30,3,['#d8c8ff','#ffd27a'],.4,.8);save();}
function ringBell(){S.bell=1;snd.play('bell');snd.play('cheer');cine={kind:'parade',t:0,dur:FAST?.3:5.5};banner('THE PARADE BEGINS','THE WHOLE STREET COMES OUT');snd.music('fest');}
function unstuck(){if(!S||S.phase!=='street')return;P.x=START.x;P.z=START.z;P.y=0;P.ry=Math.PI;togglePause();note('Back at the festival gate.','');}
/* ================= dialogue ================= */
function questLines(id){const r=RES[id];// a hand-in or a waiting line first
 if(id==='ivo'&&S.q.loaf===1&&S.loaf===1)return[['Is that Sol\'s loaf? Still warm! Thank you, child. Tell Sol I ate every crumb.','loaf']];
 const q=r.quest;if(q&&S.met[id]){const st=S.q[q];
  if(q==='canal'&&st===1&&S.zones[2])S.q.canal=2;if(q==='plaza'&&st===1&&S.zones[3])S.q.plaza=2;
  if(S.q[q]===2)return[[QUESTS[q].done,'reward:'+q]];
  if(q==='loaf'&&st===1&&S.loaf===2)return[[QUESTS.loaf.done,'reward:loaf']];
  if(id==='mira'&&S.cat===1)return[[QUESTS.cat.done,'reward:cat']];
  if(st===1&&Math.random()<.6)return[[QUESTS[q].wait]];}
 if(id==='mira'&&S.cat===1)return[[QUESTS.cat.done,'reward:cat']];
 return null;}
function talk(id){const r=RES[id];let lines,first=!S.met[id];if(first)lines=r.meet;else{lines=questLines(id);if(!lines){const p=ph(),L=r.lines[p],i=Math.min(S.talk[id][p],L.length-1);lines=[L[i]];S.talk[id][p]=Math.min(L.length,S.talk[id][p]+1);}}
 if(first)S.met[id]=1;dlg={id,lines,i:0,shown:0,full:lines[0][0]};applyEff(lines[0]);$('dlg').hidden=false;$('dlgN').textContent=r.n;$('dlgR').textContent=r.role;$('dlg').querySelector('.who').style.background=r.col;$('dlgT').textContent='';snd.play('talk',RES_ORDER.indexOf(id));}
function applyEff(l){const e=l[1];if(!e)return;
 if(e==='blueprint'&&!S.blueprint){S.blueprint=1;setTimeout(()=>note('Teodor\'s plans: LIGHTHOUSE, TIN ROBOT, PAPER DRAGON, NIGHT OWL. Three parts each.','good'),10);}
 else if(e.startsWith('hint:')){S.hint[e.slice(5)]=1;}
 else if(e.startsWith('quest:')){const q=e.slice(6);if(!S.q[q]){S.q[q]=(q==='canal'&&S.zones[2])||(q==='plaza'&&S.zones[3])?2:1;if(q==='loaf')S.loaf=1;setTimeout(()=>note('New favour: '+QUESTS[q].n,'good'),10);}}
 else if(e==='loaf'){S.loaf=2;snd.play('pickup');}
 else if(e.startsWith('reward:')){const q=e.slice(7);if(S.q[q]===3)return;S.q[q]=3;if(q==='cat'){S.cat=2;}const Q=QUESTS[q];S.parts[Q.part]=1;S.hint[Q.part]=1;const c=PARTS[Q.part].c;
  setTimeout(()=>{if(!S)return;addTreats(Q.treats);banner('FAVOUR DONE',`${PARTS[Q.part].n} · +${Q.treats} TREATS · ${COSTUMES[c].n} ${nParts(c)}/3`);snd.play('pickup');},10);}}
function advance(){if(!dlg)return;if(dlg.shown<dlg.full.length){dlg.shown=dlg.full.length;return;}dlg.i++;if(dlg.i>=dlg.lines.length){const id=dlg.id;dlg=null;$('dlg').hidden=true;save();
  if(RES[id].shop&&S.met[id]&&!FAST_NOSHOP)openShop(RES[id].shop);else if(id==='fern'&&nMet()===1)note('Find Teodor in the workshop with the purple sofa.','');return;}
 dlg.full=dlg.lines[dlg.i][0];dlg.shown=0;applyEff(dlg.lines[dlg.i]);snd.play('talk',RES_ORDER.indexOf(dlg.id));}
let FAST_NOSHOP=false;
/* ================= panels: workbench (craft) and shops ================= */
function openCraft(){panel={kind:'craft'};renderPanel();$('panel').hidden=false;snd.play('ui');}
function openShop(k){panel={kind:'shop',shop:k};renderPanel();$('panel').hidden=false;snd.play('ui');}
function closePanel(){panel=null;$('panel').hidden=true;save();}
function shopCost(it){return Array.isArray(it.cost)?it.cost[Math.min(S.tape,it.cost.length-1)]:it.cost;}
function shopHave(it){return it.k==='tape'?S.tape:S.items[it.k];}
function panelItems(){if(panel.kind==='craft')return COSTUME_ORDER.map(k=>{const C=COSTUMES[k],n=nParts(k),done=S.suits[k];return{k,title:C.n,sub:C.parts.map(p=>(S.parts[p]?'✓ ':'○ ')+PARTS[p].n).join(' · '),right:done?'MADE':n+'/3',ok:!done&&n===3,btn:done?'WEAR':n===3?'BUILD':'NEED PARTS',done};});
 return SHOP[panel.shop].map(it=>{const have=shopHave(it),c=shopCost(it),full=have>=it.max;return{k:it.k,title:it.n,sub:it.d+' · YOU HAVE '+have+(it.k==='tape'?'/'+it.max:''),right:full?'FULL':c+' TREATS',ok:!full&&S.treats>=c,btn:full?'FULL':S.treats>=c?'BUY':'NEED '+c};});}
function renderPanel(){if(!panel)return;const it=panelItems(),craft=panel.kind==='craft';$('pTitle').textContent=craft?'TEODOR\'S WORKBENCH':RES[panel.shop].n+' · '+(panel.shop==='teo'?'UPGRADES':'STALL');
 $('pSub').textContent=craft?'Three matching parts make a costume. Every costume becomes a hero form in battle.':'You have '+S.treats+' treats.';
 $('pList').innerHTML=it.map((o,i)=>`<button data-i="${i}" class="${o.ok||(craft&&o.done)?'':'no'}"><kbd>${i+1}</kbd><b>${o.title}</b><em>${o.right}</em><span>${o.sub}</span><i>${o.btn}</i></button>`).join('');
 $('pList').querySelectorAll('button').forEach(b=>b.onclick=()=>{snd.init();panelPick(+b.dataset.i);});}
function panelKey(c){const n=['Digit1','Digit2','Digit3','Digit4'].indexOf(c);if(n>=0)panelPick(n);else if(c==='KeyE'||c==='Enter'||c==='Space'||c==='Backspace')closePanel();}
function panelPick(i){const it=panelItems()[i];if(!it)return;
 if(panel.kind==='craft'){if(it.done){closePanel();wear(it.k);return;}if(!it.ok){snd.play('deny');return;}closePanel();assemble(it.k);return;}
 if(!it.ok){snd.play('deny');return;}const sh=SHOP[panel.shop].find(s=>s.k===it.k),c=shopCost(sh);S.treats-=c;if(sh.k==='tape')S.tape++;else S.items[sh.k]++;snd.play('buy');
 note(sh.k==='tape'?'Double-taped! Every costume: +8 HP, +15% damage.':sh.n+' bought.','good');renderPanel();save();}
function assemble(k){cine={kind:'assemble',suit:k,t:0,dur:FAST?.4:2.8,step:0};snd.play('tape');P.ry=Math.PI/2;wren.setCostume(k,{});}
/* ================= effects / messages ================= */
function burst(x,y,z,n,s,c,size,life,o={}){if(!opt.fx)n=Math.ceil(n*.35);parts.burst(new V3(x,y,z),n,s,Array.isArray(c)?c.map(col):col(c),size,life,o);}
function puff(x,y,z,n,c='#8a80a8',size=1.4,life=1.4){if(!opt.fx)n=Math.ceil(n*.4);const cc=col(c);for(let i=0;i<n;i++)smoke.emit(x+rnd(-.4,.4),y+rnd(-.2,.3),z+rnd(-.4,.4),rnd(-1,1),rnd(.3,1.4),rnd(-1,1),cc.r,cc.g,cc.b,size,life,0,1.4);}
function stream(a,b,n,c,size=.35,spd=1){if(!opt.fx)n=Math.ceil(n*.4);const cc=Array.isArray(c)?c.map(col):[col(c)];const d=b.clone().sub(a);for(let i=0;i<n;i++){const k=cc[i%cc.length];parts.emit(a.x+rnd(-.1,.1),a.y+rnd(-.1,.1),a.z+rnd(-.1,.1),d.x*spd*rnd(.8,1.2),d.y*spd*rnd(.8,1.2)+rnd(-.3,.3),d.z*spd*rnd(.8,1.2),k.r,k.g,k.b,size*rnd(.6,1.2),.9,0,.3);}}
function note(t,cls){const d=toast($('toasts'),t,4000,3,false);if(cls)d.className=cls;}
let bannerT=0;function banner(a,b,dur=2.6){const e=$('banner');e.querySelector('b').textContent=a;e.querySelector('span').textContent=b||'';e.classList.add('on');bannerT=dur;}
function flash(){if(FAST)return;const f=$('fade');f.style.transition='none';f.style.opacity=opt.fx?.85:.4;setTimeout(()=>{f.style.transition='opacity .5s';f.style.opacity=0;},30);}
function float(x,y,z,text,c='#fff',big=false){floats.push({p:new V3(x,y,z),text,c,t:0,big});}
/* ================= encounters & battle ================= */
function packPos(p){return p.boss?{x:BOSS_FOES[1].x,z:BOSS_FOES[1].z}:{x:p.x,z:p.z};}
function startBattle(pk){if(!owned().length)return;S.phase='battle';const idx=pk.i;S.tries[idx]++;curPack=pk;const lit=nZones();
 const form=S.wear&&S.suits[S.wear]?S.wear:owned()[0];
 B=new Battle(D(),{foes:pk.def.foes,forms:owned(),form,tape:S.tape,items:{...S.items},bossWeak:pk.boss?lit*.1:0,assist:S.assist});tgt=B.foes.findIndex(f=>f.boss)>=0?B.foes.findIndex(f=>f.boss):0;battleSel=0;act=null;menuSig='';
 // stage: hero and foes face off on the spot
 let hp,fp;if(pk.boss){hp=BOSS_HERO.clone();fp=BOSS_FOES.map(v=>v.clone());}else{const A=ARENA[idx];hp=new V3(A.x,0,A.z+3.6);const n=pk.rigs.length;fp=pk.rigs.map((r,i)=>new V3(A.x+(i-(n-1)/2)*2.5,0,A.z-1.4+(i===(n-1)/2?-.6:0)));}
 pk.home=fp;pk.heroHome=hp;pk.rigs.forEach((r,i)=>{r.root.visible=true;r.root.position.copy(fp[i]);r.flee=0;r.root.rotation.y=Math.atan2(hp.x-fp[i].x,hp.z-fp[i].z);});
 setHeroForm(form);hero.root.position.copy(hp);hero.root.rotation.y=Math.atan2(fp[1%fp.length].x-hp.x,fp[1%fp.length].z-hp.z);hero.ry0=hero.root.rotation.y;
 wren.root.visible=false;for(const k in NPC)NPC[k].r.root.visible=Math.hypot(NPC[k].x-hp.x,NPC[k].z-hp.z)>9;
 flash();snd.play('transform');snd.music(pk.boss?'boss':'fight');burst(hp.x,hp.y+1.5,hp.z,70,5,['#fff0a0','#ffd060','#ffffff'],.6,1.2);
 banner(COSTUMES[form].hero+'!',pk.boss?'THE GRAND SNUFFER RISES'+(lit?` · WEAKENED BY ${lit} LIT DISTRICT${lit>1?'S':''}`:''):'THE CARDBOARD BECOMES THE REAL THING',1.8);$('bhud').hidden=noHud;$('hud').hidden=true;$('assistTag').hidden=!S.assist;camSnap=true;save();}
function setHeroForm(k){for(const h in HERO)HERO[h].root.visible=false;const old=hero;hero=HERO[k];hero.root.visible=true;hero.hurt=0;if(old&&old!==hero){hero.root.position.copy(old.root.position);hero.root.rotation.y=old.root.rotation.y;}}
function cycleT(d){const al=B.foes.filter(f=>f.alive);if(!al.length)return;let i=al.findIndex(f=>f.i===tgt);i=(i+d+al.length)%al.length;tgt=al[i].i;menuSig='';}
function doMove(i){if(!B||B.phase!=='menu')return;if(!B.can(i)){snd.play('deny');$('bmsg').textContent=B.moves[i].cost>B.hero.glow?'NOT ENOUGH GLOW':'NOTHING TO HEAL';return;}battleSel=i;
 if(!B.foes[tgt]||!B.foes[tgt].alive)cycleT(1);B.choose(i,tgt);snd.play('ui');menuSig='';}
function doItem(k){if(!B||!B.canItem(k)){snd.play('deny');return;}B.useItem(k);S.items[k]--;menuSig='';}
function doSwap(f){if(!B||!B.canSwap(f)){snd.play('deny');return;}B.swap(f);menuSig='';}
function doPress(){if(!B||!B.ring||B.ring.res)return;B.press();}
const foeRig=i=>curPack.rigs[i];const foePos=i=>foeRig(i).root.position;
function foeTop(i){const r=foeRig(i);return r.root.position.y+r.h*r.root.scale.y;}
function battleEvents(){const hp=hero.root.position;for(const e of B.ev){switch(e.e){
 case'menu':$('bmsg').textContent='CHOOSE A MOVE';menuSig='';act=null;break;
 case'use':$('bmsg').textContent=e.n+'!';act={k:e.move,t:0,tgt:e.tgt,rings:e.rings,hit:0};break;
 case'ring':snd.play('ring');if(act)act.ringT=0;break;
 case'timing':{const p=e.kind==='atk'?(act&&act.tgt>=0?foePos(act.tgt):hp):hp;const y=e.kind==='atk'&&act&&act.tgt>=0?foeTop(act.tgt)+.6:hp.y+3;float(p.x,y,p.z,e.res+(e.res==='GREAT'?'!':''),e.res==='GREAT'?'#fff0a0':e.res==='GOOD'?'#9af0b0':'#ff9a8a',true);snd.play(e.res==='GREAT'?'great':e.res==='GOOD'?'good':'miss');break;}
 case'hit':{const p=foePos(e.i),y=foeTop(e.i);float(p.x+rnd(-.3,.3),y,p.z,(e.tag==='BURN'?'🔥':'')+'-'+e.amt+(e.tag==='CRIT'?' CRIT':e.tag==='SCORCH'?' SCORCH':''),e.tag==='BURN'?'#ffb070':'#ffffff');moveFx(e.i,e.res,e.tag);if(e.tag!=='BURN'){snd.play('hit',e.res==='GREAT'?2:1);if(opt.fx)shake=Math.max(shake,e.res==='GREAT'?.35:.18);}foeRig(e.i).hurt=.4;break;}
 case'faint':{const p=foePos(e.i);puff(p.x,p.y+1,p.z,24,'#b0a8d0',1.6,1.6);snd.play('faint');foeRig(e.i).flee=.01;note(e.s,'good');break;}
 case'summon':{const r=foeRig(e.i);r.flee=0;r.root.visible=true;r.root.position.copy(curPack.home[e.i]);puff(r.root.position.x,r.root.position.y+1,r.root.position.z,20,'#5a4a7a',1.6,1.4);snd.play('puff');break;}
 case'status':{const p=foePos(e.i);float(p.x,foeTop(e.i)+.3,p.z,e.s,e.s==='BURNING'?'#ffb070':e.s==='STUNNED'?'#9ad8ff':'#d8c8ff');break;}
 case'glow':if(e.item){float(hp.x,hp.y+3,hp.z,'+'+e.amt+' GLOW','#ffe080');snd.play('heal');burst(hp.x,hp.y+2,hp.z,30,2.5,['#ffe080','#fff6c0'],.4,.8);$('bmsg').textContent=e.item+'!';}break;
 case'guard':$('bmsg').textContent=e.n+' · '+e.res+(e.g?' · +'+e.g+' GLOW':'');burst(hp.x,hp.y+1.6,hp.z,30,3,['#9ad8ff','#ffffff'],.4,.8);break;
 case'buff':$('bmsg').textContent=e.s;burst(hp.x,hp.y+1.6,hp.z,40,3,['#8ad0ff','#ffffff'],.4,.8);snd.play('power');break;
 case'heal':float(hp.x,hp.y+3,hp.z,'+'+e.amt+' HP','#9af0b0');burst(hp.x,hp.y+2,hp.z,40,2.5,['#fff0a0','#9af0b0'],.5,1);snd.play('heal');if(e.item)$('bmsg').textContent=e.item+'!';break;
 case'swap':{const p=hp.clone();setHeroForm(e.form);flash();snd.play('transform');burst(p.x,p.y+1.5,p.z,60,4,['#fff0a0','#ffd060','#ffffff'],.5,1);$('bmsg').textContent='SWAPPED TO '+e.n+'!';menuSig='';break;}
 case'inhale':$('bmsg').textContent=e.s;snd.play('inhale');foeRig(e.i).inhale=1;break;
 case'fatk':$('bmsg').textContent=e.s+(B.assist?'':' · PRESS WHEN THE RING CLOSES');act={k:'foe',i:e.i,t:0,move:e.move};foeRig(e.i).inhale=0;break;
 case'block':float(hp.x,hp.y+3,hp.z,'BLOCKED','#9ad8ff');snd.play('block');burst(hp.x,hp.y+1.6,hp.z,25,3,['#9ad8ff','#ffffff'],.4,.6);break;
 case'hurt':float(hp.x,hp.y+3,hp.z,'-'+e.amt+(e.res==='GOOD'?' (HALVED)':''),'#ff9a8a');snd.play('hurt');puff(hp.x,hp.y+1.6,hp.z,10,'#a098c0',1.2,1);if(opt.fx)shake=Math.max(shake,.3);hero.hurt=.45;break;
 case'msg':note(e.s,'');break;
 case'win':onWin();break;
 case'lose':onLose();break;}}B.ev.length=0;}
// per-hit visual for the current move
function moveFx(i,res,tag){const p=foePos(i),y=foeTop(i)*.6,hp=hero.root.position,big=res==='GREAT';const at=new V3(p.x,y,p.z),from=new V3(hp.x,hp.y+2,hp.z);const k=act&&act.k;
 if(tag==='BURN'||tag==='SCORCH'){burst(p.x,y,p.z,18,2,['#ff8a30','#ffd060'],.4,.6);return;}
 if(k==='sweep'){burst(p.x,y,p.z,big?40:24,4,['#fff0a0','#ffffff'],.5,.8);}
 else if(k==='static'){burst(p.x,y,p.z,big?50:30,5,['#8ad0ff','#ffffff','#4a8aff'],.35,.5);}
 else if(k==='ember'){stream(from,at,24,['#ff8a30','#ffd060','#ff5020'],.5,1.1);burst(p.x,y,p.z,26,3,['#ff8a30','#ffd060'],.45,.8);}
 else if(k==='moon'){for(let j=0;j<20;j++)parts.emit(p.x+rnd(-.3,.3),y+6-j*.3,p.z+rnd(-.3,.3),0,-8,0,.7,.8,1,.6,.6,0,0);burst(p.x,y,p.z,40,4,['#c8d8ff','#ffffff'],.5,.8);}
 else if(k==='cannon'){stream(from,at,30,['#9af0ff','#ffffff'],.45,1.6);burst(p.x,y,p.z,46,5,['#9af0ff','#ffffff'],.5,.8);}
 else burst(p.x,y,p.z,big?40:20,4,['#fff0a0','#ffb040'],.4,.7);}
function onWin(){const pk=curPack,idx=pk.i,g=B.grade(S.tries[idx]);S.grades[idx]=g.g;S.gsc[idx]=g.sc;S.items={...B.items};snd.play('win');
 $('bmsg').textContent='';banner(pk.boss?'THE SNUFFER IS BEATEN!':'THE SHADOWS SCATTER!','BATTLE GRADE '+g.g+' · +'+pk.def.treats+' TREATS',2.4);addTreats(pk.def.treats);
 pk.rigs.forEach(r=>{if(!r.flee)r.flee=.01;});hero.win=1;cine={kind:'victory',t:0,dur:FAST?.05:1.8};save();}
function endVictory(){const pk=curPack;S.phase='street';B=null;$('bhud').hidden=true;$('hud').hidden=noHud;hero.root.visible=false;hero.win=0;wren.root.visible=true;for(const k in NPC)NPC[k].r.root.visible=true;
 const hp=pk.heroHome;P.x=hp.x;P.z=hp.z;P.y=ground(P.x,P.z)??hp.y;P.ry=Math.PI;pk.rigs.forEach(r=>r.root.visible=false);
 if(pk.boss){S.boss=1;for(let z=0;z<4;z++)S.zones[z]=1;PK.forEach(p=>p.rigs.forEach(r=>r.flee=r.flee||.01));cine={kind:'relight',t:0,dur:FAST?.5:7};}
 else{S.zones[pk.def.zone]=1;cine={kind:'district',zone:pk.def.zone,t:0,dur:FAST?.3:3.2};}
 snd.music(S.boss?'fest':'night');curPack=null;save();}
function onLose(){snd.play('lose');snd.music(null);$('lose').hidden=false;$('bhud').hidden=true;}
function retry(){$('lose').hidden=true;const pk=curPack;S.phase='street';startBattle(pk);}
function stepBack(){$('lose').hidden=true;const pk=curPack;B=null;S.phase='street';hero.root.visible=false;wren.root.visible=true;for(const k in NPC)NPC[k].r.root.visible=true;$('bhud').hidden=true;$('hud').hidden=noHud;
 if(pk.boss){P.x=7.7;P.z=-9.4;P.y=ground(7.7,-9.4);P.ry=0;}else{const hp=pk.heroHome;P.x=hp.x;P.z=hp.z+3;P.y=0;P.ry=0;pk.cool=4;}
 pk.rigs.forEach(r=>{r.flee=0;});curPack=null;snd.music('night');note('Catch your breath. Buy a dumpling, try another costume, then go again.','');save();}
/* ================= save / load ================= */
function save(){if(!S||app!=='play'||S.phase==='over')return;const o=JSON.parse(JSON.stringify(S));o.pos={x:P.x,z:P.z,ry:P.ry};if(S.phase==='battle'){o.phase='street';const hp=curPack&&curPack.heroHome;o.pos=curPack&&curPack.boss?{x:7.7,z:-9.4,ry:0}:{x:hp?hp.x:0,z:hp?hp.z+3:0,ry:0};}
 try{localStorage.setItem(SAVE,JSON.stringify(o));}catch(e){}}
function loadSave(){try{const o=JSON.parse(localStorage.getItem(SAVE));if(!o||o.v!==2||isDone(o.run))return null;return o;}catch(e){return null;}}
function clearSave(){try{localStorage.removeItem(SAVE);}catch(e){}}
function isDone(run){try{return(JSON.parse(localStorage.getItem(DONE))||[]).includes(run);}catch(e){return false;}}
function markDone(run){try{const l=JSON.parse(localStorage.getItem(DONE))||[];l.push(run);localStorage.setItem(DONE,JSON.stringify(l.slice(-20)));}catch(e){}}
/* ================= round ================= */
const ZL=[0,0,0,0];let LOFTL=0;
function applyState(){for(const k of PART_KEYS)if(W.partMesh[k])W.partMesh[k].g.visible=!S.parts[k];W.knot.visible=!S.gate;
 for(let z=0;z<4;z++)ZL[z]=S.zones[z]?1:0;LOFTL=S.boss?1:0;setLight(W,ZL,LOFTL);
 W.pumpkins.forEach((p,i)=>setPumpkin(W,i,S.pump[i]?1:0));S.candy.forEach((g,i)=>{if(g)hideCandy(W,i);});W.stash.forEach((s,i)=>{s.seen=0;s.g.visible=false;});
 W.crate.moved=S.crate;if(!S.crate){W.crate.m.position.x=CRATE.x;W.crate.m.rotation.y=0;}else{W.crate.m.position.x=CRATE.x+1.4;W.crate.m.rotation.y=.5;}
 W.cat.visible=S.cat===0;if(S.cat===2){W.cat.visible=true;W.cat.position.set(-8.4,0,3.6);}else W.cat.position.set(CAT.x,0,CAT.z);
 wren.setCostume(S.wear);wren.root.visible=true;for(const k in HERO)HERO[k].root.visible=false;hero=null;
 PK.forEach((p,i)=>{p.x=ZONES[p.def.zone].c[0];p.z=ZONES[p.def.zone].c[1];p.cool=0;p.rigs.forEach(r=>{r.root.visible=!S.zones[p.def.zone];r.flee=0;});});
 BOSS_PK.rigs.forEach((r,i)=>{r.root.visible=!S.boss;r.flee=0;r.root.position.copy(BOSS_FOES[i]);});
 for(const k in NPC){NPC[k].r.root.visible=true;placeNPC(k,true);}}
function start(o={}){snd.init();const sv=o.cont?loadSave():null;
 S=sv||freshState(o.diff??opt.diff,o.assist??opt.assist);if(!sv&&o.fresh!==false)clearSave();B=null;dlg=null;cine=null;lastAward=null;paused=false;floats.length=0;act=null;shake=0;panel=null;curPack=null;
 P.x=S.pos.x;P.z=S.pos.z;P.y=ground(P.x,P.z)??0;P.ry=S.pos.ry;P.abil=false;parts.clear();smoke.clear();applyState();
 app='play';['menu','over','keys','pause','lose','dlg','bhud','panel'].forEach(id=>$(id).hidden=true);$('hud').hidden=noHud;document.body.classList.add('playing');camSnap=true;
 snd.music(S.boss?'fest':'night');
 if(sv)banner('WELCOME BACK',`${DIFF[S.diff].n} · ${fmtT(S.limit-S.t)} UNTIL THE PARADE`);else banner('LANTERN STREET','EVERY LANTERN IS OUT · THE PARADE STARTS AT THE BELL',3.4);
 if(!sv)setTimeout(()=>{if(S&&!S.met.fern&&app==='play')note('Walk with WASD / arrows. Granny Fern is at the dumpling stall ahead.','');},FAST?0:3000);
 save();}
function togglePause(){if(app!=='play'||!$('lose').hidden)return;paused=!paused;$('pause').hidden=!paused;if(paused)save();}
function toMenu(){save();app='menu';paused=false;S=null;B=null;dlg=null;cine=null;panel=null;curPack=null;['pause','over','hud','lose','dlg','bhud','panel'].forEach(id=>$(id).hidden=true);$('menu').hidden=false;document.body.classList.remove('playing');snd.music(null);buildMenu();menuScene();}
function menuScene(){setLight(W,[1,1,1,1],1);PART_KEYS.forEach(k=>{if(W.partMesh[k])W.partMesh[k].g.visible=false;});W.knot.visible=false;PK.forEach(p=>p.rigs.forEach(r=>r.root.visible=false));BOSS_PK.rigs.forEach(r=>r.root.visible=false);
 W.pumpkins.forEach((p,i)=>setPumpkin(W,i,1));wren.setCostume('light');wren.root.visible=true;for(const k in HERO)HERO[k].root.visible=false;P.x=-1.2;P.z=8;P.y=0;P.ry=.6;for(const k in NPC){NPC[k].r.root.visible=true;placeNPC(k,true);}}
function finish(why){if(!S||S.phase==='over')return;const won=why==='win';S.phase='over';cine=null;dlg=null;panel=null;$('dlg').hidden=true;$('panel').hidden=true;const Df=D(),left=Math.max(0,S.limit-S.t);
 const lit=litCount(W),zs=nZones(),cs=nSuits(),qs=nQuests(),mc=nMet(),gs=S.gsc.filter((g,i)=>S.grades[i]).reduce((a,b)=>a+b,0);
 const pts=Math.round((lit*120+zs*400+cs*350+qs*300+mc*80+S.treatsAll*15+(S.boss?2500:0)+gs*4+(won?Math.round(left)*6:0))*Df.pts);
 const stars=won?1+(cs>=3?1:0)+(zs===4&&qs>=3?1:0):0;const tok=3+stars*3+(won?2:0);
 const gl=S.grades.filter(Boolean),avg=gl.length?'SABC'[Math.round(gl.reduce((a,g)=>a+'SABC'.indexOf(g),0)/gl.length)]:'-';
 if(!S.awarded&&!isDone(S.run)){S.awarded=1;addRound(tok,won);saveBest(ID,pts);markDone(S.run);}clearSave();
 lastAward={pts,won,stars,why,time:fmtT(S.t),limit:fmtT(S.limit),left:fmtT(left),lit,zones:zs,suits:cs,quests:qs,met:mc,treats:S.treatsAll,grade:avg,boss:S.boss,diff:Df.n,tok,assist:S.assist};
 setTimeout(()=>{if(!S||S.phase!=='over')return;app='over';const L=lastAward;$('hud').hidden=true;$('bhud').hidden=true;$('lose').hidden=true;document.body.classList.remove('playing');
  $('ores').textContent=won?'THE PARADE BEGINS':'THE BELL RANG IN THE DARK';$('ores').className='res '+(won?'w':'l');$('oeye').textContent=`FESTIVAL NIGHT · ${L.diff}${L.assist?' · AUTO-TIMING':''}`;
  $('owhy').textContent=won?(stars===3?'A PERFECT FESTIVAL NIGHT':stars===2?'A LOVELY FESTIVAL NIGHT':'THE STREET GLOWS AGAIN'):'THE CLOCK RAN OUT BEFORE THE STREET WAS LIT';
  document.querySelectorAll('#ostars i').forEach((s,i)=>s.className=i<stars?'on':'');const cell=(v,l,hl)=>`<div class="${hl?'hl':''}"><b>${v}</b><span>${l}</span></div>`;
  $('otable').innerHTML=cell(L.time,'TIME USED · OF '+L.limit,1)+cell(L.lit+'/'+NPOST,'LANTERNS LIT',L.lit===NPOST)+cell(L.zones+'/4','DISTRICTS',L.zones===4)+cell(L.suits+'/4','COSTUMES',L.suits>=3)+cell(L.quests+'/5','FAVOURS',L.quests>=3)+cell(L.treats,'TREATS')+cell(L.grade,'BATTLE GRADE',L.grade==='S'||L.grade==='A')+cell(L.boss?'YES':'NO','SNUFFER BEATEN',L.boss);
  $('otok').innerHTML=`POINTS <b>${L.pts}</b> · ${'★'.repeat(stars)||'NO STARS'} (${stars}/3) · +${L.tok} TOKENS · BEST ${bestScore(ID)}`;$('over').hidden=false;snd.play(won?'win':'lose');},FAST?0:won?600:900);}
/* ================= residents ================= */
function npcState(k){if(app==='menu'||(S&&S.boss))return k==='juno'?'dance':k==='teo'?'play':'cheer';if(!S)return'idle';
 if(k==='fern')return S.zones[0]?'ladle':'worry';if(k==='juno')return S.zones[2]?'cheer':'sit';if(k==='mira')return S.cat===2?'idle':'worry';if(k==='sol')return S.zones[0]?'ladle':'idle';return'idle';}
function placeNPC(k,snap){const n=NPC[k],h=RES[k].home;n.x=h[0];n.z=h[1];n.y=k==='juno'&&npcState(k)==='sit'?.48:ground(h[0],h[1])??0;if(k==='juno'&&npcState(k)==='sit'){n.x=3.75;n.z=-5.2;}n.ry=n.x<0?Math.PI/2:-Math.PI/2;}
function updateNPC(dt){for(const k in NPC){const n=NPC[k],r=n.r;let st=npcState(k);const talking=dlg&&dlg.id===k;
  if(k==='juno'){const sit=st==='sit';n.y=sit?.48:0;if(!sit){n.x=damp(n.x,3.4,2,dt);}}
  if(talking){n.ry=dampAng(n.ry,Math.atan2(P.x-n.x,P.z-n.z),8,dt);st='talk';}
  else if(st!=='sit'){const fp=Math.hypot(P.x-n.x,P.z-n.z)<5&&app==='play';n.ry=dampAng(n.ry,fp?Math.atan2(P.x-n.x,P.z-n.z):(n.x<0?Math.PI/2:-Math.PI/2),3,dt);}else n.ry=dampAng(n.ry,-Math.PI/2,6,dt);
  r.root.position.set(n.x,n.y,n.z);r.root.rotation.y=n.ry;pose(r,dt,st,0,{hold:k==='juno'});
  if(k==='teo'&&r.box)r.box.visible=st==='play'&&!talking;if(k==='juno')r.lanMat.userData.U.uGlow.value=S&&S.zones[2]||app==='menu'?2:.15;}}
/* ================= cinematics ================= */
function updateCine(dt){const c=cine;c.t+=dt;const k=c.t/c.dur;
 if(c.kind==='assemble'){const C=COSTUMES[c.suit],steps=[.25,.5,.75];const on={};C.parts.forEach((p,i)=>{});
  const pn={light:['cLightHelm','cLightBody','cLightShield'],robo:['cRoboHead','cRoboBody','cRoboArm'],drag:['cDragHead','cDragBody','cDragWing'],owl:['cOwlHead','cOwlBody','cOwlWing']}[c.suit];
  pn.forEach((p,i)=>{on[p]=k>=steps[i];if(k>=steps[i]&&c.step<=i){c.step=i+1;burst(P.x,P.y+1.2,P.z,30,3,['#ffd27a','#c79a62','#ffffff'],.4,.8);snd.play('whoosh');}});wren.setCostume(c.suit,on);
  if(k>=1){cine=null;S.suits[c.suit]=1;S.wear=c.suit;wren.setCostume(c.suit);flash();snd.play('assemble');banner(C.n,'FIELD ABILITY · '+C.field+' · BATTLE FORM · '+C.hero,3.2);note(C.fieldD.charAt(0).toUpperCase()+C.fieldD.slice(1)+'. Press 1-4 to change costume.','good');save();}}
 else if(c.kind==='victory'){if(k>=1){cine=null;endVictory();}}
 else if(c.kind==='district'){ZL[c.zone]=sstep(0,1,k);setLight(W,ZL,LOFTL);const n=litCount(W);if(n!==c.n){if(c.n!==undefined)snd.play('relight',n%5);c.n=n;}
  if(k>=1){cine=null;ZL[c.zone]=1;setLight(W,ZL,LOFTL);const Z=ZONES[c.zone];banner(Z.n+' GLOWS',`LANTERNS ${litCount(W)}/${NPOST} · THE SNUFFER GROWS WEAKER`,2.6);
   if(c.zone===2&&S.q.canal===1)S.q.canal=2;if(c.zone===3&&S.q.plaza===1)S.q.plaza=2;save();}}
 else if(c.kind==='relight'){for(let z=0;z<4;z++)ZL[z]=Math.max(ZL[z],sstep(.05,.9,k));LOFTL=sstep(0,.5,k);setLight(W,ZL,LOFTL);const n=litCount(W);if(n!==c.n){if(c.n!==undefined)snd.play('relight',n%5);c.n=n;}
  if(k>=1){cine=null;for(let z=0;z<4;z++)ZL[z]=1;LOFTL=1;setLight(W,ZL,LOFTL);note('The whole street is lit! Ring the parade bell in the plaza.','good');banner('THE STREET GLOWS','RING THE PARADE BELL IN THE PLAZA',3);save();}}
 else if(c.kind==='parade'){if(opt.fx&&Math.random()<dt*14){const x=rnd(-6,4),z=rnd(-34,-26);burst(x,rnd(4,8),z,8,3,['#ff6a5a','#ffd040','#6ae0ff','#ff9ad8'],.35,1.4,{grav:2});}
  if(k>=1){cine=null;finish('win');}}}
/* ================= camera ================= */
let camSnap=true,camFix=null;const camOff=new V3(0,8,8.4);const camPos=new V3(),camLook=new V3(),tmpV=new V3();
function cameraUpdate(dt){let pos,look;const portrait=camera.aspect<1,far=portrait?1.45:1;
 if(camFix){pos=camFix[0];look=camFix[1];}
 else if(app==='menu'){const t=menuT*.05;pos=new V3(Math.sin(t)*2.5,7.5,26-((menuT*1.1)%50));look=new V3(0,2,pos.z-14);}
 else if(S&&S.phase==='battle'&&curPack){const hp=curPack.heroHome,f=curPack.home[1%curPack.home.length];
  if(curPack.boss){pos=portrait?new V3(1,16,-19.6):new V3(1.4,11.6,-22.4);look=new V3(12.4,5.6,-20.4);}
  else{const mx=(hp.x+f.x)/2,mz=(hp.z+f.z)/2;pos=portrait?new V3(mx+1.6,9.6,mz+12.5):new V3(mx+2.6,4.4,mz+9.2);look=new V3(mx-.3,1.35,mz-.8);}}
 else if(cine&&cine.kind==='relight'){const k=cine.t/cine.dur;pos=new V3(lerp(14,2,k),lerp(13,15,k),lerp(-12,18,k));look=new V3(lerp(10,0,k),lerp(4,1,k),lerp(-24,-4,k));}
 else if(cine&&cine.kind==='district'){const c=ZONES[cine.zone].c,k=cine.t/cine.dur;pos=new V3(c[0]+lerp(3,5,k),lerp(6,9,k),c[1]+lerp(9,12,k));look=new V3(c[0],2.2,c[1]-2);}
 else if(cine&&cine.kind==='parade'){const k=cine.t/cine.dur;pos=new V3(lerp(4,1,k),lerp(7,10,k),-18+k*3);look=new V3(-3,2.5,-31);}
 else if(cine&&cine.kind==='assemble'){const a=-Math.PI/2+Math.sin(cine.t*1.3)*.5;pos=new V3(P.x+Math.sin(a)*3.6,P.y+1.9,P.z+Math.cos(a)*3.6+.5);look=new V3(P.x,P.y+.8,P.z);}
 else{const zoom=dlg||panel?.75:1,side=P.x<-6.3?1:P.x>6.3||P.y>1.2?-1:0,plaza=P.z<-26.2&&side===0?1:0;
  camOff.x=damp(camOff.x,side*6.4,2.2,dt);camOff.y=damp(camOff.y,side?9.5:plaza?10:7.4,2.2,dt);camOff.z=damp(camOff.z,side?1:plaza?7.5:8.2,2.2,dt);
  pos=new V3(P.x*(side?1:.75)+camOff.x*far*zoom,P.y+camOff.y*far*zoom,P.z+camOff.z*far*zoom);look=new V3(P.x*(side?1:.88),P.y+1,P.z-(side?.4:2.2));}
 if(camSnap){camPos.copy(pos);camLook.copy(look);camSnap=false;}else{const k=1-Math.exp(-dt*(S&&S.phase==='battle'?3:5));camPos.lerp(pos,k);camLook.lerp(look,k);}
 camera.position.copy(camPos);if(shake>0){camera.position.x+=rnd(-1,1)*shake*.3;camera.position.y+=rnd(-1,1)*shake*.3;shake=Math.max(0,shake-dt*1.6);}camera.lookAt(camLook);
 const fov=portrait?58:46;if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
 moon.target.position.set(camLook.x,0,camLook.z);moon.position.set(camLook.x-14,30,camLook.z-8);}
/* ================= lights: pick the strongest lit sources near the focus ================= */
const SRC=[];W.L.forEach((l,i)=>{if(l.post||l.stall)SRC.push({p:new V3(l.x,l.post?3.2:l.y-.2,l.z),f:()=>W.lan.litArr[i],c:l.stall?0xffb050:0xffb868,I:l.stall?9:11});});
W.pumpkins.forEach((p,i)=>SRC.push({p:new V3(p.x,p.y+.6,p.z),f:()=>W.pumpA.array[i],c:0xff9a30,I:5}));
SRC.push({p:new V3(8.8,2.7,5.5),f:()=>1,c:0xffc080,I:14},{p:W.firePit.clone().add(new V3(0,.6,0)),f:()=>W.restore>0?1:0,c:0xff8a40,I:12},{p:new V3(-4.5,3.6,-32),f:()=>W.whaleM.emissiveIntensity>.4?1:0,c:0x80c0ff,I:12});
function assignLights(){const fx=camLook.x,fz=camLook.z;for(const s of SRC)s.v=s.f()*s.I/(1+((s.p.x-fx)**2+(s.p.z-fz)**2)/240);
 const top=SRC.filter(s=>s.v>.02).sort((a,b)=>b.v-a.v).slice(0,LIGHTS.length);LIGHTS.forEach((l,i)=>{const s=top[i];if(!s){l.intensity=0;return;}l.position.copy(s.p);l.color.setHex(s.c);l.intensity=s.f()*s.I*(opt.fx?1+Math.sin(W.t*9+i*2)*.04:1);});}
/* ================= per-frame street update ================= */
function updateStreet(dt,pad){if(cine||dlg||panel){P.abil=false;return;}
 let mx=0,mz=0;const k=I.keys;if(k.KeyW||k.ArrowUp)mz-=1;if(k.KeyS||k.ArrowDown)mz+=1;if(k.KeyA||k.ArrowLeft)mx-=1;if(k.KeyD||k.ArrowRight)mx+=1;mx+=touch.x;mz+=touch.z;if(pad){mx+=pad.x;mz+=pad.z;}
 const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}
 const held=!!(k.KeyQ||k.KeyF||touch.abil||(pad&&pad.abil));P.abil=held&&['light','drag','owl'].includes(S.wear);const spd=(P.abil?2.2:5.2)*Math.min(1,l);
 if(P.pushT>0){P.pushT-=dt;}
 if(l>.08){movePlayer(dt,mx,mz,spd/Math.max(.01,Math.min(1,l)));P.ry=dampAng(P.ry,Math.atan2(mx,mz),P.abil?5:14,dt);P.spd=spd;P.stepT+=dt*spd;if(P.stepT>1.6){P.stepT=0;snd.play('step');}}else{P.spd=0;const g=ground(P.x,P.z);if(g!==null)P.y=damp(P.y,g,18,dt);}
 const fwd=(x,z,maxD,maxA)=>{const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz),a=Math.abs(angDiff(P.ry,Math.atan2(dx,dz)));return d<maxD&&a<maxA;};
 // lighthouse beam on the knot
 if(P.abil&&S.wear==='light'&&!S.gate){const dx=KNOT.x-P.x,dz=KNOT.z-P.z,d=Math.hypot(dx,dz),a=Math.abs(angDiff(P.ry,Math.atan2(dx,dz)));if(d<8.5&&a<1.1&&P.y<1.5)P.ry=dampAng(P.ry,Math.atan2(dx,dz),3,dt);
  if(d<8&&a<.6&&P.y<1.5){S.knot=Math.min(1,S.knot+dt/D().knot);if(Math.random()<dt*8)snd.play('knot');if(Math.random()<dt*30)burst(KNOT.x+rnd(-.6,.6),1.2+rnd(-.5,.5),KNOT.z+rnd(-.6,.6),2,2,['#d8a0ff','#fff0a0'],.3,.6);
   if(S.knot>=1){S.gate=1;W.knot.visible=false;puff(KNOT.x,1,KNOT.z,30,'#5a3a8a',2,1.6);burst(KNOT.x,1.2,KNOT.z,80,5,['#fff0a0','#d8a0ff','#ffffff'],.5,1.2);snd.play('untie');banner('THE KNOT IS UNTIED','THE LOFT STAIRS ARE OPEN',2.6);note('Climb the stairs to the loft roof. The Grand Snuffer is waiting.','good');save();}}
  else S.knot=Math.max(0,S.knot-dt*.25);}else if(!S.gate)S.knot=Math.max(0,S.knot-dt*.25);
 // dragon breath lights pumpkins
 if(P.abil&&S.wear==='drag'){const mouth=new V3(P.x+Math.sin(P.ry)*.5,P.y+1.05,P.z+Math.cos(P.ry)*.5);if(Math.random()<dt*40)stream(mouth,mouth.clone().add(new V3(Math.sin(P.ry)*2.5,-.4,Math.cos(P.ry)*2.5)),2,['#ff8a30','#ffd060'],.35,1);if(Math.random()<dt*5)snd.play('breath');
  W.pumpkins.forEach((p,i)=>{if(S.pump[i])return;if(fwd(p.x,p.z,3.6,.7)){p.lit=(p.lit||0)+dt/.9;setPumpkin(W,i,Math.min(.6,p.lit*.6));if(p.lit>=1){S.pump[i]=1;setPumpkin(W,i,1);burst(p.x,p.y+.6,p.z,40,3,['#ffd060','#ff8a30'],.45,.9);addTreats(3,'The pumpkin glows, and there are treats inside!',p.x,p.y+1.4,p.z);save();}}});}
 // owl sight reveals hidden stashes
 sightT=damp(sightT,P.abil&&S.wear==='owl'?1:0,6,dt);document.body.classList.toggle('sight',sightT>.3);
 if(sightT>.5)W.stash.forEach((s,i)=>{if(!S.stash[i]&&!s.seen&&Math.hypot(s.x-P.x,s.z-P.z)<11){s.seen=1;s.g.visible=true;snd.play('reveal');note('Your owl eyes spot a hidden stash!','good');}});
 // candies and stashes picked up by walking over them
 W.candy.forEach((c,i)=>{if(!S.candy[i]&&Math.hypot(c.x-P.x,c.z-P.z)<1&&P.y<1){S.candy[i]=1;hideCandy(W,i);addTreats(1,null,c.x,1.4,c.z);burst(c.x,.6,c.z,12,2,['#ff9ad8','#ffd27a'],.3,.5);}});
 // shadow packs: touching one starts a battle (with a costume) or pushes the kid back
 for(const p of PK){if(S.zones[p.def.zone]||p.cool>0)continue;const pp=packPos(p),d=Math.hypot(pp.x-P.x,pp.z-P.z);if(d<2.3&&P.y<1){
  if(!nSuits()){if(P.pushT<=0){P.pushT=1.5;const dx=P.x-pp.x,dz=P.z-pp.z,l2=Math.hypot(dx,dz)||1;P.x+=dx/l2*1.6;P.z+=dz/l2*1.6;snd.play('puff');puff(P.x,1,P.z,10,'#5a4a7a',1,1);note('The shadows huff you back! You need a costume to face them. Ask Teodor.','bad');}}
  else{startBattle(p);return;}}}
 if(S.gate&&nSuits()&&!S.boss&&P.y>3.9&&P.z<-15.2){startBattle(BOSS_PK);return;}
 near=findNear();}
function updatePacks(dt){const t=W.t;for(const p of PK){if(p.cool>0)p.cool-=dt;const vis=p.rigs.some(r=>r.root.visible);if(!vis)continue;const inB=curPack===p&&S&&S.phase==='battle';
  if(!inB&&!(cine&&cine.kind==='victory'&&curPack===p)){const c=ZONES[p.def.zone].c;p.x=c[0]+Math.sin(t*.27+p.i)*2.2;p.z=c[1]+Math.cos(t*.21+p.i*2)*1.6;}
  p.rigs.forEach((r,i)=>{if(r.flee>0){r.flee+=dt;r.root.position.y+=dt*3;r.root.position.x+=dt*(i-1)*3;r.root.rotation.y+=dt*4;if(r.flee>2.6)r.root.visible=false;animFoe(r,dt);return;}
   if(!inB){const a=t*.6+i*2.1,rr=i?1.3:0;r.root.position.set(p.x+Math.cos(a)*rr,ground(p.x,p.z)??0,p.z+Math.sin(a)*rr);r.root.rotation.y=dampAng(r.root.rotation.y,Math.atan2(P.x-r.root.position.x,P.z-r.root.position.z),3,dt);animFoe(r,dt,{blow:Math.sin(t*.8+i)>.85});}});}
 for(const r of BOSS_PK.rigs){if(!r.root.visible)continue;if(curPack===BOSS_PK)continue;if(r.flee>0){r.flee+=dt;r.root.position.y+=dt*3;r.root.rotation.y+=dt*4;if(r.flee>3)r.root.visible=false;}else if(app==='play'){r.root.rotation.y=dampAng(r.root.rotation.y,Math.atan2(P.x-r.root.position.x,P.z-r.root.position.z),2,dt);}animFoe(r,dt);}}
/* ================= battle frame update ================= */
const MELEE={bash:1,piston:1,claw:1,talon:1,tail:1};
function updateBattle(dt){if(!B)return;B.step(dt);battleEvents();if(!B)return;const pk=curPack,hr=hero,ring=B.ring;const home=pk.heroHome;let goal=home.clone(),st='ready',sp=0;
 if(act&&act.k!=='foe'&&(B.phase==='act'||(ring&&ring.kind==='atk')||B.phase==='resolve')&&act.tgt!==undefined){const m=B.moves.find(m=>m.k===act.k);
  if(m&&MELEE[act.k]&&act.tgt>=0){const tp=foePos(act.tgt);const k=ring&&ring.kind==='atk'?Math.min(1,ring.t/ring.dur*1.3):1,dv=tp.clone().sub(home).setY(0).normalize();goal.lerpVectors(home,tp.clone().addScaledVector(dv,-1.9),k);goal.y=home.y;st='strike';sp=ring?ring.t/ring.dur:1;}
  else if(m&&m.tgt==='self')st=m.fx==='guard'?'guard':'cast';else if(m)st='cast';}
 if(B.phase==='foe'||B.phase==='windup')st=hr.guarding?'guard':'ready';if(hr.hurt>0){hr.hurt-=dt;st='hurt';}if(hr.win||B.over==='win')st='win';
 hr.root.position.x=damp(hr.root.position.x,goal.x,10,dt);hr.root.position.z=damp(hr.root.position.z,goal.z,10,dt);hr.root.position.y=home.y;
 const tf=B.foes[tgt]&&B.foes[tgt].alive?foePos(tgt):foePos(B.alive[0]?B.alive[0].i:0);hr.root.rotation.y=dampAng(hr.root.rotation.y,Math.atan2(tf.x-hr.root.position.x,tf.z-hr.root.position.z),6,dt);
 pose(hr,dt,st,0,{p:sp});hr.light.intensity=3+B.hero.glow*.8;hr.mat.userData.U.uGlow.value=1+B.hero.glow*.25+Math.sin(W.t*5)*.1;hr.mat.userData.U.uFlash.value=hr.hurt>0?hr.hurt*1.5:0;
 // the lighthouse sweep / owl moonbeam / robot static beam visual
 const beamOn=act&&(act.k==='sweep')&&ring&&ring.kind==='atk';hbeamM.opacity=damp(hbeamM.opacity,beamOn?.4:0,8,dt);hbeam.visible=hbeamM.opacity>.01;
 if(hbeam.visible){hbeam.position.set(hr.root.position.x,hr.root.position.y+2.4,hr.root.position.z);hbeam.rotation.set(.12,hr.root.rotation.y+Math.sin(W.t*4)*.5,0,'YXZ');}
 if(act&&act.k==='ember'&&ring&&!ring.res&&Math.random()<dt*30){const hp=hr.root.position,f=new V3(hp.x+Math.sin(hr.root.rotation.y)*.8,hp.y+2.3,hp.z+Math.cos(hr.root.rotation.y)*.8);stream(f,f.clone().add(new V3(Math.sin(hr.root.rotation.y)*3,-1,Math.cos(hr.root.rotation.y)*3)),3,['#ff8a30','#ffd060'],.5,1);}
 if(act&&act.k==='static'&&ring&&!ring.res&&Math.random()<dt*20){const hp=hr.root.position;burst(hp.x,hp.y+2,hp.z,3,4,['#8ad0ff','#ffffff'],.25,.3);}
 // foes: the attacker lunges toward the hero during its ring
 pk.rigs.forEach((r,i)=>{const f=B.foes[i];let g=pk.home[i];if(act&&act.k==='foe'&&act.i===i&&(B.phase==='foe'||B.phase==='windup'||(ring&&ring.kind==='def')))g=home.clone().addScaledVector(pk.home[i].clone().sub(home).setY(0).normalize(),r.k==='snuffer'?3.2:2.2);
  if(r.flee>0){r.flee+=dt;r.root.position.y+=dt*3;r.root.position.x+=dt*(i-1)*3;r.root.rotation.y+=dt*4;if(r.flee>2.5)r.root.visible=false;}
  else if(f&&f.alive){r.root.position.x=damp(r.root.position.x,g.x,6,dt);r.root.position.z=damp(r.root.position.z,g.z,6,dt);r.root.position.y=pk.home[i].y;r.root.rotation.y=dampAng(r.root.rotation.y,Math.atan2(hr.root.position.x-r.root.position.x,hr.root.position.z-r.root.position.z),6,dt);}
  const blow=act&&act.k==='foe'&&act.i===i&&ring&&ring.kind==='def';animFoe(r,dt,{blow,inhale:f&&f.charged});
  if(blow&&Math.random()<dt*20)puff(r.root.position.x,r.root.position.y+1,r.root.position.z,1,'#c0b8d8',.9,.8);});}
/* ================= HUD ================= */
let hudSig='',menuSig='';
function objective(){if(!S.met.fern)return['Talk to Granny Fern at the dumpling stall','fern'];if(!S.blueprint)return['Ask Teodor in his workshop for a plan','teo'];
 if(!nSuits()){const n=nParts('light');return n<3?['Find the lighthouse parts ('+n+'/3)','part']:['Build the lighthouse at Teodor\'s workbench','bench'];}
 if(S.boss)return['Ring the parade bell in the plaza','bell'];
 if(nZones()<2)return['Chase the shadows from the street ('+nZones()+'/4 districts)','pack'];
 if(!S.gate)return['Untie the gloom knot on the loft stairs with the lighthouse beam','knot'];
 return['Climb to the loft roof and beat the Grand Snuffer','loft'];}
function markerTarget(){const[,k]=objective(),m=D().marker;if(m===0)return null;
 if(k==='part'){let best=null,bd=1e9;for(const p of COSTUMES.light.parts){if(S.parts[p]||(m===1&&!S.hint[p]))continue;const[x,z]=PARTS[p].pos,d=Math.hypot(x-P.x,z-P.z);if(d<bd){bd=d;best={x,y:(ground(x,z)??0)+1.8,z,l:PARTS[p].n};}}return best;}
 if(k==='fern'||k==='teo'){const n=NPC[k];return{x:n.x,y:(n.y||0)+2.3,z:n.z,l:RES[k].n};}
 if(k==='pack'){let best=null,bd=1e9;for(const p of PK){if(S.zones[p.def.zone])continue;const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<bd){bd=d;best={x:p.x,y:2.6,z:p.z,l:ZONES[p.def.zone].n};}}return best;}
 if(k==='bench')return{x:BENCH.x,y:2,z:BENCH.z,l:'WORKBENCH'};if(k==='knot')return{x:KNOT.x,y:2.6,z:KNOT.z,l:'GLOOM KNOT'};if(k==='loft')return{x:11.6,y:6.5,z:-19,l:'LOFT ROOF'};if(k==='bell')return{x:BELL.x,y:4.3,z:BELL.z,l:'PARADE BELL'};return null;}
function hud(){if(!S)return;const left=S.limit-S.t;$('clock').textContent=fmtT(left);$('clockBar').style.width=(cl(left/S.limit,0,1)*100).toFixed(1)+'%';$('clockw').classList.toggle('warn',left<60&&!S.boss);
 const lit=litCount(W);const sig=[JSON.stringify(S.parts),nMet(),S.blueprint,JSON.stringify(S.suits),S.wear,S.gate,S.boss,lit,S.treats,JSON.stringify(S.q),S.letters.join(),S.cat,S.loaf,S.zones.join(),JSON.stringify(S.items),S.tape].join('|');if(sig!==hudSig){hudSig=sig;const[o]=objective();$('objMain').textContent=o;
  $('lanterns').textContent='LANTERNS '+lit+'/'+NPOST;$('treats').innerHTML='🍬 '+S.treats;
  const it=[];for(const q of QUEST_ORDER){const st=S.q[q];if(!st)continue;let t=QUESTS[q].n;if(q==='post'&&st===1)t+=' ('+S.letters.filter(Boolean).length+'/3)';if(st===2||(q==='loaf'&&S.loaf===2&&st===1))t='Tell '+RES[QUESTS[q].giver].n.split(' ').pop().replace(/^./,c=>c)+': done!';it.push([t,st===3]);}
  it.push(['Districts lit ('+nZones()+'/4)',nZones()===4]);if(nSuits())it.push(['Costumes made ('+nSuits()+'/4)',nSuits()===4]);
  $('objList').innerHTML=it.slice(-6).map(([t,d])=>`<li class="${d?'done':''}">${d?'✓':'○'} ${t}</li>`).join('');
  $('suits').innerHTML=COSTUME_ORDER.map((k,i)=>{const C=COSTUMES[k],have=S.suits[k],n=nParts(k);return`<button data-k="${k}" class="${have?'have':''} ${S.wear===k?'on':''}" style="--c:${C.col}" title="${C.n}"><kbd>${i+1}</kbd><b>${C.n}</b><span>${have?C.field:n+'/3 PARTS'}</span></button>`;}).join('');
  $('suits').querySelectorAll('button').forEach(b=>b.onclick=()=>{snd.init();wear(b.dataset.k);});
  $('bBeam').hidden=!['light','drag','owl'].includes(S.wear);$('bBeam').querySelector('b').textContent=S.wear?COSTUMES[S.wear].field:'';$('bSuit').hidden=nSuits()<2;}
 $('suits').style.visibility=dlg||panel?'hidden':'';
 const pr=$('prompt');if(near&&!dlg&&!cine&&!panel&&S.phase==='street'){const t=(near.deny?'':'<kbd>E</kbd>')+near.label;if(pr.innerHTML!==t)pr.innerHTML=t;pr.hidden=false;pr.classList.toggle('no',!!near.deny);}else pr.hidden=true;
 const bw=$('beamw');if(!S.gate&&S.wear==='light'&&(P.abil||S.knot>0)&&S.phase==='street'){bw.hidden=false;$('beamBar').style.width=(S.knot*100).toFixed(0)+'%';$('beamL').textContent=S.knot>0?'UNTYING THE KNOT · '+Math.round(S.knot*100)+'%':'AIM AT THE GLOOM KNOT';}else bw.hidden=true;}
function battleHud(){if(!B)return;const H=B.hero;$('heroN').textContent=COSTUMES[H.form].hero;$('heroHpT').textContent=H.hp+'/'+H.max+' HP';const hp=$('heroHp');hp.style.width=(H.hp/H.max*100)+'%';hp.classList.toggle('low',H.hp<H.max*.3);
 $('glowPips').innerHTML=Array.from({length:HERO_GLOW[1]},(_,i)=>`<i class="${i<H.glow?'on':''}"></i>`).join('');$('glowT').textContent=H.glow+'/'+HERO_GLOW[1];
 $('heroSt').textContent=[H.buff>0?'OVERCLOCK '+H.buff:'',H.sticky>0?'STICKY INK':'',H.tape?'TAPE +'+H.tape:''].filter(Boolean).join(' · ');
 const sig=[B.phase,H.glow,H.hp,H.form,tgt,battleSel,B.foes.map(f=>f.alive).join(),B.items.dumpling,B.items.bun].join();if(sig!==menuSig){menuSig=sig;
  $('moves').classList.toggle('wait',B.phase!=='menu');const tf=B.foes[tgt];$('tgtL').textContent=B.phase==='menu'?'TARGET: '+(tf&&tf.alive?tf.n:'-')+' · ◀ ▶ OR CLICK A FOE':B.ring?(B.assist?'AUTO-TIMING WILL PRESS FOR YOU':'PRESS SPACE / TAP WHEN THE RING CLOSES'):'...';
  $('mlist').innerHTML=B.moves.map((m,i)=>`<button data-i="${i}" class="${B.can(i)?'':'no'} ${i===battleSel?'sel':''}"><kbd>${i+1}</kbd><b>${m.n}</b><em>${m.cost?m.cost+' GLOW':'FREE'}${m.rings>1?' · '+m.rings+' RINGS':''}</em><span>${m.d}</span></button>`).join('');
  $('mlist').querySelectorAll('button').forEach(b=>b.onclick=()=>{snd.init();doMove(+b.dataset.i);});
  const o=owned().filter(k=>k!==H.form);$('mextra').innerHTML=`<button data-a="dumpling" class="${B.canItem('dumpling')?'':'no'}"><kbd>5</kbd>DUMPLING ×${B.items.dumpling}</button><button data-a="bun" class="${B.canItem('bun')?'':'no'}"><kbd>6</kbd>HONEY BUN ×${B.items.bun}</button>`+o.map(k=>`<button data-s="${k}" style="--c:${COSTUMES[k].col}" class="${B.phase==='menu'?'':'no'} sw"><kbd>C</kbd>→ ${COSTUMES[k].hero}</button>`).join('');
  $('mextra').querySelectorAll('button').forEach(b=>b.onclick=()=>{snd.init();if(b.dataset.a)doItem(b.dataset.a);else doSwap(b.dataset.s);});}
 const tg=$('tags');if(tg.children.length!==B.foes.length){tg.innerHTML=B.foes.map(f=>`<div data-i="${f.i}"><b></b><div class="hp"><i></i></div><span class="t"></span><div class="warn"></div></div>`).join('');tg.querySelectorAll('div[data-i]').forEach(d=>d.onclick=()=>{const i=+d.dataset.i;if(B&&B.foes[i].alive){tgt=i;menuSig='';snd.play('ui');}});}
 B.foes.forEach((f,i)=>{const d=tg.children[i],r=foeRig(i),p=r.root.position.clone();p.y=foeTop(i)+.35;p.project(camera);d.style.left=((p.x+1)/2*innerWidth)+'px';d.style.top=((1-p.y)/2*innerHeight)+'px';
  d.querySelector('b').textContent=f.n;d.querySelector('.hp i').style.width=(f.hp/f.max*100)+'%';d.querySelector('.t').textContent=f.alive?f.hp+'/'+f.max+(f.burn?' 🔥':'')+(f.stun?' ✦':'')+(f.weak?' ♪':''):'GONE';d.className=(f.alive?'':'out')+(i===tgt&&f.alive?' tg':'')+(f.boss?' boss':'');
  d.querySelector('.warn').textContent=f.charged?(f.boss?'CUP RAISED · NEXT: THE CUP COMES DOWN':'INHALING · NEXT: BIG HUFF'):'';});}
/* ================= overlay: markers, name tags, timing rings, floats ================= */
function proj(x,y,z){const v=tmpV.set(x,y,z).project(camera);return{x:(v.x+1)/2*innerWidth,y:(1-v.y)/2*innerHeight,in:v.z<1&&v.z>-1};}
function fresh(id){if(!S.met[id])return true;const q=RES[id].quest;if(q&&(S.q[q]===2||(q==='loaf'&&S.loaf===2&&S.q.loaf===1)))return true;if(id==='mira'&&S.cat===1)return true;if(id==='ivo'&&S.loaf===1)return true;const p2=ph();return S.talk[id][p2]<RES[id].lines[p2].length;}
function overlay(dt){const dpr=ov.width/innerWidth;ox.setTransform(dpr,0,0,dpr,0,0);ox.clearRect(0,0,innerWidth,innerHeight);if(app!=='play'||noHud)return;ox.textAlign='center';ox.textBaseline='middle';
 if(S&&S.phase==='street'&&!cine){
  for(const id of RES_ORDER){const n=NPC[id],d=Math.hypot(n.x-P.x,n.z-P.z);if(d>11||(dlg&&dlg.id===id))continue;const p=proj(n.x,(n.y||0)+(id==='juno'?1.55:2.15),n.z);if(!p.in)continue;const a=cl((11-d)/3,0,1);
   const fr=fresh(id),shop=RES[id].shop;ox.globalAlpha=a;ox.font='400 15px Anton, Impact, sans-serif';const tw=ox.measureText(RES[id].n).width+18+(fr?18:0)+(shop?18:0);
   ox.fillStyle='rgba(20,14,26,.78)';ox.beginPath();ox.roundRect(p.x-tw/2,p.y-12,tw,24,12);ox.fill();ox.fillStyle=RES[id].col;ox.fillRect(p.x-tw/2+8,p.y-1,4,4);ox.fillStyle='#fff';ox.fillText(RES[id].n,p.x+(fr?-6:2)-(shop?9:0),p.y+1);
   if(shop){ox.font='13px sans-serif';ox.fillText('🍬',p.x+tw/2-(fr?31:13),p.y+1);}
   if(fr){ox.fillStyle='#ffb347';ox.beginPath();ox.arc(p.x+tw/2-13,p.y,8,0,6.283);ox.fill();ox.fillStyle='#1e1408';ox.font='700 12px JetBrains Mono, monospace';ox.fillText('!',p.x+tw/2-13,p.y+1);}ox.globalAlpha=1;}
  const sight=sightT>.3;
  for(const k of PART_KEYS){const pt=PARTS[k];if(S.parts[k]||!pt.pos||(pt.crate&&!S.crate))continue;const[x,z]=pt.pos,d=Math.hypot(x-P.x,z-P.z);if(d>(sight?16:6))continue;const p=proj(x,(ground(x,z)??0)+1.6,z);if(!p.in)continue;ox.globalAlpha=sight?1:cl((6-d)/2,0,1);ox.font='400 13px Anton, Impact, sans-serif';ox.fillStyle='#ffd27a';ox.fillText('✦ '+pt.n+' ✦',p.x,p.y);ox.globalAlpha=1;}
  // shadow packs: a warning label
  for(const p of PK){if(S.zones[p.def.zone])continue;const d=Math.hypot(p.x-P.x,p.z-P.z);if(d>14)continue;const q=proj(p.x,2.4,p.z);if(!q.in)continue;ox.globalAlpha=cl((14-d)/4,0,1);ox.font='400 13px Anton, Impact, sans-serif';ox.fillStyle='#d8a0ff';ox.fillText('☾ '+p.def.n+(nSuits()?' · WALK INTO THEM TO FIGHT':' · NEED A COSTUME'),q.x,q.y);ox.globalAlpha=1;}
  const m=markerTarget();if(m){const bobY=Math.sin(W.t*3)*6;const v=tmpV.set(m.x,m.y,m.z).project(camera);let sx=(v.x+1)/2*innerWidth,sy=(1-v.y)/2*innerHeight;const behind=v.z>1,off=behind||sx<30||sx>innerWidth-30||sy<70||sy>innerHeight-40;
   const d=Math.hypot(m.x-P.x,m.z-P.z);if(off){if(behind){sx=innerWidth-sx;sy=innerHeight-30;}sx=cl(sx,36,innerWidth-36);sy=cl(sy,90,innerHeight-50);const a=Math.atan2(sy-innerHeight/2,sx-innerWidth/2);
    ox.save();ox.translate(sx,sy);ox.rotate(a);ox.fillStyle='#ffb347';ox.beginPath();ox.moveTo(16,0);ox.lineTo(-6,-11);ox.lineTo(-6,11);ox.closePath();ox.fill();ox.restore();ox.font='600 11px JetBrains Mono, monospace';ox.fillStyle='#fff';const lt=m.l+' '+Math.round(d)+'m',lw=ox.measureText(lt).width/2+6;ox.fillText(lt,cl(sx,lw,innerWidth-lw),sy+22);}
   else if(d>2.2){ox.fillStyle='#ffb347';ox.strokeStyle='#1e1408';ox.lineWidth=2;ox.beginPath();ox.moveTo(sx,sy+bobY+10);ox.lineTo(sx-9,sy+bobY-4);ox.lineTo(sx-4,sy+bobY-4);ox.lineTo(sx-4,sy+bobY-14);ox.lineTo(sx+4,sy+bobY-14);ox.lineTo(sx+4,sy+bobY-4);ox.lineTo(sx+9,sy+bobY-4);ox.closePath();ox.stroke();ox.fill();
    ox.font='600 11px JetBrains Mono, monospace';ox.fillStyle='rgba(20,14,26,.75)';const tt=m.l+' · '+Math.round(d)+'m',tw=ox.measureText(tt).width+12;ox.fillRect(sx-tw/2,sy+bobY-34,tw,16);ox.fillStyle='#ffe8c0';ox.fillText(tt,sx,sy+bobY-26);}}}
 if(B&&B.ring&&S.phase==='battle'&&hero){const r=B.ring;let tp=hero.root.position,ty=tp.y+1.8;if(r.kind==='atk'&&act&&act.tgt>=0){tp=foePos(act.tgt);ty=foeTop(act.tgt)*.6;}const p=proj(tp.x,ty,tp.z);const r0=Math.min(46,innerHeight*.07);
  const k=r.t/r.dur,rad=r.res?r0:k<1?r0*(1+2.4*(1-k)):r0*Math.max(.3,1-(r.t-r.dur)/r.good*.6);const inWin=Math.abs(r.t-r.dur)<=r.good;
  ox.lineWidth=4;ox.strokeStyle='rgba(255,255,255,.85)';ox.beginPath();ox.arc(p.x,p.y,r0,0,6.283);ox.stroke();ox.lineWidth=2;ox.strokeStyle='rgba(255,255,255,.35)';ox.beginPath();ox.arc(p.x,p.y,r0+r0*r.good/r.dur*2.4,0,6.283);ox.stroke();
  if(!r.res){ox.lineWidth=6;ox.strokeStyle=inWin?'#ffe080':r.kind==='def'?'#ff9a8a':'#9ad8ff';ox.beginPath();ox.arc(p.x,p.y,rad,0,6.283);ox.stroke();ox.font='600 12px JetBrains Mono, monospace';ox.fillStyle='#fff';
   ox.fillText(B.assist?'AUTO':inWin?'NOW!':r.kind==='def'?'BLOCK':'STRIKE',p.x,p.y);ox.fillText(B.assist?'':'SPACE / TAP',p.x,p.y+r0+18);
   const P2=B.pending,A2=B.atk;const tot=r.kind==='atk'?P2&&P2.m.rings:A2&&A2.n,left=r.kind==='atk'?P2&&P2.left:A2&&A2.left;if(tot>1){for(let j=0;j<tot;j++){ox.fillStyle=j<tot-left?'#ffe080':'rgba(255,255,255,.35)';ox.beginPath();ox.arc(p.x-(tot-1)*9+j*18,p.y-r0-16,5,0,6.283);ox.fill();}}}}
 for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.t+=dt;if(f.t>1.4){floats.splice(i,1);continue;}const p=proj(f.p.x,f.p.y+f.t*.8,f.p.z);if(!p.in)continue;ox.globalAlpha=cl((1.4-f.t)*2,0,1);ox.font=f.big?'400 34px Anton, Impact, sans-serif':'400 22px Anton, Impact, sans-serif';
  ox.lineWidth=5;ox.strokeStyle='rgba(20,10,20,.85)';ox.strokeText(f.text,p.x,p.y);ox.fillStyle=f.c;ox.fillText(f.text,p.x,p.y);ox.globalAlpha=1;}}
/* ================= main step ================= */
function wrenUpdate(dt){wren.root.position.set(P.x,P.y,P.z);wren.root.rotation.y=P.ry;const st=cine&&(cine.kind==='parade'||cine.kind==='relight'||cine.kind==='district')?'cheer':dlg||panel?'talk':P.spd>0?'walk':'idle';pose(wren,dt,P.spd>0?'walk':st,P.spd,{hold:!!S&&!S.wear&&app==='play'});
 const beam=P.abil&&S&&S.wear==='light';if(beam)wren.shR.rotation.x=-1.3;beamM.opacity=damp(beamM.opacity,beam?(.22+Math.sin(W.t*20)*.02):0,10,dt);beamMesh.visible=beamM.opacity>.01;snd.beam&&snd.ac&&snd.beam(beam);
 const hp=new V3(0,1.1,.25).applyMatrix4(wren.root.matrixWorld);spot.position.copy(hp);spot.target.position.set(P.x+Math.sin(P.ry)*8,P.y,P.z+Math.cos(P.ry)*8);spot.intensity=beam?60:0;
 const lp=S&&S.wear?hp.clone().add(new V3(0,.5,0)):new V3(P.x+Math.sin(P.ry-.5)*.5,P.y+.9,P.z+Math.cos(P.ry-.5)*.5);plight.position.copy(lp);plight.intensity=wren.root.visible?(S&&S.wear?3.6:3)*(opt.fx?1+Math.sin(W.t*11)*.06:1):0;
 wren.cmat.userData.U.uGlow.value=1.2+(beam?1.4:0)+Math.sin(W.t*6)*.1;wren.lanMat.userData.U.uGlow.value=1.6+(opt.fx?Math.sin(W.t*9)*.15:0);
 // the carried cat rides on the shoulder
 if(S&&S.cat===1){W.cat.visible=true;const c=new V3(-.22,1.0,-.05).applyMatrix4(wren.root.matrixWorld);W.cat.position.copy(c);W.cat.scale.setScalar(1.1);}else if(W.cat.scale.x!==1.6)W.cat.scale.setScalar(1.6);}
function step(dt){dt=Math.min(dt,.1);menuT+=dt;lastDt=dt;const pad=pollPad();
 if(app==='play'&&S&&!paused&&$('lose').hidden){if(!cine&&!dlg&&!panel&&S.phase!=='over'){S.t+=dt;if(S.t>=S.limit){S.t=S.limit;finish('time');}}
  if(S.phase==='street')updateStreet(dt,pad);else if(S.phase==='battle')updateBattle(dt);if(cine)updateCine(dt);
  if(dlg&&dlg.shown<dlg.full.length){dlg.shown=Math.min(dlg.full.length,dlg.shown+dt*(FAST?999:48));$('dlgT').textContent=dlg.full.slice(0,Math.floor(dlg.shown));}
  saveT+=dt;if(saveT>8){saveT=0;save();}}
 const g=paused?0:dt;updateNPC(g);wrenUpdate(g);updatePacks(g);if(hero&&S&&S.phase!=='battle'&&hero.root.visible&&!B)hero.root.visible=false;
 updateWorld(W,g,{knot:S?S.knot:0,parade:cine&&cine.kind==='parade'?sstep(0,1,cine.t/cine.dur):0,bell:cine&&cine.kind==='parade'?Math.max(0,1-cine.t/2):0,clockFrac:S?cl(1-(S.limit-S.t)/S.limit,0,1):.75,sway:opt.fx});
 // owl sight: a cooler, clearer night
 scene.fog.color.copy(FOG_C).lerp(col('#14203a'),sightT);scene.fog.density=.021-sightT*.009;
 parts.update(g);smoke.update(g);cameraUpdate(dt);assignLights();
 if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('banner').classList.remove('on');}
 if(app==='play'&&S){if(S.phase==='battle')battleHud();else hud();}snd.tick();I.flush();}
function noAO(st){if(!st.ao||st.ao._vfx)return;const ao=st.ao,orig=ao.render.bind(ao);ao._vfx=1;ao.render=(...a)=>{const hid=[];scene.traverse(o=>{const m=o.material;if(o.visible&&m&&!Array.isArray(m)&&(o.isPoints||m.blending===THREE.AdditiveBlending||(m.transparent&&m.depthWrite===false))){o.visible=false;hid.push(o);}});orig(...a);for(const o of hid)o.visible=true;};}
function render(){if(!fxStack){fxStack=cinematic(R,scene,camera,{...POST,quality:gfx});fxStack.setSize(innerWidth,innerHeight);noAO(fxStack);}fxStack.render();overlay(paused?0:lastDt);}
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();const dpr=Math.min(devicePixelRatio,2);ov.width=w*dpr;ov.height=h*dpr;
 const sc=h*R.getPixelRatio()/(2*Math.tan(camera.fov*Math.PI/360));parts.U.uScale.value=smoke.U.uScale.value=sc;W.flies.uniforms.uScale.value=sc;if(fxStack)fxStack.setSize(w,h);}
addEventListener('resize',resize);
function applyQuality(q){gfx=q;R.setPixelRatio(Math.min(devicePixelRatio,q>=2?1.5:q===1?1.25:1));R.shadowMap.enabled=q>=1;moon.castShadow=q>=1;moon.shadow.mapSize.set(q>=2?2048:1024,q>=2?2048:1024);if(moon.shadow.map){moon.shadow.map.dispose();moon.shadow.map=null;}
 LIGHTS.forEach((l,i)=>l.visible=q>0||i<3);W.shaft.visible=q>0;scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);});fxStack=null;resize();}
addEventListener('blur',()=>{if(app==='play'&&!paused&&$('lose').hidden&&!navigator.webdriver)togglePause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&app==='play'&&!paused&&$('lose').hidden)togglePause();});
let last=performance.now();function frame(now){const dt=Math.min(.1,(now-last)/1000);last=now;step(dt);render();requestAnimationFrame(frame);}
/* ================= menu ================= */
const seg=pickers(opt,saveOpt);
function buildMenu(){const sv=loadSave();$('cont').hidden=!sv;if(sv)$('cont').textContent='CONTINUE · '+DIFF[sv.diff].n+' · '+fmtT(sv.limit-sv.t);
 const Df=DIFF[opt.diff];$('dd').innerHTML=`<b>${Df.n}</b>: ${fmtT(Df.clock)} until the parade, ${Df.marker===2?'markers point to every goal':Df.marker===1?'markers show story goals and parts a neighbour told you about':'no markers: listen to the neighbours and look for sparkles'}, shadows at ${Math.round(Df.hp*100)}% strength, ${Df.great<.06?'tight':Df.great<.08?'fair':'generous'} timing windows. ${opt.assist?'Auto-timing presses every ring for you (always GOOD).':''}`;
 $('best').textContent='BEST '+bestScore(ID);}
seg('o-diff','diff',true,buildMenu);seg('o-assist','assist',true,buildMenu);seg('o-fx','fx',true,()=>{});
$('go').onclick=()=>start({fresh:true});$('cont').onclick=()=>start({cont:true});$('howb').onclick=()=>{$('keys').hidden=!$('keys').hidden;};$('keys').onclick=()=>{$('keys').hidden=true;};
$('resume').onclick=togglePause;$('quit').onclick=toMenu;$('restart').onclick=()=>{paused=false;const d=S.diff,a=S.assist;clearSave();start({diff:d,assist:a,fresh:true});};$('unstuck').onclick=unstuck;$('pauseB').onclick=togglePause;
$('retry').onclick=retry;$('stepback').onclick=stepBack;$('again').onclick=()=>start({diff:S?S.diff:opt.diff,assist:S?S.assist:opt.assist,fresh:true});$('omenu').onclick=toMenu;$('pClose').onclick=()=>closePanel();
postButton($('post'),ID,()=>{const L=lastAward||{pts:0};return[L.pts,`LANTERN STREET · ${L.diff} · ${L.won?'parade started':'time ran out'} · ${L.stars} stars · lanterns ${L.lit}/${NPOST} · districts ${L.zones}/4 · costumes ${L.suits}/4 · favours ${L.quests}/5 · treats ${L.treats} · battle ${L.grade} · time ${L.time}`];});
applyQuality(gfx);bindQualityKey(()=>gfx,q=>applyQuality(q));if(navigator.webdriver)FAST=true;resize();buildMenu();menuScene();requestAnimationFrame(frame);
/* ================= test hook ================= */
const SPOT={bench:()=>({x:8.4,z:BENCH.z}),knot:()=>({x:4.6,z:-9}),stairs:()=>({x:7.7,z:-9.6}),loft:()=>({x:9.4,z:-16}),bell:()=>({x:BELL.x,z:BELL.z+1.8}),gate:()=>START,cat:()=>({x:CAT.x+1.2,z:CAT.z}),crate:()=>({x:CRATE.x+2.2,z:CRATE.z})};
for(const k of RES_ORDER)SPOT[k]=()=>({x:NPC[k].x+(NPC[k].x<0?1.4:-1.4),z:NPC[k].z});
for(const k of PART_KEYS)if(PARTS[k].pos)SPOT[k]=()=>{const[x,z]=PARTS[k].pos;return{x:x+.8,z};};
window.LANTERN={
 start(o={}){FAST=o.fast!==false;FAST_NOSHOP=!!o.noshop;start({fresh:!o.cont,cont:!!o.cont,diff:o.diff,assist:o.assist});if(o.fx!==undefined)opt.fx=o.fx;return this.state;},
 step(dt=1/60,n=1){for(let i=0;i<n;i++)step(dt);},render(){render();},
 get state(){return S?{app,phase:S.phase,t:+S.t.toFixed(2),left:+(S.limit-S.t).toFixed(1),diff:S.diff,assist:S.assist,parts:{...S.parts},hint:{...S.hint},met:{...S.met},q:{...S.q},letters:S.letters.slice(),knock:S.knock.slice(),cat:S.cat,loaf:S.loaf,
  blueprint:S.blueprint,suits:{...S.suits},wear:S.wear,zones:S.zones.slice(),knot:+S.knot.toFixed(2),gate:S.gate,boss:S.boss,bell:S.bell,treats:S.treats,treatsAll:S.treatsAll,items:{...S.items},tape:S.tape,pump:S.pump.slice(),stash:S.stash.slice(),crate:S.crate,
  candies:S.candy.filter(Boolean).length,tries:S.tries.slice(),grades:S.grades.slice(),lit:litCount(W),pos:{x:+P.x.toFixed(2),y:+P.y.toFixed(2),z:+P.z.toFixed(2)},near:near&&near.label,dlg:dlg&&{id:dlg.id,line:dlg.full},panel:panel&&panel.kind,cine:cine&&cine.kind,objective:objective()[0],paused,lose:!$('lose').hidden,
  stalls:W.stalls.map(s=>+s.open.toFixed(2)),pack:curPack?curPack.i:null}:{app};},
 get score(){return lastAward?lastAward.pts:0;},get result(){return lastAward;},
 get battle(){return B&&{phase:B.phase,form:B.hero.form,ring:B.ring&&{...B.ring},hero:{...B.hero},items:{...B.items},foes:B.foes.map(f=>({n:f.n,k:f.k,hp:f.hp,max:f.max,alive:f.alive,charged:f.charged,burn:f.burn,stun:f.stun})),st:{...B.st},over:B.over,moves:B.moves.map(m=>m.n)};},
 tp(x,z,ry){P.x=x;P.z=z;P.y=ground(x,z)??P.y;if(ry!==undefined)P.ry=ry;camSnap=true;near=findNear();},goto(name){const s=SPOT[name]();this.tp(s.x,s.z);const t=SPOT[name]&&name in PARTS?PARTS[name].pos:null;if(name==='knot')P.ry=Math.atan2(KNOT.x-P.x,KNOT.z-P.z);near=findNear();return this.state.near;},
 face(x,z){P.ry=Math.atan2(x-P.x,z-P.z);},walk(dx,dz,secs){touch.x=dx;touch.z=dz;this.step(1/30,Math.round(secs*30));touch.x=touch.z=0;},
 act(){near=findNear();interact();return this.state;},adv(){let n=0;while(dlg&&n++<20)advance(),advance();return this.state;},
 talk(id){this.goto(id);near=findNear();interact();return this.adv();},close(){closePanel();},pick(i){panelPick(i);return this.state;},
 ability(on=true){touch.abil=on;},key(code){onKey({code,preventDefault(){}},true);},wear(k){wear(k,true);return S.wear;},
 craft(k){this.goto('bench');interact();if(!panel)return false;panelPick(COSTUME_ORDER.indexOf(k));this.step(1/30,120);return S.suits[k];},
 buy(shop,i=0){openShop(shop);panelPick(i);closePanel();return{treats:S.treats,items:{...S.items},tape:S.tape};},
 choose(i,t){if(t!==undefined)tgt=t;doMove(i);return this.battle;},item(k){doItem(k);return this.battle;},swap(k){doSwap(k);return this.battle;},press(){doPress();return B&&B.ring&&B.ring.res;},
 timed(offset=0){let n=0;while(B&&B.ring&&!B.ring.res&&B.ring.t<B.ring.dur+offset-1/120&&n++<600)step(1/120);return this.press();},
 waitMenu(max=20){let n=0;while(B&&B.phase!=='menu'&&!B.over&&n++<max*60){if(B.ring&&!B.ring.res&&!B.assist)this.timed(0);else step(1/60);}return this.battle;},
 // play a whole battle with perfect timing and a simple policy; returns 'win' / 'lose'
 autoBattle(maxTurns=60){let n=0;while(B&&!B.over&&n++<maxTurns){this.waitMenu();if(!B||B.over)break;const H=B.hero;const al=B.alive;const boss=al.find(f=>f.boss),ch=al.find(f=>f.charged);
   tgt=(ch||boss||al.reduce((a,f)=>f.hp<a.hp?f:a,al[0])).i;let mi=0;const mv=B.moves;
   if(H.hp<H.max*.35&&B.canItem('dumpling')){doItem('dumpling');continue;}
   const heal=mv.findIndex(m=>m.fx==='heal');if(H.hp<H.max*.4&&heal>=0&&B.can(heal))mi=heal;else{const aoe=mv.findIndex(m=>m.tgt==='all'&&m.pow);const big=mv.findIndex(m=>m.cost>=3&&m.tgt==='one'&&m.pow);if(al.length>1&&aoe>=0&&B.can(aoe))mi=aoe;else if(big>=0&&B.can(big))mi=big;else if(ch){const it=mv.findIndex(m=>m.fx==='interrupt');mi=it>=0&&B.can(it)?it:0;}else mi=0;}
   doMove(mi);}let k=0;while(B&&B.phase!=='end'&&k++<4000){if(B.ring&&!B.ring.res&&!B.assist)this.timed(0);else step(1/60);}const o=B&&B.over;this.step(1/30,90);return o;},
 retry,stepBack,save,toMenu,finish(){finish('time');},pause(){togglePause();},
 setQuality(q){applyQuality(q);},get quality(){return gfx;},hud(v){noHud=!v;$('hud').hidden=!v||app!=='play'||(S&&S.phase==='battle');$('bhud').hidden=!v||!(S&&S.phase==='battle');$('banner').classList.remove('on');bannerT=0;$('toasts').innerHTML='';document.querySelector('.back').hidden=!v;},
 cam(px,py,pz,lx,ly,lz){if(px===undefined){camFix=null;return;}camFix=[new V3(px,py,pz),new V3(lx,ly,lz)];camSnap=true;},
 get world(){return W;},packs:()=>PK.map(p=>({i:p.i,x:+p.x.toFixed(1),z:+p.z.toFixed(1),visible:p.rigs.some(r=>r.root.visible)})),
 fight(i){const p=i===4?BOSS_PK:PK[i];if(i===4){S.gate=1;W.knot.visible=false;}startBattle(p);return this.battle;},
 give(o={}){if(o.parts)for(const k of o.parts)S.parts[k]=1;if(o.treats)addTreats(o.treats);if(o.suits)for(const k of o.suits)S.suits[k]=1;if(o.blueprint)S.blueprint=1;applyState();return this.state;}};
