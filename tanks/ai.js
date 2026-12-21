// IRONCLAD — CPU commanders: A* navigation, spotting (bushes and smoke conceal, night shortens sight), squads with assault,
// flank and overwatch roles, cover peeking between shots, hull angling, shell choice by armour, smoke screens, crates and repair kits.
import * as THREE from '../vendor/three.module.min.js';
import {V3,cl,angDiff,wrapA} from './util.js';
import {B,NAV,los,bushesOn,inBush,smokeOn} from './maps.js';
import {rayTanks} from './combat.js';
const R=(a=1)=>Math.random()*a;
export const DIFF=[
 {n:'RECRUIT',react:.95,err:.045,lead:.35,cover:.25,focus:.25,flank:.25,retreat:.2,upg:0,tol:.07,think:.45,acc:.85,smoke:.15,kit:.4,weak:0,iq:.3},
 {n:'VETERAN',react:.5,err:.022,lead:.75,cover:.6,focus:.6,flank:.5,retreat:.3,upg:1,tol:.04,think:.3,acc:1,smoke:.45,kit:.8,weak:.5,iq:.7},
 {n:'ACE',react:.22,err:.009,lead:1,cover:.85,focus:.9,flank:.75,retreat:.34,upg:3,tol:.022,think:.2,acc:1,smoke:.7,kit:1,weak:1,iq:1}];

/* ---------------- A* on the nav grid ---------------- */
let heapI=null,heapF=null,gS=null,cameFrom=null,closed=null,stamp=null,gen=0;
function ensure(n){if(gS&&gS.length===n)return;heapI=new Int32Array(n*8);heapF=new Float32Array(n*8);gS=new Float32Array(n);cameFrom=new Int32Array(n);closed=new Uint32Array(n);stamp=new Uint32Array(n);}
export function cellOf(g,x,z){return[cl(Math.floor((x+B)/g.cell),0,g.n-1),cl(Math.floor((z+B)/g.cell),0,g.n-1)];}
export const cellPos=(g,i,j)=>[-B+(i+.5)*g.cell,-B+(j+.5)*g.cell];
function nearestFree(g,i,j){if(!g.blk[j*g.n+i])return[i,j];for(let r=1;r<8;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=g.n||b>=g.n)continue;if(!g.blk[b*g.n+a])return[a,b];}return[i,j];}
export function walkLine(g,x0,z0,x1,z1){const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/(g.cell*.5));for(let k=0;k<=n;k++){const t=k/n;const[i,j]=cellOf(g,x0+(x1-x0)*t,z0+(z1-z0)*t);if(g.blk[j*g.n+i])return false;}return true;}
export function findPath(g,x0,z0,x1,z1){const n=g.n,N=n*n;ensure(N);gen++;let[si,sj]=nearestFree(g,...cellOf(g,x0,z0));let[ti,tj]=nearestFree(g,...cellOf(g,x1,z1));const s=sj*n+si,t=tj*n+ti;
 let hs=0;const push=(i,f)=>{let k=hs++;heapI[k]=i;heapF[k]=f;while(k>0){const p=(k-1)>>1;if(heapF[p]<=heapF[k])break;[heapI[p],heapI[k]]=[heapI[k],heapI[p]];[heapF[p],heapF[k]]=[heapF[k],heapF[p]];k=p;}};
 const pop=()=>{const top=heapI[0];hs--;if(hs>0){heapI[0]=heapI[hs];heapF[0]=heapF[hs];let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<hs&&heapF[l]<heapF[m])m=l;if(r<hs&&heapF[r]<heapF[m])m=r;if(m===k)break;[heapI[m],heapI[k]]=[heapI[k],heapI[m]];[heapF[m],heapF[k]]=[heapF[k],heapF[m]];k=m;}}return top;};
 const h=(i,j)=>{const dx=Math.abs(i-ti),dz=Math.abs(j-tj);return(dx+dz)+(1.414-2)*Math.min(dx,dz);};
 stamp[s]=gen;gS[s]=0;cameFrom[s]=-1;push(s,h(si,sj));let found=false,it=0,bestC=s,bestH=h(si,sj);
 while(hs>0&&it++<5000){const c=pop();if(c===t){found=true;break;}if(closed[c]===gen)continue;closed[c]=gen;const ci=c%n,cj=(c/n)|0;const hc=h(ci,cj);if(hc<bestH){bestH=hc;bestC=c;}
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const a=ci+di,b=cj+dj;if(a<0||b<0||a>=n||b>=n)continue;const k=b*n+a;if(g.blk[k]||closed[k]===gen)continue;if(di&&dj&&(g.blk[cj*n+a]||g.blk[b*n+ci]))continue;
   const ng=gS[c]+(di&&dj?1.414:1)*(1+g.cost[k]);if(stamp[k]!==gen||ng<gS[k]){stamp[k]=gen;gS[k]=ng;cameFrom[k]=c;push(k,ng+h(a,b));}}}
 const end=found?t:bestC;if(end===s&&!found)return[];const cells=[];for(let c=end;c!==-1;c=cameFrom[c])cells.push(c);cells.reverse();
 const pts=cells.map(c=>cellPos(g,c%n,(c/n)|0));if(found)pts[pts.length-1]=[x1,z1];
 // greedy string-pull: from each anchor, walk forward while the straight line stays walkable
 const out=[];let a=[x0,z0],i=0;while(i<pts.length){let j=i;while(j+1<pts.length&&j-i<14&&walkLine(g,a[0],a[1],pts[j+1][0],pts[j+1][1]))j++;out.push(pts[j]);a=pts[j];i=j+1;}return out;}

