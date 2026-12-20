// ROCKET ARENA — full 3D car soccer. Original game for Pixel Arcade.
import * as THREE from '../vendor/three.module.min.js';
import {cinematic,bindQualityKey,quality} from '../js/fx3d.js';
import * as PH from './physics.js';
import {buildVariants} from './variants.js';
import {W,L,GW,GH,GD,RB,CAR,SP} from './physics.js';
import {TEAM,makeEnv,buildArena,buildPads,makeBall,ballSkin,Particles,Trail,Shocks,Mirror} from './models.js';
import {makeCar} from './cars.js';
import {Cores,POWERS,PULSE_R,SPOTS} from './powers.js';
import {DIFF,assignRoles,think} from './ai.js';
import {Sound} from './sound.js';
import {addRound,bestScore,saveBest} from '../js/kit3d/score.js';
import {controls,playerPad,deadzone} from '../js/kit3d/input.js';
import {stored,pickers,postButton,toast} from '../js/kit3d/ui.js';

const V=THREE.Vector3,$=id=>document.getElementById(id),cl=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a=1)=>Math.random()*a;
const NAMES=['VOLT','NOVA','RIFT','BLITZ','COMET','ZEPHYR','JINX','ORBIT','TORQUE','QUASAR','FLUX','RAVEN','EMBER','HALO','PISTON','SPARK','DYNAMO','KESTREL'];
const DT=1/120,KMH=1.333,CHARGE_T=12;

