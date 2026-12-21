// ORBIT LAB data check: every Blender crew/suit/rocket part in js/chars3d/space.js decodes to sane geometry
// (finite bounds, indices in range, unit-ish normals, morph targets sized to the head), and the contract board
// generates valid, deterministic offers whose checks never throw on a fresh vessel.
//   node tests/orbit.test.mjs
import {SPACE} from '../js/chars3d/space.js';
import {CTYPES,TYPES,makeOffer,refill,newBoard,check,describe} from '../orbit/contracts.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const raw=b=>Uint8Array.from(Buffer.from(b,'base64'));
function part(name,d){
 if(!d){fail('missing part '+name);return;}
 const q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),I=new Uint16Array(raw(d.i).buffer);
 if(q.length!==d.n*3||N.length!==d.n*3||A.length!==d.n)fail(name+' attribute lengths');
 if(I.length%3||I.length<30)fail(name+' index count '+I.length);
 for(const i of I)if(i>=d.n){fail(name+' index out of range');break;}
 for(let k=0;k<3;k++)if(!(d.hi[k]>d.lo[k])||!isFinite(d.lo[k])||!isFinite(d.hi[k]))fail(name+' bounds');
 let bad=0;for(let i=0;i<d.n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])/127;if(l<.5||l>1.2)bad++;}if(bad>d.n*.02)fail(name+' normals '+bad);
 for(const k of['g','m','b'])if(d[k]&&raw(d[k]).length!==d.n)fail(name+' mask '+k);
 if(d.mt)for(const[m,t]of Object.entries(d.mt))if(new Int8Array(raw(t.d).buffer).length!==d.n*3||!(t.s>=0))fail(name+' morph '+m);
}
for(const id of['vega','juno','oskar']){const c=SPACE.crew[id];if(!c){fail('crew '+id);continue;}
 for(const k of['head','brows','cap'])part(id+'.'+k,c[k]);
 for(const m of['smile','open','frown','browUp','knit'])if(!c.head?.mt?.[m])fail(id+' morph '+m);
 if(!SPACE.meta.crew[id]?.eyeL)fail(id+' eye meta');}
for(const k of['torso','hard','pack','upper','fore','thigh','shin','glove','boot','helmet'])part('suit.'+k,SPACE.suit[k]);
for(const k of['bell','pump','capsule','frames','shield','leg','fin','fairing','tower'])part('rocket.'+k,SPACE.rocket[k]);

// contracts
const ves={stats:{maxAlt:0},landed:true,landedOn:'verda',body:'verda',destroyed:false,orbit:()=>({rp:6e5,e:.1})};
for(const t of TYPES){const c=CTYPES[t];if(!(c.tier>=0)||!c.tpl||!c.gen||!c.check||!c.sub)fail('ctype '+t);}
for(let tier=0;tier<=5;tier++)for(let s=1;s<40;s++){const o=makeOffer(tier,s*7919);
 if(!CTYPES[o.type]||CTYPES[o.type].tier>tier)fail('offer tier '+tier+' '+o.type);
 const d=describe(o);if(!d.title||!d.sub||/undefined|NaN/.test(d.sub))fail('describe '+o.type+' '+d.sub);
 const r=check(o,{ves});if(typeof r.done!=='boolean'||r.done||!(r.prog>=0&&r.prog<=1))fail('check fresh '+o.type+' '+JSON.stringify(r));}
const a=refill(newBoard(11),3),b=refill(newBoard(11),3);
if(a.offers.length!==4)fail('board size '+a.offers.length);
if(JSON.stringify(a.offers)!==JSON.stringify(b.offers))fail('board not deterministic');
if(new Set(a.offers.map(o=>o.id)).size!==a.offers.length)fail('duplicate offer ids');

console.log(fails?`${fails} failure(s)`:'orbit data OK');process.exit(fails?1:0);