/* ---------------- perception ---------------- */
const _a=new V3(),_b=new V3();
export function canSee(G,obs,tgt){const d=obs.p.distanceTo(tgt.p);const fired=G.time-tgt.lastFire<2.5;const range=G.night?(fired?185:105):185;if(d>range)return false;_a.copy(obs.p);_a.y+=obs.d.y1+1;_b.copy(tgt.p);_b.y+=tgt.d.y1*.8;
 if(!los(G.W,_a,_b,false))return false;if(smokeOn(G.W,_a,_b))return false;if(d<24)return true;if(fired)return true;
 if(inBush(G.W,tgt.p.x,tgt.p.z)&&d>30)return false;if(bushesOn(G.W,_a,_b,14)>0&&d>36)return false;return true;}

/* ---------------- squads ---------------- */
export function formSquads(G){G.squads=[];for(const team of[0,1]){const bots=G.tanks.filter(t=>t.team===team&&!t.human);const n=bots.length>4?3:2;let sq=null;
  bots.forEach((t,i)=>{if(i%n===0){sq={id:G.squads.length,team,members:[],role:'assault',way:null,goal:null,phase:'goal',t:0};G.squads.push(sq);}sq.members.push(t);t.ai.squad=sq;t.ai.slot=sq.members.length-1;});}
 squadThink(G,true);}
export function squadThink(G,init){for(const sq of G.squads||[]){const alive=sq.members.filter(t=>t.alive);if(!alive.length)continue;const D=alive[0].ai.diff;
  const cx=alive.reduce((a,t)=>a+t.p.x,0)/alive.length,cz=alive.reduce((a,t)=>a+t.p.z,0)/alive.length;sq.c=[cx,cz];
  const obj=G.objective(alive[0]);sq.goal=[obj[0],obj[1]];
  if(init||G.time>sq.t){sq.t=G.time+18+R(10);const same=G.squads.filter(s=>s.team===sq.team);const idx=same.indexOf(sq);
   sq.role=idx===0?'assault':R()<D.flank?'flank':'support';if(G.mode==='ctf'&&alive.some(t=>G.carrierOf&&G.carrierOf(t)))sq.role='assault';
   if(sq.role==='flank'){const dx=sq.goal[0]-cx,dz=sq.goal[1]-cz,l=Math.hypot(dx,dz)||1;const s=(sq.id%2?1:-1)*(R()<.3?-1:1);const off=Math.min(60,l*.55);
    sq.way=[cl(cx+dx*.55+(-dz/l)*off*s,-B+10,B-10),cl(cz+dz*.55+(dx/l)*off*s,-B+10,B-10)];sq.phase='route';}
   else if(sq.role==='support'){const dx=cx-sq.goal[0],dz=cz-sq.goal[1],l=Math.hypot(dx,dz)||1;let best=null,bs=-1e9;
    for(let k=0;k<10;k++){const a=Math.atan2(dz,dx)+(R()-.5)*1.4,r=50+R(25);const x=cl(sq.goal[0]+Math.cos(a)*r,-B+8,B-8),z=cl(sq.goal[1]+Math.sin(a)*r,-B+8,B-8);const[i,j]=cellOf(G.nav,x,z);if(G.nav.blk[j*G.nav.n+i])continue;
     let sc=(inBush(G.W,x,z)?20:0)+G.W.terrain.height(x,z)*1.5-Math.hypot(x-cx,z-cz)*.1+R(6);if(sc>bs){bs=sc;best=[x,z];}}
    sq.way=best||[cx,cz];sq.phase='hold';}
   else{sq.way=null;sq.phase='goal';}}
  if(sq.phase==='route'&&sq.way&&Math.hypot(sq.way[0]-cx,sq.way[1]-cz)<16)sq.phase='goal';
  // a squad that is losing badly falls back to overwatch, a strong one pushes in
  const hp=alive.reduce((a,t)=>a+t.hp/t.max,0)/alive.length;if(sq.role==='support'&&hp>.8&&G.objective(alive[0])[2]>=2)sq.phase='goal';}}
