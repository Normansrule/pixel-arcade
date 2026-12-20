// CUBEHOLM (formerly Voxel Frontier) — main: renderer + quality tiers, player physics, mining / placing / combat, crafting and inventory,
// survival objectives (light the BEACON), day/night, creature spawning, drops, TNT, HUD, menus, results, saving.
import * as THREE from '../vendor/three.module.min.js';
import {cinematic,bindQualityKey,quality} from '../js/fx3d.js';
import {B,ITEMS,RECIPES,GROUP,CREATIVE,LOGS,AT,SOL,OPQ,LIQ,PLANT,flat,nameOf,isTool,icon,extruded,blockCube,CRACK,glyph,hash} from './blocks.js';
import * as Wd from './world.js';
import {CS,CH,SEA,LC,BIO} from './world.js';
import {makeMaterials,sky,clouds,placeClouds,applyLighting,U,skyU} from './gfx.js';
import {Mobs,KINDS,BREEDS,JOBCOL} from './mobs.js';
import {Sound} from './sound.js';
import {addRound,bestScore,saveBest} from '../js/kit3d/score.js';
import {controls,gamepad,deadzone} from '../js/kit3d/input.js';
import {stored,postButton,toast} from '../js/kit3d/ui.js';

const $=id=>document.getElementById(id);
const mmss=t=>{t=Math.max(0,Math.ceil(t));return (t/60|0)+':'+String(t%60).padStart(2,'0');};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ================= renderer / scene ================= */
const canvas=$('c');const R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,1.25));
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();const cam=new THREE.PerspectiveCamera(78,1,.05,700);scene.add(cam);
scene.fog=new THREE.Fog(0x8ab0e0,50,90);
const mats=makeMaterials();scene.add(sky,clouds);
const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xbcd8ff,0x5a4a3a,1);scene.add(hemi);
const heldLight=new THREE.PointLight(0xffa048,0,14,1.6);scene.add(heldLight);const flash=new THREE.PointLight(0xffc080,0,28,1.4);scene.add(flash);
const sunDir=new THREE.Vector3();
let gfxQ=quality(),RD=6,SH=48,fx=null,lightInfo={day:1,night:0};
function applyQuality(q){gfxQ=q;RD=[4,6,7][q];SH=[30,40,52][q];Wd.setShadowR(Math.ceil(SH/CS));const sm=[0,1024,2048][q];const shadows=q>0;
 if(R.shadowMap.enabled!==shadows){R.shadowMap.enabled=shadows;mats.solid.needsUpdate=true;mats.cut.needsUpdate=true;mats.water.needsUpdate=true;}sun.castShadow=shadows;
 if(shadows&&sun.shadow.mapSize.x!==sm){sun.shadow.mapSize.set(sm,sm);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
 Object.assign(sun.shadow.camera,{left:-SH,right:SH,top:SH,bottom:-SH,near:20,far:180});sun.shadow.camera.updateProjectionMatrix();
 R.setPixelRatio(Math.min(devicePixelRatio,q===0?1:1.25));
 fx=cinematic(R,scene,cam,{quality:q,exposure:1.0,bloom:.36,bloomThreshold:1.0,bloomRadius:.4,vignette:.3,saturation:1.16,grain:.018,ao:false});resize();}
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();fx&&fx.setSize(innerWidth,innerHeight);}
addEventListener('resize',resize);

/* ================= audio ================= */
const snd=new Sound();
const sfx=(k,p)=>{if(!snd.ac)return;if(k==='hiss'||k in KINDS||k==='bow'||k==='thunk'||k==='crawl')snd.mob(k==='crawl'?'crawler':k,p);};

/* ================= game state ================= */
const P={x:.5,y:60,z:.5,vx:0,vy:0,vz:0,yaw:0,pitch:0,on:false,fly:false,hp:20,food:20,air:10,inWater:false,lastHurt:-9,stepD:0};
const W2=.3,PH=1.8;
let state='menu',mode='survival',diff=1,timeMode=1200,timeLeft=1200,inv={},hot=Array(9).fill(0),slot=0,score=0,dayT=.05,nights=0,wasNight=false,dead=false,deadT=0,goal=0,crafted={},got={},lives=3,spawnPt={x:0,y:60,z:0},clock=0,result=null,won=false;
let stats={mined:0,ores:0,kills:0,placed:0,crafted:0,deaths:0};
const DIFF=[{n:'EASY',lives:5,cap:3,dmg:.6,hp:.8,spd:.85,hunger:.6,d:'5 lives · gentle creatures · slow hunger'},{n:'NORMAL',lives:3,cap:5,dmg:1,hp:1,spd:1,hunger:1,d:'3 lives · the frontier as intended'},{n:'HARD',lives:2,cap:8,dmg:1.45,hp:1.25,spd:1.15,hunger:1.3,d:'2 lives · packs of fast, hard-hitting creatures'}];
const D=()=>DIFF[diff];
const tier=()=>mode==='creative'?4:Math.max(0,...Object.keys(inv).filter(k=>inv[k]>0&&ITEMS[k]?.pick).map(k=>ITEMS[k].pick));
const swordDmg=()=>Math.max(1,...Object.keys(inv).filter(k=>inv[k]>0&&ITEMS[k]?.sword).map(k=>ITEMS[k].sword));
const armor=()=>Math.max(0,...Object.keys(inv).filter(k=>inv[k]>0&&ITEMS[k]?.armor).map(k=>ITEMS[k].armor));
const pickName=t=>['BARE HANDS','WOOD PICKAXE','STONE PICKAXE','IRON PICKAXE','DIAMOND PICKAXE'][t];
const hotable=id=>id<100||ITEMS[id]?.food||ITEMS[id]?.pick||ITEMS[id]?.sword||ITEMS[id]?.use||id===112;
let barDirty=true;
function give(id,n=1,quiet){inv[id]=(inv[id]||0)+n;got[id]=(got[id]||0)+n;if(hotable(id)&&!hot.includes(id)){const e=hot.indexOf(0);if(e>=0)hot[e]=id;}barDirty=true;if(!quiet)feed(id,n);const si=hot.indexOf(id);if(si>=0)bumpSlot(si);}
function take(id,n=1){if(mode==='creative')return;inv[id]=(inv[id]||0)-n;if(inv[id]<=0){delete inv[id];const i=hot.indexOf(id);if(i>=0)hot[i]=0;}barDirty=true;}
const sel=()=>mode==='creative'?CREATIVE_HOT[slot]:hot[slot];
let CREATIVE_HOT=CREATIVE.slice(0,9);

/* ================= world helpers ================= */
const get=Wd.get;
const collides=(x,y,z)=>Wd.boxHit(x-W2,y,z-W2,x+W2,y+PH,z+W2);
function raycast(o,d,maxD){let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z);const sx=Math.sign(d.x),sy=Math.sign(d.y),sz=Math.sign(d.z);
 const tdx=Math.abs(1/d.x),tdy=Math.abs(1/d.y),tdz=Math.abs(1/d.z);let tx=(sx>0?x+1-o.x:o.x-x)*tdx,ty=(sy>0?y+1-o.y:o.y-y)*tdy,tz=(sz>0?z+1-o.z:o.z-z)*tdz;let px=x,py=y,pz=z,t=0;
 while(t<maxD){const id=get(x,y,z);if(id&&!LIQ[id])return{x,y,z,px,py,pz,id,t};px=x;py=y;pz=z;if(tx<ty&&tx<tz){x+=sx;t=tx;tx+=tdx;}else if(ty<tz){y+=sy;t=ty;ty+=tdy;}else{z+=sz;t=tz;tz+=tdz;}}return null;}
const eye=()=>new THREE.Vector3(P.x,P.y+1.62,P.z);const look=()=>new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(P.pitch,P.yaw,0,'YXZ'));
// set + local physics (falling sand, water refill, support for plants)
function setBlock(x,y,z,id){if(!Wd.set(x,y,z,id))return;if(id===0){
  const up=get(x,y+1,z);if(PLANT[up]){Wd.set(x,y+1,z,0);if(mode==='survival'&&up!==36)spawnDrop(x+.5,y+1.4,z+.5,B[up].drop??up,1);}
  else if(B[up]?.fall){let yy=y+1;while(B[get(x,yy,z)]?.fall){const f=get(x,yy,z);Wd.set(x,yy,z,0);Wd.set(x,yy-1,z,f);yy++;}}
  if(y<=SEA&&(get(x+1,y,z)===5||get(x-1,y,z)===5||get(x,y,z+1)===5||get(x,y,z-1)===5||get(x,y+1,z)===5))Wd.set(x,y,z,5);
  if(get(x,y+1,z)===20||get(x+1,y,z)===20||get(x-1,y,z)===20||get(x,y,z+1)===20||get(x,y,z-1)===20)if(y<=10)Wd.set(x,y,z,20);}
 saveSoon();}
function lightAt(x,y,z){return Wd.lightAt(x,y,z);}
function spawnPoint(){const ok=(x,z)=>{const T=Wd.column(x,z);if(T.bio===6||T.bio===3||T.bio===8||T.bio===7||T.h<SEA+2||T.h>SEA+18)return false;if(Wd.structsNear('village',x,z,27).length||Wd.structsNear('tower',x,z,8).length)return false;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[2,2],[-2,-2]])if(Math.abs(Wd.column(x+a,z+b).h-T.h)>1)return false;return true;};
 let x=0,z=0;for(let tr=0;tr<900;tr++){const a=tr*.7,r=tr*2.5;x=Math.round(Math.cos(a)*r);z=Math.round(Math.sin(a)*r);if(ok(x,z)){const y=Wd.topY(x,z),b=get(x,y,z);if(b===1||b===10||b===29||b===2)break;}}
 const y=Wd.topY(x,z);return{x:x+.5,y:y+1.02,z:z+.5};}
function placePlayer(p){P.x=p.x;P.z=p.z;P.y=p.y;Wd.chunk(Math.floor(p.x/CS),Math.floor(p.z/CS));const ty=Wd.topY(Math.floor(p.x),Math.floor(p.z));if(P.y<ty+1)P.y=ty+1.02;P.vx=P.vy=P.vz=0;}

/* ================= particles, drops, overlays ================= */
const tileCol=(()=>{const d=AT.small.getContext('2d').getImageData(0,0,256,128).data,out=[];for(let t=0;t<128;t++){let r=0,g=0,b=0,n=0;const ox=(t%16)*16,oy=(t>>4)*16;for(let y=0;y<16;y+=2)for(let x=0;x<16;x+=2){const i=((oy+y)*256+ox+x)*4;if(d[i+3]<128)continue;r+=d[i];g+=d[i+1];b+=d[i+2];n++;}out.push(new THREE.Color(n?r/n/255:.5,n?g/n/255:.5,n?b/n/255:.5).convertSRGBToLinear());}return out;})();
const DN=420,dMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({}),DN);dMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);dMesh.frustumCulled=false;scene.add(dMesh);
const parts=[];let pHead=0;const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(),_p=new THREE.Vector3(),_c=new THREE.Color();
for(let i=0;i<DN;i++){parts.push({t:0});dMesh.setColorAt(i,_c.setRGB(1,1,1));}
function emit(x,y,z,col,n,o={}){const pw=o.power??1;for(let i=0;i<n;i++){const k=pHead;pHead=(pHead+1)%DN;const p=parts[k];Object.assign(p,{x:x+(Math.random()-.5)*(o.spread??.6),y:y+(Math.random()-.5)*(o.spread??.6),z:z+(Math.random()-.5)*(o.spread??.6),vx:(Math.random()-.5)*3*pw,vy:(o.up??(1+Math.random()*3))*pw,vz:(Math.random()-.5)*3*pw,t:(o.life??.7)+Math.random()*.5,t0:1,s:(o.size??.09)+Math.random()*.08,r:Math.random()*6,g:o.g??18,lit:o.lit??1});p.t0=p.t;
  _c.copy(col);if(o.jit)_c.offsetHSL(0,0,(Math.random()-.5)*o.jit);_c.multiplyScalar(p.lit);dMesh.setColorAt(k,_c);}dMesh.instanceColor.needsUpdate=true;}
function debris(x,y,z,id,n,power=1){const bd=B[id];if(!bd)return;const lt=lightAt(x,y,z);const l=Math.max(LC[lt>>4]*(.3+.7*lightInfo.day),LC[lt&15],.18);emit(x,y,z,tileCol[bd.s],n,{power,jit:.12,lit:l});}
const smoke=(x,y,z,n=6)=>emit(x,y,z,new THREE.Color(.5,.5,.52),n,{up:1.5,g:-2,life:.9,size:.14,power:.6});
function stepParts(dt){for(let i=0;i<DN;i++){const p=parts[i];if(p.t<=0){if(p.t>-1){p.t=-2;_m.makeScale(0,0,0);dMesh.setMatrixAt(i,_m);}continue;}p.t-=dt;p.vy-=p.g*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;const ny=p.y+p.vy*dt;
  if(p.g>0&&SOL[get(Math.floor(p.x),Math.floor(ny-p.s/2),Math.floor(p.z))]){p.vy*=-.3;p.vx*=.6;p.vz*=.6;}else p.y=ny;p.r+=dt*6;const sc=p.s*Math.min(1,p.t*3);_m.compose(_p.set(p.x,p.y,p.z),_q.setFromEuler(_e.set(p.r,p.r*.7,0)),_s.set(sc,sc,sc));dMesh.setMatrixAt(i,_m);}dMesh.instanceMatrix.needsUpdate=true;}
// dropped items
const dropMatB=new THREE.MeshLambertMaterial({map:AT.map,alphaTest:.5}),dropMatI=new THREE.MeshLambertMaterial({vertexColors:true});const drops=[];
function spawnDrop(x,y,z,id,n=1,vel){if(!id||mode==='creative')return;if(drops.length>70){const o=drops.shift();scene.remove(o.mesh);}
 const blockLike=!flat(id);const mesh=new THREE.Mesh(blockLike?blockCube(id,.26):extruded(id<100?id:id),blockLike?dropMatB:dropMatI);if(!blockLike)mesh.scale.setScalar(.42);mesh.castShadow=true;mesh.position.set(x,y,z);scene.add(mesh);
 drops.push({mesh,id,n,vx:vel?vel.x:(Math.random()-.5)*2.4,vy:vel?vel.y:3.2,vz:vel?vel.z:(Math.random()-.5)*2.4,age:0,t:Math.random()*6});}
function stepDrops(dt){for(const d of drops.slice()){d.age+=dt;d.t+=dt;const p=d.mesh.position;const dx=P.x-p.x,dy=P.y+.8-p.y,dz=P.z-p.z,dist=Math.hypot(dx,dy,dz);
  if(d.age>.45&&dist<3&&!dead){const k=Math.min(1,dt*10);d.vx+=(dx/dist*9-d.vx)*k;d.vy+=(dy/dist*9-d.vy)*k;d.vz+=(dz/dist*9-d.vz)*k;p.x+=d.vx*dt;p.y+=d.vy*dt;p.z+=d.vz*dt;
   if(dist<.9){scene.remove(d.mesh);drops.splice(drops.indexOf(d),1);give(d.id,d.n);snd.pop(Math.min(6,(popChain++)%7));popT=.4;continue;}}
  else{d.vy-=20*dt;p.x+=d.vx*dt;p.z+=d.vz*dt;const ny=p.y+d.vy*dt;if(SOL[get(Math.floor(p.x),Math.floor(ny-.15),Math.floor(p.z))]){d.vy=0;d.vx*=.8;d.vz*=.8;p.y=Math.floor(ny-.15)+1.15;}else p.y=ny;
   if(SOL[get(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))])p.y+=dt*4;}
  d.mesh.rotation.y=d.t*1.8;d.mesh.position.y+=Math.sin(d.t*3)*.002;if(d.age>180){scene.remove(d.mesh);drops.splice(drops.indexOf(d),1);}}}
let popChain=0,popT=0;
// crack overlay + highlight + place pop
const crackMat=new THREE.MeshBasicMaterial({map:CRACK,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,opacity:.85});
const crack=new THREE.Mesh(new THREE.BoxGeometry(1.004,1.004,1.004),crackMat);crack.visible=false;scene.add(crack);
const hl=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006,1.006,1.006)),new THREE.LineBasicMaterial({color:0x000000,transparent:true,opacity:.55}));hl.visible=false;scene.add(hl);
const popMesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false}));popMesh.visible=false;scene.add(popMesh);let popA=0;
// beacon beam
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,160,12,1,true),new THREE.MeshBasicMaterial({color:0x7af8ff,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));beam.visible=false;scene.add(beam);

