// PRESS AGAIN - a single-screen time-travel platformer for Pixel Arcade (original game; working title).
// Wren, a museum night-shift intern, presses a brass button marked DO NOT PRESS and is thrown 67 million years back.
// Every press throws Wren forward to a new era, but the button (the Moment) always lands somewhere else on the screen.
// 2.5D: 3D-rendered dioramas and characters, movement locked to a 20 x 11 tile plane, a fixed camera per screen.
// Story run: intro panels, five eras and home, an eight-minute clock, results per era (time, rewinds, journal page and
// three medals) and a run report. Museum map: replay any reached era as a 2:30 run. Journal: pages and real-history cards.
// Settings: music and effects volume, screen shake, flash reduction, graphics, assist mode, key rebinding.
import * as THREE from '../vendor/three.module.min.js';
import {cinematic,bindQualityKey,quality,setQuality} from '../js/fx3d.js';
import {addRound,bestScore,saveBest} from '../js/kit3d/score.js';
import {postButton,stored,pickers,toast} from '../js/kit3d/ui.js';
import {gamepad,deadzone} from '../js/kit3d/input.js';
import {ERAS,INTRO,layouts,siteOf} from './levels.js';
import {buildEra,LOOK,makeMoment} from './world.js';
import {Visit} from './actors.js';
import {Sound} from './sound.js';
import {makePerson} from './wren.js';
import {Fx} from './fx.js';

const $=id=>document.getElementById(id);
const ID='pressagain',DT=1/60,STORY_LIMIT=480,ERA_LIMIT=150;
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,fmt=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

/* ================= saved options and progress ================= */
const DEFKEYS={left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],jump:['Space','KeyW'],act:['KeyE','ArrowUp'],down:['KeyS','ArrowDown']};
const opt={mus:.6,vol:.8,shake:1,flash:1,aspd:1,afrz:0,ainv:0,ghost:1,keys:JSON.parse(JSON.stringify(DEFKEYS))};const saveOpt=stored('pa_opts',opt);
const prog={reached:0,eras:{},story:null};const saveProg=stored('pa_progress',prog);
const snd=new Sound();snd.setVol(opt.vol);snd.mus=opt.mus;

/* ================= renderer ================= */
const canvas=$('c');const R=new THREE.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
R.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new THREE.Scene();const cam=new THREE.PerspectiveCamera(30,1,.5,1200);
let Q=quality(),post=null;
function makePost(){const L=LOOK[world?world.era.id:'home']||LOOK.home;post=cinematic(R,scene,cam,{quality:Q,bloom:.55,bloomThreshold:.86,exposure:L.exp,vignette:.32,saturation:L.grade.saturation,tint:L.grade.tint,warm:L.grade.warm,grain:.035,haze:.25,shafts:world&&world.era.id==='home'?.6:.35,sun:world?world.sunDir:undefined});
 // the AO normal pass draws sprites and soft particles as opaque quads: hide them from it like Points and Lines
 if(post.ao){const ov=post.ao.overrideVisibility.bind(post.ao);post.ao.overrideVisibility=function(){ov();this.scene.traverse(x=>{if(x.isSprite||(x.material&&x.material.transparent&&x.material.depthWrite===false))x.visible=false;});};}
 resize();}
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;
 // fit the 20 x 11 playfield (plus a margin) whatever the window shape
 const vh=12.6,vw=21.4,t=Math.tan(THREE.MathUtils.degToRad(cam.fov/2));cam.userData.dist=Math.max(vh/2/t,vw/2/t/cam.aspect);cam.updateProjectionMatrix();if(post)post.setSize(w,h);fxSize();}
function fxSize(){if(fx)fx.setHeight(R.getDrawingBufferSize(new THREE.Vector2()).y);}
addEventListener('resize',resize);
bindQualityKey(()=>Q,q=>{Q=q;opt.gfx=q;makePost();});

/* ================= game state ================= */
const G={app:'title',mode:'story',era:0,clock:STORY_LIMIT,score:0,eraStats:[],T:0,shake:0,fadeA:0};
let world=null,visit=null,person=null,fx=null,eraT=0,rewindT=0,rewindFrom=null,cutT=0,introI=0,pressT=0,endT=0;
// site: which landing site of the era (random when not given; the title and intro always use site 0)
function setEra(i,side,site){if(visit){visit.dispose();visit=null;}if(fx){fx.dispose();fx=null;}
 while(scene.children.length)scene.remove(scene.children[0]);
 const n=layouts(ERAS[i]).length;if(site==null)site=n>1?Math.floor(Math.random()*n):0;
 const era=siteOf(ERAS[i],site);world=buildEra(scene,era);world.era=era;G.era=i;fx=new Fx(scene);fxSize();
 const got=!!(G.got&&G.got[era.id]);visit=new Visit(era,world,scene,{assist:assist(),side,got,fx});G.zoom=0;G.camL=null;
 makePost();snd.play(era.id);snd.noAir(era.id==='moon');eraT=0;G.rw=0;placeCam(true);
 $('hEra').textContent=era.name;$('hWhen').textContent=era.when;$('hPage').classList.toggle('on',visit.got);$('hLvl').hidden=!era.limit;}
