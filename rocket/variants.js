// ROCKET ARENA — arena variants (visual side): Pinball Park bumpers and the Storm weather. Physics lives in physics.js.
import * as THREE from '../vendor/three.module.min.js';
import {BUMPERS,BR,BH} from './physics.js';
const now=()=>performance.now();
export function buildVariants(scene,key,hemi){
 const grp=new THREE.Group();scene.add(grp);
 // bumper: a brushed-steel skirt, a glowing domed cap, a light ring and a floor halo; caps flare and swell when hit
 const steel=new THREE.MeshStandardMaterial({color:0x8a93a6,metalness:.9,roughness:.3});
 const skirt=new THREE.LatheGeometry([[BR+.35,0],[BR+.35,.25],[BR,.35],[BR,BH-BR*.35-.15],[BR+.12,BH-BR*.35]].map(p=>new THREE.Vector2(p[0],p[1])),40);
 const R0=Math.hypot(BR,BR*.6),domeG=new THREE.SphereGeometry(R0,40,16,0,Math.PI*2,0,Math.acos(BR*.6/R0));domeG.translate(0,BH-BR*.35-BR*.6,0);
 const ringG=new THREE.TorusGeometry(BR+.08,.12,8,48);ringG.rotateX(Math.PI/2);
 const haloT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,20,64,64,64);g.addColorStop(0,'rgba(255,120,220,.0)');g.addColorStop(.42,'rgba(255,120,220,.55)');g.addColorStop(1,'rgba(255,120,220,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
 const haloG=new THREE.PlaneGeometry((BR+3)*2,(BR+3)*2);haloG.rotateX(-Math.PI/2);
 const bumps=[];
 function makeBumpers(){for(const b of bumps)grp.remove(b.g);bumps.length=0;
  for(const b of BUMPERS){const g=new THREE.Group();g.position.set(b.x,0,b.z);
   const cap=new THREE.MeshPhysicalMaterial({color:0x3a0a30,emissive:new THREE.Color(1,.25,.8),emissiveIntensity:1.2,roughness:.15,clearcoat:1,metalness:.2});
   const ring=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,.9,2.4)});
   const s=new THREE.Mesh(skirt,steel);s.castShadow=s.receiveShadow=true;const d=new THREE.Mesh(domeG,cap);d.castShadow=true;const r=new THREE.Mesh(ringG,ring);r.position.y=BH-BR*.35;
   const h=new THREE.Mesh(haloG,new THREE.MeshBasicMaterial({map:haloT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));h.position.y=.06;
   g.add(s,d,r,h);grp.add(g);bumps.push({g,d,cap,ring,h,src:b});}}
 // storm: rain streaks that follow the camera, lightning, a darker sky and denser fog
 const N=2600,rp=new Float32Array(N*6),rv=new Float32Array(N);const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));
 const rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0x9fb4d8,transparent:true,opacity:.42,depthWrite:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
 for(let i=0;i<N;i++){rv[i]=70+Math.random()*40;const x=(Math.random()-.5)*120,y=Math.random()*70,z=(Math.random()-.5)*120;rp.set([x,y,z,x+.4,y+1.6,z+.2],i*6);}
 const base={fog:scene.fog.density,fogC:scene.fog.color.clone(),key:key.intensity,hemi:hemi?hemi.intensity:0};let kind=0,boltT=4,bolt=0;
 return{
  apply(k){kind=k;makeBumpers();rain.visible=k===2;scene.fog.density=k===2?base.fog*5:base.fog;scene.fog.color.copy(k===2?new THREE.Color(0x10141c):base.fogC);key.intensity=k===2?base.key*.55:base.key;if(hemi)hemi.intensity=k===2?base.hemi*.8:base.hemi;},
  // flash: the game's flash light, used for lightning; cam: the camera to rain around; dt in seconds
  update(dt,cam,flash,snd){const t=now();
   for(const b of bumps){const k=Math.max(0,1-(t-b.src.hit)/350),pulse=.5+.5*Math.sin(t*.004+b.src.x);b.cap.emissiveIntensity=1+pulse*.4+k*5;b.d.scale.setScalar(1+k*.12);b.ring.color.setRGB(1.6+k*3,.7+k*1.5,1.8+k*3);b.h.material.opacity=.6+k*.4;b.h.scale.setScalar(1+k*.35);}
   if(kind!==2||!cam)return;const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;
   for(let i=0;i<N;i++){const o=i*6;let y=rp[o+1]-rv[i]*dt;let x=rp[o],z=rp[o+2];if(y<0||Math.abs(x-cx)>60||Math.abs(z-cz)>60){x=cx+(Math.random()-.5)*120;z=cz+(Math.random()-.5)*120;y=cy+20+Math.random()*40;}
    rp[o]=x;rp[o+1]=y;rp[o+2]=z;rp[o+3]=x+.35;rp[o+4]=y+1.7;rp[o+5]=z+.15;}rg.attributes.position.needsUpdate=true;
   boltT-=dt;if(boltT<=0){boltT=6+Math.random()*10;bolt=.35;if(snd&&snd.play)snd.play('demo',.6);}
   if(bolt>0){bolt-=dt;if(flash){flash.position.set(cx+(Math.random()-.5)*80,90,cz+(Math.random()-.5)*80);flash.intensity=Math.max(flash.intensity,(bolt%.12>.06?3200:1200)*(bolt/.35));}}}};}
