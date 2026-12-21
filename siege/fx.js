// FORTRESS BREACH — effects: additive sparks, soft lit dust/smoke (vision-blocking smoke clouds), tracers, bullet-hole decals,
// scorch marks, flash lights, pooled instanced wall debris with physics, electric arcs.
import * as THREE from '../vendor/three.module.min.js';
const V=THREE.Vector3;

class Points{constructor(scene,n,additive,tex){this.n=n;this.add=additive;this.p=new Float32Array(n*3);this.v=new Float32Array(n*3);this.c=new Float32Array(n*4);this.oc=new Float32Array(n*3);this.s=new Float32Array(n);this.os=new Float32Array(n);this.gr=new Float32Array(n);
  this.life=new Float32Array(n);this.max=new Float32Array(n);this.g=new Float32Array(n);this.drag=new Float32Array(n);this.rot=new Float32Array(n);this.al=new Float32Array(n);this.fi=new Float32Array(n);this.i=0;this.fy=new Float32Array(n).fill(-99);this.flo=new Float32Array(n);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(this.p,3).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('color',new THREE.BufferAttribute(this.c,4).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('size',new THREE.BufferAttribute(this.s,1).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('rot',new THREE.BufferAttribute(this.rot,1).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('fy',new THREE.BufferAttribute(this.fy,1).setUsage(THREE.DynamicDrawUsage));
  this.U={uScale:{value:500},uTex:{value:tex},uFog:{value:new THREE.Color()},uFogD:{value:.01},uMax:{value:1400},uLit:{value:new THREE.Color(1,1,1)}};
  this.pts=new THREE.Points(geo,new THREE.ShaderMaterial({uniforms:this.U,transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
   vertexShader:'attribute float size;attribute float rot;attribute float fy;attribute vec4 color;uniform float uScale,uMax;varying vec4 vC;varying float vR,vD,vY,vS,vF;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vC=color;vR=rot;vD=-mv.z;vY=position.y;vS=size;vF=fy;gl_PointSize=min(uMax,size*uScale/max(.05,-mv.z));gl_Position=projectionMatrix*mv;}',
   fragmentShader:additive?'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d);gl_FragColor=vec4(vC.rgb*a*vC.a,1.);}'
    :'uniform sampler2D uTex;uniform vec3 uFog,uLit;uniform float uFogD;varying vec4 vC;varying float vR,vD,vY,vS,vF;void main(){vec2 q=gl_PointCoord;vec2 p=q-.5;float c=cos(vR),s=sin(vR);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y)+.5;vec4 t=texture2D(uTex,p);float f=1.-exp(-uFogD*uFogD*vD*vD);float near=smoothstep(.15,1.2,vD);float wy=vY-(q.y-.5)*vS;float soft=vF>-50.?smoothstep(vF-.02,vF+.55,wy):1.;float lit=1.12-.42*q.y+.12*(t.a-.5);gl_FragColor=vec4(mix(vC.rgb*lit*uLit,uFog,f),t.a*vC.a*2.4*near*soft);}'}));
  this.pts.frustumCulled=false;this.pts.renderOrder=additive?4:3;scene.add(this.pts);this.geo=geo;}
 emit(x,y,z,vx,vy,vz,r,g,b,size,life,grav=0,drag=0,grow=0,alpha=1,fadeIn=0){const i=this.i;this.i=(i+1)%this.n;this.p[i*3]=x;this.p[i*3+1]=y;this.p[i*3+2]=z;this.v[i*3]=vx;this.v[i*3+1]=vy;this.v[i*3+2]=vz;this.oc[i*3]=r;this.oc[i*3+1]=g;this.oc[i*3+2]=b;this.os[i]=size;this.life[i]=this.max[i]=life;this.g[i]=grav;this.drag[i]=drag;this.gr[i]=grow;this.rot[i]=Math.random()*6.28;this.al[i]=alpha;this.fi[i]=fadeIn;this.fy[i]=this.nextFy;this.nextFy=-99;this.flo[i]=this.nextFloor;return i;}
 burst(p,n,speed,col,size,life,o={}){for(let k=0;k<n;k++){let dx=Math.random()*2-1,dy=Math.random()*2-1,dz=Math.random()*2-1;const l=Math.hypot(dx,dy,dz)||1;dx/=l;dy/=l;dz/=l;if(o.dir){const s=o.spread??.6;dx=dx*s+o.dir.x;dy=dy*s+o.dir.y;dz=dz*s+o.dir.z;}if(o.up)dy=Math.abs(dy);const sp=speed*(.3+Math.random()*.7);
  const c=Array.isArray(col)?col[Math.random()*col.length|0]:col;this.nextFloor=o.floor??-50;this.emit(p.x+(o.jx?(Math.random()-.5)*o.jx:0),p.y+(o.jy?(Math.random()-.5)*o.jy:0),p.z+(o.jz?(Math.random()-.5)*o.jz:0),dx*sp,dy*sp,dz*sp,c.r,c.g,c.b,size*(.5+Math.random()*.8),life*(.5+Math.random()*.6),o.grav??0,o.drag??1.5,o.grow??0,o.alpha??1,o.fadeIn??0);}}
 update(dt){const{p,v,c,oc,s,os,life,max,g,drag,gr,al,fi,flo}=this;const add=this.add;for(let i=0;i<this.n;i++){if(life[i]<=0){if(s[i]!==0)s[i]=0;continue;}life[i]-=dt;const k=Math.max(0,life[i]/max[i]),dr=Math.exp(-drag[i]*dt);
   v[i*3]*=dr;v[i*3+1]=v[i*3+1]*dr-g[i]*dt;v[i*3+2]*=dr;p[i*3]+=v[i*3]*dt;p[i*3+1]+=v[i*3+1]*dt;p[i*3+2]+=v[i*3+2]*dt;if(g[i]>0&&p[i*3+1]<flo[i]+.02){p[i*3+1]=flo[i]+.02;v[i*3+1]*=-.3;v[i*3]*=.6;v[i*3+2]*=.6;}
   if(add){const f=k*k;c[i*4]=oc[i*3]*f;c[i*4+1]=oc[i*3+1]*f;c[i*4+2]=oc[i*3+2]*f;c[i*4+3]=1;s[i]=os[i]*(.4+.6*k);}
   else{const age=max[i]-life[i];const fin=fi[i]>0?Math.min(1,age/fi[i]):Math.min(1,(1-k)*8);const fout=Math.min(1,life[i]/Math.min(2.2,max[i]*.35));c[i*4]=oc[i*3];c[i*4+1]=oc[i*3+1];c[i*4+2]=oc[i*3+2];c[i*4+3]=al[i]*fin*fout;os[i]+=gr[i]*dt;s[i]=os[i];this.rot[i]+=dt*.12;}}
  const A=this.geo.attributes;A.position.needsUpdate=A.color.needsUpdate=A.size.needsUpdate=A.rot.needsUpdate=true;}
 clear(){this.life.fill(0);this.s.fill(0);this.geo.attributes.size.needsUpdate=true;}}
Points.prototype.nextFy=-99;Points.prototype.nextFloor=-50;

class Tracers{constructor(scene,n=96){this.n=n;this.list=[];const g=new THREE.BoxGeometry(.014,.014,1);g.translate(0,0,-.5);
  this.mesh=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(5,3.6,1.8),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),n);this.mesh.frustumCulled=false;this.mesh.count=0;scene.add(this.mesh);this.m=new THREE.Matrix4();this.q=new THREE.Quaternion();this.z=new V(0,0,-1);this.t=new V();this.sc=new V();}
 fire(a,b,speed=360,len=2.6){if(this.list.length>=this.n)this.list.shift();const d=new V().subVectors(b,a),dist=d.length();if(dist<1.5)return;d.divideScalar(dist);this.list.push({a:a.clone(),d,dist,t:0,speed,len:Math.min(len,dist)});}
 update(dt){let k=0;for(let i=this.list.length-1;i>=0;i--){const t=this.list[i];t.t+=dt*t.speed;if(t.t-t.len>t.dist)this.list.splice(i,1);}
  for(const t of this.list){const head=Math.min(t.dist,t.t),tail=Math.max(0,t.t-t.len),L=head-tail;if(L<=.01)continue;this.q.setFromUnitVectors(this.z,t.d);this.m.compose(this.t.copy(t.a).addScaledVector(t.d,head),this.q,this.sc.set(1,1,L));this.mesh.setMatrixAt(k++,this.m);}
  this.mesh.count=k;this.mesh.instanceMatrix.needsUpdate=true;}
 clear(){this.list.length=0;this.mesh.count=0;}}

class Decals{constructor(scene,tex,n,size,o={}){this.n=n;this.i=0;const m=new THREE.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,roughness:.95,color:o.color||0xffffff});
  this.mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(size,size),m,n);this.mesh.count=0;this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;scene.add(this.mesh);this.m=new THREE.Matrix4();this.q=new THREE.Quaternion();this.q2=new THREE.Quaternion();this.Z=new V(0,0,1);this.sv=new V();this.pv=new V();this.own=new Array(n);}
 add(p,n,s=1,owner=null){const i=this.i;this.i=(i+1)%this.n;this.q.setFromUnitVectors(this.Z,n);this.q2.setFromAxisAngle(this.Z,Math.random()*6.28);this.q.multiply(this.q2);this.m.compose(this.pv.copy(p).addScaledVector(n,.006),this.q,this.sv.set(s,s,s));this.mesh.setMatrixAt(i,this.m);this.own[i]={x:p.x,y:p.y,z:p.z,o:owner};this.mesh.count=Math.max(this.mesh.count,i+1);this.mesh.instanceMatrix.needsUpdate=true;}
 // remove decals that sat on cells that no longer exist (holes punched through them)
 cull(test){let ch=false;for(let i=0;i<this.mesh.count;i++){const o=this.own[i];if(o&&o.o&&!test(o)){this.m.makeScale(0,0,0);this.mesh.setMatrixAt(i,this.m);this.own[i]=null;ch=true;}}if(ch)this.mesh.instanceMatrix.needsUpdate=true;}
 clear(){this.mesh.count=0;this.i=0;this.own.fill(null);}}

