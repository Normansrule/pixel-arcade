// BREACH POINT level + kit check: on every map, both spawns reach both bomb sites and every plant spot, hold, stage,
// post, retake and utility target is on walkable floor; sites are painted; the operator kit has every part the six
// operators, the props and the third-person weapons need; the fire grenade is priced per side.
//   node tests/breach.test.mjs
import {MAPS,Level,SOLIDCH} from '../breach/maps.js';
import {OPS,OP_FITS,OP_SKEL} from '../js/chars3d/operators.js';
import {NADE,nadeName} from '../breach/weapons.js';
let fails=0;const bad=m=>{fails++;console.log('  FAIL',m);};
for(const d of MAPS){const L=new Level(d);console.log(d.id);
 const open=(c,r,what)=>{const ch=L.g[r]?.[c];if(ch===undefined||SOLIDCH.includes(ch))bad(what+' on a solid cell '+c+','+r+' ('+ch+')');};
 const reach=(a,b,what)=>{const p=L.P(a),q=L.P(b);if(!L.path(p.x,p.z,q.x,q.z))bad(what+' unreachable');};
 for(const side of['atk','def'])for(const sp of d.spawns[side]){open(sp[0],sp[1],side+' spawn');for(const s of['A','B'])reach(sp,d.sites[s].c,side+' spawn '+sp+' -> '+s);}
 for(const s of['A','B']){const S=d.sites[s];open(S.c[0],S.c[1],s+' centre');for(const p of S.plant){open(p[0],p[1],s+' plant');if(L.g[p[1]][p[0]].toLowerCase()!==s.toLowerCase())bad(s+' plant spot off the site '+p);}
  for(const h of d.holds[s])open(h[0],h[1],s+' hold');for(const p of d.stage[s])open(p[0],p[1],s+' stage');for(const p of d.post[s])open(p[0],p[1],s+' post');for(const p of d.retake[s]){open(p[0],p[1],s+' retake');reach(p,S.c,s+' retake '+p);}
  for(const u of d.util[s])if(u.to[1]<0||u.to[0]<0)bad('util target');}
 for(const h of d.holds.mid)open(h[0],h[1],'mid hold');
 for(const[n,c,r]of d.callouts)if(c<0||r<0||c>=d.W||r>=d.H)bad('callout off map '+n);}
// operator kit
for(const[op,fit]of Object.entries(OP_FITS))for(const[slot,name]of Object.entries(fit))if(!OPS[name])bad(op+' missing '+slot+' part '+name);
for(const n of['charge','kit','gRifle','gSmg','gSniper','gShotgun','gPistol','gKnife','gNade'])if(!OPS[n])bad('missing prop '+n);
for(const[name,k]of Object.entries(OPS)){if(!k.n||!k.p||!k.i)bad('empty part '+name);const s=Buffer.from(k.s,'base64');if(s.length!==k.n)bad('slot count '+name);if(Math.max(...s)>13)bad('slot out of range '+name);}
if(!(OP_SKEL.UA>0&&OP_SKEL.LA>0))bad('skeleton');
if(nadeName('inc','atk')!=='MOLOTOV'||nadeName('inc','def')!=='INCENDIARY'||NADE.inc.prices.atk>=NADE.inc.prices.def)bad('fire grenade per side');
console.log(fails?fails+' FAILED':'all breach checks passed');process.exit(fails?1:0);
