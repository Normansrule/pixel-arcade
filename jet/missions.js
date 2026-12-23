// VANTAGE — eight strike-fighter missions + a free-for-all. Each mission: init(G) spawns the scenario, tick(G,dt) returns
// 'win' | 'lose' | null, clockEnd(G) decides a timeout. presets names the loadout the hangar suggests for each jet.
import * as THREE from '../vendor/three.module.min.js';
import {ISLANDS,findFlat,height,hAt,AIRFIELD} from '../sky/world.js';
const V=THREE.Vector3,rnd=(a=1)=>Math.random()*a,rs=(a=1)=>(Math.random()*2-1)*a;
const isl=n=>ISLANDS.find(i=>i.name===n);
export const CARRIER_START=new V(2600,0,3800),CARRIER_DIR=new V(-.2,0,-1).normalize(),CARRIER_SPEED=7;
export const PORT=new V(-1150,0,3550);
const alive=l=>l.filter(p=>p.alive&&!p.doomed);
const dirTo=(a,b)=>new V(b.x-a.x,0,b.z-a.z).normalize();
function ring(c,r,i,n,y){const a=i/n*Math.PI*2+rnd(.3);return new V(c.x+Math.cos(a)*r,y,c.z+Math.sin(a)*r);}
function wave(G,n,type,from,toward,alt,o={}){const out=[];const d=dirTo(from,toward),side=new V(-d.z,0,d.x);for(let i=0;i<n;i++){const p=from.clone().addScaledVector(side,(i-(n-1)/2)*160).addScaledVector(d,-Math.abs(i-(n-1)/2)*120);p.y=alt+rs(120);
 out.push(G.spawnPlane(type,1,p,d,o.speed||230,{skill:o.skill??G.skillFor(0),role:o.role,pref:o.pref,leash:o.leash,livery:o.livery,route:o.route,loop:o.loop,name:o.name}));}return out;}
// a gate for the training course: a lit ring that turns green when flown through
function gate(G,p,dir){const g=new THREE.Group();const m=new THREE.MeshBasicMaterial({color:new THREE.Color(3,1.1,.2),transparent:true,opacity:.85,fog:false});
 const t=new THREE.Mesh(new THREE.TorusGeometry(46,1.3,8,48),m);g.add(t);for(let i=0;i<8;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(2.4,8,6),m);const a=i/8*Math.PI*2;b.position.set(Math.cos(a)*46,Math.sin(a)*46,0);g.add(b);}
 g.position.copy(p);g.lookAt(p.clone().add(dir));G.addProp(g);return{g,p:p.clone(),n:dir.clone().normalize(),m,done:false};}