/* ================= renderer + scene ================= */
const canvas=$('c');const R=new THREE.WebGLRenderer({canvas,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,1.5));
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x0a0c18,.0015);scene.environment=makeEnv(R);
const hemi=new THREE.HemisphereLight(0x8a9ad0,0x1c1a22,.6);scene.add(hemi);
const key=new THREE.DirectionalLight(0xfff0dc,2.3);key.position.set(28,150,22);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-L-GD-6,right:L+GD+6,top:L+GD+6,bottom:-L-GD-6,near:60,far:260});key.shadow.bias=-.0005;key.shadow.normalBias=.04;scene.add(key,key.target);
const rim=new THREE.DirectionalLight(0x7aa0ff,.7);rim.position.set(-60,40,-90);scene.add(rim);
const mirror=new Mirror(.5);
const arena=buildArena(scene,mirror);
const pads=PH.makePads(),padVis=buildPads(scene,pads);
const ballG=makeBall();scene.add(ballG);const ballLight=new THREE.PointLight(0xd8e4ff,30,26,1.6);scene.add(ballLight);
const flash=new THREE.PointLight(0xffffff,0,140,1.2);scene.add(flash);
const variants=buildVariants(scene,key,hemi);
const parts=new Particles(scene,5000),shocks=new Shocks(scene),ballTrail=new Trail(scene,24,1.1,new THREE.Color(1.1,1.2,1.6));
/* tyre marks: rear wheels lay dark rubber on the pitch while powersliding or braking hard; one instanced mesh, marks shrink away over 7 s */
const skids=(()=>{const N=900,g=new THREE.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);const m=new THREE.MeshBasicMaterial({color:0x0a0d08,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const im=new THREE.InstancedMesh(g,m,N);im.frustumCulled=false;im.renderOrder=1;scene.add(im);const age=new Float32Array(N).fill(99),M=new THREE.Matrix4(),Z=new THREE.Matrix4().makeScale(0,0,0),q=new THREE.Quaternion(),s=new V(),pv=new V(),fw=new V(),rt=new V(),up=new V(0,1,0);let n=0,acc=0;
 for(let i=0;i<N;i++)im.setMatrixAt(i,Z);const last=new Map();
 return{get count(){let k=0;for(let i=0;i<N;i++)if(age[i]<99)k++;return k;},clear(){age.fill(99);for(let i=0;i<N;i++)im.setMatrixAt(i,Z);im.instanceMatrix.needsUpdate=true;last.clear();},
  update(dt,list){acc+=dt;let dirty=false;if(acc>.25){acc=0;for(let i=0;i<N;i++){if(age[i]>=99)continue;age[i]+=.25;if(age[i]>7){age[i]=99;im.setMatrixAt(i,Z);}else{im.getMatrixAt(i,M);M.decompose(pv,q,s);s.x=.32*(1-age[i]/7.5);M.compose(pv,q,s);im.setMatrixAt(i,M);}dirty=true;}}
   for(const c of list){const k=c.ctrl||{},sp=c.v.length(),on=c.demoT<=0&&c.ground&&c.n.y>.97&&c.p.y<1.6&&sp>9&&(c.drift>5||(k.hb&&sp>14)||(k.thr<0&&c.v.dot(c.fwd(fw))>18));
    for(const sx of[-1,1]){const key=c.id+':'+sx;c.fwd(fw);fw.y=0;fw.normalize();rt.crossVectors(fw,up);pv.copy(c.p).addScaledVector(fw,-1.18).addScaledVector(rt,sx*1.13);pv.y=.035;const lp=last.get(key);
     if(!on){last.delete(key);continue;}if(lp&&lp.distanceTo(pv)<.55)continue;if(lp&&lp.distanceTo(pv)<3){s.subVectors(pv,lp);const l=s.length();q.setFromUnitVectors(new V(0,0,1),s.divideScalar(l));M.compose(tv3.addVectors(pv,lp).multiplyScalar(.5),q,s.set(.32,1,l+.06));im.setMatrixAt(n,M);age[n]=0;n=(n+1)%N;dirty=true;}
     last.set(key,(lp||new V()).copy(pv));}}
   if(dirty)im.instanceMatrix.needsUpdate=true;}};})();
const tv3=new V();
const ball=new PH.Ball(),snd=new Sound();
const mainCam=new THREE.PerspectiveCamera(60,1,.3,2400);mainCam.layers.enable(1);

/* ================= game state ================= */
let opt={size:2,humans:1,diff:1,len:3,oc:1,assist:1,arena:0,grav:0,ball:0,boost:0,cores:1};const cores=new Cores();const saveOpt=stored('pxd_rocket_opt',opt);
let app='menu',phase='countdown',cars=[],views=[],score=[0,0],clock=180,overtime=false,otT=0,cdT=3,goT=0,goalT=0,endT=0,time=0,acc=0,timeScale=1;
let hideBall=false,kickTouched=false,kickT=0,goalInfo=null,rec=[],recTick=0,replay=null,bloomKick=0,hype=0,freeplay=false,attract=true,lastBeep=-1,lastClockSec=-1;
let pred=[],preGoal=null,world=null,diff=DIFF[1],fpReset=0;
// OVERCHARGE: three touches in a row by one team ignite the ball; an ignited goal counts double
let heat={team:-1,n:0,t:-9},chargeT=0;const MATCH=()=>Math.max(1,opt.len||3)*60;

/* ================= cars ================= */
function newCar(team,human,name,style){const c=new PH.Car(team);c.human=human;c.name=name;c.style=style;c.mesh=makeCar(team,style,TEAM);scene.add(c.mesh);
 c.trail=new Trail(scene,26,.32,TEAM[team].glow.clone().multiplyScalar(.5));c.stats={score:0,goals:0,assists:0,saves:0,shots:0,demos:0};c.vp=new V();c.vv=new V();c.idle=false;cars.push(c);return c;}
function clearCars(){for(const c of cars){scene.remove(c.mesh);scene.remove(c.trail.mesh);c.mesh.traverse(o=>{if(o.material&&o.material.dispose)o.material.dispose();});}cars=[];}
function roster(o){clearCars();const names=NAMES.slice().sort(()=>Math.random()-.5);let st=0;
 if(o.attract){for(let t=0;t<2;t++)for(let i=0;i<2;i++)newCar(t,-1,names.pop(),st++);return;}
 const H2=o.humans===2;newCar(0,0,H2?'P1':'YOU',0);if(H2)newCar(1,1,'P2',1);
 if(o.freeplay)return;for(let t=0;t<2;t++){while(cars.filter(c=>c.team===t).length<o.size)newCar(t,-1,names.pop(),st++%2);}}

/* ================= views (one per human; split-screen for two) ================= */
function setupViews(){const host=$('views');host.innerHTML='';views=[];const hum=cars.filter(c=>c.human>=0).sort((a,b)=>a.human-b.human);
 hum.forEach((c,i)=>{const el=document.createElement('div');el.className='pv';const split=hum.length>1;el.style.top=split?(i*50)+'%':'0';el.style.height=split?'50%':'100%';
  el.innerHTML=`${split?`<div class="tag" style="color:${TEAM[c.team].css}">${c.name}</div>`:''}<div class="cd"></div><div class="msg"></div><div class="cam on">BALL CAM</div><div class="pw" hidden><i></i><b></b><span></span></div><div class="bptr" hidden><i></i></div><div class="dial"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="45" stroke-dasharray="212 400"/><circle class="fg" cx="60" cy="60" r="45"/></svg><b>33</b><span>BOOST</span></div>`;
  host.appendChild(el);const cam=new THREE.PerspectiveCamera(74,1,.3,2400);cam.layers.enable(1);
  views.push({car:c,cam,ballCam:true,pos:new V(),look:new V(),shake:0,fov:74,snap:true,el,cd:el.querySelector('.cd'),msg:el.querySelector('.msg'),camEl:el.querySelector('.cam'),dial:el.querySelector('.dial'),dfg:el.querySelector('.fg'),dnum:el.querySelector('.dial b'),bp:el.querySelector('.bptr'),pw:el.querySelector('.pw'),pwn:el.querySelector('.pw b'),pwt:el.querySelector('.pw span'),last:{}});});
 $('mini').hidden=hum.length>1;}

/* ================= match flow ================= */
function start(o={}){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();Object.assign(opt,o);saveOpt();snd.init();
 freeplay=opt.size===0;attract=false;app='match';diff=DIFF[opt.diff];roster({humans:opt.humans,size:opt.size,freeplay});cars.forEach(c=>{c.inf=freeplay||opt.boost===1;c.assist=c.human>=0&&!!opt.assist;});
 cores.on=!!opt.cores;cores.oc=!!opt.oc;
 PH.setArena(opt.arena|0);PH.setRules(opt.grav|0,opt.ball|0);ballSkin(ballG,opt.ball|0);variants.apply(opt.arena|0);R.shadowMap.needsUpdate=true;score=[0,0];clock=MATCH();overtime=false;otT=0;rec=[];replay=null;pads.forEach(p=>p.t=0);setupViews();kickoff();
 $('menu').hidden=true;$('keys').hidden=true;$('over').hidden=true;$('pause').hidden=true;$('hud').hidden=false;document.body.classList.add('playing');$('feed').innerHTML='';$('board').style.visibility=freeplay?'hidden':'';}
function toMenu(){PH.setArena(0);PH.setRules(0,0);ballSkin(ballG,0);variants.apply(0);R.shadowMap.needsUpdate=true;app='menu';attract=true;freeplay=false;diff=DIFF[2];cores.on=true;cores.oc=true;roster({attract:true});views=[];$('views').innerHTML='';kickoff();
 $('menu').hidden=false;$('keys').hidden=false;$('over').hidden=true;$('pause').hidden=true;$('hud').hidden=true;$('bars').classList.remove('on');document.body.classList.remove('playing');}
function kickoff(){ball.reset();cores.reset(freeplay?3:6);for(const c of cars){c.tetherT=0;c.armorT=0;}skids.clear();heat={team:-1,n:0,t:-9};chargeT=0;hideBall=false;ballTrail.clear();timeScale=1;goalInfo=null;replay=null;$('replay').hidden=true;$('bars').classList.remove('on');
 const spots=PH.KICK.map((s,i)=>i).sort(()=>Math.random()-.5);
 for(const t of[0,1]){const team=cars.filter(c=>c.team===t),s=t?-1:1;team.forEach((c,i)=>{let[x,z]=PH.KICK[spots[i%5]];if(freeplay){x=t?0:0;z=-L*.45;}c.place(x*s,z*s,Math.atan2(-x*s,-z*s));c.boost=c.inf?100:33;c.demoT=0;c.kick=false;c.ai=null;c.mesh.visible=true;c.trail.clear();c.vp.copy(c.p);c.vv.set(0,0,0);});
  const taker=team.slice().sort((a,b)=>(a.p.x**2+a.p.z**2)-(b.p.x**2+b.p.z**2)||a.p.x*s-b.p.x*s)[0];if(taker)taker.kick=true;}
 kickTouched=false;kickT=0;views.forEach(v=>v.snap=true);
 if(freeplay){phase='play';goT=0;}else{phase='countdown';cdT=3;lastBeep=4;}}
function scoreGoal(side){const team=side>0?0:1;const sc=ball.touch&&ball.touch.team===team?ball.touch:null;const dbl=ocOn()&&ball.charge&&ball.cteam===team,pts=dbl?2:1;
 let as=null;if(sc&&ball.prevTouch&&ball.prevTouch.team===team&&ball.prevTouch!==sc&&time-ball.prevTouchT<7)as=ball.prevTouch;
 const kmh=Math.round(ball.v.length()*KMH);goalInfo={team,side,p:ball.p.clone(),scorer:sc,kmh};
 if(!attract&&!freeplay){score[team]+=pts;if(sc){sc.stats.goals+=pts;sc.stats.score+=100*pts;}if(as){as.stats.assists++;as.stats.score+=50;}
  feed(`${sc?sc.name:'OWN GOAL'} SCORED${as?' · ASSIST '+as.name:''}`,team);$('board').classList.remove('flash');void $('board').offsetWidth;$('board').classList.add('flash');}
 if(!attract)banner(dbl?'DOUBLE!':'GOAL!',`${sc?sc.name:'OWN GOAL'} · ${kmh} KM/H${dbl?' · OVERCHARGED +2':''}`,TEAM[team].css,2.6);
 goalBoom(ball.p.clone(),team,true);hideBall=true;ball.v.set(0,0,0);
 replay=!attract&&!freeplay&&rec.length>90?{frames:rec.slice(-Math.round(4.4*60)),t:0,end:0}:null;
 phase='goal';goalT=0;}
function endMatch(){phase='end';endT=0;snd.play('horn');banner(overtime?'GOLDEN GOAL':'FULL TIME',`${score[0]} — ${score[1]}`,score[0]>score[1]?TEAM[0].css:TEAM[1].css,2.4);}
function showOver(){app='over';$('hud').hidden=true;document.body.classList.remove('playing');$('bars').classList.remove('on');
 const win=score[0]>score[1]?0:1,me=cars.find(c=>c.human===0);const two=cars.some(c=>c.human===1);
 const ranked=cars.slice().sort((a,b)=>b.stats.score-a.stats.score);const mvp=ranked.find(c=>c.team===win)||ranked[0];overMvp=mvp;
 for(const c of cars){if(c===mvp){c.place(0,0,Math.PI*.75);c.demoT=0;c.mesh.visible=true;}else{c.place(c.p.x,c.p.z,0);c.mesh.visible=false;}c.trail.clear();c.boosting=false;c.super=false;c.vp.copy(c.p);c.vv.set(0,0,0);}
 hideBall=true;hype=1;parts.burst(new V(0,1,0),160,24,[TEAM[win].glow,new THREE.Color(1.8,1.6,1.2)],.8,2.2,{up:true,grav:8,drag:.8});
 $('oeye').textContent=overtime?'GOLDEN GOAL · OVERTIME '+fmt(otT):'FULL TIME';
 $('ores').textContent=two?TEAM[win].n+' WINS':me&&me.team===win?'VICTORY':'DEFEAT';$('ores').style.color=TEAM[win].css;
 $('ofs').innerHTML=`<span class="b">${score[0]}</span> — <span class="o">${score[1]}</span>`;
 $('stats').innerHTML='<tr><th>PLAYER</th><th>SCORE</th><th>GOALS</th><th>ASSISTS</th><th>SAVES</th><th>SHOTS</th><th>DEMOS</th></tr>'+[0,1].map(t=>ranked.filter(c=>c.team===t).map(c=>`<tr class="t${t}${c.human>=0?' me':''}"><td>${c.name}${c===mvp?'<span class="mvp">MVP</span>':''}</td><td>${c.stats.score}</td><td>${c.stats.goals}</td><td>${c.stats.assists}</td><td>${c.stats.saves}</td><td>${c.stats.shots}</td><td>${c.stats.demos}</td></tr>`).join('')).join('');
 const tok=award(me,me&&me.team===win);$('otok').textContent=me?`+${tok} TOKENS · BEST ${best()} PTS`:'';$('over').hidden=false;overT=0;}
let overMvp=null,overT=0,lastAward=null;
function award(me,won){if(!me)return 0;const pts=me.stats.score+(won?50:0);lastAward={pts,won,goals:me.stats.goals,saves:me.stats.saves,score:`${score[0]}-${score[1]}`,mode:`${opt.size}v${opt.size}`,diff:DIFF[opt.diff].n.toLowerCase(),split:opt.humans===2};
 const tok=5+Math.min(60,pts/20|0);addRound(tok,won);saveBest('rocket3d',pts);return tok;}
function best(){return bestScore('rocket3d');}

/* ================= events from physics ================= */
const tv=new V(),tv2=new V(),tq=new THREE.Quaternion();
function ev(type,a,b,c,d,e){
 if(type==='hit'){const car=a,str=b;if(ball.touch!==car){ball.prevTouch=ball.touch;ball.prevTouchT=ball.touchT;}ball.touch=car;ball.touchT=time;if(phase==='play'){kickTouched=true;heatTouch(car,str);}
  if(str>6){const n=Math.min(70,str*1.3|0);parts.burst(c,n,14+str*.6,[new THREE.Color(3,2.6,1.6),new THREE.Color(3,3,3),new THREE.Color(2.5,1.2,.3)],.42,.5,{dir:d,spread:1.1,grav:22,drag:1.8});
   if(str>30)shocks.fire(c,new THREE.Color(1.4,1.5,2),6,.35);snd.play('hit',str);const hv=views.find(v=>v.car===car);if(hv)hv.shake=Math.max(hv.shake,Math.min(.5,str*.008));}
  if(app==='match'&&phase==='play'&&!freeplay){const post=PH.predict(ball,3,1/60,null),opp=car.team===0?1:-1;
   if(post&&post.side===opp&&!(preGoal&&preGoal.side===opp)){car.stats.shots++;car.stats.score+=20;}
   if(preGoal&&preGoal.side===-opp&&preGoal.t<2.5&&!(post&&post.side===-opp)){car.stats.saves++;car.stats.score+=50;feed(`${car.name} SAVE!`,car.team);}}}
 else if(type==='demo'){const att=a,vic=b;if(vic.demoT>0)return;vic.demoT=3;vic.power=null;vic.tetherT=0;vic.armorT=0;demoBoom(vic);if(phase!=='play')return;att.stats.demos++;att.stats.score+=10;feed(`${att.name} ✸ ${vic.name}`,att.team);}
 else if(type==='bump'){if(c>20){parts.burst(tv.addVectors(a.p,b.p).multiplyScalar(.5),20,18,new THREE.Color(2.5,2,1.2),.4,.4,{grav:20});snd.play('bump');}}
 else if(type==='pad'){if(a.human>=0)snd.play('pad',b.big?2:1);parts.burst(tv.set(b.x,.6,b.z),b.big?40:10,b.big?14:7,new THREE.Color(3,1.6,.3),b.big?.8:.45,.6,{up:true,grav:-4});}
 else if(type==='jump'||type==='dodge'){if(a.human>=0)snd.play('jump');if(a.ground===false&&a.p.y<2)parts.burst(tv.copy(a.p).setY(.3),8,5,new THREE.Color(.6,.6,.7),.8,.5,{up:true});}
 else if(type==='land'){if(a.human>=0)snd.play('land',b);}
 else if(type==='spawn'){const P=POWERS[b.id];tv.set(b.x,1.6,b.z);parts.burst(tv,50,16,new THREE.Color(...P.col),.7,.8,{up:true,grav:6});shocks.fire(tv,new THREE.Color(...P.col).multiplyScalar(.5),7,.5);if(app==='match')snd.play('pad',1);}
 else if(type==='core'){const P=POWERS[b.id],col=new THREE.Color(...P.col);tv.set(b.x,1.6,b.z);parts.burst(tv,70,20,[col,new THREE.Color(2,2,2)],.6,.7,{up:true,grav:10});shocks.fire(tv,col.clone().multiplyScalar(.6),6,.35);
  if(a.human>=0){snd.play('pad',2);const v=views.find(v=>v.car===a);if(v){v.pwFlash=1;}}}
 else if(type==='power'){const P=POWERS[b],col=new THREE.Color(...P.col);if(app==='match'&&!freeplay)feed(`${a.name} · ${P.n}`,a.team);a.pwFx=1;
  if(b==='pulse'){shocks.fire(a.p,col.clone().multiplyScalar(.9),PULSE_R,.55);shocks.fire(a.p,new THREE.Color(1.2,1.4,1.6),PULSE_R*.45,.3);for(let i=0;i<90;i++){const an=i/90*6.283;parts.emit(a.p.x,a.p.y,a.p.z,Math.cos(an)*46,2+rnd(5),Math.sin(an)*46,col.r,col.g,col.b,.7,.5,0,2.4);}
   flash.position.copy(a.p);flash.color.setRGB(.4,.85,1);flash.intensity=Math.max(flash.intensity,260);snd.play('demo',.5);snd.play('whoosh');views.forEach(v=>{const dd=v.car.p.distanceTo(a.p);if(dd<PULSE_R*1.4)v.shake=Math.max(v.shake,.7*(1-dd/(PULSE_R*1.4)));});kickTouched=true;}
  else if(b==='tether'){snd.play('charge');kickTouched=true;}
  else if(b==='bulwark'){snd.play('pad',2);snd.play('whoosh');shocks.fire(a.p,col.clone().multiplyScalar(.7),6,.4);}
  else if(b==='ignite'){if(!ball.charge||ball.cteam!==a.team){ball.charge=1;ball.cteam=a.team;heat={team:a.team,n:3,t:time};snd.play('charge');shocks.fire(ball.p,TEAM[a.team].glow.clone().multiplyScalar(.7),12,.5);parts.burst(ball.p,120,26,[TEAM[a.team].glow,new THREE.Color(2.6,1.8,.8)],.7,.9,{drag:1.6});if(!attract&&!freeplay)banner('OVERCHARGED','NEXT GOAL COUNTS DOUBLE',TEAM[a.team].css,1.4);}chargeT=CHARGE_T;}}
 else if(type==='snap'){snd.play('defuse');parts.burst(ball.p,30,14,new THREE.Color(...POWERS.tether.col),.5,.5,{drag:2});}}
const ocOn=()=>!!opt.oc||attract;
function heatTouch(car,str){if(!ocOn()||phase!=='play')return;
 if(ball.charge){if(car.team!==ball.cteam){ball.charge=0;ball.cteam=-1;chargeT=0;heat={team:car.team,n:1,t:time};snd.play('defuse');parts.burst(ball.p,60,22,[new THREE.Color(1.6,1.6,1.8),TEAM[car.team].glow],.5,.6,{drag:2});if(!freeplay)feed(`${car.name} DEFUSED THE BALL`,car.team);}else chargeT=CHARGE_T;return;}
 if(str<5)return;// a real touch, not a roof carry rubbing the ball
 if(heat.team!==car.team){heat={team:car.team,n:1,t:time};return;}
 if(time-heat.t<.4)return;heat.n++;heat.t=time;
 if(heat.n>=3){ball.charge=1;ball.cteam=car.team;chargeT=CHARGE_T;heat.n=3;snd.play('charge');shocks.fire(ball.p,TEAM[car.team].glow.clone().multiplyScalar(.7),12,.5);
  parts.burst(ball.p,120,26,[TEAM[car.team].glow,new THREE.Color(2.6,1.8,.8)],.7,.9,{drag:1.6});if(!attract&&!freeplay){banner('OVERCHARGED','NEXT GOAL COUNTS DOUBLE',TEAM[car.team].css,1.6);feed(`${TEAM[car.team].n} OVERCHARGED THE BALL`,car.team);}}}
function onBounce(v,n,p){if(v>9){snd.play('bounce',v);if(Math.abs(p.z)>L-1&&Math.abs(p.x)<GW+2&&p.y<GH+2){const net=arena.nets.find(x=>x.side===Math.sign(p.z));if(net&&Math.abs(p.z)>L+2){net.U.uHit.value.copy(p);net.U.uT.value=0;net.U.uAmp.value=Math.min(2.2,v*.04);}}}}
function goalBoom(p,team,real){const col=TEAM[team].glow;parts.burst(p,220,70,[col.clone().multiplyScalar(.55),col.clone().multiplyScalar(.35),new THREE.Color(1,.95,.9)],1.1,1.6,{drag:1.7,grav:5});
 parts.burst(p,110,30,[new THREE.Color(1.3,.9,.35),col.clone().multiplyScalar(.45)],.55,2.4,{drag:.9,grav:10,up:true});
 shocks.fire(p,col.clone().multiplyScalar(.6),34,1.1);shocks.fire(p,new THREE.Color(.9,.9,1),16,.55);flash.position.copy(p);{const m=Math.max(col.r,col.g,col.b);flash.color.setRGB(col.r/m,col.g/m,col.b/m);}flash.intensity=900;bloomKick=.45;hype=1;snd.play('goal');
 views.forEach(v=>v.shake=1.2);const net=arena.nets.find(x=>x.side===Math.sign(p.z));if(net){net.U.uHit.value.copy(p);net.U.uT.value=0;net.U.uAmp.value=3;}
 if(real)for(const c of cars){if(c.demoT>0)continue;tv.subVectors(c.p,p);const d=tv.length();if(d<34){tv.normalize();tv.y=Math.max(.35,tv.y);c.v.addScaledVector(tv.normalize(),(34-d)*1.5);c.ground=false;c.jumpT=0;c.airT=2;c.dbl=true;}}}
function demoBoom(c){const p=c.p;const col=TEAM[c.team].glow;parts.burst(p,150,40,[new THREE.Color(2.4,1.1,.25),new THREE.Color(1.6,1.5,1.4),col.clone().multiplyScalar(.6)],1.1,1.1,{grav:14,drag:1.4});parts.burst(p,40,10,new THREE.Color(.5,.4,.35),2.4,1.6,{up:true,grav:-3,drag:1});
 shocks.fire(p,new THREE.Color(3,1.4,.3),12,.55);flash.position.copy(p);flash.color.setRGB(1,.55,.25);flash.intensity=Math.max(flash.intensity,500);snd.play('demo');c.mesh.visible=false;c.trail.clear();
 views.forEach(v=>{const d=v.car.p.distanceTo(p);if(d<40)v.shake=Math.max(v.shake,.8*(1-d/40));});}
function respawn(c){const[x,z]=PH.RESPAWN[Math.random()*4|0],s=c.team?-1:1;c.place(x*s,z*s,s>0?0:Math.PI);c.boost=c.inf?100:33;c.mesh.visible=true;c.trail.clear();c.vp.copy(c.p);c.vv.set(0,0,0);c.ai=null;
 parts.burst(tv.copy(c.p),40,10,TEAM[c.team].glow,.9,.7,{up:true});const v=views.find(v=>v.car===c);if(v)v.snap=true;}

/* ================= input ================= */
const I=controls(canvas,{canLock:()=>false,menu:()=>false,onKey:e=>{
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)||(app==='match'&&e.code==='Slash'))e.preventDefault();
 if(e.code==='Escape'){if(app==='match')pause(true);else if(app==='paused')pause(false);}
 if(app!=='match')return;
 if(e.code==='KeyC'&&views[0])views[0].ballCam=!views[0].ballCam;
 if((e.code==='Backslash'||e.code==='Numpad1')&&views[1])views[1].ballCam=!views[1].ballCam;
 if(e.code==='KeyR'&&freeplay)fpReset=1;}});
