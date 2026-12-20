// PRESS AGAIN - small moving effects that answer the player: dust and snow kicked up by a landing, spray off a slide on
// ice, slow regolith arcs on the Moon, shards, sparks, and the magenta rings of the Moment bending time.
// One pooled point cloud per blend mode, updated on the CPU; nothing is allocated while playing.
import * as THREE from '../vendor/three.module.min.js';

const VS='attribute vec4 aC;attribute float aS;varying vec4 vC;void main(){vC=aC;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aS*uK/-mv.z;}';
const FS='varying vec4 vC;void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.12,length(d));if(a*vC.a<.004)discard;gl_FragColor=vec4(vC.rgb,a*vC.a);}';
class Cloud{constructor(scene,n,add){this.n=n;this.P=new Float32Array(n*3);this.Cc=new Float32Array(n*4);this.S=new Float32Array(n);this.live=[];this.free=[];for(let i=n-1;i>=0;i--)this.free.push(i);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.P,3));g.setAttribute('aC',new THREE.BufferAttribute(this.Cc,4));g.setAttribute('aS',new THREE.BufferAttribute(this.S,1));
  this.m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{uK:{value:600}},vertexShader:'uniform float uK;'+VS,fragmentShader:FS});
  this.pts=new THREE.Points(g,this.m);this.pts.frustumCulled=false;this.pts.renderOrder=5;scene.add(this.pts);this.g=g;}
 spawn(p){const i=this.free.pop();if(i===undefined)return;p.i=i;this.live.push(p);}
 update(dt){const L=this.live;for(let k=L.length-1;k>=0;k--){const p=L[k],i=p.i;p.t+=dt;if(p.t>=p.life){this.Cc[i*4+3]=0;this.S[i]=0;this.free.push(i);L[k]=L[L.length-1];L.pop();continue;}
   p.vy-=p.g*dt;const dr=Math.exp(-p.drag*dt);p.vx*=dr;p.vy*=dr;p.vz*=dr;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.floor!==undefined&&p.y<p.floor){p.y=p.floor;p.vy*=-.25;p.vx*=.5;}
   const u=p.t/p.life;this.P[i*3]=p.x;this.P[i*3+1]=p.y;this.P[i*3+2]=p.z;this.Cc[i*4]=p.r;this.Cc[i*4+1]=p.gg;this.Cc[i*4+2]=p.b;this.Cc[i*4+3]=p.a*(u<.12?u/.12:1-(u-.12)/.88);this.S[i]=p.s*(1+u*p.grow);}
  this.g.attributes.position.needsUpdate=this.g.attributes.aC.needsUpdate=this.g.attributes.aS.needsUpdate=true;}}

const col=new THREE.Color();
export class Fx{
 constructor(scene){this.scene=scene;this.soft=new Cloud(scene,420,false);this.glow=new Cloud(scene,260,true);this.rings=[];this.ringG=new THREE.RingGeometry(.86,1,48);}
 setHeight(h){this.soft.m.uniforms.uK.value=this.glow.m.uniforms.uK.value=h*1.9;}
 /** n particles at (x,y,z). o: {c colour, a alpha, s size (tiles), life, sp speed, up upward bias, dx sideways bias, spread, g gravity, drag, grow, add, floor, jit} */
 burst(n,x,y,z,o={}){const cl=o.add?this.glow:this.soft;col.set(o.c??0xffffff);for(let k=0;k<n;k++){const a=Math.random()*Math.PI*2,sp=(o.sp??1.5)*(.35+Math.random()*.65),j=o.jit??.15;
   cl.spawn({x:x+(Math.random()-.5)*(o.spread??.4),y:y+Math.random()*j,z:z+(Math.random()-.5)*(o.depth??.6),vx:Math.cos(a)*sp+(o.dx??0),vy:Math.abs(Math.sin(a))*sp*(o.flat?.25:1)+(o.up??0),vz:(Math.random()-.5)*sp*.5,
    g:o.g??3,drag:o.drag??2.5,t:0,life:(o.life??.5)*(.6+Math.random()*.6),r:col.r,gg:col.g,b:col.b,a:o.a??.7,s:(o.s??.22)*(.6+Math.random()*.8),grow:o.grow??1.5,floor:o.floor});}}
 /** an expanding ring of light facing the camera */
 ring(x,y,z,o={}){const m=new THREE.Mesh(this.ringG,new THREE.MeshBasicMaterial({color:o.c??0xff2fb4,transparent:true,opacity:0,depthWrite:false,depthTest:o.depthTest??false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  m.position.set(x,y,z);m.renderOrder=6;this.scene.add(m);this.rings.push({m,t:-(o.delay??0),life:o.life??.6,s0:o.s0??.2,s1:o.s1??3,a:o.a??.9,pow:o.pow??2});}
 update(dt){this.soft.update(dt);this.glow.update(dt);
  for(let k=this.rings.length-1;k>=0;k--){const r=this.rings[k];r.t+=dt;if(r.t<0)continue;const u=r.t/r.life;if(u>=1){this.scene.remove(r.m);r.m.material.dispose();this.rings.splice(k,1);continue;}
   const e=1-Math.pow(1-u,r.pow);r.m.scale.setScalar(r.s0+(r.s1-r.s0)*e);r.m.material.opacity=r.a*(1-u)*(1-u);}}
 clear(){for(const r of this.rings){this.scene.remove(r.m);r.m.material.dispose();}this.rings.length=0;}
 dispose(){this.clear();this.scene.remove(this.soft.pts,this.glow.pts);this.soft.g.dispose();this.glow.g.dispose();this.soft.m.dispose();this.glow.m.dispose();}
}

/** what the ground throws up in each era: [colour, alpha, gravity, life scale, additive sparkle colour or null] */
export const DUST={cretaceous:[0xd9a06a,.5,2.5,1,null],iceage:[0xffffff,.8,3,1.1,0xbfe8ff],pompeii:[0x8a8078,.6,2,1.3,0xff8a3a],pirates:[0xd8e8f0,.55,6,.8,null],moon:[0xb8b6b0,.7,.9,2.6,null],home:[0xe8dcc8,.25,1.5,1,null]};