// 1 — training: a gate course through the Twin Spires, target drones, then a bombing range
const RANGEDAY={id:'v1',name:'RANGE DAY',tag:'TRAINING',tod:'morning',plane:'kestrel',lives:3,stars:[2600,3600],
 presets:{kestrel:'MUD MOVER',lancet:'DOGFIGHT',warden:'CLOSE SUPPORT'},
 brief:'Shake down your jet over the range. Fly the gate course through the Twin Spires, splash three target drones, then put ordnance on the four range targets. Nobody shoots back. Today.',obj:'Gates, drones, then the bombing range',
 init(G){const T=isl('TWIN SPIRES');const st=new V(AIRFIELD.x+600,900,AIRFIELD.z-900);G.startAt(st,dirTo(st,T));
  const pts=[[-900,700,1700],[-300,520,800],[350,380,-100],[900,420,-900],[600,650,-1900],[-400,900,-2500]].map(([dx,y,dz])=>new V(T.x+dx,y,T.z+dz));
  this.gates=pts.map((p,i)=>{const nx=pts[i+1]||p.clone().add(new V(-800,0,-400)),pv=pts[i-1]||st;return gate(G,p,nx.clone().sub(pv).setY(0).normalize());});this.gi=0;this.phase=0;this.t=0;
  this.drones=[];this.tg=[];},
 tick(G,dt){this.t+=dt;const pl=G.player;
  if(this.phase===0){const g=this.gates[this.gi];if(g){g.m.color.setRGB(3,1.1+Math.sin(this.t*6)*.4,.2);const rel=pl.p.clone().sub(g.p),dn=rel.dot(g.n),lat=rel.clone().addScaledVector(g.n,-dn).length();
    if(Math.abs(dn)<pl.sp*dt*1.6+8&&lat<46){g.done=true;g.m.color.setRGB(.3,3,.8);this.gi++;G.feed(`GATE ${this.gi}/6`,'good');G.score+=120;}}
   for(let i=this.gi+1;i<this.gates.length;i++)this.gates[i].m.color.setRGB(1.2,.5,.15);
   G.setObj(`Fly the gate course · ${this.gi}/6 · next gate ${g?Math.round(g.p.distanceTo(pl.p)):0} m`);
   if(this.gi>=6){this.phase=1;const c=new V(pl.p.x+2500,1300,pl.p.z-2500);for(let i=0;i<3;i++){const p=c.clone().add(new V(i*400,i*120,-i*300));const route=[0,1,2,3].map(k=>({x:c.x+Math.cos(k*1.57+i)*1800,y:1200+i*150,z:c.z+Math.sin(k*1.57+i)*1800}));
     this.drones.push(G.spawnPlane('stiletto',1,p,new V(1,0,0),170,{role:'transport',route,loop:true,skill:0,name:'DRONE '+(i+1),livery:'grey'}));}G.banner('DRONES LAUNCHED','SHOOT DOWN THE THREE TARGET DRONES');}}
  else if(this.phase===1){const l=alive(this.drones).length;G.setObj(`Splash the target drones · ${3-l}/3`);if(!l){this.phase=2;const T=isl('TWIN SPIRES');['bunker','hangar','fuel','bunker'].forEach((k,i)=>{const p=findFlat(T.x+Math.cos(i*1.6)*500,T.z+Math.sin(i*1.6)*450,500,G.rng,3,300,.25);this.tg.push(G.addSite(k,p,{team:1}));});G.banner('RANGE HOT','DESTROY THE FOUR RANGE TARGETS');}}
  else{const l=this.tg.filter(t=>!t.dead).length;G.setObj(`Destroy the range targets · ${4-l}/4`);if(!l)return 'win';}
  return null;},clockEnd(){return 'lose';}};

// 2 — intercept: a bomber raid with fighter escort comes for the carrier; long-range radar missiles pay off here
const HIGHGUARD={id:'v2',name:'HIGH GUARD',tag:'INTERCEPT',tod:'day',plane:'lancet',lives:3,stars:[3400,4800],
 presets:{kestrel:'AIR SWEEP',lancet:'LONG REACH',warden:'CLOSE SUPPORT'},
 brief:'AWACS has a heavy raid inbound from the north: six bombers at angels ten with an escort of four fighters. If two bombers reach the carrier she is finished. Meet them far out.',obj:'Stop the raid before it reaches the carrier',
 init(G){const cv=G.carrier.p;G.startAt(cv.clone().add(new V(0,2600,-2500)),new V(0,0,-1));const from=new V(cv.x+1200,0,cv.z-15000);this.bomb=[];
  for(let f=0;f<2;f++){const lead=G.spawnPlane('bomber',1,from.clone().add(new V(-800+f*1600,3000+f*200,-f*700)),dirTo(from,cv),125,{role:'bomber',route:[{x:cv.x,y:3000,z:cv.z},{x:cv.x-6000,y:3200,z:cv.z+6000}],name:'RAIDER '+(f*3+1)});this.bomb.push(lead);
   for(const s of[-1,1])this.bomb.push(G.spawnPlane('bomber',1,lead.p.clone().add(new V(s*80,-30,100)),dirTo(from,cv),125,{role:'bomber',leader:lead,slot:new V(s*80,-30,100)}));}
  this.esc=wave(G,4,'stiletto',from.clone().add(new V(0,0,1200)),cv,3600,{skill:G.diffSkill(0),speed:240});this.hit=new Set();this.t=0;this.w2=null;G.allies(1,'kestrel');},
 tick(G,dt){this.t+=dt;const cv=G.carrier.p;for(const b of alive(this.bomb)){if(Math.hypot(b.p.x-cv.x,b.p.z-cv.z)<1600&&!this.hit.has(b)){this.hit.add(b);G.carrier.hp=Math.max(0,G.carrier.hp-50);G.feed('BOMBER OVER THE CARRIER','bad');G.townHit(cv,b);}}
  if(!this.w2&&this.t>70){this.w2=wave(G,2,'lancet',new V(cv.x-9000,0,cv.z-9000),cv,4200,{skill:G.diffSkill(0),speed:260});G.banner('SECOND FLIGHT','TWO FIGHTERS FROM THE NORTH-WEST');}
  const down=this.bomb.filter(b=>!b.alive||b.doomed).length,lead=alive(this.bomb)[0];G.setObj(`Destroy the bombers · ${down}/6 down${lead?` · ${(Math.hypot(lead.p.x-cv.x,lead.p.z-cv.z)/1000).toFixed(1)} km from the carrier`:''}`,this.hit.size?'bad':'');
  if(this.hit.size>=2)return 'lose';return down+this.hit.size>=6&&!this.hit.size?'win':down>=6?'win':null;},clockEnd(G){return 'lose';}};

