// DUSTWATER — the living frontier around the player: tonic bottles on the saloon bar, the store porch and at every camp
// (Dead Eye + stamina, back after a while); dust devils that wander the open desert, swirl dust and spook horses; the saloon's
// swinging batwing doors and warm interior light; a pool of real lights that follows the street lanterns after sundown; a drovers'
// campfire at the edge of town; and every gang camp's fire burning with a smoke column you can track from miles away.
import * as THREE from '../vendor/three.module.min.js';
import {V,cl,lerp,smooth,rng,M,merge} from './util.js';

/* ---------------- tonic bottles ---------------- */
function bottleGeo(){const p=[[new THREE.CylinderGeometry(.075,.085,.22,10),M(0,.11,0),0x6a2a14],[new THREE.CylinderGeometry(.03,.07,.07,10),M(0,.255,0),0x6a2a14],[new THREE.CylinderGeometry(.022,.022,.07,8),M(0,.32,0),0x6a2a14],
 [new THREE.CylinderGeometry(.026,.026,.04,8),M(0,.37,0),0xc8b088],[new THREE.CylinderGeometry(.087,.087,.1,10,1,true),M(0,.12,0),0xe8d8a8]];return merge(p);}
export class Tonics{
 constructor(scene,spots){this.list=[];const g=bottleGeo(),m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.15,metalness:.2,emissive:0x5a1a08,emissiveIntensity:.5,envMapIntensity:1.6});
  const ringT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,8,32,32,32);gr.addColorStop(0,'rgba(255,170,80,0)');gr.addColorStop(.7,'rgba(255,150,60,.55)');gr.addColorStop(1,'rgba(255,120,40,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
  const rm=new THREE.MeshBasicMaterial({map:ringT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  for(const s of spots){const o=new THREE.Group();o.position.set(s[0],s[1],s[2]);const b=new THREE.Mesh(g,m);b.castShadow=true;o.add(b);const r=new THREE.Mesh(new THREE.PlaneGeometry(.9,.9).rotateX(-Math.PI/2),rm);r.position.y=.02;o.add(r);scene.add(o);this.list.push({o,b,p:new V(s[0],s[1],s[2]),t:0,up:true});}}
 reset(){for(const t of this.list){t.up=true;t.t=0;t.o.visible=true;}}
 // take(): applies the tonic and says whether it was used (only when it would help)
 update(dt,time,p,take){for(const t of this.list){if(!t.up){t.t-=dt;if(t.t<=0){t.up=true;t.o.visible=true;}continue;}t.b.rotation.y=time*1.4;t.b.position.y=.05+Math.sin(time*2+t.p.x)*.03;
  if(p&&Math.abs(p.x-t.p.x)<1.1&&Math.abs(p.z-t.p.z)<1.1&&Math.abs(p.y-t.p.y)<2.2&&take()){t.up=false;t.t=40;t.o.visible=false;}}}}

/* ---------------- dust devils ---------------- */
const DD_VS='varying vec2 vUv;varying float vY;void main(){vUv=uv;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const DD_FS=`uniform float uT,uA;uniform vec3 uC;varying vec2 vUv;varying float vY;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float y=vUv.y;vec2 q=vec2(vUv.x*6.+uT*1.9+y*5.,y*5.-uT*.8);float d=n(q)*.6+n(q*2.3+3.)*.4;float a=smoothstep(.35,.85,d)*smoothstep(0.,.12,y)*smoothstep(1.,.45,y)*uA;
 gl_FragColor=vec4(uC*(.8+.4*d),a*.55);}`;
export class DustDevils{
 constructor(scene,n=3){this.list=[];const geo=new THREE.CylinderGeometry(3.4,.7,20,20,10,true);geo.translate(0,10,0);
  for(let i=0;i<n;i++){const mat=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uA:{value:0},uC:{value:new THREE.Color(.78,.6,.42)}},vertexShader:DD_VS,fragmentShader:DD_FS,transparent:true,depthWrite:false,side:THREE.DoubleSide});
   const m=new THREE.Mesh(geo,mat);m.visible=false;m.frustumCulled=false;scene.add(m);this.list.push({m,mat,pos:new V(),vel:new V(),life:0,age:0,live:false,next:4+i*9,spin:1+Math.random()});}}
 update(dt,time,focus,world,smoke,wind,ok,gfx,onTouch){for(const d of this.list){if(!d.live){d.next-=dt;if(d.next<=0&&focus){const a=Math.random()*6.28,r=60+Math.random()*90,x=focus.x+Math.cos(a)*r,z=focus.z+Math.sin(a)*r;
    if(ok(x,z)){d.live=true;d.pos.set(x,world.heightAt(x,z),z);d.life=22+Math.random()*24;d.age=0;d.vel.set(wind.x*3+(Math.random()-.5)*2,0,wind.z*3+(Math.random()-.5)*2);}else d.next=2;}d.m.visible=false;continue;}
   d.age+=dt;if(d.age>d.life||!focus||d.pos.distanceTo(focus)>260||!ok(d.pos.x,d.pos.z)){d.live=false;d.next=8+Math.random()*20;d.m.visible=false;continue;}
   d.vel.x+=(Math.random()-.5)*dt*3;d.vel.z+=(Math.random()-.5)*dt*3;d.vel.clampLength(0,5);d.pos.addScaledVector(d.vel,dt);d.pos.y=world.heightAt(d.pos.x,d.pos.z);
   const fade=smooth(0,4,d.age)*smooth(d.life,d.life-5,d.age);d.mat.uniforms.uT.value=time*d.spin;d.mat.uniforms.uA.value=fade*(gfx>0?1:.7);d.m.visible=gfx>0;d.m.position.copy(d.pos);d.m.rotation.y=-time*2.4*d.spin;d.m.scale.set(.8+.2*Math.sin(time*.7+d.spin),.85+.15*fade,.8+.2*Math.cos(time*.6));
   // dust swirling up the column (particles get the haze) and debris skittering at its foot
   const rate=(gfx>=2?30:gfx>0?18:8)*fade;for(let k=0;k<rate*dt+Math.random();k++){if(Math.random()>rate*dt&&k>0)break;const a=Math.random()*6.28,hh=Math.random(),r=.8+hh*2.6,tx=-Math.sin(a),tz=Math.cos(a),sp=7+hh*4;
    smoke.emit(d.pos.x+Math.cos(a)*r,d.pos.y+.3+hh*14,d.pos.z+Math.sin(a)*r,tx*sp+d.vel.x,2+hh*2.5,tz*sp+d.vel.z,.82,.64,.45,1.2+hh*2.6,1.4+hh,-.2,.9,1.8);}
   if(focus&&Math.hypot(focus.x-d.pos.x,focus.z-d.pos.z)<4.5&&onTouch)onTouch(d);}}
 near(p,r){for(const d of this.list)if(d.live&&Math.hypot(p.x-d.pos.x,p.z-d.pos.z)<r)return d;return null;}}

/* ---------------- saloon doors + light, street lanterns, campfires ---------------- */
export class TownLife{
 constructor(scene,world){this.world=world;const S=world.saloon;this.S=S;
  // one small pool of real point lights (always in the scene so shaders never recompile) goes to the nearest lit sources
  this.pool=[];for(let i=0;i<4;i++){const l=new THREE.PointLight(0xffb060,0,16,1.7);scene.add(l);this.pool.push(l);}
  // drovers' campfire at the east edge of town: stone ring, logs, a bench and a coffee pot
  const fx=78,fz=14,fy=world.heightAt(fx,fz);this.fire={x:fx,y:fy+.35,z:fz};const P=[];for(let i=0;i<9;i++){const a=i/9*6.28;P.push([new THREE.DodecahedronGeometry(.2,0),M(fx+Math.cos(a)*.7,fy+.08,fz+Math.sin(a)*.7,i,i*2,0,1,.7,1),0x7a7068]);}
  for(let i=0;i<3;i++){const a=i/3*6.28;P.push([new THREE.CylinderGeometry(.06,.07,.9,6),M(fx+Math.cos(a)*.15,fy+.18,fz+Math.sin(a)*.15,Math.PI/2-.35,a,0),0x3a2414]);}
  P.push([new THREE.CylinderGeometry(.2,.22,2.6,8),M(fx,fy+.2,fz+2,0,0,Math.PI/2),0x6a4a30],[new THREE.CylinderGeometry(.2,.22,2.4,8),M(fx-2,fy+.2,fz-.4,Math.PI/2,0,Math.PI/2-.5),0x6a4a30],
   [new THREE.CylinderGeometry(.08,.1,.2,10),M(fx+.35,fy+.4,fz-.2),0x3a4a5a],[new THREE.CylinderGeometry(.008,.008,.9,4),M(fx,fy+.75,fz,0,0,Math.PI/2),0x2a2826]);
  const m=new THREE.Mesh(merge(P),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}));m.castShadow=m.receiveShadow=true;scene.add(m);world.addObs({k:'barrel',x:fx,z:fz,r:.85,y0:fy-1,y1:fy+.4});
}
 update(dt,time,cam,actors,night,parts,smoke,wind,gfx,activeFire){const S=this.S,W=this.world;
  // batwing doors: anyone walking through shoves the leaves open the way they walk; they swing back and settle
  if(S){for(const L of S.leaves){let push=0;for(const a of actors){if(!a||!a.pos||a.hidden)continue;const dx=a.pos.x-S.x,dz=a.pos.z-S.z;if(Math.abs(dx)<1.3&&Math.abs(dz)<1.1){const sp=a.vel?a.vel.x*0+a.vel.z*(S.din):0;push=Math.max(push,Math.abs(sp)>.3?1:.6)*Math.sign(sp||dz*S.din||1);}}
    if(push){const tgt=push*1.25;L.v+=(tgt-L.a)*30*dt;}L.v+=(-L.a*26-L.v*2.2)*dt;L.a+=L.v*dt;L.a=cl(L.a,-1.5,1.5);L.g.rotation.y=-L.sx*L.a*(S.din>0?1:-1);}
   }
  // light sources: saloon lamps (always), the drovers' fire (brighter at night), street lanterns after sundown
  const src=[],on=smooth(.55,.95,night);if(S)for(const p of S.lamps.slice(0,2))src.push([p.x,p.y,p.z,8,0xffa850,14]);
  src.push([this.fire.x,this.fire.y+.7,this.fire.z,(5+night*16)*(.85+Math.random()*.3),0xff8a30,22]);
  if(on>.01)for(const p of W.lanterns||[])src.push([p[0],p[1]-.1,p[2],on*5,0xffb060,13]);
  const best=src.map(s=>[(s[0]-cam.x)**2+(s[2]-cam.z)**2,s]).filter(b=>b[0]<75*75).sort((a,b)=>a[0]-b[0]);const n=gfx===0?2:this.pool.length;
  this.pool.forEach((l,i)=>{const b=i<n?best[i]:null;if(!b){l.intensity=0;return;}const s=b[1];l.position.set(s[0],s[1],s[2]);l.color.setHex(s[4]);l.distance=s[5];l.intensity=s[3]*(1-smooth(55,75,Math.sqrt(b[0])))*(.94+.06*Math.sin(time*9+i*2));});
  // campfires: the drovers' fire in town and every gang camp keep burning; the active contract camp is lit by the game
  const fires=[this.fire,...(W.fires||[])];for(const f of fires){if(f===activeFire)continue;const d=Math.hypot(f.x-cam.x,f.z-cam.z);
   if(d<160&&Math.random()<dt*30)parts.emit(f.x+(Math.random()-.5)*.5,f.y-.1,f.z+(Math.random()-.5)*.5,(Math.random()-.5)*.4,1.3+Math.random()*1.4,(Math.random()-.5)*.4,2.6,1.1,.3,.3+Math.random()*.25,.5+Math.random()*.4,-.5,1);
   if(d<160&&Math.random()<dt*4)parts.emit(f.x,f.y,f.z,(Math.random()-.5),3+Math.random()*3,(Math.random()-.5),2.6,1.4,.4,.05,1.6,1,.3);
   if(d<900&&Math.random()<dt*(d<400?5:2))smoke.emit(f.x+(Math.random()-.5)*.5,f.y+1.2,f.z+(Math.random()-.5)*.5,wind.x*.6+(Math.random()-.5)*.4,2.2+Math.random(),wind.z*.6+(Math.random()-.5)*.4,.52,.48,.46,1.2,10,-.05,.15,4.5);}
}}
