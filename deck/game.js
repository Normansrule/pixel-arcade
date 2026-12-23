// SWITCHUP — the card table: a felt-topped table under a hanging lamp, real-looking cards dealt and played with physical
// arcs, up to three computer players seated around you, and the match flow (hands to a target score or the clock).
import * as THREE from '../vendor/three.module.min.js';
import {cinematic,bindQualityKey,quality} from '../js/fx3d.js';
import {addRound,saveBest,bestScore} from '../js/kit3d/score.js';
import {stored,postButton} from '../js/kit3d/ui.js';
import {Round,COLORS,COLOR_NAME,isWild,label,points} from './rules.js';
import {decide,playDrawn,pickColor,SAY_CHANCE,CATCH_CHANCE,CATCH_DELAY} from './ai.js';
import {makeCard,CW,CH,CT,HEX,backTexture} from './cards.js';
const $=id=>document.getElementById(id),V=THREE.Vector3,Q=THREE.Quaternion,E=THREE.Euler;
const rnd=(a=1)=>Math.random()*a,rs=(a=1)=>(Math.random()*2-1)*a;
const ID='switchup';
const opts={cpus:3,diff:1,target:500,clock:600,stack:true,seven0:false,jumpIn:false,drawPlay:false},saveOpts=stored('pxd_switchup_opt',opts);
const CPU_NAMES=['MARGOT','DESMOND','PRIYA','OKONKWO','LUCIA','HIRO','BEATRIX','SOREN'],CPU_COLS=['#e0703a','#3aa0e0','#b05ad8','#4fc27a','#e0b33a','#e04a6a'];

/* ================= renderer, room and table ================= */
const RD=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});RD.setPixelRatio(Math.min(2,devicePixelRatio||1));
RD.shadowMap.enabled=true;RD.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b0908);scene.fog=new THREE.Fog(0x0b0908,14,30);
const cam=new THREE.PerspectiveCamera(42,1,.05,80);
let gfx=quality(),post=null;
// a dim room with a few soft light panels, baked into an environment map so the coated cards and lacquered wood reflect it
function envMap(){const s=new THREE.Scene();const room=new THREE.Mesh(new THREE.BoxGeometry(30,14,30),new THREE.MeshBasicMaterial({color:0x1a1410,side:THREE.BackSide}));room.position.y=6;s.add(room);
 const panel=(w,h,x,y,z,c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,1,0);s.add(m);};
 panel(5,5,0,12.9,0,0xffe2b8,6);panel(8,3,-14,5,-6,0xffc98a,1.2);panel(8,3,14,6,4,0xb8d0ff,.9);panel(10,4,0,5,-14.5,0xffd6a0,.8);
 const pm=new THREE.PMREMGenerator(RD);const t=pm.fromScene(s,.03).texture;pm.dispose();return t;}
