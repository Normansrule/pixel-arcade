// CUBEHOLM — creatures: grazing sheep, pigs, hens and cows, hopping rabbits, wolves you can tame with a bone, bats in
// the caves, fish in the water and a travelling peddler by day; shamblers, bonewalker archers, bloaters, cave crawlers
// and gloops that split in two in the dark. Blocky rigs with walk cycles, hurt flashes, light-aware shading, simple
// steering AI. Animals follow wheat, fall in love when fed and raise babies that grow up.
import * as THREE from '../vendor/three.module.min.js';
import {SOL,LIQ} from './blocks.js';
const WOOL=new THREE.Color('#ecece4'),SHORN=new THREE.Color('#e0c2b0');

const faceTex=(paint)=>{const c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext('2d');paint((a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(a,b,w,h);});const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.SRGBColorSpace;return t;};
const FACES={
 sheep:faceTex(p=>{p(0,0,8,8,'#d8c8b0');p(1,3,2,1,'#fff');p(5,3,2,1,'#fff');p(2,3,1,1,'#222');p(5,3,1,1,'#222');p(3,5,2,2,'#e8a0a0');p(0,0,8,1,'#eee');}),
 pig:faceTex(p=>{p(0,0,8,8,'#f0a0a0');p(1,2,2,2,'#fff');p(5,2,2,2,'#fff');p(2,3,1,1,'#222');p(5,3,1,1,'#222');p(2,5,4,2,'#e07a80');p(3,5,1,1,'#7a3036');p(5,5,1,1,'#7a3036');}),
 hen:faceTex(p=>{p(0,0,8,8,'#f4f4f0');p(1,2,1,1,'#222');p(6,2,1,1,'#222');p(2,4,4,2,'#f2a020');p(3,6,2,2,'#e02020');}),
 shambler:faceTex(p=>{p(0,0,8,8,'#5f7a5a');p(0,0,8,2,'#3a4a36');p(1,3,2,1,'#ffe060');p(5,3,2,1,'#ffe060');p(2,5,4,1,'#2a2a22');p(3,6,1,1,'#7a1a1a');p(6,1,1,2,'#4a6046');}),
 bone:faceTex(p=>{p(0,0,8,8,'#e6e2d2');p(1,2,2,2,'#1a1a1a');p(5,2,2,2,'#1a1a1a');p(3,5,2,1,'#3a3a3a');p(1,6,6,1,'#7a7a70');p(2,6,1,1,'#e6e2d2');p(4,6,1,1,'#e6e2d2');}),
 bloat:faceTex(p=>{p(0,0,8,8,'#5c9a3c');p(1,2,2,2,'#101410');p(5,2,2,2,'#101410');p(2,5,4,2,'#203018');p(3,4,2,1,'#c8ff5a');}),
 crawl:faceTex(p=>{p(0,0,8,8,'#2a2030');p(1,2,1,1,'#ff3030');p(6,2,1,1,'#ff3030');p(2,3,1,1,'#ff5050');p(5,3,1,1,'#ff5050');p(3,6,2,1,'#c8a0d0');}),
 cow:faceTex(p=>{p(0,0,8,8,'#5a3a28');p(2,0,4,3,'#ece6da');p(1,2,2,1,'#fff');p(5,2,2,1,'#fff');p(2,2,1,1,'#1a1a1a');p(5,2,1,1,'#1a1a1a');p(1,5,6,3,'#d8b0a0');p(2,6,1,1,'#5a3030');p(5,6,1,1,'#5a3030');}),
 wolf:faceTex(p=>{p(0,0,8,8,'#bab6ae');p(1,2,2,1,'#2a2a2a');p(5,2,2,1,'#2a2a2a');p(1,2,1,1,'#f0e070');p(6,2,1,1,'#f0e070');p(2,4,4,4,'#d8d4cc');p(3,4,2,1,'#1a1a1a');p(3,6,2,1,'#8a8680');}),
 rabbit:faceTex(p=>{p(0,0,8,8,'#a88a6a');p(1,3,2,2,'#1a1410');p(5,3,2,2,'#1a1410');p(1,3,1,1,'#fff');p(5,3,1,1,'#fff');p(3,5,2,1,'#f0a0a8');p(2,6,4,2,'#f0e8e0');}),
 bat:faceTex(p=>{p(0,0,8,8,'#3a2e2a');p(1,3,2,1,'#ff5a3a');p(5,3,2,1,'#ff5a3a');p(2,5,1,2,'#f0e8e0');p(5,5,1,2,'#f0e8e0');}),
 fish:faceTex(p=>{p(0,0,8,8,'#3aa8c8');p(1,2,2,2,'#fff');p(5,2,2,2,'#fff');p(2,3,1,1,'#101820');p(5,3,1,1,'#101820');p(3,5,2,2,'#1a4a5a');}),
 gloop:faceTex(p=>{p(0,0,8,8,'#58c84a');p(1,2,2,2,'#14300e');p(5,2,2,2,'#14300e');p(1,2,1,1,'#b8ff9a');p(5,2,1,1,'#b8ff9a');p(3,5,3,1,'#14300e');}),
 peddler:faceTex(p=>{p(0,0,8,8,'#e0b48a');p(0,0,8,2,'#5a3a22');p(1,3,2,1,'#fff');p(5,3,2,1,'#fff');p(2,3,1,1,'#2a4a8a');p(5,3,1,1,'#2a4a8a');p(3,4,2,2,'#c8946a');p(1,6,6,2,'#7a5a3a');p(3,6,2,1,'#e0b48a');})};
