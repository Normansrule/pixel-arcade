// HARBOR PALS — particles and the battle move effects: water jets and waves, fireballs and kiln blasts, leaf storms, roots,
// lightning, thrown and falling rocks, wind rings, impact stars, buff auras and healing sparkles. play() returns the
// moment of impact so the battle can time the hit reaction, damage number and camera shake.
import * as THREE from '../vendor/three.module.min.js';
// Glows are flat additive cards. The ambient-occlusion pass (fx3d's GTAO) renders every Sprite and Mesh into its normal
// buffer, so a glow would darken a square of scenery around itself; that pass already skips points and lines, so mark them as such.
// (Only for meshes: three.js would draw a flagged Sprite as a point, so glow cards are real Points, see glowDot.)
export function noAO(o){o.isPoints=true;return o;}
const ONE_PT=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));
/** a soft additive glow that behaves like a Sprite (scale = world size) but is a single point, which the AO pass skips */
export function glowDot(map,col,o={}){const m=new THREE.PointsMaterial({map,color:col,size:1,sizeAttenuation:true,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:o.opacity??1,fog:false});
 const p=new THREE.Points(ONE_PT,m);p.frustumCulled=false;p.onBeforeRender=(r,sc,cam)=>{m.size=p.scale.x/Math.tan((cam.fov||50)*Math.PI/360);};return p;}
const V=THREE.Vector3,R=Math.random;
function tex(draw){const c=document.createElement('canvas');c.width=c.height=64;draw(c.getContext('2d'));return new THREE.CanvasTexture(c);}
export const DOT=()=>tex(x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});
export const LEAF=()=>tex(x=>{x.fillStyle='#fff';x.beginPath();x.moveTo(32,4);x.quadraticCurveTo(62,32,32,60);x.quadraticCurveTo(2,32,32,4);x.fill();x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=3;x.beginPath();x.moveTo(32,8);x.lineTo(32,56);x.stroke();});
export const STAR=()=>tex(x=>{x.fillStyle='#fff';x.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2-Math.PI/2,r=i%2?12:30;x.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r);}x.fill();});
export const HEART=()=>tex(x=>{x.fillStyle='#fff';x.beginPath();x.moveTo(32,54);x.bezierCurveTo(4,34,8,8,32,20);x.bezierCurveTo(56,8,60,34,32,54);x.fill();});
export class Particles{
 constructor(scene,n,map,additive){this.n=n;this.i=0;const g=new THREE.BufferGeometry();this.P=new Float32Array(n*3);this.Cc=new Float32Array(n*3);this.S=new Float32Array(n);this.A=new Float32Array(n);this.Ro=new Float32Array(n);
  g.setAttribute('position',new THREE.BufferAttribute(this.P,3));g.setAttribute('color',new THREE.BufferAttribute(this.Cc,3));g.setAttribute('size',new THREE.BufferAttribute(this.S,1));g.setAttribute('alpha',new THREE.BufferAttribute(this.A,1));g.setAttribute('rot',new THREE.BufferAttribute(this.Ro,1));
  this.v=new Float32Array(n*3);this.life=new Float32Array(n);this.max=new Float32Array(n);this.gr=new Float32Array(n);this.dr=new Float32Array(n);this.s0=new Float32Array(n);this.spin=new Float32Array(n);
  this.U={map:{value:map},scale:{value:600}};
  const m=new THREE.ShaderMaterial({uniforms:this.U,transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
   vertexShader:'attribute float size;attribute float alpha;attribute float rot;attribute vec3 color;varying vec3 vC;varying float vA;varying float vR;uniform float scale;void main(){vC=color;vA=alpha;vR=rot;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/-mv.z;gl_Position=projectionMatrix*mv;}',
   fragmentShader:'uniform sampler2D map;varying vec3 vC;varying float vA;varying float vR;void main(){vec2 p=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);p=mat2(c,-s,s,c)*p+.5;vec4 t=texture2D(map,p);if(t.a*vA<.01)discard;gl_FragColor=vec4(vC*t.rgb,t.a*vA);}'});
  this.pts=new THREE.Points(g,m);this.pts.frustumCulled=false;this.pts.renderOrder=5;scene.add(this.pts);this.g=g;}
 emit(p,v,col,size,life,grav=0,drag=0,spin=0){const i=this.i;this.i=(this.i+1)%this.n;this.P[i*3]=p.x;this.P[i*3+1]=p.y;this.P[i*3+2]=p.z;this.v[i*3]=v.x;this.v[i*3+1]=v.y;this.v[i*3+2]=v.z;
  this.Cc[i*3]=col.r;this.Cc[i*3+1]=col.g;this.Cc[i*3+2]=col.b;this.s0[i]=size;this.S[i]=size;this.life[i]=life;this.max[i]=life;this.gr[i]=grav;this.dr[i]=drag;this.A[i]=1;this.spin[i]=spin;this.Ro[i]=R()*6.3;}
 burst(p,n,spd,col,size,life,o={}){const c=col.isColor?col:new THREE.Color(col);for(let k=0;k<n;k++){const a=R()*6.283,u=o.up?R()*.8+.2:R()*2-1,r=Math.sqrt(1-u*u),s=spd*(.4+R()*.6);
  this.emit(new V(p.x+(R()-.5)*(o.spread||0),p.y+(R()-.5)*(o.spreadY||0),p.z+(R()-.5)*(o.spread||0)),new V(Math.cos(a)*r*s,u*s*(o.upk??1),Math.sin(a)*r*s),c,size*(.6+R()*.6),life*(.6+R()*.5),o.grav||0,o.drag||0,o.spin?(R()-.5)*o.spin:0);}}
 update(dt,h){this.U.scale.value=h;for(let i=0;i<this.n;i++){if(this.life[i]<=0){this.A[i]=0;continue;}this.life[i]-=dt;const k=i*3,d=Math.exp(-this.dr[i]*dt);this.v[k]*=d;this.v[k+1]=this.v[k+1]*d-this.gr[i]*dt;this.v[k+2]*=d;
  this.P[k]+=this.v[k]*dt;this.P[k+1]+=this.v[k+1]*dt;this.P[k+2]+=this.v[k+2]*dt;this.Ro[i]+=this.spin[i]*dt;const f=Math.max(0,this.life[i]/this.max[i]);this.A[i]=Math.min(1,f*2.2);this.S[i]=this.s0[i]*(.6+.4*f);}
  for(const n of['position','alpha','size','color','rot'])this.g.attributes[n].needsUpdate=true;}
 clear(){this.life.fill(0);this.A.fill(0);this.g.attributes.alpha.needsUpdate=true;}}

