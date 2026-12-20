// PRESS AGAIN - one visit to an era: the player body, the Moment, the journal page and every hazard with its telegraph.
// Each hazard warns 0.5 to 1 s before it can hit (a crouch, a rear-back, a shadow, a muzzle flash, a creak), and any hit
// ends the visit with a rewind. Assist mode can slow the game, freeze level timers and make Wren invincible.
import * as THREE from '../vendor/three.module.min.js';
import {Grid,Body,step,feel,FEEL,PW,PH,feetCells,overlap} from './physics.js';
import {makePerson} from './wren.js';
import {makeMoment,makePage,glowTex,MAGENTA} from './world.js';
import {flash} from './beasts.js';
import {DUST} from './fx.js';

const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k;
const box=(x0,y0,x1,y1)=>({x0,y0,x1,y1});
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646;};

export class Visit{
 constructor(era,W,scene,o={}){this.era=era;this.W=W;this.scene=scene;this.o=o;this.G=new Grid(era.map);
  this.f=feel(era.feel?FEEL[era.feel]:null);this.side=o.side||(this.G.marks.R&&Math.random()<.5?'R':'L');
  this.wren=makePerson('wren');scene.add(this.wren.root);
  // the Moment and the page
  const[bc,br]=this.G.marks.B[0];this.goal=box(bc-.4,10-br-.1,bc+1.4,11-br+.6);
  this.moment=makeMoment();this.moment.position.set(bc+.5,10-br,W.Z+.15);scene.add(this.moment);if(era.id==='home'){this.moment.visible=false;}
  if(this.G.marks['*']){const[pc,pr]=this.G.marks['*'][0];this.pagePos=[pc+.5,10-pr+.5];this.pageBox=box(pc+.1,10-pr+.05,pc+.9,10-pr+.95);this.page=makePage();this.page.position.set(pc+.5,10-pr+.5,W.Z+.25);scene.add(this.page);}
  this.got=!!o.got;if(this.got&&this.page)this.page.visible=false;
  // bubble for the Moon
  if(era.id==='moon'){// a soap-film air bubble: clear in the middle, a bright iridescent rim, a window highlight; it shrinks and blushes red as the air runs out
   this.bubble=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:{value:1},uT:{value:0},uLow:{value:0}},
    vertexShader:'varying vec3 vN,vV,vP;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vP=position;gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform float uA,uT,uLow;varying vec3 vN,vV,vP;void main(){float d=abs(dot(normalize(vN),normalize(vV))),r=pow(1.-d,2.6);'+
     'float h=fract(r*1.7+vP.y*.35+uT*.05);vec3 film=.5+.5*cos(6.2832*(h+vec3(0.,.33,.67)));vec3 c=mix(vec3(1.,.42,.85),film,.55);c=mix(c,vec3(1.,.25,.2),uLow);'+
     'float sp=pow(max(0.,dot(normalize(vN),normalize(vec3(-.45,.6,.65)))),40.)*1.4+pow(max(0.,dot(normalize(vN),normalize(vec3(.5,-.45,.7)))),90.)*.5;'+
     'gl_FragColor=vec4(c*(r*1.25+.035)*uA+vec3(sp)*uA,1.);}'}));scene.add(this.bubble);}
  // ice age mammoth ride, crew, barrels, ropes
  this.mov=[];this.hz=[];this.fx=[];this.t=0;this.P=o.fx||null;this.dust=DUST[era.id]||DUST.home;this.stepD=0;this.inDir=0;this.rewinding=false;this.rewinds=o.rewinds||0;this.trail=[];
  this.build();this.reset(this.side);}
 build(){const e=this.era.id,W=this.W,S=this.scene;
  if(e==='cretaceous'){const r=this.W.actors.rex;this.rex={r,home:r.root.position.x,x:r.root.position.x,dir:-1,st:'sleep',t:0,snapT:0,lost:0};}
  if(e==='iceage'){const m=W.actors.mammoth;this.mam={m,x:m.root.position.x,dir:1,pause:0,solid:{x0:0,x1:0,y0:2,y1:4.35,dx:0,dy:0,ice:false}};this.mov.push(this.mam.solid);
   const c=W.actors.cat;this.cat={c,home:[c.root.position.x,c.root.position.y],x:c.root.position.x,y:c.root.position.y,st:'watch',t:0,cool:0};
   this.cracks=[...this.G.marks.C||[]].map(([c,r])=>({c,r,t:-1,mesh:W.cells.get(c+','+r)}));}
  if(e==='pompeii'){this.stones=[];this.roofLoad=new Map();this.roofCells=(this.G.marks['^']||[]).map(([c,r])=>({c,r,mesh:this.W.cells.get(c+','+r),fall:0}));
   this.stoneM=new THREE.MeshStandardMaterial({color:0xb8aa98,roughness:1,emissive:0x2a0a00});this.markM=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.5,depthWrite:false});this.piles=[];}
  if(e==='pirates'){this.crew=(this.G.marks.X||[]).map(([c,r],i)=>{const p=makePerson('sailor');S.add(p.root);return{p,x0:c+.5,x:c+.5,dir:i?-1:1,y:10-r};});
   this.barrelM=new THREE.MeshStandardMaterial({color:0x7a5030,roughness:.7,map:null});
   this.barrels=[6.2,13.6].map(x=>{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.9,14),this.barrelM);b.rotation.x=Math.PI/2;b.castShadow=true;g.add(b);
    for(const z of[-.3,.3]){const h=new THREE.Mesh(new THREE.TorusGeometry(.43,.03,6,16),new THREE.MeshStandardMaterial({color:0x3a3a3a,metalness:.7}));h.position.z=z;g.add(h);}this.W.ship.add(g);return{g,x0:x,x,v:0};});
   const boom=new THREE.Group();boom.position.set(9.5,3.1,this.W.Z-.55);const bm=new THREE.Mesh(new THREE.CylinderGeometry(.13,.16,5.4,10),new THREE.MeshStandardMaterial({color:0x6a4428}));bm.rotation.z=Math.PI/2;bm.position.x=-2.7;bm.castShadow=true;boom.add(bm);
   const sail=new THREE.Mesh(new THREE.PlaneGeometry(5,1.6),new THREE.MeshStandardMaterial({color:0xe8dcc0,side:THREE.DoubleSide}));sail.position.set(-2.7,.8,0);boom.add(sail);this.W.ship.add(boom);this.boom={g:boom,ph:0,warn:false};
   this.ropes=this.W.ropes.map(r=>({...r,a:0,w:0,cool:0}));this.ball=new THREE.Mesh(new THREE.SphereGeometry(.22,12,8),new THREE.MeshStandardMaterial({color:0x1a1a1a,metalness:.6,roughness:.4}));this.ball.visible=false;S.add(this.ball);
   this.ring=new THREE.Mesh(new THREE.RingGeometry(.6,.9,32),new THREE.MeshBasicMaterial({color:0xff4a2a,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));this.ring.rotation.x=-Math.PI/2;this.ring.visible=false;S.add(this.ring);}
  if(e==='moon'){}
 }
 reset(side){this.side=side;const[sc,sr]=this.G.marks[side][0];this.G.reset();
  this.b=new Body(sc+.5,10-sr,this.f);this.b.face=side==='R'?-1:1;this.t=0;this.spawnT=0;this.dead=null;this.pressed=false;this.trail.length=0;this.hidden=false;this.lastSafe=[this.b.x,this.b.y];this.moved=false;this.stepD=0;this.airLeft=60;this.lt=0;this.timeLeft=this.era.limit||0;this.creaked=false;
  for(const m of this.fx)this.scene.remove(m);this.fx.length=0;
  if(this.rex){const R=this.rex;R.x=R.r.root.position.x=R.home;R.dir=-1;R.st='sleep';R.t=0;R.snapT=0;R.r.st.mode='sleep';R.r.st.open=0;R.r.st.lunge=0;}
  if(this.mam){this.mam.x=10;this.mam.dir=1;this.mam.pause=0;}
  if(this.cat){Object.assign(this.cat,{x:this.cat.home[0],y:this.cat.home[1],st:'watch',t:0,cool:1.5});}
  if(this.cracks)for(const k of this.cracks){k.t=-1;k.grow=1;k.mesh.scale.setScalar(1);k.mesh.position.x=k.c+.5;k.mesh.visible=true;k.mesh.position.y=10-k.r+.5;k.mesh.rotation.set(0,0,0);}
  if(this.stones){for(const s of this.stones){this.scene.remove(s.m);this.scene.remove(s.mk);}this.stones.length=0;this.roofLoad.clear();for(const p of this.piles)this.scene.remove(p);this.piles.length=0;this.spawnS=.8;
   for(const rc of this.roofCells){rc.mesh.visible=true;rc.mesh.position.y=10-rc.r+.75;rc.mesh.rotation.set(0,0,0);rc.fall=0;}const S=this.W.props.surge;S.visible=false;this.W.props.surgeFront.visible=false;this.surgeX=-8;}
  if(this.crew)for(const c of this.crew){c.x=c.x0;}
  if(this.barrels){for(const b of this.barrels){b.x=b.x0;b.v=0;}this.pitch=0;this.pitchDir=1;this.pitchT=0;this.boom.ph=2;this.boom.warn=false;this.cannonT=4;this.shot=null;this.ball.visible=false;this.ring.visible=false;for(const r of this.ropes){r.a=0;r.w=0;r.cool=0;}this.onRope=null;}
  if(this.era.id==='moon'){const P=this.W.props;P.ascent.position.y=2.3;P.flag.rotation.z=0;this.lift=0;}
  this.b.ground=false;for(let i=0;i<30&&!this.b.ground;i++)step(this.b,{},1/60,this.G,this.mov);}
 hit(why){if(this.dead||this.pressed)return;if(this.o.assist&&this.o.assist.inv){if(why==='water'||why==='pit'||why==='air'){this.b.x=this.lastSafe[0];this.b.y=this.lastSafe[1]+.05;this.b.vx=this.b.vy=0;this.b.dead=null;}return;}
  this.dead=why;this.ev.push('hit');}
 /* one fixed step; inp from the game; returns events */
 update(dt,inp){const ev=this.ev=[];if(this.dead||this.pressed)return ev;this.inpAct=inp.actHit||inp.act;this.inpU=inp.u;this.inDir=(inp.r?1:0)-(inp.l?1:0);if(this.inDir||inp.jump)this.moved=true;this.t+=dt;this.spawnT+=dt;const b=this.b,e=this.era.id;
  const tf=this.o.assist&&this.o.assist.freeze?0:dt; // timers that can be frozen in assist
  this.levelT=(this.levelT||0);
  // rope: the actor owns the body while it hangs on
  if(this.onRope){this.ropeStep(dt,inp,ev);}
  else{const evs=step(b,inp,dt,this.G,this.mov);for(const x of evs)ev.push(x);}
  if(b.dead){if(b.dead==='water')this.splash(b.x,1,1);this.hit(b.dead);b.dead=null;}
  this.feet(dt,ev);
  if(b.ground&&!b.gnd&&!this.dangerAt(b.x))this.lastSafe=[b.x,b.y];
  this.trail.push([b.x,b.y]);if(this.trail.length>240)this.trail.shift();
  // the page
  if(this.page&&!this.got&&overlap(b.box(),this.pageBox)){this.got=true;ev.push('page');}
  // the Moment
  this.near=overlap(b.box(),this.goal);if(this.near&&inp.actHit&&!this.onRope){this.pressed=true;ev.push('press');}
  // era hazards
  if(e==='cretaceous')this.rexStep(dt);if(e==='iceage')this.iceStep(dt);if(e==='pompeii')this.pomStep(dt,tf);if(e==='pirates')this.shipStep(dt);if(e==='moon')this.moonStep(dt,tf);
  return ev;}
 dangerAt(x){const r=this.G;return false;}
 /* ---------------- what the ground throws up ---------------- */
 puff(n,x,y,o={}){if(!this.P)return;const d=this.dust;this.P.burst(n,x,y,this.W.Z+.9,Object.assign({c:d[0],a:d[1],g:d[2],life:.45*d[3],sp:1.4,s:.24,flat:true,depth:1.2,drag:d[2]<1?.6:2.5},o));
  if(d[4]&&n>2)this.P.burst(Math.ceil(n/2),x,y,this.W.Z+.9,{c:d[4],a:.9,g:d[2]*2,life:.5*d[3],sp:(o.sp||1.4)*1.5,s:.09,grow:0,add:true,depth:1.2});}
 splash(x,y,k=1){if(!this.P)return;this.P.burst(26*k,x,y,this.W.Z+1,{c:0xcfeeff,a:.85,g:11,life:.8,sp:4.5,up:3.5,s:.16,grow:.4,drag:.6,depth:1.4});this.P.burst(10*k,x,y,this.W.Z+1,{c:0xffffff,a:.5,g:1,life:.9,sp:1.2,s:.5,grow:2,flat:true});}
 feet(dt,ev){const b=this.b,P=this.P;if(!P)return;const y=b.y+.04,ice=b.surface==='ice',sp=Math.abs(b.vx);
  for(const e of ev){if(e==='jump'&&!b.climb)this.puff(4,b.x,y,{sp:1.1,dx:-b.vx*.12});
   if(e==='land'){const k=Math.min(1,Math.abs(this.lastVy||0)/14);this.puff(5+Math.round(k*9),b.x,y,{sp:1.6+k*2.2,s:.26+k*.14,spread:.5});this.impact=k;}}
  this.lastVy=b.ground?0:b.vy;
  if(b.ground&&!b.climb&&sp>1){this.stepD+=sp*dt;
   const slip=ice&&(this.inDir===0||Math.sign(b.vx)!==this.inDir),skid=!ice&&sp>2.2&&this.inDir&&Math.sign(b.vx)!==this.inDir;
   if(slip||skid){if(this.stepD>.22){this.stepD=0;this.puff(2,b.x+Math.sign(b.vx)*.3,y,{sp:1.2,dx:b.vx*.35,up:.8,s:slip?.16:.22,flat:false});if(slip)P.burst(2,b.x+Math.sign(b.vx)*.3,y,this.W.Z+.9,{c:0xdff6ff,a:.9,g:6,life:.35,sp:1.8,dx:b.vx*.4,up:1.4,s:.07,grow:0,add:true});
     if(!this.slideS||this.t-this.slideS>.25){this.slideS=this.t;ev.push(slip?'slide':'skid');}}}
   else if(this.stepD>1.25){this.stepD=0;this.puff(2,b.x-b.face*.2,y,{sp:.7,dx:-b.vx*.1,s:.17});ev.push('step');}}}
 /* ---------------- Late Cretaceous: the tyrannosaur ---------------- */
 rexStep(dt){const R=this.rex,b=this.b,r=R.r,pb=b.box();R.t+=dt;
  this.hidden=b.ground&&!b.gnd&&b.x>11.25&&b.x<13.75&&b.y<1.3&&Math.abs(b.vx)<.5;
  const onFloor=b.ground&&b.y<1.2;
  if(R.st==='sleep'){r.st.mode='sleep';if(onFloor||this.t>10){R.st='roar';R.t=0;this.ev.push('roar');}}
  else if(R.st==='roar'){r.st.mode='idle';r.st.open=R.t<1.2?1:0;r.st.look=R.t<1.2?.6:0;if(R.t>1.3){R.st='patrol';R.t=0;}}
  else{const dx=b.x-R.x,see=!this.hidden&&b.y<6&&Math.abs(dx)<9;
   if(R.st==='patrol'||R.st==='lost'){if(see&&R.st!=='lost'){R.st='chase';R.t=0;this.ev.push('growl');}
    if(R.st==='lost'&&R.t>2){R.st='patrol';R.t=0;}
    const sp=R.st==='lost'?.4:1.7;R.x+=R.dir*sp*dt;r.st.mode='walk';r.update(0,sp);if(R.x<5.4){R.x=5.4;R.dir=1;}if(R.x>14.6){R.x=14.6;R.dir=-1;}}
   else if(R.st==='chase'){if(this.hidden){R.st='lost';R.t=0;this.ev.push('sniff');}
    else{R.dir=dx>0?1:-1;const ahead=dx*R.dir;
     if(ahead>.5&&ahead<4.3&&b.y<5.6){R.st='windup';R.t=0;this.ev.push('growl');}
     else{R.x+=R.dir*4.4*dt;r.st.mode='chase';}if(R.x<5.4)R.x=5.4;if(R.x>14.6)R.x=14.6;if(!see&&R.t>1.5){R.st='lost';R.t=0;}}}
   else if(R.st==='windup'){r.st.mode='idle';r.st.open=.6;r.st.lunge=-.4;if(R.t>.5){R.st='snap';R.t=0;this.ev.push('snap');}}
   else if(R.st==='snap'){r.st.lunge=1;r.st.open=R.t<.12?1:0;const x0=R.dir>0?R.x+1.4:R.x-4.4,x1=R.dir>0?R.x+4.4:R.x-1.4;if(R.t<.28&&overlap(pb,box(x0,1.4,x1,5.7)))this.hit('rex');if(R.t>.7){R.st='chase';R.t=0;r.st.lunge=0;}}
   // body contact
   if(overlap(pb,box(R.x-2.6,1,R.x+2.6,3.3))||overlap(pb,box(R.dir>0?R.x+1.5:R.x-3,2.6,R.dir>0?R.x+3:R.x-1.5,3.9)))this.hit('rex');}
  r.root.position.x=R.x;r.root.scale.x=R.dir;const spd=R.st==='chase'?4.4:R.st==='patrol'?1.7:R.st==='lost'?.4:0;r.update(dt,spd);
  if(spd>1){R.stepD=(R.stepD||0)+spd*dt;if(R.stepD>1.5){R.stepD=0;this.puff(spd>3?7:3,R.x-R.dir*.3,1.05,{sp:1.6,s:.3});if(spd>3)this.ev.push('stomp');}}}
 /* ---------------- Ice Age: cracking ice, the mammoth, the sabre-tooth ---------------- */
 iceStep(dt){const b=this.b,pb=b.box(),M=this.mam;
  // mammoth walks the shelf, pausing to trumpet at each end; its back is a moving platform
  const ox=M.x;if(M.pause>0){M.pause-=dt;M.m.update(dt,0);}else{M.x+=M.dir*.95*dt;M.m.update(dt,.95);if(M.x>12.4||M.x<7.6){M.x=cl(M.x,7.6,12.4);M.dir*=-1;M.pause=1.2;this.ev.push('trumpet');if(this.P)this.P.burst(7,M.x+M.dir*-2.1,3.6,this.W.Z+.6,{c:0xffffff,a:.5,g:-.6,life:1.1,sp:.8,dx:M.dir*-1.2,s:.3,grow:2.5});}}
  M.solid.dx=M.x-ox;M.solid.x0=M.x-1.45;M.solid.x1=M.x+1.45;M.m.root.position.x=M.x;M.m.root.scale.x=M.dir;
  // cracking ice
  const fc=feetCells(b);for(const k of this.cracks){if(k.t<0&&fc.some(([c,r])=>c===k.c&&r===k.r)){k.t=0;this.ev.push('crack');}
   if(k.t>=0){k.t+=dt;if(k.t<.6){k.mesh.position.x=k.c+.5+Math.sin(k.t*90)*.03;}else{if(!this.G.broken.has(k.c+','+k.r)){this.G.broken.add(k.c+','+k.r);this.ev.push('splash');if(this.P){this.P.burst(12,k.c+.5,10-k.r+.5,this.W.Z+1,{c:0xbfe8ff,a:.9,g:9,life:.8,sp:2.6,s:.14,grow:0,depth:1.6});if(k.r>=9)this.splash(k.c+.5,1,.6);}}k.mesh.position.y-=dt*3;k.mesh.rotation.z+=dt;if(k.mesh.position.y<-1)k.mesh.visible=false;
     // the gap freezes over again after a while (never under Wren), so a missed step is not a dead end
     if(k.t>5.5&&!overlap(pb,box(k.c-.1,10-k.r-.1,k.c+1.1,11-k.r+.1))){this.G.broken.delete(k.c+','+k.r);k.t=-1;k.grow=0;k.mesh.visible=true;k.mesh.position.set(k.c+.5,10-k.r+.5,k.mesh.position.z);k.mesh.rotation.set(0,0,0);if(this.P)this.P.burst(8,k.c+.5,10-k.r+.5,this.W.Z+1,{c:0xdff6ff,a:.9,g:0,life:.6,sp:1,s:.1,grow:0,add:true});}}}
   if(k.grow!==undefined&&k.grow<1){k.grow=Math.min(1,k.grow+dt*3);k.mesh.scale.setScalar(.3+.7*k.grow);}}
  // the cat: watches, crouches for 0.75 s (the warning), pounces at where Wren was, then pads home
  const C=this.cat,c=C.c;C.t+=dt;C.cool-=dt;const dx=b.x-C.x,dy=b.y-C.y;
  if(C.st==='watch'){c.st.crouch=lerp(c.st.crouch,0,dt*6);c.root.scale.x=dx<0?-1:1;c.update(dt,0);
   if(C.cool<=0&&this.spawnT>1.2&&Math.abs(dx)<6.5&&dy>-4.5&&dy<2.5){C.st='crouch';C.t=0;C.tx=b.x;C.ty=b.y;this.ev.push('growl');}}
  else if(C.st==='crouch'){c.st.crouch=Math.min(1,C.t/.3);c.update(dt,0);if(C.t>.75){C.st='pounce';C.t=0;C.x0=C.x;C.y0=C.y;C.tx=cl(b.x,4.5,18.5);C.ty=b.ground?b.y:C.ty;this.ev.push('pounce');}}
  else if(C.st==='pounce'){const k=Math.min(1,C.t/.6);C.x=lerp(C.x0,C.tx,k);C.y=lerp(C.y0,C.ty,k)+Math.sin(k*Math.PI)*2.2;c.st.air=1;c.st.crouch=0;c.update(dt,0);
   if(k>=1){C.st='prowl';C.t=0;c.st.air=0;this.puff(9,C.x,C.y+.05,{sp:2.4,s:.3});}}
  else if(C.st==='prowl'){c.update(dt,0);if(C.t>1){C.st='home';C.t=0;C.x0=C.x;C.y0=C.y;}}
  else if(C.st==='home'){const k=Math.min(1,C.t/.8);C.x=lerp(C.x0,C.home[0],k);C.y=lerp(C.y0,C.home[1],k)+Math.sin(k*Math.PI)*2.5;c.st.air=k<1?1:0;c.root.scale.x=C.home[0]>C.x0?1:-1;c.update(dt,0);if(k>=1){C.st='watch';C.cool=2.2;}}
  c.root.position.set(C.x,C.y,c.root.position.z);
  if(C.st==='pounce'||C.st==='prowl'){if(overlap(pb,box(C.x-.8,C.y,C.x+.8,C.y+1.05)))this.hit('cat');}}
 /* ---------------- Pompeii: pumice, roofs, the surge ---------------- */
 pomStep(dt,tf){const b=this.b,pb=b.box(),S=this.scene;this.levelT=(this.levelT||0);this.lt=(this.lt||0)+tf;const LIM=this.era.limit;
  // pumice: a shadow grows for 0.5 s before each stone lands
  this.spawnS-=dt;if(this.spawnS<=0){const heat=Math.min(1,this.lt/LIM);this.spawnS=lerp(.75,.32,heat)*(.7+rnd()*.6);
   const x=(rnd()<.45?b.x+(rnd()-.5)*3:1+rnd()*18);const c=Math.floor(cl(x,.2,19.8));let r=0;while(r<11&&!(this.G.solidAt(c,r)||this.G.onewayAt(c,r)))r++;const yI=r<11?11-r:-1;
   const m=new THREE.Mesh(new THREE.DodecahedronGeometry(.22+rnd()*.12,0),this.stoneM);m.castShadow=true;S.add(m);const mk=new THREE.Mesh(new THREE.CircleGeometry(.5,20),this.markM);mk.rotation.x=-Math.PI/2;mk.position.set(c+.5,yI+.03,this.W.Z+.4);mk.scale.setScalar(.2);S.add(mk);
   this.stones.push({m,mk,x:c+.5,y0:yI+12,yI,c,r,t:0});}
  for(const s of this.stones){s.t+=dt;const k=s.t/.5;s.m.position.set(s.x,lerp(s.y0,s.yI+.2,Math.min(1,k*k)),this.W.Z+.3);s.m.rotation.x+=dt*8;s.mk.scale.setScalar(.2+Math.min(1,k)*.8);s.mk.material.opacity=.25+Math.min(1,k)*.45;
   if(k<1&&overlap(pb,box(s.x-.3,s.m.position.y-.3,s.x+.3,s.m.position.y+.3)))this.hit('pumice');
   if(k>=1&&!s.done){s.done=true;this.ev.push('thud');this.puff(6,s.x,s.yI+.05,{sp:2,s:.24});if(this.P)this.P.burst(4,s.x,s.yI+.1,this.W.Z+.6,{c:0xff8a3a,a:1,g:7,life:.5,sp:2.6,up:1.5,s:.07,grow:0,add:true});if(Math.abs(b.x-s.x)<.6&&b.y<s.yI+1.6&&b.y>s.yI-.5)this.hit('pumice');
    if(this.G.ch(s.c,s.r)==='^'){const key=this.roofGroup(s.c,s.r);const n=(this.roofLoad.get(key)||0)+1;this.roofLoad.set(key,n);
     const p=new THREE.Mesh(new THREE.DodecahedronGeometry(.2,0),this.stoneM);p.position.set(s.x+(rnd()-.5)*.6,s.yI+.12,this.W.Z+(rnd()-.5)*1.4);S.add(p);this.piles.push(p);p.userData.roof=key;
     if(n>=5)this.collapseRoof(key);}}}
  this.stones=this.stones.filter(s=>{if(s.t>.9){S.remove(s.m);S.remove(s.mk);return false;}return true;});
  for(const rc of this.roofCells)if(rc.fall){rc.fall+=dt;rc.mesh.position.y-=dt*(2+rc.fall*8);rc.mesh.rotation.z+=dt*(rc.c%2?1:-1);if(rc.mesh.position.y<-1)rc.mesh.visible=false;}
  // the surge: an ash cloud creeps across the sky, then sweeps the town when the clock runs out
  const P=this.W.props,frac=Math.min(1,this.lt/LIM);P.surge.visible=true;
  if(this.lt<LIM){P.surge.position.set(-6+frac*16,4.5,0);P.surge.scale.set(1,.55+frac*.2,1);}
  else{this.surgeX+=dt*11;P.surge.position.set(this.surgeX+2,0,0);P.surge.scale.set(1,1,1);P.surgeFront.visible=true;P.surgeFront.position.set(this.surgeX-15,5,1.5);if(this.surgeX>b.x-.3)this.hit('surge');if(this.surgeX<.5)this.ev.push('rumble');}
  this.timeLeft=Math.max(0,LIM-this.lt);}
 roofGroup(c,r){let a=c;while(this.G.rows[r][a-1]==='^')a--;return a+','+r;}
 collapseRoof(key){const[a,r]=key.split(',').map(Number);let c=a;while(this.G.rows[r][c]==='^'){this.G.broken.add(c+','+r);const rc=this.roofCells.find(q=>q.c===c&&q.r===r);if(rc)rc.fall=.01;c++;}
  for(const p of this.piles)if(p.userData.roof===key)p.visible=false;this.ev.push('collapse');
  for(let x=a;x<c;x++)this.puff(10,x+.5,10-r+.6,{sp:2.6,s:.5,life:1.1,a:.75,flat:false});}
 /* ---------------- Pirate ship: ropes, crew, barrels, boom, cannon ---------------- */
 shipStep(dt){const b=this.b,pb=b.box(),Z=this.W.Z;
  // deck pitch every 6 s, with a creak a second before; barrels roll downhill
  this.pitchT+=dt;if(this.pitchT>5&&!this.creaked){this.creaked=true;this.ev.push('creak');}if(this.pitchT>6){this.pitchT=0;this.creaked=false;this.pitchDir*=-1;this.ev.push('roll');}
  this.pitch=lerp(this.pitch,this.pitchDir*.016,dt*1.5);{const a=this.pitch,S=this.W.ship;S.rotation.z=a;S.position.set(10-(10*Math.cos(a)-2*Math.sin(a)),2-(10*Math.sin(a)+2*Math.cos(a))+Math.sin(this.t*.9)*.04,0);}
  for(const k of this.barrels){const g=-this.pitchDir;k.v=lerp(k.v,g*4.2,dt*2.2);k.x+=k.v*dt;if(k.x<3.5){k.x=3.5;k.v=0;}if(k.x>16.5){k.x=16.5;k.v=0;}
   k.g.position.set(k.x,2.43,Z+.1);k.g.rotation.z-=k.v*dt/.42;if(overlap(pb,box(k.x-.42,2,k.x+.42,2.86)))this.hit('barrel');}
  // crew patrol the deck
  for(const c of this.crew){c.x+=c.dir*1.35*dt;if(c.x<3.6||c.x>16.4||(rnd()<.003)){c.dir*=-1;c.x=cl(c.x,3.6,16.4);}c.p.root.position.set(c.x,2,Z-.25);c.p.face(c.dir);c.p.pose('run',1.35*c.dir,0,dt);
   if(overlap(pb,box(c.x-.32,2,c.x+.32,3.4)))this.hit('crew');}
  // the boom swings round the mast; it sweeps the aft deck as it crosses the plane
  const B=this.boom;B.ph+=dt;const ang=Math.sin(B.ph*Math.PI*2/8)*1.35;B.g.rotation.y=ang;const near=Math.abs(ang)<.75&&Math.abs(Math.cos(B.ph*Math.PI*2/8))>.1;
  if(Math.abs(ang)<.6&&!B.warn){B.warn=true;this.ev.push('creak');}if(Math.abs(ang)>.9)B.warn=false;
  if(Math.abs(ang)<.16&&overlap(pb,box(4.2,2.75,8.85,3.45)))this.hit('boom');
  // cannon volleys: a muzzle flash, then one second later the ball lands on the marked spot
  this.cannonT-=dt;const mz=this.W.props.muzzles;for(const m of mz)m.material.opacity=Math.max(0,m.material.opacity-dt*2.5);
  if(this.cannonT<=0&&!this.shot){this.cannonT=3.2+rnd()*2.2;const tx=cl(rnd()<.5?b.x+(rnd()-.5)*2:2+rnd()*16,1,19);const c=Math.floor(tx);let r=0;while(r<11&&!(this.G.solidAt(c,r)||this.G.onewayAt(c,r)))r++;
   this.shot={x:tx,y:r<11?11-r:2,t:0};mz[(rnd()*mz.length)|0].material.opacity=1;this.ev.push('flash');this.ring.visible=true;this.ring.position.set(tx,this.shot.y+.04,Z+.3);}
  if(this.shot){const s=this.shot;s.t+=dt;const k=Math.min(1,s.t);const N=this.W.props.navy.position;this.ball.visible=k>.05;this.ball.position.set(lerp(N.x,s.x,k),lerp(4,s.y+.3,k)+Math.sin(k*Math.PI)*9,lerp(N.z,Z+.2,k));this.ring.material.opacity=.4+.5*Math.abs(Math.sin(s.t*12));
   if(k>=1){this.ev.push('cannon');if(this.P){this.P.burst(18,s.x,s.y+.2,Z+.4,{c:0xffb050,a:1,g:5,life:.5,sp:5,up:2,s:.2,grow:.5,add:true});this.P.burst(14,s.x,s.y+.2,Z+.4,{c:0x4a4038,a:.7,g:-.5,life:1.2,sp:2,s:.5,grow:2});this.P.burst(12,s.x,s.y+.2,Z+.4,{c:0x8a5a34,a:1,g:12,life:.9,sp:5,up:3,s:.1,grow:0});this.P.ring(s.x,s.y+.3,Z+1,{c:0xffc070,s0:.3,s1:2.6,life:.35,a:.8});}this.ball.visible=false;this.ring.visible=false;if(Math.hypot(b.x-s.x,(b.y+.6)-(s.y+.4))<1.25)this.hit('cannon');this.blast=[s.x,s.y];this.shot=null;}}
  // ropes: idle sway, grab with action or up while touching the lower rope
  for(const r of this.ropes){r.cool-=dt;if(this.onRope!==r){r.w+=(-18/r.len*Math.sin(r.a))*dt;r.w*=.995;r.a+=r.w*dt;r.a=cl(r.a,-1.2,1.2);if(Math.abs(r.a)<.02&&Math.abs(r.w)<.05){r.w+=.15;}}
   r.g.rotation.z=r.a;
   if(!this.onRope&&r.cool<=0&&!b.climb){const ax=r.x+Math.sin(r.a)*(r.len-.6),ay=r.y-Math.cos(r.a)*(r.len-.6);const hx=b.x,hy=b.y+PH*.85;
    const dist=segDist(hx,hy,r.x,r.y,r.x+Math.sin(r.a)*r.len,r.y-Math.cos(r.a)*r.len);if(dist<.45&&(this.inpAct||!b.ground)&&(this.inpU||this.inpAct)){this.onRope=r;const along=Math.hypot(hx-r.x,hy-r.y);r.hold=cl(along,1.2,r.len-.1);r.w+=b.vx/r.hold*.8;this.ev.push('rope');}}}}
 ropeStep(dt,inp,ev){const r=this.onRope,b=this.b,dir=(inp.r?1:0)-(inp.l?1:0);
  r.w+=(-18/r.hold*Math.sin(r.a)+dir*2.4)*dt;r.w*=.998;r.a+=r.w*dt;if(Math.abs(r.a)>1.35){r.a=Math.sign(r.a)*1.35;r.w*=-.3;}
  if(inp.u)r.hold=Math.max(1.2,r.hold-dt*1.5);if(inp.d)r.hold=Math.min(r.len-.1,r.hold+dt*1.5);
  const hx=r.x+Math.sin(r.a)*r.hold,hy=r.y-Math.cos(r.a)*r.hold;b.x=hx;b.y=hy-PH*.88;b.vx=Math.cos(r.a)*r.w*r.hold;b.vy=Math.sin(r.a)*r.w*r.hold;b.ground=false;if(dir)b.face=dir;
  if(inp.jumpHit){this.onRope=null;r.cool=.35;b.vy=Math.max(b.vy,0)+this.f.v0*.75;b.vx*=1.15;b.cut=false;ev.push('jump');}
  // keep inside the screen and out of walls
  b.x=cl(b.x,PW/2,20-PW/2);if(this.G.solidAt(Math.floor(b.x),Grid.row(b.y+.7))){this.onRope=null;r.cool=.35;}}
 /* ---------------- the Moon: air and liftoff ---------------- */
 moonStep(dt,tf){this.lt=(this.lt||0)+tf;const LIM=this.era.limit;this.timeLeft=Math.max(0,LIM-this.lt);
  const P=this.W.props;if(this.lt>=LIM){this.lift+=dt;P.ascent.position.y=2.3+this.lift*this.lift*3;P.flag.rotation.z=Math.min(1.45,this.lift*2.2);if(this.lift<.05)this.ev.push('liftoff');if(this.P&&this.lift<.8)this.P.burst(3,P.lm.position.x,2.2,P.lm.position.z,{c:0xc8c6c0,a:.7,g:.2,life:2.5,sp:5,s:.5,grow:2,flat:true,depth:3,drag:.4});if(this.lift>1.1)this.hit('air');}}
 /* ---------------- visuals ---------------- */
 draw(dt,T){const b=this.b,w=this.wren;w.root.position.set(b.x,b.y,0);w.face(b.face);
  const sp=Math.abs(b.vx),ice=b.surface==='ice';let st='idle';
  if(this.rewinding)st='rewind';else if(this.pressed)st='press';else if(this.onRope)st='swing';else if(b.climb)st='climb';else if(this.hidden)st='hide';else if(!b.ground)st=b.vy>0?'jump':'fall';
  else if(ice&&sp>1.2&&(this.inDir===0||Math.sign(b.vx)!==this.inDir))st='slide';else if(sp>2.2&&this.inDir&&Math.sign(b.vx)!==this.inDir)st='skid';else if(sp>.4)st='run';
  if(b.ground&&this.landK>0&&(st==='idle'||st==='run'&&sp<2))st='land';this.landK=Math.max(0,(this.landK||0)-dt);
  if(st==='idle'&&this.rewinds>0&&!this.moved&&this.spawnT<.6)st='daze';
  const mp=this.moment.position,dmx=mp.x-b.x,dmy=mp.y+.6-(b.y+1.2),seeM=this.moment.visible&&Math.hypot(dmx,dmy)<7;
  this.pst=st;w.pose(st,b.vx,b.vy,dt,{era:this.era.id,rope:this.onRope?this.onRope.a:0,look:seeM?[dmx,dmy]:null});
  // the Moment glows and bobs; its light breathes
  const u=this.moment.userData;u.btnM.emissiveIntensity=2+Math.sin(T*3)*.6+(this.near?1.5:0);u.light.intensity=4+Math.sin(T*3)*1.2+(this.near?3:0);u.halo.material.opacity=.6+Math.sin(T*3)*.2;u.btn.position.y=.66-(this.pressed?.04:0);if(u.anim)u.anim(T,dt,this.near,this.pressed);
  if(this.P&&this.moment.visible&&(this.sparkT=(this.sparkT||0)-dt)<0){this.sparkT=this.near?.05:.16;this.P.burst(1,mp.x,mp.y+.75,mp.z,{c:0xff8ad8,a:.9,g:-1.2,life:1.1,sp:.5,up:.6,s:.07,grow:0,add:true,spread:.5,depth:.5});}
  if(this.page&&!this.got){this.page.position.y=this.pagePos[1]+Math.sin(T*2)*.08;this.page.rotation.y=Math.sin(T*1.3)*.6;}if(this.page)this.page.visible=!this.got;
  if(this.bubble){const k=Math.max(.05,(this.timeLeft??60)/60);this.bubble.position.set(b.x,b.y+.75,0);this.bubble.scale.setScalar(.95+k*.55);const u=this.bubble.material.uniforms;u.uT.value=T;u.uA.value=.55+.45*k;u.uLow.value=k<.25?.5+.5*Math.abs(Math.sin(T*6)):0;}
  if(this.rex)flash(this.rex.r,this.rex.st==='windup'?.25+Math.sin(T*40)*.2:0);}
 dispose(){this.scene.remove(this.wren.root);this.scene.remove(this.moment);if(this.page)this.scene.remove(this.page);if(this.bubble)this.scene.remove(this.bubble);
  if(this.crew)for(const c of this.crew)this.scene.remove(c.p.root);if(this.ball)this.scene.remove(this.ball,this.ring);if(this.stones)for(const s of this.stones){this.scene.remove(s.m,s.mk);}if(this.piles)for(const p of this.piles)this.scene.remove(p);}
}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=((px-ax)*dx+(py-ay)*dy)/l;t=cl(t,0,1);return Math.hypot(px-ax-t*dx,py-ay-t*dy);}