export const KINDS={
 sheep:{hp:8,sp:1.2,w:.45,h:1.3,hostile:0,face:'sheep',col:{a:'#ecece4',b:'#c8bca8'}},
 pig:{hp:10,sp:1.3,w:.45,h:.95,hostile:0,face:'pig',col:{a:'#f0a6a6',b:'#d88a8a'}},
 hen:{hp:4,sp:1.5,w:.25,h:.8,hostile:0,face:'hen',col:{a:'#f4f4f0',b:'#f2b020'}},
 shambler:{hp:20,sp:2.6,w:.3,h:1.9,hostile:1,dmg:3,face:'shambler',col:{a:'#2c7a86',b:'#5f7a5a',c:'#33384a'},burn:1},
 bonewalker:{hp:16,sp:2.4,w:.3,h:1.95,hostile:1,dmg:3,face:'bone',col:{a:'#e6e2d2',b:'#bcb8a8',c:'#4a3424'},burn:1,ranged:1},
 bloater:{hp:14,sp:2.2,w:.45,h:1.7,hostile:1,dmg:0,face:'bloat',col:{a:'#5c9a3c',b:'#c8ff5a'},boom:1},
 crawler:{hp:12,sp:4,w:.6,h:.7,hostile:1,dmg:2,face:'crawl',col:{a:'#2a2030',b:'#4a3858'}},
 cow:{hp:12,sp:1.1,w:.45,h:1.4,hostile:0,face:'cow',col:{a:'#5a3a28',b:'#ece6da',c:'#e8a0a8'}},
 wolf:{hp:16,sp:3.8,w:.3,h:.85,hostile:0,dmg:3,face:'wolf',col:{a:'#bab6ae',b:'#8a8680',c:'#c02828'}},
 rabbit:{hp:3,sp:3,w:.2,h:.55,hostile:0,hop:1,face:'rabbit',col:{a:'#a88a6a',b:'#f0e8e0'}},
 bat:{hp:3,sp:3.2,w:.2,h:.4,hostile:0,fly:1,face:'bat',col:{a:'#3a2e2a',b:'#5a4a44'}},
 fish:{hp:2,sp:2,w:.15,h:.3,hostile:0,swim:1,face:'fish',col:{a:'#3aa8c8',b:'#f0a040'}},
 gloop:{hp:12,sp:2.4,w:.45,h:.9,hostile:1,dmg:2,hop:1,face:'gloop',col:{a:'#58c84a',b:'#2a6a24'}},
 peddler:{hp:30,sp:.8,w:.3,h:1.95,hostile:0,npc:1,face:'peddler',col:{a:'#2e4e7e',b:'#e0b48a',c:'#6a4426'}}};
