// RIVERTOWN — traffic: instanced cars, vans and buses that follow the road network on smooth lane curves (right-hand
// traffic), more of them as towns grow and at rush hour, slower on jammed streets, with head and tail lights at night.
// Plus a few boats on the river and the bay.
import * as THREE from '../vendor/three.module.min.js';
import {W,H,N,idx,inb,wx,wz} from './map.js';
import {ROAD} from './defs.js';
import {Geo} from './geo.js';
import {clamp} from './util.js';

const S=[[0,-1],[1,0],[0,1],[-1,0]],LANE=.13;
const COLS=['#e8604c','#3f78c0','#f4f2ec','#3a3f48','#f0b43c','#5aa06a','#d0507a','#8fb8d8','#c9c2b6','#ff4d00','#6a5acd','#f4f2ec'];
function carGeo(L,Wd,Hh,cab,bus){const g=new Geo();g.box(-Wd/2,.025,-L/2,Wd/2,.025+Hh,L/2,'#ffffff');
 if(bus)g.box(-Wd/2+.004,.025+Hh*.45,-L/2+.01,Wd/2-.004,.025+Hh*.85,L/2-.01,'#cfe0ee');
 else g.box(-Wd/2+.008,.025+Hh,-L*cab/2-.01,Wd/2-.008,.025+Hh*1.65,L*cab/2-.03,'#ffffff');
 for(const z of[-L*.32,L*.32])for(const x of[-Wd/2,Wd/2])g.box(x-.006,0,z-.022,x+.006,.045,z+.022,'#2a2a30');return g.geometry();}
function lightGeo(L,Wd,y){const g=new Geo();for(const x of[-Wd*.32,Wd*.32]){g.box(x-.012,y,L/2,x+.012,y+.014,L/2+.004,'#fff6d8');g.box(x-.012,y,-L/2-.004,x+.012,y+.014,-L/2,'#ff2a1a');}return g.geometry();}

