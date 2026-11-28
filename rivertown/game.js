// RIVERTOWN — main: renderer and post stack, camera, mouse/touch/keyboard tools, the term clock, the rival race,
// events (fires, festivals, milestones), results and scoring, the menu timelapse, and the window.RIVERTOWN test hook.
import * as THREE from '../vendor/three.module.min.js';
import {cinematic,bindQualityKey,quality} from '../js/fx3d.js';
import {addRound,bestScore,saveBest} from '../js/kit3d/score.js';
import {$,stored,pickers,postButton} from '../js/kit3d/ui.js';
import {W,H,N,idx,inb,wx,wz} from './map.js';
import {Sim,MONTH} from './sim.js';
import {Mayor,NAMES,DIFF} from './ai.js';
import {World} from './world.js';
import {City3D} from './city3d.js';
import {Traffic} from './traffic.js';
import {Particles,tiltShift} from './fx.js';
import {Sound} from './sound.js';
import {Hud,TOOLS,ICON} from './hud.js';
import {SERV,ROAD,RES,COM,IND,BLD,COST,ZONES} from './defs.js';
import {clamp,lerp,fmt,money} from './util.js';

const ID='rivertown';
const opt={term:360,diff:1,snd:1};const save=stored('pxd_rivertown',opt);
const seg=pickers(opt,save);seg('o-term','term');seg('o-diff','diff');seg('o-snd','snd',true,v=>applySound());

/* ================= renderer ================= */
const canvas=$('c');const R=new THREE.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
let gfx=quality(),fxP=null,tilt=null;
const snd=new Sound();
let sim=new Sim(1+(Math.random()*9999|0));
const world=new World(sim,R);world.quality=gfx;
let c3=new City3D(sim,world);
const traffic=new Traffic(sim,world.scene);
const smoke=new Particles(world.scene,1600,false),glow=new Particles(world.scene,1400,true);
function applyQuality(q){gfx=q;world.quality=q;R.setPixelRatio(Math.min(devicePixelRatio,q>=2?1.5:q===1?1.25:1));world.sun.castShadow=q>0;const ms=q>=2?2048:1024;
 if(world.sun.shadow.mapSize.x!==ms){world.sun.shadow.mapSize.set(ms,ms);if(world.sun.shadow.map){world.sun.shadow.map.dispose();world.sun.shadow.map=null;}}
 for(const c of world.clouds)c.castShadow=q>0;fxP=null;}
applyQuality(gfx);bindQualityKey(()=>gfx,q=>applyQuality(q));

/* ================= state ================= */
let hover=null,drag=null,lastPlace=-1;
const G={app:'menu',sim,world,c3,snd,hud:null,term:opt.term,elapsed:0,tod:.3,paused:false,liveScore:[0,0],rival:null,rivalName:'',myRoads:0,jam:0,smogHomes:0,avgLv:0,lmReady:false,lastAward:null,demo:null,milestone:0,
 has:(...k)=>{for(const b of sim.blds.values())if(b.own===0&&k.includes(b.def))return true;return false;},onTool,undo};

/* ================= camera ================= */
const cam={tx:-14,tz:0,yaw:.55,pitch:.9,dist:34};const camT={...cam};
const camera=world.cam;
function camApply(dt){const k=1-Math.exp(-dt*9);for(const key of['tx','tz','pitch','dist'])cam[key]+=(camT[key]-cam[key])*k;
 let dy=camT.yaw-cam.yaw;cam.yaw+=dy*k;
 const cp=Math.cos(cam.pitch);camera.position.set(cam.tx+Math.sin(cam.yaw)*cp*cam.dist,Math.sin(cam.pitch)*cam.dist,cam.tz+Math.cos(cam.yaw)*cp*cam.dist);camera.lookAt(cam.tx,0,cam.tz);}