export const BREEDS=['sheep','pig','hen','cow','rabbit'];
const geoCache={};const box=(w,h,d)=>{const k=w+'_'+h+'_'+d;return geoCache[k]||(geoCache[k]=new THREE.BoxGeometry(w,h,d));};
function build(kind){const K=KINDS[kind],g=new THREE.Group(),mats=[],legs=[],arms=[];
 const M=(hex,em)=>{const m=new THREE.MeshLambertMaterial({color:hex,emissive:em||0x000000,emissiveIntensity:em?1.6:0});m.userData.base=new THREE.Color(hex);mats.push(m);return m;};
 const ma=M(K.col.a),mb=M(K.col.b),mc=K.col.c?M(K.col.c):mb;const fm=new THREE.MeshLambertMaterial({map:FACES[K.face]});fm.userData.base=new THREE.Color(1,1,1);mats.push(fm);
 const part=(w,h,d,m,x,y,z,parent=g)=>{const o=new THREE.Mesh(box(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;};
 const head=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(box(w,h,d),[m,m,m,m,fm,m]);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;};
 const limb=(w,h,d,m,x,y,z,arr,rx=0)=>{const p=new THREE.Group();p.position.set(x,y,z);g.add(p);const o=part(w,h,d,m,0,-h/2,0,p);p.rotation.x=rx;arr.push(p);return p;};
 let hd=null;
 if(kind==='sheep'){part(.86,.72,1.2,ma,0,.95,0);hd=head(.46,.46,.5,mb,0,1.2,.74);part(.56,.2,.46,ma,0,1.48,.7);for(const[x,z]of[[-.26,-.4],[.26,-.4],[-.26,.4],[.26,.4]])limb(.2,.6,.2,mb,x,.6,z,legs);}
 else if(kind==='pig'){part(.78,.62,1.1,ma,0,.72,0);hd=head(.56,.52,.5,ma,0,.86,.72);part(.26,.18,.08,mb,0,.78,.99);for(const[x,z]of[[-.24,-.36],[.24,-.36],[-.24,.36],[.24,.36]])limb(.22,.4,.22,mb,x,.4,z,legs);}
 else if(kind==='hen'){part(.42,.42,.56,ma,0,.52,0);hd=head(.3,.36,.26,ma,0,.86,.26);part(.12,.4,.36,ma,-.26,.56,0);part(.12,.4,.36,ma,.26,.56,0);for(const x of[-.1,.1])limb(.07,.3,.07,mb,x,.32,0,legs);}
 else if(kind==='shambler'||kind==='bonewalker'){const bone=kind==='bonewalker';const tw=bone?.16:.25;
  for(const x of[-.13,.13])limb(tw,.76,tw,bone?mb:mc,x,.76,0,legs);part(bone?.42:.5,.74,bone?.2:.28,ma,0,1.13,0);if(bone){part(.36,.08,.22,mb,0,1.32,0);part(.36,.08,.22,mb,0,1.14,0);}
  hd=head(.5,.5,.5,bone?ma:mb,0,1.76,0);for(const x of[-.34,.34])limb(bone?.14:.22,.72,bone?.14:.22,bone?mb:mb,x,1.46,0,arms,bone?-.6:-1.45);
  if(bone){const bow=M('#5a3a20');const b=new THREE.Group();b.position.set(0,-.7,.05);arms[0].add(b);part(.05,.9,.05,bow,0,0,.12,b);part(.05,.25,.05,bow,0,.42,.04,b).rotation.x=.6;part(.05,.25,.05,bow,0,-.42,.04,b).rotation.x=-.6;}}
 else if(kind==='bloater'){part(.9,.92,.9,ma,0,.92,0);hd=head(.74,.4,.74,ma,0,1.56,0);const spot=M('#c8ff5a',0x9aff30);for(const[a,b,c]of[[.46,1.1,.1],[-.46,.9,-.2],[.1,1.2,.46],[-.2,.8,.46],[.2,1.35,-.46],[-.3,1.25,-.46]])part(.16,.16,.16,spot,a,b,c);for(const x of[-.24,.24])limb(.26,.46,.26,ma,x,.46,0,legs);}
 else if(kind==='crawler'){part(.9,.42,1.0,ma,0,.5,-.1);hd=head(.56,.4,.42,mb,0,.52,.56);for(let i=0;i<4;i++)for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.42,.52,-.4+i*.26);g.add(p);const o=part(.7,.08,.08,mb,s*.32,0,0,p);o.rotation.z=s*.5;legs.push(p);}}
 else if(kind==='cow'){part(.9,.8,1.34,ma,0,1.05,0);const sp=mb;part(.5,.5,.02,sp,.2,1.2,.68);part(.02,.42,.6,sp,.46,1.0,-.1);part(.02,.36,.4,sp,-.46,1.15,.2);part(.6,.02,.5,sp,-.1,1.46,-.2);
  hd=head(.56,.56,.46,ma,0,1.3,.84);const horn=M('#e8e0c8');part(.1,.18,.1,horn,-.26,1.62,.82);part(.1,.18,.1,horn,.26,1.62,.82);part(.32,.14,.3,mc,0,.6,-.08);
  for(const[x,z]of[[-.28,-.44],[.28,-.44],[-.28,.44],[.28,.44]])limb(.22,.65,.22,ma,x,.65,z,legs);}
 else if(kind==='wolf'){part(.46,.46,.98,ma,0,.62,0);part(.52,.52,.4,ma,0,.66,.24);hd=head(.42,.4,.34,ma,0,.86,.6);part(.2,.16,.2,mb,0,.78,.84);part(.1,.14,.06,ma,-.13,1.12,.56);part(.1,.14,.06,ma,.13,1.12,.56);
  const tail=new THREE.Group();tail.position.set(0,.76,-.48);g.add(tail);part(.14,.14,.5,mb,0,0,-.24,tail).rotation.x=0;tail.rotation.x=.5;arms.push(tail);
  const collar=part(.48,.1,.36,mc,0,.86,.36);collar.visible=false;g.userData.collar=collar;
  for(const[x,z]of[[-.15,-.34],[.15,-.34],[-.15,.34],[.15,.34]])limb(.15,.42,.15,mb,x,.42,z,legs);}
 else if(kind==='rabbit'){part(.32,.3,.44,ma,0,.24,-.02);hd=head(.26,.26,.24,ma,0,.4,.22);for(const x of[-.07,.07]){const e=part(.06,.24,.04,ma,x,.62,.2);e.rotation.x=-.2;}part(.12,.12,.08,mb,0,.32,-.26);
  for(const[x,z]of[[-.1,.12],[.1,.12]])limb(.07,.12,.07,ma,x,.12,z,legs);for(const x of[-.1,.1])limb(.09,.12,.2,ma,x,.12,-.12,legs);}
 else if(kind==='bat'){part(.2,.24,.18,ma,0,.22,0);hd=head(.18,.16,.16,ma,0,.4,.02);for(const s of[-1,1]){const w=new THREE.Group();w.position.set(s*.1,.28,0);g.add(w);part(.42,.03,.26,mb,s*.22,0,0,w);part(.18,.03,.16,mb,s*.46,0,-.04,w);arms.push(w);}
  for(const x of[-.05,.05])part(.04,.12,.04,mb,x,.56,.04);}
 else if(kind==='fish'){part(.14,.22,.42,ma,0,.15,0);part(.15,.08,.3,mb,0,.06,0);hd=head(.14,.2,.12,ma,0,.15,.26);const tail=new THREE.Group();tail.position.set(0,.15,-.22);g.add(tail);part(.02,.22,.16,mb,0,0,-.08,tail);arms.push(tail);part(.02,.1,.14,mb,0,.3,0);}
 else if(kind==='gloop'){const gel=new THREE.MeshLambertMaterial({color:K.col.a,transparent:true,opacity:.72,emissive:0x0a3008});gel.userData.base=new THREE.Color(K.col.a);mats.push(gel);
  part(.56,.5,.56,mb,0,.32,0);const shell=new THREE.Mesh(box(.9,.86,.9),[gel,gel,gel,gel,fm,gel]);shell.position.set(0,.43,0);shell.castShadow=true;g.add(shell);hd=shell;}
 else if(kind==='peddler'){const robe=ma,skin=mb,leather=mc;for(const x of[-.12,.12])limb(.22,.74,.22,M('#3a3028'),x,.74,0,legs);part(.56,.84,.34,robe,0,1.14,0);part(.58,.1,.36,leather,0,.86,0);
  hd=head(.46,.46,.46,skin,0,1.8,0);const hat=M('#4a3420');part(.86,.06,.86,hat,0,2.04,0);part(.48,.26,.48,hat,0,2.18,0);part(.5,.06,.5,M('#c84a2a'),0,2.08,0);part(.18,.24,.1,skin,0,1.58,.24);
  part(.6,.66,.34,leather,0,1.2,-.32);part(.5,.1,.36,M('#8a6a42'),0,1.56,-.32);part(.14,.14,.14,M('#d8b040'),.2,1.0,-.48);
  for(const x of[-.36,.36])limb(.18,.68,.18,robe,x,1.48,0,arms,-.35);}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return{g,mats,legs,arms,hd};}

