// WILD QUEST cast check: every sculpted part the game hangs on a rig exists in the Blender kit, decodes to finite
// geometry, uses only palette slots the palettes define, and sits on its joint (feet on the ground, limbs hanging down).
//   node tests/quest.test.mjs
import {QUEST_KIT} from '../js/chars3d/quest.js';
import {PAL,partGeo} from '../quest/cast.js';
import {readFileSync} from 'node:fs';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const src=readFileSync(new URL('../quest/cast.js',import.meta.url),'utf8');
const used=[...src.matchAll(/(?:put|partGeo)\([^,]*?,?\s*['"]([a-zA-Z]+)['"]/g)].map(m=>m[1]).concat(['wTraveler','wBroad','wRune','wSpear','wClub','wShield']);
for(const n of new Set(used))if(!QUEST_KIT[n])fail('missing part '+n);
const raw=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
for(const[n,k]of Object.entries(QUEST_KIT)){const s=raw(k.s);const mx=Math.max(...s);if(mx>12)fail(n+' uses slot '+mx);
 if(raw(k.i).length/2%3)fail(n+' index count not a multiple of 3');
 const pal=n.startsWith('hero')?PAL.hero:n.startsWith('brute')?PAL.brute:n.startsWith('slime')?PAL.slime:n.startsWith('sent')?PAL.sentinel:PAL[n]||PAL.wTraveler;
 const g=partGeo(n,pal);const p=g.attributes.position.array;for(let i=0;i<p.length;i++)if(!Number.isFinite(p[i])){fail(n+' non-finite position');break;}
 const c=g.attributes.color.array;for(let i=0;i<c.length;i++)if(!(c[i]>=0&&c[i]<3)){fail(n+' bad colour');break;}}
for(const[id,p]of Object.entries(PAL))if(p.slots.length!==13)fail('palette '+id+' has '+p.slots.length+' slots');
// joints: feet soles a few centimetres below the ankle, limbs hang down from their pivot, weapons point along +z
const lo=n=>QUEST_KIT[n].lo,hi=n=>QUEST_KIT[n].hi;
if(Math.abs(lo('heroFoot')[1]+.04)>.015)fail('hero sole at '+lo('heroFoot')[1]);
for(const n of['heroArmU','heroArmF','heroThigh','heroShin','bruteArmU','bruteArmF','bruteThigh','bruteShin','sentArmF'])if(!(lo(n)[1]<-.2&&hi(n)[1]<.2))fail(n+' does not hang from its joint');
for(const n of['wTraveler','wBroad','wRune','wSpear','wClub'])if(!(hi(n)[2]>.75&&lo(n)[2]>-.7))fail(n+' not along +z');
if(!(lo('slimeBody')[1]>=-.001))fail('slime dips below the ground');
console.log(fails?`${fails} failure(s)`:'quest cast ok ('+Object.keys(QUEST_KIT).length+' parts)');process.exit(fails?1:0);