function clampCam(){camT.dist=clamp(camT.dist,5,80);camT.pitch=clamp(camT.pitch,.42,1.38);camT.tx=clamp(camT.tx,-W/2-2,W/2+2);camT.tz=clamp(camT.tz,-H/2-2,H/2+2);}
function panBy(dx,dz){const s=Math.sin(cam.yaw),c=Math.cos(cam.yaw);camT.tx+=dx*c+dz*s;camT.tz+=-dx*s+dz*c;clampCam();}
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
function ground(px,py){const r=canvas.getBoundingClientRect();ndc.set((px-r.left)/r.width*2-1,-(py-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);return ray.ray.intersectPlane(plane,hit)?hit.clone():null;}
function tileAt(px,py){const p=ground(px,py);if(!p)return null;const x=Math.floor(p.x+W/2),z=Math.floor(p.z+H/2);return inb(x,z)?{x,z,i:idx(x,z),p}:null;}
function project(x,y,z){const v=new THREE.Vector3(x,y,z).project(camera);return[(v.x*.5+.5)*innerWidth,(-v.y*.5+.5)*innerHeight,v.z<1];}

/* ================= tools ================= */
function onTool(){drag=null;updatePreview();}
function lineTiles(a,b){const t=[];const dx=b.x-a.x,dz=b.z-a.z;const hFirst=Math.abs(dx)>=Math.abs(dz);
 const sx=Math.sign(dx)||1,sz=Math.sign(dz)||1;let x=a.x,z=a.z;t.push(idx(x,z));
 if(hFirst){while(x!==b.x){x+=sx;t.push(idx(x,z));}while(z!==b.z){z+=sz;t.push(idx(x,z));}}else{while(z!==b.z){z+=sz;t.push(idx(x,z));}while(x!==b.x){x+=sx;t.push(idx(x,z));}}return t;}
function rectTiles(a,b){const t=[];const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),z0=Math.min(a.z,b.z),z1=Math.max(a.z,b.z);for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)t.push(idx(x,z));return t;}
function anchor(def,h){const s=SERV[def].size,o=Math.floor((s-1)/2);return{x:h.x-o,z:h.z-o};}
const tipEl=$('tip');let mouse={x:0,y:0};
function tip(html){if(!html){tipEl.hidden=true;return;}tipEl.hidden=false;tipEl.innerHTML=html;tipEl.style.left=mouse.x+'px';tipEl.style.top=mouse.y+'px';}
function updatePreview(){if(G.app!=='play'||!hover){c3.setCursor([]);c3.setGhost(null);tip('');return;}const t=hud.tdef(),C=sim.cities[0];
 c3.setGhost(null);
 if(t.drag){const a=drag?drag.a:hover,b=hover;const tiles=t.drag==='line'?lineTiles(a,b):rectTiles(a,b);let r,label;
  if(t.id==='road'){r=sim.roadCost(0,tiles);label=tiles.length+' tile'+(tiles.length>1?'s':'');}
  else if(t.id==='doze'){r=sim.dozeCost(0,tiles);label='Bulldoze';}
  else{r=sim.zoneCost(0,t.zone,tiles);label=ZONES[t.zone].name+' · '+r.ok.filter(Boolean).length+' lots';}
  const col=t.zone?ZONES[t.zone].col:t.id==='doze'?'#ff8a60':'#ffffff';
  c3.setCursor(tiles.map((i,k)=>[i,r.ok[k],r.ok[k]?col:null]));
  const poor=r.cost>C.funds;const any=r.ok.some(Boolean);
  tip(`${label} · <span class="${poor||!any?'bad':'ok'}">${any?money(r.cost):'not here'}</span>`+(t.id==='road'&&tiles.some(i=>sim.isWater(i))?'<small>bridge tiles cost '+money(COST.bridge)+'</small>':'')+(!drag?'<small>'+(t.drag==='line'?'drag to lay a road':'drag to paint an area')+'</small>':''));}
 else if(t.group){const def=hud.def(),D=SERV[def],a=anchor(def,hover),p=sim.placeCheck(0,def,a.x,a.z);
  c3.setGhost(def,a.x,a.z,p.ok,D.radius);c3.setCursor((p.tiles||[]).map(i=>[i,p.ok]));
  tip(`<b>${D.name}</b> · <span class="${p.ok?'ok':'bad'}">${money(p.cost||D.cost)}</span><small>${p.ok?D.blurb:p.msg}</small>`);}
 else{c3.setCursor([[hover.i,true,'#ffffff']]);const i=hover.i,ty=sim.type[i];let s='';
  if(sim.burn[i]>0)s='<span class="bad">ON FIRE</span><small>click to send firefighters ('+money(COST.fire)+')</small>';
  else if(ty>=RES&&ty<=IND)s=ZONES[ty].name+' · level '+sim.lvl[i]+'<small>land value '+Math.round(sim.lv[i]*100)+'%</small>';else if(ty===BLD){const b=sim.blds.get(sim.bid[i]);s=SERV[b.def].name;}else if(ty===ROAD)s='Road';
  tip(s);}}
function act(t,tiles,a){const C=sim.cities[0];let r;
 if(t.id==='road')r=sim.buildRoad(0,tiles);else if(t.id==='doze')r=sim.doze(0,tiles);else if(t.zone)r=sim.zone(0,t.zone,tiles);
 else if(t.group){const def=hud.def();r=sim.place(0,def,a.x,a.z);}
 if(!r)return;if(!r.ok){if(r.msg){hud.toast(r.msg,'bad');snd.play('error');}return;}
 snd.play(t.id==='road'?'road':t.id==='doze'?'doze':t.zone?'zone':'place');
 const pts=(tiles||[]).filter(i=>i>=0);const mid=pts.length?pts[pts.length>>1]:idx(a.x,a.z);const x=wx(mid%W),z=wz((mid/W)|0);
 if(r.cost)floatText(x,.5,z,'-'+money(r.cost),'neg');
 for(const i of pts.slice(0,80))if(Math.random()<.22)smoke.emit(wx(i%W),.06,wz((i/W)|0),(Math.random()-.5)*.3,.25,(Math.random()-.5)*.3,'#d9ccb2',.3,.9,-.1,1.4,.45);
 if(t.group){const D=SERV[hud.def()];const cx=wx(a.x)+(D.size-1)/2,cz=wz(a.z)+(D.size-1)/2;smoke.burst(cx,.1,cz,24,1.4,['#f0e6d2','#e0d4bc'],.35,1.1,-.4,.4);glow.burst(cx,.4,cz,20,2.2,['#ffd27a','#ff9a3a','#fff'],.12,.9,-3,.8);hud.flyout();}
 updatePreview();}
