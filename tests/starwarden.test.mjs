// STARWARDEN data check: the Blender guardian/alien kit (js/chars3d/wardens.js) decodes cleanly and its rigs name real
// parts, every exotic has a sculpted model with a muzzle, loot rolls respect rarity tiers and ammo types, and each strike
// map has map pickups (ammo racks + life fonts), a public event site and drone waves.
//   node tests/starwarden.test.mjs
import {WARDENS} from '../js/chars3d/wardens.js';
import {AMMO,ammoOf,ARCH,EXO,RAR,PERKS,makeItem,wstats} from '../looter/loot.js';
import {DEST,buildLevel} from '../looter/level.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const b64len=s=>Buffer.from(s,'base64').length;
const {parts,meta}=WARDENS;

// packed parts: positions (3×int16), int8 normals, AO, three masks, Uint16 triangle indices
for(const[k,d]of Object.entries(parts)){const nv=b64len(d.p)/6;
 if(!(nv>0)||nv!==Math.floor(nv)){fail(k+' positions');continue;}
 if(b64len(d.N)!==nv*3)fail(k+' normals');if(b64len(d.a)!==nv)fail(k+' ao');
 for(const m of['m','e','c'])if(d[m]&&b64len(d[m])!==nv)fail(k+' mask '+m);
 const idx=new Uint16Array(Uint8Array.from(Buffer.from(d.i,'base64')).buffer);if(!idx.length||idx.length%3||idx.some(i=>i>=nv))fail(k+' indices');
 if(nv>6000)fail(k+' too heavy ('+nv+' verts)');}

// rigs: three guardian classes with distinct helmets/chest pieces, four alien bodies
const R=meta.rig;for(const b of['guardian','grunt','captain','brute','drone'])if(!R[b])fail('rig '+b);
const cls=R.guardian&&R.guardian.classes||{};
if(Object.keys(cls).join()!=='strider,bulwark,seer')fail('guardian classes '+Object.keys(cls));
const helms=new Set(Object.values(cls).map(c=>c.helm));if(helms.size!==3)fail('each class needs its own helmet');
for(const[c,v]of Object.entries(cls))for(const[slot,p]of Object.entries(v)){for(const n of[].concat(p))if(typeof n==='string'&&!parts[n])fail(c+'.'+slot+' -> missing part '+n);}
for(const b of['grunt','captain','brute','drone']){const r=R[b];for(const n of Object.values(r.parts||{}).flat())if(typeof n==='string'&&!parts[n])fail(b+' rig -> missing part '+n);}
for(const n of meta.cloth||[])if(!parts[n])fail('cloth part '+n);

// exotics: every exotic weapon has a model and a muzzle in front of the grip
for(const x of Object.keys(EXO)){if(!parts['x_'+x])fail('exotic model x_'+x);const mz=meta.muzzle['x_'+x];if(!mz||!(mz[2]<-.2))fail('exotic muzzle x_'+x);}

// loot: rarity tiers carry more perks, ammo types map every archetype
const perkN=[0,1,2,3].map(r=>{let n=0;for(let i=0;i<40;i++)n+=makeItem({r,p:100}).k.length;return n/40;});
if(!(perkN[0]<=perkN[1]&&perkN[1]<=perkN[2]))fail('perk counts by rarity '+perkN.map(v=>v.toFixed(1)));
for(const r of[0,1,2,3])for(let i=0;i<30;i++){const it=makeItem({r,p:110});for(const k of it.k)if(!PERKS[k])fail('unknown perk '+k);
 if(r===3&&!EXO[it.x])fail('exotic roll without an exotic id');const st=wstats(it);if(!(st.mag>0&&st.res>=0))fail('wstats '+it.a);}
for(const a of Object.keys(ARCH))if(!AMMO[ammoOf(a)])fail('ammo type for '+a);
if(ammoOf('rocket')!=='hvy'||ammoOf('auto')!=='pri'||ammoOf('snipe')!=='spe')fail('ammo mapping');
if(RAR.length!==4)fail('four rarity tiers');

// maps: pickups, event site, drones in the waves
for(const dest of DEST){const D=buildLevel(dest);const id=dest.id||dest.name;
 const ammo=D.caches.filter(c=>c[2]==='ammo').length,hp=D.caches.filter(c=>c[2]==='hp').length;
 if(ammo<4||hp<3)fail(id+' map pickups ammo '+ammo+' hp '+hp);
 const b=D.W.bounds;for(const c of D.caches)if(!(c[0]>=b[0]&&c[0]<=b[1]&&c[1]>=b[2]&&c[1]<=b[3]))fail(id+' cache out of bounds');
 if(!D.event)fail(id+' public event site');
 if(!D.waves.some(w=>w.spawns.some(s=>s[2]==='drone')))fail(id+' waves have no drones');}

console.log(fails?fails+' failures':`starwarden ok (${Object.keys(parts).length} kit parts, ${Object.keys(EXO).length} exotics, ${DEST.length} strikes)`);process.exit(fails?1:0);