const assist=()=>({speed:opt.aspd,freeze:!!opt.afrz,inv:!!opt.ainv});
// The camera frames the whole 20 x 11 screen and leans a little toward Wren and where she is heading. G.zoom (0..1)
// pulls it in toward her for the arrival, the press and a rewind; everything is eased, nothing snaps except on a cut.
const camP=new THREE.Vector3(),camC=new THREE.Vector3(),camLk=new THREE.Vector3();
function placeCam(snap,dt=1/60){if(G.camFix){const f=G.camFix;cam.position.set(f[0],f[1],f[2]);cam.lookAt(f[3],f[4],f[5]);return;}const d=cam.userData.dist||40;const b=visit?visit.b:{x:10,y:5,vx:0};
 const sx=(b.x-10)*.045+cl((b.vx||0)*.025,-.18,.18),sy=(b.y-5)*.025,tx=10+sx,ty=5.6+sy,z=G.zoom||0,e=z*z*(3-2*z);
 camP.set(tx+sx*6,ty+1.2,d);camC.set(cl(b.x,3.5,16.5),cl(b.y+1.15,2.6,9.6),d*.36);camP.lerp(camC,e);camLk.set(tx,ty,0).lerp(camC.set(cl(b.x,3.5,16.5),cl(b.y+.95,2.4,9.4),0),e);
 if(snap||!G.camL){cam.position.copy(camP);G.camL=(G.camL||new THREE.Vector3()).copy(camLk);}else{const k=1-Math.exp(-dt*(4.2+z*3));cam.position.lerp(camP,k);G.camL.lerp(camLk,1-Math.exp(-dt*7));}
 cam.lookAt(G.camL);const s=G.shake*opt.shake;cam.position.x+=(Math.random()-.5)*s*.25;cam.position.y+=(Math.random()-.5)*s*.25;}
function zoomTo(v,dt,rate=5){G.zoom=(G.zoom||0)+(v-(G.zoom||0))*(1-Math.exp(-dt*rate));}

/* ================= input: keyboard (rebindable), gamepad, touch ================= */
const held=new Set(),hit=new Set();let bindWait=null;
addEventListener('keydown',e=>{if(bindWait){e.preventDefault();bindWait(e.code);return;}if(!e.repeat)hit.add(e.code);held.add(e.code);
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&G.app!=='title')e.preventDefault();
 if(e.code==='Escape'&&!e.repeat)onEsc();if((e.code==='Space'||e.code==='Enter')&&!e.repeat)onConfirm(e);});
addEventListener('keyup',e=>held.delete(e.code));addEventListener('blur',()=>held.clear());
const K=(a,set)=>opt.keys[a].some(c=>set.has(c));
const touch={l:0,r:0,j:0,a:0,jh:0,ah:0};
for(const[id,k]of[['tL','l'],['tR','r'],['tJ','j'],['tA','a']]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();touch[k]=1;if(k==='j')touch.jh=1;if(k==='a')touch.ah=1;snd.init();});for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>touch[k]=0);}
if(matchMedia('(pointer:coarse)').matches)$('touch').hidden=false;
let padPrev={};function readInput(){const p=gamepad();let pl=0,pr=0,pj=0,pa=0,pd=0,pu=0,pjh=0,pah=0,pst=0;
 if(p){const ax=deadzone(p.axes[0]||0,.3),ay=deadzone(p.axes[1]||0,.5);const B=i=>p.buttons[i]&&p.buttons[i].pressed;pl=ax<0||B(14);pr=ax>0||B(15);pd=ay>0||B(13);pu=ay<0||B(12);pj=B(0);pa=B(2);
  pjh=pj&&!padPrev.j;pah=(pa||pu)&&!padPrev.a;pst=B(9)&&!padPrev.st;padPrev={j:pj,a:pa||pu,st:B(9)};if(pst)onEsc();if(pjh)onConfirm({});}
 const inp={l:K('left',held)||pl||touch.l,r:K('right',held)||pr||touch.r,u:K('act',held)||pu||touch.a,d:K('down',held)||pd,jump:K('jump',held)||pj||touch.j,jumpHit:K('jump',hit)||pjh||touch.jh,actHit:K('act',hit)||pah||touch.ah,act:K('act',held)||pa||touch.a};
 hit.clear();touch.jh=touch.ah=0;return inp;}

/* ================= flow ================= */
function show(id,on=true){$(id).hidden=!on;}
function body(cls){document.body.className=cls;}
function title(){G.app='title';body('');['hud','pause','eraCard','over','intro','arrive','ending','page','map','journal','settings'].forEach(i=>show(i,false));show('menu');show('keys');
 setEra(5,undefined,0);visit.wren.root.visible=false;visit.moment.visible=true;visit.moment.position.set(13.5,1,1.2);snd.play('title');
 $('best').textContent=(bestScore(ID)?'BEST RUN '+bestScore(ID).toLocaleString()+' · ':'')+'ERAS REACHED '+Math.min(5,prog.reached+1)+' OF 5';$('cont').hidden=!prog.story;
 titleAnim();}