/* ================= TNT + explosions ================= */
const primed=[];let shakeT=0,flashT=0;
function ignite(x,y,z,fuse){const m=new THREE.Mesh(blockCube(22,.98),new THREE.MeshLambertMaterial({map:AT.map,emissive:0xffffff,emissiveIntensity:0}));m.castShadow=true;m.position.set(x+.5,y+.5,z+.5);scene.add(m);primed.push({m,t:fuse,vy:3});snd.fuse(m.position);}
function explode(x,y,z,r,fromMob){snd.boom({x,y,z},r/3.4);shakeT=Math.max(shakeT,.7*Math.min(1,14/Math.max(3,Math.hypot(P.x-x,P.y-y,P.z-z))));flash.position.set(x,y+1,z);flash.intensity=200;
 const cx=Math.floor(x),cy=Math.floor(y),cz=Math.floor(z),R2=Math.ceil(r);let blasted=0;const rr=fromMob&&diff===0?r*.6:r;
 for(let dx=-R2;dx<=R2;dx++)for(let dy=-R2;dy<=R2;dy++)for(let dz=-R2;dz<=R2;dz++){const d=Math.hypot(dx,dy,dz);if(d>rr*(.78+.35*hash(cx+dx,cy+dy,cz+dz,7)))continue;const bx=cx+dx,by=cy+dy,bz=cz+dz,id=get(bx,by,bz);if(!id||id===16||LIQ[id]||id===44)continue;
  if(B[id].tnt){Wd.set(bx,by,bz,0);ignite(bx,by,bz,.35+Math.random()*.5);continue;}if(Math.random()<.4)debris(bx+.5,by+.5,bz+.5,id,2,2);Wd.set(bx,by,bz,0);blasted++;if(mode==='survival'&&Math.random()<.25&&!PLANT[id])spawnDrop(bx+.5,by+.5,bz+.5,B[id].drop??id,1,{x:(bx-cx)*1.5,y:4,z:(bz-cz)*1.5});}
 emit(x,y,z,new THREE.Color(1,.7,.3),30,{power:3,life:.4,size:.12,g:4});smoke(x,y+.5,z,24);
 if(!fromMob)score+=blasted;const pd=Math.hypot(P.x-x,P.y+.9-y,P.z-z);if(pd<r*2.2)hurtPlayer(Math.round(Math.max(1,(r*2.2-pd)*2.8)),{x,z},'blast');
 for(const m of mobs.list){const q=m.pos,md=Math.hypot(q.x-x,q.y-y,q.z-z);if(md<r*2&&!m.exploded){if(mobs.damage(m,(r*2-md)*5,{x,z},2)&&!fromMob)m.byPlayer=true;}}saveSoon();}
function stepPrimed(dt){for(const p of primed.slice()){p.t-=dt;p.vy-=20*dt;const ny=p.m.position.y+p.vy*dt;if(SOL[get(Math.floor(p.m.position.x),Math.floor(ny-.5),Math.floor(p.m.position.z))]){p.vy=0;p.m.position.y=Math.floor(ny-.5)+1.5;}else p.m.position.y=ny;
  const on=Math.sin(p.t*(p.t<1?30:12))>0;p.m.material.emissiveIntensity=on?1.2:0;p.m.scale.setScalar(1+(p.t<.4?(.4-p.t)*.5:0));if(Math.random()<dt*20)smoke(p.m.position.x,p.m.position.y+.6,p.m.position.z,1);
  if(p.t<=0){scene.remove(p.m);p.m.material.dispose();primed.splice(primed.indexOf(p),1);explode(p.m.position.x,p.m.position.y,p.m.position.z,3.4);}}
 if(flash.intensity>0)flash.intensity=Math.max(0,flash.intensity-dt*600);}

/* ================= creatures ================= */
const mobs=new Mobs(scene,{get,light:lightAt,lc:l=>LC[l],dayF:()=>.3+.7*lightInfo.day,inWater:p=>!!LIQ[get(Math.floor(p.x),Math.floor(p.y+.3),Math.floor(p.z))],alive:()=>!dead&&mode==='survival',hit:Wd.boxHit,sneak:()=>!!(keys.ShiftLeft||keys.ShiftRight),raining:()=>weather.wet>.5,night:()=>lightInfo.night>.5,
 door:(d,open)=>{const b=B[get(d.x,d.y,d.z)];if(!b?.door||(b.door===2)===open)return true;return toggle(d.x,d.y,d.z,Math.hypot(d.x-P.x,d.z-P.z)>14);},
 lay:m=>{if(drops.length<40&&Math.hypot(m.pos.x-P.x,m.pos.z-P.z)<30)spawnDrop(m.pos.x,m.pos.y+.3,m.pos.z,164,1,{x:0,y:2,z:0});},
 shock:m=>{const p=m.pos;snd.shock(p);shakeT=Math.max(shakeT,.6);for(let a=0;a<24;a++)emit(p.x+Math.cos(a*.26)*2.2,p.y+.3,p.z+Math.sin(a*.26)*2.2,new THREE.Color(.7,.35,1),2,{power:1.6,life:.5,size:.1});if(Math.hypot(P.x-p.x,P.z-p.z)<5.5&&Math.abs(P.y-p.y)<3&&P.on)hurtPlayer(Math.round(5*D().dmg),p,'warden');},
 summon:m=>{for(let i=0;i<2;i++){const a=Math.random()*6.283;const c=makeMob(i?'shambler':'bonewalker',m.pos.x+Math.cos(a)*3,m.pos.z+Math.sin(a)*3,Math.floor(m.pos.y));smoke(c.pos.x,c.pos.y+1,c.pos.z,8);}pop('THE WARDEN CALLS ITS DEAD','');},
 hurtPlayer:(n,from,kind)=>hurtPlayer(n,from,kind),explode:(x,y,z,r,fm)=>explode(x,y,z,r,fm),sfx,smoke:(x,y,z)=>smoke(x,y,z,5),diff:()=>diff,dmgMul:()=>D().dmg,hpMul:()=>D().hp,spdMul:()=>D().spd,
 lure:()=>{const id=sel();return id===140||id===154||id===157||id===161;},bite:()=>{},
 breed:(a,b)=>{const x=(a.pos.x+b.pos.x)/2,z=(a.pos.z+b.pos.z)/2;const kid=mobs.spawn(a.kind,x,Math.max(a.pos.y,b.pos.y)+.2,z,{baby:true});hearts(x,a.pos.y+1,z,8);score+=25;pop('+25 · A BABY '+a.kind.toUpperCase(),'c');stats.bred=(stats.bred||0)+1;snd.mob(a.kind,a.pos);},
 onDeath:m=>{const p=m.pos;smoke(p.x,p.y+.6,p.z,10);if(m.exploded)return;
  if(m===P.ride)P.ride=null;if(m.K.vehicle)return;if(m.kind==='horse'&&m.tame){banner('YOUR HORSE FELL','',2.2);return;}
  if(m.tame){banner('YOUR WOLF FELL','Tame another with a bone',2.2);return;}
  if(m.K.boss){stats.boss=(stats.boss||0)+1;stats.kills++;score+=1500;snd.win();banner('THE WARDEN FALLS','+1500 · ITS CROWN AND HEART ARE YOURS',3.4);for(const[id,n]of[[172,1],[173,1],[160,6],[102,2]])spawnDrop(p.x,p.y+1,p.z,id,n,{x:(Math.random()-.5)*4,y:5,z:(Math.random()-.5)*4});emit(p.x,p.y+1.5,p.z,new THREE.Color(.7,.35,1),40,{power:3,life:.9,size:.12});return;}
  if(m.kind==='gloop'&&m.size>1){for(let i=0;i<2;i++){const c=mobs.spawn('gloop',p.x+(i?.5:-.5),p.y+.3,p.z+(i?.4:-.4),{size:1});c.vy=5;c.vx=(i?1:-1)*3;}}
  if(m.byPlayer!==false){stats.kills++;const pts={shambler:50,bonewalker:60,bloater:80,crawler:45,gloop:m.size>1?40:15,wolf:20}[m.kind]||5;score+=pts;snd.kill();
   const dr={sheep:[[103,1+(Math.random()<.5)],[43,Math.random()<.3?1:0]],pig:[[104,1+(Math.random()*2|0)]],hen:[[108,1]],shambler:[[112,Math.random()<.5?1:0],[109,Math.random()<.08?1:0]],bonewalker:[[112,1+(Math.random()*2|0)]],crawler:[[113,1+(Math.random()*2|0)]],cow:[[141,1+(Math.random()*2|0)],[143,Math.random()<.6?1:0]],rabbit:[[144,1]],fish:[[146,1]],deer:[[167,1+(Math.random()*2|0)],[143,Math.random()<.7?1:0]],horse:[[143,1+(Math.random()*2|0)]],fox:[[143,Math.random()<.4?1:0]],bee:[[163,Math.random()<.15?1:0]],turtle:[[112,1]],gloop:[[155,m.size>1?0:1]],wolf:[[112,Math.random()<.5?1:0]]}[m.kind]||[];if(m.baby)dr.length=0;
   for(const[id,n]of dr)if(n>0&&mode==='survival')spawnDrop(p.x,p.y+.5,p.z,id,n);if(KINDS[m.kind].hostile)pop('+'+pts,'c');}}});
function hearts(x,y,z,n=5){emit(x,y,z,new THREE.Color(1,.3,.45),n,{power:.6,life:.9,size:.09});}
function makeMob(kind,x,z,y){kind=kind==='husk'?'shambler':kind;let yy=y??Wd.topY(Math.floor(x),Math.floor(z))+1;const fx=Math.floor(x),fz=Math.floor(z);for(let k=0;k<12&&(SOL[get(fx,Math.floor(yy),fz)]||SOL[get(fx,Math.floor(yy)+1,fz)]);k++)yy++;return mobs.spawn(kind,x,yy,z);}
let spawnT=0;
function spawning(dt){if((spawnT-=dt)>0)return;spawnT=.8;const night=lightInfo.night>.5;
 // animals
 // fish in nearby water, bats in the dark under ground, a peddler once a day
 if(mobs.count(m=>m.kind==='fish')<5&&Math.random()<.3){const a=Math.random()*6.283,r=8+Math.random()*16,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);const top=Wd.topY(x,z);
  for(let y=Math.min(SEA,top+6);y>top;y--)if(get(x,y,z)===5&&get(x,y-1,z)===5){const n=1+(Math.random()*3|0);for(let i=0;i<n;i++)mobs.spawn('fish',x+.5+Math.random()-.5,y-.6,z+.5+Math.random()-.5);break;}}
 if(mobs.count(m=>m.kind==='bat')<4&&Math.random()<.25){const a=Math.random()*6.283,r=6+Math.random()*12,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);
  for(let y=Math.floor(P.y)-6;y<P.y+6;y++){if(get(x,y,z)||get(x,y+1,z)||!SOL[get(x,y+3,z)]&&!SOL[get(x,y+4,z)])continue;const lt=lightAt(x,y,z);if((lt>>4)>=4||(lt&15)>7)continue;mobs.spawn('bat',x+.5,y+.2,z+.5);break;}}
 if(mode==='survival'&&clock>100&&!night&&lightInfo.day>.8&&peddlerDay!==nights&&!mobs.count(m=>m.kind==='peddler')&&Math.random()<.08){const a=Math.random()*6.283,x=Math.floor(P.x+Math.cos(a)*14),z=Math.floor(P.z+Math.sin(a)*14);const top=Wd.topY(x,z),tb=get(x,top,z);
  if(!LIQ[tb]&&!B[tb]?.leaf&&Math.abs(top-P.y)<8){peddlerDay=nights;makeMob('peddler',x+.5,z+.5,top+1);banner('A PEDDLER IS IN TOWN','Right click the traveller to trade',2.6);snd.goal();}}
 settle(night);
 if(mobs.count(m=>!m.K.hostile&&!m.K.fly&&!m.K.swim&&!m.K.npc&&!m.K.vehicle&&!m.pen)<10&&Math.random()<.35){const a=Math.random()*6.283,r=18+Math.random()*24,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);const T=Wd.column(x,z);const top=Wd.topY(x,z),tb=get(x,top,z);
  if((tb===1||tb===29||tb===10)&&T.bio!==3){const q=Math.random();const k=T.bio===5?(q<.3?'wolf':q<.5?'rabbit':q<.68?'fox':q<.84?'deer':'sheep'):T.bio===4?(q<.3?'cow':q<.55?'horse':q<.8?'sheep':'rabbit'):T.bio===1||T.bio===2?(q<.16?'wolf':q<.38?'deer':q<.5?'fox':['sheep','pig','hen','cow','rabbit'][Math.random()*5|0]):['sheep','pig','hen','cow','horse','horse','rabbit'][Math.random()*7|0];
   const n=k==='wolf'?2+(Math.random()*2|0):k==='fox'?1:1+(Math.random()*3|0);for(let i=0;i<n;i++){const m=makeMob(k,x+.5+Math.random()*2-1,z+.5+Math.random()*2-1,top+1);if(BREEDS.includes(k)&&Math.random()<.2){m.baby=true;m.grow=60+Math.random()*60;}}}
  else if(tb===4&&T.bio===7&&mobs.count(m=>m.kind==='turtle')<3&&Math.random()<.6)makeMob('turtle',x+.5,z+.5,top+1);
  else if(tb===4&&T.bio===3&&Math.random()<.4)makeMob('rabbit',x+.5,z+.5,top+1);}
 if(mode!=='survival'||clock<45)return;const cap=D().cap*(night?1:.5);if(mobs.count(m=>m.K.hostile)>=cap)return;
 const under=(lightAt(P.x,P.y+1.6,P.z)>>4)<9;
 for(let tr=0;tr<6;tr++){const a=Math.random()*6.283;
  if(under){const r=8+Math.random()*16,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);for(let y=Math.floor(P.y)-8;y<P.y+8;y++){if(!SOL[get(x,y-1,z)]||get(x,y,z)||get(x,y+1,z))continue;const lt=lightAt(x,y,z);if((lt>>4)>=6||(lt&15)>5)continue;
    const k=Math.random();makeMob(k<.32?'crawler':k<.58?'shambler':k<.76?'bonewalker':k<.88?'gloop':'bloater',x+.5,z+.5,y);return;}}
  else if(night){const r=20+Math.random()*16,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r);const top=Wd.topY(x,z);const tb=get(x,top,z);if(LIQ[tb]||B[tb]?.leaf)continue;const lt=lightAt(x,top+1,z);if((lt&15)>5)continue;
   const k=Math.random();makeMob(k<.4?'shambler':k<.66?'bonewalker':k<.78?'gloop':k<.9?'bloater':'crawler',x+.5,z+.5,top+1);return;}}}
let peddlerDay=-1;
/* ================= crops grow on farmland in the light, whether or not you are watching (within 80 blocks) ================= */
let cropT=2;function growCrops(){const rate=weather.wet>.5?.1:.05;for(const[k,e]of Wd.edits){const cx=Math.floor(k/65536)-32768,cz=(k%65536)-32768;if(Math.abs(cx*CS+8-P.x)>80||Math.abs(cz*CS+8-P.z)>80)continue;
  for(const i in e){const id=e[i],bd=B[id];if(!bd||!(bd.crop<3||id===73||id===71||id===75))continue;if(Math.random()>(bd.crop<3?rate:rate*.35))continue;const n=+i,x=cx*CS+(n%CS),z=cz*CS+((n>>4)%CS),y=n>>8;
   if(id===75||id===71){setBlock(x,y,z,id===75?74:72);continue;}const lt=lightAt(x,y,z);if(Math.max((lt>>4)*lightInfo.day,lt&15)<7)continue;
   if(id===73){growTree(x,y,z);continue;}if(get(x,y-1,z)!==48)continue;setBlock(x,y,z,id+1);}}}
// a sapling becomes the tree that suits the land it stands on
function growTree(x,y,z){const bio=Wd.column(x,z).bio;const[L,LV]=bio===5||bio===6?[25,26]:bio===2?[23,24]:bio===4?[30,31]:[6,7];const th=4+(Math.random()*3|0);for(let k=1;k<th+2;k++)if(SOL[get(x,y+k,z)])return false;
 for(let dy=th-2;dy<=th+1;dy++){const rad=dy>=th?1:2;for(let dx=-rad;dx<=rad;dx++)for(let dz=-rad;dz<=rad;dz++){if(Math.abs(dx)===rad&&Math.abs(dz)===rad&&(dy===th+1||Math.random()<.5))continue;if(dy===th+1&&(dx||dz)&&Math.abs(dx)+Math.abs(dz)>1)continue;const c=get(x+dx,y+dy,z+dz);if(!c||PLANT[c])Wd.set(x+dx,y+dy,z+dz,LV);}}
 for(let k=0;k<th;k++)Wd.set(x,y+k,z,L);stats.trees=(stats.trees||0)+1;emit(x+.5,y+1.5,z+.5,new THREE.Color(.5,1,.4),16,{power:1,size:.07});saveSoon();return true;}