function undo(){if(G.app!=='play')return;if(sim.doUndo(0)){snd.play('whoosh');hud.toast('Undone · refunded','good');}else{hud.toast('Nothing to undo','bad');snd.play('error');}updatePreview();}

const hud=new Hud(G);G.hud=hud;
/* ================= input ================= */
const keys={};let ptr=new Map(),pinch=null,camDrag=null;
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{snd.init();applySound();canvas.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});mouse={x:e.clientX,y:e.clientY};
 if(G.app!=='play'){return;}
 if(ptr.size===2){drag=null;const[a,b]=[...ptr.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),ang:Math.atan2(b.y-a.y,b.x-a.x),cx:(a.x+b.x)/2,cy:(a.y+b.y)/2};updatePreview();return;}
 const t=hud.tdef();
 if(e.button===2||e.button===1||(e.button===0&&t.id==='inspect')||(e.pointerType==='touch'&&t.id==='inspect')){camDrag={x:e.clientX,y:e.clientY,b:e.button===0?(e.altKey?2:1):e.button===1?1:2,moved:0,t:performance.now()};document.body.classList.add('dragcam');return;}
 if(e.button!==0)return;const h=tileAt(e.clientX,e.clientY);if(!h)return;hover=h;
 if(t.drag){drag={a:h};updatePreview();}else if(t.group){const def=hud.def();act(t,null,anchor(def,h));lastPlace=h.i;drag={place:1};}});
addEventListener('pointermove',e=>{mouse={x:e.clientX,y:e.clientY};const P=ptr.get(e.pointerId);if(P){P.px=P.x;P.py=P.y;P.x=e.clientX;P.y=e.clientY;}
 if(G.app!=='play')return;
 if(pinch&&ptr.size===2){const[a,b]=[...ptr.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),ang=Math.atan2(b.y-a.y,b.x-a.x),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
  camT.dist*=pinch.d/Math.max(10,d);camT.yaw-=(ang-pinch.ang);const sc=cam.dist/innerHeight*1.2;panBy(-(cx-pinch.cx)*sc,-(cy-pinch.cy)*sc);pinch={d,ang,cx,cy};clampCam();return;}
 if(camDrag){const dx=e.clientX-camDrag.x,dy=e.clientY-camDrag.y;camDrag.x=e.clientX;camDrag.y=e.clientY;camDrag.moved+=Math.abs(dx)+Math.abs(dy);
  if(camDrag.b===2){camT.yaw-=dx*.006;camT.pitch=clamp(camT.pitch+dy*.004,.42,1.38);}else{const sc=cam.dist/innerHeight*1.25;panBy(-dx*sc,-dy*sc);}return;}
 if(e.target!==canvas&&!drag){if(hover){hover=null;updatePreview();}return;}
 const h=tileAt(e.clientX,e.clientY);if(!h){return;}
 if(!hover||h.i!==hover.i){hover=h;
  if(drag&&drag.place){const t=hud.tdef(),def=hud.def();if(def&&SERV[def].size===1&&h.i!==lastPlace){lastPlace=h.i;act(t,null,anchor(def,h));}}
  updatePreview();}else tip(tipEl.hidden?'':tipEl.innerHTML);});
addEventListener('pointerup',e=>{ptr.delete(e.pointerId);if(ptr.size<2)pinch=null;
 if(camDrag){const cd=camDrag;camDrag=null;document.body.classList.remove('dragcam');
  if(cd.moved<6&&G.app==='play'&&cd.b===1){const h=tileAt(e.clientX,e.clientY);if(h)clickTile(h);}return;}
 if(G.app!=='play'||!drag)return;const t=hud.tdef();
 if(drag.a&&hover){const tiles=t.drag==='line'?lineTiles(drag.a,hover):rectTiles(drag.a,hover);drag=null;act(t,tiles);}else drag=null;updatePreview();});
canvas.addEventListener('wheel',e=>{e.preventDefault();if(G.app!=='play')return;const before=ground(e.clientX,e.clientY);const f=Math.exp(e.deltaY*.0012);camT.dist*=f;clampCam();
 if(before&&f<1){camT.tx+=(before.x-camT.tx)*(1-f)*.9;camT.tz+=(before.z-camT.tz)*(1-f)*.9;clampCam();}},{passive:false});