function titleAnim(){const h=document.querySelector('#menu h1');if(h.dataset.split)return;h.dataset.split=1;h.querySelectorAll('span').forEach(s=>{const t=s.textContent;s.textContent='';[...t].forEach((c,i)=>{const e=document.createElement('span');e.className='ch';e.textContent=c;e.style.cssText=`opacity:0;transform:translateY(40px) rotate(8deg);transition:transform .7s cubic-bezier(.2,1.4,.4,1) ${i*.06}s,opacity .5s ${i*.06}s`;s.appendChild(e);requestAnimationFrame(()=>requestAnimationFrame(()=>{e.style.opacity=1;e.style.transform='none';}));});});}
function newStory(){snd.init();G.mode='story';G.clock=STORY_LIMIT;G.score=0;G.eraStats=[];G.got={};prog.story=null;saveProg();startIntro();}
function startIntro(){G.app='intro';body('playing');['menu','keys','map','journal','settings','over'].forEach(i=>show(i,false));setEra(5,'L');introI=-1;cutT=0;
 person=visit.wren;visit.moment.visible=true;visit.moment.position.set(16.2,1,.2);
 // the crate the Moment came out of
 const crate=new THREE.Mesh(new THREE.BoxGeometry(1.4,.9,1.1),new THREE.MeshStandardMaterial({color:0x8a6a42,roughness:.9}));crate.position.set(17.8,1.45,-.4);crate.castShadow=true;scene.add(crate);
 const lid=new THREE.Mesh(new THREE.BoxGeometry(1.5,.08,1.2),new THREE.MeshStandardMaterial({color:0x7a5a38}));lid.position.set(18.9,1.2,-.2);lid.rotation.z=-1.2;scene.add(lid);
 const mop=new THREE.Group();const st=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.5,6),new THREE.MeshStandardMaterial({color:0xc8a060}));st.position.y=.75;mop.add(st);const hd=new THREE.Mesh(new THREE.CylinderGeometry(.18,.12,.2,10),new THREE.MeshStandardMaterial({color:0xe0e0d8,roughness:1}));mop.add(hd);mop.rotation.z=.5;scene.add(mop);G.mop=mop;
 show('intro');nextPanel();}
function nextPanel(){introI++;cutT=0;if(introI>=INTRO.length){endIntro();return;}const P=INTRO[introI];$('cap').textContent=P.t;
 if(P.shot==='press'){snd.fx('press');setTimeout(()=>{flashScreen(1);snd.fx('roar');G.shake=1;},900);}}
function endIntro(){show('intro',false);if(G.mop){scene.remove(G.mop);G.mop=null;}arrive(0);}
function arrive(i,site){G.app='arrive';eraT=0;body('playing');['eraCard','page','intro','pause'].forEach(x=>show(x,false));setEra(i,undefined,site);show('hud');
 const E=ERAS[i];$('aYear').textContent=E.card;$('aName').textContent=E.name;$('aPlace').textContent=E.place+' · '+E.when;$('aHint').textContent=E.hint;const ns=layouts(E).length;$('aSite').textContent=ns>1?'LANDING SITE '+'ABC'[visit.era.site]+' OF '+ns:'';show('arrive');
 splitIn($('aName'));fade(0,.6);snd.fx('whoosh');
 // Wren drops out of the flash: the camera starts on her and pulls back to the whole screen
 G.zoom=1;placeCam(true);{const b=visit.b,z=1;for(let k=0;k<3;k++)fx.ring(b.x,b.y+.75,z,{s0:3.2-k*.5,s1:.15,life:.55,delay:k*.12,a:.9,pow:1.2});fx.ring(b.x,b.y+.75,z,{s0:.2,s1:2.6,life:.6,delay:.5,a:.5});
  fx.burst(26,b.x,b.y+.7,z,{c:0xff7ad2,a:1,g:-.5,life:1,sp:2.4,s:.1,grow:0,add:true,spread:.6,jit:1,delay:0});visit.wren.thud(1);}
 if(G.mode==='story'){prog.story={era:i,clock:G.clock,score:G.score,stats:G.eraStats,got:G.got};saveProg();}}
function splitIn(el){const t=el.textContent;el.textContent='';[...t].forEach((c,i)=>{const e=document.createElement('span');e.className='ch';e.textContent=c===' '?'\u00a0':c;e.style.cssText=`opacity:0;transform:translateY(.5em) scale(.8);filter:blur(6px);transition:all .6s cubic-bezier(.2,1.3,.4,1) ${i*.035}s`;el.appendChild(e);requestAnimationFrame(()=>requestAnimationFrame(()=>{e.style.opacity=1;e.style.transform='none';e.style.filter='none';}));});}
function play(){G.app='play';show('arrive',false);eraT=0;ghostStart();$('keysline').classList.remove('fade');setTimeout(()=>$('keysline').classList.add('fade'),6000);}
function fade(to,secs,black){const f=$('fade');f.classList.toggle('black',!!black);f.style.transition=`opacity ${secs}s`;f.style.opacity=to;}
function flashScreen(a){const f=$('fade');f.classList.remove('black');f.style.transition='opacity .05s';f.style.opacity=a*opt.flash;setTimeout(()=>{f.style.transition='opacity .6s';f.style.opacity=0;},90);}
function onEsc(){if(G.app==='play'||G.app==='rewind'){G.app='pause';show('pause');body('');}else if(G.app==='pause'){resume();}else if(G.app==='intro'){endIntro();}else if(['map','journal','settings'].includes(G.app)){closePanel();}}
function resume(){show('pause',false);G.app='play';body('playing');}
function onConfirm(e){if(G.app==='intro'){if(cutT>.5)nextPanel();}else if(G.app==='arrive'){if(eraT>.6)play();}else if(G.app==='eraCard'){if(cutT>.8)continueStory();}else if(G.app==='pageshow'){if(cutT>.6){show('page',false);G.app='play';}}}