// instanced chunks of wall: tumble, bounce on floors, settle, shrink away
class Debris{constructor(scene,L,n=520){this.L=L;this.n=n;this.i=0;const g=new THREE.BoxGeometry(1,1,1);this.mesh=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:.9,metalness:0}),n);this.mesh.castShadow=false;this.mesh.receiveShadow=true;this.mesh.frustumCulled=false;this.mesh.count=n;
  this.d=Array.from({length:n},()=>({life:0,p:new V(),v:new V(),r:new THREE.Euler(),w:new V(),s:new V(),rest:0}));this.m=new THREE.Matrix4();this.q=new THREE.Quaternion();this.c=new THREE.Color();this.zero=new THREE.Matrix4().makeScale(0,0,0);
  for(let i=0;i<n;i++){this.mesh.setMatrixAt(i,this.zero);this.mesh.setColorAt(i,this.c.setRGB(1,1,1));}scene.add(this.mesh);this.active=0;}
 spawn(p,v,size,col,life=9,shape){const i=this.i;this.i=(i+1)%this.n;const d=this.d[i];d.life=life;d.p.copy(p);d.v.copy(v);d.r.set(Math.random()*6,Math.random()*6,Math.random()*6);d.w.set((Math.random()-.5)*14,(Math.random()-.5)*14,(Math.random()-.5)*14);
  if(shape)d.s.set(shape[0],shape[1],shape[2]);else d.s.set(size*(.6+Math.random()*.8),size*(.3+Math.random()*.5),size*(.5+Math.random()*.8));d.rest=0;d.floor=this.L.groundAt(p.x,p.z,p.y);this.mesh.setColorAt(i,this.c.setRGB(col[0],col[1],col[2]));this.mesh.instanceColor.needsUpdate=true;}
 update(dt){let any=false;for(let i=0;i<this.n;i++){const d=this.d[i];if(d.life<=0)continue;any=true;d.life-=dt;
   if(d.rest<1){d.v.y-=13*dt;d.p.addScaledVector(d.v,dt);d.r.x+=d.w.x*dt;d.r.y+=d.w.y*dt;d.r.z+=d.w.z*dt;const fl=d.floor+d.s.y*.5;if(d.p.y<fl){d.p.y=fl;d.v.y*=-.28;d.v.x*=.55;d.v.z*=.55;d.w.multiplyScalar(.5);if(Math.abs(d.v.y)<.6){d.rest+=dt*4;d.v.set(0,0,0);d.w.set(0,0,0);d.r.x=Math.round(d.r.x/1.57)*1.57;d.r.z=Math.round(d.r.z/1.57)*1.57;}}}
   const k=d.life<1.2?d.life/1.2:1;this.q.setFromEuler(d.r);this.m.compose(d.p,this.q,new V(d.s.x*k,d.s.y*k,d.s.z*k));this.mesh.setMatrixAt(i,d.life<=0?this.zero:this.m);}
  if(any||this.was)this.mesh.instanceMatrix.needsUpdate=true;this.was=any;}
 clear(){for(const d of this.d)d.life=0;for(let i=0;i<this.n;i++)this.mesh.setMatrixAt(i,this.zero);this.mesh.instanceMatrix.needsUpdate=true;}}