// 3 — SEAD: kill the radars and SAMs on Fang Island; the SAMs reload faster while any radar is up
const IRONSPIKE={id:'v3',name:'IRON SPIKE',tag:'SEAD STRIKE',tod:'day',plane:'kestrel',lives:3,stars:[3200,4600],
 presets:{kestrel:'SEAD',lancet:'STRIKE EAGLE',warden:'TANK BUSTER'},
 brief:'Fang Island\'s air-defence net has to come down before the main strike can go in. Two search radars cue four SAM batteries and three flak guns. Kill the radars first and the SAMs go half blind. Stay fast, stay low, carry the jammer.',obj:'Destroy every radar and SAM site',
 init(G){const F=isl('FANG');const st=new V(F.x-7500,1400,F.z+6000);G.startAt(st,dirTo(st,F));const R=G.rng;this.tg=[];
  ['radar','radar','sam','sam','sam','sam','aa','aa','aa','fuel'].forEach((k,i)=>{const a=i*.63,rr=k==='radar'?300:k==='sam'?800:550;const p=findFlat(F.x+Math.cos(a)*rr,F.z+Math.sin(a)*rr,700,R,5,300,.2);const t=G.addSite(k,p,{team:1});if(k==='radar'||k==='sam')this.tg.push(t);});
  this.cap=wave(G,2,'stiletto',new V(F.x+2000,0,F.z-2000),st,2200,{skill:G.diffSkill(0),leash:{p:new V(F.x,1500,F.z),r:5000}});this.t=0;this.c2=null;G.allies(1,'kestrel');},
 tick(G,dt){this.t+=dt;if(!this.c2&&this.t>75){this.c2=wave(G,2,'kestrel',new V(G.player.p.x+5000,0,G.player.p.z-3000),G.player.p,2400,{skill:G.diffSkill(0)});G.banner('SCRAMBLE','TWO INTERCEPTORS LAUNCHED FROM FANG');}
  const r=this.tg.filter(t=>t.kind==='radar'&&!t.dead).length,s=this.tg.filter(t=>t.kind==='sam'&&!t.dead).length;G.setObj(`Kill the air defences · radars ${2-r}/2 · SAMs ${4-s}/4`);return r+s===0?'win':null;},clockEnd(){return 'lose';}};

// 4 — convoy: stop an armoured column crossing North Reach before it reaches the depot
const ROADBLOCK={id:'v4',name:'ROADBLOCK',tag:'CONVOY HUNT',tod:'morning',plane:'warden',lives:3,stars:[3000,4300],
 presets:{kestrel:'MUD MOVER',lancet:'STRIKE EAGLE',warden:'CLOSE SUPPORT'},
 brief:'An armoured column is crossing North Reach to the coastal depot: trucks, tanks, a mobile flak gun and a SAM carrier. Rockets and the gun work best. If three vehicles make it to the depot the push is on.',obj:'Destroy the convoy before it reaches the depot',
 init(G){const N=isl('NORTH REACH'),a=.2,c=Math.cos(a),s=Math.sin(a);this.path=[];for(let k=1500;k>=-1500;k-=150){const w=Math.sin(k*.004)*90;this.path.push(new V(N.x+c*k-s*w,0,N.z+s*k+c*w));}
  const st=new V(N.x+5200,1300,N.z+6200);G.startAt(st,dirTo(st,N));this.veh=[];
  ['aa','truck','tank','truck','launcher','truck','tank','truck','aa'].forEach((k,i)=>this.veh.push(G.addVehicle(k,this.path,{team:1,delay:i*5.2,speed:8})));
  this.depot=this.path[this.path.length-1];this.made=0;this.t=0;this.w=0;G.allies(1,'kestrel');},
 tick(G,dt){this.t+=dt;for(const v of this.veh)if(!v.dead&&v.arrived&&!v.counted){v.counted=true;this.made++;G.feed(v.label+' REACHED THE DEPOT','bad');v.dead=true;G.removeSite(v);}
  if(this.t>50&&this.w===0||this.t>130&&this.w===1){this.w++;wave(G,2,this.w>1?'kestrel':'stiletto',new V(G.player.p.x-5000,0,G.player.p.z-4000),G.player.p,1800,{skill:G.diffSkill(-1)});G.banner('FIGHTERS','COVER FOR THE CONVOY');}
  const left=this.veh.filter(v=>!v.dead).length,killed=this.veh.length-left-this.made;G.setObj(`Destroy the convoy · ${killed}/${this.veh.length} destroyed · ${this.made} reached the depot`,this.made?'bad':'');
  if(this.made>=3)return 'lose';return left===0?'win':null;},clockEnd(){return 'lose';}};

