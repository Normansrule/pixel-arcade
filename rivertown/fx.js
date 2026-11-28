// RIVERTOWN — particles (chimney smoke, cooling-tower steam, fire, dust, sparkles, fireworks) and the tilt-shift pass
// that gives the board its miniature look: a two-pass blur that grows away from a horizontal band of focus.
import * as THREE from '../vendor/three.module.min.js';
import {ShaderPass} from '../vendor/jsm/postprocessing/ShaderPass.js';

export class Particles{
 constructor(scene,n=1400,add=false){this.n=n;this.i=0;this.p=new Float32Array(n*3);this.v=new Float32Array(n*3);this.c=new Float32Array(n*4);this.oc=new Float32Array(n*3);this.s=new Float32Array(n);this.os=new Float32Array(n);
  this.life=new Float32Array(n);this.max=new Float32Array(n);this.g=new Float32Array(n);this.gr=new Float32Array(n);this.a0=new Float32Array(n);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(this.p,3));geo.setAttribute('pc',new THREE.BufferAttribute(this.c,4));geo.setAttribute('size',new THREE.BufferAttribute(this.s,1));this.geo=geo;
  this.U={uScale:{value:600}};
  this.pts=new THREE.Points(geo,new THREE.ShaderMaterial({uniforms:this.U,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,
   vertexShader:'attribute float size;attribute vec4 pc;uniform float uScale;varying vec4 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vC=pc;gl_PointSize=size*uScale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
   fragmentShader:'varying vec4 vC;void main(){vec2 d=gl_PointCoord-.5;float r=length(d);if(r>.5)discard;float a=smoothstep(.5,.1,r);gl_FragColor=vec4(vC.rgb,vC.a*a);}'}));
  this.pts.frustumCulled=false;this.pts.renderOrder=7;scene.add(this.pts);}
 emit(x,y,z,vx,vy,vz,col,size,life,grav=0,grow=1,alpha=1){const i=this.i;this.i=(i+1)%this.n;this.p[i*3]=x;this.p[i*3+1]=y;this.p[i*3+2]=z;this.v[i*3]=vx;this.v[i*3+1]=vy;this.v[i*3+2]=vz;
  const c=_c.set(col);this.oc[i*3]=c.r;this.oc[i*3+1]=c.g;this.oc[i*3+2]=c.b;this.os[i]=size;this.life[i]=this.max[i]=life;this.g[i]=grav;this.gr[i]=grow;this.a0[i]=alpha;}
 burst(x,y,z,n,sp,cols,size,life,grav=-1.5,up=.6){for(let k=0;k<n;k++){const a=Math.random()*6.283,b=Math.random()*Math.PI-.2,v=sp*(.4+Math.random()*.6);this.emit(x,y,z,Math.cos(a)*Math.cos(b)*v,Math.sin(b)*v*.6+sp*up,Math.sin(a)*Math.cos(b)*v,cols[k%cols.length],size*(.6+Math.random()*.6),life*(.6+Math.random()*.6),grav,1);}}
 update(dt,wind=.15){const p=this.p,v=this.v;for(let i=0;i<this.n;i++){if(this.life[i]<=0){if(this.s[i]){this.s[i]=0;this.c[i*4+3]=0;}continue;}this.life[i]-=dt;const k=Math.max(0,this.life[i]/this.max[i]);
   v[i*3+1]+=this.g[i]*dt;const d=Math.exp(-1.2*dt);v[i*3]=v[i*3]*d+wind*dt;v[i*3+2]*=d;p[i*3]+=v[i*3]*dt;p[i*3+1]+=v[i*3+1]*dt;p[i*3+2]+=v[i*3+2]*dt;
   this.c[i*4]=this.oc[i*3];this.c[i*4+1]=this.oc[i*3+1];this.c[i*4+2]=this.oc[i*3+2];this.c[i*4+3]=Math.min(1,k*2.2)*Math.min(1,(1-k)*8)*this.a0[i];this.s[i]=this.os[i]*(1+(1-k)*this.gr[i]);}
  this.geo.attributes.position.needsUpdate=this.geo.attributes.pc.needsUpdate=this.geo.attributes.size.needsUpdate=true;}
}
const _c=new THREE.Color();

const TiltShader={uniforms:{tDiffuse:{value:null},uDir:{value:new THREE.Vector2(1,0)},uAmt:{value:2.2},uFocus:{value:.5},uBand:{value:.16},uPx:{value:new THREE.Vector2(1/1280,1/720)}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uDir,uPx;uniform float uAmt,uFocus,uBand;varying vec2 vUv;
 void main(){float d=smoothstep(uBand,uBand+.32,abs(vUv.y-uFocus));float r=d*uAmt;vec4 c=texture2D(tDiffuse,vUv);if(r<.05){gl_FragColor=c;return;}
  vec4 a=c*.2270;vec2 o=uDir*uPx*r*.5;a+=(texture2D(tDiffuse,vUv+o)+texture2D(tDiffuse,vUv-o))*.1945;a+=(texture2D(tDiffuse,vUv+o*2.)+texture2D(tDiffuse,vUv-o*2.))*.1216;a+=(texture2D(tDiffuse,vUv+o*3.)+texture2D(tDiffuse,vUv-o*3.))*.0540;a+=(texture2D(tDiffuse,vUv+o*4.)+texture2D(tDiffuse,vUv-o*4.))*.0162;gl_FragColor=a;}`};
export function tiltShift(fx,w,h,amt=2.2){if(!fx.composer)return null;const a=new ShaderPass(TiltShader),b=new ShaderPass(TiltShader);a.uniforms.uDir.value.set(1,0);b.uniforms.uDir.value.set(0,1);
 const i=fx.composer.passes.indexOf(fx.bloom);fx.composer.insertPass(a,i+1);fx.composer.insertPass(b,i+2);
 const set=(o)=>{for(const p of[a,b]){if(o.amt!==undefined)p.uniforms.uAmt.value=o.amt;if(o.focus!==undefined)p.uniforms.uFocus.value=o.focus;if(o.band!==undefined)p.uniforms.uBand.value=o.band;if(o.w)p.uniforms.uPx.value.set(1/o.w,1/o.h);}};set({amt,w,h});return{a,b,set};}