const _v=new THREE.Vector3(),_ray=new THREE.Ray(),_box=new THREE.Box3();
export class Mobs{
 constructor(scene,api){this.scene=scene;this.api=api;this.list=[];this.arrows=[];this.arrowGeo=new THREE.BoxGeometry(.04,.04,.6);this.arrowMat=new THREE.MeshLambertMaterial({color:0xd8c8a8});}
 spawn(kind,x,y,z,o={}){const K=KINDS[kind],r=build(kind);r.g.position.set(x,y,z);this.scene.add(r.g);const size=o.size||(kind==='gloop'?2:1);
  const m={kind,K,...r,size,baby:!!o.baby,grow:o.baby?120:0,love:0,bcd:o.baby?60:0,shorn:0,tame:!!o.tame,sit:false,angry:0,hopT:0,home:{x,z},hp:K.hp*(K.hostile?this.api.hpMul():1)*(size<2&&kind==='gloop'?.4:1)*(o.baby?.5:1),vx:0,vy:0,vz:0,on:false,t:Math.random()*10,hurt:0,cd:1+Math.random(),fuse:0,dir:Math.random()*6.28,panic:0,burn:0,yaw:0,idle:0,strafe:Math.random()<.5?1:-1,lit:1};
  m.pos=r.g.position;if(m.tame&&r.g.userData.collar)r.g.userData.collar.visible=true;this.list.push(m);return m;}
 wool(m,on){m.mats[0].userData.base.copy(on?WOOL:SHORN);}
 remove(m){this.scene.remove(m.g);m.mats.forEach(x=>x.dispose());const i=this.list.indexOf(m);if(i>=0)this.list.splice(i,1);}
 clear(){for(const m of this.list.slice())this.remove(m);for(const a of this.arrows)this.scene.remove(a.mesh);this.arrows=[];}
 count(f){return this.list.filter(f).length;}
 collides(x,y,z,w,h){const g=this.api.get;for(let bx=Math.floor(x-w);bx<=Math.floor(x+w-1e-6);bx++)for(let by=Math.floor(y);by<=Math.floor(y+h-1e-6);by++)for(let bz=Math.floor(z-w);bz<=Math.floor(z+w-1e-6);bz++)if(SOL[g(bx,by,bz)])return true;return false;}
 // ray vs mob boxes; returns {m,t}
 hit(o,d,maxD){let best=null,bt=maxD;_ray.set(o,d);for(const m of this.list){const p=m.pos,w=m.K.w+.08;_box.min.set(p.x-w,p.y,p.z-w);_box.max.set(p.x+w,p.y+m.K.h,p.z+w);if(_ray.intersectBox(_box,_v)){const t=_v.distanceTo(o);if(t<bt){bt=t;best=m;}}}return best?{m:best,t:bt}:null;}
 damage(m,n,from,kb=1){if(m.dead)return false;m.hp-=n;m.hurt=.3;if(from){const dx=m.pos.x-from.x,dz=m.pos.z-from.z,d=Math.hypot(dx,dz)||1;m.vx+=dx/d*6*kb;m.vz+=dz/d*6*kb;m.vy=Math.max(m.vy,5.5);}if(m.kind==='wolf'&&!m.tame&&from)m.angry=20;else if(!m.K.hostile)m.panic=4;if(m.hp<=0){m.dead=true;return true;}return false;}
 step(dt,P){const api=this.api;for(const m of this.list.slice()){if(m.dead){this.api.onDeath(m);this.remove(m);continue;}this.ai(m,dt,P);this.phys(m,dt);this.anim(m,dt);
   const d=Math.hypot(m.pos.x-P.x,m.pos.z-P.z);if((d>90&&!m.tame)||m.pos.y<-10)this.remove(m);}
  // arrows
  for(const a of this.arrows.slice()){a.t-=dt;if(a.t<=0){this.scene.remove(a.mesh);this.arrows.splice(this.arrows.indexOf(a),1);continue;}if(a.stuck)continue;
   a.vel.y-=16*dt;const np=a.mesh.position.clone().addScaledVector(a.vel,dt);if(SOL[api.get(Math.floor(np.x),Math.floor(np.y),Math.floor(np.z))]){a.stuck=true;a.t=3;api.sfx('thunk',a.mesh.position);continue;}
   a.mesh.position.copy(np);a.mesh.lookAt(np.clone().add(a.vel));
   if(Math.abs(np.x-P.x)<.4&&Math.abs(np.z-P.z)<.4&&np.y>P.y&&np.y<P.y+1.85){api.hurtPlayer(a.dmg,{x:np.x-a.vel.x,z:np.z-a.vel.z},'arrow');this.scene.remove(a.mesh);this.arrows.splice(this.arrows.indexOf(a),1);}}}
 shoot(m,P){const from=new THREE.Vector3(m.pos.x,m.pos.y+1.5,m.pos.z);const to=new THREE.Vector3(P.x+P.vx*.35,P.y+1.2,P.z+P.vz*.35);const d=from.distanceTo(to);const sp=19;const t=d/sp;const vel=to.sub(from).divideScalar(t);vel.y+=8*t;
  const spread=this.api.diff()===0?.9:.45;vel.x+=(Math.random()-.5)*spread;vel.z+=(Math.random()-.5)*spread;const mesh=new THREE.Mesh(this.arrowGeo,this.arrowMat);mesh.position.copy(from);this.scene.add(mesh);this.arrows.push({mesh,vel,t:4,dmg:Math.round(3*this.api.dmgMul()),stuck:false});this.api.sfx('bow',from);}
 ai(m,dt,P){const K=m.K,api=this.api,p=m.pos;m.t+=dt;if(m.hurt>0)m.hurt-=dt;m.cd-=dt;let ax=0,az=0,want=0;const dx=P.x-p.x,dz=P.z-p.z,dist=Math.hypot(dx,dz)||1,dy=P.y-p.y;
  const lt=api.light(p.x,p.y+K.h*.8,p.z);m.lit=Math.max(api.lc(lt>>4)*api.dayF(),api.lc(lt&15)*1.1,.12);
  if(m.baby){m.grow-=dt;if(m.grow<=0)m.baby=false;}if(m.love>0)m.love-=dt;if(m.bcd>0)m.bcd-=dt;if(m.shorn>0){m.shorn-=dt;if(m.shorn<=0)this.wool(m,true);}
  if(K.fly){this.flyAI(m,dt);return;}if(K.swim){this.swimAI(m,dt,P,dist);return;}
  if(m.kind==='wolf'&&(m.tame||m.angry>0)){this.wolfAI(m,dt,P,dx,dz,dist,dy);return;}
  if(K.npc){if(dist<5){m.yaw=Math.atan2(dx,dz);m.vx*=.8;m.vz*=.8;}else{const hx=m.home.x-p.x,hz=m.home.z-p.z;m.idle-=dt;if(m.idle<=0){m.idle=3+Math.random()*4;m.walk=Math.random()<.6;m.dir=Math.hypot(hx,hz)>6?Math.atan2(hx,hz):m.dir+Math.random()*2-1;}
   const w=m.walk?.5:0;m.vx+=(Math.sin(m.dir)*w*K.sp-m.vx)*Math.min(1,4*dt);m.vz+=(Math.cos(m.dir)*w*K.sp-m.vz)*Math.min(1,4*dt);m.yaw=m.dir;}return;}
  if(!K.hostile&&m.panic<=0&&BREEDS.includes(m.kind)){
   // in love: look for a partner of the same kind; holding wheat: animals walk over to the player
   if(m.love>0&&!m.baby){let mate=null,md=9;for(const o of this.list)if(o!==m&&o.kind===m.kind&&o.love>0&&!o.baby){const d=Math.hypot(o.pos.x-p.x,o.pos.z-p.z);if(d<md){md=d;mate=o;}}
    if(mate){const ang=Math.atan2(mate.pos.x-p.x,mate.pos.z-p.z);m.yaw=ang;const w=md>1.3?.9:0;m.vx+=(Math.sin(ang)*w*K.sp-m.vx)*Math.min(1,6*dt);m.vz+=(Math.cos(ang)*w*K.sp-m.vz)*Math.min(1,6*dt);if(md<1.5&&m.love>0&&mate.love>0){m.love=mate.love=0;m.bcd=mate.bcd=40;api.breed&&api.breed(m,mate);}if(K.hop)this.hop(m,dt,Math.sin(ang)*w,Math.cos(ang)*w,K.sp);return;}}
   if(api.lure&&api.lure()&&dist<10&&Math.abs(dy)<4){const ang=Math.atan2(dx,dz);m.yaw=ang;const w=dist>2.4?.85:0;if(K.hop){this.hop(m,dt,Math.sin(ang)*w,Math.cos(ang)*w,K.sp);return;}m.vx+=(Math.sin(ang)*w*K.sp-m.vx)*Math.min(1,6*dt);m.vz+=(Math.cos(ang)*w*K.sp-m.vz)*Math.min(1,6*dt);return;}}
  // sunlight burns night creatures
  if(K.burn&&(lt>>4)>=15&&api.dayF()>.6&&!api.inWater(p)){m.burn+=dt;if(m.burn>.5){m.burn=0;this.damage(m,2,null);api.smoke(p.x,p.y+1,p.z);}}
  const chase=K.hostile&&api.alive()&&dist<(K.boom?20:26)&&Math.abs(dy)<12;
  if(!K.hostile){if(m.panic>0){m.panic-=dt;want=1.9;m.dir=Math.atan2(-dx,-dz)+Math.sin(m.t*3)*.6;}else{m.idle-=dt;if(m.idle<=0){m.idle=2+Math.random()*5;m.walk=Math.random()<.55;m.dir+=Math.random()*3-1.5;}want=m.walk?.6:0;}ax=Math.sin(m.dir)*want;az=Math.cos(m.dir)*want;m.yaw=m.dir;}
  else if(chase){const ang=Math.atan2(dx,dz);m.yaw=ang;
   if(K.ranged){const pref=9;let f=dist>pref+2?1:dist<pref-3?-.8:0;ax=Math.sin(ang)*f+Math.cos(ang)*m.strafe*.5;az=Math.cos(ang)*f-Math.sin(ang)*m.strafe*.5;if(Math.random()<dt*.4)m.strafe*=-1;
    if(m.cd<=0&&dist<22){m.cd=api.diff()===2?1.5:2.3;this.shoot(m,P);}}
   else if(K.boom){if(m.fuse<=0||dist>2.6){ax=dx/dist;az=dz/dist;}if(dist<2.6&&Math.abs(dy)<2){if(m.fuse===0)api.sfx('hiss',p);m.fuse+=dt;}else if(dist>4.5)m.fuse=Math.max(0,m.fuse-dt);
    if(m.fuse>1.5){m.dead=true;m.exploded=true;api.explode(p.x,p.y+.8,p.z,2.6,true);return;}}
   else{ax=dx/dist;az=dz/dist;if(K===KINDS.crawler&&dist<5&&dist>1.6&&m.on&&m.cd<=0){m.vy=6.5;m.vx=dx/dist*8;m.vz=dz/dist*8;m.cd=1.6;api.sfx('crawl',p);}
    if(dist<1.25+K.w&&Math.abs(dy)<1.7&&m.cd<=0){m.cd=1;api.hurtPlayer(Math.round(K.dmg*api.dmgMul()),p,m.kind);}}
   if(Math.random()<dt*.18)api.sfx(m.kind,p);want=1;}
  else{m.idle-=dt;if(m.idle<=0){m.idle=2+Math.random()*4;m.dir+=Math.random()*3-1.5;}ax=Math.sin(m.dir)*.35;az=Math.cos(m.dir)*.35;m.yaw=m.dir;}
  if(m.sideT>0){m.sideT-=dt;const c=Math.cos(1.3*m.side),sn=Math.sin(1.3*m.side);const nx=ax*c-az*sn,nz=ax*sn+az*c;ax=nx;az=nz;}
  const sp=K.sp*(K.hostile?api.spdMul():1)*(m.fuse>0?.3:1);if(K.hop){this.hop(m,dt,ax,az,sp);return;}const k=Math.min(1,(m.on?10:2)*dt);m.vx+=(ax*sp-m.vx)*k;m.vz+=(az*sp-m.vz)*k;}
 // hoppers (rabbits, gloops) only move while airborne: crouch, spring, land, repeat
 hop(m,dt,ax,az,sp){const L=Math.hypot(ax,az);if(m.on){m.hopT-=dt;if(L>.05&&m.hopT<=0){const big=m.K.hostile;m.vy=big?(m.size>1?7.6:6.4):6;m.hopT=big?.55+Math.random()*.4:.25+Math.random()*.2;const k=sp*(big?1.5:1.6)/Math.max(L,1);m.vx=ax*k;m.vz=az*k;if(big)this.api.sfx('gloop',m.pos);}else{m.vx*=Math.max(0,1-dt*12);m.vz*=Math.max(0,1-dt*12);}}
  else{const k=Math.min(1,dt*.8);m.vx+=(ax*sp*1.4-m.vx)*k;m.vz+=(az*sp*1.4-m.vz)*k;}}
 // bats: erratic flight through caves and dusk skies, never far from where they spawned
 flyAI(m,dt){m.idle-=dt;if(m.idle<=0){m.idle=.6+Math.random()*1.4;const hx=m.home.x-m.pos.x,hz=m.home.z-m.pos.z,far=Math.hypot(hx,hz)>10;m.dir=far?Math.atan2(hx,hz):Math.random()*6.283;m.climb=(Math.random()-.45)*2.4;}
  m.vx+=(Math.sin(m.dir)*m.K.sp-m.vx)*Math.min(1,dt*3);m.vz+=(Math.cos(m.dir)*m.K.sp-m.vz)*Math.min(1,dt*3);m.vy+=(m.climb-m.vy)*Math.min(1,dt*3);m.yaw=m.dir;}
 // fish: drift and dart in water; on land they flop toward the nearest water and give up after a while
 swimAI(m,dt,P,dist){const api=this.api,p=m.pos,inW=api.inWater(p);m.idle-=dt;
  if(!inW){m.dry=(m.dry||0)+dt;if(m.on&&Math.random()<dt*3){m.vy=4;m.vx=(Math.random()-.5)*3;m.vz=(Math.random()-.5)*3;}if(m.dry>12)m.dead=true,m.byPlayer=false;return;}m.dry=0;
  if(dist<3.5){m.dir=Math.atan2(p.x-P.x,p.z-P.z);m.idle=.5;}else if(m.idle<=0){m.idle=1+Math.random()*2.5;m.dir+=Math.random()*2.4-1.2;m.climb=(Math.random()-.5)*.8;}
  const sp=dist<3.5?m.K.sp*2:m.K.sp*.6;m.vx+=(Math.sin(m.dir)*sp-m.vx)*Math.min(1,dt*3);m.vz+=(Math.cos(m.dir)*sp-m.vz)*Math.min(1,dt*3);
  // stay under the surface
  const above=api.inWater({x:p.x,y:p.y+.5,z:p.z});m.vy+=((above?m.climb||0:-.8)-m.vy)*Math.min(1,dt*3);m.yaw=m.dir;}
 // wolves: a wild one bitten turns on you for a while; a tame one follows, guards and fights the night creatures
 wolfAI(m,dt,P,dx,dz,dist,dy){const api=this.api,K=m.K,p=m.pos;let tx=0,tz=0,w=0;
  if(!m.tame){m.angry-=dt;if(!api.alive()){m.angry=0;return;}const ang=Math.atan2(dx,dz);m.yaw=ang;tx=Math.sin(ang);tz=Math.cos(ang);w=1;
   if(dist<1.5&&Math.abs(dy)<1.5&&m.cd<=0){m.cd=1;api.hurtPlayer(Math.round(K.dmg*api.dmgMul()),p,'wolf');api.sfx('wolf',p);}}
  else{if(m.hp<K.hp)m.hp=Math.min(K.hp,m.hp+dt*.3);
   if(m.sit){m.vx*=.8;m.vz*=.8;m.yaw=Math.atan2(dx,dz);return;}
   if(dist>26){p.set(P.x+(Math.random()-.5)*2,P.y+.2,P.z+(Math.random()-.5)*2);m.vx=m.vz=m.vy=0;return;}
   let foe=null,fd=13;for(const o of this.list)if(o.K.hostile&&!o.dead){const d=Math.hypot(o.pos.x-P.x,o.pos.z-P.z);if(d<fd&&Math.abs(o.pos.y-P.y)<6){fd=d;foe=o;}}
   if(foe){const fx=foe.pos.x-p.x,fz=foe.pos.z-p.z,d=Math.hypot(fx,fz)||1;const ang=Math.atan2(fx,fz);m.yaw=ang;tx=fx/d;tz=fz/d;w=1.1;
    if(d<1.25+foe.K.w*(foe.size>1?1.4:1)&&Math.abs(foe.pos.y-p.y)<1.6&&m.cd<=0){m.cd=.75;foe.byPlayer=true;this.damage(foe,5,p,.9);api.sfx('wolf',p);api.bite&&api.bite(foe);if(Math.random()<.3){m.hp-=Math.max(1,(foe.K.dmg||1));m.hurt=.3;if(m.hp<=0){m.dead=true;m.byPlayer=false;}}}}
   else if(dist>3.2){const ang=Math.atan2(dx,dz);m.yaw=ang;tx=dx/dist;tz=dz/dist;w=Math.min(1.2,(dist-2.5)/3);}
   else{m.idle-=dt;if(m.idle<=0){m.idle=2+Math.random()*3;m.dir=Math.random()*6.283;}m.yaw=m.dir;}}
  const sp=K.sp*w;const k=Math.min(1,(m.on?10:2)*dt);m.vx+=(tx*sp-m.vx)*k;m.vz+=(tz*sp-m.vz)*k;}
 phys(m,dt){const p=m.pos,K=m.K,inW=this.api.inWater(p);const w=Math.min(.42,K.w),h=Math.min(1.8,K.h);
  if(K.fly||(K.swim&&inW)){for(const ax of['x','y','z']){const v=m['v'+ax]*dt;const o=p[ax];p[ax]+=v;if(this.collides(p.x,p.y+.01,p.z,w,h)){p[ax]=o;m['v'+ax]*=-.6;if(ax!=='y')m.dir+=Math.PI*(.6+Math.random()*.8);}}m.on=false;return;}
  if(this.collides(p.x,p.y+.01,p.z,w,h)){p.y=Math.floor(p.y)+1;m.vy=0;return;}m.vy-=(inW?6:24)*dt;if(inW&&m.vy<1.6)m.vy+=14*dt;m.vy=Math.max(m.vy,-30);
  let blocked=false;
  for(const ax of['x','z']){const v=(ax==='x'?m.vx:m.vz)*dt;if(!v)continue;const o=p[ax];p[ax]+=v;if(this.collides(p.x,p.y+.01,p.z,w,h)){p[ax]=o;blocked=true;}}
  if(blocked){if(m.on)m.vy=7.4;m.stuck=(m.stuck||0)+dt;if(m.stuck>.8){m.side=(Math.random()<.5?1:-1);m.sideT=1.2;m.stuck=0;}}else m.stuck=Math.max(0,(m.stuck||0)-dt);
  const oy=p.y;p.y+=m.vy*dt;if(this.collides(p.x,p.y,p.z,w,h)){if(m.vy<0){p.y=Math.floor(p.y)+1;if(this.collides(p.x,p.y,p.z,w,h))p.y=oy;m.on=true;}else p.y=oy;m.vy=0;}else m.on=false;}
 anim(m,dt){const s=Math.min(1,Math.hypot(m.vx,m.vz)/2),sw=Math.sin(m.t*(m.K.hostile?9:8))*s*.7;m.legs.forEach((l,i)=>{if(m.kind==='crawler')l.rotation.y=Math.sin(m.t*14+i)*.35*s;else l.rotation.x=(i%2?sw:-sw);});
  if(m.kind==='shambler')m.arms.forEach((a,i)=>a.rotation.x=-1.45+Math.sin(m.t*4+i)*.08);if(m.kind==='bonewalker'){m.arms[0].rotation.x=-1.4;m.arms[1].rotation.x=-1.2+Math.sin(m.t*2)*.05;}
  let dyaw=m.yaw-m.g.rotation.y;dyaw=Math.atan2(Math.sin(dyaw),Math.cos(dyaw));m.g.rotation.y+=dyaw*Math.min(1,dt*8);
  if(m.hd&&!m.K.hostile)m.hd.rotation.x=m.idle>0&&!m.walk&&Math.sin(m.t*.7)>.3?.6:0;
  const base=(m.baby?.55:1)*(m.kind==='gloop'&&m.size<2?.55:1);const fs=(m.fuse>0?1+Math.min(1,m.fuse/1.5)*.32:1)*base;m.g.scale.set(fs,fs,fs);
  if(m.kind==='bat'){const f=Math.sin(m.t*24)*.8;m.arms[0].rotation.z=f;m.arms[1].rotation.z=-f;}
  else if(m.kind==='fish'){m.arms[0].rotation.y=Math.sin(m.t*(Math.hypot(m.vx,m.vz)>2?22:9))*.5;m.g.rotation.x=this.api.inWater(m.pos)?-m.vy*.25:Math.sin(m.t*20)*.4;}
  else if(m.kind==='wolf'){const tl=m.arms[0];tl.rotation.y=m.tame?Math.sin(m.t*(m.sit?3:11))*.45:0;tl.rotation.x=m.angry>0?.05:m.tame?.9:.5;if(m.g.userData.collar)m.g.userData.collar.visible=m.tame;m.sitK=(m.sitK||0)+((m.sit?1:0)-(m.sitK||0))*Math.min(1,dt*8);m.g.rotation.x=-m.sitK*.42;m.legs[0].rotation.x=m.legs[1].rotation.x=m.sitK*1.1;}
  else if(m.kind==='gloop'){const sq=m.on?1+Math.sin(m.t*6)*.04:1+Math.min(.25,Math.abs(m.vy)*.03);m.hd.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));}
  else if(m.kind==='peddler')m.arms.forEach((a,i)=>a.rotation.x=-.35+Math.sin(m.t*1.4+i*2)*.08-(Math.hypot(m.vx,m.vz)>.2?Math.sin(m.t*8+i*3.14)*.35:0));
  const flash=m.hurt>0,blink=m.fuse>0&&Math.sin(m.fuse*24)>0;for(const mt of m.mats){mt.color.copy(mt.userData.base).multiplyScalar(m.lit);if(flash){mt.color.lerp(new THREE.Color(1,.15,.1),.6);}if(blink)mt.color.setRGB(1.6,1.6,1.6);}}}
