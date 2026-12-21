// SUMMIT RUSH - a golden-hour snowboard career for Pixel Arcade (original game).
// Eight events on one 2.6 km mountain: races (beat three CPU riders to the bottom, gates add points) and trick contests
// (out-score them with combos). Riding: slope gravity on a real height field with edge grip, carving, tucking, braking,
// a charged ollie, spins, front and back flips, six grabs, rails and boxes to grind, a combo chain with a multiplier and a
// boost meter fed by tricks. Shortcut gullies, cornice cliffs, hidden ice crystals (kept between runs), checkpoints with
// respawn, an avalanche event and a whiteout. Riders, boards, lift chairs and pines are Blender sculpts (sculpt.js).
// Modules: course.js (the mountain as maths, events), world.js (what you see), fx.js (spray, trails, avalanche, smoke).
import * as THREE from '../vendor/three.module.min.js';
import {cinematic,bindQualityKey,quality} from '../js/fx3d.js';
import {addRound,bestScore,saveBest} from '../js/kit3d/score.js';
import {postButton,stored,pickers} from '../js/kit3d/ui.js';
import {L,cl,lerp,cx,base,ground,KICK,RAIL,GATE,CP,CRYS,SC,scX,inShortcut,treeHit,towerHit,EVENTS,CLIFF} from './course.js';
import {buildWorld,glowTex} from './world.js';
import {Rider,makeBoard,kitMat,META} from './sculpt.js';
import {makeSpray,makeTrails,makeAvalanche,makeSmoke} from './fx.js';

const $=id=>document.getElementById(id);
const ID='summitrush',DT=1/60,G=9.8;
const DIFF=[{drag:.0037,skill:.45,fail:.16,sc:0,boost:0},{drag:.00315,skill:.72,fail:.08,sc:.35,boost:.4},{drag:.00268,skill:1,fail:.035,sc:.75,boost:1}];
const PLACE_PTS=[1500,1000,600,300],ORD=['1ST','2ND','3RD','4TH'],TOKENS=[25,12,8,5],MEDAL=['GOLD','SILVER','BRONZE',''];
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
// the crew: four sculpted riders; you pick one, the other three are your rivals
const CREW=[
 {id:'rhea',name:'RHEA',kit:'rhea',skin:'#f0c4a0',jacket:'#e8503a',pants:'#26304a',trim:'#1c2230',hair:'#6a2c1a',helm:'#f4f4f2',lens:'#ffb030',board:['#1a2a4a','#e8503a','#ffd04a','#e8503a'],kind:'twin',style:'smooth'},
 {id:'tomas',name:'TOMAS',kit:'tomas',skin:'#c89070',jacket:'#e8b030',pants:'#4a5a3a',trim:'#2a2a2a',hair:'#3a2414',helm:'#2a2c30',lens:'#3a9aff',board:['#f0ece0','#2a2a34','#3a9aff','#2a2a2a'],kind:'free',style:'power'},
 {id:'ines',name:'INES',kit:'ines',skin:'#8a5a3a',jacket:'#14a8b0',pants:'#1a1c24',trim:'#f0f0f0',hair:'#141010',helm:'#f4f4f4',lens:'#c050ff',board:['#14a8b0','#1a1c24','#ffffff','#c050ff'],kind:'free',style:'race'},
 {id:'dax',name:'DAX',kit:'dax',skin:'#e8b898',jacket:'#8a4ad8',pants:'#3a3a44',trim:'#ffd04a',hair:'#e0c080',helm:'#ff7a2a',lens:'#4aff9a',board:['#ffd04a','#8a4ad8','#ff4a8a','#ff7a2a'],kind:'twin',style:'park'}];
const GRABS={indy:{name:'INDY',hand:'R',pt:[-.05,0,.15],pts:1,dp:{rootR:[.1,-.2,0]}},mute:{name:'MUTE',hand:'L',pt:[.06,0,.15],pts:1,dp:{rootR:[.1,.2,0]}},melon:{name:'MELON',hand:'L',pt:[0,0,-.15],pts:1.1,dp:{rootR:[-.25,.5,0],spine:[0,.3,0]}},stale:{name:'STALEFISH',hand:'R',pt:[-.1,0,-.15],pts:1.2,dp:{rootR:[-.25,-.5,0],spine:[0,-.3,0]}},nose:{name:'NOSE GRAB',hand:'L',pt:[.62,0,0],pts:1.15,dp:{rootR:[0,.3,-.5],spine:[0,0,-.3],root:[.12,0,0]}},tail:{name:'TAIL GRAB',hand:'R',pt:[-.62,0,0],pts:1.1,dp:{rootR:[0,-.3,.5],spine:[0,0,.3],root:[-.12,0,0]}}};
const GKEYS={KeyJ:'indy',KeyK:'melon',KeyL:'nose',KeyI:'tail',KeyU:'mute',KeyO:'stale'};
const COMBO_WIN=2.2;

/* ================= renderer + world ================= */
const canvas=$('c');const R=new THREE.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:false});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();const cam=new THREE.PerspectiveCamera(60,1,.3,22000);
const W=buildWorld(R,scene);W.setTod('gold');
const spray=makeSpray(scene,W.SUN),trails=makeTrails(scene,W.SUN),aval=makeAvalanche(scene,glowTex()),smoke=makeSmoke(scene,W.smokeAt,glowTex());
const riderMat=kitMat();

/* ================= riders ================= */
function makeRacer(c,i){const g=new THREE.Group(),board=makeBoard(c.kind,c.board),rider=new Rider(c,riderMat);rider.mesh.rotation.y=-Math.PI/2;g.add(board,rider.mesh);scene.add(g);
 const sh=new THREE.Mesh(new THREE.CircleGeometry(.9,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x2a3050,transparent:true,opacity:.22,depthWrite:false}));sh.scale.set(.55,1,1.1);scene.add(sh);
 return{i,c,g,board,rider,sh,bm:board.userData,pose:null,trail:{on:false},x:0,z:0,y:0,vx:0,vz:0,vy:0,h:0,gp:0,air:false,airT:0,yaw:0,pitch:0,lean:0,sw:0,grab:null,grabT:0,grabW:0,grabs:[],stun:0,tumble:0,
  grind:null,gs:0,gsp:0,bal:0,gridT:0,fin:false,finT:0,gates:0,cp:0,boost:0,boosting:false,trick:0,best:0,bestName:'',combo:null,tuck:0,charge:0,lane:0,st:0,crash:0,cel:0,claw:0,stuck:0,ai:{}};}
let crewSel=0;let racers=[];let P=null;
function buildRacers(sel){for(const r of racers){scene.remove(r.g,r.sh);}const order=[sel,...[0,1,2,3].filter(i=>i!==sel)];racers=order.map((ci,i)=>makeRacer(CREW[ci],i));P=racers[0];
 const dots=$('dots');dots.innerHTML='';racers.slice(1).forEach(r=>{const d=document.createElement('i');d.style.background=r.c.jacket;r.dot=d;dots.appendChild(d);});}
const sp=r=>Math.hypot(r.vx,r.vz);

/* ================= sound ================= */
const snd={ac:null,vol:.8};
function boot(){if(snd.ac){if(snd.ac.state==='suspended')snd.ac.resume();return;}try{const ac=new (window.AudioContext||window.webkitAudioContext)();snd.ac=ac;const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ac.destination);snd.out=ac.createGain();snd.out.gain.value=snd.vol;snd.out.connect(comp);
 const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=buf.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.97*b+.03*w;d[i]=i%2?w:b*3;}snd.noise=buf;
 const bed=(type,f,q)=>{const s=ac.createBufferSource();s.buffer=buf;s.loop=true;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(snd.out);s.start();return{f:fl,g};};
 snd.wind=bed('lowpass',600,.5);snd.carve=bed('bandpass',2400,1.2);snd.grind=bed('bandpass',3400,9);snd.rumble=bed('lowpass',120,.7);}catch(e){snd.ac=null;}}
