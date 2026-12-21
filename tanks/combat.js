// IRONCLAD — ballistics & armour: shells fly with gravity; hits are resolved against the armour of the face struck
// (thickness grows with impact angle, steep hits ricochet), AP penetrates or is stopped, HE blasts through thin plates or
// bleeds damage through thick ones and splashes; penetrations damage the module behind the plate; smoke shells raise screens.
import * as THREE from '../vendor/three.module.min.js';
import {V3,cl} from './util.js';
import {segBox,rayObs,rayTerrain} from './maps.js';
import {G as GRAV} from './tanks.js';
const R=(a=1)=>Math.random()*a;
const _b={},_t={},_q=new THREE.Quaternion(),_qi=new THREE.Quaternion(),_e=new THREE.Euler(),_a=new V3(),_c=new V3(),_n=new V3();
function boxes(t){const d=t.d;Object.assign(_b,{x:0,z:0,hx:d.W/2,hz:d.L/2,c:1,s:0,y0:.22,h:d.y1-.22});
 const tb=d.tb,r=t.tRel,cz=d.turZ;Object.assign(_t,{x:Math.sin(r)*tb.cz,z:cz+Math.cos(r)*tb.cz,hx:tb.hx,hz:tb.hz,c:Math.cos(r),s:Math.sin(r),y0:d.y1-.02,h:tb.h});return[_b,_t];}
// nearest tank hit along a segment, tested in each hull's tilted frame. n = world normal, ln = hull-local normal, lp = hull-local point
export function rayTanks(tanks,p0,p1,skip){let best=null;for(const t of tanks){if(!t.alive||t===skip)continue;const dx=t.p.x-p0.x,dz=t.p.z-p0.z,ex=p1.x-p0.x,ez=p1.z-p0.z,L2=ex*ex+ez*ez||1,u=cl((dx*ex+dz*ez)/L2,0,1);
  if(Math.hypot(p0.x+ex*u-t.p.x,p0.z+ez*u-t.p.z)>t.d.L*.6+2)continue;const[hb,tb]=boxes(t);
  _q.setFromEuler(_e.set(-t.pitch,t.yaw,t.roll,'YXZ'));_qi.copy(_q).invert();_a.subVectors(p0,t.p).applyQuaternion(_qi);_c.subVectors(p1,t.p).applyQuaternion(_qi);
  for(let k=0;k<2;k++){const h=segBox(k?tb:hb,_a,_c);if(h&&(!best||h.t<best.t)){_n.set(h.nx,h.ny,h.nz);best={t:h.t,tank:t,part:k?'turret':'hull',ln:_n.clone(),n:_n.clone().applyQuaternion(_q),lp:_a.clone().lerp(_c,h.t),axis:h.axis,inside:h.inside};}}}return best;}
// which face was hit (front/side/rear/top), from the normal in the hit part's frame
export function facing(h){const t=h.tank,n=h.ln||h.n,yaw=h.part==='turret'?t.tRel:0;if(n.y>.5)return'top';const fx=Math.sin(yaw),fz=Math.cos(yaw);const d=n.x*fx+n.z*fz;return d>.6?'front':d<-.6?'rear':'side';}
// armour a shell meets: plate thickness + mantlet / tracks / skirts, and the impact angle
export function plateAt(h,dir){const t=h.tank,face=facing(h),part=h.part,lp=h.lp;let thick=t.armour(part,face),extra='';
 const cosI=Math.abs(dir.dot(h.n)),ang=Math.acos(cl(cosI,0,1));let track=null;
 if(part==='turret'&&face==='front'){const c=Math.cos(t.tRel),s=Math.sin(t.tRel),xt=lp.x*c-(lp.z-t.d.turZ)*s;if(Math.abs(xt)<.55*t.d.sc){thick+=40;extra='MANTLET';}}
 if(part==='hull'&&face==='side'&&lp.y<t.d.y0+.08){track=lp.x>0?'trackL':'trackR';thick+=t.lo.hull==='behemoth'?35:18;}
 if(part==='hull'&&face==='front'&&lp.y<t.d.y0)thick*=.7;
 return{face,part,thick,ang,cosI,track,extra};}
