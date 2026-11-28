// RIVERTOWN — the rival mayor. Plans a block grid out from its highway tunnel, lays the roads round each block, zones it
// by demand, and keeps power, water, schools, fire, police, health and parks up with the town. Difficulty sets how
// often it acts and how well it plans (reserved lots for services, timely power, firefighting, tax and landmarks).
// It works in "west-bank" coordinates and mirrors them for the east bank, so the same plan suits either side.
import {W,H,idx,inb} from './map.js';
import {ROAD,RES,COM,IND,BLD,SERV} from './defs.js';
import {rng,clamp} from './util.js';

export const DIFF=[
 {name:'EASY',  every:4.2,plan:.3,fire:.25,lmMargin:3000,tax:[10,12],power:.35,blocks:.6},
 {name:'NORMAL',every:1.8,plan:.7,fire:.6, lmMargin:1500,tax:[9,10],power:.75,blocks:.8},
 {name:'HARD',  every:.85,plan:1,  fire:1,  lmMargin:600, tax:[9,9],power:1,blocks:1}];
export const NAMES=['Mayor Bramble','Mayor Quill','Mayor Vex'];

export class Mayor{
 constructor(sim,o,diff=1,seed=5){this.s=sim;this.o=o;this.d=DIFF[diff];this.dl=diff;this.r=rng(seed*97+o*13+diff);this.t=4;this.log=[];this.cursor={x:0,z:0,on:0};
  const m=sim.map,e=m.entries[o];this.hz=(e/W)|0;this.blocks=[];this.bi=0;this.parks=0;this.acts=0;
  const vx=[];for(let x=4;x<W/2-1;x+=6)vx.push(x);const hz=this.hz,hs=[];for(let z=hz;z>=1;z-=6)hs.unshift(z);for(let z=hz+6;z<H-2;z+=6)hs.push(z);
  this.vx=vx;this.hs=hs;
  // blocks between consecutive lines (plus the edge strip west of the first vertical)
  const xs=[-1,...vx];for(let a=0;a<xs.length-1;a++)for(let b=0;b<hs.length-1;b++){const x0=xs[a]+1,x1=xs[a+1]-1,z0=hs[b]+1,z1=hs[b+1]-1;
   const cx=(x0+x1)/2,cz=(z0+z1)/2;this.blocks.push({x0,x1,z0,z1,cx,cz,edge:a===0,ave:hs[b]===hz||hs[b+1]===hz,d:Math.hypot(cx-4,(cz-hz)*1.15),done:0,dead:0});}
  // also a final strip between the last vertical and the river
  const lx=vx[vx.length-1];for(let b=0;b<hs.length-1;b++){const z0=hs[b]+1,z1=hs[b+1]-1;this.blocks.push({x0:lx+1,x1:lx+5,z0,z1,cx:lx+3,cz:(z0+z1)/2,edge:false,ave:hs[b]===hz||hs[b+1]===hz,d:Math.hypot(lx+3-4,((z0+z1)/2-hz)*1.15)+2,done:0,dead:0,river:1});}
  this.blocks.sort((a,b)=>a.d-b.d);}
 X(x){return this.o?W-1-x:x;}
 T(x,z){return idx(this.X(x),z);}
 ok(x,z){return inb(this.X(x),z);}
 say(t,x,z){this.log.unshift(t);if(this.log.length>6)this.log.pop();if(x!==undefined){this.cursor.x=Math.round(x);this.cursor.z=Math.round(z);this.cursor.on=1.6;}}
 update(dt){this.t-=dt;this.cursor.on=Math.max(0,this.cursor.on-dt);if(this.t>0)return;this.t=this.d.every*(.75+this.r()*.5);try{this.act();}catch(e){}}
 C(){return this.s.cities[this.o];}
 act(){const s=this.s,C=this.C(),d=this.d,r=this.r;this.acts++;
  // tax policy
  const want=C.funds<1500?d.tax[1]+1:C.funds>25000?d.tax[0]-1:d.tax[0]+(r()<.5?0:d.tax[1]-d.tax[0]);if(r()<.3)C.tax=clamp(want,6,14);
  // fires
  if(r()<d.fire){for(const i of s.zoneList[this.o])if(s.burn[i]>2&&s.cov.fire[i]<.3){const x=i%W,z=(i/W)|0;if(s.extinguish(this.o,i).ok){this.say('called the fire brigade',x,z);return;}}}
  const pop=C.pop;
  // power and water
  if(C.built>2&&C.powUse>C.powCap*(.95-.15*d.plan)&&r()<d.power+.2){if(this.utility())return;}
  if(C.built>10&&C.watUse>C.watCap*(.95-.15*d.plan)&&r()<d.power+.2){if(this.place(C.funds>4500&&pop>1500?'pump':'water','far'))return;}
  // services as the town grows
  const need=[['fire',220],['school',180],['police',380],['clinic',520]];
  for(const[k,p]of need){if(pop>p&&r()<d.plan+.15){const have=this.count(k);if(have<1+Math.floor(pop/(k==='school'?1600:2200))){if(this.place(k,'pop'))return;}}}
  for(const k of['wheel','stadium','uni','tower']){const D=SERV[k];if(C.peakPop>=D.unlock&&!C.lms.includes(k)&&C.funds>D.cost+d.lmMargin&&r()<.6){if(this.place(k,'pop',3))return;}}
  if(pop>120&&this.parks<pop/350&&r()<.5*d.plan+.2){if(this.place(pop>700&&r()<.4&&C.peakPop>=500?'bigpark':r()<.3?'plaza':'park','pop')){this.parks++;return;}}
  // grow: next block, or (when land runs out) lift land value by trading cheap lots for parks and services
  if(this.develop())return;
  if(r()<.25+.5*d.plan){const dz=this.dl>=1?2:1;const opts=[['park',.5],['school',.15],['police',.12],['clinic',.12],['bigpark',.11]];let x=r(),k='park';for(const[q,w]of opts){if((x-=w)<0){k=q;break;}}
   if(SERV[k].unlock&&C.peakPop<SERV[k].unlock)k='park';if(C.funds>SERV[k].cost+(k==='park'?300:2500)&&this.place(k,'pop',dz)){if(k.includes('park'))this.parks++;return;}}
  if(C.funds>15000&&this.d.plan>.5)C.tax=Math.max(7,C.tax-1);}
 count(k){let n=0;for(const b of this.s.blds.values())if(b.own===this.o&&b.def===k)n++;return n;}
 utility(){const C=this.C(),pop=C.pop;let k='wind';if(C.peakPop>=1200&&C.funds>3500&&this.r()<.5)k='solar';else if(pop>260&&C.funds>4200)k='coal';
  if(this.place(k,k==='coal'?'far':'any'))return true;if(k!=='wind'&&this.place('wind','any'))return true;return false;}
 // find a lot for a building: try spots next to connected roads; score by what the building is for
 place(k,mode,dz=0){const s=this.s,D=SERV[k],C=this.C();if(C.funds<D.cost)return false;const r=this.r,sz=D.size;let best=null,bs=-1e9;
  const tries=Math.round(30+90*this.d.plan);
  for(let n=0;n<tries;n++){const x=Math.floor(r()*W),z=Math.floor(r()*H);const i=idx(x,z);if(s.map.own[i]!==this.o||s.rd[i]!==1)continue;
   // anchor so the footprint sits beside the road
   for(const[ax,az]of[[0,0],[-sz+1,0],[0,-sz+1],[-sz+1,-sz+1]]){const X=x+ax,Z=z+az;let p=s.placeCheck(this.o,k,X,Z),doze=0;
    if(!p.ok&&dz&&p.bad&&p.bad.length&&!p.locked&&p.bad.every(j=>j>=0&&s.type[j]>=RES&&s.type[j]<=IND&&s.lvl[j]<=dz)){doze=p.bad.reduce((a,j)=>a+s.lvl[j]+1,0);p={ok:true,tiles:p.tiles};}
    if(!p.ok)continue;
    let sc=r()*2;const cx=X+sz/2,cz=Z+sz/2;
    if(mode==='pop'){const R=D.radius||6;for(let k2=0;k2<14;k2++){const a=k2/14*6.283,rr=R*.55,tx=Math.floor(cx+Math.cos(a)*rr),tz=Math.floor(cz+Math.sin(a)*rr);if(!inb(tx,tz))continue;const j=idx(tx,tz);
      if(s.type[j]>=RES&&s.type[j]<=IND&&s.map.own[j]===this.o)sc+=(s.lvl[j]+1)*(1-(D.cov?s.cov[D.cov][j]:0));}}
    else if(mode==='far'){let rr=0;for(let k2=0;k2<10;k2++){const tx=Math.floor(cx+(r()-.5)*12),tz=Math.floor(cz+(r()-.5)*12);if(inb(tx,tz)&&s.type[idx(tx,tz)]===RES)rr++;}sc-=rr*2;sc+=Math.abs(this.X(x)-0)<8?3:0;}
    for(const j of p.tiles)if(s.type[j]>=RES)sc-=1.5;sc-=doze*2.5;// avoid eating zoned lots
    if(sc>bs){bs=sc;best=[X,Z,doze?p.tiles:null];}}}
  if(!best){// no lot: carve one in the next fresh block
   return false;}
  if(best[2]){const t=best[2].filter(j=>s.type[j]>=RES);const dr=s.doze(this.o,t);if(!dr.ok)return false;}
  const res=s.place(this.o,k,best[0],best[1]);if(res.ok){this.say('built a '+D.name.toLowerCase(),best[0]+sz/2,best[1]+sz/2);return true;}return false;}
 line(x0,z0,x1,z1){const t=[];if(z0===z1){for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++)if(this.ok(x,z0))t.push(this.T(x,z0));}else{for(let z=Math.min(z0,z1);z<=Math.max(z0,z1);z++)if(this.ok(x0,z))t.push(this.T(x0,z));}return t;}
 develop(){const s=this.s,C=this.C(),r=this.r;
  // pick the nearest block not yet done; easy mayors wander a little
  let B=null;for(const b of this.blocks){if(b.done||b.dead)continue;if(this.d.plan<.5&&r()<.25)continue;B=b;break;}
  if(!B){for(const b of this.blocks)if(!b.done&&!b.dead){B=b;break;}}if(!B)return false;
  // roads round the block (each side is one action); skip water and hills; keep only runs touching what exists
  const sides=[[B.x0-1,B.z0-1,B.x1+1,B.z0-1],[B.x0-1,B.z1+1,B.x1+1,B.z1+1],[B.x0-1,B.z0-1,B.x0-1,B.z1+1],[B.x1+1,B.z0-1,B.x1+1,B.z1+1]];
  if(B.edge)sides.splice(2,1);
  for(const[a,b,c,d]of sides){const L=this.line(a,b,c,d).filter(i=>s.roadOK(i,this.o)&&s.map.terr[i]!==1);const need=L.filter(i=>s.type[i]!==ROAD&&s.type[i]!==BLD);
   if(need.length>=1&&L.length>=3){const{cost}=s.roadCost(this.o,need);if(C.funds<cost+200)return true;
    const res=s.buildRoad(this.o,need.filter(i=>s.type[i]<RES||s.lvl[i]===0));if(res.ok){const i=need[need.length>>1];this.say('laid a road',i%W,(i/W)|0);return true;}}}
  // zone the block's interior by demand
  const tiles=[];for(let z=B.z0;z<=B.z1;z++)for(let x=B.x0;x<=B.x1;x++)if(this.ok(x,z)){const i=this.T(x,z);if(s.buildable(i,this.o)&&s.type[i]===0)tiles.push(i);}
  B.done=1;if(tiles.length<6){return true;}
  // reserve a corner lot for later services (good planners only)
  let use=tiles;if(r()<this.d.plan*.75){const rs=new Set();for(let z=B.z0;z<B.z0+2;z++)for(let x=B.x1-1;x<=B.x1;x++)if(this.ok(x,z))rs.add(this.T(x,z));use=tiles.filter(i=>!rs.has(i));}
  if(!use.some(i=>s.rd[i]<=3)){B.done=0;B.dead=(B.tries=(B.tries||0)+1)>3?1:0;return true;}
  const dm=C.dem;let k;
  if(this.d.plan<.5&&r()<.35)k=[RES,COM,IND][(r()*3)|0];
  else{const w={[RES]:dm[RES]+.15,[COM]:dm[COM]+(B.ave?.35:-.05),[IND]:dm[IND]+(B.edge?.4:-.1)-(B.river?.5:0)};k=+Object.keys(w).sort((a,b)=>w[b]-w[a])[0];}
  // mixed blocks: shops along the avenue edge of homes
  const res=s.zone(this.o,k,use);if(res.ok){this.say('zoned '+(k===RES?'homes':k===COM?'shops':'industry'),this.X(B.cx),B.cz);}else B.done=0;return true;}
}