function clickTile(h){const i=h.i;if(sim.burn[i]>0&&sim.map.own[i]===0){fight(i);return;}hud.inspect(i);snd.play('click');}
function fight(i){const r=sim.extinguish(0,i);if(r.ok){snd.play('out');floatText(wx(i%W),.8,wz((i/W)|0),'-'+money(r.cost),'neg');hud.toast('Firefighters on the way!','or');}else{hud.toast(r.msg||'Can\'t reach that fire','bad');snd.play('error');}}
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;keys[e.code]=true;
 if(G.app==='menu'&&(e.code==='Enter')){start();return;}
 if(G.app==='over'&&e.code==='Enter'){start();return;}
 if(G.app!=='play')return;
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();undo();return;}
 if(e.code==='Space'){e.preventDefault();pause(!G.paused);return;}
 if(G.paused)return;
 if(e.code==='Escape'){if(!$('budget').hidden){hud.budget(false);return;}if(!$('info').hidden){hud.inspect(-1);return;}hud.pick('inspect');snd.play('click');return;}
 if(e.code==='KeyT'){hud.budget();snd.play('click');return;}
 if(e.code==='KeyV'){const L=['','lv','poll','crime','traffic','power','edu','health','police','fire','park'];const k=L[(L.indexOf(hud.view)+1)%L.length];hud.setView(k);hud.toast('View: '+(k||'off').toUpperCase());return;}
 for(const t of TOOLS)if(t.code&&t.code===e.code){snd.play('tool');hud.pick(t.id,hud.tool===t.id&&t.group?'cycle':null);return;}});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
function keyCam(dt){if(G.app!=='play'||G.paused)return;const sp=cam.dist*.9*dt;let dx=0,dz=0;
 if(keys.KeyW||keys.ArrowUp)dz-=sp;if(keys.KeyS||keys.ArrowDown)dz+=sp;if(keys.KeyA||keys.ArrowLeft)dx-=sp;if(keys.KeyD||keys.ArrowRight)dx+=sp;if(dx||dz)panBy(dx,dz);
 if(keys.KeyQ)camT.yaw+=dt*1.6;if(keys.KeyE)camT.yaw-=dt*1.6;if(keys.Equal||keys.NumpadAdd)camT.dist*=1-dt*1.5;if(keys.Minus||keys.NumpadSubtract)camT.dist*=1+dt*1.5;if(keys.KeyR)camT.pitch+=dt;if(keys.KeyF)camT.pitch-=dt;clampCam();}

/* ================= world markers (fires, money) ================= */
const marks=$('marks'),fireMk=new Map();
function floatText(x,y,z,t,cls){const[sx,sy,on]=project(x,y,z);if(!on)return;const d=document.createElement('div');d.className='fl '+(cls||'');d.textContent=t;d.style.left=sx+'px';d.style.top=sy+'px';marks.appendChild(d);setTimeout(()=>d.remove(),1300);}
function updateMarks(){const want=new Set();if(G.app==='play')for(let i=0;i<N;i++)if(sim.burn[i]>0&&sim.map.own[i]===0)want.add(i);
 for(const[i,el]of fireMk)if(!want.has(i)){el.remove();fireMk.delete(i);}
 for(const i of want){let el=fireMk.get(i);if(!el){el=document.createElement('div');el.className='mk';el.innerHTML=ICON.flame+'FIRE · '+money(COST.fire);el.onclick=()=>fight(i);el.onpointerdown=e=>e.stopPropagation();marks.appendChild(el);fireMk.set(i,el);}
  const[sx,sy,on]=project(wx(i%W),.9,wz((i/W)|0));el.style.left=sx+'px';el.style.top=sy+'px';el.hidden=!on;el.classList.toggle('cov',sim.cov.fire[i]>.2);}
 // the first-road arrow at the tunnel
 let ar=$('arrow');if(G.app==='play'&&G.myRoads<1&&G.elapsed>1){if(!ar){ar=document.createElement('div');ar.id='arrow';ar.className='arrow';ar.textContent='START HERE · DRAG A ROAD';marks.appendChild(ar);}
  const e=sim.map.entries[0];const[sx,sy,on]=project(wx(e%W+4),.4,wz((e/W)|0));ar.style.left=sx+'px';ar.style.top=sy+'px';ar.hidden=!on;}else if(ar)ar.remove();}

/* ================= game flow ================= */
function newSim(seed){sim=new Sim(seed);G.sim=sim;world.sim=sim;world.build();world.quality=gfx;applyQuality(gfx);
 c3.root.parent&&world.scene.remove(c3.root);c3=new City3D(sim,world);G.c3=c3;traffic.sim=sim;traffic.clear();traffic.roadList=null;smoke.life.fill(0);glow.life.fill(0);hud.setView(hud.view||'');}