// 5 — anti-ship: a surface action group is steaming for the carrier
const TIDETURN={id:'v5',name:'TIDE TURN',tag:'ANTI-SHIP',tod:'sunset',plane:'kestrel',lives:3,stars:[3400,4800],
 presets:{kestrel:'ANTI-SHIP',lancet:'STRIKE EAGLE',warden:'ANTI-SHIP'},
 brief:'Three destroyers and two patrol boats are closing on the carrier at flank speed. Their guns out-range ours. Sink the destroyers before any of them gets within gun range of the carrier: sea-skimmers from long range, or guided bombs if you are brave.',obj:'Sink the three destroyers',
 init(G){const cv=G.carrier.p;const from=new V(cv.x+10500,0,cv.z-6500),d=dirTo(from,cv),side=new V(-d.z,0,d.x);G.startAt(cv.clone().add(new V(1500,1500,-1500)),d.clone().negate());this.dd=[];
  for(let i=0;i<3;i++)this.dd.push(G.addShip(from.clone().addScaledVector(side,(i-1)*700).addScaledVector(d,-Math.abs(i-1)*500),d,9,{team:1}));
  for(const sd of[-1,1]){const b=G.addShip(from.clone().addScaledVector(side,sd*1400).addScaledVector(d,700),d,11,{team:1,kind:'patrol'});b.label='PATROL BOAT';}
  this.t=0;this.w=0;G.allies(1,'kestrel');},
 tick(G,dt){this.t+=dt;const cv=G.carrier.p;for(const s of G.sites)if(s.ship&&!s.dead&&s.team===1){const w=dirTo(s.p,cv);s.dir.lerp(w,Math.min(1,dt*.05)).normalize();}
  if(this.t>40&&this.w===0||this.t>120&&this.w===1){this.w++;const lead=this.dd.find(d=>!d.dead)||this.dd[0];wave(G,2,this.w>1?'lancet':'stiletto',lead.p.clone().add(new V(1500,0,-1500)),G.player.p,2000,{skill:G.diffSkill(0),leash:{p:lead.p,r:6000}});G.banner('AIR COVER','FIGHTERS OVER THE SURFACE GROUP');}
  const left=this.dd.filter(d=>!d.dead),close=left.reduce((m,d)=>Math.min(m,Math.hypot(d.p.x-cv.x,d.p.z-cv.z)),1e9);
  G.setObj(`Sink the destroyers · ${3-left.length}/3${left.length?` · nearest ${(close/1000).toFixed(1)} km from the carrier`:''}`,close<5000?'bad':'');
  if(close<2600){G.feed('DESTROYER IN GUN RANGE OF THE CARRIER','bad');return 'lose';}return left.length?null:'win';},clockEnd(){return 'lose';}};

