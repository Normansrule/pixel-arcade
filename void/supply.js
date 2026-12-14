// VOIDWING — resupply canisters: glowing pods drifting near the fight. Flying through one (any pilot, either team)
// refills half the secondary missiles, all countermeasures and patches 30% of the hull; the pod respawns elsewhere
// after 25 s. Shown on the radar as green squares, so the missile racks never stay empty for a whole match.
import * as THREE from '../vendor/three.module.min.js';
const V=THREE.Vector3,N=7,R=95,RESPAWN=25;
function podMesh(){const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(9,22,6,14),new THREE.MeshStandardMaterial({color:0x3a4650,metalness:.7,roughness:.35}));body.rotation.z=Math.PI/2;g.add(body);
 const band=new THREE.MeshStandardMaterial({color:0x103020,emissive:new THREE.Color(.35,1.6,.8),roughness:.4});
 for(const x of[-9,0,9]){const r=new THREE.Mesh(new THREE.TorusGeometry(9.4,1.1,8,24),band);r.rotation.y=Math.PI/2;r.position.x=x;g.add(r);}
 const cross=new THREE.MeshBasicMaterial({color:new THREE.Color(.6,2.2,1.2)});for(const s of[-1,1]){const a=new THREE.Mesh(new THREE.BoxGeometry(5,1.4,.6),cross),b=new THREE.Mesh(new THREE.BoxGeometry(1.4,5,.6),cross);a.position.z=b.position.z=s*9.3;g.add(a,b);}
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:new THREE.Color(.4,1.6,.9),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));glow.scale.setScalar(120);g.add(glow);g.userData.glow=glow;
 return g;}
let GT=null;function glowTex(){if(GT)return GT;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
 gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);GT=new THREE.CanvasTexture(c);return GT;}
export class Supply{
 constructor(scene,arena){this.scene=scene;this.arena=arena;this.list=[];for(let i=0;i<N;i++){const m=podMesh();m.visible=false;scene.add(m);this.list.push({m,p:new V(),t:0,live:false,spin:Math.random()*6});}}
 place(c){const a=Math.random()*Math.PI*2,r=500+Math.random()*2200;c.p.set(Math.cos(a)*r,(Math.random()-.5)*700,Math.sin(a)*r);c.live=true;c.m.visible=true;c.m.position.copy(c.p);}
 reset(){for(const c of this.list)this.place(c);}
 live(){return this.list.filter(c=>c.live).map(c=>c.p);}
 nearest(p,max){let b=null,bd=max*max;for(const c of this.list){if(!c.live)continue;const d=c.p.distanceToSquared(p);if(d<bd){bd=d;b=c.p;}}return b;}
 step(dt,ships,onGet){for(const c of this.list){if(!c.live){c.t-=dt;if(c.t<=0)this.place(c);continue;}
  for(const s of ships){if(!s.alive||s.p.distanceToSquared(c.p)>R*R)continue;const k=s.c,got=[];
   if(k.sec&&s.secN<k.sec.n){s.secN=Math.min(k.sec.n,s.secN+Math.max(1,Math.ceil(k.sec.n/2)));got.push(k.sec.name);}
   if(s.cmN<k.cm){s.cmN=k.cm;got.push('FLARES');}
   if(s.hull<s.maxHull){s.hull=Math.min(s.maxHull,s.hull+s.maxHull*.3);got.push('HULL +30%');}
   if(!got.length)continue;c.live=false;c.m.visible=false;c.t=RESPAWN;onGet(s,got.join(' · '));break;}}}
 visuals(dt,time){for(const c of this.list){if(!c.live)continue;c.spin+=dt*.6;c.m.rotation.set(c.spin*.4,c.spin,0);c.m.userData.glow.material.opacity=.55+.35*Math.sin(time*3+c.spin);}}}