function blip(f0,f1,dur,vol=.15,type='triangle',delay=0){const ac=snd.ac;if(!ac)return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(snd.out);o.start(t);o.stop(t+dur+.02);}
function thump(vol=.4,f=380){const ac=snd.ac;if(!ac)return;const t=ac.currentTime,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=snd.noise;fl.type='lowpass';fl.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);s.connect(fl);fl.connect(g);g.connect(snd.out);s.start(t);s.stop(t+.4);}
function chime(n=3,base=660){for(let i=0;i<n;i++)blip(base*Math.pow(1.26,i),base*Math.pow(1.26,i)*1.01,.35,.07,'sine',i*.07);}
function cheer(){const ac=snd.ac;if(!ac)return;const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=snd.noise;f.type='bandpass';f.frequency.value=1400;f.Q.value=.8;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.22,t+.3);g.gain.exponentialRampToValueAtTime(.001,t+2.4);s.connect(f);f.connect(g);g.connect(snd.out);s.start(t);s.stop(t+2.5);}

/* ================= state, options, input ================= */
const opt={diff:1,vol:.8,crew:0};const save=stored('pxd_summitrush_opt',opt);const seg=pickers(opt,save);
const career=(()=>{try{return JSON.parse(localStorage.getItem('pxd_summitrush_career'))||{};}catch(e){return{};}})();career.medals=career.medals||{};career.crys=career.crys||[];
const saveCareer=()=>{try{localStorage.setItem('pxd_summitrush_career',JSON.stringify(career));}catch(e){}};
let app='menu',cdT=0,raceT=0,result=null,endT=0,gfx=quality(),override=null,autopilot=false,EV=EVENTS[0],evIdx=0,LIMIT=120,Z0=0,Z1=L,avF=-1e9,avOn=false,shake=0,runCrys=[],penalty=0,clock=0;
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(e.code==='Escape'&&!e.repeat){if(app==='race'||app==='count')pause();else if(app==='paused')resume();}
 if(e.code==='KeyR'&&!e.repeat&&app==='race')respawn(P,'RESPAWN');boot();});
addEventListener('keyup',e=>{keys[e.code]=false;});
const touch={l:0,r:0,j:0,t:0,g:0};if(matchMedia('(pointer:coarse)').matches){for(const[id,k]of[['tL','l'],['tR','r'],['tJ','j'],['tT','t'],['tG','g']]){const b=$(id);b.onpointerdown=e=>{e.preventDefault();touch[k]=1;boot();};b.onpointerup=b.onpointerleave=()=>touch[k]=0;}}
let touchGrab='indy';
function readInput(){if(override)return override;const pad=(navigator.getGamepads?[...navigator.getGamepads()].find(Boolean):null);const ax=pad?pad.axes[0]:0,ay=pad?pad.axes[1]:0,bt=i=>!!(pad&&pad.buttons[i]&&pad.buttons[i].pressed);
 const l=keys.KeyA||keys.ArrowLeft||touch.l||ax<-.3,r=keys.KeyD||keys.ArrowRight||touch.r||ax>.3;
 let grab=null;for(const k in GKEYS)if(keys[k])grab=GKEYS[k];if(!grab&&touch.g)grab=touchGrab;if(!grab&&bt(2))grab='indy';if(!grab&&bt(3))grab='melon';if(!grab&&bt(1))grab='nose';
 return{st:(r?1:0)-(l?1:0),t:!!(keys.KeyW||keys.ArrowUp||touch.t||ay<-.5||(pad&&pad.buttons[7]&&pad.buttons[7].value>.3)),b:!!(keys.KeyS||keys.ArrowDown||ay>.5||(pad&&pad.buttons[6]&&pad.buttons[6].value>.3)),
  j:!!(keys.Space||touch.j||bt(0)),boost:!!(keys.ShiftLeft||keys.ShiftRight||bt(5)),grab};}

/* ================= HUD ================= */
function toast(t,cls=''){const d=document.createElement('div');d.textContent=t;if(cls)d.className=cls;$('toasts').prepend(d);setTimeout(()=>d.remove(),1500);while($('toasts').children.length>3)$('toasts').lastChild.remove();}
const fmt=s=>{s=Math.max(0,s);const m=Math.floor(s/60),ss=Math.floor(s%60);return m+':'+(ss<10?'0':'')+ss;};
const fmtT=s=>{const m=Math.floor(s/60),ss=s%60;return m+':'+(ss<10?'0':'')+ss.toFixed(2);};
const trickPts=n=>n*n*100+50*n;
function standings(){if(EV.mode==='trick')return racers.slice().sort((a,b)=>b.trick-a.trick);return racers.slice().sort((a,b)=>(a.fin&&b.fin)?a.finT-b.finT:a.fin?-1:b.fin?1:b.z-a.z);}
function liveScore(){return EV.mode==='trick'?P.trick+runCrys.length*250:P.gates*100+P.trick+runCrys.length*250-penalty;}
function hud(){const st=standings(),pl=st.indexOf(P);$('place').innerHTML=(pl+1)+'<i>'+ORD[pl].slice(-2)+'</i><small>/4</small>';$('place').className=pl===0?'p1':'';
 const left=LIMIT-raceT;$('clock').textContent=fmt(left);$('clock').className='pill'+(left<20?' low':'');$('spd').textContent=Math.round(sp(P)*3.6)+' KM/H'+(P.tuck?' · TUCK':'')+(P.boosting?' · BOOST':'');
 $('pts').textContent=liveScore();$('gates').textContent=EV.mode==='race'?'GATES '+P.gates+'/'+gatesIn().length:'RIVAL BEST '+Math.max(...racers.slice(1).map(r=>r.trick));$('trk').textContent='CRYSTALS '+career.crys.length+'/'+CRYS.length;
 $('prog').style.width=cl((P.z-Z0)/(Z1-Z0)*100,0,100)+'%';for(const r of racers.slice(1))r.dot.style.left=cl((r.z-Z0)/(Z1-Z0)*100,0,100)+'%';
 $('boost').style.width=(P.boost*100)+'%';$('boostw').className=P.boost>.98?'full':'';
 const c=P.combo;if(c){$('combo').hidden=false;$('cnames').textContent=c.names.slice(-4).join(' + ');$('cpts').textContent=Math.round(c.base)+' × '+c.mult;$('ctime').style.width=(P.air||P.grind?100:cl(c.t/COMBO_WIN*100,0,100))+'%';}else $('combo').hidden=true;
 if(P.grind){$('bal').hidden=false;$('balk').style.left=(50+P.bal*46)+'%';}else $('bal').hidden=true;
 if(avOn){$('aval').hidden=false;const gap=P.z-avF;$('aval').textContent='AVALANCHE '+Math.max(0,Math.round(gap))+' M BEHIND';$('aval').className=gap<40?'pill low':'pill';}else $('aval').hidden=true;}
const gatesIn=()=>GATE.filter(g=>g.z>Z0+10&&g.z<Z1);

/* ================= combos and tricks ================= */
function addTrick(r,name,pts){if(!r.combo)r.combo={names:[],base:0,mult:0,t:COMBO_WIN,count:{}};const c=r.combo,k=name.replace(/^SWITCH /,'');const rep=c.count[k]||0;c.count[k]=rep+1;pts=Math.round(pts*Math.pow(.6,rep));
 c.base+=pts;c.mult+=1;c.names.push(name);c.t=COMBO_WIN;if(r===P){toast(name+' +'+pts,'g');blip(520,1040,.16,.1);}}
function bankCombo(r){const c=r.combo;if(!c)return;const total=Math.round(c.base*c.mult);r.trick+=total;if(total>r.best){r.best=total;r.bestName=c.names.join(' + ');}r.boost=Math.min(1,r.boost+total/2600);r.combo=null;
 if(r===P&&total>0){if(c.mult>1){toast('COMBO ×'+c.mult+'  +'+total,'big');chime(Math.min(5,c.mult+1));}r.claw=c.mult>2||total>2500?1.2:0;}}
