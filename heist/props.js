// HALCYON HEIST — set dressing that reacts to the job: sweeping alarm beacons inside, police cruisers with light bars that
// roll up outside once it goes loud, the escape-route flare and the storm drain, the camera junction box, glass shard debris
// that tumbles and stays on the floor, and street furniture. Lights are pooled (two alarm spots, two police spots) and always
// in the scene so turning them on never recompiles a shader.
import * as THREE from '../vendor/three.module.min.js';
import {charMat} from './actors.js';
const V=THREE.Vector3,R=Math.random;
const BX=(w,h,d)=>new THREE.BoxGeometry(w,h,d),CY=(a,b,h,s=12)=>new THREE.CylinderGeometry(a,b,h,s);
const std=o=>charMat(new THREE.MeshStandardMaterial(o));
function gradTex(stops,w=8,h=128,radial=false){const c=document.createElement('canvas');c.width=radial?128:w;c.height=radial?128:h;const x=c.getContext('2d');
 const g=radial?x.createRadialGradient(64,64,0,64,64,64):x.createLinearGradient(0,0,0,h);for(const[o,col]of stops)g.addColorStop(o,col);x.fillStyle=g;x.fillRect(0,0,c.width,c.height);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
let GLOW=null;const glowTex=()=>GLOW||(GLOW=gradTex([[0,'rgba(255,255,255,1)'],[.25,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']],0,0,true));
// merge geometries per material into one mesh each (keeps draw calls low for props built from many boxes)
class Kit{constructor(){this.L=new Map();}
 add(mat,geo,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){const m=new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V(s,s,s));const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(m);if(!this.L.has(mat))this.L.set(mat,[]);this.L.get(mat).push(g);return this;}
 build(parent){for(const[mat,list]of this.L){let n=0;for(const g of list)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;for(const g of list){P.set(g.attributes.position.array,o);N.set(g.attributes.normal.array,o);o+=g.attributes.position.array.length;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;parent.add(m);}return parent;}}

/* ================================================================== alarm beacons */
export function makeAlarms(scene,L,lamps){const root=new THREE.Group();scene.add(root);
 const base=std({color:0x22252a,roughness:.5,metalness:.4}),domeOff=new THREE.MeshStandardMaterial({color:0x5a0806,roughness:.2,transparent:true,opacity:.85}),domeOn=new THREE.MeshBasicMaterial({color:new THREE.Color(4,.25,.12)});
 const beamTex=gradTex([[0,'rgba(255,255,255,0)'],[.08,'rgba(255,255,255,.9)'],[.5,'rgba(255,255,255,.35)'],[1,'rgba(255,255,255,0)']]);
 const beamM=new THREE.MeshBasicMaterial({map:beamTex,color:new THREE.Color(1,.12,.06),transparent:true,opacity:.0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 const len=7;const cg=new THREE.ConeGeometry(1.25,len,18,1,true);cg.translate(0,-len/2,0);cg.rotateZ(Math.PI/2);cg.rotateY(0);// apex at the beacon, opening along +x
 const list=[];const used=[];
 for(const l of lamps){if(l.kind==='street'||l.kind==='flood')continue;if(used.some(u=>Math.hypot(u.x-l.x,u.z-l.z)<7.5))continue;const x=l.x+.9,z=l.z+.6,y=(l.ceil||3.4)-.14;if(!L.inside(x,z))continue;used.push({x,z});
  const g=new THREE.Group();g.position.set(x,y,z);root.add(g);const b=new THREE.Mesh(CY(.11,.13,.08,14),base);b.position.y=.06;g.add(b);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(.1,14,8,0,Math.PI*2,0,Math.PI/2),domeOff);dome.rotation.x=Math.PI;dome.position.y=.02;g.add(dome);
  const spin=new THREE.Group();spin.position.y=-.03;g.add(spin);for(const s of[0,Math.PI]){const c=new THREE.Mesh(cg,beamM);c.rotation.set(0,s,-.32);c.renderOrder=7;spin.add(c);}
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:new THREE.Color(3,.2,.1),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));glow.scale.setScalar(.9);glow.position.y=-.03;g.add(glow);
  list.push({g,dome,spin,glow,x,y,z,ph:R()*6});}
 const spots=[0,1].map(()=>{const s=new THREE.SpotLight(0xff2a14,0,16,.42,.55,1.3);s.castShadow=false;scene.add(s);scene.add(s.target);return s;});
 let on=false,t=0;
 return{root,list,spots,
  set(v){if(v===on)return;on=v;for(const a of list){a.dome.material=v?domeOn:domeOff;a.glow.material.opacity=0;}beamM.opacity=v?.16:0;if(!v)for(const s of spots)s.intensity=0;},
  update(dt,cam){t+=dt;if(!on)return;const cx=cam.position.x,cz=cam.position.z;
   for(const a of list){a.spin.rotation.y=t*4.2+a.ph;a.glow.material.opacity=.55+.45*Math.max(0,Math.cos(t*4.2+a.ph-Math.atan2(cz-a.z,cx-a.x)*1))**4;}
   const near=list.map(a=>[a,Math.hypot(a.x-cx,a.z-cz)]).sort((p,q)=>p[1]-q[1]);
   spots.forEach((s,i)=>{const e=near[i];if(!e||e[1]>22){s.intensity=0;return;}const a=e[0],ang=-a.spin.rotation.y;s.position.set(a.x,a.y-.05,a.z);s.target.position.set(a.x+Math.cos(ang)*5,a.y-1.8,a.z+Math.sin(ang)*5);s.intensity=55;});},
  dispose(){scene.remove(root);for(const s of spots){scene.remove(s);scene.remove(s.target);}}};}

/* ================================================================== police cruisers */
function cruiserModel(){const g=new THREE.Group();const K=new Kit();
 const paint=new THREE.MeshPhysicalMaterial({color:0x0d0f14,roughness:.22,metalness:.55,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.4}),white=new THREE.MeshPhysicalMaterial({color:0xe8eaec,roughness:.25,metalness:.3,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.3});
 const glass=new THREE.MeshStandardMaterial({color:0x0a0e14,roughness:.04,metalness:.9,envMapIntensity:2}),tyre=new THREE.MeshStandardMaterial({color:0x0e0e0e,roughness:.85}),rim=new THREE.MeshStandardMaterial({color:0x9aa0a6,roughness:.3,metalness:.9}),blk=new THREE.MeshStandardMaterial({color:0x111214,roughness:.5,metalness:.3});
 // body: long axis along x, length 4.6 m
 K.add(paint,BX(4.6,.55,1.84),0,.62,0).add(white,BX(2.3,.5,1.86),.1,.63,0).add(paint,BX(1.1,.12,1.8),1.7,.92,0).add(paint,BX(.9,.12,1.8),-1.85,.92,0);
 K.add(white,BX(2.3,.46,1.62),-.15,1.13,0).add(glass,BX(2.32,.36,1.64),-.15,1.15,0).add(paint,BX(2.2,.06,1.6),-.15,1.38,0);
 K.add(blk,BX(.14,.3,1.7),2.3,.55,0).add(blk,BX(.14,.26,1.7),-2.31,.6,0).add(blk,BX(.4,.08,1.92),1.9,.4,0);// bumpers + push bar
 for(const sx of[1.45,-1.45])for(const sz of[.86,-.86]){K.add(tyre,CY(.34,.34,.24,16),sx,.34,sz,Math.PI/2);K.add(rim,CY(.2,.2,.25,10),sx,.34,sz,Math.PI/2);}
 K.build(g);
 // light bar on the roof
 const bar=new THREE.Group();bar.position.set(-.15,1.47,0);g.add(bar);const housing=new THREE.Mesh(BX(.32,.1,1.3),blk);bar.add(housing);
 const red=new THREE.MeshBasicMaterial({color:new THREE.Color(.25,.02,.02)}),blue=new THREE.MeshBasicMaterial({color:new THREE.Color(.02,.03,.25)});
 const lr=new THREE.Mesh(BX(.28,.09,.58),red);lr.position.z=.34;bar.add(lr);const lb=new THREE.Mesh(BX(.28,.09,.58),blue);lb.position.z=-.34;bar.add(lb);
 const gr=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:new THREE.Color(3,.15,.1),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));gr.scale.setScalar(2.2);gr.position.set(0,.05,.4);bar.add(gr);
 const gb=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:new THREE.Color(.15,.35,3),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));gb.scale.setScalar(2.2);gb.position.set(0,.05,-.4);bar.add(gb);
 const hl=new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,2.5,2.2)});for(const z of[.6,-.6]){const h=new THREE.Mesh(BX(.04,.12,.3),hl);h.position.set(2.32,.72,z);g.add(h);}
 const tl=new THREE.MeshBasicMaterial({color:new THREE.Color(2,.05,.04)});for(const z of[.65,-.65]){const h=new THREE.Mesh(BX(.04,.12,.26),tl);h.position.set(-2.33,.78,z);g.add(h);}
 // door decal: a plain shield and stripe, no real-world insignia
 const dec=document.createElement('canvas');dec.width=256;dec.height=64;const x=dec.getContext('2d');x.fillStyle='#1b3c8a';x.fillRect(0,26,256,12);x.fillStyle='#0d0f14';x.font='700 26px JetBrains Mono, monospace';x.textAlign='center';x.fillText('PORT POLICE',128,22);
 x.fillStyle='#c8a040';x.beginPath();x.moveTo(128,40);x.lineTo(140,46);x.lineTo(136,60);x.lineTo(128,64);x.lineTo(120,60);x.lineTo(116,46);x.closePath();x.fill();const dt=new THREE.CanvasTexture(dec);dt.colorSpace=THREE.SRGBColorSpace;
 const dm=new THREE.MeshStandardMaterial({map:dt,transparent:true,roughness:.4});for(const s of[1,-1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.4),dm);p.position.set(.1,.72,s*.935);p.rotation.y=s>0?0:Math.PI;g.add(p);}
 return{g,red,blue,gr,gb,paint,white,glass};}