/* ================= a visit: rewinds, presses, results ================= */
function doRewind(){G.app='rewind';rewindT=0;G.rw++;visit.rewinds=G.rw;$('hRw').textContent=G.rw;snd.fx('rewind');body('playing rewinding');G.shake=Math.max(G.shake,.6);
 rewindFrom=visit.trail.slice();if(post&&post.grade)post.grade.uniforms.sat.value=.15;
 visit.rewinding=true;const b=visit.b;fx.ring(b.x,b.y+.75,1,{s0:.3,s1:3.4,life:.4,a:1});fx.ring(b.x,b.y+.75,1,{s0:.2,s1:2,life:.3,c:0xffffff,a:.7});fx.burst(22,b.x,b.y+.8,1,{c:0xff5ac8,a:1,g:0,life:.5,sp:5,s:.12,grow:0,add:true,jit:.8});fx.burst(8,b.x,b.y+.8,1,{c:0xffffff,a:1,g:0,life:.3,sp:7,s:.08,grow:0,add:true});afterStart();}
function endRewind(){body('playing');G.app='play';visit.rewinding=false;afterHide();visit.reset(visit.side);{const b=visit.b;fx.ring(b.x,b.y+.75,1,{s0:2.4,s1:.2,life:.35,a:.8,pow:1.2});fx.burst(10,b.x,b.y+.7,1,{c:0xff7ad2,a:.9,g:-.6,life:.7,sp:1.6,s:.09,grow:0,add:true,jit:1});visit.wren.thud(.5);}if(post&&post.grade)post.grade.uniforms.sat.value=LOOK[visit.era.id].grade.saturation;}
function pressed(){G.app='press';pressT=0;snd.fx('press');G.shake=Math.max(G.shake,.35);const m=visit.moment.position;
 for(let k=0;k<4;k++)fx.ring(m.x,m.y+.72,m.z+.6,{s0:.15,s1:3+k*2.2,life:.7+k*.12,delay:.16+k*.13,a:.7-k*.1});fx.burst(34,m.x,m.y+.75,m.z+.4,{c:0xff7ad2,a:1,g:-1,life:1.1,sp:3.2,s:.1,grow:0,add:true,delay:.16});}
function eraDone(){const E=visit.era,t=eraT,rw=G.rw,page=visit.got,clean=rw===0,speed=t<=E.speed;
 const pts=E.id==='home'?500:1000+Math.round(Math.max(0,E.speed*2-t)*20)+(clean?300:0)+(page?250:0)+(speed?200:0);
 G.score+=pts;const st={id:E.id,name:E.name,t,rw,page,clean,speed,pts};G.eraStats.push(st);G.got[E.id]=page||G.got[E.id];
 const rec=prog.eras[E.id]||{};ghostSave(t,rec.best);rec.page=rec.page||page;rec.clean=rec.clean||clean;rec.speed=rec.speed||speed;rec.best=Math.min(rec.best||1e9,t);rec.visited=1;prog.eras[E.id]=rec;prog.reached=Math.max(prog.reached,G.era+1);saveProg();
 if(E.id==='home'){startEnding();return;}
 G.app='eraCard';cutT=0;body('over');show('hud',false);
 $('ecEye').textContent=G.mode==='story'?'ERA '+(G.era+1)+' OF 5 · COMPLETE':'WING COMPLETE';$('ecName').textContent=E.name;
 $('ecStats').innerHTML=`<tr><td>TIME</td><td>${t.toFixed(1)} s <small>(target ${E.speed} s)</small></td></tr><tr><td>REWINDS</td><td>${rw}</td></tr><tr><td>JOURNAL PAGE</td><td>${page?'FOUND':'NOT FOUND'}</td></tr><tr><td>POINTS</td><td>+${pts.toLocaleString()}</td></tr>`;
 $('ecMedals').innerHTML=[['PAGE','✎',page,1],['CLEAN','0',clean,0],['SPEED','»',speed,0]].map(([n,g,on,p],i)=>`<div class="medal${on?' on':''}${p?' p':''}" style="--d:${i}"><i style="animation-delay:${.2+i*.25}s">${g}</i>${n}</div>`).join('');
 $('ecFact').textContent=E.fact;$('ecGo').textContent=G.mode==='story'?'PRESS AGAIN':'FINISH';show('eraCard');
 [page,clean,speed].forEach((m,i)=>m&&setTimeout(()=>snd.fx('medal'),250+i*250));
 if(G.mode!=='story'){finishRun(true);}}
function continueStory(){show('eraCard',false);if(G.mode!=='story'){show('eraCard',false);showOver();return;}arrive(G.era+1);}

/* ================= the ending ================= */
function startEnding(){G.app='ending';endT=0;G.endL=null;show('hud',false);show('ending');body('playing');$('endText').textContent='The Moment goes back on its shelf.';
 const m=makeMoment();m.position.set(17.5,2,.1);scene.add(m);G.endM=m;visit.moment.visible=false;snd.play('home');}