function loseCombo(r){if(r.combo&&r===P&&r.combo.mult>0)toast('COMBO LOST','bad');r.combo=null;}
function spinName(r,n){if(!n)return'';const deg=n*180,fs=(r.yaw>0)!==(r.sw>0);return(fs?'FS ':'BS ')+deg;}
function landTrick(r){const n=Math.round(Math.abs(r.yaw)/Math.PI),f=Math.round(Math.abs(r.pitch)/(2*Math.PI)),err=Math.abs(r.yaw-Math.round(r.yaw/Math.PI)*Math.PI),perr=Math.abs(r.pitch-Math.round(r.pitch/(2*Math.PI))*2*Math.PI);
 const v=new THREE.Vector3(r.vx,0,r.vz);
 if(err<.78&&perr<.85){let pts=0,parts=[];if(r.takeSw&&n)parts.push('SWITCH');
  if(f){const back=r.pitch<0;if(n>=2){parts.push((back?'RODEO ':'CORK ')+n*180);pts+=trickPts(n)+900*f;}else{parts.push((f>1?['','','DOUBLE ','TRIPLE '][Math.min(f,3)]:'')+(back?'BACKFLIP':'FRONTFLIP'));pts+=900*f+(n?150:0);}}
  else if(n){parts.push(spinName(r,n));pts+=trickPts(n);}
  if(r.grabs.length){const g=r.grabs[r.grabs.length-1],gd=GRABS[g.id];parts.push(gd.name);pts+=Math.round((120+300*Math.min(1.5,g.t))*gd.pts);if(r.grabs.length>1)pts+=200*(r.grabs.length-1);}
  if(r.airT>1.1){pts+=Math.round(r.airT*60);if(!parts.length)parts.push('BIG AIR');}
  const sketchy=r.grab&&r.grabW>.6;if(sketchy)pts=Math.round(pts*.5);
  if(pts>0&&parts.length)addTrick(r,parts.join(' ')+(sketchy?' (SKETCHY)':''),pts);
  if(n%2)r.sw^=1;if(r===P)thump(.3);spray.emit(r.x,r.y,r.z,r.vx*.3,1,r.vz*.3,26,.6);
  r.cel=0;if(r===P&&pts>1800&&!r.combo)r.claw=1;}
 else crash(r,'WIPEOUT');
 r.yaw=0;r.pitch=0;r.grab=null;r.grabs=[];if(r===P){const gk=Object.keys(GRABS);touchGrab=gk[(gk.indexOf(touchGrab)+1)%gk.length];}}
function crash(r,why){r.log=r.log||{};r.log[why]=(r.log[why]||0)+1;const s=sp(r);r.vx*=.25;r.vz*=.25;r.stun=1.7;r.tumble=0;r.crash=1;loseCombo(r);r.grab=null;r.grabs=[];r.grind=null;r.yaw=0;r.pitch=0;r.boosting=false;
 if(r===P){toast(why,'bad');thump(.6);shake=.6;}spray.emit(r.x,r.y,r.z,r.vx,2,r.vz,80,.85,1.4,4);}
function respawn(r,why){r.log=r.log||{};r.log['R:'+why]=(r.log['R:'+why]||0)+1;let z=CP.filter(c=>c<=r.z+1&&c>=Z0).pop();if(z==null)z=Z0;if(avOn)z=Math.max(z,avF+35);z=Math.min(Math.max(z,Z0)+(z===Z0?8:4),Z1-5);
 r.z=z;r.x=cx(z)+(r.i-1.5)*2;r.y=ground(r.x,z);r.gp=r.y;const d=Math.atan2(cx(z+5)-cx(z-5),10);r.h=d;r.vx=Math.sin(d)*9;r.vz=Math.cos(d)*9;r.vy=0;r.air=false;r.stun=0;r.crash=0;r.grind=null;r.yaw=r.pitch=0;r.grab=null;r.grabs=[];loseCombo(r);r.trail.on=false;r.stuck=0;
 if(r===P){toast(why||'RESPAWN','bad');blip(440,220,.3,.1);}}

