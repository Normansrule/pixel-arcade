// RUNLINE data + physics check: the Blender runner kit (js/chars3d/runners.js) has every body with all eleven
// well-formed packed parts, the sixteen courses in four districts are well-formed (start, checkpoints, finish, medal
// ladder, known route tags, swing bars and zip-lines in Golden Hour), and the runner controller really catches a swing
// bar and launches across a gap, and rides a zip-line down to the next roof.
//   node tests/runline.test.mjs
import {RUNNERKIT,RUNNER_META} from '../js/chars3d/runners.js';
import {LEVELS,DISTRICTS,PACE} from '../parkour/levels.js';
import {Runner,World,Box,MV} from '../parkour/physics.js';
import * as THREE from '../vendor/three.module.min.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const b64len=s=>Buffer.from(s,'base64').length;
/* ---- kit ---- */
const BODIES=['mira','kes','vanta','zero','warden','riot'],PARTS=['Hips','Spine','Chest','Neck','Head','ArmU','ArmF','Hand','Thigh','Shin','Foot'];
for(const id of BODIES){if(!RUNNER_META[id])fail('meta '+id);
 for(const p of PARTS){const d=RUNNERKIT[id+p];if(!d){fail('missing '+id+p);continue;}const nv=d.n;
  if(b64len(d.p)!==nv*6)fail(id+p+' positions');if(b64len(d.N)!==nv*3)fail(id+p+' normals');if(b64len(d.a)!==nv)fail(id+p+' ao');if(b64len(d.s)!==nv)fail(id+p+' slots');
  const idx=new Uint16Array(Uint8Array.from(Buffer.from(d.i,'base64')).buffer);if(idx.length%3||idx.some(i=>i>=nv))fail(id+p+' indices');
  const sl=Buffer.from(d.s,'base64');if(sl.some(v=>v>8))fail(id+p+' palette slot out of range');}}
const R=RUNNER_META._rest;for(const k of['root','spine','chest','neck','head','shL','elL','haL','hipL','knL','ftL'])if(!R||!R[k])fail('rest '+k);
if(R&&!(R.head[1]>R.neck[1]&&R.neck[1]>R.chest[1]&&R.knL[1]<R.hipL[1]&&R.ftL[1]<R.knL[1]))fail('skeleton order');
/* ---- courses ---- */
if(LEVELS.length!==16)fail('expected 16 courses, got '+LEVELS.length);if(DISTRICTS.length!==4)fail('expected 4 districts');
const ids=new Set();
for(const L of LEVELS){if(ids.has(L.id))fail('dup id '+L.id);ids.add(L.id);
 if(!L.start||!L.finish)fail(L.id+' start/finish');if(!L.cps.length)fail(L.id+' no checkpoints');
 if(!(L.plat<L.gold&&L.gold<L.silver&&L.silver<L.bronze&&L.bronze<L.par))fail(L.id+' medal ladder');
 for(const r of L.route)if(!(r.tag in PACE))fail(L.id+' unknown route tag '+r.tag);
 if(L.route.length<8)fail(L.id+' short route');if(!(L.killY<Math.min(...L.route.map(r=>r.p[1]))))fail(L.id+' kill height');}
for(let d=0;d<4;d++)if(LEVELS.filter(L=>L.district===d).length!==4)fail('district '+d+' should hold 4 courses');
const gold=LEVELS.filter(L=>L.district===3);
if(!gold.every(L=>L.bars.length&&L.zips.length))fail('every Golden Hour course needs swing bars and a zip-line');
for(const L of LEVELS){for(const z of L.zips){if(!(z.a[1]>z.b[1]))fail(L.id+' zip-line must run downhill');}
 for(const b of L.bars){if(Math.abs(b.a[1]-b.b[1])>1e-6)fail(L.id+' bar not level');}}
/* ---- physics: swing bar + zip-line ---- */
const V=THREE.Vector3;
// run forward, jump at jumpZ; returns where the runner first touched ground after hanging on the bar / cable
function sim(build,jumpZ,steps,watch){const W=new World();build(W);const P=new Runner();P.reset(new V(0,0,3),0);const seen=new Set();let jumped=false,land=null;
 const ev=()=>{};for(let i=0;i<steps&&!land;i++){const I={f:1,s:0,jump:false,jumpE:false,slide:false,slideE:false,dashE:false,grapE:false,sprint:true};
  if(!jumped&&P.pos.z<jumpZ&&P.ground){I.jumpE=true;jumped=true;}P.step(1/120,I,W,ev);seen.add(P.state);watch&&watch(P,i);if(P.ground&&(seen.has('swing')||seen.has('zip')))land=P.pos.clone();}
 return {P:{pos:land||P.pos,ground:!!land},seen};}
const floor=(W,z0,z1,y=0)=>W.add(new Box([0,y-20,(z0+z1)/2],[10,40,Math.abs(z1-z0)]));
{// a bar 3.2 m past the edge, 2.9 m up; the far roof starts 10 m on
 let rel=null;const {P,seen}=sim(W=>{floor(W,5,-5);floor(W,-15,-40);const a=new V(-2.4,2.9,-8.2),b=new V(2.4,2.9,-8.2);W.bars.push({a,b,d:b.clone().sub(a).normalize(),len:4.8,cd:0});},-4.3,900,
  (P)=>{if(!rel&&P.state==='air'&&P.swing===null&&P.lastBar)rel={vy:P.vel.y,vz:P.vel.z};});
 if(!seen.has('swing'))fail('runner never caught the swing bar');
 if(!rel||!(rel.vy>3&&rel.vz<-MV.barOut*.9))fail('swing release should launch forward and up '+JSON.stringify(rel));
 if(!(P.ground&&P.pos.z<-15&&P.pos.y>-.5))fail('runner should land on the far roof after the swing, at '+P.pos.toArray().map(v=>v.toFixed(1)));}
{// a zip-line from above the edge down 8 m to a lower roof
 const {P,seen}=sim(W=>{floor(W,5,-5);floor(W,-30,-50,-8);const a=new V(0,3.4,-3),b=new V(0,-5.1,-32);const d=b.clone().sub(a);const len=d.length();W.zips.push({a,b,d:d.normalize(),len,cd:0});},-4.3,1200);
 if(!seen.has('zip'))fail('runner never caught the zip-line');
 if(!(P.ground&&P.pos.z<-30&&Math.abs(P.pos.y+8)<.6))fail('runner should ride the zip down to the lower roof, at '+P.pos.toArray().map(v=>v.toFixed(1)));}
console.log(fails?fails+' failures':`runline ok (${BODIES.length} bodies, ${LEVELS.length} courses, swing + zip physics)`);process.exit(fails?1:0);
