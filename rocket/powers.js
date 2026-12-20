// ROCKET ARENA — power cores: glowing cores drop onto the pitch during play; drive through one to bank a one-shot
// power and fire it when it counts. Logic only (no rendering), so the physics soak can run it headless.
//   PULSE    a shockwave from your car: blasts the ball and shoves rival cars away
//   TETHER   for a few seconds the ball is reeled toward your nose and follows you
//   IGNITE   instantly overcharges the ball for your team (only when the Overcharge twist is on)
//   BULWARK  full boost and an energy shell: you cannot be demolished and you win every shunt
import * as THREE from '../vendor/three.module.min.js';
import {W,L,RB} from './physics.js';
const V=THREE.Vector3;
export const POWERS={
 pulse:{n:'PULSE',css:'#4fe3ff',col:[.3,1.9,2.6],tip:'SHOCKWAVE'},
 tether:{n:'TETHER',css:'#c98bff',col:[1.6,.7,2.8],tip:'REEL THE BALL IN'},
 ignite:{n:'IGNITE',css:'#ffd23f',col:[2.8,1.9,.3],tip:'OVERCHARGE NOW'},
 bulwark:{n:'BULWARK',css:'#6dff9a',col:[.4,2.6,1.0],tip:'SHELL + FULL BOOST'}};
export const PULSE_R=28,TETHER_T=5,BULWARK_T=8,CORE_R=3.3;
// where cores can land: the two wide midfield spots and four spots between the centre circle and each box
export const SPOTS=[[-W*.56,0],[W*.56,0],[-W*.3,-L*.4],[W*.3,-L*.4],[-W*.3,L*.4],[W*.3,L*.4]];
const d=new V(),t1=new V(),f=new V();
export class Cores{
 constructor(){this.list=[];this.t=7;this.on=true;this.oc=true;this.every=11;this.max=2;this.n=0;}
 reset(first=6){this.list.length=0;this.t=first;}
 clearCars(cars){for(const c of cars){c.power=null;c.tetherT=0;c.armorT=0;c.prevUse=false;}}
 spawn(ev){const free=SPOTS.map((s,i)=>i).filter(i=>!this.list.some(c=>c.spot===i));if(!free.length)return;const i=free[Math.random()*free.length|0];
  const ids=Object.keys(POWERS).filter(k=>k!=='ignite'||this.oc);const core={id:ids[Math.random()*ids.length|0],spot:i,x:SPOTS[i][0],z:SPOTS[i][1],age:0,uid:++this.n};this.list.push(core);ev&&ev('spawn',null,core);}
 // one fixed step: spawn timer, pickups, button presses, running effects
 step(dt,cars,ball,live,ev){if(!this.on)return;
  if(live){this.t-=dt;if(this.t<=0){this.t=this.every;if(this.list.length<this.max)this.spawn(ev);}}
  for(const k of this.list)k.age+=dt;
  for(const c of cars){if(c.demoT>0){c.tetherT=0;continue;}
   if(c.armorT>0)c.armorT-=dt;
   if(!c.power&&c.p.y<5.5)for(let i=this.list.length-1;i>=0;i--){const k=this.list[i],dx=c.p.x-k.x,dz=c.p.z-k.z;if(k.age>.6&&dx*dx+dz*dz<CORE_R*CORE_R){c.power=k.id;this.list.splice(i,1);ev&&ev('core',c,k);break;}}
   const press=!!c.ctrl.use&&!c.prevUse;c.prevUse=!!c.ctrl.use;
   if(press&&c.power&&live)this.use(c,cars,ball,ev);
   if(c.tetherT>0){c.tetherT-=dt;// reel the ball toward a point just ahead of the nose; lets go if it gets away
    c.fwd(f);t1.copy(c.p).addScaledVector(f,RB+3.4);t1.y=Math.max(RB,c.p.y+.8);d.subVectors(t1,ball.p);const dist=d.length();
    if(ball.touch!==c&&ball.touch&&ball.touch.team!==c.team&&ball.touchT>c.tetherAt){c.tetherT=0;ev&&ev('snap',c);}else if(dist>60||!live){c.tetherT=0;}else{d.multiplyScalar(7).addScaledVector(t1.subVectors(c.v,ball.v),3.2);const a=d.length();if(a>85)d.multiplyScalar(85/a);ball.v.addScaledVector(d,dt);if(ball.touch!==c){ball.prevTouch=ball.touch;ball.prevTouchT=ball.touchT;ball.touch=c;}}}}}
 use(c,cars,ball,ev){const id=c.power;c.power=null;
  if(id==='pulse'){d.subVectors(ball.p,c.p);const dist=d.length();if(dist<PULSE_R){const k=1-dist/PULSE_R;d.divideScalar(dist||1);d.y=Math.max(d.y,.22);d.normalize();ball.v.multiplyScalar(1-.6*k).addScaledVector(d,38+62*k);
     if(ball.touch!==c){ball.prevTouch=ball.touch;ball.prevTouchT=ball.touchT;ball.touch=c;}}
   for(const o of cars){if(o===c||o.team===c.team||o.demoT>0)continue;d.subVectors(o.p,c.p);const ds=d.length();if(ds>PULSE_R*.8)continue;const k=1-ds/(PULSE_R*.8);d.divideScalar(ds||1);d.y=Math.max(d.y,.35);d.normalize();
    const s=(o.armorT>0?.3:1)*(16+34*k);o.v.addScaledVector(d,s);o.ground=false;o.jumpT=0;o.airT=2;o.dbl=true;}}
  else if(id==='tether'){c.tetherT=TETHER_T;c.tetherAt=ball.touchT;}
  else if(id==='bulwark'){c.armorT=BULWARK_T;c.boost=100;}
  ev&&ev('power',c,id);}}
// CPU: should this car fire its power now?
export function aiUse(c,w){if(!c.power)return false;const ball=w.ball,dir=c.team?-1:1,dist=c.p.distanceTo(ball.p);
 if(c.power==='bulwark')return c.boost<45||w.cars.some(o=>o.team!==c.team&&o.demoT<=0&&o.super&&o.p.distanceToSquared(c.p)<400);
 if(c.power==='ignite')return!ball.charge&&dist<26&&(ball.p.z-c.p.z)*dir>-4;
 if(c.power==='pulse'){if(dist>15)return false;const tz=(ball.p.z-c.p.z)*dir;const own=Math.abs(ball.p.z+dir*L)<30;return own?tz>-2:tz>3&&Math.abs(ball.p.x-c.p.x)<dist*.8;}
 if(c.power==='tether')return dist<16&&c.ground&&(ball.p.z-c.p.z)*dir>-6&&ball.p.y<9;
 return false;}