/* ================= rider physics ================= */
function tickRider(r,dt,inp){const fin=r.fin;let st=inp.st;r.tuck=!!inp.t&&!r.air&&!r.grind;
 if(r.stun>0){r.stun-=dt;st=0;r.tumble+=dt;if(r.stun<=0){r.crash=0;const d=Math.atan2(cx(r.z+5)-cx(r.z-5),10);r.h=d;}}
 if(r.claw>0)r.claw-=dt;if(r.combo&&!r.air&&!r.grind){r.combo.t-=dt;if(r.combo.t<=0)bankCombo(r);}
 // boost
 r.boosting=!!inp.boost&&r.boost>0&&!r.air&&r.stun<=0&&!fin;if(r.boosting)r.boost=Math.max(0,r.boost-.22*dt);
 if(r.grind){tickGrind(r,dt,inp);return;}
 let s=sp(r);
 if(!r.air){
  // steering, slope gravity, edge grip
  if(!fin&&r.stun<=0){const tr=(1.9-Math.min(s,40)*.022)*(r.tuck?.65:1);r.h+=-st*tr*dt;}
  const cd=Math.atan2(cx(r.z+6)-cx(r.z-6),12);r.h=cd+cl(wrap(r.h-cd),-1.45,1.45);
  const e=.5,gx=(ground(r.x+e,r.z)-ground(r.x-e,r.z))/(2*e),gz=(ground(r.x,r.z+e)-ground(r.x,r.z-e))/(2*e),k=G/(1+gx*gx+gz*gz);
  r.vx-=gx*k*dt;r.vz-=gz*k*dt;s=sp(r);
  const th=s>.4?Math.atan2(r.vx,r.vz):r.h,diff=wrap(r.h-th),grip=(r.stun>0?1.2:inp.b?2.6:5.2)*dt,turn=cl(diff,-grip,grip),nt=th+turn;
  let ns=s*(1-Math.abs(turn)*.05);const scn=inShortcut(r.x,r.z);if(scn!==r.inSC){r.inSC=scn;if(scn&&r===P){toast('SHORTCUT · '+scn.name,'g');chime(3,520);}}
  const drag=(scn?(scn.kind==='canyon'?.4:.42):1)*(r.i?DIFF[opt.diff].drag*(EV.mode==='race'?(P.z-r.z>140?.86:r.z-P.z>140?1.14:1):1):(r.tuck?.0019:.0031));
  ns+=(-drag*ns*ns-st*st*ns*.03-(inp.b?9:0)-.3+(r.boosting?7.5:0))*dt;if(fin)ns-=7*dt;if(r.stun>0)ns-=5*dt;ns=Math.max(0,ns);
  if(Math.cos(diff)<-.2&&s<3)ns=0;
  r.vx=Math.sin(nt)*ns;r.vz=Math.cos(nt)*ns;r.skid=Math.abs(diff);
  // the ollie: hold to crouch and load, release to pop
  if(inp.j&&r.stun<=0&&!fin)r.charge=Math.min(.5,r.charge+dt);
  else if(r.charge>0){if(r.stun<=0&&!fin){r.vy+=4.2+r.charge*5.2;r.air=true;r.airT=0;r.takeSw=r.sw;if(r===P)blip(300,560,.12,.08);if(r.i||autopilot)aiTakeoff(r);}r.charge=0;}
  const hx=Math.sin(r.h),hz=Math.cos(r.h);
  if(ns>9&&(Math.abs(st)>.3||r.skid>.25)&&Math.random()<.9)spray.emit(r.x-hx*.6,r.y,r.z-hz*.6,-hz*st*4,1.2,hx*st*4,2+(r.skid>.4?3:0),.45);
  if(inShortcut(r.x,r.z)&&ns>8&&Math.random()<.5)spray.emit(r.x-hx,r.y,r.z-hz,r.vx*.2,2.2,r.vz*.2,2,.7,1.1,1.5);
  r.lean=lerp(r.lean,cl(st*Math.min(1,ns/12)*.55+(inp.b?.3*(r.sw?-1:1):0),-.7,.7),.12);}
 else{r.airT+=dt;r.charge=0;
  if(r.stun<=0){r.yaw+=st*7.4*dt;r.pitch+=((inp.t?1:0)-(inp.b?1:0))*6.2*dt;
   if(inp.grab){if(r.grab!==inp.grab){r.grab=inp.grab;r.grabs.push({id:inp.grab,t:0});}r.grabs[r.grabs.length-1].t+=dt;}else r.grab=null;}
  r.vx*=1-.02*dt;r.vz*=1-.02*dt;r.lean=lerp(r.lean,0,.08);}
 const pz=r.z,px=r.x;r.x+=r.vx*dt;r.z+=r.vz*dt;
 // gates
 if(EV.mode==='race')for(const g of GATE)if(g.z>Z0&&g.z<Z1&&pz<g.z&&r.z>=g.z&&Math.abs(r.x-g.x)<4.5){r.gates++;if(r===P){toast('GATE +100');blip(880,1320,.12,.1,'sine');g.flash=1;}}
 // checkpoints
 for(let i=0;i<CP.length;i++)if(CP[i]>Z0+20&&pz<CP[i]&&r.z>=CP[i]&&CP[i]<Z1){r.cp=i;if(r===P){toast('CHECKPOINT');blip(660,990,.2,.08,'sine');}}
 // crystals
 if(r===P)for(const c of CRYS){if(runCrys.includes(c))continue;const dx=r.x-c.x,dz=r.z-c.z,dy=r.y+.9-c.y;if(dx*dx+dz*dz+dy*dy<2.6*2.6){runCrys.push(c);if(!career.crys.includes(CRYS.indexOf(c))){career.crys.push(CRYS.indexOf(c));saveCareer();}c.obj.visible=false;toast('ICE CRYSTAL +250 · '+career.crys.length+'/'+CRYS.length,'g');chime(4,880);spray.emit(c.x,c.y,c.z,0,1,0,30,.35,1,3);}}
 // rails: lock on when the board meets a rail or box from above (or rides into a low box)
 if(r.stun<=0&&!fin)for(const rl of RAIL){const dx=rl.x1-rl.x0,dz=rl.z1-rl.z0,t=((r.x-rl.x0)*dx+(r.z-rl.z0)*dz)/(rl.len*rl.len);if(t<.02||t>.92)continue;const qx=rl.x0+dx*t,qz=rl.z0+dz*t,lat=Math.hypot(r.x-qx,r.z-qz);if(lat>rl.w+.38)continue;
  const top=lerp(rl.y0,rl.y1,t);if(r.y>top-.65&&r.y<top+.7&&r.vy<2.5){startGrind(r,rl,t*rl.len);return;}}
 // vertical
 r.vy-=G*dt;r.y+=r.vy*dt;const gr=ground(r.x,r.z);
 if(r.y<=gr){if(r.air&&r.airT>.2)landTrick(r);else if(r.air){r.yaw=0;r.pitch=0;r.grab=null;r.grabs=[];}r.air=false;r.vy=Math.min(14,(gr-r.gp)/dt);r.y=gr;}
 else if(r.y-gr>.35&&!r.air){r.air=true;r.airT=0;r.takeSw=r.sw;if(r.i||autopilot)aiTakeoff(r);}
 r.gp=gr;
 // obstacles: trees and lift towers
 if(r.stun<=0&&r.y-gr<2.5){const t=treeHit(r.x,r.z);if(t&&sp(r)>4){crash(r,t.tower?'LIFT TOWER!':'TREE!');const dx=r.x-t.x,dz=r.z-t.z,d=Math.hypot(dx,dz)||1;r.x=t.x+dx/d*1.2;r.z=t.z+dz/d*1.2;}}
 // out of bounds / stuck
 const dd=Math.abs(r.x-cx(r.z));if(dd>118&&!inShortcut(r.x,r.z))respawn(r,'OUT OF BOUNDS');
 if(!r.air&&sp(r)<.8&&!fin&&r.stun<=0){r.stuck+=dt;if(r.stuck>4)respawn(r,'BACK ON THE HILL');}else r.stuck=0;
 if(!fin&&r.z>=Z1){r.fin=true;r.finT=raceT;bankCombo(r);if(r===P){const pl=standings().indexOf(P);toast(EV.mode==='race'?ORD[pl]+' ACROSS THE LINE':'RUN COMPLETE','big');blip(660,1320,.4,.15);cheer();endT=3.2;r.cel=4;}else r.cel=3;}}
function startGrind(r,rl,s){r.log=r.log||{};r.log.grind=(r.log.grind||0)+1;r.grind=rl;r.gs=s;const d=sp(r);r.gsp=Math.max(6,d*.9);r.bal=(Math.random()-.5)*.2;r.air=false;r.airT=0;r.gridT=0;
 r.slide=Math.abs(Math.sin(r.yaw))>.6;r.yaw=Math.round(r.yaw/(Math.PI/2))*(Math.PI/2);r.pitch=0;r.grab=null;r.grabs=[];if(r===P){blip(1800,1600,.1,.06,'square');}}
function tickGrind(r,dt,inp){const rl=r.grind,dx=(rl.x1-rl.x0)/rl.len,dz=(rl.z1-rl.z0)/rl.len,slope=(rl.y1-rl.y0)/rl.len;r.gridT+=dt;
 r.gsp+=(-G*slope-.6-(inp.b?4:0))*dt;r.gs+=r.gsp*dt;r.h=Math.atan2(dx,dz);r.vx=dx*r.gsp;r.vz=dz*r.gsp;
 const t=r.gs/rl.len;r.x=rl.x0+dx*r.gs;r.z=rl.z0+dz*r.gs;r.y=lerp(rl.y0,rl.y1,t)+.02;r.vy=-slope*r.gsp;
 // balance: drifts away from centre, steer against it
 r.bal+=(r.bal*1.6+(Math.random()-.5)*1.4)*dt-(r.i?r.bal*3:(inp.st*2.4*(r.sw?-1:1)))*dt;
 if(r.i)r.bal*=.98;
 r.lean=lerp(r.lean,r.bal*.5,.2);if(Math.random()<.5)spray.emit(r.x,r.y,r.z,(Math.random()-.5)*2,1,(Math.random()-.5)*2,1,.18,.4,1);
 const off=()=>{const m=Math.round(r.gridT*rl.len/Math.max(1e-3,rl.len)*r.gsp*(rl.kind==='box'?40:55)/10)*10+(r.slide?150:100);
  addTrick(r,(rl.kind==='box'?'BOX ':'RAIL ')+(r.slide?'BOARDSLIDE':'50-50'),m);r.grind=null;r.air=true;r.airT=0;r.takeSw=r.sw;r.gp=ground(r.x,r.z);r.ai={...r.ai,spin:0,flip:0,grab:null,botch:false};};
 if(Math.abs(r.bal)>1){off();r.x+=Math.sign(r.bal)*dz*.6;r.z-=Math.sign(r.bal)*dx*.6;r.vy=1;if(r===P)toast('OFF BALANCE','bad');return;}
 if(inp.j&&r.gridT>.15){off();r.vy=5.2;if(r===P)blip(300,560,.12,.08);r.charge=0;return;}
 if(r.gs>=rl.len||r.gs<0||r.gsp<1){off();r.vy=1.5;}}

/* ================= CPU riders ================= */
function aiTakeoff(r){// how long will this air last? simulate the arc over the terrain
 let x=r.x,z=r.z,y=r.y,vy=r.vy,t=0;while(t<4){vy-=G*.04;y+=vy*.04;x+=r.vx*.04;z+=r.vz*.04;t+=.04;if(y<=ground(x,z))break;}
 const D=DIFF[opt.diff],ambition=(EV.mode==='trick'?1:.55)*D.skill,maxHalves=Math.floor((t-.25)*7.4/Math.PI*ambition+.15);
 let n=Math.max(0,Math.min(6,maxHalves-(Math.random()<.4?1:0)));if(t<.45)n=0;
 const flip=opt.diff>=1&&t>1.25&&Math.random()<.3*D.skill*(EV.mode==='trick'?1.6:.6)?(Math.random()<.5?1:-1):0;if(flip)n=Math.min(n,2*Math.floor(n/2));
 r.ai.spin=n*Math.PI*(Math.random()<.5?-1:1);r.ai.flip=flip*2*Math.PI;r.ai.air=t;r.ai.grab=(t>.8&&Math.random()<.4+.5*D.skill)?Object.keys(GRABS)[Math.floor(Math.random()*6)]:null;
 r.ai.botch=Math.random()<D.fail;}
