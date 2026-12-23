// KINDLEWILD data and island check: every Kindling has a Blender rig, an element, a work skill with a station and a
// biome it roams; spawn tables, recipes, buildings and goals only name things that exist; type matchups are sane;
// level scaling grows; and the island itself has every biome, a meadow start on dry land and a crater you can reach.
//   node tests/kindlewild.test.mjs
import {PET_RIGS} from '../js/chars3d/pets.js';
import * as D from '../kindle/data.js';
import {terrainH,biomeAt,inBounds,START,VOLCANO,SIZE,HALF,BIOME_IDS,NODE} from '../kindle/world.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const all=[...D.SPECIES,D.GLOOMLING];
const ids=new Set(all.map(s=>s.id));if(ids.size!==all.length)fail('duplicate species id');
for(const s of all){
 if(!PET_RIGS[s.rig])fail(s.id+' rig '+s.rig+' missing');
 if(!D.ELEMENTS[s.el])fail(s.id+' element '+s.el);
 if(!D.WORK[s.work])fail(s.id+' work '+s.work);
 if(!['shy','calm','fierce'].includes(s.temper))fail(s.id+' temper');
 if(!Array.isArray(s.pal)||s.pal.length!==8||s.pal.some(c=>!(c>=0&&c<=0xffffff)))fail(s.id+' palette');
 if(!(s.s>.5&&s.s<2&&s.hp>0&&s.atk>0&&s.spd>0))fail(s.id+' stats');
 if(!s.tx||s.tx.length>140)fail(s.id+' description');
 if(!s.hostile)for(const b of s.biome)if(!D.BIOMES[b])fail(s.id+' biome '+b);}
// every non-legend species can be met in the wild, and only real species are spawned
const spawned=new Set();for(const[b,B]of Object.entries(D.BIOMES)){if(!BIOME_IDS.includes(b))fail('biome '+b+' not on the island');
 if(!(B.lv[0]>=1&&B.lv[1]>=B.lv[0]))fail(b+' levels');for(const[sp,w]of B.spawn){if(!D.byId[sp])fail(b+' spawns unknown '+sp);if(!(w>0))fail(b+' weight');spawned.add(sp);}
 if(!B.spawn.some(([sp])=>!D.byId[sp].night))fail(b+' has nothing by day');}
for(const s of D.SPECIES)if(!s.legend&&!spawned.has(s.id))fail(s.id+' never spawns');
// elements: no element beats itself, no pair beats each other both ways, multipliers bounded
for(const[a,E]of Object.entries(D.ELEMENTS)){if(E.beats.includes(a))fail(a+' beats itself');for(const b of E.beats){if(!D.ELEMENTS[b])fail(a+' beats unknown '+b);if(D.ELEMENTS[b].beats.includes(a))fail(a+' and '+b+' beat each other');}}
if(D.mult('tide','ember')<=1||D.mult('ember','tide')>=1||D.mult('ember','ember')!==1)fail('type multipliers');
// items, recipes, buildings, work stations
for(const r of D.RECIPES){if(!D.ITEMS[r.id])fail('recipe '+r.id+' makes no item');for(const k in r.need)if(!D.ITEMS[k])fail('recipe '+r.id+' needs unknown '+k);if(r.at&&!D.byBuild[r.at])fail('recipe '+r.id+' station '+r.at);}
for(const b of D.BUILD)for(const k in b.cost)if(!D.ITEMS[k])fail('building '+b.id+' costs unknown '+k);
for(const[w,W]of Object.entries(D.WORK)){if(!D.byBuild[W.st])fail('work '+w+' station '+W.st);if(W.item&&!D.ITEMS[W.item])fail('work '+w+' item');}
for(const n of Object.values(NODE))if(!D.ITEMS[n.give])fail('node gives unknown '+n.give);
// goals: each test runs on an empty run and on a finished one
const empty={got:{wood:0,stone:0},built:{},caughtN:0,home:[],workingN:0,species:new Set(),nights:0,alphas:0,drake:false};
const full={got:{wood:99,stone:99},built:{campfire:1,bench:1,den:1},caughtN:9,home:[1,2,3],workingN:3,species:new Set('abcdef'),nights:1,alphas:1,drake:true};
for(const g of D.GOALS){if(g.test(empty))fail('goal '+g.id+' done at start');if(!g.test(full))fail('goal '+g.id+' never done');if(!(g.pts>0))fail('goal '+g.id+' points');}
for(const d of D.DIFF)if(!(d.time>=600&&d.mult>=1&&d.tok>0))fail('difficulty '+d.n);
// level scaling
for(const s of all){const a=D.mkKin(s.id,3),b=D.mkKin(s.id,12),c=D.mkKin(s.id,12,{alpha:1});if(!(b.max>a.max&&b.atk>a.atk&&c.max>b.max&&c.alpha))fail(s.id+' scaling');if(a.hp!==a.max)fail(s.id+' starts hurt');}
if(!(D.xpNeed(10)>D.xpNeed(2)))fail('xp curve');
// the island
const count={};let land=0;for(let i=0;i<160;i++)for(let j=0;j<160;j++){const x=(i/160-.5)*SIZE,z=(j/160-.5)*SIZE;if(!inBounds(x,z))continue;const h=terrainH(x,z);if(h<0)continue;land++;const b=biomeAt(x,z);count[b]=(count[b]||0)+1;}
for(const b of BIOME_IDS)if(!count[b])fail('no '+b+' on the island');
if(land<8000)fail('island too small: '+land);
if(biomeAt(START.x,START.z)!=='meadow'||terrainH(START.x,START.z)<1)fail('start is not dry meadow');
if(terrainH(VOLCANO.x,VOLCANO.z)<20)fail('crater floor too low');{let rim=0;for(let i=0;i<8;i++)rim+=terrainH(VOLCANO.x+Math.cos(i*.785)*(VOLCANO.crater+2),VOLCANO.z+Math.sin(i*.785)*(VOLCANO.crater+2))/8;if(rim<terrainH(VOLCANO.x,VOLCANO.z)+3)fail('crater has no rim: '+rim.toFixed(1));}
if(terrainH(HALF+20,0)>-1)fail('outside the map is not sea');
// a walk from the start to the crater never needs a step steeper than the player can climb (1.9 m per metre)
let x=START.x,z=START.z,worst=0;const dx=VOLCANO.x-x,dz=VOLCANO.z-z,L=Math.hypot(dx,dz);for(let t=0;t<L-VOLCANO.crater;t+=1){const nx=START.x+dx/L*(t+1),nz=START.z+dz/L*(t+1);worst=Math.max(worst,terrainH(nx,nz)-terrainH(x,z));x=nx;z=nz;}
if(worst>1.9)fail('crater path too steep: '+worst.toFixed(2));
console.log(fails?`${fails} failures`:`kindlewild ok (${all.length} kinds, ${Object.keys(D.BIOMES).length} biomes, ${D.RECIPES.length} recipes, ${D.BUILD.length} buildings, ${land} land cells)`);process.exit(fails?1:0);