export class FX{
 constructor(scene,TX,L){this.scene=scene;this.L=L;this.sparks=new Points(scene,2600,true);this.smoke=new Points(scene,1800,false,TX.puff);this.tracers=new Tracers(scene);
  this.holes=new Decals(scene,TX.decal,360,.11);this.scorch=new Decals(scene,TX.scorch,30,2.6);this.debris=new Debris(scene,L);this.splinters=new Debris(scene,L,300);this.trickles=[];
  this.lights=[0,1,2].map(()=>{const l=new THREE.PointLight(0xffb060,0,14,1.8);scene.add(l);return l;});this.li=0;this.clouds=[];}
 flash(p,col,int,dist=14){const l=this.lights[this.li];this.li=(this.li+1)%this.lights.length;l.position.copy(p);l.color.set(col);l.intensity=int;l.distance=dist;}
 impact(p,n,mat,big=1,owner){const dust=mat==='wood'?new THREE.Color(.42,.33,.22):mat==='metal'?new THREE.Color(.35,.35,.37):mat==='plaster'?new THREE.Color(.7,.68,.64):mat==='glass'?new THREE.Color(.6,.65,.7):new THREE.Color(.45,.42,.38);
  this.smoke.burst(p,2,1.4*big,dust.multiplyScalar(.5),.26*big,.8,{dir:n,spread:.8,drag:3,grow:.8,alpha:.4});
  if(mat==='metal'||Math.random()<.35)this.sparks.burst(p,mat==='metal'?7:3,6,[new THREE.Color(3,2.2,1),new THREE.Color(2.4,1.4,.5)],.05,.25,{dir:n,spread:.9,grav:9,drag:1,floor:p.y-3});
  if(mat!=='glass'&&mat!=='dirt')this.holes.add(p,n,.7+Math.random()*.5,owner);}
 blood(p,d){this.sparks.burst(p,6,3,new THREE.Color(.45,.02,.02),.09,.35,{dir:d,spread:.6,grav:8,floor:p.y-2});this.smoke.burst(p,3,1.2,new THREE.Color(.35,.03,.03),.22,.5,{dir:d,spread:.5,drag:3,grow:.6,alpha:.7});}
 muzzle(p,d,big=1){this.sparks.burst(p,4,5*big,[new THREE.Color(3,2,.8)],.06,.08,{dir:d,spread:.5,drag:4});this.smoke.emit(p.x,p.y,p.z,d.x*.6,d.y*.6+.15,d.z*.6,.5,.5,.5,.16*big,.6,0,2,.7,.28);this.flash(p,0xffb060,6*big,9);}
 // wall chunks: cells = [{x,y,z}], col rgb, nrm push direction (both sides)
 wallBurst(cells,col,nrm,force=1,dustCol,kind){const n=cells.length;const step=Math.max(1,Math.floor(n/70));for(let i=0;i<n;i+=step){const c=cells[i];const s=Math.random()<.5?1:-1;const f=force*(1.2+Math.random()*2.8);
   this.debris.spawn(new V(c.x,c.y,c.z),new V(nrm.x*f*s+(Math.random()-.5)*2,Math.random()*2.2+.4,nrm.z*f*s+(Math.random()-.5)*2),.07+Math.random()*.13,col,14+Math.random()*10);}
  // splinters: studs and laths in drywall, boards in barricades and timber walls; thin plaster flakes; steel slivers from cut plate
  const wood=kind!=='rein';const sp=Math.min(46,(n*(kind==='bar'||kind==='hatch'?1.2:kind==='ext'?.7:.45))|0);const wc=kind==='rein'?[.5,.52,.56]:kind==='ext'?[.5,.36,.24]:[.62,.46,.3];
  for(let j=0;j<sp;j++){const c=cells[(Math.random()*n)|0];const s=Math.random()<.5?1:-1;const f=force*(1.5+Math.random()*3.5);const L=wood?.12+Math.random()*.34:.05+Math.random()*.12,T=wood?.012+Math.random()*.02:.006;
   const k=.8+Math.random()*.4;this.splinters.spawn(new V(c.x,c.y,c.z),new V(nrm.x*f*s+(Math.random()-.5)*2.6,Math.random()*2.8+.3,nrm.z*f*s+(Math.random()-.5)*2.6),0,[wc[0]*k,wc[1]*k,wc[2]*k],12+Math.random()*10,[T,T*1.3,L]);}
  if(kind==='soft'||kind==='ext')for(let j=0;j<Math.min(24,n/3);j++){const c=cells[(Math.random()*n)|0];const s=Math.random()<.5?1:-1;const f=force*(1+Math.random()*2);
   this.splinters.spawn(new V(c.x,c.y,c.z),new V(nrm.x*f*s+(Math.random()-.5)*2,Math.random()*1.5,nrm.z*f*s+(Math.random()-.5)*2),0,kind==='soft'?[.86,.84,.8]:[.62,.36,.28],10+Math.random()*8,[.05+Math.random()*.08,.008,.04+Math.random()*.08]);}
  if(n>=6){let x=0,y=0,z=0,top=-1e9;for(const c of cells){x+=c.x;y+=c.y;z+=c.z;top=Math.max(top,c.y);}this.trickles.push({cells,n:nrm.clone(),t:n>30?6:3.5,col:dustCol||new THREE.Color(.6,.58,.54),top});
   // lingering dust: a slow, pale cloud that hangs in the breach and drifts down
   const dc2=(dustCol||new THREE.Color(.6,.58,.54)).clone().multiplyScalar(.7);for(let j=0;j<Math.min(12,n/5);j++){const c=cells[(Math.random()*n)|0];const s=Math.random()<.5?1:-1;
    this.smoke.emit(c.x,c.y,c.z,nrm.x*s*(.3+Math.random()*.6),-.05+Math.random()*.15,nrm.z*s*(.3+Math.random()*.6),dc2.r,dc2.g,dc2.b,.9+Math.random()*.8,5+Math.random()*4,0,.9,.35,.32,.6);}}
  const dc=dustCol||new THREE.Color(.6,.58,.54);const k=Math.min(10,2+n/8)|0;for(let j=0;j<k;j++){const c=cells[(Math.random()*n)|0];const s=Math.random()<.5?1:-1;this.smoke.emit(c.x,c.y,c.z,(Math.random()-.5)*1.2+nrm.x*s*1.1,Math.random()*.4,(Math.random()-.5)*1.2+nrm.z*s*1.1,dc.r*.45,dc.g*.45,dc.b*.45,.35+Math.random()*.45,1.6+Math.random()*1.2,-.03,1.4,.5,.22);}}
 explosion(p,big=1){this.sparks.burst(p,90*big,18*big,[new THREE.Color(3.4,2.2,.8),new THREE.Color(2.8,1.2,.3),new THREE.Color(3,3,2.4)],.4,.5,{drag:2.6,grav:3});
  this.sparks.burst(p,30,14,[new THREE.Color(2.4,1.5,.6)],.06,1.1,{up:true,grav:12,drag:.6,floor:this.L.groundAt(p.x,p.z,p.y)});
  this.smoke.burst(p,14*big,4,[new THREE.Color(.11,.1,.1),new THREE.Color(.18,.17,.16)],1.1,2.6,{up:true,drag:1.8,grow:1.1,alpha:.55,grav:-.3});this.flash(p,0xffa040,90*big,20);}
 emp(p){this.sparks.burst(p,80,10,[new THREE.Color(.6,1.6,3.4),new THREE.Color(1.6,2.4,3.6)],.12,.4,{drag:3});for(let i=0;i<24;i++){const a=i/24*6.28;this.sparks.emit(p.x,p.y,p.z,Math.cos(a)*9,0,Math.sin(a)*9,.5,1.2,3,.25,.45,0,1.2);}this.flash(p,0x60a0ff,60,14);}
 zap(p){for(let i=0;i<30;i++)this.sparks.emit(p.x+(Math.random()-.5)*.6,p.y+Math.random()*1.6,p.z+(Math.random()-.5)*.6,(Math.random()-.5)*2,(Math.random()-.5)*2,(Math.random()-.5)*2,.8,1.4,3.4,.06,.2,0,2);this.flash(p,0x80b0ff,25,6);}
 cut(p,n){this.sparks.burst(p,6,7,[new THREE.Color(4,2.4,.6),new THREE.Color(4,3.4,1.6)],.05,.5,{dir:n,spread:1.2,grav:9,drag:.6,floor:this.L.groundAt(p.x,p.z,p.y)});if(Math.random()<.3)this.smoke.emit(p.x,p.y,p.z,n.x*.3,.4,n.z*.3,.3,.28,.26,.3,1.4,0,1,.5,.4);}
 smokeCloud(p,dur=13){const c={x:p.x,y:p.y,z:p.z,r:0,R:3.8,t:0,dur};const base=new THREE.Color(.62,.64,.68);
  for(let i=0;i<60;i++){const small=i<20;const a=Math.random()*6.28,rr=small?1+Math.random()*2.8:Math.sqrt(Math.random())*3;const size=small?1.1+Math.random()*.6:2+Math.random()*1.4;
   const h=small?.45+Math.random()*.4:size*.38+Math.random()*Math.max(.2,2.2-rr*.45);const shade=.6+Math.min(1,h/3)*.38+Math.random()*.06;
   this.smoke.nextFy=p.y;this.smoke.emit(p.x+Math.cos(a)*rr*.2,p.y+h*.4,p.z+Math.sin(a)*rr*.2,Math.cos(a)*rr*1.1,h*.5+.1,Math.sin(a)*rr*1.1,base.r*shade,base.g*shade,base.b*shade,size,dur+Math.random()*1.5,0,1.3,.1,.92,.9);}
  this.clouds.push(c);return c;}
 update(dt,fog,lit){this.sparks.update(dt);this.smoke.update(dt);this.tracers.update(dt);this.debris.update(dt);this.splinters.update(dt);
  for(let i=this.trickles.length-1;i>=0;i--){const t=this.trickles[i];t.t-=dt;if(t.t<=0){this.trickles.splice(i,1);continue;}if(Math.random()<dt*14*Math.min(1,t.t)){const c=t.cells[(Math.random()*t.cells.length)|0];const s=Math.random()<.5?1:-1;
    this.smoke.emit(c.x+t.n.x*s*.1,c.y,c.z+t.n.z*s*.1,(Math.random()-.5)*.1,-.35-Math.random()*.3,(Math.random()-.5)*.1,t.col.r*.8,t.col.g*.8,t.col.b*.8,.08+Math.random()*.1,1.6,0,.2,.12,.5,.1);
    if(Math.random()<.4)this.sparks.emit(c.x,c.y,c.z,(Math.random()-.5)*.3,-.2,(Math.random()-.5)*.3,t.col.r*.25,t.col.g*.25,t.col.b*.25,.02,1.2,6,.2);}}if(fog){this.smoke.U.uFog.value.copy(fog.color);this.smoke.U.uFogD.value=fog.density;}if(lit)this.smoke.U.uLit.value.copy(lit);
  for(const l of this.lights)l.intensity*=Math.exp(-dt*22);
  for(let i=this.clouds.length-1;i>=0;i--){const c=this.clouds[i];c.t+=dt;c.r=Math.min(c.R,c.t*5)*(c.t>c.dur-1.5?Math.max(0,(c.dur-c.t)/1.5):1);if(c.t>c.dur+1)this.clouds.splice(i,1);}}
 smokeBlocks(ax,ay,az,bx,by,bz){for(const c of this.clouds){if(c.r<1)continue;const R=c.r*.92,cy=c.y+1.1;const dx=bx-ax,dy=by-ay,dz=bz-az,L2=dx*dx+dy*dy+dz*dz;let t=((c.x-ax)*dx+(cy-ay)*dy+(c.z-az)*dz)/L2;t=Math.max(0,Math.min(1,t));
   const px=ax+dx*t-c.x,py=(ay+dy*t-cy)*1.3,pz=az+dz*t-c.z;if(px*px+py*py+pz*pz<R*R)return true;}return false;}
 inSmoke(x,y,z){for(const c of this.clouds){const dx=x-c.x,dy=(y-c.y-1.1)*1.3,dz=z-c.z;if(dx*dx+dy*dy+dz*dz<(c.r*.85)**2)return Math.min(1,(c.r*.85-Math.sqrt(dx*dx+dy*dy+dz*dz))/1.2);}return 0;}
 clear(){this.sparks.clear();this.smoke.clear();this.tracers.clear();this.holes.clear();this.scorch.clear();this.debris.clear();this.splinters.clear();this.trickles.length=0;this.clouds.length=0;}}