function endingStep(dt){endT+=dt;const m=G.endM,u=m.userData.label;
 const lines=[[0,'The Moment goes back on its shelf.'],[3.2,'Its label slowly changes.'],[8.5,'FORWARD.'],[11.5,'']];for(const[t,s]of lines)if(endT>=t&&endT-dt<t)$('endText').textContent=s;
 if(endT>4&&endT<8.5){const k=(endT-4)/4.5,a='DO NOT PRESS',b='FORWARD',n=Math.max(a.length,b.length),s=[...Array(n)].map((_,i)=>i/n<k?(b[i]||' '):(a[i]||' ')).join('');u.x.fillStyle='#b88a3a';u.x.fillRect(0,32,256,32);u.x.fillStyle='#5a3a12';u.x.font='16px serif';u.x.textAlign='center';u.x.fillText(s.trim(),128,52);u.tex.needsUpdate=true;}
 {const close=endT>3,P=close?new THREE.Vector3(17.45,2.5,1.75):new THREE.Vector3(17.1,3.2,6.5),L=close?new THREE.Vector3(17.5,2.37,.3):new THREE.Vector3(17.5,2.7,0);cam.position.lerp(P,close?.05:.04);G.endL=(G.endL||L.clone()).lerp(L,close?.06:.04);cam.lookAt(G.endL);}
 if(endT>9.5)fade(1,1.5,true);if(endT>11.5){fade(0,.4);show('ending',false);if(G.endM){scene.remove(G.endM);G.endM=null;}finishRun(true);showOver();}}

/* ================= results ================= */
let lastPts=0,lastText='';
function finishRun(won){if(G.finished)return;G.finished=true;const pts=G.score;lastPts=pts;const tok=Math.max(1,Math.round(pts/250));addRound(tok,won);saveBest(ID,pts);if(G.mode==='story'){prog.story=null;saveProg();}
 const pages=G.eraStats.filter(s=>s.page).length,rws=G.eraStats.reduce((a,s)=>a+s.rw,0);
 lastText=`PRESS AGAIN ${G.mode==='story'?'story':'wing'} run: ${pts} points, ${G.eraStats.length} eras, ${rws} rewinds, ${pages} journal pages${opt.ainv||opt.afrz||opt.aspd<1?' (assist on)':''}.`;G.tok=tok;}
function showOver(){G.app='over';body('over');['hud','eraCard','ending','pause','arrive'].forEach(i=>show(i,false));const home=G.eraStats.some(s=>s.id==='home');
 $('oEye').textContent=G.mode==='story'?'RUN REPORT':'WING REPORT';$('ores').textContent=G.mode==='story'?(home?'HOME AGAIN':'LOST IN TIME'):G.eraStats[0]?G.eraStats[0].name:'OUT OF TIME';
 $('osub').textContent=G.mode==='story'?(home?'Wren made it back with '+fmt(G.clock)+' on the clock.':'The clock ran out in '+ERAS[G.era].name.toLowerCase()+'.'):(G.eraStats.length?'Wing cleared.':'The clock ran out.');
 $('ofs').textContent=G.score.toLocaleString();
 $('stats').innerHTML=G.eraStats.map(s=>`<tr><td>${s.name}</td><td>${s.t.toFixed(1)} s · ${s.rw} RW · ${s.page?'✎':'·'} · +${s.pts}</td></tr>`).join('')||'<tr><td>No eras cleared</td><td></td></tr>';
 $('otok').textContent='+'+(G.tok||1)+' TOKENS · BEST '+bestScore(ID).toLocaleString();show('over');}
postButton($('post'),ID,()=>[lastPts,lastText]);
function timeUp(){if(G.app!=='play'&&G.app!=='rewind')return;finishRun(false);show('page',false);showOver();}

/* ================= menus: museum map, journal, settings ================= */
function openPanel(id){G.prevApp=G.app;G.app=id;show(id);body('panel');if(id==='map')drawMap();if(id==='journal')drawJournal();if(id==='settings')drawBinds();show('menu',false);show('pause',false);}
function closePanel(){['map','journal','settings'].forEach(i=>show(i,false));if(G.prevApp==='pause'){G.app='pause';show('pause');}else title();}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=closePanel);
$('bMap').onclick=()=>openPanel('map');$('bJour').onclick=()=>openPanel('journal');$('bSet').onclick=()=>openPanel('settings');$('pSet').onclick=()=>openPanel('settings');
const WING_COL=['#c86a3a','#7ab8e8','#c84a3a','#2a8aa0','#9a9aa8'];
function drawMap(){const s=$('plan');let h=`<rect x="10" y="10" width="580" height="280" rx="18" fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.15)"/>`;
 h+=`<rect x="250" y="190" width="100" height="90" rx="10" fill="rgba(255,47,180,.18)" stroke="#ff2fb4"/><text x="300" y="232" text-anchor="middle" font-size="12">BASEMENT</text><text x="300" y="250" text-anchor="middle" font-size="9" opacity=".7">THE MOMENT</text>`;
 const pos=[[30,30],[215,30],[400,30],[30,160],[400,160]];
 ERAS.slice(0,5).forEach((E,i)=>{const[x,y]=pos[i],open=i<=prog.reached,r=prog.eras[E.id]||{};
  h+=`<g class="wing${open?'':' locked'}" data-i="${i}"><rect x="${x}" y="${y}" width="170" height="${i>2?110:120}" rx="12" fill="${WING_COL[i]}" fill-opacity=".28" stroke="${WING_COL[i]}"/>`+
   `<text x="${x+14}" y="${y+26}" font-size="13">${E.name}</text><text x="${x+14}" y="${y+44}" font-size="7.6" opacity=".75">${E.when.length>30?E.when.slice(0,29)+'…':E.when}</text>`+
   `<text x="${x+14}" y="${y+84}" font-size="16">${r.page?'✎':'·'} ${r.clean?'◎':'·'} ${r.speed?'»':'·'}</text><text x="${x+14}" y="${y+102}" font-size="9" opacity=".7">${open?(r.best?'BEST '+r.best.toFixed(1)+' s':'OPEN'):'LOCKED'}</text></g>`;});
 s.innerHTML=h;s.querySelectorAll('.wing').forEach(g=>g.onclick=()=>{const i=+g.dataset.i;if(i>prog.reached)return;wingRun(i);});}
