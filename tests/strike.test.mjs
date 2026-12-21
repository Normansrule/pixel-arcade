// STRIKE ZONE checks: the Blender block fighters decode cleanly (six characters, every rigid part, nine weapons, normalised
// clip quaternions), classes and killstreaks are sane, and every map builds a level with team spawns, supplies, the
// power weapon and a nav graph. Hit volumes: a level shot at the head height of a block fighter is a headshot.
//   node tests/strike.test.mjs
import {BLOCKERS as BK} from '../js/chars3d/blockers.js';
import {CLASSES,STREAKS,WPN,LADDER} from '../strike/weapons.js';
import {MAPS} from '../strike/maps.js';
import {Level} from '../strike/level.js';
import {hitActor,HEAD_Y,CHARS} from '../strike/actors.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const buf=s=>Buffer.from(s,'base64');
// fighters
if(BK.chars.length!==6)fail('six fighters expected, got '+BK.chars.length);
if(new Set(BK.chars.map(c=>c.name)).size!==6)fail('fighter names should be unique');
for(const c of BK.chars){for(const p of Object.keys(BK.parts))if(!c.parts[p])fail(c.id+' missing part '+p);
 for(const s of BK.slots)if(!/^#[0-9a-f]{6}$/.test(c.pal[s]||''))fail(c.id+' palette slot '+s);
 for(const[k,pk]of Object.entries(c.parts)){const ib=Uint8Array.from(buf(pk.i)),I=new Uint16Array(ib.buffer);
  if(buf(pk.p).length!==pk.n*6||buf(pk.N).length!==pk.n*3||buf(pk.s).length!==pk.n||buf(pk.a).length!==pk.n)fail(c.id+'/'+k+' attribute sizes');
  if(I.length%3||Math.max(...I)>=pk.n)fail(c.id+'/'+k+' index range');
  if(Math.max(...buf(pk.s))>=BK.slots.length)fail(c.id+'/'+k+' slot index');}}
for(const g of['rifle','smg','shotgun','sniper','lmg','pistol','revolver','rl','knife'])if(!BK.guns[g])fail('weapon mesh '+g);
for(const n of['idle','run','crouch','slide','air','dieB','dieF']){const c=BK.clips[n];if(!c){fail('clip '+n);continue;}
 for(const[j,q]of Object.entries(c.q)){if(q.length!==c.n*4)fail(n+'/'+j+' frame count');for(let i=0;i<q.length;i+=4){const l=Math.hypot(q[i],q[i+1],q[i+2],q[i+3]);if(Math.abs(l-1)>.01){fail(n+'/'+j+' quaternion not unit');break;}}}}
if(!BK.clips.run.loop||BK.clips.dieB.loop)fail('run loops, deaths do not');
if(CHARS.length!==6||CHARS.some(c=>c.vm.length!==2))fail('CHARS table');
// classes + streaks
if(!CLASSES.find(c=>c.p==='rl'))fail('a rocket class');for(const k of['smg','shotgun','sniper'])if(!CLASSES.find(c=>c.p===k))fail('class with '+k);
for(const c of CLASSES)if(!WPN[c.p]||!WPN[c.s])fail('class weapons '+c.id);
if(STREAKS.some((s,i)=>i&&s.n<=STREAKS[i-1].n))fail('streaks ascend');if(LADDER[LADDER.length-1]!=='knife')fail('gun game ends on the knife');
// maps
for(const def of MAPS){const L=new Level(def);
 for(const t of[0,1])if(L.spawns.filter(s=>s.team===t).length<6)fail(def.id+' team '+t+' spawns');
 for(const k of['hp','ammo','rl'])if(!L.pickups.some(p=>p.k===k))fail(def.id+' pickup '+k);
 if(!(L.reachList&&L.reachList.length>50))fail(def.id+' nav graph');
 for(const s of L.spawns){const g=L.groundAt(s.x,s.z,s.y+.3,.3);if(Math.abs(g-s.y)>.6)fail(def.id+' spawn off the ground '+[s.x,s.y,s.z]);}}
// hit volumes
{const a={pos:{x:0,y:0,z:0},crouchV:0,slideV:0};const h=hitActor(a,-5,HEAD_Y,0,1,0,0,20);if(!h||h.part!=='head')fail('head shot at head height');
 const b=hitActor(a,-5,1.1,0,1,0,0,20);if(!b||b.part!=='body')fail('body shot');const m=hitActor(a,-5,2.4,0,1,0,0,20);if(m)fail('shot over the head should miss');}
console.log(fails?fails+' failure(s)':'strike: all checks passed');process.exit(fails?1:0);