export function makePolice(scene,L,def){const root=new THREE.Group();scene.add(root);const cars=[];
 for(const[c,r,yd]of def.pcars||[]){const m=cruiserModel();const p=L.P([c,r]);const yaw=yd*Math.PI/180;m.g.rotation.y=yaw;m.g.visible=false;root.add(m.g);
  const dir=new V(Math.cos(yaw),0,-Math.sin(yaw));cars.push({...m,x:p.x,z:p.z,yaw,dir,t:-1,delay:0,box:L.pcarBoxes?L.pcarBoxes[cars.length]:null,ph:R()*3});}
 const spots=[0,1].map(()=>{const s=new THREE.SpotLight(0xff2020,0,15,1.05,.7,1.2);scene.add(s);scene.add(s.target);return s;});
 let t=0;const mats=[];for(const c of cars)mats.push(c.paint,c.white,c.glass);
 return{root,cars,spots,mats,
  arrive(){cars.forEach((c,i)=>{if(c.t<0){c.t=0;c.delay=i*1.6+R()*1.2;}});},
  reset(){for(const c of cars){c.t=-1;c.on=false;c.g.visible=false;if(c.box)L.setBox(c.box,false);}for(const s of spots)s.intensity=0;},
  update(dt,cam){t+=dt;const cx=cam.position.x,cz=cam.position.z;let near=[];
   for(const c of cars){if(c.t<0)continue;c.t+=dt;const k=Math.max(0,c.t-c.delay);if(k<=0){c.g.visible=false;continue;}c.g.visible=true;const u=Math.min(1,k/3.2),e=1-Math.pow(1-u,3);const off=(1-e)*38;
    c.g.position.set(c.x-c.dir.x*off,0,c.z-c.dir.z*off);if(u>=1&&c.box&&!c.on){c.on=true;L.setBox(c.box,true);}
    const ph=(t*2.6+c.ph)%1,rOn=ph<.5&&(ph*8|0)%2===0,bOn=ph>=.5&&(ph*8|0)%2===0;c.red.color.setRGB(rOn?5:.25,rOn?.2:.02,rOn?.12:.02);c.blue.color.setRGB(bOn?.15:.02,bOn?.4:.03,bOn?5:.25);c.gr.material.opacity=rOn?.9:.08;c.gb.material.opacity=bOn?.9:.08;
    near.push([c,Math.hypot(c.g.position.x-cx,c.g.position.z-cz),rOn,bOn]);}
   near.sort((p,q)=>p[1]-q[1]);spots.forEach((s,i)=>{const e=near[i];if(!e||e[1]>40){s.intensity=0;return;}const c=e[0];s.position.set(c.g.position.x,4.2,c.g.position.z);s.target.position.set(c.g.position.x,0,c.g.position.z);
    s.color.setRGB(e[2]?1:.15,e[2]?.12:.3,e[3]?1:.08);s.intensity=e[2]||e[3]?90:0;});},
  dispose(){scene.remove(root);for(const s of spots){scene.remove(s);scene.remove(s.target);}}};}

