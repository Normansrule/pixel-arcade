// NOVA ARENA data check: every Blender armour/alien part in js/chars3d/nova.js decodes to sane geometry
// (finite bounds, indices in range, unit-ish normals, AO + plate/light masks sized to the mesh), each species'
// rig names parts that exist, and every animation clip row holds finite numbers for all joints.
//   node tests/arena.test.mjs
import {NOVA} from '../js/chars3d/nova.js';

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
 for(const k of['m','e'])if(d[k]&&raw(d[k]).length!==d.n)fail(name+' mask '+k);
 let lo=255;for(const v of A)lo=Math.min(lo,v);return 255-lo;// convex limbs can legitimately bake to full white
}
let deep=0;for(const[k,d]of Object.entries(NOVA.parts))deep=Math.max(deep,part(k,d)||0);if(deep<40)fail('AO bake too shallow everywhere');
const {rig,joints,clips}=NOVA.meta;
for(const sp of['aegis','skarn','veyl']){const R=rig[sp];if(!R){fail('rig '+sp);continue;}
 for(const[j,p]of Object.entries(R.parts))if(p&&!NOVA.parts[p])fail(sp+' joint '+j+' -> missing part '+p);
 for(const k of['hips','spine','chest','head','sh','el','hand','th','kn','ft'])if(!Array.isArray(R.off?.[k])||R.off[k].length!==3)fail(sp+' offset '+k);
 if(!(R.h>1&&R.h<3))fail(sp+' height '+R.h);}
for(const p of['visor','pack','pauld','hand'])if(!NOVA.parts[p])fail('aegis extra '+p);
const W=joints.length*3+5;
for(const c of['run','crouch','melee','flare','death']){const C=clips[c];if(!C||!(C.fps>0)||!C.f?.length){fail('clip '+c);continue;}
 for(const row of C.f)if(row.length!==W||row.some(v=>!isFinite(v))){fail('clip '+c+' row');break;}}
if(!clips.run.loop||clips.death.loop)fail('clip loop flags');

console.log(fails?`${fails} failure(s)`:'arena data OK');process.exit(fails?1:0);
