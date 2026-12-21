// FRONTLINE OPS checks: every Blender gun part the viewmodel and the world models ask for exists (body groups, mags,
// bolts, pumps, optics), weapon pivots and sight heights are sane, recoil patterns are deterministic, destructible cover
// footprints agree between the level builder and the cover module, and every weapon has a reload.
//   node tests/frontline.test.mjs
import {GUNS} from '../js/chars3d/guns.js';
import {WEAPONS,PRIMARIES,pattern,handling} from '../frontline/guns.js';
import {DCOVER} from '../frontline/cover.js';
import {Level} from '../frontline/world.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const M=GUNS.meta;
for(const id of[...PRIMARIES,'pistol']){const m=M[id];if(!m){fail('no meta for '+id);continue;}
 if(!GUNS[id+'_m'])fail(id+' has no metal body');
 for(const k of['mag','bolt','pump'])if(m[k]&&!GUNS[id+'_'+k])fail(id+' meta names a '+k+' but the part is missing');
 if(!(m.sight>0&&m.sight<.2))fail(id+' sight height '+m.sight);if(!(m.muzzle[1]>.1&&m.muzzle[1]<1.2))fail(id+' muzzle '+m.muzzle);
 const w=WEAPONS[id];if(!w||!(w.reload>0))fail(id+' needs a reload time');if(!w.shell&&!(m.mag))fail(id+' reloads by magazine but has no mag part');}
for(const a of['reddot','holo','acog','supp','comp','vgrip','agrip','laser','shell_p'])if(!GUNS[a])fail('missing attachment '+a);
for(const id of PRIMARIES){const a=pattern(id,7),b=pattern(id,7);if(a[0]!==b[0]||a[1]!==b[1])fail('recoil pattern not deterministic for '+id);
 const h=handling(WEAPONS[id],{grip:1});if(!(h.rec<1))fail('vertical grip should cut recoil on '+id);}
// level builder and cover module agree on footprints
{const L=new Level({half:30});for(const k in DCOVER){const b=L.dest(k,0,0,0),s=DCOVER[k].size;if(Math.abs(b.x1-b.x0-s[0])>1e-6||Math.abs(b.y1-b.y0-s[1])>1e-6||Math.abs(b.z1-b.z0-s[2])>1e-6)fail('footprint mismatch '+k);}}
console.log(fails?fails+' failures':'frontline ok');process.exit(fails?1:0);