/* ================================================================== glass shards */
export function makeShards(scene,n=320){const tri=new THREE.BufferGeometry();const P=[0,0,-.5, .45,0,.35, -.5,0,.3];// flat triangle in xz, then a thin prism
 const pos=[],nor=[];const top=.012;const v=(i,y)=>[P[i*3],y,P[i*3+2]];const push=(a,b,c,nn)=>{pos.push(...a,...b,...c);for(let k=0;k<3;k++)nor.push(...nn);};
 push(v(0,top),v(1,top),v(2,top),[0,1,0]);push(v(0,0),v(2,0),v(1,0),[0,-1,0]);for(let i=0;i<3;i++){const j=(i+1)%3;const a=v(i,0),b=v(j,0),c=v(j,top),d=v(i,top);const nx=b[2]-a[2],nz=-(b[0]-a[0]);const l=Math.hypot(nx,nz)||1;push(a,b,c,[nx/l,0,nz/l]);push(a,c,d,[nx/l,0,nz/l]);}
 tri.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));tri.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
 const mat=new THREE.MeshStandardMaterial({color:0xd8ecff,roughness:.04,metalness:.25,transparent:true,opacity:.55,envMapIntensity:2.6,depthWrite:false});
 const mesh=new THREE.InstancedMesh(tri,mat,n);mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh);
 const S=[];let i0=0;const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sc=new V(),pv=new V();
 return{mesh,mat,
  emit(p,n2,count,size=1,dir){for(let k=0;k<count;k++){const s=S[i0]||(S[i0]={p:new V(),v:new V(),r:new V(),w:new V(),s:1,rest:false});i0=(i0+1)%n;
   s.p.set(p.x+(R()-.5)*size*.8,p.y+(R()-.5)*size*.8,p.z+(R()-.5)*size*.8);const sp=1+R()*3;s.v.set((R()-.5)*sp,R()*2,(R()-.5)*sp);if(dir)s.v.addScaledVector(dir,2+R()*3);
   s.r.set(R()*6,R()*6,R()*6);s.w.set((R()-.5)*20,(R()-.5)*20,(R()-.5)*20);s.s=(.05+R()*.1)*(.6+size*.4);s.rest=false;}mesh.count=Math.max(mesh.count,Math.min(n,S.length));},
  update(dt,ground){let k=0;for(const s of S){if(!s.rest){s.v.y-=11*dt;s.p.addScaledVector(s.v,dt);s.r.addScaledVector(s.w,dt);const g=ground?ground(s.p.x,s.p.z,s.p.y):0;
    if(s.p.y<g+.004){s.p.y=g+.004;if(Math.abs(s.v.y)>1.2){s.v.y*=-.22;s.v.x*=.5;s.v.z*=.5;s.w.multiplyScalar(.5);}else{s.rest=true;s.r.x=0;s.r.z=0;}}}
    q.setFromEuler(e.set(s.r.x,s.r.y,s.r.z));m4.compose(pv.copy(s.p),q,sc.set(s.s,s.s,s.s));mesh.setMatrixAt(k++,m4);}mesh.count=k;mesh.instanceMatrix.needsUpdate=true;},
  clear(){S.length=0;i0=0;mesh.count=0;}};}

