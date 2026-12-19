// PRESS AGAIN route check: every landing site of every era must be solvable, and its journal page reachable, from BOTH spawn sides with the real movement code.
// Hazards are ignored (they are timed); moving platforms are sampled at their ends. A breadth-first search over standing
// surfaces tries jumps of different lengths, run-ups and air steering, ladder climbs and edge walk-offs.
//   node tests/pressagain.test.mjs
import {ERAS,layouts,siteOf} from '../pressagain/levels.js';
import {Grid,Body,step,feel,FEEL,PW,PH,COLS} from '../pressagain/physics.js';

const DT=1/60;let fails=0;
const RIDES={iceage:[7.6,12.4].map(cx=>({x0:cx-1.55,x1:cx+1.55,y0:2,y1:4.4,dx:0,dy:0}))};
for(const base of ERAS)for(let site=0;site<layouts(base).length;site++){const era=siteOf(base,site);
 const G=new Grid(era.map),f=feel(era.feel?FEEL[era.feel]:null),mov=RIDES[era.id]||[];
 let goal=null;
 const touches=b=>{const a=b.box();return a.x0<goal.x1&&a.x1>goal.x0&&a.y0<goal.y1&&a.y1>goal.y0;};
 const standable=(c,r)=>(G.solidAt(c,r)||G.onewayAt(c,r))&&!G.solidAt(c,r-1);
 const segOf=b=>{if(b.gnd){return 'm'+mov.indexOf(b.gnd)+':'+b.gnd.x0+':'+b.gnd.x1+':'+b.gnd.y1;}
  const r=Grid.row(b.y-.01);let c=Math.floor(b.x);if(!standable(c,r)){c=Math.floor(b.x-PW/2+.01);if(!standable(c,r))c=Math.floor(b.x+PW/2-.01);}
  let a=c,z=c;while(a>0&&standable(a-1,r))a--;while(z<COLS-1&&standable(z+1,r))z++;return 's'+r+':'+a+':'+z;};
 const xsOf=seg=>{const p=seg.slice(1).split(':').map(Number);let a,z,y;if(seg[0]==='m'){a=p[1];z=p[2];y=p[3];}else{a=p[1];z=p[2]+1;y=11-p[0];}
  const out=[];for(let x=a+.2;x<=z-.2+1e-6;x+=.4)out.push(x);out.push(a+.05,z-.05);return{xs:out,y};};
 const report=[];
 for(const tgt of['B','*'].filter(t=>G.marks[t])){const [gc,gr]=G.marks[tgt][0];goal={x0:gc,x1:gc+1,y0:10-gr,y1:11-gr};report.push(tgt==='B'?'Moment:':'| page:');
 for(const side of['L','R'].filter(s=>G.marks[s])){
  const [sc,sr]=G.marks[side][0];const b0=new Body(sc+.5,10-sr,f);
  for(let i=0;i<120&&!b0.ground;i++)step(b0,{},DT,G,mov);
  const start=segOf(b0),seen=new Set([start]),queue=[start];let ok=touches(b0);
  while(queue.length&&!ok){const seg=queue.shift();const{xs,y}=xsOf(seg);
   for(const x of xs){
    // walking along the surface can touch the Moment too
    const w=new Body(x,y,f);if(touches(w)){ok=true;break;}
    for(const dir of[-1,1,0])for(const run of[0,1])for(const hold of[0,3,7,12,40])for(const steer of[999,8,16,24])for(const climb of[0,1]){
     if(climb&&dir!==0&&hold!==0)continue;
     const b=new Body(x,y,f);b.ground=true;const m=mov.find(m=>x>m.x0&&x<m.x1&&Math.abs(y-m.y1)<.01);if(m){b.gnd=m;}
     b.surface=G.friction(Math.floor(x),Grid.row(y-.01));b.vx=run?dir*f.run:0;let left=false,t=0;
     for(;t<240;t++){const inp={};
      if(climb){if(t<180){inp.u=true;}else{const d=(t>>5)%2?1:-1;inp[d>0?'r':'l']=true;}}
      else{if(dir&&t<steer)inp[dir>0?'r':'l']=true;if(hold>0&&t<hold){inp.jump=true;inp.jumpHit=t===0;}}
      if(climb&&t===180){/* step off the top or sideways */}
      step(b,inp,DT,G,mov);if(b.dead)break;if(touches(b)){ok=true;break;}
      if(!b.ground)left=true;if(left&&b.ground&&!b.climb)break;
      if(hold===0&&!dir&&!climb)break;}
     if(ok)break;if(b.dead||!b.ground)continue;
     const s=segOf(b);if(!seen.has(s)){seen.add(s);queue.push(s);}}
    if(ok)break;}}
  report.push(side+(ok?' ok':' FAIL')+' ('+seen.size+' surfaces)');if(!ok)fails++;}}
 console.log((era.id+(site?' '+'abc'[site]:'')).padEnd(13),report.join('  '));
}
if(fails){console.log(fails+' spawn side(s) cannot reach the Moment or the journal page');process.exit(1);}else console.log('every landing site of every era is solvable from both sides');