/* ================= chests: storage that keeps its contents in the save ================= */
let chests={},looted={};const ckeyOf=(x,y,z)=>x+','+y+','+z;
// treasure in the chests of villages, towers and dungeons: rolled from the seed the first time a chest is opened
const LOOT={house:[[160,1,3,.9],[154,1,3,.6],[161,2,5,.5],[100,2,6,.4],[21,2,6,.5],[101,2,5,.4],[157,2,6,.4],[107,1,3,.4],[43,1,3,.25],[73,1,2,.3]],
 smith:[[160,2,4,1],[109,1,3,.8],[101,3,8,.7],[110,1,1,.3],[122,1,1,.15],[132,1,1,.2],[149,1,1,.3]],
 tower:[[160,3,7,1],[109,1,4,.7],[110,1,2,.5],[102,1,1,.25],[111,1,2,.4],[169,1,1,.35],[171,1,1,.3],[112,2,5,.6],[154,1,3,.5],[58,3,6,.4]],
 dungeon:[[160,4,9,1],[102,1,2,.5],[110,1,3,.7],[111,1,3,.6],[109,2,5,.8],[169,1,1,.3],[171,1,1,.4],[22,1,3,.3],[166,1,2,.4],[133,1,1,.06]]};
function lootFor(key,type){const[x,y,z]=key.split(',').map(Number),sd=Wd.getSeed(),c={};LOOT[type].forEach(([id,a,b,p],i)=>{if(hash(x+i*7,y,z,sd+5)<p)c[id]=a+Math.floor(hash(x,y+i*3,z,sd+9)*(b-a+1));});if(Object.keys(c).length<3){const[id,a,b]=LOOT[type][1+Math.floor(hash(x,y,z+5,sd)*(LOOT[type].length-1))];c[id]=(c[id]||0)+a+1;c[160]=(c[160]||0)+1+(b>3?1:0);}return c;}
function spillChest(x,y,z){const c=chests[ckeyOf(x,y,z)];if(!c)return;for(const id in c)if(c[id]>0)spawnDrop(x+.5,y+.6,z+.5,+id,c[id],{x:(Math.random()-.5)*3,y:4,z:(Math.random()-.5)*3});delete chests[ckeyOf(x,y,z)];}
function stash(id,toChest){const c=chests[chestAt]||(chests[chestAt]={});if(toChest){const n=inv[id]||0;if(!n)return;take(id,n);c[id]=(c[id]||0)+n;}else{const n=c[id]||0;if(!n)return;delete c[id];give(id,n,true);}snd.place('wood');saveSoon();drawCraft();}
/* ================= fishing: cast into water, wait for the bob, right click again to reel in ================= */
const bob=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),new THREE.MeshLambertMaterial({color:0xe83a2a,emissive:0x400000}));const bobTop=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),new THREE.MeshLambertMaterial({color:0xffffff}));bobTop.position.y=.08;bob.add(bobTop);bob.visible=false;scene.add(bob);
const lineGeo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);const fline=new THREE.Line(lineGeo,new THREE.LineBasicMaterial({color:0xe8e8e8,transparent:true,opacity:.7}));fline.frustumCulled=false;fline.visible=false;scene.add(fline);
const fish={on:false,x:0,y:0,z:0,t:0,bite:0,wait:0};
function fishing(){if(fish.on){const caught=fish.bite>0;fish.on=false;bob.visible=fline.visible=false;
  if(caught){const r=Math.random();const loot=r<.72?[146,1]:r<.8?[143,1]:r<.87?[112,2]:r<.93?[110,1]:r<.97?[113,2]:[102,1];give(loot[0],loot[1]);feed(loot[0],loot[1],'CAUGHT');snd.splash();score+=loot[0]===146?10:30;stats.fish=(stats.fish||0)+1;emit(fish.x,fish.y+.2,fish.z,new THREE.Color(.6,.8,1),12,{power:1.2,size:.06});}
  swing=.3;return;}
 const o=eye(),d=look();for(let t=1;t<14;t+=.25){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,b=get(Math.floor(x),Math.floor(y),Math.floor(z));if(b===5){let yy=Math.floor(y);while(get(Math.floor(x),yy+1,Math.floor(z))===5)yy++;Object.assign(fish,{on:true,x,y:yy+.92,z,t:0,bite:0,wait:3+Math.random()*7});bob.visible=fline.visible=true;swing=.3;snd.swing();return;}if(SOL[b])break;}
 banner('CAST INTO WATER','Look at a lake or the sea within 13 blocks',1.2);}
function stepFish(dt){if(!fish.on)return;if(sel()!==158||Math.hypot(fish.x-P.x,fish.z-P.z)>18){fish.on=false;bob.visible=fline.visible=false;return;}fish.t+=dt;
 if(fish.bite>0){fish.bite-=dt;if(fish.bite<=0){fish.wait=3+Math.random()*7;}}else{fish.wait-=dt*(weather.wet>.5?2:1);if(fish.wait<=0){fish.bite=1.1;snd.splash();emit(fish.x,fish.y,fish.z,new THREE.Color(.8,.9,1),10,{power:.9,size:.05});}}
 bob.position.set(fish.x,fish.y+Math.sin(fish.t*2.4)*.03-(fish.bite>0?.16:0),fish.z);const e=eye(),d=look();const p=lineGeo.attributes.position;p.setXYZ(0,e.x+d.x*.6+Math.cos(P.yaw)*.25,e.y-.25,e.z+d.z*.6-Math.sin(P.yaw)*.25);p.setXYZ(1,bob.position.x,bob.position.y+.1,bob.position.z);p.needsUpdate=true;}

/* ================= player damage / death ================= */
let hurtT=0,tilt=0;
let invulnT=0;function hurtPlayer(n,from,kind){if(mode==='creative'||dead||state!=='play'||n<=0||(invulnT>0&&kind!=='void'))return;const dmg=Math.max(1,Math.round(n*(1-armor())));P.hp-=dmg;P.lastHurt=clock;hurtT=.5;snd.hurt();
 if(from){const dx=P.x-from.x,dz=P.z-from.z,d=Math.hypot(dx,dz)||1;P.vx+=dx/d*7;P.vz+=dz/d*7;P.vy=Math.max(P.vy,5);const ang=Math.atan2(dx,dz)-P.yaw;tilt=Math.sin(ang)*.08;}
 if(P.hp<=0)die(kind);}
const KILLER={shambler:'A SHAMBLER',bonewalker:'A BONEWALKER ARROW',arrow:'A BONEWALKER ARROW',bloater:'A BLOATER',blast:'AN EXPLOSION',crawler:'A CAVE CRAWLER',fall:'A LONG FALL',lava:'LAVA',gloop:'A GLOOP',wolf:'AN ANGRY WOLF',drown:'DROWNING',void:'THE VOID',hunger:'STARVATION',bee:'ANGRY BEES',warden:'THE DREAD WARDEN',lightning:'A LIGHTNING BOLT',fire:'A CAMPFIRE'};
function die(kind){if(P.ride)dismount();dead=true;deadT=3;P.hp=0;lives--;stats.deaths++;$('dead').hidden=false;$('deadby').textContent=KILLER[kind]||'CUBEHOLM';$('deadl').textContent=lives>0?`${lives} ${lives===1?'LIFE':'LIVES'} LEFT · RESPAWNING · TOOLS KEPT`:'NO LIVES LEFT';
 for(const k of Object.keys(inv).map(Number)){if(isTool(k))continue;const n=inv[k];delete inv[k];const i=hot.indexOf(k);if(i>=0)hot[i]=0;spawnDrop(P.x,P.y+1,P.z,k,n,{x:(Math.random()-.5)*5,y:4,z:(Math.random()-.5)*5});}barDirty=true;mouse.l=false;}
function respawn(){dead=false;$('dead').hidden=true;if(lives<=0){endSession('lose');return;}placePlayer(spawnPt);invulnT=4;for(const m of mobs.list.slice())if(m.K.hostile&&Math.hypot(m.pos.x-P.x,m.pos.z-P.z)<18)mobs.remove(m);P.hp=20;P.food=Math.max(P.food,14);P.air=10;banner('RESPAWNED',`${lives} ${lives===1?'LIFE':'LIVES'} LEFT`);}

/* ================= input ================= */
let sens=1,fovBase=78,craftOpen=false;
const I=controls(canvas,{canLock:()=>state==='play'&&!usingPad,clickLock:()=>false,menu:e=>e.target===canvas,
 onDown:e=>{snd.init();if(state==='play'&&!I.locked&&!usingPad){I.lock();return true;}if(state!=='play'||dead)return true;if(e.button===0){mouse.l=true;attack();}if(e.button===2){mouse.r=true;place();}return true;},
 look:e=>{if(I.locked&&state==='play'){P.yaw-=e.movementX*.0022*sens;P.pitch=clamp(P.pitch-e.movementY*.0022*sens,-1.55,1.55);}return false;},
 onWheel:e=>{if(state!=='play'||craftOpen)return;slot=(slot+(e.deltaY>0?1:8))%9;barDirty=true;},
 onLock:on=>{if(!on&&state==='play'&&!craftOpen&&!usingPad)pause(true);},
 onKey:e=>{if(e.code==='Escape'&&!craftOpen){if(state==='play'){pause(true);return;}if(state==='paused'&&!e.repeat&&performance.now()-pausedAt>400){pause(false);return;}}if(craftOpen){if(e.code==='KeyE'||e.code==='Escape'){e.preventDefault();closeCraft();}return;}if(state!=='play')return;
 if(/^Digit[1-9]$/.test(e.code)){slot=+e.code.slice(5)-1;barDirty=true;}if(e.code==='KeyF'&&mode==='creative'){P.fly=!P.fly;banner(P.fly?'FLYING':'WALKING','',.9);}
 if(e.code==='KeyE'&&!dead){openCraft();}if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();}});
const {keys,mouse}=I;
addEventListener('mouseup',e=>{if(e.button===0)mine.key=null;});
// gamepad
let usingPad=false;const padPrev={};
function pad(dt){const g=gamepad();if(!g)return;const b=i=>g.buttons[i]&&g.buttons[i].pressed,edge=i=>{const v=b(i),w=padPrev[i];padPrev[i]=v;return v&&!w;};
 const dz=deadzone;const lx=dz(g.axes[0]),ly=dz(g.axes[1]),rx=dz(g.axes[2]),ry=dz(g.axes[3]);if(lx||ly||rx||ry||g.buttons.some(x=>x.pressed))usingPad=true;if(!usingPad)return;
 if(edge(9)){if(state==='play')pause(true);else if(state==='paused')pause(false);}if(state!=='play')return;
 if(edge(3)){craftOpen?closeCraft():openCraft();}if(craftOpen)return;
 P.yaw-=rx*2.8*dt*sens;P.pitch=clamp(P.pitch-ry*2.2*dt*sens,-1.55,1.55);padMove.f=-ly;padMove.s=lx;padMove.jump=b(0);padMove.sprint=b(10)||b(1);
 if(edge(4)){slot=(slot+8)%9;barDirty=true;}if(edge(5)){slot=(slot+1)%9;barDirty=true;}
 const rt=b(7);if(rt&&!padPrev.rt){mouse.l=true;attack();}if(!rt&&padPrev.rt){mouse.l=false;mine.key=null;}padPrev.rt=rt;if(edge(6))place();}
const padMove={f:0,s:0,jump:false,sprint:false};

/* ================= mining / combat / placing ================= */
const mine={key:null,t:0,need:1,ok:true,x:0,y:0,z:0,id:0,digT:0};let swing=0,atkCD=0,placeAnim=0,eatT=0;
function mineTime(id){const bd=B[id];if(mode==='creative')return .14;if(bd.plant||bd.torch)return .05;const t=tier();if(bd.rock){if(bd.need&&t<bd.need)return bd.hard*5;return bd.hard/[1,2,3,4.5,6.5][t];}return bd.hard/(1+t*.25);}
function aimMob(){const h=mobs.hit(eye(),look(),4);if(!h||h.m===P.ride)return null;const b=raycast(eye(),look(),4);if(b&&b.t<h.t)return null;return h.m;}
function attack(){if(dead||state!=='play')return;swing=.3;snd.swing();const m=aimMob();
 if(m&&m.K.vehicle){mobs.remove(m);if(mode==='survival')give(170,1);snd.brk('wood');return;}
 if(m&&(m.tame||m.K.npc)){if(m.K.npc){pop(m.K.villager?'HEY! I LIVE HERE':'HEY! I\'M A CUSTOMER','');m.panic=1;}return;}
 if(m){if(atkCD>0)return;atkCD=.38;const crit=P.vy<-1&&!P.on;let dmg=(mode==='creative'?20:swordDmg())*(crit?1.5:1);const killed=mobs.damage(m,dmg,{x:P.x,z:P.z},1.1);m.byPlayer=true;snd.hit(crit);
  emit(m.pos.x,m.pos.y+m.K.h*.6,m.pos.z,crit?new THREE.Color(1,.85,.3):new THREE.Color(1,.25,.2),crit?10:5,{power:1.4,life:.35,size:.06});pop((crit?'CRIT ':'')+Math.round(dmg),crit?'c':'');if(!killed)snd.mob(m.kind,m.pos);mine.key=null;return;}
 const h=raycast(eye(),look(),5.5);if(h&&B[h.id].tnt){setBlock(h.x,h.y,h.z,0);ignite(h.x,h.y,h.z,2.6);}}
function place(){if(dead||state!=='play')return;const id=sel();
 {const m=aimMob();if(m&&interact(m,id))return;}
 if(id===158){fishing();return;}
 const h=raycast(eye(),look(),5.5),sneak=keys.ShiftLeft||keys.ShiftRight;
 if(h&&!sneak&&useBlock(h,id))return;
 if(id===170){launchBoat();return;}if(id===171){useIdol();return;}
 if(id===173){take(id);lives++;P.hp=20;P.food=20;snd.win();banner('THE HEART BEATS IN YOU','+1 LIFE · FULLY HEALED',2.6);emit(P.x,P.y+1.2,P.z,new THREE.Color(.8,.3,1),20,{power:1.2,size:.07});return;}
 if(id===161&&h&&h.id===48&&!get(h.x,h.y+1,h.z)){setBlock(h.x,h.y+1,h.z,65);take(id);snd.place('grass');swing=.2;stats.planted=(stats.planted||0)+1;return;}
 if(id===156&&h&&h.id===73){take(id);if(!growTree(h.x,h.y,h.z))pop('NO ROOM TO GROW','');return;}
 if(id&&ITEMS[id]?.food){if(mode==='creative')return;if(P.food>=20){banner('NOT HUNGRY','',.7);return;}P.food=Math.min(20,P.food+ITEMS[id].food);P.hp=Math.min(20,P.hp+(ITEMS[id].food>=6?2:0));take(id);if(ITEMS[id].back)give(ITEMS[id].back,1,true);snd.eat();eatT=.8;emit(P.x+look().x*.5,P.y+1.4,P.z+look().z*.5,new THREE.Color(.8,.5,.3),8,{power:.5,size:.05});return;}
 if(!h)return;
 // beds: sleep through the night and wake where the bed is
 if(B[h.id]?.bed&&(!id||id>=100||!keys.ShiftLeft)){sleep(h);return;}
 if(B[h.id]?.chest&&!keys.ShiftLeft){openCraft(null,h);return;}
 // farming: a hoe tills grass or dirt, seeds go on farmland, bone meal hurries a crop along
 if(id===135&&(h.id===1||h.id===2||h.id===29)&&!SOL[get(h.x,h.y+1,h.z)]){if(get(h.x,h.y+1,h.z))setBlock(h.x,h.y+1,h.z,0);setBlock(h.x,h.y,h.z,48);snd.dig('dirt');debris(h.x+.5,h.y+1,h.z+.5,2,6,.5);swing=.25;stats.tilled=(stats.tilled||0)+1;return;}
 if(id===157&&h.id===48&&!get(h.x,h.y+1,h.z)){setBlock(h.x,h.y+1,h.z,49);take(id);snd.place('grass');swing=.2;stats.planted=(stats.planted||0)+1;return;}
 if(id===156&&B[h.id]?.crop!==undefined&&B[h.id].crop<3){setBlock(h.x,h.y,h.z,h.id+1);take(id);emit(h.x+.5,h.y+.6,h.z+.5,new THREE.Color(.7,1,.5),10,{power:.6,size:.05});return;}
 if(id===156&&(h.id===1||h.id===29)){bloom(h.x,h.y,h.z);take(id);return;}
 // interacting with a station opens crafting
 if(B[h.id]?.station&&(!id||id>=100)){openCraft();return;}
 if(!id||id>=100)return;if(mode==='survival'&&!(inv[id]>0))return;let{px,py,pz}=h;if(PLANT[h.id]&&!B[h.id].torch){px=h.x;py=h.y;pz=h.z;}
 if(py<1||py>=CH)return;
 if(Math.floor(P.x-W2)<=px&&px<=Math.floor(P.x+W2-1e-6)&&Math.floor(P.y)<=py&&py<=Math.floor(P.y+PH-1e-6)&&Math.floor(P.z-W2)<=pz&&pz<=Math.floor(P.z+W2-1e-6)&&SOL[id])return;
 for(const m of mobs.list){const q=m.pos;if(SOL[id]&&Math.abs(q.x-(px+.5))<.5+m.K.w&&Math.abs(q.z-(pz+.5))<.5+m.K.w&&py+1>q.y&&py<q.y+m.K.h)return;}
 const cur=get(px,py,pz);if(cur&&!LIQ[cur]&&!PLANT[cur])return;if(PLANT[id]&&!B[id].torch&&!SOL[get(px,py-1,pz)])return;
 setBlock(px,py,pz,id);if(id===56&&!get(px,py+1,pz))Wd.set(px,py+1,pz,56);take(id);stats.placed++;if(mode==='creative')score+=1;snd.place(B[id].mat);swing=.22;placeAnim=.18;popMesh.position.set(px+.5,py+.5,pz+.5);popA=.16;
 if(B[id].beacon&&mode==='survival'){let open=true;for(let y=py+1;y<CH;y++){const b=get(px,y,pz);if(b&&!PLANT[b]){open=false;break;}}if(open){beam.position.set(px+.5,py+80,pz+.5);beam.visible=true;win();}else banner('NEEDS OPEN SKY','Nothing may sit above the beacon',2);}
 if(id===34)crafted.placedBench=1;if(id===35)crafted.placedFurnace=1;}