function think(r){const D=DIFF[opt.diff],s=sp(r),look=12+s*.6,tz=r.z+look;let tx=cx(tz)+r.lane;
 if(EV.mode==='race'){const gn=GATE.find(g=>g.z>r.z&&g.z<r.z+look*1.5&&g.z<Z1);if(gn)tx=lerp(tx,gn.x,.7);
  for(const c of SC){if(r.ai['sc'+c.z0]===undefined)r.ai['sc'+c.z0]=Math.random()<D.sc;if(r.ai['sc'+c.z0]&&tz>c.z0&&tz<c.z1+10&&r.z>c.z0-30)tx=scX(c,cl(tz,c.z0,c.z1));}}
 else{const rl=RAIL.find(q=>q.z0>r.z+8&&q.z0<r.z+60);if(rl&&D.skill>.5&&(r.ai.railPick??(r.ai.railPick=Math.random()<D.skill))){tx=rl.x0+(rl.x1-rl.x0)*cl((tz-rl.z0)/(rl.z1-rl.z0),0,1);if(rl.kind==='rail'&&!r.air&&rl.z0-r.z<s*.3&&rl.z0-r.z>0&&Math.abs(r.x-rl.x0)<1.2)r.charge=.2;}else r.ai.railPick=undefined;}
 const kn=KICK.find(k=>k.z>r.z&&k.z<r.z+45);if(kn&&Math.abs(kn.x-tx)<16)tx=kn.x;
 // swerve around trees ahead
 for(const d of[5,9,14]){const hx=Math.sin(r.h),hz=Math.cos(r.h),t=treeHit(r.x+hx*d,r.z+hz*d,1.6);if(t){tx=r.x+(t.x>r.x+hx*d?-4:4);break;}}
 const hd=Math.atan2(tx-r.x,look);r.st=cl((r.h-hd)*2.4,-1,1);if(Math.random()<.004)r.lane=(Math.random()-.5)*14;
 const inp={st:r.st,t:EV.mode==='race'||s<16,b:false,j:false,boost:r.boost>.3&&Math.random()<D.boost*.02?true:r.boosting&&r.boost>.05,grab:null};
 if(r.air&&r.stun<=0){const a=r.ai,tgtY=a.botch?(a.spin||Math.PI)*.5:a.spin||0;inp.st=cl((tgtY-r.yaw)*2.5,-1,1);const tp=a.flip||0;inp.t=tp>0&&r.pitch<tp-.05;inp.b=tp<0&&r.pitch>tp+.05;
  if(a.grab&&r.airT>.15&&r.airT<(a.air||1)-.3)inp.grab=a.grab;}
 if(r.grind)inp.st=0;
 // ollie bumps in the trick contest
 if(EV.mode==='trick'&&!r.air&&!r.grind&&r.combo&&r.combo.t<.6&&r.combo.mult<1+D.skill*3&&Math.random()<.05*D.skill&&s>10)r.charge=.3;
 return inp;}

/* ================= event flow ================= */
function setupEvent(i){evIdx=i;EV=EVENTS[i];LIMIT=EV.limit;Z0=EV.from;Z1=EV.to;W.setTod(EV.tod);W.placeArches(Z0,Z1);W.gateGroup.visible=EV.mode==='race';
 for(const g of GATE){const on=g.z>Z0+10&&g.z<Z1;for(const p of g.poles)p.visible=on;}
 for(const c of CRYS)c.obj.visible=!career.crys.includes(CRYS.indexOf(c));
 post=null;}
function place0(){const xs=[-3,3,-9,9];racers.forEach((r,i)=>{r.z=Z0+8+(i%2)*2;r.x=cx(r.z)+xs[i];r.y=ground(r.x,r.z);r.gp=r.y;r.vy=0;r.h=Math.atan2(cx(r.z+5)-cx(r.z-5),10);r.vx=r.vz=0;r.air=false;r.airT=0;r.yaw=r.pitch=0;r.stun=0;r.crash=0;r.st=0;r.gates=0;r.trick=0;r.best=0;r.bestName='';r.combo=null;r.fin=false;r.finT=0;
 r.lane=(Math.random()-.5)*10;r.tuck=0;r.grind=null;r.grab=null;r.grabs=[];r.boost=r.i?.3:.25;r.cel=0;r.claw=0;r.sw=0;r.cp=0;r.charge=0;r.trail.on=false;r.ai={};r.g.visible=true;r.stuck=0;});}
function startRace(i=evIdx){boot();if(!racers.length||racers[0].c!==CREW[opt.crew])buildRacers(opt.crew);setupEvent(i);place0();raceT=0;cdT=3.2;result=null;endT=0;runCrys=[];penalty=0;trails.clear();spray.clear();
 avOn=!!EV.avalanche;avF=Z0-90;aval.pts.visible=avOn;app='count';for(const id of['menu','over','pause','keys'])$(id).hidden=true;$('hud').hidden=false;document.body.className='racing';if(matchMedia('(pointer:coarse)').matches)$('touch').hidden=false;$('count').textContent='3';
 $('evname').textContent=EV.name+' · '+(EV.mode==='race'?'RACE':'TRICKS');}
function pause(){app='paused';$('pause').hidden=false;}
function resume(){app=cdT>0?'count':'race';$('pause').hidden=true;}
function toMenu(){app='menu';if(!racers.length||racers[0].c!==CREW[opt.crew])buildRacers(opt.crew);setupEvent(evIdx);place0();for(const id of['over','pause','hud','touch'])$(id).hidden=true;$('menu').hidden=false;$('keys').hidden=false;document.body.className='';aval.pts.visible=false;renderMenu();}
function unlocked(i){return i<3||EVENTS.slice(0,i).filter(e=>career.medals[e.id]).length>=i-2;}
function renderMenu(){const ul=$('events');ul.innerHTML='';EVENTS.forEach((e,i)=>{const li=document.createElement('button');const md=career.medals[e.id],lock=!unlocked(i);li.className='ev'+(i===evIdx?' on':'')+(lock?' lock':'');
  li.innerHTML='<b>'+(i+1)+'</b><span>'+e.name+'<small>'+(e.mode==='race'?'RACE':'TRICKS')+' · '+(e.tod==='storm'?'STORM':e.tod==='dawn'?'DAWN':'GOLDEN HOUR')+(e.avalanche?' · SLIDE':'')+'</small></span><em class="m'+(md?md[0]:'')+'">'+(lock?'🔒':md?md:'—')+'</em>';
  li.onclick=()=>{if(lock){$('blurb').textContent='Take a medal in an earlier event to unlock '+e.name+'.';return;}evIdx=i;setupEvent(i);place0();renderMenu();};ul.appendChild(li);});
 $('blurb').textContent=EVENTS[evIdx].blurb+' '+fmt(EVENTS[evIdx].limit)+' on the clock.';
 const b=bestScore(ID);$('best').textContent=(b?'YOUR BEST · '+b+'  ·  ':'')+'ICE CRYSTALS '+career.crys.length+'/'+CRYS.length;
 $('crewname').textContent=CREW[opt.crew].name;}