function wingRun(i){snd.init();['map','menu','keys'].forEach(x=>show(x,false));G.mode='era';G.clock=ERA_LIMIT;G.score=0;G.eraStats=[];G.finished=false;G.got={};arrive(i);}
function drawJournal(){$('pages').innerHTML=ERAS.map(E=>{const r=prog.eras[E.id]||{};return`<div class="jp"><h4>${E.name}</h4><div class="pt${r.page?'':' no'}">${r.page?E.page:'A page is hidden somewhere in this era.'}</div>${r.visited?`<p>${E.fact}</p><p class="src">Source: ${E.src}</p>`:'<p>Reach this era to read its fact card.</p>'}</div>`;}).join('');}
const seg=pickers(opt,saveOpt);
seg('o-mus','mus',true,v=>snd.setMusic(v));seg('o-vol','vol',true,v=>snd.setVol(v));seg('o-shake','shake');seg('o-flash','flash');seg('o-aspd','aspd');seg('o-afrz','afrz');seg('o-ainv','ainv');seg('o-ghost','ghost');
opt.gfx=Q;seg('o-gfx','gfx',true,v=>{Q=v;setQuality(v);makePost();});
const NAMES={left:'MOVE LEFT',right:'MOVE RIGHT',jump:'JUMP',act:'PRESS / GRAB / CLIMB',down:'DOWN / DROP'};
function drawBinds(){const B=$('binds');B.innerHTML='';for(const a in NAMES){const b=document.createElement('button');b.innerHTML=`${NAMES[a]}<b>${opt.keys[a].map(k=>k.replace(/^Key|^Arrow/,'')).join(' · ')}</b>`;
 b.onclick=()=>{b.classList.add('wait');b.innerHTML=NAMES[a]+'<b>PRESS A KEY</b>';bindWait=code=>{bindWait=null;if(code!=='Escape'){opt.keys[a]=[code,opt.keys[a][1]||code];saveOpt();}drawBinds();};};B.appendChild(b);}}
$('bReset').onclick=()=>{opt.keys=JSON.parse(JSON.stringify(DEFKEYS));saveOpt();drawBinds();};
$('go').onclick=()=>{G.finished=false;newStory();};
$('cont').onclick=()=>{const s=prog.story;if(!s)return;snd.init();G.mode='story';G.clock=s.clock;G.score=s.score;G.eraStats=s.stats||[];G.got=s.got||{};G.finished=false;['menu','keys'].forEach(i=>show(i,false));arrive(s.era);};
$('resume').onclick=resume;$('restart').onclick=()=>{resume();doRewind();};$('quit').onclick=()=>{title();};
$('again').onclick=()=>{G.finished=false;if(G.mode==='story')newStory();else wingRun(G.era);};$('omenu').onclick=title;$('ecGo').onclick=continueStory;
canvas.addEventListener('pointerdown',()=>snd.init());

/* ================= rewind afterimages: magenta echoes of Wren strung back along the path she is yanked down ================= */
const AFT={p:[]};
function afterStart(){if(!AFT.p.length)for(let i=0;i<4;i++){const P=makePerson('wren'),m=new THREE.MeshBasicMaterial({color:0xff3fbe,transparent:true,opacity:.5-i*.09,depthWrite:false,blending:THREE.AdditiveBlending});P.root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.material=m;}});AFT.p.push(P);}
 for(const P of AFT.p){scene.add(P.root);P.root.visible=false;}}
function afterHide(){for(const P of AFT.p)scene.remove(P.root);}
function afterStep(k,tr,dt){if(!tr||!tr.length)return;AFT.p.forEach((P,i)=>{const kk=Math.max(0,k-(i+1)*.11),j=Math.floor((1-kk)*(tr.length-1)),q=tr[j];P.root.visible=k>(i+1)*.05&&k<.97;P.root.position.set(q[0],q[1],-.05-i*.04);P.face(visit.b.face);P.pose('rewind',0,0,dt);});}

