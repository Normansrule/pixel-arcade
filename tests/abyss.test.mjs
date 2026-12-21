// ABYSS DIVER data check: every Blender sea-creature part decodes to sane geometry (finite positions, unit-ish normals,
// indices in range, every side part present), every lifeform the game spawns has a field-guide entry, and every recipe
// costs real items.
//   node tests/abyss.test.mjs
import {SEA} from '../js/chars3d/sea.js';
import {SPECIES,ITEMS,RECIPES} from '../abyss/data.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const raw=b=>Uint8Array.from(Buffer.from(b,'base64'));
const PARTS=['sharkBody','sharkHead','sharkJaw','sharkTail','sharkFluke','sharkFin','mantaBody','mantaWing','mantaTail','turtleShell','turtleHead','turtleFlipper','turtleRear',
 'octoMantle','octoArmA','octoArmB','octoArmC','anglerBody','anglerJaw','anglerLure','anglerTail'];
for(const name of PARTS){const d=SEA[name];if(!d){fail('missing part '+name);continue;}
 const q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),M=raw(d.m),I=new Uint16Array(raw(d.i).buffer);
 if(q.length!==d.n*3||N.length!==d.n*3||A.length!==d.n||M.length!==d.n)fail(name+' attribute lengths');
 if(I.length%3||I.length<30)fail(name+' index count '+I.length);
 for(const i of I)if(i>=d.n){fail(name+' index out of range');break;}
 for(let k=0;k<3;k++)if(!(d.hi[k]>d.lo[k])||!isFinite(d.lo[k])||!isFinite(d.hi[k]))fail(name+' bounds');
 let bad=0;for(let i=0;i<d.n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])/127;if(l<.5||l>1.2)bad++;}if(bad>d.n*.02)fail(name+' normals '+bad);
 const size=Math.max(...[0,1,2].map(k=>d.hi[k]-d.lo[k]));if(size<.1||size>5)fail(name+' size '+size);}
for(const k of['scythefin','driftwing','inkweaver','lanternjaw','shellback','veilray','razorjaw','jelly','crab','maw'])if(!SPECIES[k])fail('species '+k);
for(const r of RECIPES)for(const k of Object.keys(r.cost))if(!ITEMS[k])fail('recipe '+r.id+' costs unknown '+k);
for(const id of['lens','aircan'])if(!RECIPES.find(r=>r.id===id))fail('recipe '+id);
console.log(fails?fails+' failures':'abyss data ok ('+PARTS.length+' creature parts, '+Object.keys(SPECIES).length+' species)');process.exit(fails?1:0);