function stepMining(dt){if(atkCD>0)atkCD-=dt;if(!mouse.l||dead||craftOpen){mine.key=null;crack.visible=false;return;}
 if(aimMob()){if(atkCD<=0)attack();mine.key=null;crack.visible=false;return;}
 const h=raycast(eye(),look(),5.5);if(!h||h.id===16){mine.key=null;crack.visible=false;return;}
 const k=h.x+','+h.y+','+h.z;if(mine.key!==k){mine.key=k;mine.t=0;mine.need=mineTime(h.id);const bd=B[h.id];mine.ok=!bd.need||tier()>=bd.need;mine.digT=0;}
 swing=Math.max(swing,.2);mine.t+=dt;mine.digT-=dt;if(mine.digT<=0){mine.digT=.22;snd.dig(B[h.id].mat);debris(h.x+.5+look().x*-.5,h.y+.5,h.z+.5+look().z*-.5,h.id,2,.5);}
 crack.visible=mine.need>.06;crack.position.set(h.x+.5,h.y+.5,h.z+.5);CRACK.offset.x=Math.min(7,Math.floor(mine.t/mine.need*8))/8;
 if(mine.t>=mine.need){const id=h.id,bd=B[id];debris(h.x+.5,h.y+.5,h.z+.5,id,14,1.1);setBlock(h.x,h.y,h.z,0);if(bd.door)for(const dy of[1,-1])if(B[get(h.x,h.y+dy,h.z)]?.door)Wd.set(h.x,h.y+dy,h.z,0);snd.brk(bd.mat);mine.key=null;crack.visible=false;stats.mined++;
  if(mode==='survival'){if(mine.ok){let drop=bd.drop??id;if(id===36&&Math.random()<.35)drop=157;if(id===52)spawnDrop(h.x+.5,h.y+.5,h.z+.5,157,1+(Math.random()*2|0));if(id===68){spawnDrop(h.x+.5,h.y+.5,h.z+.5,161,1+(Math.random()*2|0));stats.carrots=(stats.carrots||0)+1;}if(id===72)spawnDrop(h.x+.5,h.y+.5,h.z+.5,162,2);if(bd.spawner){stats.spawners=(stats.spawners||0)+1;score+=100;pop('+100 · SPAWNER BROKEN','c');}if(bd.chest)spillChest(h.x,h.y,h.z);if(bd.leaf){drop=Math.random()<.07?107:Math.random()<.1?100:Math.random()<.13?73:0;}if(drop)spawnDrop(h.x+.5,h.y+.5,h.z+.5,drop,1);if(bd.ore){stats.ores++;score+=bd.ore;pop('+'+bd.ore,'c');}else score+=1;}
   else banner('NEEDS A '+pickName(bd.need),'This block drops nothing by hand',1.6);}else score+=1;}}

/* ================= crafting ================= */
function nearStation(st){if(mode==='creative')return true;const x0=Math.floor(P.x),y0=Math.floor(P.y),z0=Math.floor(P.z);for(let dx=-4;dx<=4;dx++)for(let dy=-2;dy<=3;dy++)for(let dz=-4;dz<=4;dz++)if(B[get(x0+dx,y0+dy,z0+dz)]?.station===st)return true;return false;}
const have=k=>GROUP[k]?GROUP[k].reduce((s,i)=>s+(inv[i]||0),0):(inv[k]||0);
const canCraft=(r,st)=>r.in.every(([k,n])=>have(k)>=n)&&(!r.st||st[r.st]);
function craft(r,st){st=st||{1:nearStation(1),2:nearStation(2)};if(!canCraft(r,st))return false;for(const[k,n]of r.in){if(GROUP[k]){let left=n;for(const i of GROUP[k]){const t=Math.min(left,inv[i]||0);if(t){take(i,t);left-=t;}if(!left)break;}}else take(k,n);}
 const first=!crafted[r.out];give(r.out,r.n,true);if(hotable(r.out)&&!hot.includes(r.out)){hot[slot]=r.out;barDirty=true;}crafted[r.out]=1;stats.crafted++;if(first){score+=20;}snd.craft();feed(r.out,r.n,'CRAFTED');saveSoon();if(craftOpen)drawCraft();return true;}
function itemEl(id,n,cls='it'){const d=document.createElement('div');d.className=cls;const cv=document.createElement('canvas');cv.width=cv.height=32;cv.getContext('2d').drawImage(icon(id),0,0);d.appendChild(cv);if(n!=null&&n!==''){const b=document.createElement('b');b.textContent=n;d.appendChild(b);}d.title=nameOf(id);return d;}
function drawCraft(){const st={1:nearStation(1),2:nearStation(2)};const ci=$('cinv');ci.innerHTML='';
 const list=mode==='creative'?CREATIVE:Object.keys(inv).map(Number).filter(k=>inv[k]>0).sort((a,b)=>a-b);
 for(const k of list){const e=itemEl(k,mode==='creative'?'':inv[k]);e.style.pointerEvents='auto';e.onclick=()=>{if(chestAt&&mode!=='creative'){stash(k,true);return;}if(!hotable(k))return;const arr=mode==='creative'?CREATIVE_HOT:hot;const j=arr.indexOf(k);if(j>=0)arr[j]=arr[slot];arr[slot]=k;barDirty=true;drawCraft();};ci.appendChild(e);}
 if(!list.length)ci.innerHTML='<span style="color:#9a948c;font-size:.64rem">Empty. Hold left click on a tree trunk.</span>';
 const hb=$('chb');hb.innerHTML='';const arr=mode==='creative'?CREATIVE_HOT:hot;arr.forEach((k,i)=>{const e=k?itemEl(k,mode==='creative'?'':inv[k]):document.createElement('div');if(!k)e.className='it';if(i===slot)e.classList.add('on');e.onclick=()=>{slot=i;barDirty=true;drawCraft();};hb.appendChild(e);});
 $('stations').innerHTML=`STATIONS · WORKBENCH ${st[1]?'<b>NEARBY</b>':'<i>NOT NEAR</i>'} · FURNACE ${st[2]?'<b>NEARBY</b>':'<i>NOT NEAR</i>'}`;
 const cr=$('crec');cr.innerHTML='';$('crecl').textContent=tradeWith?(tradeWith.K.villager?'THE '+(tradeWith.job||'villager').toUpperCase()+' · PAYS AND SELLS IN COINS':'THE PEDDLER\'S WARES · TODAY ONLY'):'RECIPES';
 if(chestAt){$('crecl').textContent='CHEST · CLICK TO TAKE · CLICK THE BACKPACK TO STORE';const c=chests[chestAt]||{};const ids=Object.keys(c).map(Number).filter(i=>c[i]>0).sort((a,b)=>a-b);const box=document.createElement('div');box.className='inv';
  for(const i of ids){const e=itemEl(i,c[i]);e.style.pointerEvents='auto';e.style.cursor='pointer';e.onclick=()=>stash(i,false);box.appendChild(e);}if(!ids.length)box.innerHTML='<span style="color:#9a948c;font-size:.64rem">Empty. Click items in your backpack to store them here.</span>';cr.appendChild(box);return;}
 if(tradeWith){if(elderHint){const e=document.createElement('p');e.className='lab';e.style.cssText='grid-column:1/-1;margin:0 0 6px;color:#d8b0ff';e.textContent='THE ELDER SAYS: '+elderHint;cr.appendChild(e);}for(const t of wares()){const[[gi,gn],[oi,on]]=t;const ok=mode==='creative'||(inv[gi]||0)>=gn;const b=document.createElement('button');b.className='r'+(ok?' ok':' no');b.appendChild(itemEl(oi,on>1?on:null));
   const sp=document.createElement('span');sp.innerHTML=nameOf(oi)+`<small>FOR ${gn} × ${nameOf(gi)} · YOU HAVE ${inv[gi]||0}</small>`;b.appendChild(sp);const ing=document.createElement('div');ing.className='ing';const e=itemEl(gi,gn);if(!ok)e.style.opacity=.45;ing.appendChild(e);b.appendChild(ing);b.onclick=()=>trade(t);cr.appendChild(b);}return;}
 if(mode==='creative'){cr.innerHTML='<span style="color:#9a948c;font-size:.64rem">Creative mode: every block is unlimited. Pick blocks from the backpack.</span>';return;}
 const recs=RECIPES.slice().sort((a,b)=>(canCraft(b,st)?1:0)-(canCraft(a,st)?1:0));
 for(const r of recs){const ok=canCraft(r,st),b=document.createElement('button');b.className='r'+(ok?' ok':' no');b.appendChild(itemEl(r.out,r.n>1?r.n:null));const sp=document.createElement('span');
  sp.innerHTML=nameOf(r.out)+(r.st?`<small class="st">${r.st===1?'AT WORKBENCH':'AT FURNACE'}${st[r.st]?' ✓':''}</small>`:'')+(r.tip?`<small>${r.tip}</small>`:'');b.appendChild(sp);
  const ing=document.createElement('div');ing.className='ing';for(const[k,n]of r.in){const id=GROUP[k]?GROUP[k].find(i=>inv[i]>0)||GROUP[k][0]:k;const e=itemEl(id,n);e.title=(k==='LOG'?'ANY LOG':k==='FUEL'?'FUEL (COAL OR PLANKS)':nameOf(id));if(have(k)<n)e.style.opacity=.45;ing.appendChild(e);}b.appendChild(ing);b.onclick=()=>craft(r);cr.appendChild(b);}}
let tradeWith=null,chestAt=null,elderHint='';const compass=(dx,dz)=>['NORTH','NORTH-EAST','EAST','SOUTH-EAST','SOUTH','SOUTH-WEST','WEST','NORTH-WEST'][Math.round(Math.atan2(dx,-dz)/(Math.PI/4)+8)%8];
function openCraft(npc,ch){if(state!=='play')return;tradeWith=npc&&npc.K?npc:null;chestAt=ch?ckeyOf(ch.x,ch.y,ch.z):null;
 if(chestAt&&!chests[chestAt]&&!looted[chestAt]){const t=Wd.lootSpots.get(chestAt);if(t&&mode==='survival'){chests[chestAt]=lootFor(chestAt,t);looted[chestAt]=1;stats.looted=(stats.looted||0)+1;score+=50;pop('+50 · TREASURE','c');snd.goal();saveSoon();}}
 if(tradeWith?.job==='elder'){const T=Wd.nearestStruct('tower',P.x,P.z,2),Dn=Wd.nearestStruct('dungeon',P.x,P.z,2);const S=T&&(!Dn||Math.hypot(T.x-P.x,T.z-P.z)<Math.hypot(Dn.x-P.x,Dn.z-P.z)*1.3)?T:Dn;if(S)elderHint=(S.type==='tower'?'A RUINED TOWER STANDS ':'A BURIED VAULT LIES ')+Math.round(Math.hypot(S.x-P.x,S.z-P.z))+' BLOCKS '+compass(S.x-P.x,S.z-P.z)+(S.type==='dungeon'?' · DEEP UNDER GROUND':'');}else elderHint='';$('craft').classList.toggle('chest',!!chestAt);$('craft').classList.toggle('trade',!!tradeWith);craftOpen=true;mouse.l=false;mine.key=null;drawCraft();$('craft').hidden=false;I.unlock();}
function closeCraft(){craftOpen=false;tradeWith=null;chestAt=null;$('craft').hidden=true;for(const k in keys)keys[k]=false;if(state==='play'&&!usingPad)I.lock();}
$('craft').addEventListener('mousedown',e=>{if(e.target.id==='craft')closeCraft();});

/* ================= creatures you can interact with ================= */
// right click with: a bone on a wild wolf (tame it), anything on your wolf (sit / follow), shears on a sheep, a bucket on a
// cow, wheat or bread on a farm animal (love: two in love raise a baby), anything on the peddler (trade)
function interact(m,id){if(dead||state!=='play')return false;const p=m.pos;
 if(m.K.vehicle){mount(m);return true;}
 if(m.K.npc){openCraft(m);if(m.K.villager)snd.mob('villager',p);return true;}
 if(m.kind==='horse'){if(!m.tame){if([161,107,140,154].includes(id)){take(id);if(Math.random()<(mode==='creative'?1:.5)){m.tame=true;m.panic=0;pop('TAMED','c');hearts(p.x,p.y+1.6,p.z,10);banner('HORSE TAMED','Saddle it, then right click to ride',2.4);score+=40;stats.tamed=(stats.tamed||0)+1;snd.goal();}else{pop('NOT YET','');hearts(p.x,p.y+1.6,p.z,2);}}else pop('OFFER A CARROT, APPLE OR WHEAT','');return true;}
  if(!m.saddle){if(id===169){take(169);m.saddle=true;snd.place('cloth');pop('SADDLED','c');}else pop('NEEDS A SADDLE','');return true;}mount(m);return true;}
 if(m.kind==='fox'&&id===162){take(id);hearts(p.x,p.y+.8,p.z,5);if(!m.trust){m.trust=true;m.panic=0;stats.foxes=(stats.foxes||0)+1;pop('THE FOX TRUSTS YOU','c');score+=25;}return true;}
 if(m.kind==='turtle'&&id===146){if(m.gift){pop('IT HAS NOTHING MORE TO GIVE','');return true;}take(id);m.gift=1;hearts(p.x,p.y+.6,p.z,5);const r=Math.random();spawnDrop(p.x,p.y+.6,p.z,r<.6?160:r<.85?112:111,1);pop('THE TURTLE DUG SOMETHING UP','');return true;}
 if(m.kind==='wolf'){if(m.tame){m.sit=!m.sit;pop(m.sit?'SIT':'FOLLOW','');hearts(p.x,p.y+1,p.z,2);return true;}
  if(id===112&&m.angry<=0){take(112);if(Math.random()<(mode==='creative'?1:.4)){m.tame=true;m.hp=m.K.hp;pop('TAMED','c');hearts(p.x,p.y+1,p.z,10);banner('WOLF TAMED','It follows you and fights the night · right click to sit',2.4);score+=40;stats.tamed=(stats.tamed||0)+1;snd.goal();}else{smoke(p.x,p.y+.8,p.z,4);pop('NOT YET','');}return true;}return false;}
 if(m.kind==='sheep'&&id===148&&!m.baby&&m.shorn<=0){m.shorn=90;mobs.wool(m,false);const n=1+(Math.random()*3|0);for(let i=0;i<n;i++)spawnDrop(p.x,p.y+1,p.z,43,1,{x:(Math.random()-.5)*3,y:4,z:(Math.random()-.5)*3});snd.place('cloth');pop('+'+n+' WOOL','');return true;}
 if(m.kind==='cow'&&id===149&&!m.baby){take(149);give(153,1);snd.splash();pop('MILK','');return true;}
 if(BREEDS.includes(m.kind)&&(id===140||id===154||id===161||(id===157&&m.kind==='hen'))){if(m.baby){m.grow=Math.max(0,m.grow-20);take(id);hearts(p.x,p.y+.6,p.z,3);return true;}
  if(m.bcd>0||m.love>0){pop(m.love>0?'IN LOVE':'RESTING','');return true;}take(id);m.love=12;hearts(p.x,p.y+1,p.z,6);snd.mob(m.kind,p);return true;}
 return false;}
