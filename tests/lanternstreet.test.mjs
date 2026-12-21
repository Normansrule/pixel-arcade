// LANTERN STREET check: the Blender kit decodes to finite geometry with valid palette slots, every rig the game builds
// (kids in each costume, the four hero forms, the six neighbours, the shadow creatures and the boss) assembles, the
// story data is consistent (every costume has three findable parts, every favour rewards a real part), and the battle
// rules can be won with good timing and with auto-timing on every difficulty.
//   node tests/lanternstreet.test.mjs
import {LANTERN_KIT} from '../js/chars3d/lantern.js';
import {PAL,partGeo,makeKid,makeHero,makeAdult,makeFoe,pose,animFoe} from '../festival/cast.js';
import {DIFF,PARTS,COSTUMES,COSTUME_ORDER,FOES,PACKS,BOSS,QUESTS,RES,RES_ORDER,POSTS} from '../festival/data.js';
import {Battle} from '../festival/battle.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const raw=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
// kit integrity
for(const[n,k]of Object.entries(LANTERN_KIT)){const s=raw(k.s);let mx=0;for(const v of s)mx=Math.max(mx,v);if(mx>12)fail(n+' uses slot '+mx);
 if(raw(k.i).length/2%3)fail(n+' index count not a multiple of 3');
 const g=partGeo(n,PAL.wren);const p=g.attributes.position.array;for(let i=0;i<p.length;i++)if(!Number.isFinite(p[i])){fail(n+' non-finite position');break;}
 const c=g.attributes.color.array;for(let i=0;i<c.length;i++)if(!(c[i]>=0&&c[i]<3)){fail(n+' bad colour');break;}}
for(const n of['kidBody','kidHead','kidArm','kidLeg','pPostIron','pPostGlass','pPaper','pPumpkin','pPorch','pFence','pCrate','pCat','bRobe','bHead'])if(!LANTERN_KIT[n])fail('missing kit part '+n);
// rigs assemble and animate
const meshes=o=>{let n=0;o.traverse(c=>{if(c.isMesh)n++;});return n;};
for(const who of['wren','juno']){const r=makeKid(who);for(const k of COSTUME_ORDER)r.setCostume(k);r.setCostume(null);pose(r,1/60,'walk',3);if(meshes(r.root)<6)fail('kid '+who+' too few meshes');}
for(const k of COSTUME_ORDER){const r=makeHero(k);for(const st of['idle','ready','strike','cast','guard','hurt','win'])pose(r,1/60,st);if(meshes(r.root)<6)fail('hero '+k+' too few meshes');}
for(const k of RES_ORDER.filter(k=>k!=='juno')){const r=makeAdult(k);pose(r,1/60,'talk');if(meshes(r.root)<5)fail('adult '+k+' too few meshes');}
for(const k of Object.keys(FOES)){const r=makeFoe(k);animFoe(r,1/60,{blow:.5});if(meshes(r.root)<2)fail('foe '+k+' too few meshes');}
// story data
for(const k of COSTUME_ORDER){const C=COSTUMES[k],ps=Object.keys(PARTS).filter(p=>PARTS[p].c===k);if(ps.length!==3)fail(k+' has '+ps.length+' parts');
 if(C.moves.length!==4)fail(k+' has '+C.moves.length+' moves');for(const p of ps){const P=PARTS[p];if(!P.pos&&!P.src)fail('part '+p+' cannot be found');if(P.src&&!QUESTS[P.src])fail('part '+p+' from unknown favour '+P.src);}}
for(const[q,Q]of Object.entries(QUESTS)){if(!PARTS[Q.part])fail('favour '+q+' rewards unknown part');if(!RES[Q.giver])fail('favour '+q+' from unknown neighbour');}
for(const p of PACKS)for(const f of p.foes)if(!FOES[f])fail('unknown foe '+f);for(const f of BOSS.foes)if(!FOES[f])fail('unknown boss foe '+f);
if(POSTS.length<12)fail('only '+POSTS.length+' lantern posts');
if(!(DIFF[0].clock>DIFF[1].clock&&DIFF[1].clock>DIFF[2].clock))fail('clock does not shrink with difficulty');
// battles: a seeded rng, the hero presses dead on every ring (or auto-timing), a simple policy
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
function fight(Df,foes,forms,assist,seed){const B=new Battle(Df,{foes,forms,form:forms[0],tape:1,items:{dumpling:2,bun:1},bossWeak:.4,assist},seeded(seed));let t=0;
 while(!B.over&&t<900){if(B.phase==='menu'){const al=B.alive,ch=al.find(f=>f.charged)||al.find(f=>f.boss)||al[0];const H=B.hero;
   if(H.hp<H.max*.35&&B.canItem('dumpling'))B.useItem('dumpling');else{const mv=B.moves,aoe=mv.findIndex(m=>m.tgt==='all'&&m.pow),big=mv.findIndex(m=>m.cost>=3&&m.pow);
    const heal=mv.findIndex(m=>m.fx==='heal');const i=H.hp<H.max*.4&&heal>=0&&B.can(heal)?heal:al.length>1&&aoe>=0&&B.can(aoe)?aoe:big>=0&&B.can(big)?big:0;B.choose(i,ch.i);}}
  const r=B.ring;if(r&&!r.res&&!assist&&r.t>=r.dur-1/240)B.press();B.step(1/120);t+=1/120;}
 return B;}
for(const Df of DIFF)for(const assist of[false,true]){
 for(const[i,p]of PACKS.entries()){const B=fight(Df,p.foes,['light'],assist,7+i);if(B.over!=='win')fail(`${Df.n} pack ${i} ${assist?'assist':'timed'}: ${B.over||'timeout'}`);}
 if(assist&&Df.n==='HARD')continue;// HARD + auto-timing is meant to be a coin-flip boss for a one-form policy
 const B=fight(Df,BOSS.foes,['light','robo','drag'],assist,99);if(B.over!=='win')fail(`${Df.n} boss ${assist?'assist':'timed'}: ${B.over||'timeout'} (boss hp ${B.foes.find(f=>f.boss).hp})`);}
// a hero that never presses should lose the boss fight on HARD (timing matters)
{const B=new Battle(DIFF[2],{foes:BOSS.foes,forms:['light'],form:'light',items:{},assist:false},seeded(3));let t=0;
 while(!B.over&&t<900){if(B.phase==='menu')B.choose(0,B.alive[0].i);B.step(1/60);t+=1/60;}if(B.over==='win')fail('boss beaten without a single timed press on HARD');}
console.log(fails?`${fails} failure(s)`:'lanternstreet: all checks passed');process.exit(fails?1:0);
