// STORM ROYALE hero kit check: every hero in royale/heroes.js has its sculpted parts (hips, torso, head, arms, legs,
// backpack) and joint metadata in js/chars3d/royale.js, the glider exists, and the packed buffers decode to sane sizes.
//   node tests/royale.test.mjs
import {ROYALE_KIT as K,ROYALE_META as M} from '../js/chars3d/royale.js';
const HEROES=['astro','knight','berry','tag','bot','scout'],PARTS=['Hips','Torso','Head','ArmU','ArmF','Thigh','Shin','Pack'];
let fails=0;const bad=m=>{fails++;console.log('  FAIL',m);};
const len=b=>Buffer.from(b,'base64').length;
for(const h of HEROES){const m=M[h];if(!m){bad(h+' has no meta');continue;}
 for(const k of['leg','thigh','shin','torsoL','hr','upA','foA','shX','shY','hipX','headY','hand','eye'])if(m[k]==null)bad(h+' meta missing '+k);
 if(Math.abs(m.thigh+m.shin-m.leg)>.02)bad(h+' legs do not reach the ground');
 for(const p of PARTS){const d=K[h+p];if(!d){bad(h+p+' missing');continue;}
  if(len(d.p)!==d.n*6||len(d.N)!==d.n*3||len(d.a)!==d.n||len(d.s)!==d.n)bad(h+p+' buffer sizes');
  const I=new Uint16Array(new Uint8Array(Buffer.from(d.i,'base64')).buffer);if(I.length%3||Math.max(...I)>=d.n)bad(h+p+' bad triangles');}}
if(!K.glider)bad('glider missing');
console.log(fails?fails+' FAILED':'all royale hero kit checks passed');process.exit(fails?1:0);