function start(){snd.init();applySound();newSim(1+(Math.random()*99999|0));G.term=opt.term;G.elapsed=0;G.tod=.3;G.paused=false;G.milestone=0;G.unlocked=new Set();G.roads0=null;G.myRoads=0;G.lastAward=null;
 G.rival=new Mayor(sim,1,opt.diff,(Math.random()*9999)|0);G.rivalName=NAMES[opt.diff];G.demo=null;$('r-name').textContent=G.rivalName.toUpperCase().replace('MAYOR ','')+' · '+DIFF[opt.diff].name;
 $('h-name').textContent='MAYOR · '+DIFF[opt.diff].name+' RIVAL';
 G.app='play';document.body.classList.add('playing');$('menu').hidden=true;$('keys').hidden=true;$('over').hidden=true;$('pause').hidden=true;$('hud').hidden=false;hud.inspect(-1);hud.budget(false);
 hud.pick('road');hud.tipCD={};hud.lastTip='';hud.tickT=99;hud.popPrev=0;
 const e=sim.map.entries[0];camT.tx=wx(e%W)+9;camT.tz=wz((e/W)|0)+1;camT.dist=24;camT.pitch=.92;camT.yaw=.42;Object.assign(cam,camT);cam.dist=40;cam.pitch=1.1;
 snd.play('whoosh');hud.banner('TERM BEGINS','BUILD A BETTER TOWN THAN '+G.rivalName.toUpperCase(),2600);}
function pause(on){if(G.app!=='play')return;G.paused=on;$('pause').hidden=!on;$('b-pause').classList.toggle('on',on);if(on)snd.play('click');}
function toMenu(){G.app='menu';document.body.classList.remove('playing');$('hud').hidden=true;$('over').hidden=true;$('pause').hidden=true;$('menu').hidden=false;startDemo();showBest();}
function startDemo(){newSim(1+(Math.random()*99999|0));G.demo={a:new Mayor(sim,0,2,3),b:new Mayor(sim,1,2,4),t:0};G.rival=null;G.tod=.42;camT.tx=-6;camT.tz=4;camT.dist=50;camT.pitch=.7;Object.assign(cam,camT);}
function showBest(){const b=bestScore(ID);$('m-best').innerHTML=b?'BEST SCORE <b>'+fmt(b)+'</b>':'NO TERMS SERVED YET';}
function grade(sc){const k=G.term>400?1.8:1;return sc>=13000*k?'S':sc>=9000*k?'A':sc>=5500*k?'B':sc>=2500*k?'C':'D';}
function finish(){G.app='over';const me=sim.score(0),fo=sim.score(1);const won=me.total>fo.total;const gr=grade(me.total);
 const tok=5+Math.min(60,me.total/300|0)+(won?15:0);addRound(tok,won);const prev=bestScore(ID);saveBest(ID,me.total);
 G.lastAward={me,fo,won,gr,tok,diff:opt.diff,term:G.term};
 document.body.classList.remove('playing');$('hud').hidden=true;$('over').hidden=false;hud.inspect(-1);c3.setCursor([]);c3.setGhost(null);tip('');
 $('oeye').textContent='TERM COMPLETE · '+(G.term/60)+' MINUTES · VS '+G.rivalName.toUpperCase()+' ('+DIFF[opt.diff].name+')';
 const res=$('ores');res.textContent=won?'RE-ELECTED!':'VOTED OUT.';res.className='res'+(won?'':' lost');
 const rows=[['Citizens',me.pop,fo.pop],['Happiness '+me.happy+'% / '+fo.happy+'%',me.hp,fo.hp],['Landmarks ('+me.lms+' / '+fo.lms+')',me.lm,fo.lm],['Treasury',me.cash,fo.cash]];
 const T=$('ostats');T.innerHTML='<tr><th>SCORE</th><th>YOU</th><th>'+G.rivalName.toUpperCase()+'</th></tr>'+rows.map(r=>`<tr><td>${r[0]}</td><td class="me" data-v="${r[1]}">0</td><td data-v="${r[2]}">0</td></tr>`).join('')+`<tr class="tot"><td>TOTAL</td><td class="me" data-v="${me.total}">0</td><td data-v="${fo.total}">0</td></tr>`;
 const gEl=$('ograde');gEl.className='grade';gEl.textContent=gr;
 $('otok').innerHTML='+'+tok+' TOKENS'+(me.total>prev?' · <b>NEW BEST!</b>':' · BEST '+fmt(Math.max(prev,me.total)));
 const cells=[...T.querySelectorAll('td[data-v]')];const t0=performance.now();let ticks=0;
 const run=()=>{const u=Math.min(1,(performance.now()-t0)/1800),e=1-Math.pow(1-u,3);cells.forEach(c=>c.textContent=fmt(+c.dataset.v*e));if(++ticks%4===0&&u<1)snd.play('tick');if(u<1)requestAnimationFrame(run);else{gEl.classList.add('on','S A'.includes(gr)?gr:'x');snd.play(won?'grade':'lose');}};requestAnimationFrame(run);
 snd.play('whoosh');const e=sim.map.entries[0];camT.tx=-W/4;camT.tz=0;camT.dist=40;camT.pitch=.75;}