// the peddler's wares: a fixed pick per world day so each visit offers something different
const TRADES=[[[43,4],[110,1]],[[143,3],[110,1]],[[112,5],[109,1]],[[155,4],[111,1]],[[110,2],[102,1]],[[110,1],[21,8]],[[109,1],[140,6]],[[101,6],[109,1]],[[110,1],[47,1]],[[146,4],[110,1]],[[109,2],[156,6]],[[102,1],[111,2]],[[110,1],[169,1]],[[109,1],[161,5]]];
const VTRADES={farmer:[[[140,8],[160,1]],[[161,6],[160,1]],[[69,1],[160,1]],[[160,1],[154,3]],[[160,1],[161,4]],[[160,2],[166,1]],[[160,1],[73,2]]],
 smith:[[[101,6],[160,1]],[[109,1],[160,1]],[[160,5],[122,1]],[[160,4],[132,1]],[[160,8],[150,1]],[[160,3],[149,1]],[[160,2],[148,1]]],
 shepherd:[[[43,3],[160,1]],[[143,2],[160,1]],[[160,3],[47,1]],[[160,5],[169,1]],[[160,1],[77,2]],[[160,1],[79,2]]],
 elder:[[[111,1],[160,3]],[[102,1],[160,6]],[[160,10],[171,1]],[[160,6],[111,1]],[[160,2],[156,6]],[[160,4],[63,1]]],
 fisher:[[[146,3],[160,1]],[[147,2],[160,1]],[[160,2],[158,1]],[[160,3],[170,1]],[[160,1],[147,2]]]};
function wares(){if(tradeWith?.K.villager)return VTRADES[tradeWith.job]||VTRADES.farmer;const r=hash(nights,7,3,Wd.getSeed());const out=[0,4];let i=(r*TRADES.length)|0;while(out.length<6){if(!out.includes(i))out.push(i);i=(i+5)%TRADES.length;}return out.map(k=>TRADES[k]);}
function trade(t){const[[gi,gn],[oi,on]]=t;if((inv[gi]||0)<gn&&mode!=='creative')return;take(gi,gn);give(oi,on,true);if(hotable(oi)&&!hot.includes(oi)){const e=hot.indexOf(0);if(e>=0)hot[e]=oi;}stats.trades=(stats.trades||0)+1;if(tradeWith?.K.villager)stats.vtrades=(stats.vtrades||0)+1;score+=15;snd.craft();feed(oi,on,'TRADED');saveSoon();drawCraft();}
function sleep(h){if(mode==='survival'&&mobs.list.some(m=>m.K.hostile&&Math.hypot(m.pos.x-P.x,m.pos.z-P.z)<10)){banner('YOU MAY NOT REST NOW','There are creatures nearby',1.8);return;}
 spawnPt={x:h.x+.5,y:h.y+1,z:h.z+.5};if(lightInfo.night<.5){banner('RESPAWN POINT SET','You can only sleep at night',1.8);saveSoon();return;}
 const f=$('sleepfade');f.classList.add('on');state='sleeping';setTimeout(()=>{dayT=.01;for(const m of mobs.list.slice())if(m.K.hostile)mobs.remove(m);state='play';f.classList.remove('on');banner('GOOD MORNING','Respawn point set at your bed',2.2);saveSoon();},1300);}
function bloom(x,y,z){for(let i=0;i<14;i++){const a=x+((Math.random()*7)|0)-3,c=z+((Math.random()*7)|0)-3;for(let yy=y+2;yy>=y-2;yy--){const g=get(a,yy,c);if((g===1||g===29)&&!get(a,yy+1,c)){setBlock(a,yy+1,c,[36,36,36,37,38][Math.random()*5|0]);break;}}}
 emit(x+.5,y+1.2,z+.5,new THREE.Color(.7,1,.5),14,{power:.8,size:.06});snd.place('grass');}

/* ================= doors and gates, bells, campfire cooking, hives and berry bushes ================= */
function toggle(x,y,z,quiet){const bd=B[get(x,y,z)];if(!bd||!(bd.door||bd.gate))return false;const to=bd.door?(bd.door===1?57:56):(bd.gate===1?61:60),closing=!!SOL[to];
 const cells=[[x,y,z]];if(bd.door)for(const dy of[1,-1])if(B[get(x,y+dy,z)]?.door)cells.push([x,y+dy,z]);
 if(closing)for(const c of cells){if(P.x+W2>c[0]&&P.x-W2<c[0]+1&&P.z+W2>c[2]&&P.z-W2<c[2]+1&&P.y+PH>c[1]&&P.y<c[1]+1)return false;for(const m of mobs.list){const w=Math.min(.42,m.K.w);if(Math.abs(m.pos.x-c[0]-.5)<.5+w&&Math.abs(m.pos.z-c[2]-.5)<.5+w&&m.pos.y<c[1]+1&&m.pos.y+m.K.h>c[1])return false;}}
 for(const c of cells)Wd.set(c[0],c[1],c[2],to);if(!quiet)snd.door(!closing);saveSoon();return true;}
const COOK={103:105,104:106,108:114,141:142,144:145,146:147,164:165,167:168};
function useBlock(h,id){const bd=B[h.id];if(!bd)return false;
 if(bd.door||bd.gate){if(!toggle(h.x,h.y,h.z))pop('SOMETHING IS IN THE WAY','');swing=.2;return true;}
 if(bd.bell){snd.bell({x:h.x,y:h.y,z:h.z});swing=.2;stats.bells=(stats.bells||0)+1;emit(h.x+.5,h.y+.5,h.z+.5,new THREE.Color(1,.85,.3),6,{power:.6,size:.05});let n=0;for(const m of mobs.list)if(m.K.villager&&Math.hypot(m.pos.x-h.x,m.pos.z-h.z)<48){m.callT=18;m.call={x:h.x+.5,z:h.z+.5};n++;}if(n)pop(n+(n>1?' VILLAGERS':' VILLAGER')+' HEARD IT','');return true;}
 if(bd.fire&&COOK[id]){take(id);give(COOK[id],1);snd.sizzle();smoke(h.x+.5,h.y+.8,h.z+.5,6);swing=.2;stats.cooked=(stats.cooked||0)+1;return true;}
 if(bd.hive===2){setBlock(h.x,h.y,h.z,75);give(163,1+(Math.random()*2|0));swing=.2;stats.honey=(stats.honey||0)+1;score+=15;scanNear();
  if(near.fires.some(f=>Math.hypot(f[0]-h.x,f[1]-h.y,f[2]-h.z)<6.5))pop('SMOKE KEEPS THE BEES CALM','');
  else if(mode==='survival'){pop('THE BEES ARE ANGRY','');for(let i=0;i<3;i++){const b=mobs.spawn('bee',P.x+(h.x+.5-P.x)*.6+Math.random()-.5,h.y+.4,P.z+(h.z+.5-P.z)*.6+Math.random()-.5);b.home={x:h.x+.5,y:h.y-1,z:h.z+1.5};b.angry=9;}for(const m of mobs.list)if(m.kind==='bee'&&Math.hypot(m.pos.x-h.x,m.pos.z-h.z)<9)m.angry=9;}return true;}
 if(bd.hive===1){pop('THE BEES ARE STILL FILLING IT','');return true;}
 if(bd.bush===2){setBlock(h.x,h.y,h.z,71);give(162,2+(Math.random()*2|0));snd.place('leaf');swing=.2;return true;}
 return false;}
/* ================= mounts: a saddled horse or a boat ================= */
let shiftWas=false;
function mount(m){if(P.ride)dismount();P.ride=m;m.ridden=true;if(m.kind==='horse'){stats.rides=(stats.rides||0)+1;snd.mob('horse',m.pos);}banner(m.K.vehicle?'ABOARD':'IN THE SADDLE','SHIFT TO GET OFF',1.6);shiftWas=true;}
function dismount(){const m=P.ride;if(!m)return;m.ridden=false;P.ride=null;P.y=m.pos.y+(m.K.vehicle?.6:1);P.vy=2;for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]])if(!collides(m.pos.x+a*1.15,P.y,m.pos.z+c*1.15)){P.x=m.pos.x+a*1.15;P.z=m.pos.z+c*1.15;break;}}
function ride(dt,f,s,jump){const m=P.ride,boat=m.K.vehicle,sp=boat?(m.afloat?6.5:.7):8.6;const sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);let ax=-sy*f+cy*s,az=-cy*f-sy*s;const L=Math.hypot(ax,az);if(L>1){ax/=L;az/=L;}
 const k=Math.min(1,(boat?2.2:m.on?6:1.5)*dt);m.vx+=(ax*sp-m.vx)*k;m.vz+=(az*sp-m.vz)*k;
 if(boat){if(Math.hypot(m.vx,m.vz)>.4)m.yaw=Math.atan2(m.vx,m.vz);if(m.afloat&&Math.hypot(m.vx,m.vz)>3)stats.sailed=(stats.sailed||0)+dt;}else{m.yaw=P.yaw+Math.PI;if(jump&&m.on)m.vy=9.2;}
 const sh=!!(keys.ShiftLeft||keys.ShiftRight||padMove.sprint);if(sh&&!shiftWas)dismount();shiftWas=sh;}
function rideSync(){const m=P.ride;if(!m)return;if(m.dead||!mobs.list.includes(m)){P.ride=null;return;}P.x=m.pos.x;P.z=m.pos.z;P.y=m.pos.y+(m.K.vehicle?.12:.82);P.vx=m.vx;P.vz=m.vz;P.vy=0;P.on=true;}
function launchBoat(){const o=eye(),d=look();for(let t=1;t<7;t+=.25){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,b=get(Math.floor(x),Math.floor(y),Math.floor(z));if(b===5){let yy=Math.floor(y);while(get(Math.floor(x),yy+1,Math.floor(z))===5)yy++;mobs.spawn('boat',x,yy+.75,z).yaw=P.yaw+Math.PI;take(170);snd.splash();swing=.25;return;}if(SOL[b])break;}banner('LAUNCH IT ON WATER','Look at a lake or the sea close by',1.4);}
/* ================= the DREAD WARDEN: called with a summoning idol, at night or under ground ================= */
function useIdol(){if(mobs.list.some(m=>m.K.boss)){pop('IT IS ALREADY HERE','');return;}if(lightInfo.night<.5&&(lightAt(P.x,P.y+1.6,P.z)>>4)>8){banner('THE IDOL SLEEPS','Use it at night, or deep under ground',2);return;}take(171);summonBoss();}
function summonBoss(){const d=look(),L=Math.hypot(d.x,d.z)||1,under=(lightAt(P.x,P.y+1.6,P.z)>>4)<=8;const m=makeMob('warden',P.x+d.x/L*7,P.z+d.z/L*7,under?Math.floor(P.y):undefined);strike(m.pos.x,m.pos.z,false);banner('THE DREAD WARDEN RISES','Strike it down for its crown',3);snd.mob('warden',m.pos);stats.summoned=(stats.summoned||0)+1;return m;}
/* ================= weather: rain, thunderstorms with lightning, snow where it is cold ================= */
const weather={kind:0,t:210,wet:0,boltT:6,flashT:0};
const RN=760,rainPos=new Float32Array(RN*6),rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rainMat=new THREE.LineBasicMaterial({color:0xb4cdf0,transparent:true,opacity:0,depthWrite:false});const rainLines=new THREE.LineSegments(rainGeo,rainMat);rainLines.frustumCulled=false;rainLines.visible=false;scene.add(rainLines);
const snowPos=new Float32Array(RN*3),snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));const snowMat=new THREE.PointsMaterial({color:0xffffff,size:.12,transparent:true,opacity:0,depthWrite:false});const snowPts=new THREE.Points(snowGeo,snowMat);snowPts.frustumCulled=false;snowPts.visible=false;scene.add(snowPts);
const rdrops=[];for(let i=0;i<RN;i++)rdrops.push({x:0,y:-999,z:0,g:0});
const isCold=()=>{const T=Wd.column(Math.floor(P.x),Math.floor(P.z));return T.bio===5||(T.bio===6&&T.temp<-.1)||P.y>SEA+38;};
function rainFx(dt){const w=weather.wet;if(w<.03||state==='menu'){rainLines.visible=snowPts.visible=false;return;}const cold=isCold(),c=cam.position,n=Math.floor(RN*Math.min(1,w*1.15)),sp=cold?2.8:26,t=clock;
 for(let i=0;i<RN;i++){const d=rdrops[i];if(i<n){if(d.y<d.g||Math.abs(d.x-c.x)>15||Math.abs(d.z-c.z)>15||d.y>c.y+24){d.x=c.x+(Math.random()-.5)*28;d.z=c.z+(Math.random()-.5)*28;d.g=Wd.topY(Math.floor(d.x),Math.floor(d.z))+1;d.y=Math.max(d.g,c.y-4)+Math.random()*(cold?14:20);}
   d.y-=sp*dt;if(cold){d.x+=Math.sin(t*1.3+i)*.5*dt;d.z+=Math.cos(t*1.1+i*1.7)*.5*dt;}}
  const y=i<n?d.y:-999;if(cold){snowPos[i*3]=d.x;snowPos[i*3+1]=y;snowPos[i*3+2]=d.z;}else{const k=i*6;rainPos[k]=d.x;rainPos[k+1]=y;rainPos[k+2]=d.z;rainPos[k+3]=d.x+.04;rainPos[k+4]=y+.75;rainPos[k+5]=d.z;}}
 rainLines.visible=!cold;snowPts.visible=cold;if(cold){snowGeo.attributes.position.needsUpdate=true;snowMat.opacity=.9*Math.min(1,w*1.5);}else{rainGeo.attributes.position.needsUpdate=true;rainMat.opacity=.62*Math.min(1,w*1.5)*(.45+.55*lightInfo.day);}}
const bolt=new THREE.Group();{const bm=new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,3.5,4.2),fog:false});const bg=new THREE.BoxGeometry(1,1,1);for(let i=0;i<13;i++)bolt.add(new THREE.Mesh(bg,bm));}bolt.visible=false;scene.add(bolt);
const _up=new THREE.Vector3(0,1,0),_bd=new THREE.Vector3();
function strike(x,z,harm=true){if(x==null){const a=Math.random()*6.283,r=Math.random()<.2?5+Math.random()*6:12+Math.random()*30;x=P.x+Math.cos(a)*r;z=P.z+Math.sin(a)*r;}const y=Wd.topY(Math.floor(x),Math.floor(z))+1;
 let ax=x,ay=y,az=z;bolt.children.forEach((seg,i)=>{const bx=ax+(Math.random()-.5)*(i?3.6:0),by=ay+5.5,bz=az+(Math.random()-.5)*(i?3.6:0);_bd.set(bx-ax,by-ay,bz-az);const len=_bd.length();seg.position.set((ax+bx)/2,(ay+by)/2,(az+bz)/2);seg.quaternion.setFromUnitVectors(_up,_bd.normalize());const th=.22-i*.01;seg.scale.set(th,len,th);ax=bx;ay=by;az=bz;});
 bolt.visible=true;weather.flashT=.24;flash.position.set(x,y+2,z);flash.intensity=260;const d=Math.hypot(P.x-x,P.z-z);snd.thunder(Math.max(.25,1-d/55));emit(x,y+.3,z,new THREE.Color(1,1,.8),18,{power:2.5,life:.4,size:.08});smoke(x,y+.5,z,8);if(d<16)shakeT=Math.max(shakeT,.35);stats.bolts=(stats.bolts||0)+1;
 if(harm){for(const m of mobs.list)if(Math.hypot(m.pos.x-x,m.pos.z-z)<3.5&&Math.abs(m.pos.y-y)<5&&!m.K.npc&&!m.K.vehicle&&!m.tame){if(mobs.damage(m,m.K.boss?12:9,{x,z},1))m.byPlayer=false;}if(d<3&&Math.abs(P.y-y)<5)hurtPlayer(5,{x,z},'lightning');}return{x,y,z};}
function setWeather(kind,secs){weather.kind=kind;weather.t=secs??(kind?70+Math.random()*90:260+Math.random()*380);weather.boltT=4+Math.random()*6;if(kind&&state==='play')banner(kind===2?'A STORM ROLLS IN':isCold()?'SNOW IS FALLING':'RAIN','Crops drink it up · night creatures walk by day'+(kind===2?' · mind the lightning':''),2.6);}
function stepWeather(dt){weather.t-=dt;if(weather.t<=0)setWeather(weather.kind?0:Math.random()<.3?2:1);weather.wet+=((weather.kind?1:0)-weather.wet)*Math.min(1,dt*.22);
 if(weather.flashT>0)weather.flashT-=dt;bolt.visible=weather.flashT>.08;
 if(weather.kind===2&&weather.wet>.6&&(weather.boltT-=dt)<=0){weather.boltT=5+Math.random()*12;strike();}
 if(weather.wet>.6&&!stats.rained&&(lightAt(P.x,P.y+1.6,P.z)>>4)>=13)stats.rained=1;}