// chance that a shell of this kind penetrates at this plate (used by the gun marker and the CPU's shell choice)
export function penChance(shooter,kind,h,dir,dist){const S=shooter.T.shells[kind];if(!S||!S.pen)return 0;const pl=plateAt(h,dir);
 const pen=S.pen*(kind==='ap'?1-cl(dist/700,0,1)*.25:1);if(kind==='ap'&&pl.ang>1.22&&pen<pl.thick*3)return 0;
 const eff=pl.thick/Math.max(kind==='ap'?.17:.25,Math.cos(Math.max(0,pl.ang-(kind==='ap'?.087:0))));return cl((pen*1.08-eff)/(pen*.16),0,1);}
function pickModule(t,part,face,lp){const r=R(),L=t.d.L;
 if(part==='turret'){if(face==='front')return r<.45?'gun':r<.7?'turret':null;if(face==='rear')return r<.5?'ammo':r<.7?'turret':null;return r<.35?'turret':r<.6?'ammo':null;}
 if(lp.z<-L*.22)return r<.55?'engine':r<.85?'fuel':null;
 if(face==='front')return r<.3?'engine':r<.5?(lp.x>0?'trackL':'trackR'):r<.62?'ammo':null;
 if(face==='side'){if(lp.y<t.d.y0+.1)return lp.x>0?'trackL':'trackR';return r<.35?'ammo':r<.55?'fuel':null;}
 return r<.4?'engine':r<.6?'ammo':null;}
const TRC={ap:[4,3.4,1.8],he:[4,1.9,.6],smoke:[1.5,1.5,1.5]};

