// RIVERTOWN — the city simulation. One shared grid, two towns (0 = you, west bank; 1 = rival, east bank).
// Roads link zones to the highway; zones grow by demand, land value, power and water; services cover a radius;
// a monthly budget books taxes against upkeep; fires, festivals and grants keep things moving.
// The renderer and sound read sim.ev (events) and sim.dirty (changed tiles) each frame and clear them.
import {W,H,N,LAND,WATER,HILL,SAND,idx,inb,genMap} from './map.js';
import {EMPTY,ROAD,RES,COM,IND,BLD,POP_R,JOB_C,JOB_I,COST,SERV,COVS,LM_IDS} from './defs.js';
import {rng,hash2,clamp} from './util.js';

export const MONTH=10;// real seconds per game month
const TICK=.2;
const N4=[[1,0],[-1,0],[0,1],[0,-1]];

class City{
 constructor(o){this.o=o;this.funds=20000;this.tax=9;this.pop=0;this.jobsC=0;this.jobsI=0;this.workers=0;this.dem={2:1,3:.2,4:.4};
  this.happy=60;this.powCap=0;this.powUse=0;this.watCap=0;this.watUse=0;this.ledger=null;this.last=null;this.hist=[];this.lms=[];
  this.festival=0;this.tourism=0;this.edu=0;this.counts={2:0,3:0,4:0};this.built=0;this.fires=0;this.burned=0;this.roads=0;this.bridges=0;
  this.unemp=0;this.blackout=false;this.dry=false;this.goal=0;this.goalsDone=0;this.peakPop=0;this.month=0;this.spent=0;}
}