scene.environment=envMap();scene.environmentIntensity=.55;
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);}t.anisotropy=8;return t;}
// wool baize: dense short fibres over a deep green, with a lighter worn centre and a printed rim line
const felt=canvasTex(1024,1024,(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,40,w/2,h/2,w*.58);g.addColorStop(0,'#1f6b4a');g.addColorStop(.7,'#165a3c');g.addColorStop(1,'#0e3e29');x.fillStyle=g;x.fillRect(0,0,w,h);
 for(let i=0;i<90000;i++){const px=rnd(w),py=rnd(h),a=rnd(6.28),l=1+rnd(3);x.strokeStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${.03+rnd(.05)})`;x.lineWidth=.6;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke();}
 x.strokeStyle='rgba(230,210,150,.22)';x.lineWidth=3;x.beginPath();x.ellipse(w/2,h/2,w*.44,h*.44,0,0,6.29);x.stroke();x.lineWidth=1.2;x.beginPath();x.ellipse(w/2,h/2,w*.425,h*.425,0,0,6.29);x.stroke();
 x.save();x.translate(w/2,h*.79);x.font='400 44px Anton, Impact, sans-serif';x.textAlign='center';x.fillStyle='rgba(230,210,150,.13)';x.fillText('S W I T C H U P',0,0);x.restore();});
const feltN=canvasTex(512,512,(x,w,h)=>{x.fillStyle='rgb(128,128,255)';x.fillRect(0,0,w,h);for(let i=0;i<40000;i++){x.fillStyle=`rgba(${100+rnd(56)|0},${100+rnd(56)|0},255,.5)`;x.fillRect(rnd(w),rnd(h),1.2,1.2);}},6);feltN.colorSpace=THREE.NoColorSpace;
// walnut with rings and pores, lacquered
const wood=canvasTex(1024,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#4a2a17');g.addColorStop(.5,'#5d3820');g.addColorStop(1,'#3b2112');x.fillStyle=g;x.fillRect(0,0,w,h);
 for(let i=0;i<140;i++){const y=rnd(h),a=.05+rnd(.12);x.strokeStyle=`rgba(${Math.random()<.5?'20,8,2':'120,72,36'},${a})`;x.lineWidth=.6+rnd(2.4);x.beginPath();x.moveTo(0,y);for(let k=0;k<=w;k+=32)x.lineTo(k,y+Math.sin(k*.008+i)*6+Math.sin(k*.031+i*3)*2);x.stroke();}
 for(let i=0;i<5000;i++){x.fillStyle='rgba(15,6,2,.25)';x.fillRect(rnd(w),rnd(h),1.5+rnd(3),.8);}},0);wood.wrapS=wood.wrapT=THREE.RepeatWrapping;wood.repeat.set(6,1);
const TR=4.7,TZ=.74;                                       // table radius along x, squash along z (an oval)
const table=new THREE.Group();scene.add(table);
{const top=new THREE.Mesh(new THREE.CylinderGeometry(TR,TR,.12,96),new THREE.MeshStandardMaterial({map:felt,normalMap:feltN,normalScale:new THREE.Vector2(.35,.35),roughness:.96,color:0xe8ffee}));
 top.scale.z=TZ;top.position.y=-.06;top.receiveShadow=true;table.add(top);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(TR+.12,.2,24,160),new THREE.MeshPhysicalMaterial({map:wood,roughness:.32,clearcoat:.9,clearcoatRoughness:.12,color:0xffffff}));rim.rotation.x=Math.PI/2;rim.scale.y=TZ*(TR+.12)/(TR+.12);
 rim.scale.set(1,TZ,1.15);rim.position.y=.02;rim.castShadow=rim.receiveShadow=true;table.add(rim);
 const apron=new THREE.Mesh(new THREE.CylinderGeometry(TR+.25,TR+.05,.7,96,1,true),new THREE.MeshStandardMaterial({map:wood,roughness:.5,side:THREE.DoubleSide}));apron.scale.z=TZ;apron.position.y=-.45;table.add(apron);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshStandardMaterial({color:0x2a1d15,roughness:.8,map:wood}));floor.material.map=wood.clone();floor.material.map.repeat.set(10,40);floor.material.map.needsUpdate=true;floor.rotation.x=-Math.PI/2;floor.position.y=-3.2;floor.receiveShadow=true;scene.add(floor);
 // chips and a glass by each seat make it read as a real game night table
}
const lamp=new THREE.SpotLight(0xffe0b0,150,24,.7,.6,1.6);lamp.position.set(0,8.5,.6);lamp.target.position.set(0,0,.3);lamp.castShadow=true;lamp.shadow.mapSize.set(2048,2048);lamp.shadow.bias=-.00015;lamp.shadow.radius=4;lamp.shadow.camera.near=4;lamp.shadow.camera.far=14;scene.add(lamp,lamp.target);
scene.add(new THREE.HemisphereLight(0x9fb4d8,0x2a1a10,.35));
const fill=new THREE.DirectionalLight(0x9ab8ff,.35);fill.position.set(-6,4,6);scene.add(fill);
{const shade=new THREE.Mesh(new THREE.CylinderGeometry(.5,1.6,1.1,48,1,true),new THREE.MeshStandardMaterial({color:0x1d3a2c,roughness:.5,metalness:.3,side:THREE.DoubleSide}));shade.position.set(0,9.6,.6);scene.add(shade);
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.28,20,14),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.85,.6).multiplyScalar(6)}));bulb.position.set(0,9.2,.6);scene.add(bulb);}
// glowing ring on the felt: current colour + arrows showing the direction of play
const ring=new THREE.Group();scene.add(ring);const ringMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,toneMapped:false,depthWrite:false,blending:THREE.AdditiveBlending});
{const r=new THREE.Mesh(new THREE.RingGeometry(1.55,1.6,96),ringMat);r.rotation.x=-Math.PI/2;ring.add(r);
 for(let i=0;i<6;i++){const s=new THREE.Shape();s.moveTo(0,.14);s.lineTo(.13,0);s.lineTo(0,-.14);s.lineTo(.05,0);s.closePath();const m=new THREE.Mesh(new THREE.ShapeGeometry(s),ringMat);const a=i/6*Math.PI*2;
  m.position.set(Math.cos(a)*1.575,0,Math.sin(a)*1.575);m.rotation.set(-Math.PI/2,0,-a+Math.PI/2);ring.add(m);}
 ring.position.set(0,.004,-.05);ring.scale.z=.8;}
const glowT=canvasTex(256,256,(x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);});
const glow=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshBasicMaterial({map:glowT,color:0xffffff,transparent:true,opacity:.0,toneMapped:false,depthWrite:false,blending:THREE.AdditiveBlending}));glow.rotation.x=-Math.PI/2;glow.position.y=.003;scene.add(glow);
// the draw pile: a real stack whose height follows the number of cards left
const DECKP=new V(-.78,0,-.15),PILEP=new V(.62,0,-.12);
const stackSide=canvasTex(64,256,(x,w,h)=>{x.fillStyle='#e9e2d4';x.fillRect(0,0,w,h);for(let y=0;y<h;y+=2){x.fillStyle=`rgba(0,0,0,${.05+rnd(.12)})`;x.fillRect(0,y,w,1);}});
const stack=new THREE.Mesh(new THREE.BoxGeometry(CW,1,CH),[new THREE.MeshStandardMaterial({map:stackSide,roughness:.9}),new THREE.MeshStandardMaterial({map:stackSide,roughness:.9}),new THREE.MeshPhysicalMaterial({map:backTexture(RD),roughness:.4,clearcoat:.6}),new THREE.MeshStandardMaterial({color:0xddd6c8}),new THREE.MeshStandardMaterial({map:stackSide,roughness:.9}),new THREE.MeshStandardMaterial({map:stackSide,roughness:.9})]);
stack.material[2].map=backTexture(RD);stack.castShadow=stack.receiveShadow=true;stack.rotation.y=.06;scene.add(stack);
function setStack(n){const h=Math.max(.0001,n*CT*.8);stack.scale.y=h;stack.position.set(DECKP.x,h/2,DECKP.z);stack.visible=n>0;}

/* ================= seats ================= */
let N=4,seats=[];
function seatLayout(n){const angs=n===2?[90,270]:n===3?[90,215,325]:[90,180,270,0];
 return angs.map((d,i)=>{const a=d*Math.PI/180;const r=i===0?0:3.35;const p=new V(Math.cos(a)*r,0,Math.sin(a)*r*TZ*1.15);if(i===0)p.set(0,0,3.6);
  const face=Math.atan2(-p.x,-p.z);return{i,a,p,face,badge:null};});}

/* ================= cards on the table ================= */
const meshes=new Map();let R=null;              // card id -> group
function meshFor(c){let g=meshes.get(c.id);if(!g){g=makeCard(c,RD);g.userData.pose={p:new V(),q:new Q()};g.userData.fly=null;scene.add(g);meshes.set(c.id,g);
  // new meshes appear on top of the draw pile, face down
  const h=Math.max(.001,R?R.deck.length*CT*.8:.01);g.position.set(DECKP.x,h+CT,DECKP.z);g.quaternion.setFromEuler(new E(Math.PI,.06,0));}return g;}
const _e=new E(),_q=new Q(),_q2=new Q();
let sel=-1,hoverId=-1,pileRot=new Map();
function pose(g,p,q,o={}){const P=g.userData.pose;const moved=P.p.distanceToSquared(p)>.0004||P.q.angleTo(q)>.02;P.p.copy(p);P.q.copy(q);
 if(o.fly||(!g.userData.fly&&moved&&o.flyIfMoved)){g.userData.fly={t:0,dur:o.dur||.42,p0:g.position.clone(),q0:g.quaternion.clone(),arc:o.arc??.6,spin:o.spin||0};}}
// lay every visible card in its place: your fan, each rival's fan, the discard pile
function layout(fly=true){if(!R)return;const me=R.players[0],nh=me.hand.length;const span=Math.min(5.6,.5*nh+.2),step=nh>1?span/(nh-1):0;
 const legal=new Set(myTurnPlayable().map(c=>c.id));
 me.hand.forEach((c,i)=>{const g=meshFor(c);const t=nh>1?i/(nh-1)-.5:0;const x=nh>1?-span/2+i*step:0;const up=(i===sel?.22:0)+(c.id===hoverId?.12:0);
  const p=new V(x,1.0+Math.cos(t*1.2)*.06+up,3.55-Math.abs(t)*.25+up*.2+i*.0015);_e.set(.62,-t*.32,0,'XYZ');_q.setFromEuler(_e);
  pose(g,p,_q,{flyIfMoved:fly});g.userData.legal=legal.has(c.id);g.renderOrder=i;});
 for(const s of seats.slice(1)){const h=R.players[s.i].hand,n=h.length,sp=Math.min(2.6,.2*n+.1),st=n>1?sp/(n-1):0;
  h.forEach((c,k)=>{const g=meshFor(c);const t=n>1?k/(n-1)-.5:0;const lx=n>1?-sp/2+k*st:0;
   const B=rivalBasis(s);const p=s.p.clone().addScaledVector(B.x,lx).addScaledVector(B.up,.42+Math.cos(t*1.4)*.04).addScaledVector(B.n,-.022*k);
   _q.setFromAxisAngle(B.n,t*.5);_q.multiply(B.q);pose(g,p,_q,{flyIfMoved:fly});});}
 const pile=R.pile,from=Math.max(0,pile.length-16);for(let k=0;k<pile.length;k++){const c=pile[k];const g=meshes.get(c.id);if(k<from){if(g){scene.remove(g);meshes.delete(c.id);}continue;}
  const gg=meshFor(c);if(!pileRot.has(c.id))pileRot.set(c.id,{r:rs(.5),x:rs(.08),z:rs(.08)});const pr=pileRot.get(c.id);
  pose(gg,new V(PILEP.x+pr.x,.002+(k-from)*CT*1.05,PILEP.z+pr.z),_q.setFromEuler(new E(0,pr.r,0)),{flyIfMoved:fly});}
 setStack(R.deck.length);}
// a rival holds their cards facing themselves; we see the backs, leaned a little toward us so the fan reads
const _m=new THREE.Matrix4();
function rivalBasis(s){if(s.B)return s.B;const out=new V(s.p.x,0,s.p.z).normalize(),toCam=new V(s.p.x,0,s.p.z).sub(new V(0,0,7)).normalize();
 const n=out.clone().multiplyScalar(.55).add(toCam).normalize();n.y=.12;n.normalize();             // face normal: away from us, slightly up
 const up=new V(0,1,0).addScaledVector(n,-n.y).normalize();const x=new V().crossVectors(n,up.clone().negate()).normalize();
 // card local axes: +y = face normal, -z = top of the card
 _m.makeBasis(x,n,up.clone().negate());const q=new Q().setFromRotationMatrix(_m);s.B={n,up,x,q};return s.B;}
function animate(dt){for(const g of meshes.values()){const U=g.userData,P=U.pose,F=U.fly;
  if(F){F.t+=dt/F.dur;const t=Math.min(1,F.t),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;g.position.lerpVectors(F.p0,P.p,e);g.position.y+=Math.sin(Math.PI*t)*F.arc;g.quaternion.slerpQuaternions(F.q0,P.q,e);
   if(F.spin)g.rotateY(Math.sin(Math.PI*t)*F.spin);if(t>=1)U.fly=null;}
  else{const k=1-Math.exp(-dt*14);g.position.lerp(P.p,k);g.quaternion.slerp(P.q,k);}
  const dim=R&&R.players[0].hand.includes(U.card)&&state==='play'&&R.turn===0&&!U.legal;U.fm.color.setScalar(dim?.55:1);U.fm.emissive.setRGB(0,0,0);
  if(U.card&&U.card.id===hoverId&&U.legal){U.fm.emissive.setRGB(.06,.06,.04);}}}

/* ================= sound: short synthesized foley ================= */
let AC=null;function snd(kind){try{AC=AC||new AudioContext();const t=AC.currentTime,o=AC.createGain();o.connect(AC.destination);
 if(kind==='card'||kind==='deal'){const b=AC.createBuffer(1,AC.sampleRate*.08,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);const s=AC.createBufferSource();s.buffer=b;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=kind==='deal'?2600:1800;f.Q.value=.8;s.connect(f);f.connect(o);o.gain.value=kind==='deal'?.35:.6;s.start(t);}
 else{const f={good:[660,880],bad:[220,165],ding:[880,1320],win:[523,659,784,1046]}[kind]||[440];f.forEach((hz,i)=>{const s=AC.createOscillator();s.type='triangle';s.frequency.value=hz;const g=AC.createGain();g.gain.setValueAtTime(0,t+i*.09);g.gain.linearRampToValueAtTime(.12,t+i*.09+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.09+.35);s.connect(g);g.connect(AC.destination);s.start(t+i*.09);s.stop(t+i*.09+.4);});}}catch(e){}}

/* ================= match flow ================= */
let state='menu',G={hand:0,clock:0,dealer:0,stats:null,names:[],skills:[],scores:[],wait:0,queue:[],picker:null,offense:new Map(),pendingDrawn:null,result:null,time:0};
function startMatch(){for(const g of attract)scene.remove(g);attract.length=0;saveOpts();N=1+opts.cpus;seats=seatLayout(N);const pool=CPU_NAMES.slice().sort(()=>Math.random()-.5);
 G={hand:0,clock:opts.clock,dealer:(Math.random()*N)|0,stats:{played:0,drawn:0,wilds:0,actions:0,caught:0,catches:0,handsWon:0,best:0},names:['YOU',...pool.slice(0,N-1)],skills:[0,...Array(N-1).fill(opts.diff)],scores:Array(N).fill(0),wait:0,queue:[],picker:null,offense:new Map(),pendingDrawn:null,result:null,time:0};
 buildBadges();$('menu').hidden=true;$('over').hidden=true;$('hud').hidden=false;document.body.classList.add('playing');newHand();}
function newHand(){for(const g of meshes.values())scene.remove(g);meshes.clear();pileRot.clear();sel=-1;
 G.hand++;G.dealer=(G.dealer+1)%N;R=new Round(G.names,{rules:{stack:opts.stack,seven0:opts.seven0,jumpIn:opts.jumpIn,drawPlay:opts.drawPlay},scores:G.scores,dealer:G.dealer});
 state='deal';G.offense.clear();G.pendingDrawn=null;closePicker();
 // deal one card at a time around the table, from the stack
 const order=[];for(let k=0;k<R.rules.hand;k++)for(let s=0;s<N;s++)order.push(R.players[(G.dealer+1+s)%N].hand[k]);
 setStack(R.deck.length+order.length);const top=R.top;R.pile.pop();
 order.forEach((c,i)=>{const g=meshFor(c);g.visible=false;g.userData.deal=i*.06;});
 G.deal={t:0,order,top};banner(`HAND ${G.hand}`,`${G.names[R.turn]} TO PLAY · FIRST TO ${opts.target}`);updateHud();}
function dealStep(dt){const D=G.deal;D.t+=dt;let all=true;
 for(const c of D.order){const g=meshes.get(c.id);if(!g)continue;if(!g.visible){if(D.t>=g.userData.deal){g.visible=true;snd('deal');const owner=R.players.find(p=>p.hand.includes(c));layoutOne(owner,c);}else all=false;}}
 if(all&&D.t>D.order.length*.06+.5){R.pile.push(D.top);const g=meshFor(D.top);layout();g.userData.fly={t:0,dur:.5,p0:g.position.clone(),q0:g.quaternion.clone(),arc:.5,spin:2};snd('card');G.deal=null;state='play';G.wait=.7;setStack(R.deck.length);updateHud();}}
function layoutOne(){layout(true);for(const g of meshes.values())if(g.visible&&!g.userData.fly&&g.userData.pose.p.distanceTo(g.position)>.05)g.userData.fly={t:0,dur:.4,p0:g.position.clone(),q0:g.quaternion.clone(),arc:.4,spin:0};}
function myTurnPlayable(){if(!R||state!=='play')return[];if(R.turn===0)return R.playable(0);return R.rules.jumpIn?R.players[0].hand.filter(c=>R.canPlay(c,0)):[];}
// run the events a move produced: animations, callouts, stats
function run(ev){if(!ev)return false;for(const e of ev){
  if(e.t==='play'){const g=meshFor(e.card);layout();g.userData.fly={t:0,dur:.48,p0:g.position.clone(),q0:g.quaternion.clone(),arc:.75,spin:rs(1.6)};snd('card');
   if(e.pi===0){G.stats.played++;if(isWild(e.card))G.stats.wilds++;else if(e.card.kind!=='num')G.stats.actions++;}if(e.jump)call(e.pi,'JUMP IN!','good');
   const p=R.players[e.pi];if(p.hand.length===1&&!p.said)G.offense.set(e.pi,{t:0,roll:Math.random()});}
  else if(e.t==='color'){call(e.pi,COLOR_NAME[e.color],'c-'+e.color);}
  else if(e.t==='block'){call(e.pi,'BLOCKED','bad');}
  else if(e.t==='turn'){banner(e.dir>0?'↻':'↺','DIRECTION REVERSED',.9);}
  else if(e.t==='pending'){call(e.pi,'+'+e.n+'?','bad');}
  else if(e.t==='draw'){layout();for(const c of e.cards){const g=meshes.get(c.id);if(g)g.userData.fly={t:0,dur:.45,p0:g.position.clone(),q0:g.quaternion.clone(),arc:.5,spin:0};}snd('deal');
   if(e.pi===0)G.stats.drawn+=e.cards.length;if(e.forced)call(e.pi,'+'+e.cards.length,'bad');G.offense.delete(e.pi);}
  else if(e.t==='canplay'){if(e.pi===0){G.pendingDrawn=e.card;sel=R.players[0].hand.indexOf(e.card);}}
  else if(e.t==='pass'){call(e.pi,'PASS','');}
  else if(e.t==='swap'){banner('SEVEN SWAP',`${G.names[e.a]} ↔ ${G.names[e.b]}`,1.2);layout();}
  else if(e.t==='rotate'){banner('ZERO PASS','EVERY HAND MOVES ONE SEAT',1.2);layout();}
  else if(e.t==='challenge'){call(e.pi,e.won?'CHALLENGE WON':'CHALLENGE LOST',e.won?'good':'bad');if(e.pi===0)snd(e.won?'good':'bad');}
  else if(e.t==='caught'){call(e.pi,'CAUGHT +2','bad');call(e.by,'CAUGHT YOU!','good');if(e.pi===0)G.stats.caught++;if(e.by===0)G.stats.catches++;snd(e.pi===0?'bad':'good');}
  else if(e.t==='win'){handOver(e);}
  else if(e.t==='reshuffle'){banner('RESHUFFLE','',.8);}}
 for(const l of R.log.splice(0))if(l.t==='reshuffle')banner('RESHUFFLE','',.8);
 G.scores=R.players.map(p=>p.score);if(R.turn!==0)G.pendingDrawn=null;sel=Math.min(sel,R.players[0].hand.length-1);layout();updateHud();return true;}
function handOver(e){state='handover';snd(e.pi===0?'win':'ding');if(e.pi===0){G.stats.handsWon++;G.stats.best=Math.max(G.stats.best,e.pts);}
 banner(e.pi===0?'YOU GO OUT':G.names[e.pi]+' GOES OUT',`+${e.pts} POINTS`,2.4);
 // flip the rivals' remaining cards face up so you can see what they were holding
 for(const s of seats.slice(1))for(const c of R.players[s.i].hand){const g=meshes.get(c.id);if(g){const P=g.userData.pose;P.q.multiply(_q.setFromAxisAngle(new V(1,0,0),-Math.PI*.8));g.userData.fly={t:0,dur:.6,p0:g.position.clone(),q0:g.quaternion.clone(),arc:.3,spin:0};}}
 G.wait=3.2;showTally(e);}
function showTally(e){const el=$('tally');el.hidden=false;const rows=R.players.map(p=>({n:G.names[p.i],s:p.score,left:p.hand.reduce((a,c)=>a+points(c),0),me:p.i===0,w:p.i===e.pi})).sort((a,b)=>b.s-a.s);
 el.innerHTML=`<p class="eye">HAND ${G.hand} · FIRST TO ${opts.target}</p><table>${rows.map(r=>`<tr class="${r.me?'me':''}${r.w?' w':''}"><td>${r.n}</td><td>${r.w?'+'+e.pts:r.left+' in hand'}</td><td>${r.s}</td></tr>`).join('')}</table>`;}
function afterHand(){$('tally').hidden=true;const lead=Math.max(...G.scores);if(lead>=opts.target||G.clock<=0)return endMatch();newHand();}
function endMatch(){state='over';const order=G.scores.map((s,i)=>({s,i})).sort((a,b)=>b.s-a.s);const won=order[0].i===0&&(order.length<2||order[0].s>order[1].s);
 const pts=G.scores[0]+(won?150:0)+G.stats.catches*10;G.result={won,pts,place:order.findIndex(o=>o.i===0)+1};
 const tok=4+Math.min(50,pts/15|0);addRound(tok,won);saveBest(ID,pts);snd(won?'win':'bad');
 $('hud').hidden=true;document.body.classList.remove('playing');const o=$('over');o.hidden=false;
 $('o-res').textContent=won?'TABLE CHAMPION':['','','SECOND PLACE','THIRD PLACE','FOURTH PLACE'][G.result.place]||'GAME OVER';$('o-res').style.color=won?'#7cf05a':'#ff7a5a';
 $('o-eye').textContent=`${N} PLAYERS · ${['EASY','NORMAL','HARD'][opts.diff]} · ${G.clock<=0?'TIME UP':'FIRST TO '+opts.target}`;
 const S=G.stats;const rows=[['SCORE',pts],['FINAL STANDINGS',order.map(o=>`${G.names[o.i]} ${o.s}`).join(' · ')],['HANDS PLAYED',G.hand],['HANDS WON',S.handsWon],['BEST HAND',S.best],['CARDS PLAYED',S.played],['CARDS DRAWN',S.drawn],['ACTION CARDS',S.actions],['PRISM CARDS',S.wilds],['CAUGHT RIVALS',S.catches],['CAUGHT OUT',S.caught],['BEST EVER',Math.max(bestScore(ID),pts)]];
 $('o-stats').innerHTML=rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');$('o-tok').textContent=`+${tok} TOKENS`;}
postButton($('o-post'),ID,()=>[G.result?G.result.pts:0,`Game: Switchup\nScore: ${G.result?G.result.pts:0}\nPlayers: ${N}\nCPU: ${['easy','normal','hard'][opts.diff]}\nHands won: ${G.stats?G.stats.handsWon:0}`]);

/* ================= turns ================= */
function cpuThink(dt){if(state!=='play'||G.picker)return;
 // rivals notice a missing LAST CARD call
 for(const[pi,o]of G.offense){const p=R.players[pi];if(p.hand.length!==1||p.said){G.offense.delete(pi);continue;}o.t+=dt;
  if(pi!==0&&!o.cpuSay){o.cpuSay=true;if(Math.random()<SAY_CHANCE[G.skills[pi]]){R.sayLast(pi);call(pi,'LAST CARD!','good');G.offense.delete(pi);continue;}}
  for(let k=1;k<N;k++){if(k===pi)continue;const sk=G.skills[k];if(o.t>CATCH_DELAY[sk]&&o.roll<CATCH_CHANCE[sk]){run(R.catch(k,pi));G.offense.delete(pi);break;}}}
 if(G.wait>0){G.wait-=dt;return;}
 // CPUs jump in with an identical card
 if(R.rules.jumpIn&&!R.pending){for(let k=1;k<N;k++){if(k===R.turn)continue;const c=R.players[k].hand.find(c=>R.canPlay(c,k));if(c&&Math.random()<[.2,.5,.85][G.skills[k]]*dt*4){run(R.play(k,c,{}));G.wait=.6;return;}}}
 const pi=R.turn;if(pi===0)return;const sk=G.skills[pi];
 if(R.drewThisTurn&&R.drawnCard){const c=R.drawnCard;if(playDrawn(R,pi,c,sk))run(R.play(pi,c,{color:pickColor(R,pi,R.players[pi].hand.filter(x=>x!==c),sk)}));else run(R.pass(pi));G.wait=.75;return;}
 const a=decide(R,pi,sk);
 if(a.action==='challenge')run(R.challenge(pi));else if(a.action==='draw')run(R.draw(pi));else{const p=R.players[pi];if(p.hand.length===2&&Math.random()<SAY_CHANCE[sk]){R.sayLast(pi);call(pi,'LAST CARD!','good');}run(R.play(pi,a.card,{color:a.color,target:a.target}));}
 G.wait=.75+rnd(.5)+(sk===0?.2:0);}
// your moves
function tryPlay(c){if(state!=='play'||G.picker||!c||!R.canPlay(c,0))return false;
 if(isWild(c)){openPicker('color',c);return true;}
 if(R.rules.seven0&&c.kind==='num'&&c.n===7&&R.players[0].hand.length>1&&N>2&&R.turn===0){openPicker('swap',c);return true;}
 return doPlay(c,{});}
function doPlay(c,o){const ev=R.play(0,c,o);if(!ev)return false;G.pendingDrawn=null;run(ev);G.wait=.7;return true;}
function myDraw(){if(state!=='play'||R.turn!==0||G.picker)return;if(R.drewThisTurn){run(R.pass(0));G.wait=.5;return;}run(R.draw(0));G.wait=.45;}
function myLast(){if(!R||state!=='play')return;if(R.sayLast(0)){call(0,'LAST CARD!','good');G.offense.delete(0);snd('ding');updateHud();}}
function myCatch(){if(!R||state!=='play')return;for(const pi of R.catchable())if(pi!==0){run(R.catch(0,pi));G.offense.delete(pi);return;}}
function myChallenge(){if(R&&R.turn===0)run(R.challenge(0));}
function openPicker(kind,card){G.picker={kind,card};const el=$('picker');el.hidden=false;
 if(kind==='color'){$('pk-t').textContent='CHOOSE A COLOUR';$('pk-b').innerHTML=COLORS.map((k,i)=>`<button data-c="${k}" class="c-${k}"><b>${i+1}</b>${COLOR_NAME[k]}</button>`).join('');}
 else{$('pk-t').textContent='SWAP HANDS WITH';$('pk-b').innerHTML=R.players.filter(p=>p.i!==0).map(p=>`<button data-t="${p.i}"><b>${p.hand.length}</b>${G.names[p.i]}</button>`).join('');}
 for(const b of $('pk-b').children)b.onclick=()=>pick(b.dataset.c||+b.dataset.t);}
function pick(v){const P=G.picker;if(!P)return;closePicker();if(P.kind==='color')doPlay(P.card,{color:v});else doPlay(P.card,{target:v});}
function closePicker(){G.picker=null;$('picker').hidden=true;}

/* ================= HUD: seat badges, buttons, callouts ================= */
function buildBadges(){const host=$('seats');host.innerHTML='';seats.forEach(s=>{const d=document.createElement('div');d.className='seat'+(s.i===0?' me':'');const col=s.i===0?'#ff4d00':CPU_COLS[(s.i*2+G.hand)%CPU_COLS.length];
  d.innerHTML=`<i style="background:${col}">${G.names[s.i][0]}</i><div><b>${G.names[s.i]}</b><span class="n"></span></div><em class="sc"></em><q></q>`;host.appendChild(d);s.badge=d;});}
function call(pi,txt,cls){const s=seats[pi];if(!s||!s.badge)return;const q=s.badge.querySelector('q');q.textContent=txt;q.className=cls||'';q.classList.remove('on');void q.offsetWidth;q.classList.add('on');}
let banT=0;function banner(a,b,t=1.6){$('bt').textContent=a;$('bs').textContent=b;$('bs').hidden=!b;$('banner').classList.add('on');banT=t;}
function updateHud(){if(!R)return;seats.forEach(s=>{const p=R.players[s.i];const b=s.badge;if(!b)return;b.querySelector('.n').textContent=`${p.hand.length} CARD${p.hand.length===1?'':'S'}${p.said&&p.hand.length<=2?' · CALLED':''}`;b.querySelector('.sc').textContent=G.scores[s.i];
  b.classList.toggle('turn',state==='play'&&R.turn===s.i);b.classList.toggle('one',p.hand.length===1);});
 const mine=R.turn===0&&state==='play';const me=R.players[0];
 $('b-draw').hidden=!mine;$('b-draw').textContent=R.pending?`TAKE +${R.pending}`:R.drewThisTurn?'KEEP IT':'DRAW';
 $('b-last').hidden=!(me.hand.length<=2&&!me.said&&state==='play'&&(me.hand.length===1||R.turn===0));
 $('b-catch').hidden=!(state==='play'&&R.catchable().some(i=>i!==0));
 $('b-chal').hidden=!(mine&&R.pendKind==='wild4'&&R.pending===4&&R.last4);
 const col=R.color||'wild';$('swatch').className='c-'+col;$('swatch').textContent=COLOR_NAME[col];$('dir').textContent=R.dir>0?'↻':'↺';
 $('status').textContent=state!=='play'?'':mine?(R.pending?(myTurnPlayable().length?`STACK A ${R.pendKind==='draw2'?'+2':'+4'} OR TAKE +${R.pending}`:`TAKE +${R.pending}`):R.drewThisTurn?'PLAY THE CARD YOU DREW, OR KEEP IT':myTurnPlayable().length?'YOUR TURN · PLAY A CARD':'NO MATCH · DRAW A CARD'):`${G.names[R.turn]} IS THINKING…`;
 $('status').className=mine?'go':'';
 ringMat.color.set(HEX[col][0]).multiplyScalar(1.6);}
function placeBadges(){const w=innerWidth,h=innerHeight;for(const s of seats){if(!s.badge)continue;let p;if(s.i===0){s.badge.style.transform=`translate(-50%,0)`;s.badge.style.left='50%';s.badge.style.top='';s.badge.style.bottom='16px';continue;}
  p=s.p.clone();p.y=1.5;p.project(cam);s.badge.style.left=((p.x+1)/2*w)+'px';s.badge.style.top=((1-p.y)/2*h)+'px';s.badge.style.transform='translate(-50%,-100%)';}}

/* ================= input ================= */
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
function pickCard(ev){if(!R)return null;const r=RD.domElement.getBoundingClientRect();mouse.set((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,cam);
 const mine=R.players[0].hand.map(c=>meshes.get(c.id)).filter(Boolean);const hits=ray.intersectObjects(mine,true);if(hits.length){let o=hits[0].object;while(o&&!o.userData.card)o=o.parent;return o?{card:o.userData.card}:null;}
 if(ray.intersectObject(stack).length)return{deck:true};return null;}
RD.domElement.addEventListener('pointermove',e=>{if(state!=='play')return;const h=pickCard(e);const id=h&&h.card?h.card.id:-1;if(id!==hoverId){hoverId=id;layout(false);}RD.domElement.style.cursor=h&&(h.deck&&R.turn===0||h.card&&R.canPlay(h.card,0))?'pointer':'default';});
RD.domElement.addEventListener('pointerdown',e=>{if(state!=='play')return;const h=pickCard(e);if(!h)return;if(h.deck)return myDraw();if(!tryPlay(h.card)){const i=R.players[0].hand.indexOf(h.card);sel=i;layout(false);snd('bad');}});
addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key.toLowerCase();
 if(G.picker){const n=+k;if(G.picker.kind==='color'&&n>=1&&n<=4)pick(COLORS[n-1]);if(k==='escape')closePicker();return;}
 if(state==='handover'&&(k==='enter'||k===' ')){G.wait=Math.min(G.wait,.05);return;}
 if(state!=='play')return;const h=R.players[0].hand;
 if(k==='arrowleft'||k==='a'){sel=Math.max(0,(sel<0?h.length:sel)-1);layout(false);}else if(k==='arrowright'){sel=Math.min(h.length-1,sel+1);layout(false);}
 else if(k==='enter'||k===' '){e.preventDefault();if(sel>=0)tryPlay(h[sel]);}else if(k==='d')myDraw();else if(k==='l')myLast();else if(k==='c')myCatch();else if(k==='h')myChallenge();});
$('b-draw').onclick=myDraw;$('b-last').onclick=myLast;$('b-catch').onclick=myCatch;$('b-chal').onclick=myChallenge;

/* ================= menu ================= */
function seg(id,key,vals){const el=$(id);el.innerHTML=vals.map(([v,t])=>`<button data-v="${v}" class="${opts[key]===v?'on':''}">${t}</button>`).join('');for(const b of el.children)b.onclick=()=>{const v=vals.find(x=>String(x[0])===b.dataset.v)[0];opts[key]=v;saveOpts();seg(id,key,vals);};}
function renderMenu(){seg('o-cpus','cpus',[[1,'1 RIVAL'],[2,'2 RIVALS'],[3,'3 RIVALS']]);seg('o-diff','diff',[[0,'EASY'],[1,'NORMAL'],[2,'HARD']]);seg('o-target','target',[[200,'200'],[500,'500']]);seg('o-clock','clock',[[360,'6 MIN'],[600,'10 MIN'],[900,'15 MIN']]);
 for(const k of['stack','seven0','jumpIn','drawPlay']){const b=$('r-'+k);b.classList.toggle('on',!!opts[k]);b.onclick=()=>{opts[k]=!opts[k];saveOpts();renderMenu();};}
 $('best').textContent=bestScore(ID)?`BEST ${bestScore(ID)}`:'';}
$('go').onclick=startMatch;$('again').onclick=startMatch;$('o-menu').onclick=()=>{$('over').hidden=true;$('menu').hidden=false;state='menu';renderMenu();};
renderMenu();
// the table in the menu: a full stack and a spread of face-up cards, as if a game just ended
setStack(80);cam.position.set(0,4.6,7.2);
const attract=[];{const cs=[{color:'crimson',kind:'num',n:7},{color:'amber',kind:'block'},{color:'wild',kind:'wild4'},{color:'jade',kind:'num',n:2},{color:'cobalt',kind:'turn'},{color:'crimson',kind:'draw2'},{color:'amber',kind:'num',n:9}];
 cs.forEach((c,i)=>{c.id=5000+i;const g=makeCard(c,RD);const a=-.9+i*.3;g.position.set(.7+Math.cos(a)*1.4-1.2,.002+i*CT,.3+Math.sin(a)*1.1);g.rotation.y=-a-.3+rs(.08);scene.add(g);attract.push(g);});}

/* ================= loop ================= */
function camLoop(dt,t){const tgt=new V(0,.15,.75);let p;if(state==='menu'||state==='over'){const a=t*.06;p=new V(Math.sin(a)*7.2,4.6,Math.cos(a)*7.2);}else p=new V(0,5.35,7.0);
 cam.position.lerp(p,1-Math.exp(-dt*(state==='menu'?.6:2.2)));cam.lookAt(tgt);}
function frame(dt){G.time+=dt;const t=G.time;
 if(state==='deal')dealStep(dt);
 else if(state==='play'){G.clock=Math.max(0,G.clock-dt);if(G.clock<=0&&!G.timeUp){G.timeUp=true;banner('TIME UP','THIS IS THE LAST HAND',1.6);}cpuThink(dt);}
 else if(state==='handover'){G.wait-=dt;if(G.wait<=0)afterHand();}
 animate(dt);if(banT>0){banT-=dt;if(banT<=0)$('banner').classList.remove('on');}
 ring.rotation.y-=dt*.35*(R?R.dir:1);
 if(R&&state==='play'){const s=seats[R.turn];glow.position.set(s.p.x*.78,.003,s.p.z*.78);glow.scale.setScalar(1.1+Math.sin(t*4)*.05);glow.material.opacity=.22;glow.material.color.set(HEX[R.color||'wild'][0]);}else glow.material.opacity*=.9;
 if(R&&state==='play'){updateHud();const m=G.clock/60|0,s=G.clock%60|0;$('clock').textContent=`${m}:${String(s).padStart(2,'0')}`;$('clock').classList.toggle('low',G.clock<30);}
 camLoop(dt,t);}
function render(){const w=innerWidth,h=innerHeight;if(RD.domElement.width!==Math.floor(w*RD.getPixelRatio())||RD.domElement.height!==Math.floor(h*RD.getPixelRatio())){RD.setSize(w,h,false);post=null;}
 cam.aspect=w/h;cam.fov=w/h<1?60:42;cam.updateProjectionMatrix();placeBadges();
 if(!post){post=cinematic(RD,scene,cam,{exposure:1.05,bloom:.22,bloomThreshold:1.1,bloomRadius:.5,vignette:.42,saturation:1.08,grain:.02,ao:gfx>=2,quality:gfx});post.setSize(w,h);}post.render();}
bindQualityKey(()=>gfx,q=>{gfx=q;post=null;});
let last=performance.now();function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;frame(dt);render();requestAnimationFrame(loop);}
document.fonts.load('400 60px Anton').then(()=>document.fonts.load('700 15px "JetBrains Mono"')).catch(()=>{}).finally(()=>{backTexture(RD);requestAnimationFrame(loop);});
// test hook
window.SWITCHUP={get R(){return R;},get G(){return G;},get state(){return state;},opts,start(o={}){Object.assign(opts,o);startMatch();},step(dt=1/30,n=1){for(let i=0;i<n;i++)frame(dt);},render,
 tryPlay,myDraw,myLast,myCatch,myChallenge,pick,camera:cam,meshes,endMatch,skipDeal(){while(state==='deal')frame(.1);}};