function tick(dt){clock+=dt;if(app==='count'){cdT-=dt;$('count').textContent=cdT>0?Math.ceil(cdT-.2)||'GO':'';if(cdT<=.2&&cdT+dt>.2)blip(880,880,.3,.15,'square');else if(Math.ceil(cdT-.2)!==Math.ceil(cdT+dt-.2)&&cdT>.2)blip(440,440,.12,.1,'square');if(cdT<=0){app='race';$('count').textContent='';}return;}
 if(app!=='race')return;raceT+=dt;
 const inp=autopilot?think(P):readInput();if(autopilot&&EV.mode==='trick'&&!P.air)inp.j=false;tickRider(P,dt,inp);
 for(const r of racers.slice(1)){const i2=think(r);tickRider(r,dt,i2);}
 if(avOn){const D=[15,17.5,20][opt.diff];avF+=Math.min(D,6+raceT*.6)*dt;if(avF>Z1)avF=Z1;for(const r of racers){if(!r.fin&&r.z<avF){if(r===P){penalty+=300;crash(r,'CAUGHT BY THE SLIDE −300');}respawn(r,r===P?'DUG OUT':'');}}const gap=P.z-avF;if(gap<70)shake=Math.max(shake,(70-gap)/70*.35);}
 if(endT>0){endT-=dt;if(endT<=0)endRace(false);}else if(raceT>=LIMIT)endRace(true);}
function endRace(timeUp){if(app==='over')return;app='over';for(const r of racers)bankCombo(r);const st=standings(),pl=st.indexOf(P),fin=P.fin;
 let pts,rows;const tb=fin?Math.max(0,Math.round((LIMIT-P.finT)*10)):0,cr=runCrys.length*250;
 if(EV.mode==='race'){const pp2=fin?PLACE_PTS[pl]:0;pts=Math.max(0,pp2+P.gates*100+P.trick+tb+cr-penalty);
  rows=[['FINISH',fin?ORD[pl]+' · +'+pp2:'DNF'],['GATES',P.gates+'/'+gatesIn().length+' · +'+P.gates*100],['TRICKS','+'+P.trick+(P.bestName?' · BEST '+P.best:'')],['TIME BONUS','+'+tb],['ICE CRYSTALS',runCrys.length+' · +'+cr],...(penalty?[['SLIDE PENALTY','−'+penalty]]:[]),['RIVALS',st.filter(r=>r!==P).map(r=>r.c.name+' '+(r.fin?fmtT(r.finT):'DNF')).join(' · ')]];}
 else{const fb=fin?500:0;pts=P.trick+cr+fb;rows=[['TRICK SCORE',String(P.trick)],['BEST COMBO',P.best?P.best+' · '+P.bestName.slice(0,60):'—'],['FINISH',fin?'+500':'DID NOT FINISH'],['ICE CRYSTALS',runCrys.length+' · +'+cr],['RIVALS',st.filter(r=>r!==P).map(r=>r.c.name+' '+r.trick).join(' · ')]];}
 const medal=(fin||EV.mode==='trick')&&pl<3?MEDAL[pl]:'';const prev=career.medals[EV.id];const rank=m=>m?MEDAL.indexOf(m):9;if(medal&&rank(medal)<rank(prev))career.medals[EV.id]=medal;saveCareer();
 result={place:pl,pts,fin,time:P.finT,medal,mode:EV.mode,event:EV.id};saveBest(ID,pts);const tok=medal?TOKENS[pl]:3;addRound(tok,medal==='GOLD');
 rows.push(['CAREER',EVENTS.filter(e=>career.medals[e.id]).length+'/'+EVENTS.length+' EVENTS MEDALLED'],['BEST',String(Math.max(pts,bestScore(ID)))]);
 $('ores').textContent=medal?medal+' MEDAL':timeUp&&!fin?'TIME UP':ORD[pl]+' PLACE';$('ores').className='res m'+(medal?medal[0]:'');
 $('osub').textContent=EV.name+' · '+(fin?(EV.mode==='race'?'DOWN IN '+fmtT(P.finT):'RUN COMPLETE IN '+fmtT(P.finT)):'THE LIFTS CLOSED BEFORE YOU REACHED THE FINISH');$('ofs').textContent=pts;
 $('stats').innerHTML=rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('');$('otok').textContent='+'+tok+' TOKENS';
 const nxt=EVENTS.findIndex((e,i)=>i>evIdx&&unlocked(i));$('next').hidden=nxt<0;$('next').onclick=()=>{evIdx=nxt;startRace(nxt);};
 $('over').hidden=false;$('hud').hidden=true;$('touch').hidden=true;document.body.className='over';blip(timeUp?300:520,timeUp?150:1040,.5,.15);if(!fin)P.cel=0;else P.cel=99;}
$('go').onclick=()=>startRace(evIdx);$('again').onclick=()=>startRace(evIdx);$('omenu').onclick=toMenu;$('resume').onclick=resume;$('quit').onclick=toMenu;
$('crewL').onclick=()=>{opt.crew=(opt.crew+3)%4;save();buildRacers(opt.crew);place0();renderMenu();};$('crewR').onclick=()=>{opt.crew=(opt.crew+1)%4;save();buildRacers(opt.crew);place0();renderMenu();};
seg('o-diff','diff');seg('o-vol','vol',true,v=>{snd.vol=v;if(snd.out)snd.out.gain.value=v;});snd.vol=opt.vol;
postButton($('post'),ID,()=>[result?result.pts:0,'Summit Rush: '+(EVENTS.find(e=>e.id===result?.event)?.name||'')+' — '+(result&&result.medal?result.medal+' medal':result&&result.fin?ORD[result.place]+' place':'time up')+(result&&result.mode==='race'&&result.fin?' in '+fmtT(result.time):'')+', difficulty '+['EASY','NORMAL','HARD'][opt.diff]+'.']);

/* ================= poses ================= */
const PK=['root','rootR','spine','chest','neck','head','shL','elL','haL','shR','elR','haR'];
const POSES={
 ride:{root:[0,.72,.03],rootR:[.12,.1,0],spine:[.1,.15,0],chest:[.08,.25,0],neck:[0,.25,0],head:[-.05,.45,0],shL:[-.15,0,.95],elL:[-.35,0,0],haL:[0,0,.2],shR:[.25,0,-.55],elR:[-.5,0,0],haR:[0,0,-.2]},
 tuck:{root:[0,.6,.06],rootR:[.55,.25,0],spine:[.3,.2,0],chest:[.25,.2,0],neck:[-.3,.25,0],head:[-.35,.35,0],shL:[-1.3,.2,.25],elL:[-1.1,0,0],haL:[0,0,0],shR:[-1.2,-.2,-.25],elR:[-1.2,0,0],haR:[0,0,0]},
 toe:{root:[0,.7,.06],rootR:[.18,.15,0],spine:[.2,.15,0],chest:[.15,.2,0],neck:[-.1,.25,0],head:[-.2,.45,0],shL:[-.5,0,.8],elL:[-.4,0,0],haL:[0,0,0],shR:[-.2,0,-.9],elR:[-.4,0,0],haR:[0,0,0]},
 heel:{root:[0,.62,-.08],rootR:[-.02,.1,0],spine:[.2,.15,0],chest:[.2,.25,0],neck:[.05,.25,0],head:[.05,.45,0],shL:[-.9,0,.5],elL:[-.5,0,0],haL:[0,0,0],shR:[-.9,0,-.5],elR:[-.5,0,0],haR:[0,0,0]},
 crouch:{root:[0,.56,0],rootR:[.35,.1,0],spine:[.25,.1,0],chest:[.2,.15,0],neck:[-.1,.25,0],head:[-.1,.4,0],shL:[-.4,0,.6],elL:[-.8,0,0],haL:[0,0,0],shR:[-.3,0,-.6],elR:[-.8,0,0],haR:[0,0,0]},
 air:{root:[0,.62,0],rootR:[.25,0,0],spine:[.15,.05,0],chest:[.1,.1,0],neck:[0,.2,0],head:[-.1,.35,0],shL:[-.2,0,1.25],elL:[-.4,0,0],haL:[0,0,.3],shR:[-.2,0,-1.25],elR:[-.4,0,0],haR:[0,0,-.3]},
 grab:{root:[0,.26,.02],rootR:[.55,.05,0],spine:[.5,0,0],chest:[.4,.05,0],neck:[-.4,.25,0],head:[-.3,.4,0],shL:[-.6,0,.7],elL:[-.6,0,0],haL:[0,0,0],shR:[-.6,0,-.7],elR:[-.6,0,0],haR:[0,0,0]},
 grind:{root:[0,.7,0],rootR:[.15,.05,0],spine:[.1,.1,0],chest:[.1,.2,0],neck:[0,.25,0],head:[-.15,.5,0],shL:[0,0,1.4],elL:[-.2,0,0],haL:[0,0,.3],shR:[0,0,-1.4],elR:[-.2,0,0],haR:[0,0,-.3]},
 crash:{root:[0,.55,-.1],rootR:[-.6,.4,.5],spine:[-.3,.3,.3],chest:[-.3,.2,0],neck:[.4,0,0],head:[.3,.4,.3],shL:[0,0,2.4],elL:[-.9,0,0],haL:[0,0,.6],shR:[-1.8,0,-1.6],elR:[-.3,0,0],haR:[0,0,0]},
 stand:{root:[0,.88,0],rootR:[0,.15,0],spine:[0,.1,0],chest:[0,.2,0],neck:[0,.2,0],head:[0,.35,0],shL:[0,0,.18],elL:[-.25,0,0],haL:[0,0,0],shR:[0,0,-.18],elR:[-.25,0,0],haR:[0,0,0]},
 cheer:{root:[0,.9,0],rootR:[-.08,0,0],spine:[-.05,0,0],chest:[-.1,0,0],neck:[.1,0,0],head:[.15,0,0],shL:[0,0,2.7],elL:[-.35,0,0],haL:[0,0,0],shR:[0,0,-2.7],elR:[-.35,0,0],haR:[0,0,0]},
 claw:{root:[0,.74,.02],rootR:[.1,.2,0],spine:[.05,.1,0],chest:[0,.3,0],neck:[0,.2,0],head:[0,.4,0],shL:[-.2,0,.9],elL:[-.4,0,0],haL:[0,0,0],shR:[-.4,0,-2.2],elR:[-1.4,0,0],haR:[0,0,0]}};