function squadDest(G,t){const sq=t.ai.squad;if(!sq)return null;let base=sq.phase==='goal'?sq.goal:sq.way||sq.goal;if(!base)return null;const lead=sq.members.find(m=>m.alive);
 if(sq.phase==='goal'&&G.mode!=='tdm')return null;// objective modes: members spread on the point themselves
 const dx=base[0]-(sq.c?sq.c[0]:t.p.x),dz=base[1]-(sq.c?sq.c[1]:t.p.z),l=Math.hypot(dx,dz)||1;const slot=t.ai.slot||0;const lat=(slot===0?0:slot===1?-9:9),back=slot?7:0;
 return[base[0]+(-dz/l)*lat-dx/l*back,base[1]+(dx/l)*lat-dz/l*back];}

/* ---------------- brain ---------------- */
export function initBot(t,diff){t.ai={diff,think:R(.3),path:null,pi:0,repath:0,dest:null,mode:'obj',target:null,react:0,err:new V3(),errK:1,stuckT:0,unstuck:0,uSteer:1,cover:null,coverT:0,peek:null,
 strafe:R()<.5?1:-1,strafeT:0,lastSeen:null,lastSeenT:-99,clear:false,role:'attack',lane:(t.id%3)-1,hold:0,smokeT:-99,smokeAt:null,kitT:0,squad:null,slot:0};}
function setDest(G,t,x,z,force){const a=t.ai;if(!force&&a.dest&&Math.hypot(a.dest[0]-x,a.dest[1]-z)<6&&a.path&&a.repath>0)return;a.dest=[x,z];a.path=findPath(G.nav,t.p.x,t.p.z,x,z)||[];a.pi=0;a.repath=3+R(2);}
function coverFrom(G,t,threat,maxR=22){const best={p:null,s:1e9};const tp=_b.copy(threat.p);tp.y+=threat.d.y1+.8;
 for(let k=0;k<16;k++){const ang=R(6.283),r=6+R(maxR-6);const x=t.p.x+Math.cos(ang)*r,z=t.p.z+Math.sin(ang)*r;if(Math.abs(x)>B-5||Math.abs(z)>B-5)continue;const[i,j]=cellOf(G.nav,x,z);if(G.nav.blk[j*G.nav.n+i])continue;
  const p=new V3(x,G.W.terrain.height(x,z)+1.6,z);if(los(G.W,tp,p))continue;const dT=Math.hypot(x-threat.p.x,z-threat.p.z);if(dT<22)continue;const s=r+Math.max(0,60-dT)*.3;if(s<best.s){best.s=s;best.p=[x,z];}}return best.p;}
// armour the target shows us: hull face toward the shooter and the angle it is turned
function shownArmour(t,e){const ang=Math.atan2(t.p.x-e.p.x,t.p.z-e.p.z),rel=Math.abs(angDiff(e.yaw,ang));const face=rel<.75?'front':rel>2.4?'rear':'side';const off=face==='front'?rel:face==='rear'?Math.PI-rel:Math.abs(rel-Math.PI/2);
 return{face,eff:e.armour('hull',face)/Math.max(.35,Math.cos(Math.min(1.1,off)))};}
