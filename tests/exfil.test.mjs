// EXFIL data + kit check: every loot table, trader stock, quest and bot gear entry names a real item; quests point at
// real extracts and traders; weapon mods fit real weapons; every raider / patrol / drifter look the game can build uses
// parts that exist in the Blender raid kit; loot props exist; supply pickups cover ammo, med packs and bandages; the
// new med items treat what they claim; insurance and the timed / switch extracts are wired.
//   node tests/exfil.test.mjs
import {ITEMS,WPN,AMMO,LOOT,CONT,TRADERS,QUESTS,GEAR,NAMES,DIFF,VARIANTS,AMMO_OF,mkItem,itemValue,wstats} from '../extract/data.js';
import {RAID,RAID_FITS,RAID_SKEL} from '../js/chars3d/raiders.js';
import {EXTRACTS,POI,SPAWNS} from '../extract/map.js';
import {lookFor} from '../extract/actors.js';
import {SUPPLY} from '../js/kit3d/supplies.js';
import {readFileSync} from 'node:fs';
let fails=0;const bad=m=>{fails++;console.log('  FAIL',m);};const has=id=>!!ITEMS[id];
// loot tables + containers
for(const[t,tab]of Object.entries(LOOT)){if(!CONT[t])bad('loot table without container '+t);for(const e of tab)if(!has(e[0]))bad('loot '+t+' -> '+e[0]);}
for(const tr of TRADERS)for(const[id]of tr.stock)if(!has(id))bad('trader '+tr.id+' sells '+id);
for(const id in ITEMS){const d=ITEMS[id];if(d.c==='weapon'&&!WPN[d.wid])bad('weapon item '+id);if(d.c==='ammo'&&!AMMO[d.ammo])bad('ammo item '+id);if(d.c==='mod')for(const w of d.fits)if(!WPN[w])bad('mod '+id+' fits '+w);}
for(const cal in AMMO_OF)for(const a of AMMO_OF[cal])if(!has(a)||AMMO[a].cal!==cal)bad('ammo of '+cal);
// quests
const ex=new Set(EXTRACTS.map(e=>e.id)),trs=new Set(TRADERS.map(t=>t.id)),qid=new Set(QUESTS.map(q=>q.id));
for(const q of QUESTS){if(!trs.has(q.tr))bad('quest trader '+q.id);if(q.req&&!qid.has(q.req))bad('quest req '+q.id);if(q.item&&!has(q.item))bad('quest item '+q.id);if(q.item2&&!has(q.item2))bad('quest item2 '+q.id);
 if(q.type==='extract'&&!ex.has(q.ex))bad('quest extract '+q.id+' -> '+q.ex);if(q.type==='kill'&&q.fac!=='*'&&!GEAR[q.fac])bad('quest faction '+q.id);for(const[id]of q.rw.items||[])if(!has(id))bad('quest reward '+q.id+' '+id);}
if(!QUESTS.some(q=>q.fac==='raider'))bad('no rival raider task');
// extracts: the classic five + timed + switch, each with a condition kind
for(const id of['tunnel','boat','gate','flare','train','culvert'])if(!ex.has(id))bad('missing extract '+id);
if(EXTRACTS.find(e=>e.id==='train').kind!=='timed'||EXTRACTS.find(e=>e.id==='culvert').kind!=='switch'||EXTRACTS.find(e=>e.id==='boat').kind!=='pay')bad('extract kinds');
// bot gear: three factions x four tiers, every pick a real item
for(const fac of['drifter','patrol','raider']){if(!NAMES[fac]||NAMES[fac].length<8)bad('names '+fac);if(!GEAR[fac]||GEAR[fac].length!==DIFF.length)bad('gear tiers '+fac);
 for(const t of GEAR[fac]||[])for(const k of['w','a','h','b'])for(const[id]of t[k])if(id&&!has(id))bad('gear '+fac+' '+id);}
// raid kit: every outfit + every look the game can assemble resolves to real parts
const parts=new Set(Object.keys(RAID));
for(const[name,fit]of Object.entries(RAID_FITS))for(const[slot,p]of Object.entries(fit))if(p&&!parts.has(p))bad('fit '+name+' '+slot+' '+p);
for(const[name,k]of Object.entries(RAID)){if(!k.n||!k.p||!k.i)bad('empty part '+name);const s=Buffer.from(k.s,'base64');if(s.length!==k.n)bad('slot count '+name);if(Math.max(...s)>13)bad('slot range '+name);
 const a=Buffer.from(k.a,'base64');if(a.length!==k.n)bad('ao count '+name);}
for(const p of['pWeaponCase','pSafe','pDuffel','pMedCase','pAmmoCan','packAssault','packHauler','packSling','packRuck'])if(!parts.has(p))bad('missing kit part '+p);
if(!(RAID_SKEL.UA>0&&RAID_SKEL.neck>0))bad('skeleton');
const arm=[null,'vest2','vest3','vest4','vest5','vest6'],hel=[null,'hlm2','hlm3','hlm4','hlm5'],bag=[null,'bag1','bag2','bag3','bag4'];let looks=0;const heads=new Set();
for(const fac of['drifter','patrol','raider'])for(const a of arm)for(const h of hel)for(const b of bag)for(let r=0;r<4;r++){let s=r*.27+.05;const rnd=()=>(s=(s*7.31+.13)%1);const L=lookFor(fac,a,h,b,rnd);looks++;heads.add(L.fit.head);
 for(const[slot,p]of Object.entries(L.fit))if(p&&!parts.has(p))bad('look '+fac+' '+slot+' '+p);if(h==='hlm4'&&fac!=='drifter'&&L.fit.head!=='rdNvg')bad('NVG helmet look');if(b&&!L.fit.pack)bad('bag without pack '+fac+' '+b);}
if(heads.size<8)bad('too few head variants '+heads.size);
// map points + supplies
for(const p of[...POI,...SPAWNS,...EXTRACTS])if(Math.abs(p.x)>130||Math.abs(p.z)>112)bad('point off map '+(p.n||p.id));
for(const k of['ammo','med','bandage'])if(!SUPPLY[k])bad('supply kind '+k);
const game=readFileSync(new URL('../extract/game.js',import.meta.url),'utf8');
for(const s of['makeSupplies(','takeSupply','insCost','throwSwitch','trains:','botLootCont','botExtract','window.EXFIL','postButton(','addRound(','saveBest('])if(!game.includes(s))bad('game.js lacks '+s);
const html=readFileSync(new URL('../extract/index.html',import.meta.url),'utf8');if(!html.includes('← ARCADE')||!html.includes('id="post"'))bad('arcade link / post button');
// meds: tourniquet + trauma kit treat heavy bleeding, bandage does not
if(ITEMS.tq.med!=='tq'||!ITEMS.trauma.heavy||ITEMS.band.heavy)bad('bleed meds');
for(const v of['night','storm'])if(!VARIANTS.some(x=>x.id===v))bad('variant '+v);
// a modded weapon values its parts, and an ARK with a quad mag holds 60
const w=mkItem('ark');w.mods.mag=mkItem('ark60');if(wstats(w).mag!==60||itemValue(w)<=ITEMS.ark.v)bad('weapon mods');
console.log(looks+' looks, '+Object.keys(RAID).length+' kit parts, '+heads.size+' head variants');
console.log(fails?fails+' FAILED':'all exfil checks passed');process.exit(fails?1:0);