/* ================================================================== street furniture, storm drain, junction box */
export function makeDressing(scene,L,def,night){const root=new THREE.Group();scene.add(root);const K=new Kit();
 const iron=std({color:0x1c1f22,roughness:.5,metalness:.6}),red=std({color:0x9a1a14,roughness:.45,metalness:.2}),bark=std({color:0x3a2a1e,roughness:.9}),leaf=std({color:night?0x1e3420:0x3a5a26,roughness:.8}),
  blue=std({color:0x1d3e7a,roughness:.4,metalness:.3}),green=std({color:0x1f4a2a,roughness:.5,metalness:.3}),conc=std({color:0x8a8780,roughness:.9}),orange=std({color:0xe25a10,roughness:.5}),stripe=std({color:0xf0f0f0,roughness:.5}),brass=std({color:0xc8a050,roughness:.3,metalness:.9});
 for(const[k,c,r]of def.dress||[]){const p=L.P([c,r]);const x=p.x,z=p.z;
  if(k==='tree'){K.add(iron,BX(1.1,.04,1.1),x,.02,z).add(bark,CY(.09,.13,2.6,8),x,1.3,z);for(let i=0;i<9;i++){const a=i/9*6.28,rr=.45+R()*.35;K.add(leaf,new THREE.IcosahedronGeometry(.55+R()*.35,1),x+Math.cos(a)*rr,2.6+R()*1.1,z+Math.sin(a)*rr,R(),R(),R());}K.add(leaf,new THREE.IcosahedronGeometry(.8,1),x,3.3,z);}
  else if(k==='hyd'){K.add(red,CY(.11,.13,.55,12),x,.3,z).add(red,new THREE.SphereGeometry(.12,12,6,0,6.3,0,1.6),x,.57,z).add(red,CY(.05,.05,.32,8),x,.4,z,0,0,Math.PI/2).add(brass,CY(.03,.03,.04,8),x,.72,z).add(red,CY(.16,.16,.05,12),x,.05,z);}
  else if(k==='news'){K.add(blue,BX(.5,.9,.45),x,.55,z).add(iron,BX(.06,.12,.4),x-.18,.06,z).add(iron,BX(.06,.12,.4),x+.18,.06,z).add(stripe,BX(.42,.25,.01),x,.78,z+.23);}
  else if(k==='bin'){K.add(green,CY(.26,.22,.95,14),x,.48,z).add(iron,CY(.28,.28,.06,14),x,.98,z);}
  else if(k==='meter'){K.add(iron,CY(.03,.03,1.1,6),x,.55,z).add(iron,BX(.16,.28,.12),x,1.22,z).add(stripe,BX(.1,.08,.005),x,1.26,z+.062);}
  else if(k==='bollard'){K.add(iron,CY(.09,.11,.9,10),x,.45,z).add(brass,CY(.095,.095,.06,10),x,.8,z);}
  else if(k==='light'){K.add(iron,CY(.08,.1,4.6,8),x,2.3,z).add(iron,BX(.32,.9,.3),x,4.2,z+.15);}}
 // the storm drain (escape route B): open manhole, the lid slid aside, cones and a hazard barrier
 let drain=null;if(def.alt){const p=L.P(def.alt.door);const x=p.x,z=p.z;K.add(iron,new THREE.TorusGeometry(.48,.07,8,24),x,.01,z,Math.PI/2).add(iron,CY(.47,.47,.05,24),x+.9,.03,z+.35,0,0,.04);
  const hole=new THREE.Mesh(new THREE.CircleGeometry(.44,24),new THREE.MeshBasicMaterial({color:0x020202}));hole.rotation.x=-Math.PI/2;hole.position.set(x,.012,z);root.add(hole);
  for(let i=0;i<5;i++){const a=i/5*6.28+.3;const cx=x+Math.cos(a)*1.3,cz=z+Math.sin(a)*1.3;K.add(orange,new THREE.ConeGeometry(.16,.55,12),cx,.3,cz).add(stripe,CY(.1,.12,.07,12),cx,.34,cz).add(iron,BX(.36,.04,.36),cx,.02,cz);}
  K.add(stripe,BX(1.6,.18,.04),x,.8,z-1.6).add(orange,BX(1.6,.06,.045),x,.8,z-1.6).add(iron,BX(.05,.9,.05),x-.75,.45,z-1.6).add(iron,BX(.05,.9,.05),x+.75,.45,z-1.6);
  // ladder glow from below
  const lg=new THREE.Mesh(new THREE.CircleGeometry(.36,20),new THREE.MeshBasicMaterial({color:new THREE.Color(.5,.35,.12),transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));lg.rotation.x=-Math.PI/2;lg.position.set(x,.014,z);root.add(lg);drain={x,z};}
 // camera junction box on a back-corridor wall
 let junction=null;if(def.junction){const[x,z,yd]=def.junction;const g=new THREE.Group();g.position.set(x,1.35,z);g.rotation.y=yd*Math.PI/180;root.add(g);
  const box=new THREE.Mesh(BX(.55,.75,.16),std({color:0x8c9096,roughness:.45,metalness:.6}));g.add(box);const door=new THREE.Mesh(BX(.5,.7,.02),std({color:0x9ca0a6,roughness:.4,metalness:.6}));door.position.z=.09;g.add(door);
  const hz=new THREE.Mesh(BX(.2,.05,.005),std({color:0xf0c020,roughness:.5}));hz.position.set(0,.25,.102);g.add(hz);const leds=[];for(let i=0;i<4;i++){const l=new THREE.Mesh(BX(.03,.03,.01),new THREE.MeshBasicMaterial({color:new THREE.Color(3,.3,.1)}));l.position.set(-.12+i*.08,-.22,.102);g.add(l);leds.push(l);}
  const cond=new THREE.Mesh(CY(.03,.03,1.4,8),iron);cond.position.set(.18,1.05,-.02);g.add(cond);junction={g,leds,x,z,yaw:yd*Math.PI/180};}
 K.build(root);
 return{root,drain,junction,setLooped(on){if(junction)for(const l of junction.leds)l.material.color.setRGB(on?.2:3,on?3:.3,on?.4:.1);}};}

/* ================================================================== escape flare */
export function makeFlare(scene){const g=new THREE.Group();scene.add(g);const col=new THREE.Color(.3,2.6,.6);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.22,.5,7,16,1,true).translate(0,3.5,0),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.09,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));g.add(beam);
 const stick=new THREE.Mesh(CY(.03,.03,.25,8),new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,4,1.5)}));stick.rotation.z=1.3;stick.position.y=.04;g.add(stick);
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.9}));glow.scale.setScalar(1.6);glow.position.y=.15;g.add(glow);
 let t=0;return{g,set(x,z){g.position.set(x,0,z);},update(dt,fx){t+=dt;beam.material.opacity=.07+Math.sin(t*3)*.02;glow.material.opacity=.7+Math.random()*.3;if(fx&&Math.random()<dt*20)fx.sparks.emit(g.position.x+(R()-.5)*.1,.15,g.position.z+(R()-.5)*.1,(R()-.5)*.4,1.2+R(),(R()-.5)*.4,.4,2.6,.6,.04,.6,-.6,1);}};}