/* ================= the frame loop ================= */
let acc=0,last=performance.now();
function frame(now){const real=Math.min(.1,(now-last)/1000);last=now;tick(real);render(real);requestAnimationFrame(frame);}
/* ================= best-run ghost: your fastest finish of each era replays beside you ================= */
const GST=['idle','run','jump','fall','land','climb','swing','hide','press','skid','slide'];
const GH={rec:[],cur:null,i:0,p:null,n:0};
// site 0 keeps the old key so earlier ghosts still play
function ghostId(){return visit.era.id+(visit.era.site?'_'+visit.era.site:'');}
function ghostLoad(id){try{const g=JSON.parse(localStorage.getItem('pa_ghost_'+id)||'null');return g&&g.f&&g.f.length?g:null;}catch(e){return null;}}
function ghostStart(){GH.rec=[];GH.n=0;GH.i=0;GH.cur=opt.ghost?ghostLoad(ghostId()):null;
 if(!GH.p){GH.p=makePerson('wren');GH.p.root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.material=new THREE.MeshBasicMaterial({color:0x38d0ff,transparent:true,opacity:.42,depthWrite:false});}});}
 scene.add(GH.p.root);GH.p.root.visible=false;if(GH.cur)setTimeout(()=>{if(G.app==='play')toast($('toasts'),'GHOST · YOUR BEST '+GH.cur.t.toFixed(1)+' S',1800,1);},900);}
function ghostRec(){if(GH.n++%3)return;const b=visit.b;if(GH.rec.length<6000)GH.rec.push([+eraT.toFixed(2),+b.x.toFixed(2),+b.y.toFixed(2),Math.max(0,GST.indexOf(visit.pst||'idle')),b.face<0?-1:1]);}
function ghostStep(dt){const g=GH.cur,P=GH.p;if(!P)return;if(!g||!['play','rewind','pageshow'].includes(G.app)){P.root.visible=false;return;}
 const f=g.f;while(GH.i<f.length-1&&f[GH.i+1][0]<=eraT)GH.i++;const a=f[GH.i];if(!a||eraT>f[f.length-1][0]+.5){P.root.visible=false;return;}
 const b=f[Math.min(f.length-1,GH.i+1)],k=b[0]>a[0]?Math.min(1,(eraT-a[0])/(b[0]-a[0])):0;
 P.root.visible=true;P.root.position.set(a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,-.25);P.face(a[4]);P.pose(GST[a[3]]||'idle',(b[1]-a[1])*20,(b[2]-a[2])*20,dt);}
function ghostSave(t,prev){if(!GH.rec.length||(prev&&t>=prev))return;GH.rec.push([+t.toFixed(2),+visit.b.x.toFixed(2),+visit.b.y.toFixed(2),8,visit.b.face<0?-1:1]);
 try{localStorage.setItem('pa_ghost_'+ghostId(),JSON.stringify({t:+t.toFixed(2),f:GH.rec}));}catch(e){}}
function tick(real){const dt=real*(G.app==='play'||G.app==='rewind'?opt.aspd:1);G.T+=dt;
 if(G.app==='play'){zoomTo(visit.near?.1:0,real,3);acc+=dt;let n=0;while(acc>=DT&&n<8){acc-=DT;n++;simStep();if(G.app!=='play')break;}}
 else{acc=0;const inp=readInput();
  if(G.app==='arrive'){eraT+=real;G.zoom=eraT<.5?1:Math.max(0,1-(eraT-.5)/1.6);if(eraT<.35)visit.landK=.2;if(eraT>2.4||((inp.jumpHit||inp.actHit)&&eraT>.6))play();visit.draw(real,G.T);}
  else if(G.app==='rewind'){rewindT+=real;const k=Math.min(1,rewindT/.4),tr=rewindFrom;if(tr&&tr.length){const e=k*k*(3-2*k),i=Math.floor((1-e)*(tr.length-1));visit.b.x=tr[i][0];visit.b.y=tr[i][1];afterStep(e,tr,real);}zoomTo(.1,real,9);visit.draw(real,G.T);if(k>=1)endRewind();G.clock-=G.mode?real*opt.aspd:0;}
  else if(G.app==='press'){pressT+=real;zoomTo(.55,real,4);visit.draw(real,G.T);if(pressT>.45&&pressT-real<=.45){$('fade').classList.remove('black');$('fade').style.transition='opacity .5s';$('fade').style.opacity=opt.flash>.5?1:.6;}
   if(pressT>1.1){fade(0,.5);eraDone();}}
  else if(G.app==='intro'){cutT+=real;introStep(real);}
  else if(G.app==='ending'){endingStep(real);visit.draw(real,G.T);}
  else if(G.app==='title'){titleStep(real);}
  else if(G.app==='eraCard'||G.app==='pageshow'){cutT+=real;if(G.app==='pageshow'&&cutT>3.2){show('page',false);G.app='play';}if(visit)visit.draw(real,G.T);}
  else if(visit&&G.app!=='pause')visit.draw(real,G.T);}
 ghostStep(real);if(fx)fx.update(real);
 if(world)for(const f of world.tick)f(G.T,real);
 G.shake=Math.max(0,G.shake-real*2.2);
 if(G.app!=='ending'&&G.app!=='intro'&&G.app!=='title')placeCam(false,real);hud();}
