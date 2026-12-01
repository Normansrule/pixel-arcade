// Supply drops for 3D shooters: ammo crates, med packs and bandages placed around a map, so nobody can run dry on ammo
// and a hurt player can patch up. Each pickup bobs over a glowing floor ring with a soft light beam, is taken by walking
// over it (only when it would help), and comes back after a respawn delay. Timing uses only the dt it is given, so the
// same inputs give the same results.
//   const sup=makeSupplies(THREE,scene,{spots:[[x,y,z,'ammo'|'med'|'bandage'],...]});
//   sup.update(dt,[{p:{x,y,z},take:kind=>boolean}, ...]);   // take() applies the effect and says whether it was used
//   sup.reset(); sup.dispose();
//   pickSpots(cands,n,minDist,seed) chooses well-spread spots from candidate [x,y,z] points; kinds() cycles the types.
export const SUPPLY={ammo:{respawn:22,col:0xffc640,label:'AMMO'},med:{respawn:34,col:0x52ff9a,label:'MED PACK',heal:60},bandage:{respawn:16,col:0xff6a6a,label:'BANDAGE',heal:25}};
let KIT=null;
function kit(THREE){if(KIT)return KIT;const std=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.1},o));
 const tex=(draw,w=128,h=128)=>{if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
 const ammoSide=tex((x,w,h)=>{x.fillStyle='#4f5a2e';x.fillRect(0,0,w,h);for(let i=0;i<700;i++){x.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},0,.05)`;x.fillRect(Math.random()*w,Math.random()*h,2,2);}
  x.fillStyle='#e8c040';x.fillRect(0,h*.36,w,h*.12);x.fillStyle='#1a1a10';x.font='bold 22px monospace';x.textAlign='center';x.fillText('AMMO',w/2,h*.47);
  for(let i=0;i<5;i++){const bx=22+i*21;x.fillStyle='#c89a3a';x.fillRect(bx-4,h*.6,8,26);x.beginPath();x.moveTo(bx-4,h*.6);x.lineTo(bx,h*.52);x.lineTo(bx+4,h*.6);x.fill();x.fillStyle='#8a6420';x.fillRect(bx-4,h*.6+22,8,4);}
  x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=4;x.strokeRect(2,2,w-4,h-4);});
 const medTop=tex((x,w,h)=>{x.fillStyle='#f2f2ee';x.fillRect(0,0,w,h);x.fillStyle='#d8222a';x.fillRect(w*.4,h*.18,w*.2,h*.64);x.fillRect(w*.18,h*.4,w*.64,h*.2);x.strokeStyle='rgba(0,0,0,.2)';x.lineWidth=3;x.strokeRect(2,2,w-4,h-4);});
 const ring=tex((x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,w*.18,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.55,'rgba(255,255,255,.75)');g.addColorStop(.7,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);});
 const G={box:new THREE.BoxGeometry(.9,.5,.55),lid:new THREE.BoxGeometry(.94,.08,.59),handle:new THREE.TorusGeometry(.1,.025,6,12,Math.PI),latch:new THREE.BoxGeometry(.08,.12,.04),
  med:new THREE.BoxGeometry(.62,.36,.42),bandage:new THREE.CylinderGeometry(.16,.16,.22,20),wrap:new THREE.CylinderGeometry(.165,.165,.06,20),
  ring:new THREE.PlaneGeometry(2.4,2.4).rotateX(-Math.PI/2),beam:new THREE.CylinderGeometry(.18,.4,3.2,12,1,true).translate(0,1.6,0)};
 const M={ammo:[std(0xffffff,{map:ammoSide,roughness:.75}),std(0x3e4824,{roughness:.8}),std(0x2a2a2a,{metalness:.7,roughness:.4})],
  med:[std(0xffffff,{map:medTop,roughness:.45}),std(0xeeeeea,{roughness:.45}),std(0xd8222a,{roughness:.5})],bandage:[std(0xf4efe4,{roughness:.9}),std(0xd8222a,{roughness:.6})]};
 KIT={G,M,ring,THREE};return KIT;}
function model(K,kind){const{G,M,THREE}=K,g=new THREE.Group();const add=(geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;g.add(o);return o;};
 if(kind==='ammo'){add(G.box,M.ammo[0],0,.25);add(G.lid,M.ammo[1],0,.54);add(G.handle,M.ammo[2],0,.58,0,0,0,0);for(const s of[-1,1])add(G.latch,M.ammo[2],s*.3,.42,.29);}
 else if(kind==='med'){const b=add(G.med,M.med[1],0,.18);b.material=[M.med[1],M.med[1],M.med[0],M.med[1],M.med[0],M.med[1]];add(G.handle,M.med[2],0,.37,0);}
 else{add(G.bandage,M.bandage[0],-.12,.11,0,Math.PI/2);add(G.bandage,M.bandage[0],.14,.11,.06,Math.PI/2,0,.3);add(G.wrap,M.bandage[1],-.12,.11,0,Math.PI/2);}
 return g;}
export function makeSupplies(THREE,scene,o={}){const K=kit(THREE),root=new THREE.Group();scene.add(root);const items=[];
 for(const s of o.spots||[]){const kind=s[3]||'ammo',D=SUPPLY[kind],g=new THREE.Group();g.position.set(s[0],s[1],s[2]);
  const m=model(K,kind);g.add(m);const col=new THREE.Color(D.col);
  const ring=new THREE.Mesh(K.G.ring,new THREE.MeshBasicMaterial({map:K.ring,color:col,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));ring.position.y=.04;ring.renderOrder=2;g.add(ring);
  const beam=new THREE.Mesh(K.G.beam,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.1,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));g.add(beam);
  root.add(g);items.push({kind,D,g,m,ring,beam,x:s[0],y:s[1],z:s[2],t:0,ph:items.length*1.7});}
 let time=0;
 return{items,root,
  update(dt,takers){time+=dt;for(const it of items){
    if(it.t>0){it.t-=dt;const k=Math.max(0,1-it.t/it.D.respawn);it.m.visible=false;it.beam.visible=false;it.ring.material.opacity=.15+.25*k;it.ring.scale.setScalar(.4+.6*k);if(it.t<=0){it.m.visible=it.beam.visible=true;it.ring.scale.setScalar(1);}continue;}
    it.m.position.y=.35+Math.sin(time*2.2+it.ph)*.1;it.m.rotation.y+=dt*.9;it.ring.material.opacity=.55+Math.sin(time*3+it.ph)*.2;it.beam.material.opacity=.07+Math.sin(time*2+it.ph)*.03;
    if(takers)for(const tk of takers){const p=tk.p;if(!p)continue;const dx=p.x-it.x,dz=p.z-it.z,dy=p.y-it.y;if(dx*dx+dz*dz>1.3||dy<-1.2||dy>2.4)continue;if(tk.take(it.kind,it)){it.t=it.D.respawn;if(o.onTake)o.onTake(it,tk);break;}}}},
  reset(){for(const it of items){it.t=0;it.m.visible=it.beam.visible=true;it.ring.scale.setScalar(1);}},
  dispose(){scene.remove(root);}};}
// farthest-point sampling over candidate points, seeded so the same map always gets the same layout
export function pickSpots(cands,n,minDist=8,seed=1){if(!cands.length)return[];let s=seed>>>0||1;const R=()=>(s=(s*16807)%2147483647)/2147483647;
 const out=[cands[Math.floor(R()*cands.length)]];while(out.length<n){let best=null,bd=-1;for(let i=0;i<cands.length;i+=1+Math.floor(R()*3)){const c=cands[i];let d=1e9;for(const q of out){const e=(c[0]-q[0])**2+(c[2]-q[2])**2;if(e<d)d=e;}if(d>bd){bd=d;best=c;}}if(!best||bd<minDist*minDist)break;out.push(best);}return out;}
export const kinds=(spots,cycle=['ammo','med','ammo','bandage'])=>spots.map((p,i)=>[p[0],p[1],p[2],cycle[i%cycle.length]]);
