// STORM ROYALE — lightning bolts that strike along the storm wall: jagged, branching ribbons (billboarded toward the
// camera when they spawn) that flash white-violet and fade in a fraction of a second. A small pool, reused.
import * as THREE from '../vendor/three.module.min.js';

const V=THREE.Vector3;
export function makeBolts(scene,n=4){const mat=new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,2.2,4.2),transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
 const pool=[];for(let i=0;i<n;i++){const g=new THREE.BufferGeometry();const m=new THREE.Mesh(g,mat.clone());m.visible=false;m.frustumCulled=false;scene.add(m);pool.push({m,g,t:0});}
 const pts=[],tv=new V(),side=new V(),up=new V();
 // one jagged path from a to b, with a few side forks; returns quads (two triangles per segment)
 function ribbon(out,a,b,w,seg,cam,depth){let prev=a.clone();const dir=new V().subVectors(b,a),L=dir.length();
  for(let i=1;i<=seg;i++){const t=i/seg,p=new V().lerpVectors(a,b,t);if(i<seg){p.x+=(Math.random()-.5)*L*.09;p.z+=(Math.random()-.5)*L*.09;p.y+=(Math.random()-.5)*L*.02;}
   up.subVectors(p,prev);tv.subVectors(cam,prev);side.crossVectors(up,tv).normalize().multiplyScalar(w*(1-t*.5));
   out.push(prev.x-side.x,prev.y-side.y,prev.z-side.z,prev.x+side.x,prev.y+side.y,prev.z+side.z,p.x+side.x,p.y+side.y,p.z+side.z,
    prev.x-side.x,prev.y-side.y,prev.z-side.z,p.x+side.x,p.y+side.y,p.z+side.z,p.x-side.x,p.y-side.y,p.z-side.z);
   if(depth<2&&i<seg-1&&Math.random()<.28){const end=p.clone().add(new V((Math.random()-.5)*L*.35,-L*(.15+Math.random()*.2),(Math.random()-.5)*L*.35));ribbon(out,p,end,w*.5,4,cam,depth+1);}
   prev=p;}}
 return{
  // strike at ground point (x,y,z) seen from cam (THREE.Vector3)
  strike(x,y,z,cam,h=140){const b=pool.find(p=>p.t<=0)||pool[0];const out=[];ribbon(out,new V(x+(Math.random()-.5)*20,y+h,z+(Math.random()-.5)*20),new V(x,y,z),1.1,14,cam,0);
   b.g.setAttribute('position',new THREE.Float32BufferAttribute(out,3));b.g.computeBoundingSphere();b.t=.32;b.m.visible=true;return b;},
  update(dt){for(const b of pool){if(b.t<=0)continue;b.t-=dt;const k=Math.max(0,b.t/.32);b.m.material.opacity=k>.7?1:(Math.random()<.5?k:k*.3);if(b.t<=0)b.m.visible=false;}},
  clear(){for(const b of pool){b.t=0;b.m.visible=false;}}};}