postButton($('post'),ID,()=>{const a=G.lastAward||{me:{total:0},fo:{total:0}};return[a.me.total,`Rivertown term: ${a.term/60} minutes vs ${['Easy','Normal','Hard'][a.diff]} rival. ${a.won?'Re-elected':'Voted out'}, grade ${a.gr}.\nCitizens ${a.me.pop}, happiness ${a.me.happy}%, landmarks ${a.me.lms}. Rival scored ${a.fo.total}.`];});
$('go').onclick=()=>{snd.play('click');start();};$('again').onclick=()=>{snd.play('click');start();};$('omenu').onclick=()=>{snd.play('click');toMenu();};
$('m-how').onclick=()=>{snd.play('click');const k=$('keys');k.hidden=!k.hidden;$('m-how').classList.toggle('on',!k.hidden);};
$('b-pause').onclick=()=>pause(!G.paused);$('resume').onclick=()=>pause(false);$('quit').onclick=()=>{pause(false);finish();};
$('b-menu').onclick=()=>{pause(true);};$('b-budget').onclick=()=>{snd.play('click');hud.budget();};$('bg-close').onclick=()=>hud.budget(false);
$('tx').oninput=e=>{sim.cities[0].tax=+e.target.value;hud.ledger();};
function applySound(){snd.on=opt.snd>0;snd.setMusic(opt.snd===1?.45:0);snd.setVol(opt.snd>0?.75:0);}

/* ================= events ================= */
const MS=[100,250,500,1000,2500,5000,8000,12000];
function events(){for(const e of sim.ev){c3.onEvent(e);const mine=e.o===0;
  switch(e.k){
   case'grow':if(mine&&G.app==='play'){const x=wx(e.i%W),z=wz((e.i/W)|0);const[sx,sy,on]=project(x,0,z);if(on&&Math.abs(sx-innerWidth/2)<innerWidth*.45)snd.play('grow',.6);if(e.l>=3)smoke.burst(x,.05,z,3,.4,['#d8ccb4'],.2,1,-.2,.3);}break;
   case'fire':if(G.app!=='play')break;if(mine){hud.say('Fire! Tap the red marker to send firefighters, or build a fire station.',true);snd.play('fire');hud.toast('FIRE IN YOUR TOWN!','bad');}break;
   case'burned':if(mine&&G.app==='play'){hud.toast('A building burned down','bad');}smoke.burst(wx(e.i%W),.3,wz((e.i/W)|0),30,1,['#5a5450','#3a3634','#8a8078'],.5,2.2,.2,.6);break;
   case'fireout':if(mine&&G.app==='play'){snd.play('out');}break;
   case'festival':if(G.app==='play'){if(mine){hud.banner('RIVERFEST!','HAPPINESS UP · TOURISTS IN TOWN');snd.play('festival');}else hud.toast(G.rivalName+'\'s town throws a festival','or');}G.fest=(G.fest||0)+(mine?MONTH:MONTH*.5);break;
   case'grant':if(mine&&G.app==='play'){hud.toast('State grant for a happy town · +'+money(e.amt),'good');snd.play('cash');}break;
   case'blackout':break;
   case'month':if(G.app==='play'){const C=sim.cities[0];if(C.ledger&&C.ledger.net>0)snd.play('cash');if(!$('budget').hidden)hud.ledger();
     const L=C.ledger;if(L){const e=sim.map.entries[0];floatText(camT.tx,.5,camT.tz,(L.net>=0?'+':'')+money(L.net)+' / MONTH',L.net>=0?'pos':'neg');}}break;}}
 sim.ev.length=0;}
function milestones(){if(G.app!=='play')return;const C=sim.cities[0];while(G.milestone<MS.length&&C.pop>=MS[G.milestone]){const m=MS[G.milestone++];
  const un=Object.entries(SERV).filter(([k,D])=>D.unlock&&D.unlock<=C.peakPop&&!G.unlocked.has(k));un.forEach(([k])=>G.unlocked.add(k));
  hud.banner(fmt(m)+' CITIZENS!',un.length?'UNLOCKED · '+un.map(([k,D])=>D.name.toUpperCase()).join(' · '):'THE TOWN IS GROWING',3000);snd.play('milestone');
  for(let k=0;k<5;k++)setTimeout(()=>firework(camT.tx+(Math.random()-.5)*8,camT.tz+(Math.random()-.5)*6),k*220);}
 // unlocks that happen between milestones
 for(const[k,D]of Object.entries(SERV))if(D.unlock&&D.unlock<=C.peakPop&&!G.unlocked.has(k)){G.unlocked.add(k);hud.toast('Unlocked: '+D.name,'or');snd.play('goal');}}
