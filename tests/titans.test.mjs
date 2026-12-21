// HARDFALL data check: the Blender frame kit (js/chars3d/mechs.js) has three chassis with complete rigs and
// well-formed packed parts, every map builds, has spawns/ziplines/batteries/destructibles in bounds, and the
// chassis table matches the kit.
//   node tests/titans.test.mjs
import {MECHS} from '../js/chars3d/mechs.js';
import {MAPS,buildMap} from '../titans/maps.js';
import {CHASSIS} from '../titans/weapons.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const b64len=s=>Buffer.from(s,'base64').length;
const ids=Object.keys(MECHS.chassis);
if(ids.join()!=='vesper,bulwark,monolith')fail('chassis ids '+ids);
for(const id of ids){const {rig,parts}=MECHS.chassis[id];
 for(const k of['hipY','hipX','thigh','shin','ankle','waist','eye','shoulder','upper','hatch','muzzle','pistons'])if(rig[k]==null)fail(id+' rig.'+k);
 // standing legs must reach the ground but not be locked straight
 const reach=rig.thigh+rig.shin,drop=rig.hipY-rig.ankle;if(!(drop<reach&&drop>reach*.85))fail(id+' leg reach '+drop.toFixed(2)+'/'+reach.toFixed(2));
 for(const k of['pelvis','thigh','shin','foot','torso','hatch','shoulder','upper','gun','pod'])if(!parts[k])fail(id+' missing part '+k);
 for(const [k,d] of Object.entries(parts)){const nv=b64len(d.p)/6;
  if(!(nv>0)||nv!==Math.floor(nv))fail(id+'.'+k+' positions');
  if(b64len(d.N)!==nv*3)fail(id+'.'+k+' normals');if(b64len(d.a)!==nv)fail(id+'.'+k+' ao');if(d.c&&b64len(d.c)!==nv)fail(id+'.'+k+' paint');
  const idx=new Uint16Array(Uint8Array.from(Buffer.from(d.i,'base64')).buffer);if(idx.length%3||idx.some(i=>i>=nv))fail(id+'.'+k+' indices');}}
for(const id of ids){const C=CHASSIS[id];if(!C)fail('no CHASSIS.'+id);else if(!(C.hp>0&&C.sh>0&&C.walk>0&&C.core&&C.core.dur>0&&C.dash))fail(id+' chassis stats');}
if(!(CHASSIS.vesper.hp<CHASSIS.bulwark.hp&&CHASSIS.bulwark.hp<CHASSIS.monolith.hp))fail('hull should grow light→heavy');
if(!(CHASSIS.vesper.walk>CHASSIS.monolith.walk))fail('light frame should be faster');
const inB=(b,x,z)=>x>=b[0]&&x<=b[1]&&z>=b[2]&&z<=b[3];
for(const def of MAPS){const D=buildMap(def);const b=def.bounds;
 if(D.spawns.length<8||!D.spawns.some(s=>s.team===0)||!D.spawns.some(s=>s.team===1))fail(def.id+' spawns');
 for(const s of D.spawns)if(!inB(b,s.p.x,s.p.z))fail(def.id+' spawn out of bounds');
 if(!D.zips.length)fail(def.id+' has no ziplines');
 for(const z of D.zips)if(!(z.a.distanceTo(z.b)>8&&inB(b,z.a.x,z.a.z)&&inB(b,z.b.x,z.b.z)))fail(def.id+' bad zipline');
 if(!D.batt.length)fail(def.id+' has no batteries');
 if(!D.destr.length)fail(def.id+' has no destructible props');}
if(!MAPS.some(m=>m.id==='foundry'))fail('foundry map missing');
console.log(fails?fails+' failures':`titans ok (${ids.length} frames, ${MAPS.length} maps)`);process.exit(fails?1:0);
