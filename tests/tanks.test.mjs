// IRONCLAD armour check: penetration chance follows plate thickness, impact angle and range (side > front, angled <
// flat, AP ricochets past 70°, long range loses AP pen), every gun carries AP/HE/smoke, every
// map has a default time of day and the time-of-day palettes give finite light.
//   node tests/tanks.test.mjs
import * as THREE from '../vendor/three.module.min.js';
import {HULLS,TURRETS,MODS,hullStats,turretStats} from '../tanks/tanks.js';
import {penChance,plateAt} from '../tanks/combat.js';
import {MAPS,DEFAULT_TOD,THEME} from '../tanks/maps.js';
import {TODS,todState} from '../tanks/sky.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const shooter=id=>({T:turretStats(TURRETS.find(t=>t.id===id),0)});
const target=hull=>{const H=hullStats(HULLS.find(h=>h.id===hull),0),T=turretStats(TURRETS[0],0);
 return{H,T,lo:{hull},tRel:0,d:{turZ:0,sc:1,y0:.3},armour(part,face){const i=face==='front'?0:face==='side'?1:face==='rear'?2:3;return part==='turret'?T.arm[i]*H.tarm:H.arm[i];}};};
// a hit on a hull plate whose local normal is n, struck by a shell travelling along dir
const hit=(t,n,dir,y=.8)=>{const h={tank:t,part:'hull',n:n.clone().normalize(),ln:n.clone().normalize(),lp:V(0,y,0)};return[h,dir.clone().normalize()];};
const chance=(gun,hull,n,dir,dist=100,kind='ap')=>{const[h,d]=hit(target(hull),n,dir);return penChance(shooter(gun),kind,h,d,dist);};

// face classification + effective thickness
{const t=target('bulwark');const[h,d]=hit(t,V(0,0,1),V(0,0,-1));const p=plateAt(h,d);if(p.face!=='front'||p.thick!==95)fail('front plate '+p.face+' '+p.thick);
 const[h2,d2]=hit(t,V(1,0,0),V(-1,0,0));const p2=plateAt(h2,d2);if(p2.face!=='side'||p2.thick!==55)fail('side plate '+p2.face+' '+p2.thick);}
// side shots beat front shots; lance beats talon; the heavy front stops the autocannon
{const f=chance('lance','bulwark',V(0,0,1),V(0,0,-1)),s=chance('lance','bulwark',V(1,0,0),V(-1,0,0));if(!(s>=f))fail('side should be easier than front');
 if(chance('talon','behemoth',V(0,0,1),V(0,0,-1))>0)fail('talon AP should not pen behemoth front');
 if(chance('lance','kestrel',V(0,0,1),V(0,0,-1))<.99)fail('lance should always pen kestrel front');
 if(!(chance('talon','kestrel',V(1,0,0),V(-1,0,0))>.9))fail('talon should pen kestrel side');}
// angling: the same plate struck at 55° is harder than flat; past 70° AP ricochets
{const a0=chance('maul','bulwark',V(0,0,1),V(0,0,-1)),a55=chance('maul','bulwark',V(0,0,1),V(Math.sin(.96),0,-Math.cos(.96)));
 if(!(a55<a0))fail('angled plate should be harder: '+a0+' vs '+a55);
 if(chance('maul','bulwark',V(0,0,1),V(Math.sin(1.3),0,-Math.cos(1.3)))!==0)fail('75° AP should ricochet');}
// range: AP loses penetration at long range
{const near=chance('maul','behemoth',V(0,0,1),V(0,0,-1),50),far=chance('maul','behemoth',V(0,0,1),V(0,0,-1),650);if(!(far<=near))fail('AP should lose pen with range');}
// data sanity
for(const T of TURRETS){for(const k of['ap','he','smoke'])if(!T.shells[k]||!(T.shells[k].n>0)||!(T.shells[k].speed>0))fail(T.id+' shell '+k);if(!(T.shells.ap.pen>T.shells.he.pen))fail(T.id+' AP should out-pen HE');}
for(const H of HULLS){if(H.arm.length!==4||H.arm.some(v=>!(v>0)))fail(H.id+' armour');if(!(H.arm[0]>H.arm[1]&&H.arm[1]>=H.arm[2]))fail(H.id+' front>side>=rear');}
for(const m of MODS)if(!(m.hp>0&&m.fix>0&&m.n&&m.s))fail('module '+m.k);
for(const m of MAPS){if(!DEFAULT_TOD[m.id])fail('no time of day for '+m.id);
 for(const {id} of TODS){const S=todState(THEME[m.id],id,.5);if(![S.sunI,S.hemi[2],S.fogD,S.exp].every(Number.isFinite)||!Number.isFinite(S.sunDir.y))fail('tod '+m.id+'/'+id);}}
if(MAPS[0].id!=='fields')fail('fields should be the first map');
console.log(fails?fails+' failures':`tanks ok (${HULLS.length} hulls, ${TURRETS.length} guns, ${MAPS.length} maps × ${TODS.length} times of day)`);process.exit(fails?1:0);