function firework(x,z){const cols=[['#ff4d00','#ffd27a'],['#7ad0ff','#ffffff'],['#ff7ad0','#ffe07a'],['#9aff7a','#ffffff']][(Math.random()*4)|0];
 glow.burst(x,4+Math.random()*2,z,46,2.4,cols,.13,1.3,-1.2,0);snd.play('firework',.5);}

/* ================= simulation stats for the advisor ================= */
let statT=0;
function stats(dt){statT+=dt;if(statT<1)return;statT=0;const C=sim.cities[0];let roads=0,jam=0,jr=0,sm=0,sn=0,lv=0,ln=0;
 for(let i=0;i<N;i++){if(sim.map.own[i]!==0)continue;const t=sim.type[i];if(t===ROAD&&sim.rconn[i]){roads++;jr++;jam+=sim.traffic[i]>.9?1:0;}else if(t===RES&&sim.lvl[i]){sn++;sm+=sim.poll[i]>.3?1:0;lv+=sim.lv[i];ln++;}}
 if(G.roads0==null&&G.elapsed>.5)G.roads0=roads;G.myRoads=G.roads0==null?0:Math.max(0,roads-G.roads0);G.jam=jr?jam/jr:0;G.smogHomes=sn?sm/sn:0;G.avgLv=ln?lv/ln:.5;
 G.lmReady=['wheel','stadium','uni','tower'].some(k=>{const D=SERV[k];return C.peakPop>=D.unlock&&!C.lms.includes(k)&&C.funds>=D.cost;});
 G.liveScore=[sim.score(0).total,sim.score(1).total];
 if(G.rival){const l=G.rival.log[0];$('r-log').textContent=l?G.rivalName+' '+l:'';}}

/* ================= main loop ================= */
let last=performance.now(),emT=0;
function step(dt){
 if(G.app==='play'&&!G.paused){G.elapsed+=dt;sim.step(dt);G.rival.update(dt);if(G.auto)G.auto.update(dt);G.tod=(G.tod+dt/120)%1;keyCam(dt);
  if(G.elapsed>=G.term){finish();}}
 else if(G.app==='menu'&&G.demo){const k=G.demo.t<140?6:1;G.demo.t+=dt*k;sim.step(dt*k);G.demo.a.update(dt*k);G.demo.b.update(dt*k);G.tod=(G.tod+dt/70)%1;camT.yaw+=dt*.04;}
 else if(G.app==='over'){sim.step(dt*.5);G.tod=(G.tod+dt/90)%1;camT.yaw+=dt*.05;}
 events();milestones();stats(dt);
 world.setTime(G.tod);G.world=world;
 camApply(dt);world.frame(dt,{x:cam.tx,z:cam.tz},cam.dist*.62);
 c3.update(dt,world.night,G.app==='play'?G.rival:null);
 traffic.update(dt,G.tod,world.night,gfx);
 // emitters: chimney smoke, cooling steam, fires
 emT+=dt;if(emT>.12){emT=0;for(const L of c3.em.values())for(const e of L){if(Math.random()<.55){const steam=e[4];smoke.emit(e[0],e[1],e[2],(Math.random()-.5)*.05,steam?.55:.32,(Math.random()-.5)*.05,steam?'#f4f4f2':'#9a958e',steam?.55:.22,steam?3.2:2.6,0,steam?2.2:1.8,steam?.55:.5);}}
  for(let i=0;i<N;i++)if(sim.burn[i]>0){const x=wx(i%W),z=wz((i/W)|0),h=.15+sim.lvl[i]*.12;for(let k=0;k<2;k++)glow.emit(x+(Math.random()-.5)*.4,h*Math.random(),z+(Math.random()-.5)*.4,(Math.random()-.5)*.1,.6+Math.random()*.4,(Math.random()-.5)*.1,Math.random()<.5?'#ff7a1a':'#ffc040',.22,.6,.2,.6,1);
   smoke.emit(x,h+.2,z,0,.5,0,'#4a4440',.4,2.4,0,2,.7);}
  if(sim.cities.some(C=>C.festival>0)&&world.night>.4&&Math.random()<.18){const m=sim.map,z=Math.random()*H*.8;firework(m.cx(z)-W/2,z-H/2);}}
 smoke.update(dt,.12);glow.update(dt,0);
 hudTick(dt);
 snd.update(dt,{pop:sim.cities[0].pop,night:world.night,zoom:clamp((cam.dist-6)/60,0,1),music:G.app!=='menu'||true});}