// 6 — escort: three transports to Port Haven through waves of interceptors
const SHEPHERD={id:'v6',name:'SHEPHERD',tag:'ESCORT',tod:'morning',plane:'lancet',lives:3,stars:[2800,4000],
 presets:{kestrel:'AIR SWEEP',lancet:'AIR SUPERIORITY',warden:'CLOSE SUPPORT'},
 brief:'Three transports with the relief convoy are inbound to Port Haven and the enemy knows it. Interceptors will come in waves. At least two transports must land.',obj:'Escort the transports',
 init(G){const st=new V(8200,1600,-4800);G.startAt(st.clone().add(new V(-300,350,700)),dirTo(st,PORT));const d=dirTo(st,PORT);const route=[{x:PORT.x+300,y:900,z:PORT.z-600},{x:PORT.x-2600,y:500,z:PORT.z+1800}];
  const lead=G.spawnPlane('transport',0,st,d,118,{role:'transport',route,name:'HEAVY 1',livery:'grey'});this.tr=[lead];
  for(const s of[-1,1])this.tr.push(G.spawnPlane('transport',0,st.clone().add(new V(s*90,-25,120)),d,118,{role:'transport',leader:lead,slot:new V(s*90,-25,120),name:'HEAVY '+(this.tr.length+1),livery:'grey'}));
  this.arr=new Set();this.t=0;this.w=0;this.next=10;G.allies(1,'kestrel');},
 tick(G,dt){this.t+=dt;if(this.t>this.next&&this.w<5){this.w++;this.next=this.t+32;const lead=alive(this.tr)[0]||this.tr[0];const a=rnd(6.28),from=new V(lead.p.x+Math.cos(a)*6500,0,lead.p.z+Math.sin(a)*6500);
   const tr=this.tr;wave(G,this.w>2?3:2,['stiletto','kestrel','anvil','lancet','stiletto'][this.w-1],from,lead.p,1800,{skill:G.diffSkill(this.w>3?0:-1),pref:o=>tr.includes(o)?900:0});G.banner('BANDITS',`WAVE ${this.w} ON THE TRANSPORTS`);}
  for(const t of alive(this.tr))if(Math.hypot(t.p.x-PORT.x,t.p.z-PORT.z)<900&&!this.arr.has(t)){this.arr.add(t);G.feed(t.name+' IS DOWN SAFE','good');t.safe=true;}
  const lost=this.tr.filter(t=>!t.alive||t.doomed).length;G.setObj(`Escort the transports · ${this.arr.size} safe · ${lost} lost · ${(Math.hypot(this.tr[0].p.x-PORT.x,this.tr[0].p.z-PORT.z)/1000).toFixed(1)} km to go`,lost?'bad':'');
  if(lost>=2)return 'lose';if(this.arr.size>=2&&this.arr.size+lost>=3)return 'win';return null;},clockEnd(){return 'lose';}};

// 7 — low-level strike: bunkers in Ember Peak's crater; climb above the radar floor and the whole valley wakes up
const NEEDLE={id:'v7',name:'NEEDLE',tag:'LOW-LEVEL STRIKE',tod:'dusk',plane:'kestrel',lives:2,stars:[3200,4600],
 presets:{kestrel:'PRECISION STRIKE',lancet:'STRIKE EAGLE',warden:'TANK BUSTER'},
 brief:'Three command bunkers sit under the flanks of Ember Peak, watched by two radars on the ridges. Come in under 300 metres and they will not see you. Climb above it inside the radar ring and every SAM in the valley wakes up and fighters scramble.',obj:'Destroy the three bunkers',
 init(G){const E=isl('EMBER PEAK');this.c=new V(E.x,0,E.z);const R=G.rng;const st=new V(E.x+8500,700,E.z+3500);G.startAt(st,dirTo(st,E));this.tg=[];this.rad=[];this.sams=[];
  for(let i=0;i<3;i++){const p=findFlat(E.x+Math.cos(i*2.1+.4)*1700,E.z+Math.sin(i*2.1+.4)*1500,600,R,10,700,.25);this.tg.push(G.addSite('bunker',p,{team:1}));}
  for(let i=0;i<2;i++){const p=findFlat(E.x+Math.cos(i*3.1+1)*1000,E.z+Math.sin(i*3.1+1)*1000,500,R,200,1300,.35);this.rad.push(G.addSite('radar',p,{team:1}));}
  for(let i=0;i<3;i++){const p=findFlat(E.x+Math.cos(i*2.1+1.4)*1900,E.z+Math.sin(i*2.1+1.4)*1800,700,R,5,600,.25);const s=G.addSite('sam',p,{team:1});s.cd=999;this.sams.push(s);}
  ['aa','aa'].forEach((k,i)=>{const p=findFlat(E.x+Math.cos(i*3+2)*1300,E.z+Math.sin(i*3+2)*1300,600,R,10,700,.3);G.addSite(k,p,{team:1});});
  this.det=false;this.detT=0;this.t=0;this.low=0;},
 tick(G,dt){this.t+=dt;const pl=G.player,radarUp=this.rad.some(r=>!r.dead);const agl=pl.p.y-Math.max(0,height(pl.p.x,pl.p.z)),d=Math.hypot(pl.p.x-this.c.x,pl.p.z-this.c.z);
  if(pl.alive&&d<7000){if(agl<300)this.low+=dt;else if(radarUp&&!this.det){this.det=true;for(const s of this.sams)s.cd=2+rnd(3);G.banner('DETECTED','SAMS ONLINE · FIGHTERS SCRAMBLING');wave(G,2,'lancet',new V(this.c.x-6000,0,this.c.z-3000),pl.p,1500,{skill:G.diffSkill(0)});}}
  if(this.det&&!radarUp)for(const s of this.sams)if(!s.dead&&s.cd<8)s.cd=8+rnd(6);
  const left=this.tg.filter(t=>!t.dead).length;G.setObj(`Destroy the bunkers · ${3-left}/3 · ${this.det?'DETECTED':agl<300?'under the radar':'climb warning: stay below 300 m'}`,this.det?'bad':'');
  if(!left){G.score+=Math.round(this.low*6);return 'win';}return null;},clockEnd(){return 'lose';}};

