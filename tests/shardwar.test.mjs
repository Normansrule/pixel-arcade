// SHARDWAR simulation check (no browser): every faction pairing plays a CPU-vs-CPU skirmish that builds, researches
// and fights; Blight creep spreads and gates placement; Lattice shields soak damage and recharge; stim, blink and
// burrow work; healing stations heal; every unit and structure has a Blender kit model.
//   node tests/shardwar.test.mjs
import {Sim} from '../rts/sim.js';
import {Brain} from '../rts/ai.js';
import {U,B,FACTIONS,FAC_IDS,BUILD_LIST} from '../rts/data.js';
import {RTSKIT} from '../js/chars3d/rts.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
// data and models
for(const t in U){if(!RTSKIT.units[t])fail('no kit model for unit '+t);if(!FACTIONS[U[t].f])fail('bad faction '+t);}
for(const t in B)if(!RTSKIT.blds[t])fail('no kit model for building '+t);
for(const f of FAC_IDS){const F=FACTIONS[f];for(const k of['worker','hq','supply','ext','tower','barracks','tech','factory','air','heal'])if(!U[F[k]]&&!B[F[k]])fail(f+' missing '+k);
 if(BUILD_LIST[f].length>9)fail(f+' build list too long');const hot=BUILD_LIST[f].map(t=>B[t].hot);if(new Set(hot).size!==hot.length)fail(f+' duplicate build hotkeys');}
// skirmishes
let pulses=0;
const duel=(a,b,mins,map=0)=>{const pl=[{name:'A',team:0,faction:a,ai:1,diff:2,color:'#f00',start:0},{name:'B',team:1,faction:b,ai:1,diff:2,color:'#00f',start:1}];
 const S=new Sim({map,minutes:mins,players:pl});const br=S.players.map(p=>new Brain(S,p,p.diff));const ev={};
 for(let i=0;i<mins*60*15&&!S.over;i++){for(const x of br)x.update(1/15);S.step(1/15);for(const e of S.ev)ev[e.k]=(ev[e.k]||0)+1;S.ev.length=0;}return{S,ev};};
for(const[a,b]of[['compact','lattice'],['lattice','blight'],['blight','compact']]){const{S,ev}=duel(a,b,11);
 for(const p of S.players)if(p.st.built<25)fail(`${p.f} built only ${p.st.built} units`);if(S.players.every(p=>!Object.keys(p.up).length))fail('nobody researched anything');pulses+=ev.healpulse||0;
 if(!(ev.die>20))fail(`${a} v ${b}: too little fighting (${ev.die} deaths)`);
 if(S.players.some(p=>p.f==='blight')){let n=0;for(const v of S.creep)if(v>.5)n++;if(n<100)fail('creep did not spread: '+n);}
 console.log(a,'v',b,S.players.map(p=>p.f+':'+Object.keys(p.up).join('+')+' bld'+S.blds.filter(x=>x.alive&&x.owner===p.i).length).join(' '),'deaths',ev.die,'stim',ev.stim||0,'blink',ev.blink||0,'burrow',ev.burrow||0,'over',S.over?S.over.why:'time');}
if(!pulses)fail('no healing station ever pulsed');
// mechanics in isolation
{const S=new Sim({map:0,minutes:5,players:[{name:'A',team:0,faction:'blight',color:'#f00',start:0},{name:'B',team:1,faction:'lattice',color:'#00f',start:1}]});
 const A=S.players[0],L=S.players[1],hq=A.hq0;
 // creep gates placement
 A.ai=true;let on=0,offWhy=0;for(let a=0;a<6.28;a+=.3)for(const r of[9,11,26,30]){const pl=S.canPlace(A,'sac',hq.x+Math.sin(a)*r,hq.z+Math.cos(a)*r);if(r<20&&pl.ok)on++;if(r>20&&pl.why==='Must be placed on creep')offWhy++;if(r>20&&pl.ok)fail('placed a sac off creep');}
 if(!on)fail('no creep spot near the Hive Maw');if(!offWhy)fail('off-creep placement not refused for creep');A.ai=false;
 // shields absorb first and recharge
 const g=S.addUnit(L,'glint',0,30);S.hurt(g,30,null);if(g.hp!==g.mhp||g.sh>=g.msh)fail('shield should absorb first hit');const sh0=g.sh;for(let i=0;i<8*15;i++)S.step(1/15);if(!(g.sh>sh0))fail('shield did not recharge');
 // blink
 L.up.l_blink=1;const x0=g.x;S.cmd(L,[g],{k:'blink',x:g.x+20,z:g.z});if(!(Math.abs(g.x-x0)>4))fail('glint did not blink');
 // burrow hides from enemy vision
 A.up.b_burrow=1;const s=S.addUnit(A,'skitter',g.x+2,g.z);S.step(1/15);S.cmd(A,[s],{k:'burrow'});for(let i=0;i<15;i++)S.step(1/15);if(s.burK<1)fail('skitter did not burrow');if(S.visible(L.team,s))fail('burrowed skitter visible');
 S.cmd(A,[s],{k:'move',x:s.x+3,z:s.z});for(let i=0;i<15;i++)S.step(1/15);if(s.burK>0)fail('move order should unburrow');
 // stim
 const C=new Sim({map:0,minutes:5,players:[{name:'A',team:0,faction:'compact',color:'#f00',start:0},{name:'B',team:1,faction:'blight',color:'#00f',start:1}]});const cp=C.players[0];cp.up.c_stim=1;
 const tr=C.addUnit(cp,'trooper',0,0);const hp=tr.hp;C.cmd(cp,[tr],{k:'stim'});if(!(tr.stimT>0&&tr.hp<hp&&C.speed(tr)>U.trooper.spd))fail('stim failed');}
console.log(fails?fails+' FAILED':'shardwar ok');process.exit(fails?1:0);