const {keys,edge}=I;
const KB=[{f:['KeyW'],b:['KeyS'],l:['KeyA'],r:['KeyD'],j:['Space'],bo:['ShiftLeft'],hb:['ControlLeft','KeyB'],rl:['KeyQ'],rr:['KeyE'],pw:['KeyF']},
 {f:['ArrowUp'],b:['ArrowDown'],l:['ArrowLeft'],r:['ArrowRight'],j:['Enter','Slash','Numpad0'],bo:['Period','ShiftRight','NumpadDecimal'],hb:['Comma','ControlRight'],rl:['Semicolon'],rr:['Quote'],pw:['KeyL','Numpad3']}];
const any=a=>a.some(k=>keys[k]);const padPrev=[{},{}];
function gp(i){return playerPad(i,opt.humans);}
function readHuman(c){const k=c.ctrl,i=c.human,solo=cars.filter(x=>x.human>=0).length===1;const maps=solo?[KB[0],KB[1]]:[KB[i]];
 const on=n=>maps.some(m=>any(m[n]));k.thr=(on('f')?1:0)-(on('b')?1:0);k.steer=(on('l')?1:0)-(on('r')?1:0);k.jump=on('j');k.boost=on('bo');k.hb=on('hb');k.roll=(on('rr')?1:0)-(on('rl')?1:0);k.use=on('pw');

 const g=gp(i);if(g){const ax=g.axes,bt=g.buttons,pr=padPrev[i],dz=v=>deadzone(v,.18);const sx=dz(ax[0]||0),sy=dz(ax[1]||0),rt=bt[7]?.value||0,lt=bt[6]?.value||0;
  if(sx)k.steer=-sx;if(!c.ground){if(sy)k.thr=-sy;}else if(rt>.05||lt>.05)k.thr=rt-lt;
  if(bt[0]?.pressed)k.jump=true;if(bt[1]?.pressed)k.boost=true;if(bt[2]?.pressed)k.hb=true;if(bt[4]?.pressed)k.roll=-1;if(bt[5]?.pressed)k.roll=1;if(bt[10]?.pressed||bt[12]?.pressed||bt[11]?.pressed)k.use=true;
  const v=views.find(v=>v.car===c);if(bt[3]?.pressed&&!pr.y&&v)v.ballCam=!v.ballCam;if(bt[9]?.pressed&&!pr.st)pause(app==='match');if(bt[8]?.pressed&&!pr.bk&&freeplay)fpReset=1;
  if(bt[0]?.pressed&&!pr.a)edge.PadA=true;pr.y=bt[3]?.pressed;pr.st=bt[9]?.pressed;pr.bk=bt[8]?.pressed;pr.a=bt[0]?.pressed;}}