let hudT=0;function hudTick(dt){hudT+=dt;if(G.app==='play'&&hudT>.15){hudT=0;hud.update(.15);}updateMarks();}
function render(){const w=innerWidth,h=innerHeight;if(R.domElement.width!==Math.floor(w*R.getPixelRatio())||R.domElement.height!==Math.floor(h*R.getPixelRatio())){R.setSize(w,h,false);if(fxP)fxP.w=0;}
 camera.aspect=w/h;camera.updateProjectionMatrix();
 if(!fxP){fxP=cinematic(R,world.scene,camera,{ao:false,exposure:1.0,bloom:.38,bloomThreshold:.88,bloomRadius:.45,vignette:.22,saturation:1.06,grain:.008,aoStrength:.9,warm:.02,sharpen:.12,contrast:1.02,look:{vib:.25,split:.35,clar:.2}});fxP.w=0;tilt=gfx>0?tiltShift(fxP,w,h,2.4):null;}
 if(fxP.w!==w*9999+h){fxP.w=w*9999+h;fxP.setSize(w,h);if(tilt)tilt.set({w:w*R.getPixelRatio(),h:h*R.getPixelRatio()});}
 if(tilt){const z=clamp((cam.dist-8)/50,0,1);tilt.set({amt:(1.1+z*1.7)*(G.app==='menu'?1.25:1),band:.15+.07*(1-z),focus:.5});}
 if(fxP.bloom)fxP.bloom.strength=.26+world.night*.38;
 R.toneMappingExposure=1.02-world.night*.12;
 fxP.render();}
function loop(now){const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;step(dt);render();requestAnimationFrame(loop);}
requestAnimationFrame(loop);
addEventListener('resize',()=>{if(fxP)fxP.w=0;});
startDemo();showBest();

/* ================= test hook ================= */
window.RIVERTOWN={get state(){return G.app;},get sim(){return sim;},get G(){return G;},get hud(){return hud;},get rival(){return G.rival;},get quality(){return gfx;},get fx(){return fxP;},get renderer(){return R;},
 start(o={}){if(o.term)opt.term=o.term;if(o.diff!==undefined)opt.diff=o.diff;start();},step(dt=1/60){step(dt);},render,finish,toMenu,
 // scripted actions for tests: road(x0,z0,x1,z1), zone(kind,x0,z0,x1,z1), place(def,x,z), doze(...)
 road(x0,z0,x1,z1){return sim.buildRoad(0,lineTiles({x:x0,z:z0},{x:x1,z:z1}));},zone(k,x0,z0,x1,z1){return sim.zone(0,{r:RES,c:COM,i:IND}[k]||k,rectTiles({x:x0,z:z0},{x:x1,z:z1}));},
 place(def,x,z){return sim.place(0,def,x,z);},doze(x0,z0,x1,z1){return sim.doze(0,rectTiles({x:x0,z:z0},{x:x1,z:z1}));},
 autopilot(diff=2){G.auto=new Mayor(sim,0,diff,11);},
 fast(secs,dt=.1){for(let t=0;t<secs;t+=dt){if(G.app==='play'){G.elapsed+=dt;sim.step(dt);G.rival.update(dt);if(G.auto)G.auto.update(dt);if(G.elapsed>=G.term){finish();break;}}else{sim.step(dt);if(G.demo){G.demo.a.update(dt);G.demo.b.update(dt);}}events();}c3.fullRefresh();c3.flush();},
 pickAt(px,py){const r=canvas.getBoundingClientRect();ndc.set(px/r.width*2-1,-py/r.height*2+1);camApply(1);ray.setFromCamera(ndc,camera);const vis=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};return ray.intersectObjects(world.scene.children,true).filter(h=>vis(h.object)&&!h.object.isPoints).slice(0,12).map(h=>{const o=h.object;return[o.type,o.name,o.material&&o.material.type,o.geometry.attributes.position.count,h.point.x.toFixed(1),h.point.y.toFixed(2),h.point.z.toFixed(1),o.parent&&o.parent.type,o.parent&&Object.keys(o.parent.userData).join('/'),h.instanceId,o.material&&o.material.color&&o.material.color.getHexString(),o.renderOrder,(o.geometry.computeBoundingBox(),[o.geometry.boundingBox.min.toArray().map(v=>+v.toFixed(2)),o.geometry.boundingBox.max.toArray().map(v=>+v.toFixed(2))]),new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).toArray().map(v=>+v.toFixed(2)),o.parent&&o.parent.children.length,o.parent&&o.parent.parent&&o.parent.parent.type,o.material&&[o.material.transparent,o.material.opacity,o.material.depthWrite,!!o.material.map]];});},
 setTime(t){G.tod=t;},screen(x,z){camApply(1);const p=project(wx(x),0,wz(z));return[p[0],p[1]];},cam(o){Object.assign(camT,o);Object.assign(cam,camT);},tool(id,sub){if(sub){const t=TOOLS.find(t=>t.id===id);if(t)hud.sub[id]=sub;}hud.pick(id);},
 hover(x,z){hover={x,z,i:idx(x,z)};updatePreview();},dragTo(x,z){drag={a:hover};hover={x,z,i:idx(x,z)};updatePreview();},pause};