/* ================= settled places: villagers and their animals, owls, bees at their hives, dungeon spawners, campfire smoke ================= */
const near={fires:[],hives:[],spawners:[]};
function scanNear(){near.fires.length=near.hives.length=near.spawners.length=0;const x0=Math.floor(P.x),y0=Math.floor(P.y),z0=Math.floor(P.z);for(let dy=-8;dy<=8;dy++){const y=y0+dy;if(y<1||y>=CH)continue;for(let dz=-14;dz<=14;dz++)for(let dx=-14;dx<=14;dx++){const id=get(x0+dx,y,z0+dz);if(id<62)continue;const b=B[id];if(b.fire)near.fires.push([x0+dx,y,z0+dz]);else if(b.hive===2)near.hives.push([x0+dx,y,z0+dz]);else if(b.spawner)near.spawners.push([x0+dx,y,z0+dz]);}}}
function settle(night){scanNear();
 for(const f of near.fires)emit(f[0]+.5,f[1]+.9,f[2]+.5,new THREE.Color(.5,.5,.54),2,{up:1.7,g:-1.4,life:1.5,size:.12,power:.35,spread:.3});
 for(const sp of near.spawners){emit(sp[0]+.5,sp[1]+.5,sp[2]+.5,new THREE.Color(1,.4,.2),3,{power:.7,life:.5,size:.06,spread:1.1});if(mode!=='survival'||Math.random()>.3||mobs.count(m=>m.K.hostile&&Math.hypot(m.pos.x-sp[0],m.pos.z-sp[2])<9)>=3)continue;
  for(let tr=0;tr<8;tr++){const x=sp[0]+((Math.random()*5)|0)-2,z=sp[2]+((Math.random()*5)|0)-2,y=sp[1];if(get(x,y,z)||get(x,y+1,z)||!SOL[get(x,y-1,z)])continue;const m=mobs.spawn(['shambler','bonewalker','crawler'][hash(sp[0],sp[1],sp[2],3)*3|0],x+.5,y+.05,z+.5);smoke(x+.5,y+1,z+.5,6);m.cage=1;break;}}
 if(!night&&weather.wet<.3&&lightInfo.day>.7)for(const h of near.hives){if(get(h[0],h[1],h[2]+1)||Math.random()>.4||mobs.count(m=>m.kind==='bee'&&Math.hypot(m.home.x-h[0]-.5,m.home.z-h[2]-1.5)<1.5)>=2)continue;const b=mobs.spawn('bee',h[0]+.5,h[1]+.2,h[2]+1.5);b.home={x:h[0]+.5,y:h[1]-1,z:h[2]+1.5};}
 if(night&&Math.random()<.14&&mobs.count(m=>m.kind==='owl')<2){const a=Math.random()*6.283,r=9+Math.random()*14,x=Math.floor(P.x+Math.cos(a)*r),z=Math.floor(P.z+Math.sin(a)*r),T=Wd.column(x,z);if(T.bio===1||T.bio===2||T.bio===5||T.bio===0){let y=Math.min(CH-3,T.h+14);while(y>T.h&&!get(x,y,z))y--;mobs.spawn('owl',x+.5,y+2.2,z+.5);}}
 if(!Wd.hasStructs())return;
 for(const S of Wd.structsNear('village',P.x,P.z,70)){const d=Math.hypot(S.x-P.x,S.z-P.z);if(d<24&&!stats.village){stats.village=1;banner('A VILLAGE','Right click its people to trade · ring the bell',3);snd.goal();}if(d>64)continue;
  S.houses.forEach((H,i)=>{if(mobs.list.some(m=>m.vkey===S.key&&m.hi===i))return;const m=mobs.spawn('villager',H.in.x,H.in.y+.05,H.in.z);m.vkey=S.key;m.hi=i;m.house=H;m.job=H.job;m.home={x:S.x+.5,y:S.y,z:S.z+.5};m.mats[0].userData.base.set(JOBCOL[H.job]);});
  if(S.pen&&d<52&&!mobs.list.some(m=>m.pen===S.key)){const k=['sheep','cow','pig','hen'][hash(S.x,1,S.z,Wd.getSeed())*4|0];for(let i=0;i<3;i++)mobs.spawn(k,S.pen.x+(i-1)*1.3,S.pen.y+.1,S.pen.z+(i%2)*1.4-.7).pen=S.key;}}
 if(!stats.tower)for(const S of Wd.structsNear('tower',P.x,P.z,5))if(P.y>=S.top-.6)stats.tower=1;}

/* ================= objectives ================= */
const GOALS=[
 ['Punch a tree','Hold left click on a log until it breaks',()=>LOGS.some(i=>got[i]>0),()=>0],
 ['Build a workbench','Press E: logs → planks → WORKBENCH. Then place it with right click',()=>crafted.placedBench,()=>crafted[34]?.6:crafted[8]?.3:0],
 ['Craft a wooden pickaxe','Stand next to your workbench and press E',()=>tier()>=1,()=>0],
 ['Mine some stone','Dig down: grey rock needs a pickaxe (3 cobblestone)',()=>(got[13]||0)>=3||tier()>=2,()=>(got[13]||0)/3],
 ['Craft a stone pickaxe','3 cobblestone + 2 sticks at the workbench',()=>tier()>=2,()=>0],
 ['Light the dark','Mine black-speckled coal ore, craft TORCHES',()=>crafted[21],()=>got[101]?.5:0],
 ['Smelt iron','8 cobble → FURNACE. Place it, then smelt tan-speckled iron ore',()=>crafted[109],()=>crafted.placedFurnace?.5:got[12]?.25:0],
 ['Survive a night','Creatures hunt after dark. Wall yourself in or fight',()=>nights>=1,()=>lightInfo.night>.5?.5:0],
 ['Forge an iron pickaxe','3 iron ingots + 2 sticks',()=>tier()>=3,()=>Math.min(1,(got[109]||0)/3)],
 ['Find 2 diamonds','Cyan ore deep underground, below layer 18',()=>(got[102]||0)>=2,()=>(got[102]||0)/2],
 ['Gather 2 crystal shards','Glowing violet crystal grows on deep cave walls',()=>(got[111]||0)>=2,()=>(got[111]||0)/2],
 ['Craft the beacon','2 diamonds · 3 gold ingots · 4 glass · 2 crystal shards',()=>crafted[44]||won,()=>Math.min(1,((got[110]||0)>=3?.4:0)+(got[9]>=4?.3:0))],
 ['Light the beacon','Place it on the surface under open sky',()=>won,()=>0]];
// discoveries: side finds that sit beside the beacon objectives; each is worth points the first time
const FINDS=[['Find a village','Follow the house marker on the objective card',()=>stats.village],['Trade with a villager','Villagers pay coins for crops, wool, fish and ore',()=>stats.vtrades],['Open a treasure chest','Village houses, ruined towers and buried vaults hold loot',()=>stats.looted],
 ['Ring a bell','Right click the bell in a village square',()=>stats.bells],['Cook on a campfire','Craft a campfire, right click it holding raw food',()=>stats.cooked],['Harvest honey','Right click a full beehive. A campfire close by calms the bees',()=>stats.honey],
 ['Pick wild berries','Right click a berry bush in the woods',()=>got[162]],['Pull up ripe carrots','Plant a carrot on farmland and wait for the orange tops',()=>stats.carrots],['Grow a tree','Leaves drop saplings. Plant one and wait, or use bone meal',()=>stats.trees],
 ['Dye some wool','Craft wool with a red or yellow flower or a bluebell',()=>crafted[77]||crafted[78]||crafted[79]],['Carve a jack lantern','A pumpkin and a torch',()=>crafted[70]],['Ride a horse','Feed a horse a carrot, apple or wheat, then saddle it',()=>stats.rides],
 ['Sail a boat','5 planks at the workbench. Launch it on water',()=>stats.sailed>2],['Befriend a fox','Offer it berries',()=>stats.foxes],['Climb a ruined tower','Ladders lead to the top. Mind the spawner at its foot',()=>stats.tower],
 ['Break a spawner','The caged flame in towers and vaults breeds creatures',()=>stats.spawners],['Stand in the rain','Weather comes and goes',()=>stats.rained],['Defeat the Dread Warden','Use a summoning idol at night',()=>stats.boss]];
let finds={};
function discover(){if(mode!=='survival')return;FINDS.forEach((f,i)=>{if(finds[i]||!f[2]())return;finds[i]=1;score+=120;snd.goal();banner('DISCOVERY','+120 · '+f[0].toUpperCase(),2.4);saveSoon();});}
const foundN=()=>Object.keys(finds).length;
function goals(){if(mode!=='survival')return;discover();let adv=false;while(goal<GOALS.length&&GOALS[goal][2]()){score+=150+goal*25;goal++;adv=true;}
 if(adv){snd.goal();banner('OBJECTIVE COMPLETE',goal<GOALS.length?'NEXT · '+GOALS[goal][0].toUpperCase():'',2.2);const q=$('quest');q.classList.remove('flash');void q.offsetWidth;q.classList.add('flash');saveSoon();}}

/* ================= HUD ================= */
const GL={heart:{full:glyph('heart','full'),half:glyph('heart','half'),empty:glyph('heart','empty')},food:{full:glyph('food','full'),half:glyph('food','half'),empty:glyph('food','empty')},armor:{full:glyph('armor','full'),empty:glyph('armor','empty')}};
const hc={};const setT=(id,v)=>{if(hc[id]!==v){hc[id]=v;$(id).textContent=v;}};const setH=(id,v)=>{if(hc[id]!==v){hc[id]=v;$(id).innerHTML=v;}};
function row(kind,val,max=20){let s='';for(let i=0;i<10;i++){const v=val-i*2;const st=v>=2?'full':v>=1?'half':'empty';s+=`<img src="${GL[kind][st]||GL[kind].empty}">`;}return s;}
let bannerT=0;function banner(t,s='',dur=2){$('bt').textContent=t;$('bs').textContent=s;$('bs').style.display=s?'':'none';$('banner').classList.add('on');bannerT=dur;}
const feedMap=new Map();function feed(id,n,pre=''){if(state!=='play')return;const f=$('feed');let e=feedMap.get(id);if(e&&e.isConnected&&!pre){e.n+=n;e.querySelector('span').innerHTML=`<b>+${e.n}</b> ${nameOf(id)}`;clearTimeout(e.tm);e.tm=setTimeout(()=>e.remove(),2600);return;}
 e=document.createElement('div');const cv=document.createElement('canvas');cv.width=cv.height=32;cv.getContext('2d').drawImage(icon(id),0,0);const sp=document.createElement('span');e.n=n;sp.innerHTML=(pre?pre+' · ':'')+`<b>+${n}</b> ${nameOf(id)}`;e.append(cv,sp);f.prepend(e);if(!pre)feedMap.set(id,e);e.tm=setTimeout(()=>e.remove(),2600);while(f.children.length>6)f.lastChild.remove();}
function pop(txt,cls){const d=toast($('pops'),'',800,0,false);d.textContent=txt;d.className=cls||'';d.style.left=(50+(Math.random()-.5)*8)+'%';d.style.top=(46+(Math.random()-.5)*6)+'%';}
let bumped=-1,findT=0;function bumpSlot(i){bumped=i;}
let lastName='',nameT=0;
function drawBar(){const el=$('bar');el.innerHTML='';const arr=mode==='creative'?CREATIVE_HOT:hot;for(let i=0;i<9;i++){const s=document.createElement('div');s.className='s'+(i===slot?' on':'')+(i===bumped?' bump':'');const id=arr[i];s.innerHTML=`<i>${i+1}</i>`;
 if(id){const cv=document.createElement('canvas');cv.width=cv.height=32;cv.getContext('2d').drawImage(icon(id),0,0);s.appendChild(cv);if(mode==='survival'&&inv[id]>1){const b=document.createElement('b');b.textContent=inv[id];s.appendChild(b);}}el.appendChild(s);}bumped=-1;
 const nm=sel()?nameOf(sel()):'';if(nm!==lastName){lastName=nm;nameT=nm?1.8:0;$('iname').textContent=nm;}updateHeld();}
function hud(dt){if($('hud').hidden)return;if(barDirty){barDirty=false;drawBar();}
 if(nameT>0){nameT-=dt;$('iname').classList.toggle('on',nameT>0);}
 setT('clock',timeMode?mmss(timeLeft):'∞');$('clock').className=timeMode&&timeLeft<30?'low':'';const hr=(dayT*24+6)%24,hh=Math.floor(hr),mm=Math.floor((hr-hh)*60/10)*10;
 setT('daylbl',`DAY ${nights+1} · ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}${lightInfo.night>.5?' · NIGHT':''}${weather.wet>.5?(isCold()?' · SNOW':weather.kind===2?' · STORM':' · RAIN'):''}`);const ds=$('dsun');ds.style.left=(dayT*100)+'%';ds.className=lightInfo.night>.5?'moon':'';
 setT('sc',score.toLocaleString());setT('bio',BIO[Wd.column(Math.floor(P.x),Math.floor(P.z)).bio]+(P.y<SEA-6&&(lightAt(P.x,P.y+1.6,P.z)>>4)<8?' · CAVES':''));
 if(mode==='survival'){setH('hearts',row('heart',Math.max(0,P.hp)));setH('food',row('food',Math.max(0,P.food)));const ar=Math.round(armor()*20);setH('armor',ar?row('armor',ar):'');$('hearts').classList.toggle('low',P.hp<=6&&!dead);}
 else{setH('hearts','');setH('food','');setH('armor','');}
 // objective
 if(mode==='survival'){const g=GOALS[goal];setT('qn',Math.min(goal+1,GOALS.length)+'/'+GOALS.length);setT('qt',g?g[0]:'Cubeholm is yours');setT('qh',g?g[1]:'Keep exploring, building and scoring');$('qb').style.width=(g?Math.min(1,g[3]())*100:100)+'%';
  setH('lives',`LIVES <b>${'♥'.repeat(Math.max(0,lives))}</b> · ${D().n}`);
  if((findT-=dt)<=0){findT=.4;const nx=FINDS.findIndex((f,i)=>!finds[i]);let t=`DISCOVERIES <b>${foundN()}/${FINDS.length}</b>`+(nx>=0?` · ${FINDS[nx][0].toUpperCase()}<small>${FINDS[nx][1]}</small>`:' · ALL FOUND');
   const V=Wd.nearestStruct('village',P.x,P.z,2);if(V){const dx=V.x-P.x,dz=V.z-P.z,d=Math.hypot(dx,dz),o=((Math.round((Math.atan2(dx,dz)-P.yaw-Math.PI)/(Math.PI/4))%8)+8)%8;t+=`<em>⌂ VILLAGE <b>${d<24?'HERE':Math.round(d)+' BLOCKS '+'↑↖←↙↓↘→↗'[o]}</b></em>`;}setH('finds',t);}}
 else{setH('finds','');setT('qn','');setT('qt','Creative');setT('qh','Every block is unlimited. F to fly. Build something great.');$('qb').style.width='100%';setH('lives','');}
 // tip under crosshair
 const m=dead?null:aimMob();let tip='';$('cross').className=m?'mob':'';
 {const bs=mobs.list.find(q=>q.K.boss&&!q.dead),bo=$('boss');if(bo.hidden!==!bs)bo.hidden=!bs;if(bs)$('bossb').style.width=Math.max(0,bs.hp/bs.maxHp*100)+'%';}
 const G='<i style="color:#7ad04a">';
 if(m)tip=m.K.vehicle?`BOAT · ${G}RMB BOARD · LMB PICK UP</i>`:m.K.villager?`${(m.job||'villager').toUpperCase()} · ${G}RMB TRADE</i>`:m.kind==='horse'&&m.tame?`HORSE · ${G}${m.saddle?'RMB RIDE':'NEEDS A SADDLE'}</i>`:`${m.K.boss?'DREAD WARDEN':m.kind.toUpperCase()} · ${Math.max(0,Math.ceil(m.hp))} HP`;else if(P.ride)tip=`${G}SHIFT TO GET OFF</i>`;else{const h=dead?null:raycast(eye(),look(),5.5);if(h){const bd=B[h.id];tip=bd.n+(mode==='survival'&&bd.need>tier()?` · <i>NEEDS ${pickName(bd.need)}</i>`:'')+(bd.station?' · <i style="color:#7ad04a">RMB CRAFT</i>':'')+(bd.door||bd.gate?` · ${G}RMB ${SOL[h.id]?'OPEN':'CLOSE'}</i>`:bd.bell?` · ${G}RMB RING</i>`:bd.chest?` · ${G}RMB OPEN</i>`:bd.bed?` · ${G}RMB SLEEP</i>`:bd.bush===2?` · ${G}RMB PICK</i>`:bd.hive===2?` · ${G}RMB HARVEST</i>`:bd.fire?` · ${G}RMB COOK RAW FOOD</i>`:bd.ladder?` · ${G}W TO CLIMB</i>`:'');}}
 setH('tip',tip);{const h=!m&&!dead&&tip?raycast(eye(),look(),5.5):null;hl.visible=!!h;if(h)hl.position.set(h.x+.5,h.y+.5,h.z+.5);}
 const ring=$('ring');if(mine.key&&mine.need>.15){const f=Math.min(1,mine.t/mine.need);ring.style.opacity=1;ring.style.background=`conic-gradient(${mine.ok?'#7ad04a':'#ff5a3a'} ${f*360}deg, rgba(255,255,255,.18) 0)`;}else ring.style.opacity=0;
 if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('banner').classList.remove('on');}
 $('hurtov').style.opacity=Math.min(1,hurtT*1.6);$('lowov').style.opacity=mode==='survival'&&P.hp<=6&&!dead?.5+.3*Math.sin(clock*6):0;$('waterov').style.opacity=headInWater()?1:0;}