function pause(on){if(on&&app==='match'){app='paused';$('pause').hidden=false;document.body.classList.remove('playing');}else if(!on&&app==='paused'){app='match';$('pause').hidden=true;document.body.classList.add('playing');}}

/* ================= simulation ================= */
function fixed(dt){time+=dt;
 for(const c of cars){if(c.demoT>0){c.demoT-=dt;if(c.demoT<=0)respawn(c);continue;}
  if(phase==='countdown'){const k=c.ctrl;k.thr=k.steer=k.roll=0;k.jump=k.boost=k.hb=k.use=false;continue;}
  if(c.script)c.script(c,ball,world,dt);else if(c.human<0||attract)think(c,world,dt);}
 if(phase==='countdown')return;
 for(const c of cars)PH.stepCar(c,dt,ev);
 for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)PH.carCar(cars[i],cars[j],ev);
 if(!hideBall){for(const c of cars)PH.carBall(c,ball,ev);PH.stepBall(ball,dt,onBounce);}
 for(const p of pads)if(p.t>0)p.t-=dt;for(const c of cars)PH.padPickup(pads,c,dt,ev);
 cores.step(dt,cars,ball,phase==='play'&&!hideBall,ev);
 if(phase==='play'&&ball.charge&&(chargeT-=dt)<=0){ball.charge=0;ball.cteam=-1;heat={team:-1,n:0,t:-9};snd.play('defuse');}
 if(phase==='play'&&!hideBall){const s=PH.goalSide(ball.p);if(s)scoreGoal(s);}
 if(phase==='play'&&(++recTick%2===0)){rec.push({b:[ball.p.x,ball.p.y,ball.p.z,ball.q.x,ball.q.y,ball.q.z,ball.q.w],c:cars.map(c=>[c.p.x,c.p.y,c.p.z,c.q.x,c.q.y,c.q.z,c.q.w,c.boosting?1:0,c.demoT>0?0:1,c.steerVis,c.super?1:0,c.wheelRot])});if(rec.length>420)rec.splice(0,60);}}
function makeWorld(){const pg=PH.predict(ball,3,1/30,pred);preGoal=pg;const threat=[null,null];if(pg){threat[pg.side>0?1:0]=pg;}
 world={ball,cars,pred,pads,diff,threat,cores:cores.on?cores.list:null,size:Math.max(1,...[0,1].map(t=>cars.filter(c=>c.team===t).length)),time,kickT,kickoff:phase==='play'&&!kickTouched&&kickT<5};}
let roleT=0;
function step(dt){dt=Math.min(dt,.1);
 // per-frame input
 if(app==='match'){for(const c of cars)if(c.human>=0)readHuman(c);}
 const skip=edge.Space||edge.Enter||edge.PadA;I.flush();
 if(app==='paused'||app==='over'){if(app==='over')overT+=dt;visuals(dt);return;}
 // state machine
 if(phase==='countdown'){cdT-=dt;const n=Math.ceil(cdT);if(n!==lastBeep&&n>0){lastBeep=n;if(!attract)snd.play('beep',0);}if(cdT<=0){phase='play';goT=1;if(!attract)snd.play('beep',1);}}
 else if(phase==='play'){kickT+=dt;goT-=dt;if(!attract&&!freeplay){if(!overtime){clock-=dt;if(clock<=0){clock=0;if(score[0]===score[1]){overtime=true;otT=0;banner('OVERTIME','NEXT GOAL WINS','#ff4d00',2.4);snd.play('horn');kickoff();}else endMatch();}}else otT+=dt;}
  if(freeplay&&fpReset){fpReset=0;kickoff();}}
 else if(phase==='goal'){goalT+=dt;timeScale=goalT<.8?.3:1;if(goalT>2.9){if(replay){phase='replay';replay.t=0;$('replay').hidden=false;$('bars').classList.add('on');}else if(freeplay){kickoff();}else if(attract)kickoff();else if(overtime)endMatch();else kickoff();}}
 else if(phase==='replay'){const r=replay,dur=(r.frames.length-1)/60;if(!r.end){r.t+=dt*.5;if(skip&&r.t>.3)r.t=dur;if(r.t>=dur){r.t=dur;r.end=.001;goalBoom(goalInfo.p,goalInfo.team,false);}}else{r.end+=dt;if(r.end>1.6||skip&&r.end>.2){$('replay').hidden=true;$('bars').classList.remove('on');if(overtime)endMatch();else kickoff();}}}
 else if(phase==='end'){endT+=dt;timeScale=.5;if(endT>2.6){timeScale=1;showOver();return;}}
 if(phase==='countdown')timeScale=1;
 // physics
 if(phase!=='replay'){if((roleT-=dt)<=0){makeWorld();assignRoles(cars,ball,pred);roleT=.2;}makeWorld();acc+=dt*timeScale;let n=0;while(acc>=DT&&n<16){snapPrev();fixed(DT);acc-=DT;n++;}if(n>=16)acc=0;}
 visuals(dt);}