const mix=(a,b,t)=>{const o={};for(const k of PK)o[k]=a[k].map((v,i)=>lerp(v,b[k][i],t));return o;};
const _v=new THREE.Vector3(),_n=new THREE.Vector3(),_f=new THREE.Vector3(),_r=new THREE.Vector3(),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_e=new THREE.Euler(),UP=new THREE.Vector3(0,1,0);
const FQ=[new THREE.Quaternion().setFromAxisAngle(UP,.26),new THREE.Quaternion().setFromAxisAngle(UP,-.1)];
function poseRider(r,dt,t){const rd=r.rider;let tgt;
 if(app==='menu'){tgt=mix(POSES.stand,POSES.ride,.15);tgt.root[1]+=Math.sin(t*2.2)*.012;tgt.head=[.1,-.9,0];}
 else if(r.crash>0)tgt=POSES.crash;
 else if(r.cel>0&&r.fin){tgt=mix(POSES.stand,POSES.cheer,.5+.5*Math.sin(t*7));}
 else if(r.grind)tgt=POSES.grind;
 else if(r.air){tgt=r.grab?POSES.grab:POSES.air;if(r.pitch&&!r.grab)tgt=mix(tgt,POSES.tuck,.5);}
 else if(r.charge>0)tgt=POSES.crouch;
 else if(r.claw>0)tgt=POSES.claw;
 else if(r.tuck)tgt=POSES.tuck;
 else{const e=r.lean*(r.sw?-1:1);tgt=e>.1?mix(POSES.ride,POSES.toe,cl(e/.5,0,1)):e<-.1?mix(POSES.ride,POSES.heel,cl(-e/.5,0,1)):POSES.ride;}
 if(r.air&&r.grab&&GRABS[r.grab].dp){tgt=mix(tgt,tgt,0);for(const k in GRABS[r.grab].dp)tgt[k]=tgt[k].map((v,i)=>v+GRABS[r.grab].dp[k][i]);}
 if(!r.pose)r.pose=JSON.parse(JSON.stringify(tgt));const k=1-Math.exp(-dt*(r.air?14:9));r.pose=mix(r.pose,tgt,k);
 // riding switch: the body looks the other way down the board
 const p=r.pose;if(r.sw&&app!=='menu'){p.rootR=[p.rootR[0],-p.rootR[1],p.rootR[2]];}
 rd.pose(p);if(r.sw&&app!=='menu'){for(const n of['chest','neck','head']){const b=rd.b[n];_e.setFromQuaternion(b.quaternion);_e.y=-_e.y;b.quaternion.setFromEuler(_e);}}
 const y=r.bm.y+.085,st=r.bm.stance;rd.legs(_v.set(st,y,0).clone(),_n.set(-st,y,0).clone(),FQ[0],FQ[1]);
 // grabs: the hand reaches for its spot on the board
 r.grabW=lerp(r.grabW,r.grab?1:0,1-Math.exp(-dt*12));
 if(r.grabW>.05){const gd=GRABS[r.grab||r.lastGrab||'indy'];r.lastGrab=r.grab||r.lastGrab;const hb=rd.b['ha'+gd.hand];hb.updateWorldMatrix(true,false);const hp=hb.getWorldPosition(new THREE.Vector3());rd.mesh.worldToLocal(hp);
  const tp=new THREE.Vector3(gd.pt[0],r.bm.y+.06,gd.pt[2]);hp.lerp(tp,r.grabW);rd.arm(gd.hand,hp);}}
function placeRider(r,dt,t){const g=r.g;const onG=!r.air||r.grind;let yv=r.y;if(onG&&!r.grind)yv=Math.max(r.y,W.meshY(r.x,r.z)+.01);
 g.position.set(r.x,yv,r.z);
 // frame: ground normal (or upright in the air), board heading, then spin, flip, lean and tumbles
 const hd=r.h;_f.set(Math.sin(hd),0,Math.cos(hd));
 if(onG&&!r.grind){const e=.6;_n.set(-(ground(r.x+e,r.z)-ground(r.x-e,r.z))/(2*e),1,-(ground(r.x,r.z+e)-ground(r.x,r.z-e))/(2*e)).normalize();}else if(r.grind){_n.set(0,1,0);_f.set(r.grind.x1-r.grind.x0,r.grind.y1-r.grind.y0,r.grind.z1-r.grind.z0).normalize();}else _n.set(0,1,0);
 if(!r.nrm)r.nrm=_n.clone();r.nrm.lerp(_n,1-Math.exp(-dt*(onG?14:3))).normalize();
 _r.crossVectors(r.nrm,_f).normalize();_f.crossVectors(_r,r.nrm).normalize();_m.makeBasis(_r,r.nrm,_f);_q.setFromRotationMatrix(_m);
 let spin=r.yaw+(r.sw?Math.PI:0),flip=r.pitch,roll=r.lean*.9;
 if(r.grind&&r.slide)spin+=Math.PI/2;
 if(r.crash>0){const tt=r.tumble;roll+=Math.sin(tt*9)*Math.exp(-tt*1.6)*1.4;spin+=tt*4*Math.exp(-tt*1.2);flip+=Math.sin(tt*6)*.25*Math.exp(-tt);}
 if(r.fin&&!r.air&&sp(r)<6)spin=lerp(spin,(r.sw?Math.PI:0)+Math.PI/2*.9,1);
 _q2.setFromEuler(_e.set(flip,spin,roll,'YXZ'));_q.multiply(_q2);
 if(!r.qv)r.qv=_q.clone();r.qv.slerp(_q,1-Math.exp(-dt*(onG&&!r.crash?20:30)));g.quaternion.copy(r.qv);
 // contact shadow blob
 const gy=W.meshY(r.x,r.z),hgt=r.y-gy;r.sh.position.set(r.x,gy+.04,r.z);r.sh.rotation.y=r.h;r.sh.material.opacity=.24*cl(1-hgt/8,0,1);r.sh.visible=gfx===0;
 // trails: write a groove while the edge is in the snow
 if(!r.air&&!r.grind&&sp(r)>1.5&&r.stun<=0){const tdx=r.x-(r.tlx??1e9),tdz=r.z-(r.tlz??1e9);if(tdx*tdx+tdz*tdz>.36){trails.add(r.trail,r.x,W.meshY(r.x,r.z)+.025,r.z,Math.sin(r.h),Math.cos(r.h),.19+Math.min(.2,(r.skid||0)*.3+Math.abs(r.lean)*.15),clock);r.tlx=r.x;r.tlz=r.z;}}
 else r.trail.on=false;}

