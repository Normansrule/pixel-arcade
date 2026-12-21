// SILENT CONTRACT level check: every NPC routine stop and patrol point, every interactable (fuse boxes, radios, the winch,
// the decanter, the railing, the pool junction box, the fireworks rack, the cocktail station, the sprinkler valve, the exits)
// and every pickup can be reached on the nav grid from both arrival points, the targets' new routine stops (fireworks rack,
// spa, terrace bar) stand on walkable ground, and the dance-floor crowd leaves gaps to weave through.
//   node tests/shadow.test.mjs
import {Level,GW} from '../shadow/level.js';
import {makeCast} from '../shadow/cast.js';
let fails=0;const bad=m=>{fails++;console.log('  FAIL',m);};
const L=new Level();
// flood fill with the same step rules as Level.path (8-way, no corner cutting, max .45 m step) so distance limits of A* don't matter
const flood=(x,z)=>{const seen=new Uint8Array(L.walk.length);let s0=L.ci(x,z);if(!L.walk[s0])s0=L.nearestWalk(s0);
 const q=[s0];seen[s0]=1;
 for(let h=0;h<q.length;h++){const i=q[h];for(const[ox,oy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const k=i+ox+oy*GW;if(k<0||k>=seen.length||seen[k]||!L.walk[k])continue;
  if(ox&&oy&&(!L.walk[i+ox]||!L.walk[i+oy*GW]))continue;if(Math.abs(L.fh[k]-L.fh[i])>.45)continue;seen[k]=1;q.push(k);}}return seen;};
for(const st of['start_drive','start_service']){const s=L.spots[st];const seen=flood(s.x,s.z);
 const reach=(x,z,what,r=0)=>{let b=1e9;for(let dx=-r-1;dx<=r+1;dx+=.25)for(let dz=-r-1;dz<=r+1;dz+=.25){const i=L.ci(x+dx,z+dz);if(i>=0&&seen[i])b=Math.min(b,Math.hypot(dx,dz));}
  if(b>r+.8)bad(st+': '+what+(b>1e8?' unreachable':' nearest reachable cell '+b.toFixed(2)+' m away'));};
 for(const d of[0,1,2])for(const c of makeCast(d,false)){reach(c.x,c.z,(c.name||c.look)+' start',.6);for(const w of c.routine||[])reach(w.x,w.z,(c.name||c.look)+' stop '+w.x+','+w.z,.6);}
 for(const u of L.uses)reach(u.x,u.z,u.id+' '+(u.name||''),u.id==='exit'?1.7/.7:1.7);
 for(const it of L.items)reach(it.x,it.z,'item '+it.name,1.6);
 for(const c of L.containers)reach(c.x,c.z,'container '+c.name,1.8);}
for(const c of makeCast(1,false))if(c.role==='target')for(const w of c.routine)if(!L.walkable(w.x,w.z))bad(c.name+' stop not walkable at '+w.x+','+w.z);
const uses=new Set(L.uses.map(u=>u.id));for(const k of['poolbox','fireworks','cocktail','sprinkler','winch','decanter','railing'])if(!uses.has(k))bad('missing interactable '+k);
if(L.uses.filter(u=>u.id==='exit').length<3)bad('expected three exits');
// the dance floor stays porous: at least half of its cells are walkable
{let w=0,n=0;for(let x=-20.2;x<-11.8;x+=.5)for(let z=2.9;z<7.2;z+=.5){n++;if(L.walkable(x,z))w++;}if(w/n<.5)bad('dance floor too crowded: '+w+'/'+n);}
console.log(fails?fails+' FAILED':'all silent contract level checks passed');process.exit(fails?1:0);