/* ================= visuals ================= */
const acc3=new V(),iq=new THREE.Quaternion(),rearL=new V(),rearR=new V(),fwd=new V();
function carVis(c,p,q,boosting,vis,steer,sup,wr,dt){const m=c.mesh,u=m.userData;m.visible=vis;if(!vis){c.trail.push(p,false,dt);return;}
 m.position.copy(p);m.quaternion.copy(q);
 if(dt>0){tv.subVectors(p,c.vp).divideScalar(dt);acc3.subVectors(tv,c.vv).divideScalar(dt);c.vv.copy(tv);c.vp.copy(p);if(acc3.lengthSq()>250000)acc3.set(0,0,0);
  iq.copy(q).invert();acc3.applyQuaternion(iq);const r=Math.min(1,dt*7);u.pitch+=(cl(acc3.z*.0016,-.06,.06)-u.pitch)*r;u.roll+=(cl(-acc3.x*.0013,-.07,.07)-u.roll)*r;
  u.suspV+=(-u.susp*240-u.suspV*14-cl(acc3.y,-300,300)*.02)*dt;u.susp=cl(u.susp+u.suspV*dt,-.2,.14);}
 u.body.position.y=-CAR.ride+u.susp;u.body.rotation.set(u.pitch,0,u.roll);
 for(const w of u.wheels){if(w.front)w.piv.rotation.y=steer*.42;w.spin.rotation.x=wr;w.piv.position.y=w.base+Math.max(0,u.susp*.4);}
 u.flame.visible=boosting;if(boosting){u.fm.uniforms.uS.value=.8+Math.random()*.4;u.fm.uniforms.uT.value=time;u.flame.scale.set(1,1,.8+Math.random()*.5);
  fwd.set(0,0,1).applyQuaternion(q);rearL.set(.42,.5-CAR.ride,-2.2).applyQuaternion(q).add(p);rearR.set(-.42,.5-CAR.ride,-2.2).applyQuaternion(q).add(p);const gc=TEAM[c.team].glow;
  for(const r of[rearL,rearR])parts.emit(r.x,r.y,r.z,-fwd.x*14+rnd(4)-2,-fwd.y*14+rnd(4)-2,-fwd.z*14+rnd(4)-2,gc.r*.45+.35,gc.g*.45+.25,gc.b*.45+.1,.32,.22,0,3);}
 tv.set(0,.1-CAR.ride*.2,-2).applyQuaternion(q).add(p);c.trail.push(tv,!!sup,dt);
 if(sup&&Math.random()<.6)parts.emit(tv.x+rnd(1)-.5,tv.y+rnd(1)-.5,tv.z+rnd(1)-.5,0,0,0,2.4,2.2,1.8,.35,.4);}
// Render interpolation: physics runs at a fixed 120 Hz, the screen at whatever the display does (60, 75, 144 Hz or an
// uneven rate). Drawing the raw physics state made cars, ball and camera judder whenever a frame got 1 step instead of 2.
// Each fixed step keeps the state before it; visuals draw between the last two states by the leftover time, and the
// cameras and HUD see the same smoothed positions. Teleports (kickoff, respawn) snap instead of sliding.
const IP=new Map();
function ipOf(o){let r=IP.get(o);if(!r){r={p:new V().copy(o.p),q:new THREE.Quaternion().copy(o.q),sp:new V(),sq:new THREE.Quaternion()};IP.set(o,r);}return r;}
function snapPrev(){for(const c of cars){const r=ipOf(c);r.p.copy(c.p);r.q.copy(c.q);}const r=ipOf(ball);r.p.copy(ball.p);r.q.copy(ball.q);}
function ipBegin(){const a=Math.min(1,Math.max(0,acc/DT));for(const o of[...cars,ball]){const r=ipOf(o);r.sp.copy(o.p);r.sq.copy(o.q);if(r.p.distanceToSquared(o.p)>36)continue;o.p.lerpVectors(r.p,r.sp,a);o.q.slerpQuaternions(r.q,r.sq,a);}}
function ipEnd(){for(const o of[...cars,ball]){const r=IP.get(o);if(r){o.p.copy(r.sp);o.q.copy(r.sq);}}}
function visuals(dt){const live=!(phase==='replay'&&replay),vt=time;const ip=live&&phase!=='end';if(ip)ipBegin();try{visuals0(dt,live,vt);}finally{if(ip)ipEnd();}}
function visuals0(dt,live,vt){
 if(live){for(const c of cars)carVis(c,c.p,c.q,c.boosting&&c.demoT<=0,c.demoT<=0,c.steerVis,c.super,c.wheelRot,dt);ballG.position.copy(ball.p);ballG.quaternion.copy(ball.q);}
 else{const r=replay,fi=Math.min(r.frames.length-1.001,r.t*60),i=Math.floor(fi),f=fi-i,A=r.frames[i],B=r.frames[i+1];
  const lerpQ=(a,b,o)=>tq.set(a[o],a[o+1],a[o+2],a[o+3]).slerp(new THREE.Quaternion(b[o],b[o+1],b[o+2],b[o+3]),f);
  cars.forEach((c,k)=>{const a=A.c[k],b=B.c[k];if(!a||!b)return;tv2.set(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f);const qq=lerpQ(a,b,3).clone();carVis(c,tv2,qq,!!a[7],!!a[8],a[9],!!a[10],a[11]+(b[11]-a[11])*f,dt*.5);});
  ballG.position.set(A.b[0]+(B.b[0]-A.b[0])*f,A.b[1]+(B.b[1]-A.b[1])*f,A.b[2]+(B.b[2]-A.b[2])*f);ballG.quaternion.copy(lerpQ(A.b,B.b,3));}
 const bv=!(hideBall&&live)&&!(replay&&replay.end>0&&!live);ballG.visible=bv;ballLight.visible=bv;ballLight.position.copy(ballG.position);
 ballTrail.push(ballG.position,bv&&(live?ball.v.length()>48||(ball.charge&&ball.v.length()>12):true)&&!(phase==='countdown'),dt);
 ballG.userData.halo.material.opacity=(.55+Math.sin(vt*3)*.1)*(ballG.userData.skinH??1);chargeVis(dt,bv,vt);markVis(bv);
 coreVis(dt,vt,live);parts.update(dt);shocks.update(dt);if(live&&phase!=='end')skids.update(dt,cars);padVis(vt);if(arena.ads)arena.ads.offset.x=(vt*.012)%1;arena.time.value=vt;hype=Math.max(0,hype-dt*.25);arena.hype.value=hype;snd.hype&&snd.ac&&snd.hype(hype);
 for(const n of arena.nets){n.U.uT.value+=dt;}
 variants.update(dt,views[0]?views[0].cam:mainCam,flash,snd);flash.intensity*=Math.exp(-dt*3.2);bloomKick*=Math.exp(-dt*1.8);
 // engine audio
 views.forEach((v,i)=>{if(snd.ac)snd.engine(i,v.car.v.length(),v.car.boosting,app==='match'&&v.car.demoT<=0&&phase!=='replay');});if(app!=='match'&&snd.ac)snd.engines.forEach((e,i)=>snd.engine(i,0,false,false));
 cameras(dt);hud(dt);}

const chargeShell=new THREE.Mesh(new THREE.SphereGeometry(RB*1.13,40,24),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uC:{value:new THREE.Color()},uA:{value:0},uT:{value:0}},
 vertexShader:'varying vec3 vN,vV,vP;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vP=position;gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform vec3 uC;uniform float uA,uT;varying vec3 vN,vV,vP;void main(){float f=pow(1.-abs(dot(vN,vV)),1.7);float b=.5+.5*sin(vP.y*3.1+uT*9.)*sin(vP.x*2.7-uT*6.)*sin(vP.z*2.3+uT*7.);gl_FragColor=vec4(uC*(f*1.5+b*b*.45)*uA,1.);}'}));
chargeShell.visible=false;ballG.add(chargeShell);
// floor marker under a high ball (a soft ring that tightens as the ball drops), so aerials can be judged without shadows
const markG=new THREE.Group(),markM=new THREE.MeshBasicMaterial({color:0xdfe8ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});
{const r=new THREE.Mesh(new THREE.RingGeometry(RB*.86,RB,48),markM),d=new THREE.Mesh(new THREE.CircleGeometry(RB*.86,48),markM.clone());d.material.opacity=0;markG.add(r,d);markG.userData.disc=d;markG.rotation.x=-Math.PI/2;markG.renderOrder=2;scene.add(markG);}
function markVis(bv){const h=ballG.position.y-RB,a=bv?Math.min(1,Math.max(0,(h-1.2)/3))*.55:0;markG.visible=a>.01;if(!markG.visible)return;
 markG.position.set(ballG.position.x,.05,ballG.position.z);const s=1+Math.min(1.6,h*.03);markG.scale.set(s,s,1);
 markM.opacity=a;markM.color.set(ball.charge&&ball.cteam>=0?TEAM[ball.cteam].c:0xdfe8ff);markG.userData.disc.material.opacity=a*.18;markG.userData.disc.material.color.copy(markM.color);}
const BASE_EM=new THREE.Color(.8,.9,1),BASE_TR=ballTrail.col.clone(),BASE_BL=ballLight.color.clone(),ctmp=new THREE.Color();let chargeK=0;
function chargeVis(dt,bv,vt){const on=!!ball.charge&&phase!=='replay';chargeK+=((on?1:0)-chargeK)*Math.min(1,dt*(on?6:2));const m=ballG.userData.mesh.material,team=ball.cteam>=0?ball.cteam:heat.team;
 const glow=team>=0?TEAM[team].glow:BASE_EM;const pulse=.75+.25*Math.sin(vt*14);
 m.emissive.copy(ballG.userData.skinE||BASE_EM).lerp(ctmp.copy(glow).multiplyScalar(.9*pulse),chargeK);m.emissiveIntensity=(ballG.userData.skinEI??1.1)+chargeK*1.4;
 ballG.userData.halo.material.color.copy(ctmp.setRGB(1,1,1).lerp(glow,chargeK*.8));ballG.userData.halo.scale.setScalar(RB*(5+chargeK*2.2*pulse));
 ballLight.color.copy(BASE_BL).lerp(ctmp.copy(glow).multiplyScalar(.4),chargeK);ballLight.intensity=30+chargeK*50;
 ballTrail.col.copy(BASE_TR).lerp(ctmp.copy(glow).multiplyScalar(.7),chargeK);
 chargeShell.visible=chargeK>.01;chargeShell.material.uniforms.uC.value.copy(glow).multiplyScalar(.55);chargeShell.material.uniforms.uA.value=chargeK*pulse;chargeShell.material.uniforms.uT.value=vt;
 m.color.setRGB(1,1,1).lerp(ctmp.copy(glow).multiplyScalar(.45).addScalar(.35),chargeK*.7);
 if(on&&bv){const p=ballG.position,n=2+(ball.v.length()>20?2:0);for(let i=0;i<n;i++){const a=Math.random()*6.28,b=Math.random()*3.14,r=RB*1.02;
  parts.emit(p.x+Math.cos(a)*Math.sin(b)*r,p.y+Math.cos(b)*r,p.z+Math.sin(a)*Math.sin(b)*r,-ball.v.x*.15+rnd(4)-2,rnd(5)+1,-ball.v.z*.15+rnd(4)-2,glow.r*.7+.4,glow.g*.7+.3,glow.b*.7+.15,.5,.5,-3,1.5);}}}