/* ================= camera + visuals ================= */
const camT=new THREE.Vector3(),camL=new THREE.Vector3(),tmpV=new THREE.Vector3();let menuA=0,camMode=0;
function visuals(dt){const t=clock;for(const r of racers){placeRider(r,dt,t);poseRider(r,dt,t);}spray.step(dt);trails.setT(clock);smoke.step(dt);W.update(t,cam,gfx);
 for(const g of GATE){if(g.flash){g.flash=Math.max(0,g.flash-dt*1.5);g.mat.emissiveIntensity=.25+g.flash*2;}for(const f of g.poles)f.rotation.z=Math.sin(t*4+g.z)*.12;}
 if(avOn)aval.place(avF,cx,ground,t);
 if(app==='menu'){menuA+=dt*.15;const h=P.h,fx=-Math.cos(h),fz=Math.sin(h),dx=Math.sin(h),dz=Math.cos(h),sw=Math.sin(menuA)*.35;const ax=fx*Math.cos(sw)+dx*Math.sin(sw),az=fz*Math.cos(sw)+dz*Math.sin(sw);
  camT.set(P.x+ax*5.4+dx*1.6,P.y+.95+Math.sin(menuA*.7)*.12,P.z+az*5.4+dz*1.6);cam.position.lerp(camT,1-Math.exp(-dt*2.5));const off=innerWidth>900?.62:0;camL.set(P.x-az*off,P.y+1.12,P.z+ax*off);cam.lookAt(camL);cam.fov=40;}
 else{const v=sp(P)>2?_f.set(P.vx,0,P.vz).normalize():_f.set(Math.sin(P.h),0,Math.cos(P.h));
  if(app==='over'&&P.fin){menuA+=dt*.3;camT.set(P.x+Math.sin(menuA)*6,P.y+2.2,P.z+Math.cos(menuA)*6);camL.set(P.x,P.y+1,P.z);cam.position.lerp(camT,1-Math.exp(-dt*2));cam.lookAt(camL);cam.fov=lerp(cam.fov,48,.05);}
  else{const air=P.air&&!P.grind?cl(P.airT,0,1):0,back=4.3+sp(P)*.025+air*2,up=2.1+air*1.3;camT.set(P.x-v.x*back,0,P.z-v.z*back);camT.y=Math.max(P.y+up,ground(camT.x,camT.z)+1.6);
   if(!cam.userData.snap||cam.position.distanceTo(camT)>60)cam.position.copy(camT);cam.userData.snap=1;cam.position.lerp(camT,1-Math.exp(-dt*(app==='count'?3:12)));camL.lerp(tmpV.set(P.x+v.x*7,P.y+1.1,P.z+v.z*7),1-Math.exp(-dt*8));cam.lookAt(camL);cam.fov=lerp(cam.fov,cl(56+sp(P)*.36+(P.boosting?5:0),56,74),.08);}
  if(shake>0){shake=Math.max(0,shake-dt);cam.position.x+=(Math.random()-.5)*shake*.6;cam.position.y+=(Math.random()-.5)*shake*.5;}}
 cam.updateProjectionMatrix();const f=P?P.g.position:camL;W.sun.position.copy(f).addScaledVector(W.SUN,400);W.sun.target.position.copy(f);
 if(snd.ac&&snd.wind){const s=app==='race'?sp(P):0;snd.wind.g.gain.value=lerp(snd.wind.g.gain.value,Math.min(.5,s*.012)+(EV.tod==='storm'?.08:0),.1);snd.wind.f.frequency.value=300+s*30;
  snd.carve.g.gain.value=lerp(snd.carve.g.gain.value,app==='race'&&!P.air&&!P.grind?Math.min(.3,(Math.abs(P.lean)+(P.skid||0))*sp(P)*.02):0,.2);snd.grind.g.gain.value=lerp(snd.grind.g.gain.value,app==='race'&&P.grind?.12:0,.3);
  snd.rumble.g.gain.value=lerp(snd.rumble.g.gain.value,avOn&&app==='race'?cl(1-(P.z-avF)/160,0,1)*.7:0,.1);}
 if(app==='race'||app==='count')hud();}

/* ================= quality, render, loop ================= */
const POST={exposure:.74,bloom:.36,bloomThreshold:.9,bloomRadius:.5,vignette:.3,saturation:1.12,contrast:1.08,grain:.015,warm:.03,lens:{flare:.9,sunColor:0xffd0a0}};
let post=null;
function applyQuality(q){gfx=q;W.sun.castShadow=q>0;W.sun.shadow.mapSize.set(q>=2?2048:1024,q>=2?2048:1024);if(W.sun.shadow.map){W.sun.shadow.map.dispose();W.sun.shadow.map=null;}R.shadowMap.enabled=q>0;
 scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);});R.setPixelRatio(Math.min(devicePixelRatio,q>=2?1.5:q===1?1.25:1));post=null;W.forest(cam.position.x,cam.position.z,q,true);}
bindQualityKey(()=>gfx,q=>applyQuality(q));applyQuality(gfx);
function render(){const w=innerWidth,h=innerHeight;if(!post||post.w!==w||post.h!==h||post.dpr!==R.getPixelRatio()){R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();post=cinematic(R,scene,cam,{...POST,exposure:W.T.exp,quality:gfx,ao:gfx>=2,haze:EV.tod==='storm'?false:.35});post.w=w;post.h=h;post.dpr=R.getPixelRatio();post.setSize(w,h);spray.setH(h/800);}
 post.setLens({speed:app==='race'?cl((sp(P)-16)/26,0,1)*.7+(P.boosting?.3:0):0,sun:EV.tod==='storm'?null:W.SUN});post.render();}
let acc=0,hold=false;function step(dt){acc+=dt;let n=0;while(acc>=DT&&n<240){if(app!=='paused'&&!hold)tick(DT);acc-=DT;n++;}if(n>=240)acc=0;visuals(Math.min(dt,.1));}
buildRacers(opt.crew);toMenu();
let last=performance.now(),first=true;function loop(now){const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;step(dt);render();if(first){first=false;$('loading').classList.add('gone');}requestAnimationFrame(loop);}requestAnimationFrame(loop);

/* ================= test hook ================= */
window.SUMMIT={get app(){return app;},get score(){return result?result.pts:liveScore();},get result(){return result;},step,render,
 start(o={}){if(o.diff!=null)opt.diff=o.diff;if(o.rider!=null){opt.crew=o.rider;buildRacers(o.rider);}startRace(o.event??evIdx);},skipCount(){if(app==='count'){cdT=0;tick(DT);}},
 setInput(o){override=o?{st:0,t:0,b:0,j:false,boost:false,grab:null,...o}:null;},autopilot(on=true){autopilot=on;},
 warp(z,dx=0){P.z=z;P.x=cx(z)+dx;P.y=ground(P.x,z);P.gp=P.y;const d=Math.atan2(cx(z+5)-cx(z-5),10);P.h=d;P.vx=Math.sin(d)*24;P.vz=Math.cos(d)*24;P.air=false;P.grind=null;},
 endNow(timeUp=true){endRace(timeUp);},setClock(t){raceT=LIMIT-t;},respawn(){respawn(P,'RESPAWN');},menu:toMenu,
 get player(){return P;},get racers(){return racers;},get event(){return EV;},get career(){return career;},get combo(){return P.combo;},get avalanche(){return avOn?avF:null;},
 set hold(v){hold=v;},EVENTS,GATE,KICK,RAIL,CRYS,SC,CLIFF,L,ground,setQuality:applyQuality,scene,cam,R,W,poses:POSES,crew:CREW};
