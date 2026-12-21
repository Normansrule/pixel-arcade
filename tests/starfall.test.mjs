// STARFALL VANGUARD data check: the Blender kit (js/chars3d/vanguard.js) has every character with a complete rig and
// well-formed packed parts plus the three vehicles; every mission builds with a start, squad spawns, supplies (ammo and
// healing) in bounds, groups whose unit kinds exist, and a script that ends in a completion step; the new mission types
// (vehicle section with skiffs, defend-the-lift hold, the three-phase boss and the escape) are present.
//   node tests/starfall.test.mjs
import {VANGUARD} from '../js/chars3d/vanguard.js';
import {MISSIONS,buildMission} from '../campaign/missions.js';
import {KIND,DIFF} from '../campaign/ai.js';
import {WPN,NADE,NADES,NADE_MAX} from '../campaign/weapons.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const b64len=s=>Buffer.from(s,'base64').length;
const checkPart=(id,d)=>{const nv=b64len(d.p)/6;if(!(nv>0)||nv!==Math.floor(nv)||nv!==d.n)fail(id+' positions');
 if(b64len(d.N)!==nv*3)fail(id+' normals');if(b64len(d.a)!==nv)fail(id+' ao');if(!d.c||b64len(d.c)!==nv)fail(id+' paint');
 const idx=new Uint16Array(Uint8Array.from(Buffer.from(d.i,'base64')).buffer);if(!idx.length||idx.length%3||idx.some(i=>i>=nv))fail(id+' indices');
 const paint=Buffer.from(d.c,'base64');if(paint.some(c=>c>5))fail(id+' paint channel out of range');
 const ao=Buffer.from(d.a,'base64');if(ao.every(v=>v===ao[0]))fail(id+' ao looks unbaked');};
const CH=['vanguard','marine','skitter','warden','ravager','vigil','overseer'],PARTS=['pelvis','chest','head','uarm','farm','thigh','shin','foot'];
for(const id of CH){const c=VANGUARD.chars[id];if(!c){fail('missing character '+id);continue;}const R=c.rig;
 for(const k of['hipY','hipX','thigh','shin','spine','chest','neck','sh','ua','fa'])if(R[k]==null)fail(id+' rig.'+k);
 const drop=R.hipY+R.hipD,reach=R.thigh+R.shin;if(!(drop>reach&&drop<reach*1.2))fail(id+' legs should reach the ground '+drop+'/'+reach);
 const src=R.limbs?VANGUARD.chars[R.limbs].parts:c.parts;
 for(const k of PARTS){const d=c.parts[k]||src[k];if(!d)fail(id+' missing part '+k);else checkPart(id+'.'+k,d);}}
for(const [v,ks] of Object.entries({buggy:['chassis','wheel','post','cradle','barrels'],tank:['hull','turret','cannon'],skiff:['hull','cannon']}))
 for(const k of ks){const d=VANGUARD.vehicles[v]?.[k];if(!d)fail(v+' missing '+k);else checkPart(v+'.'+k,d);}
for(const k of['blade','rod'])if(!VANGUARD.props[k])fail('missing prop '+k);else checkPart('prop.'+k,VANGUARD.props[k]);
// enemy roster
for(const k of['skitter','warden','wardenR','blade','ravager','vigil','overseer','turret'])if(!KIND[k])fail('KIND.'+k);
if(!(KIND.vigil.guard>0))fail('vigils need a hand shield');if(KIND.blade.w)fail('blademasters fight with the arc blade only');
if(!KIND.overseer.boss)fail('overseer is the boss');if(DIFF.length!==4)fail('four difficulties');
for(let i=1;i<DIFF.length;i++)if(!(DIFF[i].dmg>DIFF[i-1].dmg&&DIFF[i].hp>=DIFF[i-1].hp))fail('difficulty should ramp at '+i);
if(NADES.join()!=='frag,stick,arc')fail('grenade types '+NADES);for(const n of NADES)if(!NADE[n]||!(NADE_MAX[n]>0))fail('grenade '+n);
if(!WPN.plasma||!WPN.plasma.energy)fail('skiff plasma weapon');
// missions
if(MISSIONS.length!==3)fail('three missions');
const inB=(b,x,z)=>x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3];
for(const def of MISSIONS){const D=buildMission(def),b=def.bounds;
 if(!(def.time>=300))fail(def.id+' time limit');
 if(!D.start||!inB(b,D.start.x,D.start.z))fail(def.id+' start');if(D.squad.length<4)fail(def.id+' squad spawns');
 const kinds=new Set(D.supplies.map(s=>s[3]));if(D.supplies.length<6||!kinds.has('ammo')||!(kinds.has('med')||kinds.has('bandage')))fail(def.id+' supplies '+D.supplies.length);
 for(const s of D.supplies)if(!inB(b,s[0],s[2])||!Number.isFinite(s[1]))fail(def.id+' supply out of bounds '+s);
 for(const g of Object.values(D.groups)){if(!inB(b,g.x,g.z))fail(def.id+' group out of bounds '+g.id);for(const [k] of g.units)if(!KIND[k])fail(def.id+' unknown unit '+k);}
 const last=def.steps.at(-1);if(!last.done)fail(def.id+' should end in a completion step');
 if(def.steps.length<5)fail(def.id+' needs at least five story beats');
 const src=def.steps.map(s=>String(s.enter)+String(s.tick)).join();
 for(const m of src.match(/M\.(?:spawn|lander|rift|skiff)\('(\w+)'\)/g)||[]){const id=m.match(/'(\w+)'/)[1];if(!D.groups[id])fail(def.id+' script uses missing group '+id);}}
const all=MISSIONS.map(m=>m.steps.map(s=>String(s.enter)+String(s.tick)).join()).join();
for(const [what,re] of [['vehicle combat (skiffs)',/M\.skiff\(/],['vehicle section',/inVehicle\('buggy'\)/],['defend hold',/DEFEND THE LIFT/],['boss phases',/bossPhase\(2\)/],['escape',/STATION OVERLOAD/],['uplink hold',/HOLD THE RELAY/]])
 if(!re.test(all+MISSIONS.map(m=>m.steps.map(s=>s.obj).join()).join()))fail('missing mission type: '+what);
console.log(fails?fails+' failures':`starfall ok (${CH.length} characters, 3 vehicles, ${MISSIONS.length} missions)`);process.exit(fails?1:0);