const headInWater=()=>LIQ[get(Math.floor(P.x),Math.floor(P.y+1.62),Math.floor(P.z))]===1;

/* ================= viewmodel ================= */
const held=new THREE.Group();cam.add(held);const vmCache={};const vmMats=[];
const vm=(m)=>{m.depthTest=false;m.depthWrite=false;m.fog=false;m.transparent=true;m.userData.base=m.color.clone();vmMats.push(m);return m;};
const armMesh=new THREE.Group();{const skin=vm(new THREE.MeshLambertMaterial({color:0xd8a07a})),sleeve=vm(new THREE.MeshLambertMaterial({color:0x8a5a32}));const a=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.34),skin);a.position.z=-.02;const s=new THREE.Mesh(new THREE.BoxGeometry(.118,.118,.16),sleeve);s.position.z=.17;a.renderOrder=s.renderOrder=998;armMesh.add(a,s);armMesh.position.set(.34,-.3,-.42);armMesh.rotation.set(.35,-.28,.12);}
held.add(armMesh);
function viewModel(id){if(vmCache[id])return vmCache[id];const g=new THREE.Group();
 if(!flat(id)){const o=new THREE.Mesh(blockCube(id,.2),vm(new THREE.MeshLambertMaterial({map:AT.map,alphaTest:.5,emissiveMap:B[id].glow?AT.em:null,emissive:B[id].glow?0xffffff:0,emissiveIntensity:B[id].glow?1.5:0})));o.renderOrder=999;o.rotation.set(.2,.75,0);g.add(o);g.position.set(.3,-.24,-.5);}
 else{const o=new THREE.Mesh(extruded(id),vm(new THREE.MeshLambertMaterial({vertexColors:true})));o.renderOrder=999;o.scale.setScalar(.38);o.rotation.set(0,-1.5,.15);g.add(o);g.position.set(.36,-.18,-.52);
  if(id===21){o.scale.setScalar(.36);g.position.set(.34,-.2,-.5);}}
 vmCache[id]=g;return g;}
let heldId=-1;
function updateHeld(){let id=sel()||0;if(!id&&mode==='survival'){const s=Object.keys(inv).map(Number).filter(k=>inv[k]>0&&ITEMS[k]?.sword).sort((a,b)=>ITEMS[b].sword-ITEMS[a].sword)[0];const p=Object.keys(inv).map(Number).filter(k=>inv[k]>0&&ITEMS[k]?.pick).sort((a,b)=>ITEMS[b].pick-ITEMS[a].pick)[0];id=(aimMob()&&s)?s:(p||s||0);}
 if(id===heldId)return;heldId=id;for(const c of held.children.slice())if(c!==armMesh)held.remove(c);if(id)held.add(viewModel(id));armMesh.visible=!id||id<100;equipT=.25;}
let ph=0,bobT=0,equipT=0;
function animHeld(dt){const active=mouse.l||swing>0;if(swing>0)swing-=dt;if(active)ph+=dt*13;else ph=0;const sp=Math.hypot(P.vx,P.vz);bobT+=dt*sp*1.7;if(equipT>0)equipT-=dt;if(placeAnim>0)placeAnim-=dt;if(eatT>0)eatT-=dt;
 held.visible=(state==='play'||state==='paused')&&!dead;const s=Math.abs(Math.sin(ph));const k=Math.min(1,sp/4)*(P.on?1:.3);
 held.rotation.set(-s*.85+(eatT>0?.6+Math.sin(eatT*30)*.1:0),s*.35,-s*.2);held.position.set(Math.sin(bobT)*.018*k-s*.05+(eatT>0?-.18:0),Math.abs(Math.cos(bobT))*.022*k-(equipT>0?equipT*.8:0)-(placeAnim>0?placeAnim*.4:0)+(eatT>0?.08:0),-(placeAnim>0?placeAnim*.3:0));
 const lt=lightAt(P.x,P.y+1.6,P.z);const l=Math.max(LC[lt>>4]*(.35+.65*lightInfo.day),LC[lt&15]*1.1,heldId===21?1:.14);for(const m of vmMats)m.color.copy(m.userData.base).multiplyScalar(l);}

/* ================= session flow ================= */
function setSeg(id,val,cb){const el=$(id);const set=v=>{el.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===String(v)));cb(v);};el.querySelectorAll('button').forEach(b=>b.onclick=()=>{snd.init();set(b.dataset.v);});set(val);}
const prefs={},savePrefs=stored('voxel_prefs',prefs);
setSeg('o-mode',prefs.mode||'survival',v=>{mode=v;prefs.mode=v;savePrefs();$('dsc').textContent=mode==='creative'?'Creative: unlimited blocks, flight, no creatures at night. Score by building.':DIFF[diff].d;});
setSeg('o-diff',prefs.diff??1,v=>{diff=+v;prefs.diff=diff;savePrefs();$('dsc').textContent=mode==='creative'?'Creative: unlimited blocks, flight, no creatures at night. Score by building.':DIFF[diff].d;});
setSeg('o-len',prefs.len??1200,v=>{timeMode=+v;prefs.len=timeMode;savePrefs();});
setSeg('o-sens',prefs.sens??1,v=>{sens=+v;prefs.sens=sens;savePrefs();});setSeg('o-fov',prefs.fov??78,v=>{fovBase=+v;prefs.fov=fovBase;savePrefs();});
setSeg('o-vol',prefs.vol??.8,v=>{snd.setVol(+v);prefs.vol=+v;savePrefs();});setSeg('o-mus',prefs.mus??.5,v=>{snd.setMusic(+v);prefs.mus=+v;savePrefs();});
const SKEY='voxel_world2';let saveT=0;const saveSoon=()=>{if(saveT<=0)saveT=4;};
function save(){if(state==='menu'||result==='lose')return;try{localStorage.setItem(SKEY,JSON.stringify({v:2,seed:Wd.getSeed(),edits:[...Wd.edits.entries()],mode,diff,inv,hot,slot,score,dayT,nights,goal,crafted,got,lives,stats,pets:mobs.list.filter(m=>m.tame&&m.kind==='wolf').length,chests,looted,finds,gen:Wd.hasStructs()?3:0,weather:{kind:weather.kind,t:weather.t},steeds:mobs.list.filter(m=>m.kind==='horse'&&m.tame&&Math.hypot(m.pos.x-P.x,m.pos.z-P.z)<48).slice(0,3).map(m=>m.saddle?1:0),boats:mobs.list.filter(m=>m.K.vehicle&&Math.hypot(m.pos.x-P.x,m.pos.z-P.z)<48).length,spawn:spawnPt,P:{x:P.x,y:P.y,z:P.z,hp:P.hp,food:P.food,yaw:P.yaw},timeLeft,timeMode,clock}));}catch(e){}}
function load(){try{const s=JSON.parse(localStorage.getItem(SKEY));return s&&s.v===2?s:null;}catch(e){return null;}}
// v1 saves ('voxel_world', before the rebuild): the generator, chunk layout and edit keys all changed, so seed and edits can't carry over (a fresh world starts at morning);
// score, nights and inventory do (block ids 1-22 and items 100-103 kept their meaning, tools were renumbered). The v1 key is left as-is.
const V1KEY='voxel_world',V1IDS={110:120,111:121,112:122,113:123,120:132};let migrated=false;
function migrateV1(){try{if(localStorage.getItem(SKEY)||localStorage.getItem(V1KEY+'_moved'))return;const o=JSON.parse(localStorage.getItem(V1KEY));if(!o||typeof o!=='object')return;
 const mapId=k=>V1IDS[k]||(k>=1&&k<=22||k>=100&&k<=103?k:0),inv1={},cr={},h=Array(9).fill(0);
 for(const k in o.inv||{}){const id=mapId(+k),n=Math.floor(+o.inv[k]);if(id&&n>0)inv1[id]=(inv1[id]||0)+n;}for(const k in o.crafted||{}){const id=mapId(+k);if(id)cr[id]=1;}
 for(const id of Object.keys(inv1).map(Number))if(hotable(id)){const e=h.indexOf(0);if(e>=0)h[e]=id;}
 const m=o.mode==='creative'?'creative':'survival';
 localStorage.setItem(SKEY,JSON.stringify({v:2,from:1,seed:(Math.random()*1e9)|0,gen:3,edits:[],mode:m,diff,inv:inv1,hot:h,slot:0,score:Math.max(0,+o.score||0),dayT:.05,nights:Math.max(0,o.nights|0),goal:0,crafted:cr,got:{},lives:DIFF[diff].lives,stats:{mined:0,ores:0,kills:0,placed:0,crafted:0,deaths:0},spawn:null,P:null,timeLeft:0,timeMode,clock:0}));
 localStorage.setItem(V1KEY+'_moved','1');migrated=Object.keys(inv1).length;$('mig').textContent=migrated?'OLD WORLD FOUND · ITEMS CARRIED OVER':'OLD WORLD FOUND · SCORE CARRIED OVER';$('mig').hidden=false;}catch(e){}}
function resetWorld(seed,structs=true){P.ride=null;Object.assign(weather,{kind:0,t:190+Math.random()*120,wet:0,flashT:0});Wd.clearAll(scene);mobs.clear();for(const d of drops)scene.remove(d.mesh);drops.length=0;primed.splice(0).forEach(p=>scene.remove(p.m));Wd.init(seed);Wd.setStructs(structs);Wd.setEdits(new Map());beam.visible=false;}
function newWorld(seed){resetWorld(typeof seed==='number'?seed:(Math.random()*1e9)|0);inv={};hot=Array(9).fill(0);slot=0;goal=0;crafted={};got={};score=0;dayT=.04;nights=0;wasNight=false;lives=D().lives;stats={mined:0,ores:0,kills:0,placed:0,crafted:0,deaths:0};chests={};looted={};finds={};clock=0;won=false;result=null;
 spawnPt=spawnPoint();placePlayer(spawnPt);P.hp=20;P.food=20;P.air=10;P.fly=false;P.yaw=Math.random()*6.28;P.pitch=-.12;timeLeft=timeMode;start(true);}
function contWorld(){const s=load();if(!s){newWorld();return;}resetWorld(s.seed,(s.gen||0)>=3);Wd.setEdits(new Map(s.edits||[]));mode=s.mode;diff=s.diff??1;inv=s.inv||{};hot=s.hot||Array(9).fill(0);slot=s.slot||0;score=s.score||0;dayT=s.dayT??.05;nights=s.nights||0;goal=s.goal||0;crafted=s.crafted||{};got=s.got||{};lives=s.lives??3;stats=s.stats||stats;chests=s.chests||{};looted=s.looted||{};finds=s.finds||{};if(s.weather)Object.assign(weather,{kind:s.weather.kind|0,t:+s.weather.t||200});if(s.boats>0)inv[170]=(inv[170]||0)+Math.min(4,s.boats);spawnPt=s.spawn||spawnPoint();const q=s.P||spawnPt;
 timeMode=s.timeMode??timeMode;timeLeft=s.timeLeft>5?s.timeLeft:timeMode;clock=s.clock||0;won=false;result=null;placePlayer(q);P.y=q.y+.1;P.hp=q.hp||20;P.food=q.food??20;P.yaw=q.yaw||0;P.pitch=0;wasNight=Math.sin(dayT*Math.PI*2)<-.05;start(true);
 for(let i=0;i<Math.min(4,s.pets||0);i++)mobs.spawn('wolf',P.x+1-i*.6,P.y+.3,P.z+1,{tame:true});
 (s.steeds||[]).slice(0,3).forEach((sd,i)=>{const h=mobs.spawn('horse',P.x-1.5-i,P.y+.3,P.z+1.5);h.tame=true;h.saddle=!!sd;});}
function start(fresh){snd.init();snd.playing=true;state='play';$('mig').hidden=true;document.body.classList.remove('over','paused');dead=false;$('dead').hidden=true;['menu','over','pause'].forEach(i=>$(i).hidden=true);$('keys').style.display='';$('hud').hidden=false;document.body.classList.add('playing');barDirty=true;heldId=-1;
 for(const k in hc)delete hc[k];if(fresh){Wd.stream(P.x,P.z,2,mats,scene,1e9);banner(mode==='creative'?'CREATIVE':'DAY '+(nights+1),mode==='creative'?'BUILD ANYTHING':BIO[Wd.column(Math.floor(P.x),Math.floor(P.z)).bio]+' · '+D().n,2.4);}
 if(!usingPad)I.lock();}
let pausedAt=0;function pause(on){if(on){if(state!=='play')return;state='paused';pausedAt=performance.now();I.unlock();$('pause').hidden=false;document.body.classList.remove('playing');document.body.classList.add('paused');save();}else{state='play';$('pause').hidden=true;document.body.classList.add('playing');document.body.classList.remove('paused');if(!usingPad)I.lock();}}
function toMenu(){save();state='menu';document.body.classList.remove('over','paused');$('hud').hidden=true;['over','pause'].forEach(i=>$(i).hidden=true);$('menu').hidden=false;$('keys').style.display='';document.body.classList.remove('playing');craftOpen=false;$('craft').hidden=true;snd.playing=false;$('cont').style.display=load()?'':'none';showBest();I.unlock();}
function win(){if(won)return;won=true;goals();score+=2000+(timeMode?Math.round(timeLeft*2):500);snd.win();banner('BEACON LIT','CUBEHOLM IS YOURS',3);setTimeout(()=>{if(state==='play')endSession('win');},2600);}
let lastAward=null;
function endSession(kind){if(state==='over')return;result=kind;state='over';mouse.l=false;I.unlock();$('hud').hidden=true;$('craft').hidden=true;craftOpen=false;document.body.classList.remove('playing');document.body.classList.add('over');snd.playing=false;orbitA=P.yaw;
 const tok=award(kind==='win');$('over').hidden=false;$('oeye').textContent=kind==='win'?'SURVIVAL COMPLETE':kind==='lose'?'OUT OF LIVES':'SESSION OVER · CLOCK ENDED';
 const r=$('ores');r.textContent=kind==='win'?'BEACON LIT':kind==='lose'?'FALLEN':'TIME UP';r.className='res '+(kind==='win'?'win':kind==='lose'?'lose':'');
 $('ofs').textContent=score.toLocaleString()+' PTS · '+(mode==='creative'?'CREATIVE':D().n)+(mode==='survival'?' · OBJECTIVE '+Math.min(goal,GOALS.length)+'/'+GOALS.length+' · DISCOVERIES '+foundN()+'/'+FINDS.length:'');
 const st=[[stats.mined,'BLOCKS MINED'],[stats.ores,'ORES'],[stats.kills,'CREATURES'],[nights,'NIGHTS SURVIVED'],[stats.crafted,'ITEMS CRAFTED'],[mmss(clock),'TIME PLAYED']];$('ostats').innerHTML=st.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('');
 $('otok').textContent='+'+tok+' ARCADE TOKENS · BEST '+best().toLocaleString();$('keep').style.display=kind==='lose'?'none':'';lastAward={pts:score,kind,goal,mode,diff:D().n};if(kind==='lose'){try{localStorage.removeItem(SKEY);}catch(e){}}else save();}
function award(won){const tok=5+Math.min(60,score/20|0);addRound(tok,won);saveBest('voxel3d',score);return tok;}
function best(){return bestScore('voxel3d');}
function showBest(){const b=best();$('best').textContent=b?'BEST · '+b.toLocaleString():'';}
$('go').onclick=()=>newWorld(window.__seed);$('cont').onclick=()=>contWorld();$('again').onclick=()=>newWorld(window.__seed);$('omenu').onclick=toMenu;$('resume').onclick=()=>pause(false);$('quit').onclick=toMenu;
$('keep').onclick=()=>{timeMode=0;timeLeft=0;$('over').hidden=true;start(false);};
postButton($('post'),'voxel3d',()=>{const a=lastAward||{};
 return[a.pts||0,`Game: Cubeholm\nPoints: ${a.pts||0}\nResult: ${a.kind||''}\nObjectives: ${a.goal||0}/${GOALS.length}\nDiscoveries: ${foundN()}/${FINDS.length}\nMode: ${a.mode||''} · ${a.diff||''}`];});

