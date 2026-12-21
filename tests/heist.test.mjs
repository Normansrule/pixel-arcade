// HALCYON HEIST level check: for both jobs, the street start can reach the vault/safe drill site, both escape routes
// (alley van and storm drain), the camera junction box and every guard waypoint on the nav grid; police cruiser
// footprints start switched off and sit on road or alley; street furniture stays on the pavement.
//   node tests/heist.test.mjs
import {MAPS,Level} from '../heist/level.js';
let fails=0;const bad=m=>{fails++;console.log('  FAIL',m);};
for(const d of MAPS){const L=new Level(d);console.log(d.id);const s=L.P(d.start);
 const reach=(x,z,what)=>{if(!L.path(s.x,s.z,x,z))bad(what+' unreachable');};
 for(const k of['van','alt']){const r=d[k];if(!r){bad('missing route '+k);continue;}const p=L.P(r.door);reach(p.x,p.z,k+' door');
  const z=r.zone;if(z[0]>z[2]||z[1]>z[3])bad(k+' zone inverted');}
 if(d.alt&&!'ra'.includes(L.at(...d.alt.door)))bad('drain not on road/alley');
 const j=d.junction;if(!j)bad('no junction box');else{if(L.chAt(j[0],j[1])!=='w')bad('junction box not on a wall');reach(j[0],j[1]+.6,'junction box');}
 for(const g of d.guards)for(const w of g.route){const p=L.P(w);reach(p.x,p.z,'guard waypoint '+w);}
 if(L.vault){reach(L.vault.x,L.vault.z+1.2,'vault drill site');}else if(L.safe){reach(L.safe.x,L.safe.z1+.8,'safe');}
 if((L.pcarBoxes||[]).length!==(d.pcars||[]).length)bad('cruiser boxes missing');
 for(const b of L.pcarBoxes){if(L.collOK[b.i]||L.rayOK[b.i])bad('cruiser box live before the alarm');}
 for(const[c,r]of d.pcars)if(!'ra'.includes(L.at(c,r)))bad('cruiser off the road at '+c+','+r);
 for(const[k,c,r]of d.dress)if(L.at(c,r)!=='s')bad(k+' not on the pavement at '+c+','+r);}
console.log(fails?fails+' FAILED':'all heist level checks passed');process.exit(fails?1:0);