export class Sim{
 constructor(seed=1){
  this.seed=seed;this.map=genMap(seed);this.r=rng(seed*31+7);
  const n=N;this.type=new Uint8Array(n);this.lvl=new Uint8Array(n);this.tree=new Uint8Array(n);this.bid=new Int16Array(n).fill(-1);
  this.vari=new Uint16Array(n);this.pow=new Uint8Array(n);this.wat=new Uint8Array(n);this.burn=new Float32Array(n);this.cons=new Float32Array(n);
  this.rconn=new Uint8Array(n);this.rd=new Uint8Array(n).fill(255);this.lv=new Float32Array(n);this.poll=new Float32Array(n);this.crime=new Float32Array(n);
  this.traffic=new Float32Array(n);this.happyT=new Float32Array(n);this.wdist=new Float32Array(n);this.ext=new Float32Array(n);
  this.cov={};for(const k of COVS)this.cov[k]=new Float32Array(n);
  this.blds=new Map();this.nextId=1;this.cities=[new City(0),new City(1)];
  this.t=0;this.acc=0;this.monthT=0;this.fieldT=0;this.month=0;this.ev=[];this.dirty=new Set();this.netDirty=true;this.fieldsDirty=true;this.undo=null;
  this.zoneList=[[],[]];this.zlDirty=true;
  const m=this.map;
  for(let i=0;i<n;i++){this.vari[i]=(hash2(i,7,seed)*65535)|0;
   const t=m.terr[i];if((t===LAND&&m.forest[i]>.58)||(t===HILL&&m.forest[i]>.36)||(t===SAND&&m.forest[i]>.74))this.tree[i]=1+((hash2(i,3,seed)*3)|0);
   else if(t===LAND&&hash2(i,11,seed)<.025)this.tree[i]=1;}
  for(const i of m.roads){this.type[i]=ROAD;this.tree[i]=0;}
  // keep a clear apron around the highway mouths so the first roads are easy
  for(const e of m.entries){const ex=e%W,ez=(e/W)|0;for(let dz=-3;dz<=3;dz++)for(let dx=-4;dx<=4;dx++){const x=ex+dx,z=ez+dz;if(inb(x,z))this.tree[idx(x,z)]=0;}}
  // distance to water (waterfront bonus)
  this.wdist.fill(99);const q=[];for(let i=0;i<n;i++)if(m.terr[i]===WATER){this.wdist[i]=0;q.push(i);}
  for(let h=0;h<q.length;h++){const i=q[h],x=i%W,z=(i/W)|0;for(const[dx,dz]of N4){const X=x+dx,Z=z+dz;if(!inb(X,Z))continue;const j=idx(X,Z);if(this.wdist[j]>this.wdist[i]+1){this.wdist[j]=this.wdist[i]+1;q.push(j);}}}
  this.recalcNet();this.recalcFields();
 }
 // ---------- queries ----------
 owner(i){return this.map.own[i];}
 isWater(i){return this.map.terr[i]===WATER;}
 buildable(i,o){const m=this.map;return m.own[i]===o&&m.terr[i]!==WATER&&m.terr[i]!==HILL;}
 roadOK(i,o){const m=this.map;if(m.terr[i]===HILL||m.sea[i])return false;if(m.terr[i]===WATER)return m.own[i]===o||m.own[i]===-1;return m.own[i]===o;}
 city(o){return this.cities[o];}
 // ---------- tile edits ----------
 mark(i){this.dirty.add(i);}
 setTile(i,type,lvl=0){if(this.type[i]===ROAD||type===ROAD)this.netDirty=true;if(this.type[i]>=RES&&this.type[i]<=IND||type>=RES&&type<=IND)this.zlDirty=true;
  this.type[i]=type;this.lvl[i]=lvl;this.burn[i]=0;this.mark(i);this.fieldsDirty=true;}
 snap(tiles){return tiles.map(i=>[i,this.type[i],this.lvl[i],this.tree[i],this.bid[i]]);}
 pushUndo(o,tiles,cost,extra={}){this.undo={o,t:this.t,snap:this.snap(tiles),cost,...extra};}
 doUndo(o){const u=this.undo;if(!u||u.o!==o||this.t-u.t>20)return false;
  if(u.added)for(const id of u.added)this.removeBld(id,true);
  for(const[i,ty,lv,tr]of u.snap){this.setTile(i,ty,lv);this.tree[i]=tr;this.bid[i]=-1;}
  if(u.removed)for(const b of u.removed)this.addBld(b.def,b.x,b.z,b.own,b.id);
  this.cities[o].funds+=u.cost;this.undo=null;this.ev.push({k:'undo',o});return true;}
 pay(o,c){const C=this.cities[o];if(C.funds<c)return false;C.funds-=c;C.spent+=c;return true;}
 // road along a list of tiles (already a connected path)
 roadCost(o,tiles){let c=0,ok=[];for(const i of tiles){if(!this.roadOK(i,o)){ok.push(false);continue;}const t=this.type[i];
   if(t===ROAD){ok.push(true);continue;}if(t===BLD){ok.push(false);continue;}
   c+=this.isWater(i)?COST.bridge:COST.road;if(t>=RES&&t<=IND)c+=COST.doze+this.lvl[i]*15;if(this.tree[i])c+=COST.tree;ok.push(true);}
  return{cost:c,ok};}
 buildRoad(o,tiles){const{cost,ok}=this.roadCost(o,tiles);if(!ok.some(v=>v))return{ok:false,msg:'Can\'t build there'};
  const C=this.cities[o];if(C.funds<cost)return{ok:false,msg:'Not enough money'};
  const ch=tiles.filter((i,k)=>ok[k]&&this.type[i]!==ROAD);if(!ch.length)return{ok:false,msg:'Already a road'};
  this.pushUndo(o,ch,cost);this.pay(o,cost);
  for(const i of ch){this.setTile(i,ROAD);this.tree[i]=0;}
  this.ev.push({k:'road',o,tiles:ch,cost});return{ok:true,cost,n:ch.length};}
 zoneCost(o,z,tiles){let c=0,ok=[];for(const i of tiles){const t=this.type[i];const good=this.buildable(i,o)&&(t===EMPTY||(t>=RES&&t<=IND&&t!==z));ok.push(good);
   if(good){c+=COST.zone;if(t>=RES&&t<=IND)c+=this.lvl[i]*15;}}return{cost:c,ok};}
 zone(o,z,tiles){const{cost,ok}=this.zoneCost(o,z,tiles);const ch=tiles.filter((i,k)=>ok[k]);if(!ch.length)return{ok:false,msg:'Nothing to zone there'};
  if(!this.pay(o,cost))return{ok:false,msg:'Not enough money'};this.pushUndo(o,ch,cost);
  for(const i of ch){this.setTile(i,z,0);this.cons[i]=0;}
  this.ev.push({k:'zone',o,z,tiles:ch,cost});return{ok:true,cost,n:ch.length};}
 dozeCost(o,tiles){let c=0,ok=[],ids=new Set();for(const i of tiles){const t=this.type[i];let good=false;
   if(this.map.own[i]===o||(this.map.own[i]===-1&&t===ROAD&&!this.map.roads.includes(i))){if(t===BLD){ids.add(this.bid[i]);good=true;}
    else if(t===ROAD){good=!this.map.roads.includes(i);if(good)c+=COST.doze;}else if(t>=RES){good=true;c+=COST.doze+this.lvl[i]*12;}else if(this.tree[i]){good=true;c+=COST.tree;}}
   ok.push(good);}
  for(const id of ids){const b=this.blds.get(id);if(b)c+=Math.round(SERV[b.def].size*SERV[b.def].size*20);}
  return{cost:c,ok,ids};}
 doze(o,tiles){const{cost,ok,ids}=this.dozeCost(o,tiles);let ch=tiles.filter((i,k)=>ok[k]);if(!ch.length)return{ok:false,msg:'Nothing to clear'};
  if(!this.pay(o,cost))return{ok:false,msg:'Not enough money'};
  const all=new Set(ch);for(const id of ids){const b=this.blds.get(id);if(b)for(const i of this.foot(b))all.add(i);}
  const removed=[...ids].map(id=>this.blds.get(id)).filter(Boolean).map(b=>({...b}));
  this.pushUndo(o,[...all],cost,{removed});
  for(const id of ids)this.removeBld(id);
  for(const i of ch){if(this.type[i]!==EMPTY&&this.type[i]!==BLD)this.setTile(i,EMPTY);else if(this.tree[i]){this.tree[i]=0;this.mark(i);}}
  this.ev.push({k:'doze',o,tiles:[...all],cost});return{ok:true,cost};}
 foot(b){const s=SERV[b.def].size,r=[];for(let dz=0;dz<s;dz++)for(let dx=0;dx<s;dx++)r.push(idx(b.x+dx,b.z+dz));return r;}
 placeCheck(o,def,x,z){const D=SERV[def];if(!D)return{ok:false,msg:'?'};const C=this.cities[o],s=D.size;let cost=D.cost,tiles=[],bad=[];
  if(D.unlock&&C.peakPop<D.unlock)return{ok:false,msg:'Unlocks at '+D.unlock.toLocaleString()+' citizens',cost,tiles,bad,locked:true};
  if(D.lm&&C.lms.includes(def))return{ok:false,msg:'Already built',cost,tiles,bad};
  for(let dz=0;dz<s;dz++)for(let dx=0;dx<s;dx++){const X=x+dx,Z=z+dz;if(!inb(X,Z)){bad.push(-1);continue;}const i=idx(X,Z);tiles.push(i);
   const t=this.type[i];if(!this.buildable(i,o)||t===ROAD||t===BLD||(t>=RES&&this.lvl[i]>0))bad.push(i);else if(this.tree[i])cost+=COST.tree;}
  if(bad.length)return{ok:false,msg:'Needs clear land',cost,tiles,bad};
  if(C.funds<cost)return{ok:false,msg:'Not enough money',cost,tiles,bad};
  return{ok:true,cost,tiles,bad};}
 place(o,def,x,z){const p=this.placeCheck(o,def,x,z);if(!p.ok)return p;this.pay(o,p.cost);
  const prev=this.snap(p.tiles);const id=this.addBld(def,x,z,o);this.undo={o,t:this.t,snap:prev,cost:p.cost,added:[id]};
  this.ev.push({k:'place',o,def,x,z,id,cost:p.cost});return{ok:true,cost:p.cost,id};}
 addBld(def,x,z,o,id){id=id||this.nextId++;this.nextId=Math.max(this.nextId,id+1);const b={id,def,x,z,own:o,active:false,t0:this.t};this.blds.set(id,b);
  for(const i of this.foot(b)){this.setTile(i,BLD);this.bid[i]=id;this.tree[i]=0;}
  const D=SERV[def];if(D.lm&&!this.cities[o].lms.includes(def))this.cities[o].lms.push(def);this.fieldsDirty=true;return id;}
 removeBld(id,quiet){const b=this.blds.get(id);if(!b)return;for(const i of this.foot(b)){this.setTile(i,EMPTY);this.bid[i]=-1;}
  this.blds.delete(id);const L=this.cities[b.own].lms,k=L.indexOf(b.def);if(k>=0)L.splice(k,1);this.ev.push({k:'unbld',id,quiet});}
 // ---------- networks and fields ----------
 recalcNet(){const n=N,m=this.map,rc=this.rconn;rc.fill(0);const q=[];
  for(const e of m.entries)if(this.type[e]===ROAD){rc[e]=1;q.push(e);}
  for(let h=0;h<q.length;h++){const i=q[h],x=i%W,z=(i/W)|0;for(const[dx,dz]of N4){const X=x+dx,Z=z+dz;if(!inb(X,Z))continue;const j=idx(X,Z);if(!rc[j]&&this.type[j]===ROAD){rc[j]=1;q.push(j);}}}
  const rd=this.rd;rd.fill(255);const q2=[];for(let i=0;i<n;i++)if(rc[i]){rd[i]=0;q2.push(i);}
  for(let h=0;h<q2.length;h++){const i=q2[h],x=i%W,z=(i/W)|0;if(rd[i]>=4)continue;for(const[dx,dz]of N4){const X=x+dx,Z=z+dz;if(!inb(X,Z))continue;const j=idx(X,Z);
   if(rd[j]>rd[i]+1&&this.type[j]!==ROAD&&m.terr[j]!==WATER){rd[j]=rd[i]+1;q2.push(j);}}}
  for(const C of this.cities){C.roads=0;C.bridges=0;}
  for(let i=0;i<n;i++)if(this.type[i]===ROAD){const o=m.own[i];if(o>=0){this.cities[o].roads++;if(m.terr[i]===WATER)this.cities[o].bridges++;}}
  this.netDirty=false;this.zlDirty=true;}
 boxSum(src,r,out){// integral-image box sum of radius r
  const S=new Float32Array((W+1)*(H+1));for(let z=0;z<H;z++){let row=0;for(let x=0;x<W;x++){row+=src[z*W+x];S[(z+1)*(W+1)+x+1]=S[z*(W+1)+x+1]+row;}}
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){const x0=Math.max(0,x-r),x1=Math.min(W,x+r+1),z0=Math.max(0,z-r),z1=Math.min(H,z+r+1);out[z*W+x]=S[z1*(W+1)+x1]-S[z0*(W+1)+x1]-S[z1*(W+1)+x0]+S[z0*(W+1)+x0];}return out;}
 recalcFields(){const n=N,m=this.map,t=this.type,L=this.lvl;
  if(this.netDirty)this.recalcNet();
  // services: active when a footprint tile touches a connected road (or is within 2)
  for(const C of this.cities){C.powCap=0;C.watCap=0;C.lmHappy=0;C.tourism=0;C.edu=0;}
  for(const k of COVS)this.cov[k].fill(0);
  const ext=this.ext;ext.fill(0);
  for(const b of this.blds.values()){const D=SERV[b.def],C=this.cities[b.own];let near=99;for(const i of this.foot(b)){const x=i%W,z=(i/W)|0;for(const[dx,dz]of N4){const X=x+dx,Z=z+dz;if(inb(X,Z)&&this.rconn[idx(X,Z)])near=1;}}
   const was=b.active;b.active=near<=1;if(was!==b.active)this.ev.push({k:'active',id:b.id,on:b.active});if(!b.active)continue;
   if(D.power)C.powCap+=D.power;if(D.water)C.watCap+=D.water;if(D.happy)C.lmHappy+=D.happy;if(D.tour)C.tourism+=D.tour;
   if(D.radius){const s=D.size,cx=b.x+s/2,cz=b.z+s/2,R=D.radius,f=D.cov?this.cov[D.cov]:null;
    for(let z=Math.max(0,Math.floor(cz-R));z<Math.min(H,Math.ceil(cz+R));z++)for(let x=Math.max(0,Math.floor(cx-R));x<Math.min(W,Math.ceil(cx+R));x++){const i=idx(x,z);if(m.own[i]!==b.own)continue;
     const d=Math.hypot(x+.5-cx,z+.5-cz)/R;if(d>=1)continue;const v=Math.min(1,(1-d)*1.6);if(f)f[i]=Math.min(1,f[i]+v*(f[i]>0?.5:1));if(D.lm)ext[i]=Math.max(ext[i],v);}}}
  // pollution: industry and power plants, blurred
  const src=new Float32Array(n),tmp=new Float32Array(n),trs=new Float32Array(n),rds=new Float32Array(n);
  for(let i=0;i<n;i++){if(t[i]===IND)src[i]=L[i]*.16+.05;if(t[i]===ROAD)rds[i]=1;
   if(t[i]===RES)trs[i]=POP_R[L[i]];else if(t[i]===COM)trs[i]=JOB_C[L[i]]*1.4;else if(t[i]===IND)trs[i]=JOB_I[L[i]]*.8;}
  for(const b of this.blds.values())if(SERV[b.def].poll&&b.active)for(const i of this.foot(b))src[i]+=SERV[b.def].poll/SERV[b.def].size;
  this.boxSum(src,3,tmp);for(let i=0;i<n;i++)tmp[i]/=12;this.boxSum(tmp,2,this.poll);for(let i=0;i<n;i++)this.poll[i]=clamp(this.poll[i]/18*2.2,0,1);
  // traffic: trips nearby per road tile
  const S=this.boxSum(trs,3,new Float32Array(n)),Rc=this.boxSum(rds,3,new Float32Array(n));
  for(let i=0;i<n;i++)this.traffic[i]=clamp(S[i]/Math.max(2,Rc[i])/26,0,1.5);
  for(let i=0;i<n;i++)if(t[i]===ROAD)this.poll[i]=Math.min(1,this.poll[i]+this.traffic[i]*.06);
  // per city tallies
  for(const C of this.cities){C.pop=0;C.jobsC=0;C.jobsI=0;C.powUse=0;C.watUse=0;C.counts={2:0,3:0,4:0};C.built=0;C.eduSum=0;C.hSum=0;C.unpow=0;}
  for(let i=0;i<n;i++){const ty=t[i];if(ty<RES||ty>IND)continue;const o=m.own[i];if(o<0)continue;const C=this.cities[o],l=L[i];C.counts[ty]++;if(!l)continue;C.built++;
   C.powUse+=l*(ty===RES?1:ty===COM?1.4:2);C.watUse+=l*(ty===RES?1.2:ty===COM?1:1.5);}
  // power and water: when short, a stable share of buildings goes without
  for(const C of this.cities){C.powRatio=C.powUse<=C.powCap?1:C.powCap/C.powUse;C.watRatio=C.watUse<=C.watCap?1:C.watCap/C.watUse;
   C.blackout=C.powCap>0&&C.powUse>C.powCap&&C.built>8;C.dry=C.watCap>0&&C.watUse>C.watCap&&C.built>12;}
  for(let i=0;i<n;i++){const ty=t[i];if(ty<RES||ty>IND){if(this.pow[i]){this.pow[i]=0;}continue;}const o=m.own[i];if(o<0)continue;const C=this.cities[o];
   const h=hash2(i,5,this.seed),p=(C.powCap>0&&h<C.powRatio)?1:0,w=(C.watCap>0&&h<C.watRatio)?1:0;
   if(p!==this.pow[i]&&L[i]){this.mark(i);}this.pow[i]=p;this.wat[i]=w;}
  // crime, land value, happiness
  const dens=new Float32Array(n);for(let i=0;i<n;i++)if(t[i]===RES||t[i]===COM)dens[i]=L[i];this.boxSum(dens,2,tmp);
  for(const C of this.cities){C.taxEff=(9-C.tax)*.035;}
  const cv=this.cov;
  for(let i=0;i<n;i++){const o=m.own[i];if(o<0){this.lv[i]=0;continue;}const C=this.cities[o];
   this.crime[i]=clamp(tmp[i]/60*(1-cv.police[i]*.9),0,1);
   const wf=this.wdist[i]<=3?(4-this.wdist[i])/4:0;
   const tr=Math.max(0,this.traffic[i]-.6);
   this.lv[i]=clamp(.2+.26*cv.park[i]+.15*cv.edu[i]+.1*cv.police[i]+.09*cv.health[i]+.15*wf+.18*ext[i]-.55*this.poll[i]-.25*this.crime[i]-.12*tr+(C.happy-55)/600,0,1);
   if(t[i]===RES&&L[i]){const hh=clamp(.58+.12*cv.edu[i]+.13*cv.health[i]+.09*cv.police[i]+.12*cv.park[i]+.07*wf-.5*this.poll[i]-.25*this.crime[i]-.1*tr+C.taxEff*1.4-(this.pow[i]?0:.07)-(this.wat[i]||L[i]<3?0:.06),0,1);
    this.happyT[i]=hh;const p=POP_R[L[i]]*(this.burn[i]>0?0:1);C.pop+=p;C.hSum+=hh*p;C.eduSum+=cv.edu[i]*p;}
   else if(t[i]===COM&&L[i]&&!this.burn[i])C.jobsC+=JOB_C[L[i]];else if(t[i]===IND&&L[i]&&!this.burn[i])C.jobsI+=JOB_I[L[i]];}
  for(const C of this.cities){C.edu=C.pop?C.eduSum/C.pop:0;C.workers=C.pop*.55;const jobs=C.jobsC+C.jobsI;C.unemp=C.workers>20?Math.max(0,C.workers-jobs)/C.workers:0;
   let h=C.pop?C.hSum/C.pop*100:60;h+=C.lmHappy+(C.festival>0?8:0)-C.unemp*28-(C.blackout?8:0)-(C.dry?5:0)-Math.max(0,C.tax-12)*2.5;
   C.happy=clamp(C.happy+(clamp(h,0,100)-C.happy)*.35,0,100);C.peakPop=Math.max(C.peakPop,C.pop);
   const tx=C.taxEff,hp=(C.happy-50)/140;
   C.dem[RES]=clamp((jobs-C.workers+110+C.pop*.12)/Math.max(70,C.workers*.4),-1,1)*.85+tx+hp;
   C.dem[COM]=clamp((C.pop*.21+C.tourism*.15-C.jobsC+18)/Math.max(30,C.pop*.07),-1,1)*.85+tx+hp*.5;
   C.dem[IND]=clamp((C.pop*.3*(1-.35*C.edu)-C.jobsI+28)/Math.max(30,C.pop*.09),-1,1)*.85+tx;
   for(const k of[RES,COM,IND])C.dem[k]=clamp(C.dem[k],-1,1);}
  this.fieldsDirty=false;}
 maxLvl(i){const ty=this.type[i],o=this.map.own[i],C=this.cities[o];let m;
  if(ty===IND)m=2+(C.peakPop>700?1:0)+(C.peakPop>2200?1:0)+(this.cov.edu[i]>.4?1:0);else m=1+Math.floor(this.lv[i]*6);
  if(ty===COM&&C.pop<120)m=Math.min(m,2);
  if(!this.pow[i])m=Math.min(m,1);if(!this.wat[i])m=Math.min(m,2);if(this.rd[i]>3)m=0;return clamp(m,0,5);}
 // ---------- time ----------
 step(dt){this.acc+=dt;let n=0;while(this.acc>=TICK&&n<20){this.acc-=TICK;this.tick();n++;}if(n>=20)this.acc=0;}
 tick(){this.t+=TICK;this.fieldT+=TICK;this.monthT+=TICK;
  if(this.netDirty)this.recalcNet();
  if(this.fieldT>=1.2||(this.fieldsDirty&&this.fieldT>.4)){this.fieldT=0;this.recalcFields();}
  if(this.zlDirty){for(let o=0;o<2;o++)this.zoneList[o].length=0;for(let i=0;i<N;i++){const ty=this.type[i];if(ty>=RES&&ty<=IND){const o=this.map.own[i];if(o>=0)this.zoneList[o].push(i);}}this.zlDirty=false;}
  for(let o=0;o<2;o++)this.grow(o);
  this.fires();
  if(this.monthT>=MONTH){this.monthT-=MONTH;this.monthly();}}
 grow(o){const Z=this.zoneList[o],C=this.cities[o];if(!Z.length)return;const r=this.r;const tries=1+Math.ceil(Z.length*.022);
  for(let k=0;k<tries;k++){const i=Z[(r()*Z.length)|0],ty=this.type[i];if(ty<RES||ty>IND||this.burn[i]>0||this.t<this.cons[i])continue;
   const l=this.lvl[i],mx=this.maxLvl(i),d=C.dem[ty];
   if(l<mx&&(l===0?d>-.25&&r()<.3+d*.5:d>0&&r()<d*.55)){this.lvl[i]=l+1;this.cons[i]=this.t+(l>=2?4.5:2.8);if(this.tree[i])this.tree[i]=0;this.mark(i);this.fieldsDirty=true;this.ev.push({k:'grow',o,i,l:l+1});}
   else if(l>0&&(l>mx||(d<-.45&&r()<.12)||(this.rd[i]>3))&&r()<.35){this.lvl[i]=l-1;this.cons[i]=this.t+2;this.mark(i);this.fieldsDirty=true;this.ev.push({k:'shrink',o,i,l:l-1});}}}
 ignite(i){if(this.burn[i]>0||this.lvl[i]<1)return false;this.burn[i]=.01;this.mark(i);const o=this.map.own[i];this.cities[o].fires++;this.ev.push({k:'fire',o,i});return true;}
 extinguish(o,i){if(this.burn[i]<=0||this.map.own[i]!==o)return{ok:false};if(!this.pay(o,COST.fire))return{ok:false,msg:'Not enough money'};this.burn[i]=-1.5;this.ev.push({k:'brigade',o,i});return{ok:true,cost:COST.fire};}
 fires(){for(let i=0;i<N;i++){const b=this.burn[i];if(b===0)continue;
   if(b<0){this.burn[i]=Math.min(0,b+TICK);if(this.burn[i]===0){this.mark(i);this.ev.push({k:'fireout',i,o:this.map.own[i]});}continue;}
   this.burn[i]=b+TICK;const fc=this.cov.fire[i];
   if(fc>.2&&this.burn[i]>3.5+4*(1-fc)){this.burn[i]=0;this.mark(i);this.ev.push({k:'fireout',i,o:this.map.own[i]});continue;}
   if(this.burn[i]>14){this.burn[i]=0;const o=this.map.own[i];this.cities[o].burned++;this.lvl[i]=0;this.cons[i]=this.t+6;this.mark(i);this.fieldsDirty=true;this.ev.push({k:'burned',i,o});continue;}
   if(this.r()<.012*TICK*10*(1-fc)){const x=i%W,z=(i/W)|0,[dx,dz]=N4[(this.r()*4)|0],X=x+dx,Z=z+dz;if(inb(X,Z)){const j=idx(X,Z);if(this.type[j]>=RES&&this.type[j]<=IND)this.ignite(j);}}}}
 monthly(){this.month++;const r=this.r;
  for(const C of this.cities){C.month=this.month;
   const tax=C.tax/100,inc={res:C.pop*tax*7,com:C.jobsC*tax*9,ind:C.jobsI*tax*8,tour:C.tourism*(C.festival>0?1.6:1)};
   const exp={roads:(C.roads-C.bridges)*.6+C.bridges*3,serv:0,util:0,park:0};
   for(const b of this.blds.values()){if(b.own!==C.o)continue;const D=SERV[b.def];if(D.cat==='util')exp.util+=D.up;else if(D.cat==='park')exp.park+=D.up;else exp.serv+=D.up;}
   const ti=inc.res+inc.com+inc.ind+inc.tour,te=exp.roads+exp.serv+exp.util+exp.park;C.ledger={inc,exp,ti,te,net:ti-te};C.funds+=ti-te;
   C.hist.push(C.pop);if(C.hist.length>120)C.hist.shift();
   if(C.festival>0)C.festival--;
   // events
   const bc=C.built;let fireCov=0,nb=0;
   if(bc>15&&r()<Math.min(.45,.06+bc*.0012)){const Z=this.zoneList[C.o].filter(i=>this.lvl[i]>0&&this.burn[i]===0);if(Z.length){
     // fires prefer places without cover
     let best=-1,bs=-1;for(let k=0;k<6;k++){const i=Z[(r()*Z.length)|0],s=(1-this.cov.fire[i])+r()*.3;if(s>bs){bs=s;best=i;}}if(best>=0&&r()<.35+.65*(1-this.cov.fire[best]))this.ignite(best);}}
   if(!C.festival&&C.happy>62&&C.pop>250&&r()<.14){C.festival=1;this.ev.push({k:'festival',o:C.o});}
   else if(C.happy>70&&C.pop>400&&r()<.06){C.funds+=1500;this.ev.push({k:'grant',o:C.o,amt:1500});}
   if(C.blackout)this.ev.push({k:'blackout',o:C.o});}
  this.ev.push({k:'month',m:this.month});}
 // ---------- scoring ----------
 score(o){const C=this.cities[o],pop=Math.round(C.pop);const hp=Math.round(pop*(C.happy-50)/100);const lm=C.lms.length*750;
  const cash=Math.round(C.funds>=0?Math.min(C.funds/10,pop*.25):C.funds/4);
  return{pop,happy:Math.round(C.happy),hp,lm,lms:C.lms.length,cash,total:Math.max(0,pop+hp+lm+cash)};}
}