// 8 — ace duel at dusk: SPECTRE in a LANCET, then two wingmen join
const LASTLIGHT={id:'v8',name:'LAST LIGHT',tag:'ACE DUEL',tod:'dusk',plane:'lancet',lives:1,stars:[2400,3400],
 presets:{kestrel:'AIR SWEEP',lancet:'DOGFIGHT',warden:'CLOSE SUPPORT'},
 brief:'Their best pilot, call-sign SPECTRE, flies a captured LANCET and has asked for you by name. One airframe, no wingmen. When SPECTRE falls the two pilots he trained will come for you.',obj:'Shoot down SPECTRE and his wingmen',
 init(G){const E=isl('WESTWATCH');const c=new V(E.x+2500,0,E.z);G.startAt(c.clone().add(new V(3000,2200,2500)),dirTo(new V(3000,0,2500),new V(0,0,0)));
  this.ace=G.spawnPlane('lancet',1,c.clone().add(new V(-3000,2400,-2500)),dirTo(new V(-3000,0,-2500),new V(0,0,0)),250,{skill:2,name:'SPECTRE',livery:'ace',hpMul:1.6,ace:true});this.ace.flares+=30;this.c=c;this.w=null;},
 tick(G){if(!this.w&&(!this.ace.alive||this.ace.doomed)){this.w=[0,1].map(i=>G.spawnPlane('kestrel',1,this.c.clone().add(new V(-4000+i*600,2600,3000)),new V(1,0,-.3),250,{skill:2,name:['WRAITH','SHADE'][i],livery:'ace',hpMul:1.25,ace:true}));G.banner('WINGMEN','WRAITH AND SHADE ARE ENGAGING');}
  const all=[this.ace].concat(this.w||[]),left=all.filter(p=>p.alive&&!p.doomed).length+(this.w?0:2);G.setObj(`Shoot down the aces · ${3-left}/3`);return left===0?'win':null;},clockEnd(){return 'lose';}};

export const MISSIONS=[RANGEDAY,HIGHGUARD,IRONSPIKE,ROADBLOCK,TIDETURN,SHEPHERD,NEEDLE,LASTLIGHT];

// free-for-all dogfight
export const DOGFIGHT={id:'ffa',name:'FREE-FOR-ALL',tag:'FREE-FOR-ALL',tod:'day',lives:0,stars:[800,1600],ffa:true,
 brief:'Every pilot for themselves over the archipelago. Most kills when the clock runs out wins.',obj:'Most kills wins',
 init(G){const c=new V(1200,0,600),n=G.opts.cpus;const types=['kestrel','lancet','stiletto','anvil'];G.startAt(ring(c,2600,0,n+1,1600),dirTo(ring(c,2600,0,n+1,0),c));
  for(let i=0;i<n;i++){const p=ring(c,2600,i+1,n+1,1400+rnd(800));G.spawnPlane(types[(i+(G.rng()*4|0))%4],-1,p,dirTo(p,c),230,{skill:G.opts.diff,ffa:i});}},
 tick(G){const me=G.player,b=G.board();const lead=b[0];G.setObj(`Most kills wins · you ${me.kills} · leader ${lead.name} ${lead.kills}`);return null;},
 clockEnd(G){const b=G.board();return b[0].human?'win':'lose';}};