// jagged electric arc
class Bolt{constructor(scene){this.n=16;this.lines=[0xffffc0,0xffe040].map((c,i)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.n*3),3));const L=new THREE.Line(g,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:i?.6:1,fog:false}));L.visible=false;L.frustumCulled=false;L.renderOrder=6;scene.add(L);return L;});}
 set(a,b,on,j=.45){for(const L of this.lines){L.visible=on;if(!on)continue;const p=L.geometry.attributes.position;for(let i=0;i<this.n;i++){const t=i/(this.n-1),q=i&&i<this.n-1?j:0;p.setXYZ(i,a.x+(b.x-a.x)*t+(R()-.5)*q,a.y+(b.y-a.y)*t+(R()-.5)*q,a.z+(b.z-a.z)*t+(R()-.5)*q);}p.needsUpdate=true;}}}

export class VFX{
 constructor(scene){this.scene=scene;this.glow=new Particles(scene,1600,DOT(),true);this.puff=new Particles(scene,900,DOT(),false);this.leaf=new Particles(scene,300,LEAF(),false);this.star=new Particles(scene,300,STAR(),true);this.heart=new Particles(scene,80,HEART(),false);
  this.list=[];this.bolts=[new Bolt(scene),new Bolt(scene),new Bolt(scene)];
  this.orbM=new THREE.SpriteMaterial({map:DOT(),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false});
  this.rockG=new THREE.DodecahedronGeometry(.22,0);this.rockM=new THREE.MeshStandardMaterial({color:0x8a7c6a,roughness:.9,flatShading:true});
  this.ringG=new THREE.TorusGeometry(1,.06,6,32);this.spikeG=new THREE.ConeGeometry(.16,1.1,6).translate(0,.55,0);this.spikeM=new THREE.MeshStandardMaterial({color:0x5a8a3a,roughness:.8});}
 update(dt,h){const cur=this.list;this.list=[];for(const e of cur){e.t+=dt;if(e.f(e.t,dt)===false){e.end&&e.end();}else this.list.push(e);}for(const p of[this.glow,this.puff,this.leaf,this.star,this.heart])p.update(dt,h);}
 add(f,end){this.list.push({t:0,f,end});}
 orb(col,size){const s=glowDot(this.orbM.map,col);s.scale.setScalar(size);s.renderOrder=7;this.scene.add(s);return s;}
 ring(col,pos,axis){const m=noAO(new THREE.Mesh(this.ringG,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));m.position.copy(pos);if(axis)m.lookAt(pos.clone().add(axis));else m.rotation.x=Math.PI/2;this.scene.add(m);return m;}
 kill(o){this.scene.remove(o);o.material.dispose&&o.material.dispose();}
 impact(p,col,big=1){const c=new THREE.Color(col);this.glow.burst(p,Math.round(18*big),3.2*big,c,.35*big,.45,{drag:3});this.star.burst(p,Math.round(6*big),2.6*big,new THREE.Color(0xfff6c0),.32,.5,{drag:2,spin:8});
  const r=this.ring(col,p,null);r.rotation.x=0;r.lookAt(p.clone().add(new V(0,0,1)));this.add(t=>{const k=t/.35;r.scale.setScalar(.3+k*1.4*big);r.material.opacity=.8*(1-k);if(k>=1)return false;},()=>this.kill(r));}
 /** kind, from, to (world, centres of the two pals), colour. Returns seconds until impact. */
 play(kind,a,b,col,o={}){const c=new THREE.Color(col),dir=b.clone().sub(a),dist=dir.length();dir.normalize();const up=new V(0,1,0),side=new V().crossVectors(dir,up).normalize();
  switch(kind){
   case'jet':{const T=.5;this.add(t=>{if(t<T)for(let i=0;i<4;i++){const v=dir.clone().multiplyScalar(dist/.32).add(new V((R()-.5)*.6,(R()-.2)*.8,(R()-.5)*.6));this.glow.emit(a.clone().addScaledVector(dir,.3),v,c,.22,.34,2,0);this.puff.emit(a.clone().addScaledVector(dir,.3),v.clone().multiplyScalar(.95),new THREE.Color(0xe8f8ff),.12,.32,3,0);}if(t>T+.1)return false;});
    this.add(t=>{if(t>.42){this.puff.burst(b,26,3.2,new THREE.Color(0xe8f8ff),.22,.6,{grav:6,up:true});this.impact(b,col,.8);return false;}});return .42;}
   case'wave':{const N=40;this.add(t=>{const k=t/.7;if(k<1){const p=a.clone().lerp(b,k);p.y+=Math.sin(k*Math.PI)*.6;for(let i=0;i<5;i++){const q=p.clone().addScaledVector(side,(R()-.5)*1.8);this.puff.emit(q,new V(0,1.5+R()*2,0).addScaledVector(dir,2),new THREE.Color(0xf0fbff),.3,.5,5,1);this.glow.emit(q,new V(0,R()*2,0),c,.4,.35,2,1);}}
     else{this.puff.burst(b,N,4,new THREE.Color(0xe8f8ff),.3,.7,{grav:7,up:true,spread:1});this.impact(b,col,1.3);return false;}});return .7;}
   case'fireball':case'blast':{const big=kind==='blast',s=this.orb(col,big?1.2:.6),T=big?.6:.45;this.add(t=>{const k=Math.min(1,t/T),p=a.clone().lerp(b,k);p.y+=Math.sin(k*Math.PI)*(big?1.2:.5);s.position.copy(p);s.scale.setScalar((big?1.2:.6)*(1+Math.sin(t*40)*.1));
     this.glow.emit(p,new V((R()-.5),(R()-.5)+.5,(R()-.5)),new THREE.Color(0xffc040),big?.5:.3,.35,-1,1);this.puff.emit(p,new V(0,.8,0),new THREE.Color(0x3a2a20),big?.4:.2,.6,-1,1);
     if(k>=1){this.glow.burst(b,big?60:24,big?5:3,new THREE.Color(0xffa030),big?.6:.4,.6,{drag:2});this.puff.burst(b,big?24:8,2,new THREE.Color(0x40302a),.5,1,{grav:-1.5,up:true});this.impact(b,col,big?1.6:.9);return false;}},()=>this.kill(s));return T;}
   case'leaves':case'drain':{const T=.55;const L=[];for(let i=0;i<14;i++)L.push({o:R()*6.28,r:.3+R()*.5,d:R()*.15});this.add(t=>{for(const l of L){const k=Math.min(1,(t-l.d)/T);if(k<=0||k>=1)continue;const p=a.clone().lerp(b,k).addScaledVector(side,Math.cos(l.o+t*12)*l.r*(1-k)).add(new V(0,Math.sin(l.o+t*12)*l.r*(1-k)+Math.sin(k*Math.PI)*.4,0));
      this.leaf.emit(p,new V(0,0,0),new THREE.Color(0x7ad84a).lerp(new THREE.Color(0xd8f070),R()),.28,.12,0,0,6);}
     if(t>T+.15){this.leaf.burst(b,20,3,new THREE.Color(0x8ae05a),.3,.8,{grav:2,spin:10});this.impact(b,col,.9);
      if(kind==='drain')this.add(t2=>{const k=t2/.6;if(k<1){for(let i=0;i<3;i++)this.glow.emit(b.clone().lerp(a,k).add(new V((R()-.5)*.5,(R()-.5)*.5,(R()-.5)*.5)),new V(0,0,0),new THREE.Color(0x9aff7a),.3,.25);}else{this.glow.burst(a,20,1.5,new THREE.Color(0x9aff7a),.3,.6,{up:true});return false;}});
      return false;}});return T+.15;}
   case'roots':{const g=b.clone();g.y=o.ground??b.y-.5;const sp=[];this.add(t=>{if(t>.3&&!sp.length){for(let i=0;i<7;i++){const m=new THREE.Mesh(this.spikeG,this.spikeM);const a2=i/7*6.28;m.position.copy(g).add(new V(Math.cos(a2)*.7,0,Math.sin(a2)*.7));m.rotation.set(Math.cos(a2)*-.5,0,Math.sin(a2)*.5);m.scale.setScalar(.01);this.scene.add(m);sp.push(m);}this.puff.burst(g,20,2.5,new THREE.Color(0x8a6a4a),.4,.8,{up:true,grav:4});this.impact(b,col,1.2);}
     for(const m of sp)m.scale.setScalar(Math.min(1.2,(t-.3)*6)*(t>1?Math.max(0,1-(t-1)*3):1));if(t>1.4)return false;},()=>sp.forEach(m=>this.scene.remove(m)));return .32;}
   case'bolt':case'storm':{const big=kind==='storm';this.add(t=>{const on=t<(big?.75:.5)&&Math.floor(t*30)%3!==2;
     if(big){for(let i=0;i<3;i++){const sky=b.clone().add(new V((R()-.5)*1.5,7,(R()-.5)*1.5));this.bolts[i].set(sky,b.clone().add(new V((R()-.5)*.4,0,(R()-.5)*.4)),on&&t>i*.12,.9);}}
     else this.bolts[0].set(a,b,on,.45);
     if(t>.15&&t<.2)this.impact(b,col,big?1.5:.9);if(on)this.glow.emit(b,new V((R()-.5)*4,R()*3,(R()-.5)*4),c,.25,.3,4,1);
     if(t>(big?.8:.55)){this.bolts.forEach(B=>B.set(a,b,false));return false;}});return .16;}
   case'rocks':case'slide':{const big=kind==='slide',rk=[];const n=big?6:4;for(let i=0;i<n;i++){const m=new THREE.Mesh(this.rockG,this.rockM);m.castShadow=true;m.scale.setScalar(big?1.4+R():.8+R()*.5);this.scene.add(m);
      const from=big?b.clone().add(new V((R()-.5)*1.6,5+R()*2,(R()-.5)*1.6)):a.clone().addScaledVector(side,(R()-.5)*.6);rk.push({m,from,to:b.clone().add(new V((R()-.5)*.6,(R()-.5)*.4,(R()-.5)*.6)),d:i*(big?.08:.1),sp:new V(R()*9,R()*9,R()*9)});}
     const T=big?.5:.45;this.add(t=>{let done=true;for(const r of rk){const k=Math.min(1,Math.max(0,(t-r.d)/T));if(k<1)done=false;r.m.visible=k<1&&k>0;const p=r.from.clone().lerp(r.to,k);if(!big)p.y+=Math.sin(k*Math.PI)*1.2;r.m.position.copy(p);r.m.rotation.set(r.sp.x*t,r.sp.y*t,r.sp.z*t);
      if(k>=1&&!r.hit){r.hit=1;this.puff.burst(r.to,10,2.2,new THREE.Color(0x9a8a70),.35,.7,{up:true,grav:3});}}
     if(t>T&&!this._h){}if(done){this.impact(b,col,big?1.4:.9);return false;}},()=>rk.forEach(r=>this.scene.remove(r.m)));return T+(big?.4:.3);}
   case'wind':case'dive':{const rings=[];for(let i=0;i<3;i++){const r=this.ring(0xe8f8ff,a,dir);r.visible=false;rings.push(r);}const T=.5;this.add(t=>{rings.forEach((r,i)=>{const k=(t-i*.08)/T;r.visible=k>0&&k<1;r.position.copy(a).lerp(b,Math.max(0,Math.min(1,k)));r.scale.setScalar(.4+k*.6);r.material.opacity=.7*(1-k*.6);});
     for(let i=0;i<3;i++)this.glow.emit(a.clone().lerp(b,R()).addScaledVector(side,(R()-.5)*1.5).add(new V(0,(R()-.5)*1.2,0)),dir.clone().multiplyScalar(9),new THREE.Color(0xdff4ff),.14,.18);
     if(t>T+.16){this.impact(b,col,kind==='dive'?1.3:.9);return false;}},()=>rings.forEach(r=>this.kill(r)));return T;}
   case'bump':{this.add(t=>{if(t>.32){this.impact(b,0xffffff,.9);return false;}});return .32;}
   case'glare':{this.add(t=>{if(t<.4)this.glow.emit(a.clone().add(new V(0,.2,0)),dir.clone().multiplyScalar(6).add(new V((R()-.5),(R()-.5),(R()-.5))),new THREE.Color(0xc060ff),.3,.4);if(t>.5){const r=this.ring(0xa040ff,b,dir);this.add(t2=>{r.scale.setScalar(.5+t2*3);r.material.opacity=.8-t2*1.6;if(t2>.5)return false;},()=>this.kill(r));return false;}});return .5;}
   case'buff':case'heal':{const hc=kind==='heal'?new THREE.Color(0x9affc8):c;this.add(t=>{if(t<.7)for(let i=0;i<3;i++){const an=R()*6.28,rr=.5+R()*.4;this.glow.emit(a.clone().add(new V(Math.cos(an)*rr,-.4,Math.sin(an)*rr)),new V(0,2.2+R(),0),hc,.25,.6,0,0);}
     if(kind==='heal'&&t<.7&&R()<.3)this.heart.emit(a.clone().add(new V((R()-.5)*.8,0,(R()-.5)*.8)),new V(0,1.4,0),new THREE.Color(0xff8ab0),.3,.8);
     if(t>.8)return false;});const r=this.ring(hc,a.clone().add(new V(0,-.4,0)),null);this.add(t=>{r.scale.setScalar(.5+t*1.5);r.position.y+=.012;r.material.opacity=.8-t;if(t>.8)return false;},()=>this.kill(r));return .5;}}
  return .3;}
 /** sparkles streaming from p0 into p1 (a pal turning to light and flowing into a Shellcap) */
 stream(p0,p1,col,T=.6){const c=new THREE.Color(col);this.add(t=>{if(t<T)for(let i=0;i<5;i++){const k=R();const p=p0.clone().lerp(p1,k).add(new V((R()-.5)*.5*(1-k),(R()-.5)*.5*(1-k),(R()-.5)*.5*(1-k)));this.glow.emit(p,p1.clone().sub(p).multiplyScalar(3),c,.22,.25);}else return false;});}
 clear(){for(const p of[this.glow,this.puff,this.leaf,this.star,this.heart])p.clear();this.bolts.forEach(B=>B.set(new V(),new V(),false));}
}
