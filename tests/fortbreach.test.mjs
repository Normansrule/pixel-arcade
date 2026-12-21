// FORTRESS BREACH data check: every Blender specialist / gadget part decodes to sane geometry, every specialist's fit
// names parts that exist, every gadget a specialist carries is defined, both rosters are five strong, every bomb site has
// plant spots inside its room, and every hostage extraction point lies outside the building.
//   node tests/fortbreach.test.mjs
import {SG,SG_FITS,SG_SKEL} from '../js/chars3d/siegers.js';
import {OPS,ATK_OPS,DEF_OPS,GAD,WPN,THR,ARM} from '../siege/ops.js';
import {SITES,SPAWNS,BX0,BX1,BZ0,BZ1} from '../siege/level.js';

let fails=0;const fail=m=>{fails++;console.log('FAIL',m);};
const raw=b=>Uint8Array.from(Buffer.from(b,'base64'));
for(const [name,d] of Object.entries(SG)){
 const q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),S=raw(d.s),I=new Uint16Array(raw(d.i).buffer);
 if(q.length!==d.n*3||N.length!==d.n*3||A.length!==d.n||S.length!==d.n)fail(name+' attribute lengths');
 if(I.length%3||I.length<12)fail(name+' index count '+I.length);
 for(const i of I)if(i>=d.n){fail(name+' index out of range');break;}
 for(const s of S)if(s>13){fail(name+' palette slot '+s);break;}
 for(let k=0;k<3;k++)if(!(d.hi[k]>d.lo[k])||!isFinite(d.lo[k])||!isFinite(d.hi[k]))fail(name+' bounds');
 let bad=0;for(let i=0;i<d.n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])/127;if(l<.5||l>1.2)bad++;}if(bad>d.n*.02)fail(name+' normals '+bad);
 let ao=0;for(const a of A)ao+=a;if(ao/d.n<40)fail(name+' AO too dark (mean '+(ao/d.n|0)+')');
 const size=Math.max(...[0,1,2].map(k=>d.hi[k]-d.lo[k]));if(size<.03||size>2.5)fail(name+' size '+size);}
const SLOTS=['torso','hips','head','armU','armF','thigh','shin','boot'];
const fits=new Set();for(const id in OPS)fits.add(OPS[id].fit);fits.add('hostage');
for(const f of fits){const F=SG_FITS[f];if(!F){fail('missing fit '+f);continue;}for(const s of SLOTS)if(!SG[F[s]])fail(f+' '+s+' -> '+F[s]);}
for(const p of['pCharge','pCutter','pRam','pDrone','pShield','pCam','pTrap','pJammer','pWire','pBarricade','pRein','pDefuser','gRifle','gSmg','gSniper','gShotgun','gPistol','gKnife','gNade'])if(!SG[p])fail('missing prop '+p);
for(const k of['UA','LA','TH','SH','neck'])if(!(SG_SKEL[k]>0))fail('skeleton '+k);
if(ATK_OPS.length!==5||DEF_OPS.length!==5)fail('rosters must be 5v5');
for(const id of[...ATK_OPS,...DEF_OPS]){const o=OPS[id];if(!o){fail('op '+id);continue;}
 if(o.side!==(ATK_OPS.includes(id)?'atk':'def'))fail(id+' side');
 if(!GAD[o.gad])fail(id+' gadget '+o.gad);if(!WPN[o.pri]||!WPN[o.sec])fail(id+' weapons');if(!THR[o.util])fail(id+' utility '+o.util);if(!ARM[o.arm])fail(id+' armour');}
if(new Set([...ATK_OPS,...DEF_OPS].map(id=>OPS[id].gad)).size!==10)fail('every specialist should carry a unique gadget');
for(const s of SITES){const [x0,x1,z0,z1]=s.r;for(const [x,z] of s.plant)if(x<x0||x>x1||z<z0||z>z1)fail(s.id+' plant spot outside room '+x+','+z);}
const EXITS=[[0,13.5],[0,-13.5],[-18,0],[17.5,0],[-17,12],[17,-12]];
for(const [x,z] of EXITS)if(!(x<BX0-3||x>BX1+3||z<BZ0-3||z>BZ1+3))fail('exit inside building '+x+','+z);
for(const k in SPAWNS)for(const [x,z] of SPAWNS[k].pts)if(x>BX0&&x<BX1&&z>BZ0&&z<BZ1)fail('attacker spawn inside building '+k);
console.log(fails?fails+' failures':'fortbreach data ok ('+Object.keys(SG).length+' parts, '+fits.size+' fits, '+SITES.length+' sites)');process.exit(fails?1:0);
