// ABYSS DIVER — dive systems: AIRBLOOM oxygen plants (swim into the bubble column to breathe), ocean currents with
// drifting streaks, floating supply canisters (air, med, flares), HALCYON salvage crates, the depth survey markers
// down the Drop, and the field camera (photo scoring and the album).
import * as THREE from '../vendor/three.module.min.js';
import {cl,sm,mulberry,merge,paint} from './util.js';
import {wmat} from './water.js';
import {heightAt,weights,WRECK,RIBS} from './world.js';

const V=THREE.Vector3;
export const SUP={air:{n:'AIR CANISTER',c:'#56e8ff',col:0x56e8ff},med:{n:'MED PACK',c:'#ff6a6a',col:0xff5a5a},flare:{n:'FLARE PACK',c:'#ffb050',col:0xffa040}};
function haloTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.3,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}

export class Dive{
 constructor(scene,bub,cave,world){this.scene=scene;this.bub=bub;this.cave=cave;const R=this.R=mulberry(5150);this.t=0;this.halo=haloTex();const tmp=new V();
  /* nudge a spot clear of rocks and pillars */
  const clear=(x,z,m=2)=>{for(let it=0;it<4;it++){let moved=false;for(const b of world?world.balls:[]){const dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz),rr=b.r+m;if(d<rr){const k=d>1e-3?rr/d:1;x=b.x+(d>1e-3?dx:1)*k;z=b.z+(d>1e-3?dz:0)*k;moved=true;}}for(const c of world?world.cols:[]){const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz),rr=c.r+m;if(d<rr){const k=d>1e-3?rr/d:1;x=c.x+(d>1e-3?dx:1)*k;z=c.z+(d>1e-3?dz:0)*k;moved=true;}}if(!moved)break;}return[x,z];};
  const floor=(x0,z0,up=0)=>{const[x,z]=clear(x0,z0,2.5);return new V(x,heightAt(x,z)+up,z);};
  /* ---------- AIRBLOOMS ---------- */
  const bulb=new THREE.SphereGeometry(.7,20,14);{const p=bulb.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setY(i,y*1.25+(y>0?.12:0));const a=Math.atan2(p.getZ(i),p.getX(i));const k=1+.06*Math.sin(a*8);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);}bulb.translate(0,1.9,0);bulb.computeVertexNormals();
   paint(bulb,(c,x,y,z)=>{const a=Math.atan2(z,x);const vein=Math.abs(Math.sin(a*8))<.18;c.setRGB(vein?.55:.12,vein?1:.5,vein?.9:.45);});}
  const stalk=new THREE.CylinderGeometry(.09,.22,1.4,8,4);stalk.translate(0,.7,0);paint(stalk,0x3a6a50);
  const leaves=[];for(let i=0;i<5;i++){const l=new THREE.SphereGeometry(.5,8,6);l.scale(1.4,.18,.55);l.translate(.7,.12,0);l.rotateY(i/5*Math.PI*2);paint(l,0x2a7a48);leaves.push(l);}
  const bloomGeo=merge([bulb,stalk,...leaves]);
  this.bloomMat=wmat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,emissive:0xffffff,transparent:false}),{caus:.6,key:'bloom',rim:.6,uniforms:{uCharge:{value:1}},fpars:'',
   emis:'totalEmissiveRadiance=vColor*vColor*smoothstep(.6,.95,vColor.g)*(1.4+.6*sin(uTime*2.+vWP.x));'});
  this.blooms=[];for(const[x,z,name]of[[60,-40,'REEF'],[-100,30,'KELP'],[-40,85,'WRECK'],[30,-120,'SHOALS'],[10,140,'PLATEAU'],[-60,190,'PLATEAU'],[-90,-100,'HOLLOW RIM'],[140,-20,'DROP RIM'],[180,60,'EMBER']]){
   const g=new THREE.Group();g.position.copy(floor(x,z,-.1));const m=new THREE.Mesh(bloomGeo,this.bloomMat);m.castShadow=true;g.add(m);
   const h=new THREE.Sprite(new THREE.SpriteMaterial({map:this.halo,color:0x7affd8,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));h.position.y=2;h.scale.setScalar(4.5);g.add(h);
   scene.add(g);this.blooms.push({g,m,h,pos:g.position,charge:1,name,top:g.position.y+2.6});}
  /* ---------- currents ---------- */
  const CUR=[{n:'NORTH SLIPSTREAM',a:[18,-14,-58],b:[22,-30,-140],r:9,s:5.5},{n:'DROP RIP',a:[112,-26,-18],b:[178,-150,28],r:12,s:6.5,hazard:1},
   {n:'KELP EDDY',a:[-58,-22,48],b:[-142,-34,-22],r:10,s:4.5},{n:'SPIRE UPWELL',a:[34,-84,118],b:[34,-26,118],r:9,s:5},{n:'HOLLOW DOWNDRAFT',a:[-125,-70,-140],b:[-125,-178,-140],r:15,s:5.5,hazard:1}];
  this.currents=CUR.map(c=>{const a=new V(...c.a),b=new V(...c.b);const d=b.clone().sub(a);const L=d.length();d.normalize();return Object.assign(c,{a,b,dir:d,L});});
  const streak=new THREE.PlaneGeometry(.05,1.8,1,1);streak.rotateX(Math.PI/2);const sm2=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,
   uniforms:{uTime:{value:0},uA:{value:1}},vertexShader:`attribute vec4 aS;uniform float uTime;varying float vA;varying float vZ;void main(){vec3 p=position;float t=fract(aS.w+uTime*aS.z);vA=sin(t*3.14159)*(.4+.6*fract(aS.w*7.));vZ=position.z;
    vec4 w=instanceMatrix*vec4(0.,0.,0.,1.);vec3 dir=normalize((instanceMatrix*vec4(0.,0.,1.,0.)).xyz);float L=length((instanceMatrix*vec4(0.,0.,1.,0.)).xyz);
    vec3 side=normalize(cross(dir,vec3(0.,1.,.001)));vec3 up2=cross(side,dir);vec3 c=w.xyz+dir*(t-.5)*L+side*aS.x+up2*aS.y;vec4 mv=viewMatrix*vec4(c+side*p.x+dir*p.z,1.);vA*=smoothstep(60.,10.,-mv.z);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:'uniform float uA;varying float vA;varying float vZ;void main(){float e=1.-abs(vZ)/.9;gl_FragColor=vec4(vec3(.75,.95,1.)*vA*e*.45*uA,1.);}'});
  this.streakMat=sm2;
  for(const c of this.currents){const n=Math.min(260,Math.round(c.L*c.r*.5));const im=new THREE.InstancedMesh(streak,sm2,n);im.frustumCulled=false;const aS=new Float32Array(n*4);
   const o=new THREE.Object3D();o.position.copy(c.a).add(c.b).multiplyScalar(.5);o.lookAt(c.b);o.scale.set(1,1,c.L);o.updateMatrix();
   for(let i=0;i<n;i++){im.setMatrixAt(i,o.matrix);const a=R()*Math.PI*2,r=Math.sqrt(R())*c.r;aS[i*4]=Math.cos(a)*r;aS[i*4+1]=Math.sin(a)*r;aS[i*4+2]=c.s/c.L*(.7+R()*.6);aS[i*4+3]=R();}
   im.geometry=streak.clone();im.geometry.setAttribute('aS',new THREE.InstancedBufferAttribute(aS,4));scene.add(im);c.im=im;}
  /* ---------- supply canisters ---------- */
  const canKit={};for(const k in SUP){const can=new THREE.CapsuleGeometry(.22,.55,4,12);paint(can,0xe8ecf0);const band=new THREE.CylinderGeometry(.235,.235,.16,14);paint(band,SUP[k].col);const b2=band.clone();b2.translate(0,-.26,0);const cap=new THREE.CylinderGeometry(.1,.12,.12,10);cap.translate(0,.48,0);paint(cap,0x404650);
   canKit[k]={g:merge([can,band,b2,cap]),m:wmat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.4,emissive:SUP[k].col}),{caus:.8,key:'can',
    emis:'{float wht=step(.85,min(vColor.r,min(vColor.g,vColor.b)));totalEmissiveRadiance=emissive*(1.-wht)*step(.5,max(vColor.r,max(vColor.g,vColor.b)))*(1.4+.8*sin(uTime*4.));}'})};}
  this.sup=[];const spots=[[16,-22,'air'],[-22,30,'med'],[44,-70,'flare'],[78,-30,'air'],[-80,10,'air'],[-120,40,'med'],[-60,62,'flare'],[-30,110,'air'],[20,175,'med'],[-50,210,'air'],[70,150,'flare'],
   [-100,-120,'air'],[-140,-130,'med'],[-118,-160,'air'],[70,-180,'air'],[100,-200,'med'],[40,-240,'flare'],[150,40,'air'],[190,-40,'med'],[215,30,'air'],[160,-140,'flare'],[-150,-40,'med']];
  for(const[x0,z0,k]of spots){const[x,z]=clear(x0,z0,1.2);const f=heightAt(x,z);const g=new THREE.Group();g.position.set(x,Math.min(f+1.6+R()*2.5,-2),z);
   const m=new THREE.Mesh(canKit[k].g,canKit[k].m);m.rotation.z=.4;m.castShadow=true;g.add(m);
   const h=new THREE.Sprite(new THREE.SpriteMaterial({map:this.halo,color:SUP[k].col,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.7}));h.scale.setScalar(2.4);g.add(h);
   g.rotation.y=R()*6;scene.add(g);this.sup.push({k,g,pos:g.position,base:g.position.y,alive:true,cd:0,ph:R()*6});}
  /* ---------- HALCYON salvage crates ---------- */
  const box=new THREE.BoxGeometry(1.5,.9,1);paint(box,(c,x,y,z)=>{const st=Math.abs(x)>.55&&Math.abs(x)<.66;c.setHex(st?0xe8641e:0x6a7480);});const lid=new THREE.BoxGeometry(1.56,.12,1.06);lid.translate(0,.5,0);paint(lid,0x4a525c);
  const latch=new THREE.BoxGeometry(.2,.22,.06);latch.translate(0,.3,.52);paint(latch,0xffd24a);
  this.crateGeo=merge([box,lid]);this.latchGeo=latch;const cm=wmat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.4}),{caus:1,key:'crate'});
  this.latchMat=new THREE.MeshStandardMaterial({vertexColors:true,emissive:0xffc040,emissiveIntensity:2.5});
  const cs=[];for(let i=0;i<4;i++){const a=i*1.6+.4,d=14+i*5;cs.push([WRECK.x+Math.cos(a)*d,WRECK.z+Math.sin(a)*d]);}
  if(cave)for(const t of[.3,.56,.78]){const p=cave.floorAt(t);cs.push([p.x+1.5,p.z+1]);}
  cs.push([6,152],[RIBS.x-10,RIBS.z-8],[RIBS.x+6,RIBS.z+14]);
  this.crates=cs.map(([x0,z0],i)=>{const[x,z]=i>=4&&i<7?[x0,z0]:clear(x0,z0,1.4);const g=new THREE.Group();g.position.set(x,heightAt(x,z)+.4,z);g.rotation.set((R()-.5)*.25,R()*6,(R()-.5)*.25);const m=new THREE.Mesh(this.crateGeo,cm);m.castShadow=true;g.add(m);const l=new THREE.Mesh(latch,this.latchMat.clone());g.add(l);scene.add(g);
   return{g,l,pos:g.position,open:false,i,where:i<4?'WRECK':i<7?'GROTTO':i===7?'PLATEAU':'BONE FIELD'};});
  /* ---------- depth survey markers down the Drop ---------- */
  this.markers=[60,150,250,380].map((D,i)=>{let x=120,z=-30+i*14;for(;x<290;x+=1)if(-heightAt(x,z)>=D)break;const y=heightAt(x,z);
   const g=new THREE.Group();g.position.set(x,y,z);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,5,8),new THREE.MeshStandardMaterial({color:0x3a4650,roughness:.4,metalness:.7}));pole.position.y=2.5;g.add(pole);
   const lm=new THREE.MeshStandardMaterial({color:0x56e8ff,emissive:0x56e8ff,emissiveIntensity:3});const rings=[];for(let k=0;k<3;k++){const r=new THREE.Mesh(new THREE.TorusGeometry(.45,.06,6,20),lm);r.rotation.x=Math.PI/2;r.position.y=1.6+k*1.3;g.add(r);rings.push(r);}
   const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.6),new THREE.MeshBasicMaterial({map:this.label(D+' M'),transparent:true,side:THREE.DoubleSide}));sign.position.y=5.4;g.add(sign);
   const h=new THREE.Sprite(new THREE.SpriteMaterial({map:this.halo,color:0x56e8ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));h.position.y=5;h.scale.setScalar(5);g.add(h);
   scene.add(g);return{g,D,pos:new V(x,y+2.5,z),got:false,lm,rings,sign};});
  this.reset();}
 label(t){const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');x.fillStyle='rgba(6,24,34,.85)';x.fillRect(0,0,256,96);x.strokeStyle='#56e8ff';x.lineWidth=6;x.strokeRect(3,3,250,90);x.fillStyle='#bff6ff';x.font='bold 56px Anton, Impact, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,128,52);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;return tx;}
 reset(){for(const b of this.blooms)b.charge=1;for(const s of this.sup){s.alive=true;s.cd=0;s.g.visible=true;}for(const c of this.crates){c.open=false;c.l.material.emissiveIntensity=2.5;c.g.children[0].rotation.set(0,0,0);}
  for(const m of this.markers){m.got=false;m.lm.color.setHex(0x56e8ff);m.lm.emissive.setHex(0x56e8ff);}this.album=[];this.best={};this.film=20;this.photos=0;this.relics=0;}
 /* current force at p (m/s, added to the swimmer's velocity target) and the strongest current's record */
 currentAt(p,out){out.set(0,0,0);let top=null,tk=0;for(const c of this.currents){const ap=this.t0||(this.t0=new V());ap.copy(p).sub(c.a);const s=ap.dot(c.dir);if(s<-2||s>c.L+2)continue;const d=ap.addScaledVector(c.dir,-s).length();if(d>c.r)continue;
  const k=(1-sm(c.r*.55,c.r,d))*sm(-2,4,s)*(1-sm(c.L-4,c.L+2,s));out.addScaledVector(c.dir,c.s*k);if(k>tk){tk=k;top=c;}}return tk>.15?top:null;}
 /* airbloom the diver is breathing from, if any */
 bloomAt(p){for(const b of this.blooms){const dx=p.x-b.pos.x,dz=p.z-b.pos.z;if(dx*dx+dz*dz<2.8*2.8&&p.y>b.pos.y+.8&&p.y<b.pos.y+12&&b.charge>.02)return b;}return null;}
 nearestCrate(p){let best=null,bd=3.2;for(const c of this.crates){if(c.open)continue;const d=c.pos.distanceTo(p);if(d<bd){bd=d;best=c;}}return best;}
 openCrate(c){c.open=true;c.l.material.emissiveIntensity=0;c.g.children[0].rotation.set(.1,0,.15);for(let i=0;i<14;i++)this.bub.emit(c.pos.x+(this.R()-.5),c.pos.y+.6,c.pos.z+(this.R()-.5),1,.4,1.2);
  const R=this.R,loot={};const pool=c.where==='BONE FIELD'?['lithium','gel','copper','quartz']:c.where==='GROTTO'?['quartz','copper','lithium','titanium']:['titanium','copper','quartz','fiber'];
  for(let i=0;i<3;i++){const k=pool[R()*pool.length|0];loot[k]=(loot[k]||0)+1;}if(R()<.5)loot.medkit=1;else loot.flare=2;this.relics++;return loot;}
 /* the supply canister the diver touches, if it would help (take(kind) applies it and says whether it was used) */
 step(dt,P,take){this.t+=dt;this.streakMat.uniforms.uTime.value=this.t;
  for(const b of this.blooms){const usedNow=b.used>0;b.used=Math.max(0,(b.used||0)-dt);if(!usedNow)b.charge=Math.min(1,b.charge+dt/35);const k=b.charge;b.m.scale.setScalar(.55+.45*k);b.h.material.opacity=.25+.6*k;
   const d2=b.pos.distanceToSquared(P.pos);if(d2<70*70&&k>.15&&Math.random()<dt*(4+k*10))this.bub.emit(b.pos.x+(Math.random()-.5)*.6,b.pos.y+2.6,b.pos.z+(Math.random()-.5)*.6,1,.25+k*.25,1.3);}
  for(const s of this.sup){if(!s.alive){s.cd-=dt;if(s.cd<=0){s.alive=true;s.g.visible=true;}continue;}s.g.position.y=s.base+Math.sin(this.t*1.3+s.ph)*.25;s.g.rotation.y+=dt*.6;
   if(take&&s.pos.distanceTo(P.pos)<2&&take(s.k)){s.alive=false;s.g.visible=false;s.cd=75;for(let i=0;i<8;i++)this.bub.emit(s.pos.x,s.pos.y,s.pos.z,1,.3,1);}}
  for(const m of this.markers){m.rings.forEach((r,i)=>{r.rotation.z+=dt*(1+i*.4);});m.sign.lookAt(P.pos.x,m.sign.getWorldPosition(this.t1||(this.t1=new V())).y,P.pos.z);}
  for(const c of this.crates)if(!c.open)c.l.material.emissiveIntensity=1.6+1.2*Math.sin(this.t*3+c.i);}
}
