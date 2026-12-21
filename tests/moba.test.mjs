// AEONFALL data + sim check: the Blender champion kit (js/chars3d/champs.js) has a model, weapon parts and a clip
// style for every champion, well-formed packed parts, minion and structure rigs; healing pickups sit on walkable
// ground; and a headless 10-bot match runs for four minutes with flasks bought and drunk and no exceptions.
//   node tests/moba.test.mjs
import {CHAMP_PARTS,CHAMP_META,CHAMP_CLIPS} from '../js/chars3d/champs.js';
import {CHAMPS} from '../moba/champs.js';
import * as MAP from '../moba/map.js';
import {Sim,POT} from '../moba/sim.js';
import {Brains} from '../moba/ai.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const b64len=s=>Buffer.from(s,'base64').length;
// packed parts
for(const [k,d] of Object.entries(CHAMP_PARTS)){const nv=b64len(d.p)/6;
 if(!(nv>0)||nv!==Math.floor(nv)||nv!==d.n)fail(k+' positions');
 if(b64len(d.N)!==nv*3)fail(k+' normals');if(b64len(d.a)!==nv)fail(k+' ao');if(b64len(d.s)!==nv)fail(k+' palette slots');
 const idx=new Uint16Array(Uint8Array.from(Buffer.from(d.i,'base64')).buffer);if(idx.length%3||idx.some(i=>i>=nv))fail(k+' indices');}
// clips
for(const k of['run','idle','recall','death'])if(!CHAMP_CLIPS[k]||!(CHAMP_CLIPS[k].d>0))fail('clip '+k);
for(const [s,st] of Object.entries(CHAMP_CLIPS.styles)){if(!st.carry)fail(s+' carry pose');for(const c of['attack','Q','W','E','R'])if(!st[c]||!(st[c].d>0)||!st[c].k.length)fail(s+' clip '+c);}
// every champion has a sculpted model and a style
if(CHAMPS.length<16)fail('expected 16 champions, got '+CHAMPS.length);
for(const c of CHAMPS){const M=CHAMP_META[c.id];if(!M){fail('no model for '+c.id);continue;}
 if(!CHAMP_CLIPS.styles[M.style])fail(c.id+' style '+M.style);
 for(const p of['Torso','Head','Hips'])if(!CHAMP_PARTS[c.id+p])fail(c.id+' missing part '+p);
 if(M.wpn&&!CHAMP_PARTS[c.id+M.wpn])fail(c.id+' weapon part');
 for(const e of M.extra||[])if(!CHAMP_PARTS[c.id+e.part])fail(c.id+' extra '+e.part);
 for(const k of['passive','Q','W','E','R'])if(!c[k]||!c[k].name)fail(c.id+' ability '+k);}
for(const t of['melee','caster','siege','super']){const m=CHAMP_META.minions[t];if(!m)fail('minion '+t);else for(const p of m.parts)if(!CHAMP_PARTS[p.name])fail('minion part '+p.name);}
for(const t of['tower','inhib','core','fountain']){const s=CHAMP_META.structs[t];if(!s)fail('struct '+t);}
// pickups
for(const [x,z,k] of MAP.PICKUPS){if(!MAP.walk(x,z))fail('pickup not walkable '+x+','+z);if(k!=='med'&&k!=='bandage')fail('pickup kind '+k);}
// headless match
const ids=CHAMPS.map(c=>c.id).slice(0,10),roles=['top','jungle','mid','bot','sup'];
const teams=[0,1].map(t=>roles.map((r,i)=>({id:ids[t*5+i],role:r,bot:!(t===0&&i===0),spells:['blink',r==='jungle'?'strike':'mend']})));
let S,err=null;
try{S=new Sim({minutes:10,teams,autoLvl:true});const B=new Brains(S,2,1);for(let i=0;i<240*30;i++){B.update(1/30,true);S.step(1/30);S.ev.length=0;if(S.over)break;}}
catch(e){err=e;fail('sim threw: '+e.stack);}
if(S&&!err){const used=S.champs.reduce((s,c)=>s+c.potsUsed,0);if(!used)fail('no flask was drunk in four minutes');
 if(S.champs.some(c=>c.pots>POT.max||c.pots<0))fail('flask count out of range');
 const me=S.champs.find(c=>c.alive&&!c.has('potion')&&!c.recall);me.pots=1;me.hp=me.st.hp*.5;const h0=me.hp;
 if(!S.drink(me))fail('drink failed');for(let i=0;i<30;i++)S.step(1/30);if(!(me.hp>h0))fail('flask did not heal its owner');
 if(me.pots!==0)fail('flask not consumed');
 if(!fails)console.log(`moba ok (${CHAMPS.length} champions, ${Object.keys(CHAMP_PARTS).length} parts, ${used} flasks drunk, t=${S.t.toFixed(0)}s, kills ${S.kills})`);}
if(fails)console.log(fails+' failures');process.exit(fails?1:0);
