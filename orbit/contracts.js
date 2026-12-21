// ORBIT LAB — contract board: short, randomised jobs for quick sessions (suborbital hops, splashdowns, aero tests,
// orbits, spacewalks, LUNE flybys and landings). Pure JS (no DOM) so the checks run headless in node.
import * as P from './physics.js';
const {VERDA,LUNE}=P;

// Every type: tier = career missions needed, gen(rnd) → params, sub(p) → one-line goal, reward(p) → {funds,pts},
// tpl = suggested rocket, target for the flight, check(F,p) → {done, prog 0..1, step}
export const CTYPES={
 hop:{t:'SUBORBITAL HOP',tier:0,tpl:'hopper',crew:true,
  gen:r=>({alt:[12,20,30,45][r(4)]}),sub:p=>`Reach ${p.alt} km, then come home safely`,reward:p=>({funds:5000+p.alt*160,pts:50+p.alt*2}),
  check:(F,p)=>{const v=F.ves,up=v.stats.maxAlt>=p.alt*1000,home=up&&v.landed&&v.landedOn==='verda'&&!v.destroyed;return{done:home,prog:home?1:up?.6:Math.min(.55,v.stats.maxAlt/(p.alt*1000)*.55),step:up?'Now land or splash down':`Climb to ${p.alt} km`};}},
 splash:{t:'SPLASHDOWN TEST',tier:0,tpl:'hopper',crew:true,
  gen:r=>({alt:[3,6,10][r(3)],v:[7,6,5][r(3)]}),sub:p=>`Climb above ${p.alt} km and splash down in the ocean under ${p.v} m/s`,reward:p=>({funds:4000+p.alt*300+(8-p.v)*600,pts:40+p.alt*3+(8-p.v)*8}),
  check:(F,p)=>{const v=F.ves,up=v.stats.maxAlt>=p.alt*1000,ok=up&&v.landed&&v.splashed&&!v.destroyed&&(v.touch?.v??99)<=p.v;return{done:ok,prog:ok?1:up?.6:Math.min(.55,v.stats.maxAlt/(p.alt*1000)*.55),step:up?`Chute open, splash under ${p.v} m/s`:`Climb above ${p.alt} km`};}},
 aero:{t:'HIGH-SPEED AERO TEST',tier:1,tpl:'hopper',
  gen:r=>({v:[500,650,800][r(3)],h:[18,14,10][r(3)]}),sub:p=>`Exceed ${p.v} m/s below ${p.h} km altitude`,reward:p=>({funds:3000+p.v*8,pts:30+p.v/10|0}),
  check:(F,p)=>{const s=F.ves.stats,best=s.fastLow?.[p.h]||0;return{done:best>=p.v,prog:Math.min(1,best/p.v),step:`Fly fast and low: ${Math.round(best)} / ${p.v} m/s`};}},
 orbit:{t:'ORBIT',tier:2,tpl:'orbiter',
  gen:r=>({pe:[72,90,120,180][r(4)]}),sub:p=>`Reach an orbit with periapsis above ${p.pe} km`,reward:p=>({funds:12000+p.pe*60,pts:120+p.pe/2|0}),
  check:(F,p)=>{const v=F.ves;if(v.body!=='verda'||v.landed||v.destroyed)return{done:false,prog:Math.min(.5,v.stats.maxAlt/(p.pe*1000)*.5),step:'Launch and turn east'};const e=v.orbit(),pe=(e.rp-VERDA.R)/1000;
   return{done:pe>=p.pe&&e.e<1,prog:Math.max(.5,Math.min(1,.5+.5*Math.max(0,pe)/p.pe)),step:`Periapsis ${pe<0?'below ground':pe.toFixed(0)+' km'} → ${p.pe} km`};}},
 eva:{t:'SPACEWALK',tier:2,tpl:'orbiter',crew:true,
  gen:r=>({alt:[75,100,150][r(3)]}),sub:p=>`Go on EVA (V) in a stable orbit above ${p.alt} km`,reward:p=>({funds:9000+p.alt*40,pts:90+p.alt/3|0}),
  check:(F,p)=>{const v=F.ves,ok=(v.stats.evaAlt||0)>=p.alt*1000;return{done:ok,prog:ok?1:v.body==='verda'&&!v.landed&&v.orbit().rp-VERDA.R>70000?.6:.2,step:ok?'':'Reach orbit, then press V'};}},
 flyby:{t:'LUNE FLYBY',tier:3,tpl:'lander',target:'lune',
  gen:r=>({d:[1200,500,150][r(3)]}),sub:p=>`Pass within ${p.d} km of LUNE's surface`,reward:p=>({funds:16000+(1300-p.d)*12,pts:160+(1300-p.d)/8|0}),
  check:(F,p)=>{const m=F.ves.stats.luneMin??Infinity,km=(m-LUNE.R)/1000;return{done:km<=p.d,prog:isFinite(km)?Math.max(.1,Math.min(1,p.d/Math.max(p.d,km))):.05,step:isFinite(km)?`Closest so far ${km<0?0:Math.round(km)} km`:'Plan a transfer (H)'};}},
 landing:{t:'LUNE LANDING',tier:5,tpl:'lander',target:'lune',crew:true,
  gen:r=>({v:[6,4,3][r(3)]}),sub:p=>`Land upright on LUNE under ${p.v} m/s`,reward:p=>({funds:26000+(7-p.v)*2500,pts:260+(7-p.v)*30}),
  check:(F,p)=>{const v=F.ves,ok=!!v.stats.landedLuneOk&&(v.stats.luneTouch??99)<=p.v;return{done:ok,prog:ok?1:v.body==='lune'?.6:v.stats.enteredLune?.4:.1,step:v.body==='lune'?`Touch down under ${p.v} m/s`:'Reach LUNE first'};}},
};
export const TYPES=Object.keys(CTYPES);

// tiny seeded RNG so a board is stable between page loads
export function rng(seed){let s=(seed>>>0)||1;return n=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return n?s%n:s/4294967296;};}
export function makeOffer(tier,seed,avoid=[]){const r=rng(seed);const pool=TYPES.filter(k=>CTYPES[k].tier<=tier);let k=pool[r(pool.length)];
 if(avoid.includes(k)&&pool.length>1)k=pool.filter(x=>!avoid.includes(x))[r(pool.filter(x=>!avoid.includes(x)).length)]||k;
 const T=CTYPES[k],p=T.gen(r);const rw=T.reward(p);return{id:`${k}-${seed>>>0}`,type:k,p,funds:Math.round(rw.funds/100)*100,pts:Math.round(rw.pts)};}
export const describe=c=>({title:CTYPES[c.type].t,sub:CTYPES[c.type].sub(c.p),tpl:CTYPES[c.type].tpl,target:CTYPES[c.type].target||null,crew:!!CTYPES[c.type].crew});
export function check(c,F){try{return CTYPES[c.type].check(F,c.p);}catch(e){return{done:false,prog:0,step:''};}}
// keep the board at n offers; returns the board object (mutated)
export function refill(board,tier,n=4){board.seed=(board.seed||7)>>>0;while(board.offers.length<n){board.seed=(board.seed*1103515245+12345)>>>0;const o=makeOffer(tier,board.seed,board.offers.map(x=>x.type).concat(board.active.map(x=>x.type)));if(!board.offers.some(x=>x.id===o.id))board.offers.push(o);}return board;}
export const newBoard=(seed=7)=>({seed,offers:[],active:[],done:0});