function simStep(){const inp=readInput();const ev=visit.update(DT,inp);eraT+=DT;G.clock-=DT;ghostRec();
 for(const e of ev){if(e==='jump'){snd.fx('jump');visit.wren.hop();}else if(e==='land'){const k=visit.impact||0;snd.fx('land',.4+k*.6);visit.landK=.1+k*.14;visit.wren.thud(.25+k*.75);if(k>.75)G.shake=Math.max(G.shake,.12);}
  else if(e==='step'||e==='slide'||e==='skid'||e==='stomp'){snd.fx(e);if(e==='stomp')G.shake=Math.max(G.shake,.18);}
  else if(e==='hit'){doRewind();return;}else if(e==='press'){pressed();return;}else if(e==='page'){snd.fx('page');$('pageText').textContent=visit.era.page;show('page');G.app='pageshow';cutT=0;$('hPage').classList.add('on');return;}
  else if(e==='roar'){snd.fx('roar');G.shake=1;toast($('toasts'),'THE REX IS AWAKE',1600,2).className='m';}
  else if(['growl','snap','crack','splash','trumpet','thud','creak','roll','cannon','flash','rope','pounce','rumble','liftoff'].includes(e)){snd.fx(e);if(e==='cannon')G.shake=.8;if(e==='thud')G.shake=Math.max(G.shake,.25);if(e==='rumble')G.shake=Math.max(G.shake,.6);}
  else if(e==='collapse'){snd.fx('collapse');G.shake=.9;}}
 if(G.clock<=0){G.clock=0;timeUp();}
 visit.draw(DT,G.T);}
function introStep(dt){const P=INTRO[Math.max(0,introI)],w=visit.wren;w.root.visible=true;
 if(P.shot==='hall'){w.root.position.set(5+Math.sin(cutT*.4)*.6,1,0);w.face(1);w.pose('mop',0,0,dt);if(G.mop)G.mop.position.set(w.root.position.x+.7,1.05,.3);cam.position.lerp(new THREE.Vector3(7,3.2,13),.04);cam.lookAt(6,2.4,-3);}
 else if(P.shot==='crate'){w.root.position.set(14.6,1,0);w.face(1);w.pose('idle',0,0,dt);if(G.mop)G.mop.position.set(13.5,1.05,.6);cam.position.lerp(new THREE.Vector3(15.5,2.6,6.5),.05);cam.lookAt(17.4,1.5,-.3);}
 else if(P.shot==='plaque'){w.pose('idle',0,0,dt);cam.position.lerp(new THREE.Vector3(16.3,1.9,2.2),.06);cam.lookAt(16.2,1.45,.2);}
 else{w.root.position.set(15.45,1,0);w.face(1);w.pose(cutT<1.2?'press':'jump',0,0,dt);cam.position.lerp(new THREE.Vector3(15.6,2.4,4.6),.06);cam.lookAt(16,1.7,0);}
 if(cutT>(P.shot==='press'?2.6:6))nextPanel();visit.draw(dt,G.T);}
function titleStep(dt){const t=G.T;cam.position.set(14+Math.sin(t*.12)*2.2,2.6+Math.sin(t*.2)*.3,9.5);cam.lookAt(13.5,1.7,0);const u=visit.moment.userData;u.btnM.emissiveIntensity=2.2+Math.sin(t*3)*.8;u.light.intensity=5+Math.sin(t*3)*2;u.anim(t,dt,false,false);}
function hud(){if($('hud').hidden||!visit)return;const c=$('hClock');c.textContent=fmt(G.clock);c.classList.toggle('low',G.clock<30);
 const E=visit.era;if(E.limit){const l=$('hLvl');const tl=visit.timeLeft??E.limit;l.innerHTML=tl<=0?(E.id==='moon'?'<b>LIFTOFF · GET TO THE BUTTON</b>':'<b>THE SURGE · RUN</b>'):E.id==='moon'?`AIR <b>${Math.ceil(tl)}</b> S`:`SURGE IN <b>${Math.ceil(tl)}</b> S`;l.classList.toggle('low',tl<10);}
 const p=$('prompt');if(visit.near&&G.app==='play'){const v=new THREE.Vector3(visit.moment.position.x,visit.moment.position.y+1.4,visit.moment.position.z).project(cam);p.hidden=false;p.style.left=(v.x*.5+.5)*innerWidth+'px';p.style.top=(-v.y*.5+.5)*innerHeight+'px';$('pk').textContent=(opt.keys.act[0]||'KeyE').replace(/^Key/,'');}else p.hidden=true;}
function render(){if(post)post.render();else R.render(scene,cam);}

/* ================= boot ================= */
resize();title();requestAnimationFrame(frame);setTimeout(()=>$('loading').classList.add('gone'),300);
// test hook
window.PRESSAGAIN={G,get visit(){return visit;},get world(){return world;},cam,ERAS,
 step(n=1){for(let i=0;i<n;i++)tick(DT);},render:()=>render(),
 go(i,side,site){G.mode='story';G.finished=false;G.clock=STORY_LIMIT;G.got=G.got||{};G.eraStats=G.eraStats||[];['menu','keys'].forEach(x=>show(x,false));arrive(i,site);if(side)visit.reset(side);play();},
 story:()=>{G.finished=false;newStory();},skipIntro:()=>endIntro(),
 teleport(x,y){visit.b.x=x;visit.b.y=y;visit.b.vx=visit.b.vy=0;},
 press(){held.add('KeyE');hit.add('KeyE');tick(DT);held.delete('KeyE');},
 key(code,on){if(on){held.add(code);hit.add(code);}else held.delete(code);},
 // shot(x,y,z,lookX,lookY,lookZ) pins the camera for close-up screenshots; shot() releases it
 shot(...f){G.camFix=f.length===6?f:null;placeCam(true);}};