export class Traffic{
 constructor(sim,scene){this.sim=sim;this.cars=[];this.max=200;this.t=0;
  const kinds=[[.2,.1,.05,.55,0],[.25,.11,.075,.45,0],[.38,.12,.09,1,1]];this.kinds=kinds;
  this.bodyMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.1});
  this.lightMat=new THREE.MeshBasicMaterial({vertexColors:true});
  this.im=kinds.map(k=>{const m=new THREE.InstancedMesh(carGeo(k[0],k[1],k[2],k[3],k[4]),this.bodyMat,400);m.count=0;m.castShadow=true;m.frustumCulled=false;scene.add(m);return m;});
  this.lm=kinds.map(k=>{const m=new THREE.InstancedMesh(lightGeo(k[0],k[1],.04),this.lightMat,400);m.count=0;m.frustumCulled=false;scene.add(m);return m;});
  // boats
  this.boats=[];const bm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6});
  for(let k=0;k<3;k++){const g=new Geo();g.box(-.09,-.03,-.24,.09,.05,.24,k===1?'#e8604c':'#f4f2ec');g.box(-.06,.05,-.1,.06,.13,.08,k===1?'#f4f2ec':'#3f78c0');g.cone(0,-.03,.24,.09,.12,4,'#f4f2ec');
   const m=new THREE.Mesh(g.geometry(),bm);m.castShadow=true;scene.add(m);this.boats.push({m,z:k*14+3,dir:k%2?1:-1,v:.5+k*.12});}
  // wakes
  this.M=new THREE.Matrix4();this.q=new THREE.Quaternion();this.p=new THREE.Vector3();this.sc=new THREE.Vector3(1,1,1);this.Y=new THREE.Vector3(0,1,0);this.c=new THREE.Color();}
 clear(){this.cars.length=0;}
 roads(i,from){const s=this.sim,x=i%W,z=(i/W)|0,o=[];for(let k=0;k<4;k++){if(k===from)continue;const X=x+S[k][0],Z=z+S[k][1];if(!inb(X,Z)){if(s.map.entries.includes(i)&&S[k][1]===0)o.push(k);continue;}if(s.type[idx(X,Z)]===ROAD)o.push(k);}return o;}
 spawn(o){const s=this.sim,list=this.roadList[o];if(!list||!list.length)return;
  let i,from;if(Math.random()<.3&&s.type[s.map.entries[o]]===ROAD){i=s.map.entries[o];from=o===0?3:1;}else{i=list[(Math.random()*list.length)|0];from=(Math.random()*4)|0;}
  const opts=this.roads(i,from);const to=opts.length?opts[(Math.random()*opts.length)|0]:from;
  const r=Math.random(),kind=r<.08?2:r<.26?1:0;this.cars.push({o,i,from,to,t:Math.random()*.5,v:.9+Math.random()*.4,kind,col:COLS[(Math.random()*COLS.length)|0],fade:0});}
 pos(c,u,out){const x=wx(c.i%W),z=wz((c.i/W)|0),F=S[c.from],T=S[c.to];const din=[-F[0],-F[1]],dout=T;const rin=[-din[1],din[0]],rout=[-dout[1],dout[0]];
  const p0=[x+F[0]*.5+rin[0]*LANE,z+F[1]*.5+rin[1]*LANE],p2=[x+T[0]*.5+rout[0]*LANE,z+T[1]*.5+rout[1]*LANE],p1=[x+(rin[0]+rout[0])*LANE,z+(rin[1]+rout[1])*LANE];
  if(c.from===c.to){p1[0]=x+F[0]*.1;p1[1]=z+F[1]*.1;}
  const a=1-u;out[0]=a*a*p0[0]+2*a*u*p1[0]+u*u*p2[0];out[1]=a*a*p0[1]+2*a*u*p1[1]+u*u*p2[1];
  out[2]=2*a*(p1[0]-p0[0])+2*u*(p2[0]-p1[0]);out[3]=2*a*(p1[1]-p0[1])+2*u*(p2[1]-p1[1]);}
 update(dt,tod,night,quality){const s=this.sim;this.t+=dt;this.max=[60,140,240][quality]??140;
  // road lists per town (connected roads only), refreshed now and then
  if(!this.roadList||this.t-(this.rlT||0)>1.5){this.rlT=this.t;this.roadList=[[],[]];for(let i=0;i<N;i++)if(s.type[i]===ROAD&&s.rconn[i]){const o=s.map.own[i];if(o>=0)this.roadList[o].push(i);else this.roadList[(i%W)<W/2?0:1].push(i);}}
  const h=tod*24,rush=1+.8*Math.exp(-((h-8.2)**2)/1.4)+.8*Math.exp(-((h-17.8)**2)/1.6)-(h<5||h>23?.5:0);
  const want=[0,0];for(let o=0;o<2;o++){const C=s.cities[o];want[o]=Math.min(this.max/2,Math.round((this.roadList[o].length?4:0)+C.pop/22*rush+this.roadList[o].length*.05));}
  const have=[0,0];for(const c of this.cars)have[c.o]++;
  for(let o=0;o<2;o++)if(have[o]<want[o]&&Math.random()<dt*12)this.spawn(o);
  const out=[0,0,0,0],cnt=[0,0,0];
  for(let k=this.cars.length-1;k>=0;k--){const c=this.cars[k];
   if(s.type[c.i]!==ROAD){this.cars.splice(k,1);continue;}
   const jam=s.traffic[c.i]||0;c.t+=dt*c.v*(1.05-.55*clamp(jam-.3,0,1))*(c.kind===2?.75:1);
   if(have[c.o]>want[c.o]+2&&c.fade===0&&Math.random()<dt*.5)c.fade=.001;
   if(c.fade>0){c.fade+=dt*2;if(c.fade>=1){this.cars.splice(k,1);have[c.o]--;continue;}}
   while(c.t>=1){c.t-=1;const x=c.i%W,z=(c.i/W)|0,X=x+S[c.to][0],Z=z+S[c.to][1];
    if(!inb(X,Z)||s.type[idx(X,Z)]!==ROAD){c.fade=c.fade||.5;c.t=.999;break;}
    c.i=idx(X,Z);c.from=(c.to+2)%4;const opts=this.roads(c.i,c.from);
    // prefer going straight a bit
    let to=c.from;if(opts.length){const st=opts.indexOf((c.from+2)%4);to=st>=0&&Math.random()<.55?opts[st]:opts[(Math.random()*opts.length)|0];}c.to=to;}
   this.pos(c,c.t,out);const yaw=Math.atan2(out[2],out[3]);const sc=c.fade>0?1-c.fade:1;
   const water=s.map.terr[c.i]===1;this.p.set(out[0],water?0:.012,out[1]);this.q.setFromAxisAngle(this.Y,yaw);this.sc.setScalar(Math.max(.01,sc));this.M.compose(this.p,this.q,this.sc);
   const m=this.im[c.kind],n=cnt[c.kind]++;m.setMatrixAt(n,this.M);this.c.set(c.col);m.setColorAt(n,this.c);this.lm[c.kind].setMatrixAt(n,this.M);}
  for(let k=0;k<3;k++){this.im[k].count=cnt[k];this.im[k].instanceMatrix.needsUpdate=true;if(this.im[k].instanceColor)this.im[k].instanceColor.needsUpdate=true;this.lm[k].count=cnt[k];this.lm[k].instanceMatrix.needsUpdate=true;}
  const L=clamp((night-.1)/.5,0,1);this.lightMat.color.setRGB(.55+L*2.6,.55+L*2.4,.55+L*2.2);
  // boats ply the river down to the bay and back
  const m=s.map;for(const b of this.boats){b.z+=b.dir*b.v*dt;if(b.z>H-1.2){b.dir=-1;}if(b.z<.8){b.dir=1;}const z=clamp(b.z,0,H-.01);const ti=idx(clamp(Math.floor(m.cx(z)),0,W-1),Math.floor(z));b.y=(b.y??-.08)+(((s.type[ti]===ROAD)?-.26:-.08)-(b.y??-.08))*Math.min(1,dt*6);const cx=m.cx(z)+(b.dir>0?-.35:.35);
   const x=cx-W/2,zz=z-H/2;const dz=b.dir*.2,dx=(m.cx(z+dz)-m.cx(z));b.m.position.set(x,b.y+Math.sin(this.t*2+b.z)*.012,zz);b.m.rotation.y=Math.atan2(dx,dz);}}
}
