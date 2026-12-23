// PET BRAWL data check: every pet, summon and food has a Blender rig in js/chars3d/pets.js with well-formed packed parts
// and eye sockets on real nodes; the sim merges three copies to level 2, ghosts grow with difficulty, boss turns crown a
// stronger ghost, streak and comeback gold apply, and battles always end.
//   node tests/pets.test.mjs
import {PET_GEO,PET_RIGS} from '../js/chars3d/pets.js';
import {PETS,TOKENS,FOODS} from '../pets/data.js';
import * as S from '../pets/sim.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const b64len=s=>Buffer.from(s,'base64').length;
const rigOf=p=>p.rig||p.id;
const need=[...PETS.map(rigOf),...Object.values(TOKENS).map(rigOf),...FOODS.map(f=>'food_'+f.id)];
for(const r of need)if(!PET_RIGS[r])fail('missing rig '+r);
for(const [name,R] of Object.entries(PET_RIGS)){
 if(!(R.h>0))fail(name+' height');if(!Array.isArray(R.pal)||R.pal.length!==8)fail(name+' palette');
 const ids=new Set();for(const n of R.nodes){if(!PET_GEO[n.g])fail(name+' node '+n.id+' geometry '+n.g);if(n.p&&!ids.has(n.p))fail(name+' node '+n.id+' parent before child');ids.add(n.id);}
 if(R.nodes[0].p)fail(name+' root has a parent');
 for(const e of R.eyes)if(!ids.has(e.n)||!(e.r>0))fail(name+' eye on '+e.n);
 if(!name.startsWith('food_')&&R.eyes.length<2)fail(name+' needs two eyes');}
for(const [k,d] of Object.entries(PET_GEO)){const nv=b64len(d.p)/6;
 if(!(nv>0)||nv!==Math.floor(nv)||nv!==d.n)fail(k+' positions');if(b64len(d.a)!==nv)fail(k+' ao');if(b64len(d.s)!==nv)fail(k+' slots');
 const idx=new Uint16Array(Uint8Array.from(Buffer.from(d.i,'base64')).buffer);if(idx.length%3||idx.some(i=>i>=nv))fail(k+' indices');
 if(Uint8Array.from(Buffer.from(d.s,'base64')).some(s=>s>7))fail(k+' slot range');
 if(d.f&&b64len(d.f)!==nv)fail(k+' fur mask');}
for(const [name,R] of Object.entries(PET_RIGS))if(!name.startsWith('food_')&&!((R.fur??0)>=0&&(R.fur??0)<.06))fail(name+' fur length');
if(PETS.length!==66)fail('roster size '+PETS.length);
for(const t of[1,2,3,4,5,6])if(PETS.filter(p=>p.t===t).length<8)fail('tier '+t+' is thin');

// merging three copies reaches level 2
{const G=S.newRun({seed:7});G.gold=99;const id=PETS[0].id;
 G.shop=[0,1,2].map(()=>({kind:'pet',pet:S.mkPet(id),frozen:false,sid:Math.random()}));
 S.buy(G,0,0);S.buy(G,0,0);S.buy(G,0,0);const p=G.team[0];if(!p||p.lv!==2)fail('three copies should make level 2, got '+(p&&p.lv));}
// ghosts get stronger with difficulty and over turns; boss turns crown a pet
{const tot=(turn,diff)=>{let s=0;for(let k=0;k<40;k++){const g=S.ghost(turn,diff,S.rng(k+1));for(const p of g.team)if(p)s+=p.a+p.h;}return s;};
 const c=tot(6,0),n=tot(6,1),t=tot(6,2);if(!(c<n&&n<t))fail(`ghost strength by difficulty ${c} ${n} ${t}`);
 if(!(tot(3,1)<tot(9,1)))fail('ghosts should grow over turns');
 const b=S.ghost(5,1,S.rng(3));if(!b.boss||!b.team.some(p=>p&&p.boss))fail('turn 5 should bring a boss');if(S.ghost(4,1,S.rng(3)).boss)fail('turn 4 is not a boss turn');}
// streak and comeback gold
{const G=S.newRun({seed:9});S.applyResult(G,'win');S.applyResult(G,'win');S.startTurn(G);if(G.gold!==11)fail('two wins should pay 1 bonus gold, got '+G.gold);
 S.applyResult(G,'lose');S.startTurn(G);if(G.gold!==11)fail('a loss should refund 1 gold, got '+G.gold);if(G.streak!==0)fail('loss resets streak');}
// battles end, both ways round, across many random teams
for(let k=0;k<200;k++){const r=S.rng(k+11);const a=S.ghost(1+(k%12),k%3,r).team,b=S.ghost(1+((k*7)%12),(k+1)%3,r).team;const B=S.battle(a,b,r);
 if(!['win','lose','draw'].includes(B.res)||B.ev[B.ev.length-1].e!=='end')fail('battle '+k+' did not end');}
console.log(fails?fails+' failures':`pets ok (${Object.keys(PET_RIGS).length} rigs, ${Object.keys(PET_GEO).length} parts)`);process.exit(fails?1:0);
