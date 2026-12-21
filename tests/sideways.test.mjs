// SIDEWAYS checks: every ribbon track samples into a clean loop (no road crossing itself), clipping zones exist,
// the CPU chaser of a two-run battle stays behind the player and the easy chaser drops back further than the hard one,
// the judges' line bonus pays, grades come out sane, and every career event points at a real track.
//   node tests/sideways.test.mjs
import {TRACKS,sampleTrack,clipPoints,sdiff} from '../drift/trackdata.js';
import {Lead} from '../drift/ai.js';
import {Scorer,grades} from '../drift/score.js';
import {DIFFS,EVENTS,TUNE,defaultOwn,CARS} from '../drift/data.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const ribbons=TRACKS.filter(t=>t.ribbon);
if(!TRACKS.find(t=>t.id==='quay'))fail('neon quay track missing');
for(const def of ribbons){const B=sampleTrack(def);
 // two stretches of road further than 60 m apart along the loop must stay at least a road width apart
 let mn=1e9;for(let i=0;i<B.n;i+=2)for(let j=i+2;j<B.n;j+=2){const along=Math.min(j-i,B.n-(j-i))*B.step;if(along<60)continue;const d=Math.hypot(B.x[i]-B.x[j],B.z[i]-B.z[j]);if(d<mn)mn=d;}
 if(mn<2*def.w+4)fail(`${def.id}: road comes within ${mn.toFixed(1)} m of itself`);
 const clips=clipPoints(B);if(clips.length<6)fail(`${def.id}: only ${clips.length} clipping zones`);
 for(let i=0;i<B.n;i++)if(!Number.isFinite(B.x[i]+B.z[i]+B.y[i]+B.curv[i])){fail(`${def.id}: non-finite sample ${i}`);break;}
 // chaser: run a fake player along the loop at the lead profile speed; the CPU must stay behind
 const gaps=[];for(const di of[0,2]){const pl=new Lead(B,DIFFS[2]);pl.reset(30);pl.wait=false;const ch=new Lead(B,DIFFS[di]);ch.reset(20);let sum=0,n=0,ahead=0;
  for(let t=0;t<90;t+=1/60){pl.update(1/60,null,true,99);ch.chase(1/60,pl.s,pl.v,true);const g=sdiff(B,pl.s,ch.s);if(t>5){sum+=g;n++;if(g<0)ahead++;}}
  if(ahead>n*.02)fail(`${def.id}: ${DIFFS[di].n} chaser got ahead of the player ${ahead} ticks`);gaps.push(sum/n);}
 if(!(gaps[0]>gaps[1]))fail(`${def.id}: easy chaser (${gaps[0].toFixed(1)} m) should trail further than hard (${gaps[1].toFixed(1)} m)`);}
// line bonus: same slide, on the line scores more than 4 m off it
{const car={speed:20,beta:.6,u:16};const a=new Scorer(),b=new Scorer();for(let i=0;i<120;i++){a.update(1/60,car,{line:.5});b.update(1/60,car,{line:4});}
 if(!(a.chain>b.chain*1.1))fail(`line bonus missing: ${a.chain.toFixed(0)} vs ${b.chain.toFixed(0)}`);
 const g=grades(a);if(!(g.line>90&&g.gLine==='S'))fail(`line grade ${g.line} ${g.gLine}`);if(!['S','A','B','C','D'].includes(g.gAng))fail('angle grade '+g.gAng);}
for(const e of EVENTS)if(!TRACKS.find(t=>t.id===e.track))fail(`event ${e.id} on unknown track ${e.track}`);
if(new Set(EVENTS.map(e=>e.id)).size!==EVENTS.length)fail('duplicate event ids');
{const o=defaultOwn(CARS[0]);for(const t of TUNE)if(!(t.k in o.tune))fail('tune default missing '+t.k);if(o.look.finish==null||!o.look.cal)fail('look defaults missing finish/calipers');}
console.log(fails?`${fails} failure(s)`:'sideways: all checks passed');process.exit(fails?1:0);