/* ================= power cores: pitch pickups, shields, tether beam ================= */
const fresnelMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uC:{value:new THREE.Color()},uA:{value:0},uT:{value:0}},
 vertexShader:'varying vec3 vN,vV,vP;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vP=position;gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform vec3 uC;uniform float uA,uT;varying vec3 vN,vV,vP;void main(){float f=pow(1.-abs(dot(vN,vV)),2.);float h=.5+.5*sin(vP.y*9.-uT*7.)*sin(vP.z*5.+uT*3.);gl_FragColor=vec4(uC*(f*1.3+h*h*.18)*uA,1.);}'});
const corePool=[],coreCol=new THREE.Color();
{const beamG=new THREE.CylinderGeometry(.5,1.3,14,20,1,true);beamG.translate(0,7,0);const ringG=new THREE.RingGeometry(2.5,3.3,44);ringG.rotateX(-Math.PI/2);const gemG=new THREE.OctahedronGeometry(1.15,0),cageG=new THREE.IcosahedronGeometry(1.75,1);
 for(let i=0;i<3;i++){const g=new THREE.Group();
  const gem=new THREE.Mesh(gemG,new THREE.MeshStandardMaterial({color:0x101014,emissive:0xffffff,emissiveIntensity:1.6,roughness:.15,metalness:.4,flatShading:true}));
  const cage=new THREE.Mesh(cageG,new THREE.MeshBasicMaterial({wireframe:true,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));
  const beam=new THREE.Mesh(beamG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uC:{value:new THREE.Color()},uT:{value:0}},
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform vec3 uC;uniform float uT;varying vec2 vUv;void main(){float a=pow(1.-vUv.y,2.4)*(.6+.4*sin(vUv.y*46.-uT*7.+vUv.x*12.566));gl_FragColor=vec4(uC*a*.16,1.);}'}));
  const ring=new THREE.Mesh(ringG,new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));ring.position.y=.07;ring.renderOrder=2;
  g.add(gem,cage,beam,ring);g.visible=false;scene.add(g);corePool.push({g,gem,cage,beam,ring});}}
const tetherLine=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3)),new THREE.LineBasicMaterial({color:new THREE.Color(...POWERS.tether.col),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));tetherLine.frustumCulled=false;tetherLine.visible=false;scene.add(tetherLine);
function coreVis(dt,vt,live){
 for(let i=0;i<corePool.length;i++){const o=corePool[i],k=cores.on&&live?cores.list[i]:null;o.g.visible=!!k;if(!k)continue;const P=POWERS[k.id];coreCol.setRGB(...P.col);const s=Math.min(1,k.age*2.5),bob=Math.sin(vt*2.2+k.uid)*.3;
  o.g.position.set(k.x,0,k.z);o.gem.position.y=o.cage.position.y=2.3+bob+(1-s)*9;o.gem.rotation.set(vt*.9,vt*1.7,0);o.cage.rotation.set(-vt*.5,vt*.6,vt*.3);o.gem.scale.setScalar(s);o.cage.scale.setScalar(s);
  o.gem.material.emissive.copy(coreCol).multiplyScalar(.75);o.cage.material.color.copy(coreCol).multiplyScalar(.5);o.beam.material.uniforms.uC.value.copy(coreCol);o.beam.material.uniforms.uT.value=vt;o.ring.material.color.copy(coreCol).multiplyScalar(.3+.12*Math.sin(vt*5));o.ring.scale.setScalar(.9+.1*Math.sin(vt*3+k.uid));
  if(Math.random()<.35)parts.emit(k.x+rnd(3)-1.5,.3,k.z+rnd(3)-1.5,0,3+rnd(4),0,coreCol.r,coreCol.g,coreCol.b,.3,.9,-1,.5);}
 let tl=null;
 for(const c of cars){const on=live&&c.armorT>0&&c.demoT<=0;if(on&&!c.shield){c.shield=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),fresnelMat());c.shield.scale.set(2.0,1.25,3.0);c.shield.position.y=-.2;c.shield.material.uniforms.uC.value.setRGB(...POWERS.bulwark.col);c.mesh.add(c.shield);}
  if(c.shield){c.shield.visible=on;if(on){const u=c.shield.material.uniforms;u.uT.value=vt;u.uA.value=Math.min(1,c.armorT*1.5)*(c.armorT<2?.55+.45*Math.sin(vt*18):1)*.3;}}
  if(live&&c.tetherT>0&&c.demoT<=0)tl=c;
  if(c.pwFx>0)c.pwFx=Math.max(0,c.pwFx-dt*2);}
 tetherLine.visible=!!tl&&!hideBall;if(tetherLine.visible){const a=tetherLine.geometry.attributes.position,m=tl.mesh.position,b=ballG.position;a.setXYZ(0,m.x,m.y+.2,m.z);a.setXYZ(1,b.x,b.y,b.z);a.needsUpdate=true;const col=POWERS.tether.col;
  for(let i=0;i<3;i++){const t=Math.random();parts.emit(m.x+(b.x-m.x)*t+rnd(.6)-.3,m.y+(b.y-m.y)*t+rnd(.6)-.3,m.z+(b.z-m.z)*t+rnd(.6)-.3,(m.x-b.x)*1.5,(m.y-b.y)*1.5,(m.z-b.z)*1.5,col[0],col[1],col[2],.34,.28,0,1);}
  if(Math.random()<.5){const an=rnd(6.28),bn=rnd(3.14);parts.emit(b.x+Math.cos(an)*Math.sin(bn)*RB,b.y+Math.cos(bn)*RB,b.z+Math.sin(an)*Math.sin(bn)*RB,0,1,0,col[0],col[1],col[2],.4,.4,0,1);}}}

/* ================= cameras ================= */
const camA=new V(),camB=new V(),camS=new V();
const want=new V(),look=new V(),bwant=new V(),blook=new V(),Qc=PH.mkQ(),upT=new V();let menuA=0;
function keepIn(p,m){PH.query(p,Qc);if(Qc.d<m)p.addScaledVector(Qc.n,m-Qc.d);}
// pull the camera in front of any wall between the car and where the camera wants to be
const cro=new V(),crd=new V(),CR={t:0,n:new V()};
// if a wall is in the way, swing the camera closer and over (or under) the car: first clear candidate wins, else the roomiest
const CAMC=[[1,0],[.78,1.6],[.78,-2.2],[.6,3.2],[.6,-3.6],[.45,4.8],[.45,-5],[.32,6.4]],cto=new V(),ctt=new V(),cbest=new V();
function camRay(c,w,U){for(let i=0;i<3;i++)keepIn(w,2.7);// on the curved ramps the spot straight behind the car is inside the wall: slide it out along the surface instead of pulling the camera onto the roof
 cro.copy(c.p).addScaledVector(U,.9);PH.query(cro,Qc);if(Qc.d<.6)cro.copy(c.p);cto.subVectors(w,cro);const a=cto.dot(U);ctt.copy(cto).addScaledVector(U,-a);let bf=0,best=-1;
 for(let i=0;i<CAMC.length;i++){const[s,h]=CAMC[i];w.copy(cro).addScaledVector(ctt,s).addScaledVector(U,a+h);crd.subVectors(w,cro);const l=crd.length();crd.divideScalar(l);
  if(!PH.ray(cro,crd,l+1.3,CR)){bf=i?Math.min(1,(1-s)*1.4):0;best=-2;break;}
  const free=CR.t-1.3;if(free>best){best=free;cbest.copy(cro).addScaledVector(crd,Math.max(.8,free));}}
 if(best>-2){w.copy(cbest);bf=1;}
 keepIn(w,1.2);return bf;}