function chooseShell(G,t,e){const a=t.ai,D=a.diff,S=t.T.shells;if(a.smokeAt)return'smoke';if(!e)return t.ammo.ap?'ap':'he';const d=t.p.distanceTo(e.p),{eff}=shownArmour(t,e);
 const apPen=S.ap.pen*(1-cl(d/700,0,1)*.25);if(R()>D.iq)return t.ammo.ap?t.shell==='smoke'?'ap':t.shell:'he';
 if(t.ammo.ap&&apPen>=eff*.95)return'ap';if(t.ammo.he&&(S.he.pen>=eff*.8||apPen<eff*.7||e.lo.hull==='kestrel'))return'he';return t.ammo.ap?'ap':'he';}
function nearestSupply(G,t,kinds){if(!G.supplies)return null;let best=null,bd=1e9;for(const it of G.supplies.items){if(it.t>0||!kinds.includes(it.kind))continue;const d=Math.hypot(it.x-t.p.x,it.z-t.p.z);if(d<bd){bd=d;best=it;}}return best?{it:best,d:bd}:null;}
export function botThink(G,t){const a=t.ai,D=a.diff,enemies=G.tanks.filter(e=>e.alive&&e.team!==t.team);
 const vis=[];for(const e of enemies){if(canSee(G,t,e)){vis.push(e);G.spot(t.team,e);}}
 // also engage what the team has spotted at range (shared spotting)
 let best=null,bs=-1e9;for(const e of enemies){const seen=vis.includes(e);if(!seen&&!(G.isSpotted(t.team,e)&&t.p.distanceTo(e.p)<150))continue;const d=t.p.distanceTo(e.p);
  let s=-d*.5+(seen?20:0)+(1-e.hp/e.max)*45*D.focus+G.focusCount(t.team,e)*14*D.focus;if(e===t.lastHitBy&&G.time-t.hitT<5)s+=22;if(G.carrierOf&&G.carrierOf(e))s+=45;if(e===a.target)s+=12;if(e.human)s+=4;if(e.immobile)s+=10*D.focus;if(s>bs){bs=s;best=e;}}
 if(best!==a.target){a.target=best;if(best){a.react=D.react*(.7+R(.6));a.errK=1;a.err.set(R(2)-1,R(1)-.3,R(2)-1).normalize();a.peek=null;}}
 if(best){a.lastSeen=best.p.clone();a.lastSeenT=G.time;}
 a.clear=false;if(a.target){const m=t.muzzle(_a),tp=_b.copy(a.target.p);tp.y+=a.target.d.y1*.7;const h=rayTanks(G.tanks,m,tp,t);a.clear=(!h||h.tank.team!==t.team)&&los(G.W,m,tp);}
 const hpF=t.hp/t.max,carrying=G.carrierOf&&G.carrierOf(t);let dest=null;let mode='obj';
 // repair kit when crippled under fire or burning
 if(t.kits>0&&G.time>a.kitT&&(t.fire>0||(t.immobile&&a.target)||(t.modState('gun')===2&&a.target))&&R()<D.kit){a.kitT=G.time+2;G.useKit(t);}
 // smoke: cover a retreat or a push across open ground when hurt and under fire
 if(t.ammo.smoke>0&&!a.smokeAt&&a.target&&G.time-a.smokeT>30&&(hpF<.45||(t.immobile&&hpF<.8))&&R()<D.smoke*.6){const e=a.target;a.smokeAt=new V3().lerpVectors(t.p,e.p,Math.min(.4,22/Math.max(1,t.p.distanceTo(e.p))));a.smokeAt.y=G.W.terrain.height(a.smokeAt.x,a.smokeAt.z);a.smokeT=G.time;}
 if(a.smokeAt&&G.time-a.smokeT>6)a.smokeAt=null;
 const want=chooseShell(G,t,a.target);if(want!==t.shell&&t.ammo[want]>0&&(t.reload>.4||t.mag===t.T.mag||want==='smoke'))t.select(want,G);
 const obj=G.objective(t),push=obj&&obj[2]>=2;
 const repair=nearestSupply(G,t,['med']),ammoC=nearestSupply(G,t,['ammo']),kitC=nearestSupply(G,t,['bandage']);
 const lowAmmo=(t.ammo.ap+t.ammo.he)<(t.T.shells.ap.n+t.T.shells.he.n)*.25;
 if(hpF<D.retreat&&!carrying&&!push&&G.time>(a.noRetreat||0)&&!a.retreatT){a.retreatT=G.time+7+R(4);a.retreatTo=null;}
 if(a.retreatT&&(G.time>a.retreatT||hpF>.6)){a.retreatT=0;a.noRetreat=G.time+22;}
 if(a.retreatT&&!carrying&&!push){mode='retreat';if(repair&&repair.d<90)dest=[repair.it.x,repair.it.z];else{if(!a.retreatTo){const th=a.target||t.lastHitBy;if(th&&th.alive&&R()<D.cover+.2)a.retreatTo=coverFrom(G,t,th);if(!a.retreatTo){const sp=G.W.spawns[t.team][t.id%6];a.retreatTo=[t.p.x*.5+sp.x*.3,t.p.z*.5+sp.z*.5];}}dest=a.retreatTo;}}
 else if(!carrying&&lowAmmo&&ammoC&&ammoC.d<110){mode='resupply';dest=[ammoC.it.x,ammoC.it.z];}
 else if(!carrying&&(!a.target||t.p.distanceTo(a.target.p)>45)&&((repair&&repair.d<40&&(hpF<.7||Object.keys(t.mods).some(k=>t.modState(k)>0)))||(kitC&&kitC.d<30&&t.kits<2))){mode='pickup';const c=repair&&repair.d<40&&hpF<.7?repair:kitC||repair;dest=[c.it.x,c.it.z];}
 else{const td=a.target?t.p.distanceTo(a.target.p):1e9;
  if(a.target&&(!obj||obj[2]<=1||td<55)){mode='engage';const e=a.target;
   // peek: fire from a spot, then back into cover while the gun reloads
   const longReload=t.T.reload>2.5&&t.reload>1.4&&t.mag<=0;
   if(longReload&&a.clear&&R()<D.cover&&!a.peek){const c=coverFrom(G,t,e,16);if(c)a.peek={cover:c,fire:[t.p.x,t.p.z]};}
   if(a.peek){if(t.reload>.55){mode='cover';dest=a.peek.cover;}else{mode='peek';dest=a.peek.fire;if(Math.hypot(a.peek.fire[0]-t.p.x,a.peek.fire[1]-t.p.z)<4)a.peek=null;}}
   else{const sq=a.squad;const ideal=t.lo.hull==='kestrel'?38:t.lo.turret==='lance'?85:58;
    if(sq&&sq.role==='flank'&&sq.phase==='route'&&td>60)dest=squadDest(G,t);
    else if(sq&&sq.role==='support'&&sq.way&&td<160&&a.clear)dest=Math.hypot(sq.way[0]-t.p.x,sq.way[1]-t.p.z)>14?sq.way:null;
    else if(!a.clear||td>ideal+15)dest=[e.p.x,e.p.z];else dest=null;}}
  else if(obj&&obj[2]>=1){dest=[obj[0],obj[1]];mode=a.target?'engage-obj':'obj';}
  else if(a.squad&&a.squad.goal){dest=squadDest(G,t)||[obj[0],obj[1]];mode=a.squad.role;}
  else if(obj){dest=[obj[0],obj[1]];mode='obj';}
  else if(a.lastSeen&&G.time-a.lastSeenT<8){dest=[a.lastSeen.x,a.lastSeen.z];mode='hunt';}}
 a.mode=mode;
 if(dest)setDest(G,t,dest[0],dest[1],false);else{a.path=null;a.dest=null;}
 a.think=D.think*(.8+R(.4));}