/* ================= simulation step ================= */
function step(dt){if(state!=='play')return;clock+=dt;
 if(timeMode&&!won){timeLeft-=dt;if(timeLeft<=0){timeLeft=0;endSession('time');return;}if(timeLeft<=30&&Math.floor(timeLeft)!==Math.floor(timeLeft+dt)&&Math.floor(timeLeft)%10===0)banner(Math.floor(timeLeft)+' SECONDS','',1.2);}
 pad(dt);
 // day/night: 5-minute day, 2.5-minute night
 const nightNow=Math.sin(dayT*Math.PI*2)<-.05;dayT=(dayT+dt/(nightNow?300:600))%1;const night=Math.sin(dayT*Math.PI*2)<-.05;
 {const el=Math.sin(dayT*Math.PI*2);lightInfo.day=THREE.MathUtils.smoothstep(el,-.1,.22);lightInfo.night=1-THREE.MathUtils.smoothstep(el,-.22,.02);}
 if(night&&!wasNight){banner('NIGHT FALLS','CREATURES ARE HUNTING',2.4);snd.night();}if(!night&&wasNight){nights++;score+=100;banner('DAY '+(nights+1),'YOU SURVIVED THE NIGHT · +100',2.4);}wasNight=night;
 if(dead){deadT-=dt;if(deadT<=0)respawn();mobs.step(dt,P);return;}
 if(hurtT>0)hurtT-=dt;if(invulnT>0)invulnT-=dt;tilt*=Math.exp(-dt*6);
 // movement
 const k=keys,sprint=k.ShiftLeft||k.ShiftRight||padMove.sprint;const f=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)+padMove.f,s=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+padMove.s;const jump=k.Space||padMove.jump;
 const feetId=get(Math.floor(P.x),Math.floor(P.y+.2),Math.floor(P.z)),headId=get(Math.floor(P.x),Math.floor(P.y+1.5),Math.floor(P.z));const wasW=P.inWater;P.inWater=!!(LIQ[feetId]||LIQ[headId]);const lava=feetId===20||headId===20;if(P.inWater&&!wasW&&P.vy<-6)snd.splash();
 if(P.ride)ride(dt,f,s,jump);else{
 const sp=P.fly?11:P.inWater?2.6:sprint&&f>0&&(P.food>4||mode==='creative')?5.9:4.3;const sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);let wx=-sy*f+cy*s,wz=-cy*f-sy*s;const wl=Math.hypot(wx,wz);if(wl>1){wx/=wl;wz/=wl;}wx*=sp;wz*=sp;
 const acc=P.on||P.fly||P.inWater?14:3.5;P.vx+=(wx-P.vx)*Math.min(1,acc*dt);P.vz+=(wz-P.vz)*Math.min(1,acc*dt);
 if(P.fly){P.vy=(jump?8:0)-(k.ShiftLeft?8:0);}else if(P.inWater){P.vy=Math.max(-3,P.vy-9*dt);if(jump)P.vy=Math.min(3.4,P.vy+22*dt);}else if(B[feetId]?.ladder||B[get(Math.floor(P.x),Math.floor(P.y+1),Math.floor(P.z))]?.ladder){P.vy=(f>0||jump)?3.3:(k.ShiftLeft||k.ShiftRight)?0:-2.2;}else{P.vy-=27*dt;if(jump&&P.on){P.vy=8.4;}}P.vy=Math.max(P.vy,-42);
 const pvy=P.vy;for(const ax of['x','z','y']){const v=P['v'+ax]*dt;if(!v)continue;const o=P[ax];P[ax]+=v;if(collides(P.x,P.y,P.z)){P[ax]=o;if(ax==='y'){if(P.vy<0&&B[get(Math.floor(P.x),Math.floor(Math.max(o+v,o-.9)),Math.floor(P.z))]?.bounce&&!(k.ShiftLeft||k.ShiftRight)){P.vy=Math.min(17,Math.max(11.5,-pvy*.85));P.on=false;snd.jump?snd.jump():snd.place('cloth');stats.bounces=(stats.bounces||0)+1;continue;}if(P.vy<0){let lo=o+v,hi=o;for(let i=0;i<5;i++){const md=(lo+hi)/2;if(collides(P.x,md,P.z))lo=md;else hi=md;}P.y=hi;if(!P.on&&pvy<-8)snd.step(B[get(Math.floor(P.x),Math.floor(P.y-.5),Math.floor(P.z))]?.mat);P.on=true;if(!P.inWater&&pvy<-15.5&&mode==='survival')hurtPlayer(Math.floor((-pvy-13.5)/2.1),null,'fall');}P.vy=0;}else{P['v'+ax]=0;
    if(P.on&&!P.fly){const up=P.y+1.05;if(!collides(ax==='x'?o+v:P.x,up,ax==='z'?o+v:P.z)&&!collides(P.x,up,P.z)){P.y=up;P[ax]=o+v;}}}}else if(ax==='y')P.on=false;}
 if(P.on&&!P.fly){P.stepD+=Math.hypot(P.vx,P.vz)*dt;if(P.stepD>2.3){P.stepD=0;const b=get(Math.floor(P.x),Math.floor(P.y-.5),Math.floor(P.z));if(b)snd.step(B[b].mat);}}}
 if(P.y<-12)hurtPlayer(99,null,'void');
 if(mode==='survival'){
  if(lava&&Math.random()<dt*3)hurtPlayer(3,null,'lava');if(B[feetId]?.fire&&!P.ride&&Math.random()<dt*2.5)hurtPlayer(1,null,'fire');
  if(P.inWater&&LIQ[headId]===1&&headId===5){P.air-=dt*.8;if(P.air<=0){P.air=0;if(Math.random()<dt*1.2)hurtPlayer(2,null,'drown');}}else P.air=Math.min(10,P.air+dt*4);
  P.food=Math.max(0,P.food-dt*(.016+(sprint&&Math.hypot(P.vx,P.vz)>5?.05:0)+(mouse.l?.004:0))*D().hunger);
  if(P.food>=14&&P.hp<20&&clock-P.lastHurt>3){P.hp=Math.min(20,P.hp+dt*.55);P.food=Math.max(0,P.food-dt*.08);}if(P.food<=0&&P.hp>(diff===2?0:1)){P.hp-=dt*.22;if(P.hp<=0)die('hunger');}}
 stepMining(dt);stepFish(dt);if((cropT-=dt)<=0){cropT=2;growCrops();}
 mobs.step(dt,P);rideSync();spawning(dt);stepWeather(dt);stepDrops(dt);stepPrimed(dt);
 if(popT>0){popT-=dt;if(popT<=0)popChain=0;}if(popA>0){popA-=dt;}
 if((goalT-=dt)<=0){goalT=.3;goals();}
 if(saveT>0&&(saveT-=dt)<=0)save();}
let goalT=0,orbitA=0;

/* ================= camera + lighting + render ================= */
const tmpV=new THREE.Vector3();let menuA=0,envT=0;
function lighting(){const center=state==='menu'?tmpV.set(P.x,P.y,P.z):tmpV.set(P.x,P.y+1,P.z);lightInfo=applyLighting({dayT,sun,hemi,fog:scene.fog,R,center,shadowSize:SH,sunDir});
 const w=weather.wet;if(w>.01){const g=.5*lightInfo.day+.05;_c.setRGB(g*.8,g*.86,g*.95);sun.intensity*=1-.65*w;hemi.intensity*=1-.25*w;scene.fog.color.lerp(_c,.7*w);skyU.uZen.value.lerp(_c,.78*w);skyU.uHor.value.lerp(_c,.7*w);skyU.uSunC.value.multiplyScalar(1-.85*w);skyU.uGlow.value.multiplyScalar(1-.7*w);clouds.userData.cu.uTint.value.multiplyScalar(1-.45*w);U.uSkyCol.value.lerp(_c,.6*w);}
 if(weather.flashT>0){hemi.intensity+=weather.flashT*16;scene.fog.color.offsetHSL(0,0,weather.flashT*.6);}
 const under=headInWater();if(under){scene.fog.near=1;scene.fog.far=22;scene.fog.color.setRGB(.03,.13*lightInfo.day+.02,.28*lightInfo.day+.05);}else{scene.fog.near=RD*CS*.45*(1-.5*w);scene.fog.far=(RD*CS-8)*(1-.22*w);}
 R.setClearColor(scene.fog.color);
 heldLight.position.copy(cam.position).add(look().multiplyScalar(.6));heldLight.intensity=heldId===21&&state==='play'&&!dead?2.2*(1+.1*Math.sin(clock*17)):0;
 U.uTorch.value=2.4*(1+.05*Math.sin(clock*13)+.03*Math.sin(clock*29));
 snd.amb=state==='play'&&(lightAt(P.x,P.y+1.6,P.z)>>4)>10?1:0;snd.nightAmt=lightInfo.night;snd.rain=state==='play'&&!isCold()?w:0;}
function render(dt){const now=performance.now()/1000;U.uTime.value=now%1000;
 if(state==='menu'){menuA+=dt*.015;const r=18,cx=spawnPt.x+Math.cos(menuA)*r,cz=spawnPt.z+Math.sin(menuA)*r;const cy=Math.max(spawnPt.y+16,Wd.topY(Math.floor(cx),Math.floor(cz))+8);cam.position.set(cx,cy,cz);cam.lookAt(cx-Math.sin(menuA)*60,cy-16,cz+Math.cos(menuA)*60);cam.fov=64;}
 else if(state==='over'){orbitA+=dt*.05;const r=20,cx=P.x+Math.sin(orbitA)*r,cz=P.z+Math.cos(orbitA)*r;cam.position.set(cx,Math.max(P.y+12,Wd.topY(Math.floor(cx),Math.floor(cz))+9),cz);cam.lookAt(P.x,P.y+1,P.z);cam.fov=62;}
 else{cam.position.set(P.x,P.y+1.62,P.z);const bob=P.on&&!P.fly?Math.sin(bobT*2)*.035*Math.min(1,Math.hypot(P.vx,P.vz)/4):0;cam.position.y+=Math.abs(bob);cam.rotation.set(P.pitch,P.yaw,tilt,'YXZ');
  if(shakeT>0){shakeT=Math.max(0,shakeT-dt);const a=shakeT*shakeT*.9;cam.position.x+=(Math.random()-.5)*a;cam.position.y+=(Math.random()-.5)*a;cam.position.z+=(Math.random()-.5)*a;}
  const tf=fovBase+(Math.hypot(P.vx,P.vz)>5.2?7:0);cam.fov+=(tf-cam.fov)*Math.min(1,dt*8);}
 cam.updateProjectionMatrix();sky.position.copy(cam.position);placeClouds(cam.position.x,cam.position.z,now);lighting();
 if(popA>0){popMesh.visible=true;popMesh.scale.setScalar(1+popA*.6);popMesh.material.opacity=popA*2;}else popMesh.visible=false;
 if(beam.visible){beam.material.opacity=.45+.15*Math.sin(now*4);beam.rotation.y+=dt;}
 snd.listener(P.x,P.y+1.6,P.z,P.yaw);fx.render();}
function loop(now){const dt=clamp((now-last)/1000,0,.05);last=now;step(dt);stepParts(dt);
 const rem=Wd.stream(state==='menu'?spawnPt.x:P.x,state==='menu'?spawnPt.z:P.z,state==='menu'?RD:RD,mats,scene,state==='play'?5:12);
 animHeld(dt);flies(dt);rainFx(dt);render(dt);hud(dt);requestAnimationFrame(loop);}
let last=performance.now();

/* ================= fireflies: on warm nights, soft lights drift over the grass around you ================= */
const FN=90,ffPos=new Float32Array(FN*3),ffSeed=new Float32Array(FN*4);const ffGeo=new THREE.BufferGeometry();ffGeo.setAttribute('position',new THREE.BufferAttribute(ffPos,3));
const ffTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,220,1)');g.addColorStop(.25,'rgba(220,255,120,.8)');g.addColorStop(1,'rgba(160,255,60,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c);})();
const ffMat=new THREE.PointsMaterial({map:ffTex,size:.32,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,color:0xd8ff8a});const ffPts=new THREE.Points(ffGeo,ffMat);ffPts.frustumCulled=false;scene.add(ffPts);
let ffT=0;function flies(dt){ffT+=dt;const T=Wd.column(Math.floor(P.x),Math.floor(P.z));const warm=T.bio!==5&&T.bio!==6&&T.bio!==3;const sky=(lightAt(P.x,P.y+1.6,P.z)>>4)/15;
 const want=state==='menu'?0:warm?lightInfo.night*sky:0;ffMat.opacity+=(want*.95-ffMat.opacity)*Math.min(1,dt*1.5);ffPts.visible=ffMat.opacity>.02;if(!ffPts.visible)return;
 for(let i=0;i<FN;i++){const k=i*4;if(!ffSeed[k+3]||Math.hypot(ffSeed[k]-P.x,ffSeed[k+2]-P.z)>16){const a=Math.random()*6.283,r=2+Math.random()*13;ffSeed[k]=P.x+Math.cos(a)*r;ffSeed[k+2]=P.z+Math.sin(a)*r;ffSeed[k+1]=Wd.topY(Math.floor(ffSeed[k]),Math.floor(ffSeed[k+2]))+1.2+Math.random()*2;ffSeed[k+3]=1+Math.random()*6;}
  const ph=ffSeed[k+3]*7+ffT*(.4+ffSeed[k+3]*.08);ffPos[i*3]=ffSeed[k]+Math.sin(ph*1.3)*.9;ffPos[i*3+1]=ffSeed[k+1]+Math.sin(ph*.9)*.5;ffPos[i*3+2]=ffSeed[k+2]+Math.cos(ph*1.1)*.9;}
 ffGeo.attributes.position.needsUpdate=true;ffMat.size=.22+.12*(.5+.5*Math.sin(ffT*2.3));}

/* ================= boot ================= */
applyQuality(gfxQ);bindQualityKey(()=>gfxQ,q=>applyQuality(q));
Wd.init(20241);spawnPt=spawnPoint();P.x=spawnPt.x;P.y=spawnPt.y;P.z=spawnPt.z;dayT=.43;
migrateV1();$('cont').style.display=load()?'':'none';showBest();toMenu();requestAnimationFrame(loop);

// test hooks (kept from the original cabinet, extended)
window.VOXEL={step,stream:(n=4)=>Wd.stream(state==='menu'?spawnPt.x:P.x,state==='menu'?spawnPt.z:P.z,state==='menu'?Math.min(RD,5):RD,mats,scene,1e9,n),P,get,set:(x,y,z,id)=>setBlock(x,y,z,id),raycast,eye,look,terrain:(x,z)=>Wd.column(x,z),get state(){return state;},newWorld,contWorld,
 interact,wares,trade,sleep,get inv(){return inv;},get hot(){return hot;},get score(){return score;},set score(v){score=v;},get mobs(){return mobs.list;},mobsSys:mobs,makeMob,keys,attack,place,get chunks(){return Wd.chunks;},set dayT(v){dayT=v;},get dayT(){return dayT;},lighting,
 setMode:m=>{mode=m;barDirty=true;},set mode(m){mode=m;},get mode(){return mode;},set diff(v){diff=v;},set timeLeft(v){timeLeft=v;},get timeLeft(){return timeLeft;},set timeMode(v){timeMode=v;},get timeMode(){return timeMode;},
 mineAt:()=>{mouse.l=true;},stopMine:()=>{mouse.l=false;mine.key=null;},render:()=>render(1/60),R,sun,fxq:()=>gfxQ,applyQuality,
 renderFrom:()=>{render(1/60);hud(1/60);animHeld(0);},ignite,explode,debris,primed,stepPrimed,stepDebris:stepParts,WU:U,clouds,craft:r=>craft(r,{1:true,2:true}),RECIPES,openCraft,closeCraft,tier,get goal(){return goal;},set goal(v){goal=v;},goals,GOALS,give,
 TL:[heldLight],held,updateHeld,set slot(v){slot=v;barDirty=true;},get slot(){return slot;},get lives(){return lives;},set lives(v){lives=v;},hurtPlayer,endSession,win,get result(){return result;},get nights(){return nights;},drops,stepDrops,hud,toMenu,pause,
 get stats(){return stats;},get got(){return got;},get crafted(){return crafted;},spawning,setBlock,column:Wd.column,topY:Wd.topY,lightAt,cam,scene,get spawn(){return spawnPt;},snd,
 fish,fishing,get chests(){return chests;},fishBite:()=>fish.bite>0,growCrops,
 weather,setWeather,strike,stepWeather,toggle,useBlock,mount,dismount,get ride(){return P.ride;},FINDS,get finds(){return finds;},discover,lootFor,get looted(){return looted;},near,scanNear,settle,growTree,summonBoss,useIdol,launchBoat,Wd,B,ITEMS,save,rainFx,
 noBanner:()=>{bannerT=0;$('banner').classList.remove('on');},banner,
 tick:(n=1,dt=1/30)=>{for(let i=0;i<n;i++){step(dt);stepParts(dt);}}};