function camFor(v,dt){const c=v.car,cam=v.cam;let k=1-Math.exp(-dt*11),kl=1-Math.exp(-dt*16);
 if(phase==='replay'&&replay){// follow the scorer's view of the play, slightly wider
  const fr=replay.frames,fi=Math.min(fr.length-1,replay.t*60|0),idx=cars.indexOf(goalInfo.scorer||c),cp=fr[fi].c[idx]||fr[fi].c[0],bp=ballG.position;
  tv.set(cp[0],cp[1],cp[2]);tv2.set(bp.x-tv.x,0,bp.z-tv.z);if(tv2.lengthSq()<1)tv2.set(0,0,goalInfo.side);tv2.normalize();want.copy(tv).addScaledVector(tv2,-13).add(new V(0,5.5,0));look.copy(tv).lerp(bp,.72);look.y+=1;cam.up.set(0,1,0);k=1-Math.exp(-dt*5);kl=1-Math.exp(-dt*7);v.fovT=64;}
 else if(c.demoT>0){want.copy(v.pos);look.copy(c.p);}
 else{// surface-aware rig: on a wall the horizon follows the wall and the camera stays on the arena side of the car
  if(!v.upS)v.upS=new V(0,1,0);upT.set(0,1,0);if(c.ground&&c.n.y<.95)upT.lerp(c.n,THREE.MathUtils.smoothstep(.95-c.n.y,0,.35)).normalize();if(v.upS.dot(upT)<-.8){c.fwd(tv);v.upS.addScaledVector(tv,-.35).normalize();}// flipping straight onto the ceiling: swing over the back instead of through zero
  v.upS.lerp(upT,1-Math.exp(-dt*(c.ground?6:2.5))).normalize();const U=v.upS;
  // car view: behind the car along its nose (flattened onto the surface)
  c.fwd(tv2);tv2.addScaledVector(U,-tv2.dot(U)*.75);if(!c.ground&&c.v.lengthSq()>100){tv.copy(c.v).normalize();tv.addScaledVector(U,-tv.dot(U)*.7);tv2.lerp(tv,.5);}tv2.normalize();
  want.copy(c.p).addScaledVector(tv2,-9.4).addScaledVector(U,3.1);look.copy(c.p).addScaledVector(tv2,5).addScaledVector(U,1.3);
  // ball view: behind the car on the line from the ball; fades out while driving up walls, where it would look through the wall
  const bw=v.ballCam&&!hideBall?THREE.MathUtils.smoothstep(U.y,.45,.8):0;v.bw=(v.bw??bw)+(bw-(v.bw??bw))*Math.min(1,dt*5);
  if(v.bw>.001){tv2.subVectors(ball.p,c.p);tv2.addScaledVector(U,-tv2.dot(U));if(tv2.lengthSq()<1){c.fwd(tv2);tv2.addScaledVector(U,-tv2.dot(U));}tv2.normalize();const dist=ball.p.distanceTo(c.p),rise=Math.min(3,Math.max(0,tv.subVectors(ball.p,c.p).dot(U)-6)*.12);
   bwant.copy(c.p).addScaledVector(tv2,-9.6-rise*.7).addScaledVector(U,3.3-rise*.5);blook.copy(c.p).addScaledVector(U,1.5).lerp(ball.p,dist<10?.38:.62);look.lerp(blook,v.bw);
   // blend the two camera spots around the car, not through it (ball behind the car: the straight line between them passes over the roof)
   {const o1=camA.subVectors(want,c.p),o2=camB.subVectors(bwant,c.p),l1=o1.length(),l2=o2.length();o1.divideScalar(l1||1);o2.divideScalar(l2||1);const dd=o1.dot(o2),w2=v.bw;
    camS.crossVectors(U,o1);if(camS.lengthSq()<.01)camS.set(1,0,0);camS.normalize();if(camS.dot(o2)<0&&dd>-.98)camS.negate();
    o1.multiplyScalar(1-w2).addScaledVector(o2,w2).addScaledVector(camS,(1-dd)*.5*Math.sin(Math.PI*w2)).normalize();want.copy(c.p).addScaledVector(o1,l1+(l2-l1)*w2);}}
  v.fovT=74;const bf=camRay(c,want,U);if(bf>0){tv.copy(c.p).addScaledVector(U,.6);look.sub(tv).multiplyScalar(1-bf*.9).add(tv);}cam.up.copy(U);
  // keep the car on screen: however high the ball is, the view never tilts more than ~25 degrees off the car
  {tv.copy(c.p).addScaledVector(U,1).sub(want).normalize();tv2.subVectors(look,want);const dl=tv2.length();tv2.divideScalar(dl||1);const ang=Math.acos(cl(tv.dot(tv2),-1,1)),maxA=.44;if(ang>maxA){tv2.lerp(tv,1-maxA/ang).normalize();look.copy(want).addScaledVector(tv2,dl);}}}
 if(c.super)v.fovT+=7;else if(c.boosting)v.fovT+=3;
 if(v.snap){v.pos.copy(want);v.look.copy(look);v.snap=false;}else{v.pos.lerp(want,k);v.look.lerp(look,kl);}keepIn(v.pos,1.6);
 v.fov+=(v.fovT-v.fov)*Math.min(1,dt*4);cam.fov=v.fov;cam.position.copy(v.pos);v.shake=Math.max(0,v.shake-dt*1.6);const s=v.shake*v.shake*.9;cam.position.x+=(Math.random()-.5)*s;cam.position.y+=(Math.random()-.5)*s;cam.position.z+=(Math.random()-.5)*s;cam.lookAt(v.look);}
function cameras(dt){if(app==='match'||app==='paused'){views.forEach(v=>camFor(v,dt));return;}
 if(app==='over'&&overMvp){const a=overT*.3+2.2,p=overMvp.mesh.position;mainCam.position.set(p.x+Math.cos(a)*8.5,p.y+1.7,p.z+Math.sin(a)*8.5);mainCam.fov=44;mainCam.lookAt(p.x-Math.sin(a)*3.4,p.y+.6,p.z+Math.cos(a)*3.4);return;}
 menuA+=dt*.045;const r=1;mainCam.position.set(Math.cos(menuA)*96*r,38+Math.sin(menuA*.7)*8,Math.sin(menuA)*118*r);keepIn(mainCam.position,4);mainCam.fov=56;want.copy(ball.p).multiplyScalar(.55);want.y=6;mainCam.lookAt(want);}

/* ================= HUD ================= */
let feedEl=$('feed'),banT=0;const mini=$('mini').getContext('2d');
function feed(t,team){const d=toast(feedEl,'',4200,5);d.textContent=t;d.className=team===0?'b':team===1?'o':'';}
function banner(t,s,col,dur){$('bt').textContent=t;$('bt').style.color=col;$('bs').textContent=s;$('banner').classList.add('on');banT=dur;}
const fmt=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0');};
function setTxt(el,v,cache,key){if(cache[key]!==v){cache[key]=v;el.textContent=v;}}
const hc={};
function hud(dt){if(banT>0){banT-=dt;if(banT<=0)$('banner').classList.remove('on');}
 if(app!=='match'&&app!=='paused')return;
 setTxt($('s0'),score[0],hc,'s0');setTxt($('s1'),score[1],hc,'s1');setTxt($('clock'),freeplay?'∞':overtime?'+'+fmt(otT):fmt(clock),hc,'clk');setTxt($('ot'),freeplay?'FREEPLAY':overtime?'OVERTIME':'',hc,'ot');
 $('clock').style.color=!overtime&&!freeplay&&clock<=30?'#ff4d00':'';
 for(const v of views){const c=v.car;const b=Math.round(c.boost);setTxt(v.dnum,c.inf?'∞':b,v.last,'b');const arc=(212*c.boost/100).toFixed(1);if(v.last.arc!==arc){v.last.arc=arc;v.dfg.setAttribute('stroke-dasharray',arc+' 400');}
  v.dial.classList.toggle('ss',!!c.super);v.camEl.classList.toggle('on',v.ballCam);
  let cd='';if(phase==='countdown')cd=Math.max(1,Math.ceil(cdT));else if(phase==='play'&&goT>0&&!freeplay)cd='GO!';setTxt(v.cd,cd,v.last,'cd');v.cd.classList.toggle('go',cd==='GO!');
  const fr=phase==='countdown'?cdT%1:goT;v.cd.style.opacity=cd?Math.min(1,fr*3+.2):0;v.cd.style.transform=`scale(${1+fr*.35})`;
  {const pk=c.power||(c.tetherT>0?'tether!':c.armorT>0?'bulwark!':'');if(v.last.pw!==pk){v.last.pw=pk;v.pw.hidden=!pk;if(pk){const act=pk.endsWith('!'),P=POWERS[act?pk.slice(0,-1):pk];v.pw.style.setProperty('--pc',P.css);v.pw.classList.toggle('act',act);v.pwn.textContent=P.n;v.pwt.textContent=act?'ACTIVE':`${c.human===1?'L':'F'} · ${P.tip}`;if(!act){v.pw.classList.remove('pop');void v.pw.offsetWidth;v.pw.classList.add('pop');}}}}
  ballPtr(v);setTxt(v.msg,c.demoT>0?`DEMOLISHED · RESPAWN ${Math.ceil(c.demoT)}`:freeplay?'R / BACK · RESET':'',v.last,'msg');}
 {const hp=$('heat');if(hp){const on=ocOn()&&!freeplay||(freeplay&&opt.oc);hp.hidden=!on;if(on){const n=ball.charge?3:heat.n,t=ball.charge?ball.cteam:heat.team,key=n+'|'+t+'|'+(ball.charge?1:0);if(hc.heat!==key){hc.heat=key;hp.className=(t>=0?'t'+t:'')+(ball.charge?' lit':'');[...hp.children].forEach((e,i)=>e.classList.toggle('on',i<n));}}}}
 if(!$('mini').hidden)drawMini();
 const sec=Math.ceil(clock);if(sec!==lastClockSec||hc.js!==score.join()){lastClockSec=sec;hc.js=score.join();drawJumbo();}}