export class Ballistics{constructor(G){this.G=G;this.shells=[];}
 clear(){this.shells.length=0;this.G.fx.hideTracers(0);}
 fire(t,kind){const G=this.G,T=t.T,S=T.shells[kind],dir=t.gunDir(new V3()),mz=t.muzzle(new V3());
  const a=Math.sqrt(R())*t.disp,b=R(6.283),up=Math.abs(dir.y)<.95?new V3(0,1,0):new V3(1,0,0),s1=new V3().crossVectors(dir,up).normalize(),s2=new V3().crossVectors(dir,s1);dir.addScaledVector(s1,Math.cos(b)*a).addScaledVector(s2,Math.sin(b)*a).normalize();
  G.onFire(t,mz,dir,kind);
  this.shells.push({p:mz.clone().addScaledVector(dir,-.4),v:dir.clone().multiplyScalar(S.speed).add(new V3(t.vel.x,0,t.vel.z)),owner:t,team:t.team,kind,gun:t.lo.turret,pen:S.pen||0,dmg:S.dmg||0,splash:S.splash||0,life:5,age:0,ric:0,dist:0,skip:t,skipT:.15});}
 // simulate a trajectory without side effects (gun marker, sight, CPU). returns {p, tank, face, h, time, dist}
 predict(t,maxT=3.2){const G=this.G,S=t.T.shells[t.loaded]||t.T.shells.ap,dir=t.gunDir(new V3()),p=t.muzzle(new V3());
  const v=dir.multiplyScalar(S.speed);const q=new V3(),dt=1/30;let dist=0;
  for(let s=0;s<maxT;s+=dt){q.copy(p).addScaledVector(v,dt);q.y-=.5*GRAV*dt*dt;let best=2,tank=null,face=null,hh=null;const h=rayTanks(G.tanks,p,q,t);if(h){best=h.t;tank=h.tank;face=facing(h);hh=h;}
   const o=rayObs(G.W,p,q,true);if(o&&o.t<best){best=o.t;tank=null;hh=null;}const tt=rayTerrain(G.W,p,q);if(tt>=0&&tt<best){best=tt;tank=null;hh=null;}
   if(best<=1){const e=p.clone().lerp(q,best);return{p:e,tank,face,h:hh,dir:v.clone().normalize(),time:s+dt*best,dist:dist+p.distanceTo(e)};}dist+=p.distanceTo(q);p.copy(q);v.y-=GRAV*dt;}
  return{p,tank:null,time:maxT,dist};}
 update(dt){const G=this.G,W=G.W;const q=new V3();let ti=0;
  for(let i=this.shells.length-1;i>=0;i--){const s=this.shells[i];s.age+=dt;q.copy(s.p).addScaledVector(s.v,dt);q.y-=.5*GRAV*dt*dt;let done=false;
   for(let it=0;it<4&&!done;it++){let best=2,what=null;const h=rayTanks(G.tanks,s.p,q,s.age<s.skipT?s.skip:null);if(h&&!h.inside){best=h.t;what='tank';}
    const o=rayObs(W,s.p,q,false);if(o&&o.t<best){best=o.t;what='ob';}
    const tt=rayTerrain(W,s.p,q);if(tt>=0&&tt<best){best=tt;what='ground';}
    const wy=W.waterY;if(wy!=null&&q.y<wy&&s.p.y>=wy){const k=(s.p.y-wy)/(s.p.y-q.y);if(k<best&&W.terrain.height(s.p.x+(q.x-s.p.x)*k,s.p.z+(q.z-s.p.z)*k)<wy){G.splashWater(new V3().lerpVectors(s.p,q,k),s.kind);}}
    if(!what)break;const hp=new V3().lerpVectors(s.p,q,best);const dir=s.v.clone().normalize();s.dist+=s.p.distanceTo(hp);
    if(s.kind==='smoke'){G.smoke(what==='tank'?hp.clone().addScaledVector(dir,-1.5):hp,s.owner);done=true;break;}
    if(what==='tank'){const r=this.resolve(h,hp,dir,s);if(r==='ric'){const n=h.n;s.v.addScaledVector(n,-2*s.v.dot(n)).multiplyScalar(.6);s.p.copy(hp).addScaledVector(n,.15);q.copy(s.p).addScaledVector(s.v,dt*(1-best));s.dmg*=.5;s.pen*=.6;s.ric++;s.skip=h.tank;s.skipT=s.age+.12;continue;}
     if(s.kind==='he')this.splash(hp,s,h.tank);done=true;}
    else if(what==='ob'){if(o.o.pass){G.knock(o.o,s.owner,dir);s.v.multiplyScalar(.92);continue;}G.hurtOb(o.o,s.dmg*(s.kind==='he'?1.8:1)*(s.gun==='maul'?1.3:1),hp,dir,s.owner,o.n,s.kind);if(s.kind==='he')this.splash(hp,s,null);done=true;}
    else{G.groundHit(hp,dir,s);if(s.kind==='he')this.splash(hp,s,null);done=true;}}
   if(done||s.age>s.life||Math.abs(q.x)>200||Math.abs(q.z)>200){this.shells.splice(i,1);continue;}
   s.dist+=s.p.distanceTo(q);s.p.copy(q);s.v.y-=GRAV*dt;
   if((s.gun==='maul'||s.kind!=='ap')&&Math.random()<.6)G.fx.puff(s.p,1,.4,s.kind==='smoke'?[.85,.85,.85]:[.72,.7,.68],.25,1.1,.9,{a:.3,grav:-.2});}
  for(const s of this.shells){if(ti>=G.fx.tr.length)break;const big=s.gun==='maul';G.fx.tracer(ti++,s.p,s.v,big?5:s.gun==='lance'?6:3.4,TRC[s.kind],big?.11:s.kind==='smoke'?.05:.065);}
  G.fx.hideTracers(ti);}
 // apply a tank hit; returns 'ric' when the shell bounced
 resolve(h,hp,dir,s){const G=this.G,t=h.tank;if(!t.alive)return;const pl=plateAt(h,dir);const att=s.owner;
  if(t.prot>0){G.shieldHit(t,hp);return;}
  const pen=s.pen*(s.kind==='ap'?1-cl(s.dist/700,0,1)*.25:1)*(.92+R(.16));
  const info={p:hp,dir,face:pl.face,part:pl.part,n:h.n,kind:s.kind,gun:s.gun,res:'',mod:null,thick:Math.round(pl.thick)};
  if(s.kind==='ap'){if(s.ric<1&&pl.ang>1.22&&pen<pl.thick*3){G.ricochet(t,att,hp,dir,h.n);return'ric';}
   const eff=pl.thick/Math.max(.17,Math.cos(Math.max(0,pl.ang-.087)));info.eff=Math.round(eff);
   if(pen>=eff){info.res='pen';const k=pickModule(t,pl.part,pl.face,h.lp);if(k)this.module(t,att,k,s.dmg*(.7+R(.6)),info);G.damage(t,att,s.dmg*(.88+R(.24)),info);}
   else{info.res='block';if(pl.track)this.module(t,att,pl.track,s.dmg*.55,info);G.damage(t,att,0,info);}}
  else{const eff=pl.thick/Math.max(.25,pl.cosI);info.eff=Math.round(eff);
   if(pen>=eff){info.res='pen';const k=pickModule(t,pl.part,pl.face,h.lp);if(k)this.module(t,att,k,s.dmg*(.8+R(.5)),info);G.damage(t,att,s.dmg*(.9+R(.2)),info);}
   else{info.res='he';const k=pl.track||(R()<.4?pickModule(t,pl.part,pl.face,h.lp):null);if(k&&(k==='trackL'||k==='trackR'||k==='gun'||k==='turret'))this.module(t,att,k,s.dmg*.45,info);G.damage(t,att,Math.max(s.dmg*.15,s.dmg*.5-eff*.28),info);}}
  if(info.res==='pen'&&att&&att.team!==t.team)att.stats.pens++;else if(info.res==='block')t.stats.blocked++;}
 module(t,att,k,amt,info){const r=t.hurtModule(k,amt);if(!r)return;info.mod=k;info.modState=r;if(att&&att!==t)att.stats.mods++;
  if(r===2&&k==='ammo'&&Math.random()<.25)info.detonate=true;
  if(r===2&&(k==='fuel'||(k==='engine'&&Math.random()<.2))){t.fire=Math.max(t.fire,6);info.fire=true;}
  this.G.moduleHit(t,att,k,r,info);}
 splash(p,s,direct){const G=this.G,R0=s.splash;if(!R0)return;for(const t of G.tanks){if(!t.alive||t===direct||t.prot>0)continue;const d=t.p.distanceTo(p)-t.d.W*.4;if(d>R0)continue;
   const k=1-Math.max(0,d)/R0;const amt=Math.max(0,s.dmg*.42*k-t.armour('hull','top')*.25);
   const lx=(p.x-t.p.x)*Math.cos(t.yaw)-(p.z-t.p.z)*Math.sin(t.yaw);if(k>.3)this.module(t,s.owner,lx>0?'trackL':'trackR',s.dmg*.35*k,{});
   if(amt>1)G.damage(t,s.owner,amt,{p:t.p.clone().setY(t.p.y+1),dir:new V3().subVectors(t.p,p).normalize(),face:'side',part:'hull',splash:true,res:'splash',kind:'he',gun:s.gun});}
  for(const o of G.W.obs){if(!o.alive||o.kind==='bound'||o.hp===Infinity)continue;const d=Math.hypot(o.x-p.x,o.z-p.z)-o.r*.6;if(d<R0)G.hurtOb(o,s.dmg*.7*(1-Math.max(0,d)/R0),null,null,s.owner,null,'he');}
  G.fx.explosion(p,.6+R0*.22,{dust:G.dustCol,debris:true,ground:true});G.shake(p,.4+R0*.15,30+R0*3);}}
