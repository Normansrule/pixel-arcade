// BLOCK BEASTS data check: every beast, the trainer rig, the capture cubes and the badges have a Blender voxel rig in
// js/chars3d/blockbeasts.js with well-formed packed parts; learnsets, evolutions, items, the rival, the champion and the
// gym puzzles point at real data; the type chart has its immunities; and battles always end.
//   node tests/blockbeasts.test.mjs
import {BB_GEO,BB_RIGS} from '../js/chars3d/blockbeasts.js';
import {SPECIES,MOVES,ITEMS,CUBES,RECIPES,TOWERS,ROAMERS,RIVAL,CHAMPION,PUZZLES,SPAWN,NIGHT,STARTERS,TYPES,eff} from '../monsters/data.js';
import {Battle,mkMon} from '../monsters/battle.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const raw=s=>Uint8Array.from(Buffer.from(s,'base64'));
const sp=i=>SPECIES[i];
// rigs and packed geometry
const need=[...Array.from({length:24},(_,i)=>'b'+(i+1)),'human',...CUBES,'badge_crown',...TOWERS.map(t=>'badge_'+t.id)];
for(const r of need)if(!BB_RIGS[r])fail('missing rig '+r);
for(const [name,R] of Object.entries(BB_RIGS)){
 if(!(R.h>0))fail(name+' height');if(!Array.isArray(R.pal)||R.pal.length<8)fail(name+' palette');
 const ids=new Set();for(const n of R.nodes){if(!BB_GEO[n.g])fail(name+' node '+n.id+' geometry '+n.g);if(n.p&&!ids.has(n.p))fail(name+' node '+n.id+' parent before child');ids.add(n.id);
  if(!Array.isArray(n.at)||n.at.length!==3)fail(name+' node '+n.id+' pivot');}
 if(R.nodes[0].p)fail(name+' root has a parent');
 if(/^b\d+$/.test(name)&&!['blob','crab','hop','serpent','moth'].includes(R.k)&&!R.nodes.some(n=>n.r==='head'))fail(name+' ('+R.k+') has no head');}
for(const [k,d] of Object.entries(BB_GEO)){const nv=raw(d.p).length/6;
 if(!(nv>0)||nv!==Math.floor(nv)||nv!==d.n)fail(k+' positions');if(raw(d.a).length!==nv)fail(k+' ao');if(raw(d.s).length!==nv)fail(k+' slots');
 const idx=new Uint16Array(raw(d.i).buffer);if(idx.length%3||idx.some(i=>i>=nv))fail(k+' indices');
 if(raw(d.s).some(s=>s>9))fail(k+' slot range');}
// species, learnsets, evolutions, moves
if(SPECIES.length!==25)fail('roster size '+(SPECIES.length-1));
for(let i=1;i<SPECIES.length;i++){const s=sp(i);if(!TYPES.includes(s.t))fail(s.n+' type '+s.t);
 for(const [l,m] of s.ls)if(!MOVES[m]||!(l>=1))fail(s.n+' learns unknown move '+m);
 if(s.evo&&(!sp(s.evo[0])||!(s.evo[1]>1)))fail(s.n+' evolution');
 const m=mkMon(i,30);if(!m.moves.length||m.moves.length>4)fail(s.n+' moves at 30');}
for(const [k,M] of Object.entries(MOVES))if(!TYPES.includes(M.type)&&M.type!=='BASIC')fail('move '+k+' type '+M.type);
if(eff('SPARK','STONE')!==0)fail('SPARK should not touch STONE');if(eff('EMBER','LEAF')!==2)fail('EMBER beats LEAF');
const hits=Object.values(MOVES).filter(M=>M.hits),heals=Object.values(MOVES).filter(M=>M.heal);
if(!hits.length||!heals.length||!Object.values(MOVES).some(M=>M.ground))fail('multi-hit, healing and ground moves expected');
// items and recipes
for(const c of CUBES)if(!ITEMS[c]||!(ITEMS[c].ball>0))fail('cube '+c);
for(const k of['potion','remedy','revive','maxrev','xatk'])if(!ITEMS[k])fail('item '+k);
for(const r of RECIPES)if(!ITEMS[r.out])fail('recipe output '+r.out);
// trainers, rival, champion, spawns, puzzles
const team=(t,w)=>{for(const [s,l] of t)if(!sp(s)||!(l>0&&l<=60))fail(w+' bad member '+s+'/'+l);};
for(const T of TOWERS){team(T.leader.team,T.leader.n);T.trainers.forEach(x=>team(x.team,x.n));if(!PUZZLES[T.id]||!(PUZZLES[T.id].n>0))fail('puzzle for '+T.id);}
ROAMERS.forEach(r=>team(r.team,r.n));
if(CHAMPION.team.length!==6)fail('champion needs six');team(CHAMPION.team,CHAMPION.n);
if(Math.min(...CHAMPION.team.map(x=>x[1]))<=Math.max(...TOWERS.flatMap(T=>T.leader.team.map(x=>x[1]))))fail('champion should out-level the leaders');
for(const s of STARTERS){const c=RIVAL.counter[s];if(!c||eff(sp(c).t,sp(s).t)!==2)fail('rival counter for '+s);
 RIVAL.stages.forEach((st,i)=>team(st.team(c),'rival stage '+i));}
for(const [b,t] of Object.entries({...SPAWN,night:NIGHT}))for(const [s,w] of t)if(!sp(s)||!(w>0))fail('spawn '+b+' '+s);
// battles end, across many random teams, with multi-hit / immunity / heal events showing up
const evs=new Set();
for(let k=0;k<200;k++){const r=(a=>()=>(a=(a*1103515245+12345)%2147483648)/2147483648)(k+5);
 const P=[mkMon(1+k%24,18+k%12),mkMon(1+(k*7)%24,22)],F=[mkMon(1+(k*5)%24,20),mkMon(1+(k*11)%24,21)];
 const B=new Battle(P,F,{potion:0},{kind:k%2?'trainer':'wild',name:'T',smart:.8,rng:r});
 let g=0;while(!B.over&&g++<300){if(B.need){B.forceSwitch(B.party.findIndex(m=>m.hp>0));continue;}
  for(const e of B.turn({t:'move',i:Math.floor(r()*B.A.moves.length)}))evs.add(e.e);}
 if(!B.over)fail('battle '+k+' did not end');}
for(const e of['dmg','faint','immune'])if(!evs.has(e))fail('battle event never seen: '+e);
console.log(fails?fails+' failures':`blockbeasts ok (${Object.keys(BB_RIGS).length} rigs, ${Object.keys(BB_GEO).length} parts, ${Object.keys(MOVES).length} moves)`);process.exit(fails?1:0);