// edge arrow pointing at the ball when it is off screen or behind the camera
const bpV=new V();function ballPtr(v){const show=!hideBall&&phase!=='replay'&&phase!=='countdown';v.cam.updateMatrixWorld();bpV.copy(ball.p).applyMatrix4(v.cam.matrixWorldInverse);
 let on=false,ax=0,ay=0;if(show){if(bpV.z<0){const n=bpV.clone().applyMatrix4(v.cam.projectionMatrix);on=Math.abs(n.x)>.97||Math.abs(n.y)>.94;ax=n.x;ay=n.y;}else{on=true;ax=bpV.x;ay=-Math.abs(bpV.z)-Math.abs(bpV.y)*.3;}}
 if(v.last.bp!==on){v.last.bp=on;v.bp.hidden=!on;}if(!on)return;const a=Math.atan2(ay,ax),cx=Math.cos(a),cy=Math.sin(a),k=Math.min(.44/Math.max(Math.abs(cx),.01),.4/Math.max(Math.abs(cy),.01));
 v.bp.style.left=(50+cx*k*100)+'%';v.bp.style.top=(50-cy*k*100)+'%';v.bp.style.transform=`translate(-50%,-50%) rotate(${-a}rad)`;v.bp.classList.toggle('lit',!!ball.charge);}
function drawMini(){const w=112,h=156,s=Math.min(100/(2*W),144/(2*(L+GD))),cx=w/2,cy=h/2;const me=views[0]&&views[0].car,flip=me&&me.team===1?-1:1;mini.clearRect(0,0,w,h);
 mini.strokeStyle='rgba(255,255,255,.35)';mini.lineWidth=1;mini.beginPath();mini.roundRect(cx-W*s,cy-L*s,2*W*s,2*L*s,14*s);mini.stroke();mini.beginPath();mini.moveTo(cx-W*s,cy);mini.lineTo(cx+W*s,cy);mini.stroke();
 for(const t of[0,1]){const z=(t?L:-L)*flip;mini.fillStyle=TEAM[t].css;mini.fillRect(cx-GW*s,cy-z*s-(z>0?GD*s:0),2*GW*s,GD*s);}
 const P=(x,z)=>[cx-x*s*flip,cy-z*s*flip];
 for(const c of cars){if(c.demoT>0)continue;const[x,y]=P(c.p.x,c.p.z);mini.fillStyle=TEAM[c.team].css;mini.beginPath();mini.arc(x,y,c.human>=0?4:3,0,7);mini.fill();if(c.human>=0){mini.strokeStyle='#fff';mini.lineWidth=1.5;mini.stroke();}}
 if(cores.on)for(const k of cores.list){const[x,y]=P(k.x,k.z);mini.fillStyle=POWERS[k.id].css;mini.save();mini.translate(x,y);mini.rotate(Math.PI/4);mini.fillRect(-2.6,-2.6,5.2,5.2);mini.restore();}
 if(!hideBall){const[x,y]=P(ball.p.x,ball.p.z);mini.fillStyle='#fff';mini.beginPath();mini.arc(x,y,3.2,0,7);mini.fill();}}
function drawJumbo(){const{c,t}=arena.jumbo,x=c.getContext('2d'),w=c.width,h=c.height;x.fillStyle='#05070d';x.fillRect(0,0,w,h);
 const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'#1546d0');g.addColorStop(.38,'#0a1640');g.addColorStop(.62,'#401a08');g.addColorStop(1,'#e05000');x.fillStyle=g;x.fillRect(0,0,w,h);
 x.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<h;i+=3)x.fillRect(0,i,w,1);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.font='92px Anton, Impact, sans-serif';
 const sc=app==='menu'?['ROCKET','ARENA']:[score[0],score[1]];if(app==='menu'){x.font='70px Anton, Impact, sans-serif';x.fillText('ROCKET ARENA',w/2,h/2);}else{x.fillText(sc[0],w*.16,h/2+4);x.fillText(sc[1],w*.84,h/2+4);x.font='54px Anton, Impact, sans-serif';x.fillText(freeplay?'FREEPLAY':overtime?'+'+fmt(otT):fmt(clock),w/2,h/2+4);}
 t.needsUpdate=true;}

/* ================= rendering ================= */
const POST={exposure:1.05,bloom:.62,bloomThreshold:.86,bloomRadius:.55,vignette:.36,saturation:1.1,grain:.025,ao:false};
let fxFull=null,fxSplit=[],gfx=quality();
function applyQuality(q){gfx=q;mirror.on=q>0;mirror.scale=q>=2?.6:.42;mirror.U.uReflStr.value=q>0?.16:0;key.castShadow=q>0;R.shadowMap.needsUpdate=true;fxFull=null;fxSplit=[];}
applyQuality(gfx);bindQualityKey(()=>gfx,q=>applyQuality(q));
function getFx(i,w,h,cam){if(i<0){if(!fxFull||fxFull.cam!==cam){fxFull=cinematic(R,scene,cam,POST);fxFull.cam=cam;fxFull.w=0;}if(fxFull.w!==w*9999+h){fxFull.w=w*9999+h;fxFull.setSize(w,h);}return fxFull;}
 let f=fxSplit[i];if(!f||f.cam!==cam){f=fxSplit[i]=cinematic(R,scene,cam,{...POST,bloom:.5});f.cam=cam;f.w=0;}if(f.w!==w*9999+h){f.w=w*9999+h;f.setSize(w,h);}return f;}
function renderView(cam,x,y,w,h,fxi){cam.aspect=w/h;cam.updateProjectionMatrix();parts.U.uScale.value=h*R.getPixelRatio()/(2*Math.tan(cam.fov*Math.PI/360));
 for(const c of cars)c.trail.update(cam);ballTrail.update(cam);
 mirror.render(R,scene,cam,w*R.getPixelRatio(),h*R.getPixelRatio(),[arena.pitch]);
 R.setViewport(x,y,w,h);R.setScissor(x,y,w,h);const f=getFx(fxi,w,h,cam);if(f.bloom)f.bloom.strength=(fxi<0?POST.bloom:.5)+bloomKick+(views.some(v=>v.car.super)?.08:0);f.render();}
function render(){const w=innerWidth,h=innerHeight;if(R.domElement.width!==Math.floor(w*R.getPixelRatio())||R.domElement.height!==Math.floor(h*R.getPixelRatio()))R.setSize(w,h,false);
 R.shadowMap.needsUpdate=true;
 if((app==='match'||app==='paused')&&views.length===2){R.setScissorTest(true);renderView(views[0].cam,0,h/2,w,h/2,0);renderView(views[1].cam,0,0,w,h/2,1);R.setScissorTest(false);}
 else{R.setScissorTest(false);renderView(app==='match'||app==='paused'?views[0].cam:mainCam,0,0,w,h,-1);}}
addEventListener('resize',()=>{fxFull&&(fxFull.w=0);fxSplit.forEach(f=>f&&(f.w=0));});

/* ================= menu wiring ================= */
const seg=pickers(opt);
seg('o-mode','size');seg('o-pl','humans');seg('o-diff','diff');seg('o-len','len');seg('o-oc','oc');seg('o-as','assist');seg('o-ar','arena');seg('o-gr','grav');seg('o-bl','ball');seg('o-bo','boost');seg('o-pw','cores');
$('go').onclick=()=>start();$('again').onclick=()=>start();$('omenu').onclick=toMenu;$('resume').onclick=()=>pause(false);$('quit').onclick=toMenu;
postButton($('post'),'rocket3d',()=>{const a=lastAward||{};
 return[a.pts||0,`Game: Rocket Arena\nPoints: ${a.pts||0}\nResult: ${a.won?'win':'loss'} ${a.score||''}\nGoals: ${a.goals||0} · Saves: ${a.saves||0}\nMode: ${a.mode||''}${a.split?' split-screen':''} · CPU ${a.diff||''}`];});

/* ================= loop ================= */
toMenu();drawJumbo();
let last=performance.now();function loop(now){const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;step(dt);render();requestAnimationFrame(loop);}requestAnimationFrame(loop);

/* ================= test hooks ================= */
window.ROCKET={get state(){return app==='match'?phase:app;},get app(){return app;},get phase(){return phase;},step,render,start,toMenu,ball,get cars(){return cars;},get score(){return score;},pads,
 setClock(s){clock=s;},get clock(){return clock;},get overtime(){return overtime;},get replay(){return replay;},get goalInfo(){return goalInfo;},
 setIdle(team,on=true){cars.forEach(c=>{if(c.team===team)c.idle=on;});},skip(){edge.Enter=true;},keys,PH,scene,R,get views(){return views;},get time(){return time;},get rec(){return rec;},kickoff,pause,
 setQuality:applyQuality,get skids(){return skids.count;},charge(t){ball.charge=1;ball.cteam=t;chargeT=CHARGE_T;},clearTrails(){cars.forEach(c=>c.trail.clear());ballTrail.clear();},get stats(){return cars.map(c=>({name:c.name,team:c.team,...c.stats}));},parts,cam:()=>views[0]?views[0].cam:mainCam,cores,POWERS,give(i,id){if(cars[i])cars[i].power=id;},spawnCore(){cores.t=0;}};