const _d=new V3();
export function botStep(G,t,dt){const a=t.ai,c=t.ctrl,D=a.diff;if(!t.alive)return;a.think-=dt;a.repath-=dt;if(a.think<=0)botThink(G,t);
 let thr=0,steer=0;const v=t.p;
 if(a.unstuck>0){a.unstuck-=dt;thr=-1;steer=a.uSteer;}
 else if(a.path&&a.pi<a.path.length){let wp=a.path[a.pi];let d=Math.hypot(wp[0]-v.x,wp[1]-v.z);while(d<4&&a.pi<a.path.length-1){a.pi++;wp=a.path[a.pi];d=Math.hypot(wp[0]-v.x,wp[1]-v.z);}
  const last=a.pi===a.path.length-1;if(last&&d<3.5){a.path=null;}else{const want=Math.atan2(wp[0]-v.x,wp[1]-v.z);let ang=angDiff(t.yaw,want);
   for(const o of G.tanks){if(o===t||!o.alive)continue;const dx=o.p.x-v.x,dz=o.p.z-v.z,dd=Math.hypot(dx,dz);if(dd>9)continue;const rel=angDiff(t.yaw,Math.atan2(dx,dz));if(Math.abs(rel)<.7){ang+=rel>0?-.5:.5;thr-=.3;}}
   // backing into cover keeps the front plate to the enemy
   const rev=(Math.abs(ang)>2.4&&d<14)||(a.mode==='cover'&&Math.abs(ang)>1.9&&d<22);if(rev){ang=angDiff(t.yaw+Math.PI,want);steer=cl(-ang*2.4,-1,1);thr=-1;}else{steer=cl(ang*2.4,-1,1);thr+=Math.abs(ang)>1.2?.15:Math.abs(ang)>.6?.6:1;if(last&&d<12)thr*=.6;}}}
 // engage: hold and angle the hull (lights circle-strafe)
 if((a.mode==='engage'||a.mode==='peek')&&!a.path&&a.target&&a.target.alive){const want=Math.atan2(a.target.p.x-v.x,a.target.p.z-v.z);
  if(t.lo.hull==='kestrel'){a.strafeT-=dt;if(a.strafeT<=0){a.strafe*=-1;a.strafeT=1.5+R(2.5);}const ang=angDiff(t.yaw,want+a.strafe*Math.PI/2);steer=cl(ang*2.2,-1,1);thr=.85;}
  else{const off=(.3+.25*D.iq)*(t.id%2?1:-1);const ang=angDiff(t.yaw,want+off);steer=cl(ang*2.2,-1,1);thr=0;a.hold+=dt;if(a.hold>7){a.hold=0;a.path=null;a.dest=null;}}}
 if(thr>.5&&Math.abs(t.v)<.8&&!t.immobile){a.stuckT+=dt;if(a.stuckT>1.3){a.stuckT=0;a.unstuck=.9+R(.6);a.uSteer=R()<.5?1:-1;a.repath=0;if(a.dest)setDest(G,t,a.dest[0],a.dest[1],true);}}else a.stuckT=Math.max(0,a.stuckT-dt*2);
 c.thr=cl(thr,-1,1);c.steer=steer;
 // aim: smoke at the ground between us, otherwise lead the target and go for the weak lower plates
 if(a.smokeAt&&t.loaded==='smoke'){c.aim.lerp(a.smokeAt,Math.min(1,dt*8));const gd=t.gunDir(_a),to=_b.copy(a.smokeAt).sub(t.muzzle(new V3())).normalize();const yawErr=Math.abs(angDiff(Math.atan2(gd.x,gd.z),Math.atan2(to.x,to.z)));
  c.fire=t.reload<=0&&yawErr<.06;if(c.fire){a.smokeAt=null;}return;}
 if(a.target&&a.target.alive){const tg=a.target;const d=t.p.distanceTo(tg.p);const S=t.T.shells[t.loaded]||t.T.shells.ap;const tof=d/S.speed;
  _d.copy(tg.p);_d.y+=tg.d.y1*(.68-.28*D.weak);_d.x+=tg.vel.x*tof*D.lead;_d.z+=tg.vel.z*tof*D.lead;a.errK=Math.max(.25,a.errK*Math.exp(-dt/1.6));_d.addScaledVector(a.err,d*D.err*a.errK*(1+Math.abs(tg.v)/12));
  c.aim.lerp(_d,Math.min(1,dt*8));a.react-=dt;
  const gd=t.gunDir(_a),mz=t.muzzle(_b);const to=_d.clone().sub(mz).normalize();const yawErr=Math.abs(angDiff(Math.atan2(gd.x,gd.z),Math.atan2(to.x,to.z)));
  c.fire=a.react<=0&&a.clear&&yawErr<D.tol+t.disp*.5&&d<190&&a.mode!=='cover'&&t.loaded!=='smoke';}
 else{const look=a.path&&a.pi<a.path.length?a.path[Math.min(a.pi+1,a.path.length-1)]:null;if(a.lastSeen&&G.time-a.lastSeenT<6)_d.copy(a.lastSeen).setY(a.lastSeen.y+1.5);else if(look)_d.set(look[0],t.p.y+2,look[1]);else _d.set(v.x+Math.sin(t.yaw)*40,v.y+2,v.z+Math.cos(t.yaw)*40);c.aim.lerp(_d,Math.min(1,dt*3));c.fire=false;}}
